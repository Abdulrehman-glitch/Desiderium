import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { MemoryRecord } from './memory-library';
import { MemoryEnvironment } from './MemoryEnvironment';

const memory: MemoryRecord = {
  id: 'memory-1',
  originalName: 'evening.png',
  managedPath: 'managed/evening.png',
  imageUrl: 'asset://local/evening.png',
  mimeType: 'image/png',
  width: 1200,
  height: 800,
  importedAt: '2026-08-24T20:00:00.000Z',
};

describe('MemoryEnvironment', () => {
  it('offers a direct photograph invitation when the library is empty', () => {
    const onImport = vi.fn();

    render(
      <MemoryEnvironment
        memory={null}
        isLoading={false}
        isImporting={false}
        notice={null}
        error={null}
        onImport={onImport}
        onNext={() => undefined}
        onOpenPoetry={() => undefined}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Begin with a photograph.' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Add photographs' }));
    expect(onImport).toHaveBeenCalledOnce();
  });

  it('keeps a resurfaced photograph visually primary with minimal actions', () => {
    const onNext = vi.fn();

    render(
      <MemoryEnvironment
        memory={memory}
        isLoading={false}
        isImporting={false}
        notice={null}
        error={null}
        onImport={() => undefined}
        onNext={onNext}
        onOpenPoetry={() => undefined}
      />,
    );

    expect(screen.getByRole('img', { name: 'Resurfaced memory — evening.png' })).toHaveAttribute(
      'src',
      memory.imageUrl,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Another memory' }));
    expect(onNext).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Enter poetry' })).toBeVisible();
  });

  it('turns a failed image load into an actionable local error state', () => {
    const onImport = vi.fn();

    render(
      <MemoryEnvironment
        memory={memory}
        isLoading={false}
        isImporting={false}
        notice={null}
        error={null}
        onImport={onImport}
        onNext={() => undefined}
        onOpenPoetry={() => undefined}
      />,
    );

    fireEvent.error(screen.getByRole('img'));

    expect(screen.getByRole('alert')).toHaveTextContent('This memory could not be displayed.');
    expect(screen.getByRole('button', { name: 'Try another memory' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Add photographs' }));
    expect(onImport).toHaveBeenCalledOnce();
  });
});
