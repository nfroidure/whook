import {
  Knifecycle,
  alsoInject,
  constant,
  type Dependencies,
} from 'knifecycle';
import { cwd, exit, stderr, stdin, stdout, argv as _argv } from 'node:process';
import { printStackTrace } from 'yerror';
import initQueryParserBuilder from './services/queryParserBuilder.js';
import initCommandRunner from './services/commandRunner.js';
export { initCommandRunner };
import initLog, {
  DEFAULT_LOG_ROUTING,
  DEFAULT_LOG_CONFIG,
  type LogService,
} from 'common-services/services/log.js';
import initTime from 'common-services/services/time.js';
import initRandom from 'common-services/services/random.js';
import initDelay from 'common-services/services/delay.js';
import initResolve from 'common-services/services/resolve.js';
import initImporter from 'common-services/services/importer.js';
import initAppConfig from 'application-services/services/APP_CONFIG.js';
import initEnv from 'application-services/services/ENV.js';
import initProcess from 'application-services/services/process.js';
import initProcessEnv from 'application-services/services/PROCESS_ENV.js';
import initProjectDir from 'application-services/services/PROJECT_DIR.js';
import initHTTPRouter, {
  SEARCH_SEPARATOR,
  PATH_SEPARATOR,
} from './services/httpRouter.js';
import initErrorHandler from './services/errorHandler.js';
import initHTTPTransaction from './services/httpTransaction.js';
import initObfuscatorService from './services/obfuscator.js';
import initAPMService from './services/apm.js';
import initSchemaValidators from './services/schemaValidators.js';
export {
  DEFAULT_ERROR_URI,
  DEFAULT_HELP_URI,
  DEFAULT_ERRORS_DESCRIPTORS,
  DEFAULT_DEFAULT_ERROR_CODE,
} from './services/errorHandler.js';
import initHTTPServer from './services/httpServer.js';
export { initHTTPServer };
export { DEFAULT_HTTP_SERVER_OPTIONS } from './services/httpServer.js';
import initHTTPSServer from './services/httpsServer.js';
export { initHTTPSServer };
export { DEFAULT_HTTPS_SERVER_OPTIONS } from './services/httpsServer.js';
import initSSLCertificates from './services/SSL_CERTIFICATES.js';
export { initSSLCertificates };
import initPort from './services/PORT.js';
import initHost from './services/HOST.js';
import initAvailablePort from './services/AVAILABLE_PORT.js';
import initInternalIP from './services/INTERNAL_IP.js';
import initProxiedENV from './services/PROXIED_ENV.js';
import initWhookResolvedPlugins, {
  WHOOK_DEFAULT_PLUGINS,
  WHOOK_PROJECT_PLUGIN_NAME,
} from './services/WHOOK_RESOLVED_PLUGINS.js';
import initDefinitions from './services/DEFINITIONS.js';
export * from './services/DEFINITIONS.js';
export type * from './services/DEFINITIONS.js';
import initCreateDirectoryFilesWalker from './services/createDirectoryFilesWalker.js';
export * from './services/createDirectoryFilesWalker.js';
export type * from './services/createDirectoryFilesWalker.js';
export { initCreateDirectoryFilesWalker };
import initRoutesDeclarations from './services/ROUTES_DECLARATIONS.js';
export { initRoutesDeclarations };
export * from './services/ROUTES_DECLARATIONS.js';
export type * from './services/ROUTES_DECLARATIONS.js';
import initRoutesWrappers from './services/ROUTES_WRAPPERS.js';
export { initRoutesWrappers };
export * from './services/ROUTES_WRAPPERS.js';
import initRoutesHandlers from './services/ROUTES_HANDLERS.js';
export { initRoutesHandlers };
export * from './services/ROUTES_HANDLERS.js';
import initCommandsDeclarations from './services/COMMANDS_DECLARATIONS.js';
export { initCommandsDeclarations };
export * from './services/COMMANDS_DECLARATIONS.js';
export type * from './services/COMMANDS_DECLARATIONS.js';
import initCommandsHandlers from './services/COMMANDS_HANDLERS.js';
export { initCommandsHandlers };
export * from './services/COMMANDS_HANDLERS.js';
export type * from './services/COMMANDS_HANDLERS.js';
import initCommandsWrappers from './services/COMMANDS_WRAPPERS.js';
export { initCommandsWrappers };
export * from './services/COMMANDS_WRAPPERS.js';
export type * from './services/COMMANDS_WRAPPERS.js';
import initCronsDeclarations from './services/CRONS_DECLARATIONS.js';
export { initCronsDeclarations };
export * from './services/CRONS_DECLARATIONS.js';
export type * from './services/CRONS_DECLARATIONS.js';
import initCronsWrappers from './services/CRONS_WRAPPERS.js';
export { initCronsWrappers };
export * from './services/CRONS_WRAPPERS.js';
export type * from './services/CRONS_WRAPPERS.js';
import initCronsHandlers from './services/CRONS_HANDLERS.js';
export { initCronsHandlers };
export * from './services/CRONS_HANDLERS.js';
import initConsumersDeclarations from './services/CONSUMERS_DECLARATIONS.js';
export { initConsumersDeclarations };
export * from './services/CONSUMERS_DECLARATIONS.js';
export type * from './services/CONSUMERS_DECLARATIONS.js';
import initConsumersWrappers from './services/CONSUMERS_WRAPPERS.js';
export { initConsumersWrappers };
export * from './services/CONSUMERS_WRAPPERS.js';
import initConsumersHandlers from './services/CONSUMERS_HANDLERS.js';
export { initConsumersHandlers };
export * from './services/CONSUMERS_HANDLERS.js';
import initTransformersDeclarations from './services/TRANSFORMERS_DECLARATIONS.js';
export { initTransformersDeclarations };
export * from './services/TRANSFORMERS_DECLARATIONS.js';
export type * from './services/TRANSFORMERS_DECLARATIONS.js';
import initTransformersWrappers from './services/TRANSFORMERS_WRAPPERS.js';
export { initTransformersWrappers };
export * from './services/TRANSFORMERS_WRAPPERS.js';
import initTransformersHandlers from './services/TRANSFORMERS_HANDLERS.js';
export { initTransformersHandlers };
export * from './services/TRANSFORMERS_HANDLERS.js';
import initWrappersDeclarations from './services/WRAPPERS_DECLARATIONS.js';
export { initWrappersDeclarations };
export * from './services/WRAPPERS_DECLARATIONS.js';
export type * from './services/WRAPPERS_DECLARATIONS.js';
import initMainHandler from './services/MAIN_HANDLER.js';
export { initMainHandler };
export * from './services/MAIN_HANDLER.js';
export type * from './services/MAIN_HANDLER.js';
import initRouteInvoker from './services/routeInvoker.js';
export { initRouteInvoker };
export * from './services/routeInvoker.js';
export type * from './services/routeInvoker.js';
export * from './services/schemaValidators.js';
import initLoggerService from './services/logger.js';
import initExitService from './services/exit.js';
import initAutoload from './services/_autoload.js';
import initGetPing, {
  definition as getPingDefinition,
} from './routes/getPing.js';
import initGetOpenAPI, {
  definition as getOpenAPIDefinition,
} from './routes/getOpenAPI.js';
import { identity } from './libs/utils.js';
import { parseArgs } from './libs/args.js';
import './types/errors.js';

