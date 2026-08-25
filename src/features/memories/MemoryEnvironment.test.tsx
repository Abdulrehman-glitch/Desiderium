import { act, fireEvent, render, screen } from '@testing-library/react';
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
  capturedAt: null,
  orientation: null,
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
        onOpenLibrary={() => undefined}
        onOpenPoetry={() => undefined}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Begin with a photograph.' })).toBeVisible();
    expect(screen.getByText('Desiderium keeps its own local copy.')).toBeVisible();
    expect(screen.queryByText('A place for what you noticed')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Open photograph library' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Choose photographs' }));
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
        onOpenLibrary={() => undefined}
        onOpenPoetry={() => undefined}
      />,
    );

    expect(screen.getByRole('img', { name: 'Resurfaced memory — evening.png' })).toHaveAttribute(
      'src',
      memory.imageUrl,
    );
    expect(screen.getByRole('img', { name: 'Resurfaced memory — evening.png' })).toHaveAttribute(
      'crossorigin',
      'anonymous',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Another memory' }));
    expect(onNext).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Enter poetry' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Open photograph library' })).toBeVisible();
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
        onOpenLibrary={() => undefined}
        onOpenPoetry={() => undefined}
      />,
    );

    fireEvent.error(screen.getByRole('img'));

    expect(screen.getByRole('alert')).toHaveTextContent('This memory could not be displayed.');
    expect(screen.getByRole('button', { name: 'Try another memory' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Choose photographs' }));
    expect(onImport).toHaveBeenCalledOnce();
  });

  it('resamples the visible crop when the native window changes aspect ratio', () => {
    let notifyResize: ResizeObserverCallback = () => undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          notifyResize = callback;
        }

        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const drawImage = vi.fn();
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
      getImageData: () => ({ data: new Uint8ClampedArray(36 * 24 * 4).fill(255) }),
    } as unknown as CanvasRenderingContext2D);
    render(
      <MemoryEnvironment
        memory={memory}
        isLoading={false}
        isImporting={false}
        notice={null}
        error={null}
        onImport={() => undefined}
        onNext={() => undefined}
        onOpenLibrary={() => undefined}
        onOpenPoetry={() => undefined}
      />,
    );
    const image = screen.getByRole('img');
    let clientWidth = 1200;
    let clientHeight = 800;
    Object.defineProperties(image, {
      naturalWidth: { configurable: true, value: 1200 },
      naturalHeight: { configurable: true, value: 1200 },
      clientWidth: { configurable: true, get: () => clientWidth },
      clientHeight: { configurable: true, get: () => clientHeight },
      complete: { configurable: true, value: true },
    });

    fireEvent.load(image);
    expect(drawImage.mock.calls.at(-1)?.slice(1, 5)).toEqual([0, 200, 1200, 800]);

    clientWidth = 800;
    clientHeight = 1200;
    act(() => notifyResize([], {} as ResizeObserver));

    expect(drawImage.mock.calls.at(-1)?.slice(1, 5)).toEqual([200, 0, 800, 1200]);
    getContext.mockRestore();
    vi.unstubAllGlobals();
  });
});
