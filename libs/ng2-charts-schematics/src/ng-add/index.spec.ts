import { Tree } from '@angular-devkit/schematics';
import { SchematicTestRunner } from '@angular-devkit/schematics/testing';
import { createTestApp } from '../utils/testing';
import * as messages from './messages';

describe(`ng add 'ng2-charts'`, () => {
  let runner: SchematicTestRunner;
  let appTree: Tree;

  beforeEach(async () => {
    runner = new SchematicTestRunner(
      'schematics',
      require.resolve('../collection.json'),
    );
    appTree = await createTestApp(runner);
  });

  it(`should add missing dependencies to 'package.json'`, async () => {
    const tree = await runner.runSchematic(
      'ng-add',
      { project: 'app' },
      appTree,
    );
    const content = tree.get('/package.json')?.content?.toString() as string;
    expect(content).toBeTruthy();
    const { dependencies } = JSON.parse(content);

    expect(dependencies['ng2-charts']).toBe('^12.0.0');
    expect(dependencies['chart.js']).toBeTruthy();
  });

  it('preserves an existing ng2-charts version', async () => {
    const pkg = JSON.parse(appTree.readText('package.json'));
    pkg.dependencies['ng2-charts'] = '11.0.0';
    appTree.overwrite('package.json', JSON.stringify(pkg));

    const tree = await runner.runSchematic(
      'ng-add',
      { project: 'app' },
      appTree,
    );
    const { dependencies } = JSON.parse(tree.readText('package.json'));
    expect(dependencies['ng2-charts']).toBe('11.0.0');
  });

  it('keeps dependencies with an empty version range', async () => {
    const pkg = JSON.parse(appTree.readText('package.json'));
    pkg.dependencies['any-version'] = '';
    appTree.overwrite('package.json', JSON.stringify(pkg));

    const tree = await runner.runSchematic(
      'ng-add',
      { project: 'app' },
      appTree,
    );
    const { dependencies } = JSON.parse(tree.readText('package.json'));
    expect(dependencies['any-version']).toBe('');
    expect(dependencies['ng2-charts']).toBe('^12.0.0');
  });

  it('rejects an ambiguous workspace before installing dependencies', async () => {
    const original = appTree.read('package.json')?.toString();
    await expect(runner.runSchematic('ng-add', {}, appTree)).rejects.toThrow(
      '--project',
    );
    expect(appTree.read('package.json')?.toString()).toBe(original);
    expect(runner.tasks).toHaveLength(0);
  });

  it(`should report when specified 'project' is not found`, async () => {
    let message = '';
    try {
      await runner.runSchematic('ng-add', { project: 'test' }, appTree);
    } catch (e) {
      message = (e as Error).message;
    } finally {
      expect(message).toBe(messages.noProject('test'));
    }
  });
});
