import { SchematicsException, Tree } from '@angular-devkit/schematics';
import { getWorkspace } from '@schematics/angular/utility/workspace';
import { noProject } from './messages';

export async function resolveProject(
  tree: Tree,
  requested?: string,
): Promise<string> {
  const { projects, extensions } = await getWorkspace(tree);
  const defaultProject = extensions['defaultProject'];
  const name =
    requested ||
    (typeof defaultProject === 'string' && defaultProject) ||
    (projects.size === 1 && projects.keys().next().value);

  if (!name) {
    throw new SchematicsException('Specify the target project with --project.');
  }
  if (!projects.has(name)) {
    throw new SchematicsException(noProject(name));
  }
  return name;
}
