import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { MemoryRecord } from './memory-library';
import { LibrarySurface } from './LibrarySurface';

const memory: MemoryRecord = {
  id: 'memory-1',
  originalName: 'summer-window.jpg',
  managedPath: 'managed/summer-window.jpg',
  imageUrl: 'asset://local/summer-window.jpg',
  mimeType: 'image/jpeg',
  width: 4032,
  height: 3024,
  importedAt: '2026-08-24T20:00:00.000Z',
  capturedAt: '2021-07-03T18:04:59',
  orientation: 6,
};

function renderLibrary(overrides: Partial<React.ComponentProps<typeof LibrarySurface>> = {}) {
  const props: React.ComponentProps<typeof LibrarySurface> = {
    memories: [memory],
    isImporting: false,
    removingMemoryId: null,
    notice: null,
    error: null,
    onClose: () => undefined,
    onImport: () => undefined,
    onRemove: () => undefined,
    ...overrides,
  };
  return render(<LibrarySurface {...props} />);
}

describe('LibrarySurface', () => {
  it('presents a quiet stewardship record with useful metadata', () => {
    renderLibrary();

    expect(screen.getByRole('region', { name: 'Photograph library' })).toBeVisible();
    expect(screen.getByText('summer-window.jpg')).toBeVisible();
    expect(screen.getByText('Taken 3 July 2021')).toBeVisible();
    expect(screen.getByText('3024 × 4032 · portrait')).toBeVisible();
  });

  it('requires an explicit confirmation that explains source-file safety', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    renderLibrary({ onRemove });

    await user.click(
      screen.getByRole('button', { name: 'Remove summer-window.jpg from Desiderium' }),
    );

    expect(screen.getByText('Your original photograph will not be changed.')).toBeVisible();
    expect(onRemove).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Remove from Desiderium' }));
    expect(onRemove).toHaveBeenCalledWith('memory-1');
  });

  it('keeps a missing managed image reviewable and removable', () => {
    renderLibrary();

    fireEvent.error(screen.getByRole('img', { name: 'summer-window.jpg' }));

    expect(screen.getByText('Managed copy unavailable')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Remove summer-window.jpg from Desiderium' }),
    ).toBeVisible();
  });
});
