// Exercise the actual tarball outside the monorepo so the demo's CDK, Forms
// and TypeScript path mappings cannot mask missing or unwanted dependencies.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const { dependencies, devDependencies } = read('package.json');
const lib = resolve('dist/libs/ng2-charts');
const npm = process.env.npm_execpath;
const cwd = mkdtempSync(join(tmpdir(), 'ng2-charts-consumer-'));
const run = (...args) =>
  execFileSync(process.execPath, args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      NG_CLI_ANALYTICS: 'false',
      npm_config_audit: 'false',
      npm_config_fund: 'false',
      npm_config_ignore_scripts: 'true',
      npm_config_legacy_peer_deps: 'false',
    },
  });

const bin = (name, command) => {
  const dir = join(cwd, 'node_modules', name);
  return join(dir, read(join(dir, 'package.json')).bin[command]);
};

try {
  const [{ filename }] = JSON.parse(run(npm, 'pack', lib, '--json'));
  run(
    resolve('node_modules/@angular/cli/bin/ng.js'),
    'new',
    'consumer',
    '--directory=.',
    '--skip-install',
    '--skip-git',
    '--defaults',
    '--minimal',
    '--routing=false',
    '--ssr=false',
    '--package-manager=npm',
  );
  const pkg = join(cwd, 'package.json');
  const app = read(pkg);
  // Pin the compiler toolchain to the versions used to build this package.
  app.dependencies = {
    '@angular/common': dependencies['@angular/common'],
    '@angular/compiler': dependencies['@angular/compiler'],
    '@angular/core': dependencies['@angular/core'],
    '@angular/platform-browser': dependencies['@angular/platform-browser'],
    rxjs: dependencies.rxjs,
    'ng2-charts': `file:./${filename}`,
  };
  app.devDependencies = {
    '@angular/cli': devDependencies['@angular/cli'],
    '@angular/compiler-cli': devDependencies['@angular/compiler-cli'],
    typescript: devDependencies.typescript,
  };
  writeFileSync(pkg, JSON.stringify(app, null, 2));
  const main = join(cwd, 'src/main.ts');
  writeFileSync(
    main,
    `
    import { Component } from '@angular/core';
    import { bootstrapApplication } from '@angular/platform-browser';
    import { BaseChartDirective } from 'ng2-charts';
    @Component({
      selector: 'app-root',
      imports: [BaseChartDirective],
      template: '<canvas baseChart type="bar" [data]="data"></canvas>',
    })
    class App { data = { labels: ['A'], datasets: [{ data: [7] }] }; }
    bootstrapApplication(App, { providers: [] });
  `,
  );
  run(npm, 'install');
  // Preinstalling the tarball makes the CLI run its bundled ng-add schematic.
  run(bin('@angular/cli', 'ng'), 'add', 'ng2-charts', '--skip-confirmation');
  const installed = read(pkg).dependencies;
  assert.equal(installed['ng2-charts'], app.dependencies['ng2-charts']);
  assert.ok(installed['chart.js']);
  assert.equal(
    readFileSync(main, 'utf8').match(
      /provideCharts\(withDefaultRegisterables\(\)\)/g,
    )?.length,
    1,
  );
  const { peerDependencies } = read(
    join(cwd, 'node_modules/ng2-charts/package.json'),
  );
  for (const name of ['@angular/cdk', '@angular/forms']) {
    assert.ok(!(name in peerDependencies), `Unexpected peer ${name}`);
    assert.ok(
      !existsSync(join(cwd, 'node_modules', name)),
      `Unexpected dependency ${name}`,
    );
  }
  const compile = () => {
    run(
      bin('@angular/compiler-cli', 'ngc'),
      '-p',
      'tsconfig.app.json',
      '--skipLibCheck',
      'false',
    );
    const chart = read(join(cwd, 'node_modules/chart.js/package.json'));
    console.log(`Compiled ${filename} with Chart.js ${chart.version}`);
  };
  compile();
  // The demo overrides Chart.js to v4, so check the oldest supported v3 here.
  run(npm, 'install', 'chart.js@3.4.0', '--save-exact');
  compile();
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
