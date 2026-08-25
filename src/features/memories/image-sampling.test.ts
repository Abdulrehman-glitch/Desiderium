import { describe, expect, it } from 'vitest';

import { calculateCoverCrop, extractOpaqueSamples, extractSpatialSamples } from './image-sampling';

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

describe('extractSpatialSamples', () => {
  it('keeps separate readings for the four interface corners', () => {
    const pixels = new Uint8ClampedArray([
      240, 240, 240, 255, 10, 10, 10, 255, 210, 210, 210, 255, 25, 25, 25, 255,
    ]);

    const samples = extractSpatialSamples(pixels, 2, 2);

    expect(samples.topLeft).toEqual([{ red: 240, green: 240, blue: 240 }]);
    expect(samples.topRight).toEqual([{ red: 10, green: 10, blue: 10 }]);
    expect(samples.bottomLeft).toEqual([{ red: 210, green: 210, blue: 210 }]);
    expect(samples.bottomRight).toEqual([{ red: 25, green: 25, blue: 25 }]);
    expect(samples.all).toHaveLength(4);
  });

  it('does not let transparent corner pixels influence a local reading', () => {
    const samples = extractSpatialSamples(
      new Uint8ClampedArray([255, 255, 255, 0, 20, 30, 40, 255, 50, 60, 70, 255, 80, 90, 100, 255]),
      2,
      2,
    );

    expect(samples.topLeft).toEqual([]);
    expect(samples.all).toHaveLength(3);
  });
});

describe('calculateCoverCrop', () => {
  it('samples the centered visible crop of a portrait photograph in a landscape window', () => {
    expect(calculateCoverCrop(900, 1600, 1600, 900)).toEqual({
      sourceX: 0,
      sourceY: 546.875,
      sourceWidth: 900,
      sourceHeight: 506.25,
    });
  });

  it('samples the centered visible crop of an unusually wide photograph', () => {
    expect(calculateCoverCrop(2000, 760, 1280, 800)).toEqual({
      sourceX: 392,
      sourceY: 0,
      sourceWidth: 1216,
      sourceHeight: 760,
    });
  });
});
