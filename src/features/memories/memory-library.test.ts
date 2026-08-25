import { describe, expect, it, vi } from 'vitest';

import { createMemoryLibrary, type NativeBridge } from './memory-library';

const nativeRecord = {
  id: 'memory-1',
  originalName: 'evening.png',
  managedPath: 'C:\\AppData\\Desiderium\\memories\\hash.png',
  mimeType: 'image/png',
  width: 1200,
  height: 800,
  importedAt: '2026-08-24T20:00:00.000Z',
  capturedAt: '2021-07-03T18:04:59+05:30',
  orientation: 6,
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
    const library = createMemoryLibrary(
      bridgeWith({ list_memories: { memories: [nativeRecord], startupNotice: null } }),
    );

    const memories = await library.list();

    expect(memories).toEqual({
      memories: [
        {
          ...nativeRecord,
          imageUrl: 'asset://local/C%3A%5CAppData%5CDesiderium%5Cmemories%5Chash.png',
        },
      ],
      startupNotice: null,
    });
  });

  it('returns a deliberate empty library outside the desktop shell', async () => {
    const library = createMemoryLibrary({
      ...bridgeWith({}),
      isTauri: () => false,
    });

    await expect(library.list()).resolves.toEqual({ memories: [], startupNotice: null });
    await expect(library.import()).rejects.toThrow('desktop application');
    await expect(library.remove('memory-1')).rejects.toThrow('desktop application');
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

  it('removes a managed memory by identifier through the native boundary', async () => {
    const invoke = vi.fn().mockResolvedValue({
      removedId: 'memory-1',
      cleanupPending: false,
    });
    const library = createMemoryLibrary({
      ...bridgeWith({}),
      invoke,
    });

    await expect(library.remove('memory-1')).resolves.toEqual({
      removedId: 'memory-1',
      cleanupPending: false,
    });
    expect(invoke).toHaveBeenCalledWith('remove_memory', { memoryId: 'memory-1' });
  });
});