export * from './libs/args.js';
export * from './libs/body.js';
export * from './libs/coercion.js';
export * from './libs/constants.js';
export * from './libs/declarations.js';
export * from './libs/environments.js';
export * from './libs/hash.js';
export * from './libs/headers.js';
export * from './libs/openapi.js';
export * from './libs/router.js';
export * from './libs/utils.js';
export * from './libs/validation.js';
export * from './libs/wrappers.js';
export * from './services/queryParserBuilder.js';
export type * from './libs/args.js';
export type * from './libs/declarations.js';
export type * from './libs/environments.js';
export type * from './libs/openapi.js';
export type * from './libs/validation.js';
export type * from './services/_autoload.js';
export type * from './services/AVAILABLE_PORT.js';
export type * from './services/DEFINITIONS.js';
export type * from './services/HOST.js';
export type * from './services/httpServer.js';
export type * from './services/httpsServer.js';
export type * from './services/INTERNAL_IP.js';
export type * from './services/PORT.js';
export type * from './services/PROXIED_ENV.js';
export type * from './services/routeInvoker.js';
export type * from './services/schemaValidators.js';
export type * from './services/SSL_CERTIFICATES.js';
export type * from './services/WHOOK_RESOLVED_PLUGINS.js';
export type * from './types/base.js';
export type * from './types/commands.js';
export type * from './types/consumers.js';
export type * from './types/crons.js';
export type * from './types/http.js';
export type * from './types/openapi.js';
export type * from './types/routes.js';
export type * from './types/transformers.js';
export type * from './types/wrappers.js';
export { SEARCH_SEPARATOR, PATH_SEPARATOR, initHTTPRouter };
export type * from './services/httpRouter.js';
export { initHTTPTransaction };
export type * from './services/httpTransaction.js';
export type * from './services/obfuscator.js';
export { initObfuscatorService };
export type * from './services/apm.js';
export { initAPMService };
export type * from './services/errorHandler.js';
export { initErrorHandler };
export { initQueryParserBuilder };

