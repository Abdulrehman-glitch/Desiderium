import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
    expect(screen.getAllByRole('button', { name: 'Source' }).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText('Editorial Roman Urdu transliteration').length).toBeGreaterThan(
      0,
    );
    expect(screen.queryByText('Scroll or use the arrow keys')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Poem \d+ of \d+/)).not.toBeInTheDocument();
  });

  it('moves one poem at a time with the keyboard', () => {
    render(<PoetryFlow onClose={() => undefined} random={() => 0.99} />);

    fireEvent.keyDown(screen.getByRole('region', { name: 'Poetry' }), { key: 'ArrowDown' });

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    });
  });

  it('turns a native source-opening failure into a quiet actionable message', async () => {
    const user = userEvent.setup();
    render(
      <PoetryFlow
        onClose={() => undefined}
        random={() => 0.99}
        openSource={() => Promise.reject(new Error('unavailable'))}
      />,
    );

    const source = screen.getAllByRole('button', { name: 'Source' })[0];
    if (source === undefined) {
      throw new Error('A verified poem must expose its source.');
    }
    await user.click(source);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The source could not be opened in your browser.',
    );
  });

  it('lets the focused return control handle Space without advancing the reel', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PoetryFlow onClose={onClose} random={() => 0.99} />);

    screen.getByRole('button', { name: 'Return to memory' }).focus();
    await user.keyboard(' ');

    expect(onClose).toHaveBeenCalledOnce();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
