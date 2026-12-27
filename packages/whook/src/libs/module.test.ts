import { describe, test, expect } from '@jest/globals';
import { eventuallyReduceToModuleRelativePath } from './module.js';

describe('eventuallyReduceToModuleRelativePath', () => {
  test('should work with empty path', () => {
    expect(eventuallyReduceToModuleRelativePath('')).toMatchInlineSnapshot(
      `""`,
    );
  });

  test('should leave project path as is', () => {
    expect(
      eventuallyReduceToModuleRelativePath(
        '/home/whoami/project/dist/module.js',
      ),
    ).toMatchInlineSnapshot(`"/home/whoami/project/dist/module.js"`);
  });

  test('should change module path', () => {
    expect(
      eventuallyReduceToModuleRelativePath(
        '/home/whoami/project/node_modules/module/dist/module.js',
      ),
    ).toMatchInlineSnapshot(`"module/module.js"`);
  });

  test('should change scoped module path', () => {
    expect(
      eventuallyReduceToModuleRelativePath(
        '/home/whoami/project/node_modules/@scope/module/dist/module.js',
      ),
    ).toMatchInlineSnapshot(`"@scope/module/module.js"`);
  });

  test('should reduce module path to its index', () => {
    expect(
      eventuallyReduceToModuleRelativePath(
        '/home/whoami/project/node_modules/module/dist/index.js',
      ),
    ).toMatchInlineSnapshot(`"module"`);
  });

  test('should reduce module path to its index', () => {
    expect(
      eventuallyReduceToModuleRelativePath(
        '/home/whoami/project/node_modules/@scope/module/dist/index.js',
      ),
    ).toMatchInlineSnapshot(`"@scope/module"`);
  });

  test('should reduce module urls too', () => {
    expect(
      eventuallyReduceToModuleRelativePath(
        'file:///home/whoami/project/node_modules/application-services/dist/services/timeMock.js',
      ),
    ).toMatchInlineSnapshot(`"application-services/services/timeMock.js"`);
  });
});
