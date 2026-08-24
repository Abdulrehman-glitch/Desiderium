import { describe, expect, it } from 'vitest';

import { createMemoryLibrary, type NativeBridge } from './memory-library';

const nativeRecord = {
  id: 'memory-1',
  originalName: 'evening.png',
  managedPath: 'C:\\AppData\\Desiderium\\memories\\hash.png',
  mimeType: 'image/png',
  width: 1200,
  height: 800,
  importedAt: '2026-08-24T20:00:00.000Z',
};

function bridgeWith(responseByCommand: Readonly<Record<string, unknown>>): NativeBridge {
  return {
    isTauri: () => true,
    convertFileSrc: (path) => `asset://local/${encodeURIComponent(path)}`,
    invoke: <T>(command: string) => Promise.resolve(responseByCommand[command] as T),
  };
}

describe('createMemoryLibrary', () => {
  it('converts managed native paths into displayable asset URLs', async () => {
    const library = createMemoryLibrary(bridgeWith({ list_memories: [nativeRecord] }));

    const memories = await library.list();

    expect(memories).toEqual([
      {
        ...nativeRecord,
        imageUrl: 'asset://local/C%3A%5CAppData%5CDesiderium%5Cmemories%5Chash.png',
      },
    ]);
  });

  it('returns a deliberate empty library outside the desktop shell', async () => {
    const library = createMemoryLibrary({
      ...bridgeWith({}),
      isTauri: () => false,
    });

    await expect(library.list()).resolves.toEqual([]);
    await expect(library.import()).rejects.toThrow('desktop application');
  });

  it('converts newly imported records without requiring a second native request', async () => {
    const library = createMemoryLibrary(
      bridgeWith({
        import_memories: {
          imported: [nativeRecord],
          duplicateCount: 1,
          failures: [],
        },
      }),
    );

    const report = await library.import();

    expect(report.imported[0]?.imageUrl).toContain('asset://local/');
    expect(report.duplicateCount).toBe(1);
  });
});
