import { describe, expect, it } from 'vitest';

import { extractOpaqueSamples } from './image-sampling';

describe('extractOpaqueSamples', () => {
  it('extracts RGB values from opaque RGBA pixels', () => {
    const pixels = new Uint8ClampedArray([12, 24, 36, 255, 90, 80, 70, 255]);

    expect(extractOpaqueSamples(pixels)).toEqual([
      { red: 12, green: 24, blue: 36 },
      { red: 90, green: 80, blue: 70 },
    ]);
  });

  it('ignores transparent pixels that would distort the background reading', () => {
    const pixels = new Uint8ClampedArray([255, 255, 255, 0, 8, 12, 16, 255]);

    expect(extractOpaqueSamples(pixels)).toEqual([{ red: 8, green: 12, blue: 16 }]);
  });
});
