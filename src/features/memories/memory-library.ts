import { convertFileSrc, invoke, isTauri } from '@tauri-apps/api/core';

export interface NativeMemoryRecord {
  readonly id: string;
  readonly originalName: string;
  readonly managedPath: string;
  readonly mimeType: string;
  readonly width: number;
  readonly height: number;
  readonly importedAt: string;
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

export interface ImportReport {
  readonly imported: readonly MemoryRecord[];
  readonly duplicateCount: number;
  readonly failures: readonly ImportFailure[];
}

export interface MemoryLibrary {
  list(): Promise<readonly MemoryRecord[]>;
  import(): Promise<ImportReport>;
}

export interface NativeBridge {
  isTauri(): boolean;
  invoke<T>(command: string): Promise<T>;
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
        return [];
      }

      const records = await bridge.invoke<readonly NativeMemoryRecord[]>('list_memories');
      return records.map((record) => mapRecord(record, bridge));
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
  };
}

export const desktopMemoryLibrary = createMemoryLibrary({
  isTauri,
  invoke,
  convertFileSrc,
});
