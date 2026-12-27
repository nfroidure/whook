/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, test, beforeEach, jest, expect } from '@jest/globals';
import * as _inquirer from '@inquirer/prompts';
import initAuthor from './author.js';
import { type LogService, type LockService } from 'common-services';
import { ok } from 'zresult';

describe('initAuthor', () => {
  const exec = jest.fn() as any;
  const lock = {
    take: jest.fn<LockService<unknown>['take']>(),
    release: jest.fn<LockService<unknown>['release']>(),
  };
  const inquirer = { input: jest.fn<(typeof _inquirer)['input']>() };
  const log = jest.fn<LogService>();

  beforeEach(() => {
    exec.mockReset();
    lock.take.mockReset();
    inquirer.input.mockReset();
    lock.release.mockReset();
    log.mockReset();
  });

  test('should work', async () => {
    exec.mockImplementationOnce(
      (_: unknown, cb: (err: Error | null, data?: string) => undefined) =>
        cb(null, 'Wayne Campbell'),
    );
    exec.mockImplementationOnce(
      (_: unknown, cb: (err: Error | null, data?: string) => undefined) =>
        cb(null, 'wayne@warner.com'),
    );
    lock.take.mockResolvedValueOnce(ok(undefined));
    inquirer.input.mockResolvedValueOnce('Wayne Campbell');
    inquirer.input.mockResolvedValueOnce('wayne@warner.com');
    lock.release.mockResolvedValueOnce(ok(undefined));

    const author = await initAuthor({
      inquirer: inquirer as unknown as typeof _inquirer,
      exec,
      lock,
      log,
    });

    expect({
      author,
      inquirerPromptCalls: inquirer.input.mock.calls,
      lockTakeCalls: lock.take.mock.calls,
      lockReleaseCalls: lock.release.mock.calls,
      execCalls: exec.mock.calls,
      logCalls: log.mock.calls.filter(([type]) => !type.endsWith('stack')),
    }).toMatchSnapshot();
  });

  test('should handle git failures', async () => {
    exec.mockImplementationOnce(
      (_: unknown, cb: (err: Error | null, data?: string) => undefined) =>
        cb(new Error('E_GIT_ERROR')),
    );
    exec.mockImplementationOnce(
      (_: unknown, cb: (err: Error | null, data?: string) => undefined) =>
        cb(new Error('E_GIT_ERROR')),
    );
    lock.take.mockResolvedValueOnce(ok(undefined));
    inquirer.input.mockResolvedValueOnce('Wayne Campbell');
    inquirer.input.mockResolvedValueOnce('wayne@warner.com');
    lock.release.mockResolvedValueOnce(ok(undefined));

    const author = await initAuthor({
      inquirer: inquirer as unknown as typeof _inquirer,
      exec,
      lock,
      log,
    });

    expect({
      author,
      inquirerPromptCalls: inquirer.input.mock.calls,
      lockTakeCalls: lock.take.mock.calls,
      lockReleaseCalls: lock.release.mock.calls,
      execCalls: exec.mock.calls,
      logCalls: log.mock.calls.filter(([type]) => !type.endsWith('stack')),
    }).toMatchSnapshot();
  });

  test('should release the lock on failure', async () => {
    exec.mockImplementationOnce(
      (_: unknown, cb: (err: Error | null, data?: string) => undefined) =>
        cb(null, 'Wayne Campbell'),
    );
    exec.mockImplementationOnce(
      (_: unknown, cb: (err: Error | null, data?: string) => undefined) =>
        cb(null, 'wayne@warner.com'),
    );
    lock.take.mockResolvedValueOnce(ok(undefined));
    inquirer.input.mockRejectedValueOnce(new Error('E_PROMPT_ERROR'));
    lock.release.mockResolvedValueOnce(ok(undefined));

    try {
      await initAuthor({
        inquirer: inquirer as unknown as typeof _inquirer,
        exec,
        lock,
        log,
      });
    } catch (err) {
      expect({
        err,
        inquirerPromptCalls: inquirer.input.mock.calls,
        lockTakeCalls: lock.take.mock.calls,
        lockReleaseCalls: lock.release.mock.calls,
        execCalls: exec.mock.calls,
        logCalls: log.mock.calls.filter(([type]) => !type.endsWith('stack')),
      }).toMatchInlineSnapshot(`
       {
         "err": [Error: E_PROMPT_ERROR],
         "execCalls": [
           [
             "git config --get user.name",
             [Function],
           ],
           [
             "git config --get user.email",
             [Function],
           ],
         ],
         "inquirerPromptCalls": [
           [
             {
               "default": "Wayne Campbell",
               "message": "What's your name?",
             },
           ],
         ],
         "lockReleaseCalls": [
           [
             "cli:input",
           ],
         ],
         "lockTakeCalls": [
           [
             "cli:input",
           ],
         ],
         "logCalls": [
           [
             "debug",
             "✍️ - Initializing author...",
           ],
         ],
       }
      `);
    }
  });
});
