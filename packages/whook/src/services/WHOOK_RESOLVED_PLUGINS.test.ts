import { describe, test, beforeEach, jest, expect } from '@jest/globals';
import initWhookPluginsPaths, {
  WHOOK_PROJECT_PLUGIN_NAME,
  type WhookResolvedPluginsDependencies,
} from './WHOOK_RESOLVED_PLUGINS.js';
import { YError } from 'yerror';
import { type LogService, type ResolveService } from 'common-services';
import { ok } from 'zresult';

describe('WHOOK_RESOLVED_PLUGINS', () => {
  const MAIN_FILE_URL = 'file:///home/whoiam/project/src/index.ts';
  const log = jest.fn<LogService>();
  const resolve = jest.fn<ResolveService>();
  const readFile = jest.fn<WhookResolvedPluginsDependencies['readFile']>();
  const findPackageJSON = jest.fn<(path: string | URL) => string>();

  beforeEach(() => {
    log.mockReset();
    resolve.mockReset();
    readFile.mockReset();
    findPackageJSON.mockReset();
  });

  describe('should work', () => {
    test('with no plugin at all', async () => {
      const WHOOK_RESOLVED_PLUGINS = await initWhookPluginsPaths({
        MAIN_FILE_URL,
        WHOOK_PLUGINS: [],
        resolve,
        readFile,
        findPackageJSON,
        log,
      });

      expect({
        WHOOK_RESOLVED_PLUGINS,
        logCalls: log.mock.calls.filter(([type]) => !type.endsWith('stack')),
        resolveCalls: resolve.mock.calls,
        readFileCallsLength: readFile.mock.calls.length,
        findPackageJSONCalls: findPackageJSON.mock.calls,
      }).toMatchInlineSnapshot(`
       {
         "WHOOK_RESOLVED_PLUGINS": {},
         "findPackageJSONCalls": [],
         "logCalls": [],
         "readFileCallsLength": 0,
         "resolveCalls": [],
       }
      `);
    });

    test('with some plugins', async () => {
      resolve.mockReturnValueOnce(
        ok('file:///var/lib/node/node_modules/@whook/graphql/dist/index.js'),
      );
      resolve.mockReturnValueOnce(
        ok('file:///var/lib/node/node_modules/@whook/whook/dist/index.js'),
      );
      findPackageJSON.mockReturnValueOnce('@package1');
      readFile.mockResolvedValueOnce(
        Buffer.from(
          JSON.stringify({
            exports: {
              './routes/*.js': './dist/routes/*.js',
              './wrappers/*.js': './dist/wrappers/*.js',
              './libs/*.js': './dist/libs/*.js',
            },
          }),
        ),
      );
      findPackageJSON.mockReturnValueOnce('@package2');
      readFile.mockResolvedValueOnce(
        Buffer.from(
          JSON.stringify({
            exports: {
              './services/*.js': './dist/services/*.js',
              './libs/*.js': './dist/libs/*.js',
            },
          }),
        ),
      );
      findPackageJSON.mockReturnValueOnce('@package3');
      readFile.mockResolvedValueOnce(
        Buffer.from(
          JSON.stringify({
            exports: {
              './routes/*.js': './dist/routes/*.js',
            },
          }),
        ),
      );

      const WHOOK_RESOLVED_PLUGINS = await initWhookPluginsPaths({
        MAIN_FILE_URL,
        WHOOK_PLUGINS: [
          WHOOK_PROJECT_PLUGIN_NAME,
          '@whook/graphql',
          '@whook/whook',
        ],
        resolve,
        readFile,
        findPackageJSON,
        log,
      });

      expect({
        WHOOK_RESOLVED_PLUGINS,
        logCalls: log.mock.calls.filter(([type]) => !type.endsWith('stack')),
        resolveCalls: resolve.mock.calls,
        readFileCallsLength: readFile.mock.calls.length,
        findPackageJSONCalls: findPackageJSON.mock.calls,
      }).toMatchInlineSnapshot(`
       {
         "WHOOK_RESOLVED_PLUGINS": {
           "@whook/graphql": {
             "mainURL": "file:///var/lib/node/node_modules/@whook/graphql/dist/index.js",
             "types": [
               "services",
             ],
           },
           "@whook/whook": {
             "mainURL": "file:///var/lib/node/node_modules/@whook/whook/dist/index.js",
             "types": [
               "routes",
             ],
           },
           "__project__": {
             "mainURL": "file:///home/whoiam/project/src/index.ts",
             "types": [
               "routes",
               "wrappers",
             ],
           },
         },
         "findPackageJSONCalls": [
           [
             "file:///home/whoiam/project/src/index.ts",
           ],
           [
             "file:///var/lib/node/node_modules/@whook/graphql/dist/index.js",
           ],
           [
             "file:///var/lib/node/node_modules/@whook/whook/dist/index.js",
           ],
         ],
         "logCalls": [
           [
             "debug",
             "➰ - Plugin "__project__" source with "routes, wrappers" types.",
           ],
           [
             "debug",
             "➰ - Plugin "@whook/graphql" source with "services" types.",
           ],
           [
             "debug",
             "➰ - Plugin "@whook/whook" source with "routes" types.",
           ],
         ],
         "readFileCallsLength": 3,
         "resolveCalls": [
           [
             "@whook/graphql",
           ],
           [
             "@whook/whook",
           ],
         ],
       }
      `);
    });
  });

  describe('should fail', () => {
    test('with not existing plugin', async () => {
      resolve.mockImplementationOnce(() => {
        throw new YError('E_NO_MODULE');
      });

      try {
        await initWhookPluginsPaths({
          MAIN_FILE_URL,
          WHOOK_PLUGINS: ['@whook/unreal'],
          resolve,
          readFile,
          findPackageJSON,
          log,
        });

        throw new YError('E_UNEXPECTED_SUCCESS');
      } catch (err) {
        expect({
          errorCode: (err as YError).code,
          errorDebug: (err as YError).debug,
          logCalls: log.mock.calls.filter(([type]) => !type.endsWith('stack')),
          resolveCalls: resolve.mock.calls,
          readFileCallsLength: readFile.mock.calls.length,
          findPackageJSONCalls: findPackageJSON.mock.calls,
        }).toMatchInlineSnapshot(`
         {
           "errorCode": "E_BAD_WHOOK_PLUGIN",
           "errorDebug": [
             "@whook/unreal",
           ],
           "findPackageJSONCalls": [],
           "logCalls": [
             [
               "error",
               "❌ - Plugin "@whook/unreal" couldn't be resolved.",
             ],
           ],
           "readFileCallsLength": 0,
           "resolveCalls": [
             [
               "@whook/unreal",
             ],
           ],
         }
        `);
      }
    });
  });
});
