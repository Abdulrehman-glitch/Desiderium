import type { RgbColor } from './adaptive-theme';

const SAMPLE_WIDTH = 36;
const SAMPLE_HEIGHT = 24;

export function extractOpaqueSamples(pixels: Uint8ClampedArray): RgbColor[] {
  const samples: RgbColor[] = [];

  for (let index = 0; index + 3 < pixels.length; index += 4) {
    const alpha = pixels[index + 3] ?? 0;
    if (alpha < 192) {
      continue;
    }

    samples.push({
      red: pixels[index] ?? 0,
      green: pixels[index + 1] ?? 0,
      blue: pixels[index + 2] ?? 0,
    });
  }

  return samples;
}

export function sampleImageElement(image: HTMLImageElement): RgbColor[] {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = SAMPLE_WIDTH;
    canvas.height = SAMPLE_HEIGHT;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (context === null) {
      return [];
    }

    context.drawImage(image, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
    const imageData = context.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
    return extractOpaqueSamples(imageData.data);
  } catch {
    return [];
  }
}
