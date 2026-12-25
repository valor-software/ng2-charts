import { SchematicTestRunner } from '@angular-devkit/schematics/testing';
import { createTestApp } from '../utils/testing';

describe('ng-add project selection', () => {
  const runner = new SchematicTestRunner(
    'schematics',
    require.resolve('../collection.json'),
  );

  it('selects the only workspace project without a project flag', async () => {
    const tree = await createTestApp(runner);
    const workspace = JSON.parse(tree.readContent('angular.json'));
    delete workspace.projects['second-app'];
    tree.overwrite('angular.json', JSON.stringify(workspace));

    const result = await runner.runSchematic('ng-add-setup-project', {}, tree);
    expect(result.readContent('projects/app/src/app/app.config.ts')).toContain(
      'provideCharts(withDefaultRegisterables())',
    );
  });

  it('does not guess between projects without a default', async () => {
    const tree = await createTestApp(runner);
    await expect(
      runner.runSchematic('ng-add-setup-project', {}, tree),
    ).rejects.toThrow('--project');
  });

  it('honors an explicit project ahead of the workspace default', async () => {
    const tree = await createTestApp(runner);
    const workspace = JSON.parse(tree.readContent('angular.json'));
    workspace.defaultProject = 'app';
    tree.overwrite('angular.json', JSON.stringify(workspace));
    const result = await runner.runSchematic(
      'ng-add-setup-project',
      { project: 'second-app' },
      tree,
    );
    expect(
      result.readContent('projects/app/src/app/app.config.ts'),
    ).not.toContain('provideCharts');
    expect(
      result.readContent('projects/second-app/src/app/app.config.ts'),
    ).toContain('provideCharts(withDefaultRegisterables())');
  });
});

['app', 'second-app'].forEach((projectName) => {
  describe(`ng-add-project-setup, 'project=${projectName}'`, () => {
    let runner: SchematicTestRunner;
    let log: string[] = [];

    beforeEach(() => {
      log = [];
      runner = new SchematicTestRunner(
        'schematics',
        require.resolve('../collection.json'),
      );
      runner.logger.subscribe(({ message }) => log.push(message));
    });

    it(`should add provideCharts`, async () => {
      let tree = await createTestApp(runner);
      const appModulePath = `projects/${projectName}/src/app/app.config.ts`;
      let actualAppModulePath = tree.read(appModulePath)?.toString();

      expect(actualAppModulePath).not.toContain('provideCharts');

      tree = await runner.runSchematic(
        'ng-add-setup-project',
        projectName ? { project: projectName } : {},
        tree,
      );
      actualAppModulePath = tree.read(appModulePath)?.toString();
      expect(actualAppModulePath).toContain(
        'provideCharts(withDefaultRegisterables())',
      );
    });
  });
});
