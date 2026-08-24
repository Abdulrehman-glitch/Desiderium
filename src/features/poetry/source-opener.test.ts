import { describe, expect, it, vi } from 'vitest';

import { poems } from './poems';
import { createPoetrySourceOpener } from './source-opener';

function firstPoem() {
  const poem = poems[0];
  if (poem === undefined) {
    throw new Error('The verified poetry collection must not be empty.');
  }
  return poem;
}

describe('createPoetrySourceOpener', () => {
  it('sends only an allowlisted poem identifier across the desktop boundary', async () => {
    const poem = firstPoem();
    const invoke = vi.fn().mockResolvedValue(undefined);
    const openWindow = vi.fn();
    const opener = createPoetrySourceOpener({
      isTauri: () => true,
      invoke,
      openWindow,
    });

    await opener(poem);

    expect(invoke).toHaveBeenCalledWith('open_poetry_source', { poemId: poem.id });
    expect(openWindow).not.toHaveBeenCalled();
  });

  it('retains normal source navigation in browser development', async () => {
    const poem = firstPoem();
    const invoke = vi.fn();
    const openWindow = vi.fn();
    const opener = createPoetrySourceOpener({
      isTauri: () => false,
      invoke,
      openWindow,
    });

    await opener(poem);

    expect(openWindow).toHaveBeenCalledWith(poem.source.url);
    expect(invoke).not.toHaveBeenCalled();
  });
});