import initBaseURL from './services/BASE_URL.js';
export { initBaseURL };
export * from './services/BASE_URL.js';
export type * from './services/BASE_URL.js';
export {
  WHOOK_DEFAULT_PLUGINS,
  WHOOK_PROJECT_PLUGIN_NAME,
  initWhookResolvedPlugins,
  initGetPing,
  getPingDefinition,
  initGetOpenAPI,
  getOpenAPIDefinition,
  initAutoload,
  initDefinitions,
  initProxiedENV,
  initAvailablePort,
  initPort,
  initInternalIP,
  initHost,
};

export const WHOOK_DEFAULT_INJECTED_NAMES = [
  'httpServer',
  '?cronRunner',
  'process',
];

/* Architecture Note #1: Main file
The Whook's main file exports :
- its specific types,
- its specific `knifecycle` compatible services,
- a few bootstrapping functions designed to be customizable.
*/

/* Architecture Note #1.1: Process run
Whook exposes a `runProcess` function to programmatically spawn
 its process. It is intended to be reusable and injectable so
 that projects can override the whole `whook` default behavior.
*/
export async function runProcess<
  D extends Dependencies,
  T extends Knifecycle = Knifecycle,
>(
  innerPrepareEnvironment: ($?: T) => Promise<T> = prepareEnvironment,
  innerPrepareProcess: (
    injectedNames: string[],
    $: T,
  ) => Promise<D> = prepareProcess,
  injectedNames: string[] = WHOOK_DEFAULT_INJECTED_NAMES,
  argv: typeof _argv = _argv,
): Promise<D> {
  const args = parseArgs(argv);
  let servicesNames = injectedNames;

  if (args.rest[0] === '__inject') {
    servicesNames = (args.rest[1] || '')
      .split(',')
      .map((s) => s.trim())
      .filter(identity);
  } else if (args.rest[0]) {
    servicesNames = ['commandRunner'];
  }

  try {
    const $ = await innerPrepareEnvironment();

    $.register(constant('PROCESS_NAME', 'whook'));
    $.register(constant('args', args));
    $.register(constant('stdin', stdin));
    $.register(constant('stdout', stdout));
    $.register(constant('stderr', stderr));

    if (args.rest[0]) {
      const commandName = args.rest[0]?.endsWith('Command')
        ? args.rest[0]
        : args.rest[0]
          ? `${args.rest[0]}Command`
          : undefined;
      $.register(
        alsoInject(
          [
            `MAIN_DEFINITION>MAIN_DEFINITION_${commandName}`,
            `MAIN_HANDLER>MAIN_HANDLER_${commandName}`,
          ],
          initCommandRunner,
        ),
      );
    }

    const services = await innerPrepareProcess([...new Set(servicesNames)], $);

    return { $instance: $, ...services } as unknown as D;
  } catch (err) {
    stderr.write(
      `'💀 - Cannot launch the process: ${printStackTrace(err)}.
Run with "DEBUG=whook" for more debugging context.`,
    );
    exit(1);
  }
}

/* Architecture Note #1.2: Process preparation
Whook exposes a `prepareProcess` function to create its
 configuration. It takes eventually additional injections that
 would be required at a higher level and a
 [Knifecycle](https://github.com/nfroidure/knifecycle)
 containing the bootstrapped environment and allowing
 to complete and run the process.
*/
/**
 * Runs the Whook's process
 * @param {Array<String>} servicesNames
 * Root dependencies names to instanciate and return
 * @param {Knifecycle} $
 * The Knifecycle instance to use for the run
 * @returns Object
 * A promise of the injected services
 */
