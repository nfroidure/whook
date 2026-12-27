/** This function supposes a particular module format but
 * this is a will trade off to rely on convention instead of
 * reading exports in the module `package.json`
 */
export function eventuallyReduceToModuleRelativePath(modulePath: string) {
  const result = modulePath.match(/\/node_modules(?:\/(@[^/]+)|)\/([^/]+)\//);

  if (result) {
    modulePath = modulePath.replace(/.*\/node_modules\//, '');

    if (modulePath.endsWith('/dist/index.js')) {
      modulePath = modulePath.replace(/\/dist\/index.js$/, '');
    } else if (
      modulePath.startsWith(
        `${result[1] ? `${result[1]}/` : ''}${result[2]}/dist/`,
      )
    ) {
      modulePath = modulePath.replace(
        `${result[1] ? `${result[1]}/` : ''}${result[2]}/dist/`,
        `${result[1] ? `${result[1]}/` : ''}${result[2]}/`,
      );
    }
  }

  return modulePath;
}
