import initResolve, {
  type ResolveService,
} from 'common-services/services/resolve.js';
import { type LogService } from 'common-services/services/log.js';
import { name, autoService, singleton, location } from 'knifecycle';
import { type WhookURL } from '@whook/whook';
import { map } from 'zresult';

export interface WatchResolveDependencies {
  MAIN_FILE_URL: WhookURL;
  RESTARTS_COUNTER: number;
  log: LogService;
}

async function initWatchResolve({
  MAIN_FILE_URL,
  RESTARTS_COUNTER,
  log,
}: WatchResolveDependencies): Promise<ResolveService> {
  const baseResolve = await initResolve({ MAIN_FILE_URL, log });

  return function watchResolve(...args: Parameters<typeof baseResolve>) {
    return map(baseResolve(...args), (result) => {
      return (
        result +
        (RESTARTS_COUNTER ? '?restartsCounter=' + RESTARTS_COUNTER : '')
      );
    });
  };
}

export default location(
  singleton(name('resolve', autoService(initWatchResolve))),
  import.meta.url,
);
