import { autoService, location } from 'knifecycle';
import { opendir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { settle, unwrap } from 'zresult';

export type DirectoryFile = URL;
export type DirectoryFilesWalker = AsyncGenerator<DirectoryFile, void, unknown>;
export type CreateDirectoryFilesWalkerService = (
  url: URL,
) => DirectoryFilesWalker;

async function initCreateDirectoryFilesWalker(): Promise<CreateDirectoryFilesWalkerService> {
  async function* createDirectoryFilesWalker(url: URL) {
    const dir = unwrap(
      await settle(
        opendir(url, {
          recursive: true,
        }),
        'E_BAD_DIR',
      ),
    );

    for await (const dirent of dir) {
      if (!dirent.isFile()) {
        continue;
      }

      yield pathToFileURL(join(dirent.parentPath, dirent.name));
    }
  }

  return createDirectoryFilesWalker;
}

export default location(
  autoService(initCreateDirectoryFilesWalker),
  import.meta.url,
);
