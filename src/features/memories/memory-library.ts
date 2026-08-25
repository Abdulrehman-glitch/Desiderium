import { convertFileSrc, invoke, isTauri } from '@tauri-apps/api/core';

export interface NativeMemoryRecord {
  readonly id: string;
  readonly originalName: string;
  readonly managedPath: string;
  readonly mimeType: string;
  readonly width: number;
  readonly height: number;
  readonly importedAt: string;
  readonly capturedAt: string | null;
  readonly orientation: number | null;
}

export interface MemoryRecord extends NativeMemoryRecord {
  readonly imageUrl: string;
}

export interface ImportFailure {
  readonly fileName: string;
  readonly message: string;
}

interface NativeImportReport {
  readonly imported: readonly NativeMemoryRecord[];
  readonly duplicateCount: number;
  readonly failures: readonly ImportFailure[];
}

interface NativeLibrarySnapshot {
  readonly memories: readonly NativeMemoryRecord[];
  readonly startupNotice: string | null;
}

export interface ImportReport {
  readonly imported: readonly MemoryRecord[];
  readonly duplicateCount: number;
  readonly failures: readonly ImportFailure[];
}

export interface RemovalReport {
  readonly removedId: string;
  readonly cleanupPending: boolean;
}

export interface LibrarySnapshot {
  readonly memories: readonly MemoryRecord[];
  readonly startupNotice: string | null;
}

export interface MemoryLibrary {
  list(): Promise<LibrarySnapshot>;
  import(): Promise<ImportReport>;
  remove(memoryId: string): Promise<RemovalReport>;
}

export interface NativeBridge {
  isTauri(): boolean;
  invoke<T>(command: string, args?: Readonly<Record<string, unknown>>): Promise<T>;
  convertFileSrc(path: string): string;
}

function mapRecord(record: NativeMemoryRecord, bridge: NativeBridge): MemoryRecord {
  return {
    ...record,
    imageUrl: bridge.convertFileSrc(record.managedPath),
  };
}

export function createMemoryLibrary(bridge: NativeBridge): MemoryLibrary {
  return {
    async list() {
      if (!bridge.isTauri()) {
        return { memories: [], startupNotice: null };
      }

      const snapshot = await bridge.invoke<NativeLibrarySnapshot>('list_memories');
      return {
        memories: snapshot.memories.map((record) => mapRecord(record, bridge)),
        startupNotice: snapshot.startupNotice,
      };
    },
    async import() {
      if (!bridge.isTauri()) {
        throw new Error('Photograph import is available in the Desiderium desktop application.');
      }

      const report = await bridge.invoke<NativeImportReport>('import_memories');
      return {
        ...report,
        imported: report.imported.map((record) => mapRecord(record, bridge)),
      };
    },
    async remove(memoryId) {
      if (!bridge.isTauri()) {
        throw new Error('Photograph removal is available in the Desiderium desktop application.');
      }

      return bridge.invoke<RemovalReport>('remove_memory', { memoryId });
    },
  };
}

export const desktopMemoryLibrary = createMemoryLibrary({
  isTauri,
  invoke: (command, args) => invoke(command, args),
  convertFileSrc,
});
