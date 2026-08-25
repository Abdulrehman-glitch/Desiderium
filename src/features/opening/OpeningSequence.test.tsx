import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OpeningSequence } from './OpeningSequence';

function setReducedMotion(matches: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query): MediaQueryList => ({
    matches: query.includes('prefers-reduced-motion') ? matches : false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }));
}

describe('OpeningSequence', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('moves from a deliberate particle field through the Desiderium name', async () => {
    vi.useFakeTimers();
    setReducedMotion(false);
    const onComplete = vi.fn();
    const { container } = render(<OpeningSequence onComplete={onComplete} />);

    expect(container.querySelector('canvas')).toBeInTheDocument();
    expect(screen.getByText('Desiderium')).toBeVisible();

    await act(() => vi.advanceTimersByTime(2350));
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it('omits particles and resolves quickly when reduced motion is preferred', async () => {
    vi.useFakeTimers();
    setReducedMotion(true);
    const onComplete = vi.fn();
    const { container } = render(<OpeningSequence onComplete={onComplete} />);

    expect(container.querySelector('canvas')).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTime(420));
    expect(onComplete).toHaveBeenCalledOnce();
  });
});
