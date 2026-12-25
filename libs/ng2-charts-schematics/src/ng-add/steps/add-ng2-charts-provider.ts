import { Rule, Tree } from '@angular-devkit/schematics';
import { Schema } from '../schema';
import { resolveProject } from '../project';
import { addRootProvider } from '@schematics/angular/utility';

const PACKAGE_NAME = 'ng2-charts';

/**
 * Patches `app.config.ts` by adding our provider
 */
export function addChartsProviderToMain(options: Schema): Rule {
  return async (host: Tree) => {
    const projectName = await resolveProject(host, options.project);

    return addRootProvider(projectName, ({ code, external }) => {
      return code`${external('provideCharts', PACKAGE_NAME)}(${external('withDefaultRegisterables', PACKAGE_NAME)}())`;
    });
  };
}
