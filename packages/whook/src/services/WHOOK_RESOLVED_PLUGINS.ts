import { readFile as _readFile } from 'node:fs/promises';
import { name, singleton, autoService, location } from 'knifecycle';
import { YError, printStackTrace } from 'yerror';
import { type ResolveService, type LogService } from 'common-services';
import { findPackageJSON as _findPackageJSON } from 'node:module';
import { type PackageJson } from 'type-fest';
import { pathToFileURL } from 'node:url';
import { ok, unwrap } from 'zresult';

/* Architecture Note #2.9.6.1: Plugins resolution

Whook auto loader can look for initializers in a list of
 plugins defined in the `WHOOK_PLUGINS` constant. This
 service checks their existence and computes once for all
 the details needed by the framework (to find services/handlers
 it provides).
*/

export const WHOOK_PROJECT_PLUGIN_NAME: WhookPluginName = '__project__';
export const WHOOK_DEFAULT_PLUGINS = [
  WHOOK_PROJECT_PLUGIN_NAME,
  '@whook/whook',
] as const satisfies WhookPluginsService;
export const WHOOK_FOLDERS = [
  'routes',
  'services',
  'wrappers',
  'consumers',
  'transformers',
  'commands',
  'crons',
] as const;

export type WhookPluginName = string & { _type?: 'whook_plugin' };
export type WhookURL = string & { _type?: 'whook_url' };
export type WhookPluginFolder = (typeof WHOOK_FOLDERS)[number];
export type WhookPluginsService = readonly WhookPluginName[];
export interface WhookResolvedPlugin {
  mainURL: WhookURL;
  types: WhookPluginFolder[];
}
export type WhookResolvedPluginsService = Record<
  WhookPluginName,
  WhookResolvedPlugin
>;
export interface WhookResolvedPluginsConfig {
  WHOOK_PLUGINS?: WhookPluginsService;
}
export type WhookResolvedPluginsDependencies = WhookResolvedPluginsConfig & {
  MAIN_FILE_URL: WhookURL;
  resolve: ResolveService;
  findPackageJSON: typeof _findPackageJSON;
  readFile: (path: URL) => Promise<Buffer>;
  log: LogService;
};

/**
 * Resolves the Whook plugins from their names
 * @param  {Object}   services
 * The service dependencies
 * @param  {Array<String>}   [services.WHOOK_PLUGINS]
 * The activated plugins
 * @param  {Function}   [services.log=noop]
 * An optional logging service
 * @return {Promise<string>}
 * A promise of a number representing the actual port.
 */
async function initWhookResolvedPlugins({
  MAIN_FILE_URL,
  WHOOK_PLUGINS = WHOOK_DEFAULT_PLUGINS,
  resolve,
  readFile = _readFile,
  findPackageJSON = _findPackageJSON,
  log,
}: WhookResolvedPluginsDependencies): Promise<WhookResolvedPluginsService> {
  const resolvedPlugins: WhookResolvedPluginsService = {};

  for (const pluginName of WHOOK_PLUGINS) {
    try {
      const resolveResult =
        pluginName === WHOOK_PROJECT_PLUGIN_NAME
          ? ok(MAIN_FILE_URL)
          : resolve(pluginName);
      const mainURL = unwrap(resolveResult);
      const types: WhookPluginFolder[] = [];
      const packageJSONPath = findPackageJSON(mainURL);

      if (!packageJSONPath) {
        throw new YError('E_NO_PACKAGE_JSON', [pluginName]);
      }

      const packageJSON = JSON.parse(
        (await readFile(pathToFileURL(packageJSONPath))).toString(),
      ) as PackageJson;

      if (
        packageJSON.exports &&
        typeof packageJSON.exports === 'object' &&
        !(packageJSON.exports instanceof Array)
      ) {
        for (const folder of WHOOK_FOLDERS) {
          if (packageJSON.exports[`./${folder}/*.js`]) {
            types.push(folder);
          }
        }

        log(
          'debug',
          `➰ - Plugin "${pluginName}" source with "${types.join(', ')}" types.`,
        );
      } else {
        log(
          'warning',
          `➰ - Plugin "${pluginName}" has no or bad exports definitions.`,
        );
      }

      resolvedPlugins[pluginName] = {
        mainURL,
        types,
      };
    } catch (err) {
      log('error', `❌ - Plugin "${pluginName}" couldn't be resolved.`);
      log('error-stack', printStackTrace(err));
      throw YError.wrap(err as Error, 'E_BAD_WHOOK_PLUGIN', [pluginName]);
    }
  }

  return resolvedPlugins;
}

export default location(
  singleton(
    name('WHOOK_RESOLVED_PLUGINS', autoService(initWhookResolvedPlugins)),
  ),
  import.meta.url,
);
