import { useCallback, useEffect, useMemo, useState } from 'react';

import { MemoryEnvironment } from './features/memories/MemoryEnvironment';
import { LibrarySurface } from './features/memories/LibrarySurface';
import {
  desktopMemoryLibrary,
  type ImportReport,
  type MemoryLibrary,
  type MemoryRecord,
} from './features/memories/memory-library';
import { selectNextMemoryId } from './features/memories/selection';
import { OpeningSequence } from './features/opening/OpeningSequence';
import { PoetryFlow } from './features/poetry/PoetryFlow';

const LAST_MEMORY_KEY = 'desiderium.last-memory';

interface AppProps {
  readonly memoryLibrary?: MemoryLibrary;
  readonly playOpening?: boolean;
  readonly random?: () => number;
}

function readLastMemory(): string | null {
  try {
    return localStorage.getItem(LAST_MEMORY_KEY);
  } catch {
    return null;
  }
}

function rememberMemory(id: string | null) {
  if (id === null) {
    return;
  }

  try {
    localStorage.setItem(LAST_MEMORY_KEY, id);
  } catch {
    // Resurfacing remains functional when browser storage is unavailable.
  }
}

function mergeMemories(
  incoming: readonly MemoryRecord[],
  existing: readonly MemoryRecord[],
): readonly MemoryRecord[] {
  const byId = new Map(existing.map((memory) => [memory.id, memory]));
  incoming.forEach((memory) => byId.set(memory.id, memory));
  return [...byId.values()];
}

function importNotice(report: ImportReport): string | null {
  const messages: string[] = [];
  if (report.imported.length > 0) {
    messages.push(
      `Added ${String(report.imported.length)} ${report.imported.length === 1 ? 'photograph' : 'photographs'}.`,
    );
  }
  if (report.duplicateCount > 0) {
    messages.push(`${String(report.duplicateCount)} already here.`);
  }
  return messages.length === 0 ? null : messages.join(' ');
}

function importError(report: ImportReport): string | null {
  if (report.failures.length === 0) {
    return null;
  }

  const first = report.failures[0];
  const count = report.failures.length;
  const summary = `${String(count)} ${count === 1 ? 'photograph' : 'photographs'} could not be added.`;
  return first === undefined ? summary : `${summary} ${first.fileName}: ${first.message}`;
}

export function App({
  memoryLibrary = desktopMemoryLibrary,
  playOpening = true,
  random = Math.random,
}: AppProps) {
  const [memories, setMemories] = useState<readonly MemoryRecord[]>([]);
  const [activeMemoryId, setActiveMemoryId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'memory' | 'poetry' | 'library'>('memory');
  const [removingMemoryId, setRemovingMemoryId] = useState<string | null>(null);
  const [openingVisible, setOpeningVisible] = useState(playOpening);

  useEffect(() => {
    let active = true;
    void memoryLibrary
      .list()
      .then((snapshot) => {
        if (!active) {
          return;
        }
        const records = snapshot.memories;
        const nextId = selectNextMemoryId(
          records.map((memory) => memory.id),
          readLastMemory(),
          random,
        );
        setMemories(records);
        setActiveMemoryId(nextId);
        setNotice(snapshot.startupNotice);
        rememberMemory(nextId);
      })
      .catch(() => {
        if (active) {
          setError('Your local memory library could not be opened.');
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [memoryLibrary, random]);

  const activeMemory = useMemo(
    () => memories.find((memory) => memory.id === activeMemoryId) ?? null,
    [activeMemoryId, memories],
  );

  function showAnotherMemory() {
    const nextId = selectNextMemoryId(
      memories.map((memory) => memory.id),
      activeMemoryId,
      random,
    );
    setActiveMemoryId(nextId);
    rememberMemory(nextId);
  }

  async function addPhotographs() {
    if (isImporting || removingMemoryId !== null) {
      return;
    }

    setIsImporting(true);
    setNotice(null);
    setError(null);
    try {
      const report = await memoryLibrary.import();
      const combined = mergeMemories(report.imported, memories);
      setMemories(combined);
      if (report.imported.length > 0) {
        const nextId = selectNextMemoryId(
          report.imported.map((memory) => memory.id),
          activeMemoryId,
          random,
        );
        setActiveMemoryId(nextId);
        rememberMemory(nextId);
      }
      setNotice(importNotice(report));
      setError(importError(report));
    } catch {
      setError('Photographs could not be added. Nothing was changed.');
    } finally {
      setIsImporting(false);
    }
  }

  async function removeMemory(memoryId: string) {
    if (removingMemoryId !== null || isImporting) {
      return;
    }

    setRemovingMemoryId(memoryId);
    setNotice(null);
    setError(null);
    try {
      const report = await memoryLibrary.remove(memoryId);
      const remaining = memories.filter((memory) => memory.id !== report.removedId);
      setMemories(remaining);
      if (activeMemoryId === report.removedId) {
        const nextId = selectNextMemoryId(
          remaining.map((memory) => memory.id),
          activeMemoryId,
          random,
        );
        setActiveMemoryId(nextId);
        rememberMemory(nextId);
      }
      setNotice(
        report.cleanupPending
          ? 'Removed from Desiderium. Its managed copy will be cleaned up when Desiderium next opens.'
          : 'Removed from Desiderium.',
      );
    } catch {
      setError('This photograph could not be removed. Nothing was changed.');
    } finally {
      setRemovingMemoryId(null);
    }
  }

  const finishOpening = useCallback(() => setOpeningVisible(false), []);

  return (
    <main className="app-shell" aria-label="Desiderium">
      {view === 'memory' ? (
        <MemoryEnvironment
          memory={activeMemory}
          isLoading={isLoading}
          isImporting={isImporting}
          notice={notice}
          error={error}
          onImport={() => void addPhotographs()}
          onNext={showAnotherMemory}
          onOpenLibrary={() => setView('library')}
          onOpenPoetry={() => setView('poetry')}
        />
      ) : view === 'poetry' ? (
        <PoetryFlow onClose={() => setView('memory')} random={random} />
      ) : (
        <LibrarySurface
          memories={memories}
          isImporting={isImporting}
          removingMemoryId={removingMemoryId}
          notice={notice}
          error={error}
          onClose={() => setView('memory')}
          onImport={() => void addPhotographs()}
          onRemove={(memoryId) => void removeMemory(memoryId)}
        />
      )}
      {openingVisible ? <OpeningSequence onComplete={finishOpening} /> : null}
    </main>
  );
}