export async function prepareProcess<
  D extends Dependencies,
  T extends Knifecycle,
>(servicesNames: string[], $: T): Promise<D> {
  const { log, ...services } = await $.run<{
    log: LogService;
  }>([...new Set([...servicesNames, 'log'])]);

  log('warning', 'On air 🚀🌕');

  return { $instance: $, log, ...services } as unknown as D;
}

/* Architecture Note #1.3: Process environments
The Whook `prepareEnvironment` function aims to provide the complete
 process environment without effectively planning its run. It allows
 to use that environment for testing or build purposes. It also
 provides a chance to override some services/constants
 before actually preparing the server in actual projects main file.
 */
/**
 * Prepare the Whook process environment
 * @param {Knifecycle} $
 * The Knifecycle instance to set the various services
 * @returns Promise<Knifecycle>
 * A promise of the Knifecycle instance
 */
export async function prepareEnvironment<T extends Knifecycle>(
  $: T = new Knifecycle() as T,
): Promise<T> {
  /* Architecture Note #2: Services initializers
  Whook's embed a few default initializers proxied from
   `common-services`, `@whook/*` or its own `src/services`
   folder. It can be wrapped or overridden, at will, later
   in a project using overrides.
   */
  [
    initProcessEnv,
    initProjectDir,
    initWhookResolvedPlugins,
    initLog,
    initTime,
    initRandom,
    initDelay,
    initProcess,
    initSchemaValidators,
    initHTTPRouter,
    initHTTPTransaction,
    initHTTPServer,
    initHTTPSServer,
    initSSLCertificates,
    initErrorHandler,
    initEnv,
    initObfuscatorService,
    initAPMService,
    initQueryParserBuilder,
    initCreateDirectoryFilesWalker,
    initRoutesDeclarations,
    initWrappersDeclarations,
    initCommandsDeclarations,
    initCronsDeclarations,
    initConsumersDeclarations,
    initTransformersDeclarations,
    initBaseURL,
  ].forEach($.register.bind($));

  $.register(constant('INITIALIZER_PATH_MAP', {}));

  /* Architecture Note #2.3: the `PWD` constant
  The Whook server heavily rely on the process working directory
   to dynamically load contents. We are making it available to
   the DI system as a constant.
   */
  const PWD = cwd();
  $.register(constant('PWD', PWD));

  /* Architecture Note #2.4: the `resolve` service
  Whook uses the `common-services` `resolve` service to allow
   to easily mock/decorate all ESM resolutions.
   */
  $.register(initResolve);

  /* Architecture Note #2.5: the `importer` service
  Whook uses the `common-services` `importer` service to allow
   to easily mock/decorate all ESM dynamic imports.
   */
  $.register(initImporter);

  /* Architecture Note #2.6: the `exit` service
  Whook uses a built in `exit` service to allow
   to easily mock/decorate the app exit.
   */
  $.register(initExitService);

  /* Architecture Note #2.7: the `logger` service
  Whook uses a built-in `logger` service to allow
   to easily route the application logs for the 
   `common-services` provided `log` service.
   */
  $.register(constant('LOG_ROUTING', DEFAULT_LOG_ROUTING));
  $.register(constant('LOG_CONFIG', DEFAULT_LOG_CONFIG));
  $.register(initLoggerService);

  /* Architecture Note #2.8: The `CONFIG` service
    Loading the configuration files is done according to the `APP_ENV`
     environment variable. It basically requires a configuration hash
     where the keys are JSON formattable constants.
    */
  $.register(initAppConfig);

  /* Architecture Note #2.6: the `WHOOK_PLUGINS` constant
  The Whook `$autoload` service needs to know where to look up
   for things like commands / routes /services etc...
  The `WHOOK_PLUGINS` constant allows you to give the name of
   some modules that embrace the Whook folder structure allowing
   you to just install Whook's plugins to get them automatically
   loaded.
   */
  $.register(constant('WHOOK_PLUGINS', WHOOK_DEFAULT_PLUGINS));

  return $;
}
