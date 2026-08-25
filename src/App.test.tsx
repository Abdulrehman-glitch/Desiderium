import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from './App';
import type { MemoryLibrary, MemoryRecord } from './features/memories/memory-library';

const memory: MemoryRecord = {
  id: 'memory-1',
  originalName: 'evening.png',
  managedPath: 'managed/evening.png',
  imageUrl: 'asset://local/evening.png',
  mimeType: 'image/png',
  width: 1200,
  height: 800,
  importedAt: '2026-08-24T20:00:00.000Z',
  capturedAt: null,
  orientation: null,
};

function library(overrides: Partial<MemoryLibrary> = {}): MemoryLibrary {
  return {
    list: () => Promise.resolve({ memories: [], startupNotice: null }),
    import: () => Promise.resolve({ imported: [], duplicateCount: 0, failures: [] }),
    remove: (memoryId) => Promise.resolve({ removedId: memoryId, cleanupPending: false }),
    ...overrides,
  };
}

describe('App', () => {
  beforeEach(() => localStorage.clear());

  it('surfaces a local memory as soon as the library is ready', async () => {
    render(
      <App
        memoryLibrary={library({
          list: () => Promise.resolve({ memories: [memory], startupNotice: null }),
        })}
        playOpening={false}
        random={() => 0}
      />,
    );

    expect(await screen.findByRole('img', { name: /evening\.png/ })).toBeVisible();
  });

  it('moves directly from the empty invitation into an imported memory', async () => {
    const user = userEvent.setup();
    render(
      <App
        memoryLibrary={library({
          import: () => Promise.resolve({ imported: [memory], duplicateCount: 0, failures: [] }),
        })}
        playOpening={false}
        random={() => 0}
      />,
    );

    await user.click(await screen.findByRole('button', { name: 'Choose photographs' }));

    expect(await screen.findByRole('img', { name: /evening\.png/ })).toBeVisible();
    expect(screen.getByText('Added 1 photograph.')).toBeInTheDocument();
  });

  it('moves between memory and poetry without a traditional navigation bar', async () => {
    const user = userEvent.setup();
    render(
      <App
        memoryLibrary={library({
          list: () => Promise.resolve({ memories: [memory], startupNotice: null }),
        })}
        playOpening={false}
        random={() => 0.99}
      />,
    );

    await user.click(await screen.findByRole('button', { name: 'Enter poetry' }));
    expect(screen.getByRole('region', { name: 'Poetry' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Return to memory' }));
    expect(screen.getByRole('img', { name: /evening\.png/ })).toBeVisible();
  });

  it('opens the secondary stewardship library and returns to the memory', async () => {
    const user = userEvent.setup();
    render(
      <App
        memoryLibrary={library({
          list: () => Promise.resolve({ memories: [memory], startupNotice: null }),
        })}
        playOpening={false}
        random={() => 0}
      />,
    );

    await user.click(await screen.findByRole('button', { name: 'Open photograph library' }));
    expect(screen.getByRole('region', { name: 'Photograph library' })).toBeVisible();
    expect(screen.getByText('evening.png')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Return to memory' }));
    expect(screen.getByRole('img', { name: /evening\.png/ })).toBeVisible();
  });

  it('removes a managed memory from application state after native confirmation', async () => {
    const user = userEvent.setup();
    const remove = vi.fn().mockResolvedValue({
      removedId: memory.id,
      cleanupPending: false,
    });
    render(
      <App
        memoryLibrary={library({
          list: () => Promise.resolve({ memories: [memory], startupNotice: null }),
          remove,
        })}
        playOpening={false}
        random={() => 0}
      />,
    );

    await user.click(await screen.findByRole('button', { name: 'Open photograph library' }));
    await user.click(screen.getByRole('button', { name: 'Remove evening.png from Desiderium' }));
    await user.click(screen.getByRole('button', { name: 'Remove from Desiderium' }));

    expect(remove).toHaveBeenCalledWith(memory.id);
    expect(await screen.findByText('No photographs are kept here.')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Removed from Desiderium.');
  });

  it('surfaces deferred native cleanup without hiding the library', async () => {
    render(
      <App
        memoryLibrary={library({
          list: () =>
            Promise.resolve({
              memories: [memory],
              startupNotice:
                'Some local file cleanup is still pending. Desiderium will try again next time.',
            }),
        })}
        playOpening={false}
      />,
    );

    expect(await screen.findByRole('img', { name: /evening\.png/ })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('cleanup is still pending');
  });

  it('explains a local library failure without hiding the import path', async () => {
    render(
      <App
        memoryLibrary={library({ list: () => Promise.reject(new Error('database unavailable')) })}
        playOpening={false}
      />,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('could not be opened');
    expect(screen.getByRole('button', { name: 'Choose photographs' })).toBeVisible();
  });
});
