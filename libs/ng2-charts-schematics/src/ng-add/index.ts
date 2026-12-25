import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import {
  NodePackageInstallTask,
  RunSchematicTask,
} from '@angular-devkit/schematics/tasks';
import { Schema } from './schema';
import { resolveProject } from './project';
import { addPackageToPackageJson } from '../utils/package-config';

const NG2_CHARTS_VERSION = '12.0.0';
const CHARTJS_VERSION = '4.3.0';

/**
 * This is executed when `ng add ng2-charts` is run.
 * It installs all dependencies in the 'package.json' and runs 'ng-add-setup-project' schematic.
 */
export default function ngAdd(options: Schema): Rule {
  return async (tree: Tree, context: SchematicContext) => {
    const project = await resolveProject(tree, options.project);

    addPackageToPackageJson(tree, 'ng2-charts', `^${NG2_CHARTS_VERSION}`);
    addPackageToPackageJson(tree, 'chart.js', `^${CHARTJS_VERSION}`);

    context.addTask(
      new RunSchematicTask('ng-add-setup-project', { ...options, project }),
      [context.addTask(new NodePackageInstallTask())],
    );
  };
}
