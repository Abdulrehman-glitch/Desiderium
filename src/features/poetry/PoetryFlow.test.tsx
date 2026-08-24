import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PoetryFlow } from './PoetryFlow';

describe('PoetryFlow', () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    scrollIntoView.mockReset();
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  it('gives original Urdu text visual focus with attribution and provenance', () => {
    render(<PoetryFlow onClose={() => undefined} random={() => 0.99} />);

    const urdu = screen.getByText(/دل ہی تو ہے نہ سنگ و خشت/);
    expect(urdu.closest('[lang="ur"]')).toHaveAttribute('dir', 'rtl');
    expect(screen.getAllByText(/مرزا غالب|میر تقی میر|مومن خان مومن/).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Source' }).length).toBeGreaterThan(0);
  });

  it('moves one poem at a time with the keyboard', () => {
    render(<PoetryFlow onClose={() => undefined} random={() => 0.99} />);

    fireEvent.keyDown(screen.getByRole('region', { name: 'Poetry' }), { key: 'ArrowDown' });

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    });
  });

  it('returns to the memory environment without a navigation bar', () => {
    const onClose = vi.fn();
    render(<PoetryFlow onClose={onClose} random={() => 0.99} />);

    fireEvent.click(screen.getByRole('button', { name: 'Return to memory' }));

    expect(onClose).toHaveBeenCalledOnce();
  });
});
