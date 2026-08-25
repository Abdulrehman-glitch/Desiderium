import type { RgbColor } from './adaptive-theme';

const SAMPLE_WIDTH = 36;
const SAMPLE_HEIGHT = 24;

export interface ImageSamples {
  readonly all: readonly RgbColor[];
  readonly topLeft: readonly RgbColor[];
  readonly topRight: readonly RgbColor[];
  readonly bottomLeft: readonly RgbColor[];
  readonly bottomRight: readonly RgbColor[];
}

interface CoverCrop {
  readonly sourceX: number;
  readonly sourceY: number;
  readonly sourceWidth: number;
  readonly sourceHeight: number;
}

export function calculateCoverCrop(
  sourceWidth: number,
  sourceHeight: number,
  viewportWidth: number,
  viewportHeight: number,
): CoverCrop {
  const sourceRatio = sourceWidth / sourceHeight;
  const viewportRatio = viewportWidth / viewportHeight;

  if (sourceRatio > viewportRatio) {
    const visibleWidth = sourceHeight * viewportRatio;
    return {
      sourceX: (sourceWidth - visibleWidth) / 2,
      sourceY: 0,
      sourceWidth: visibleWidth,
      sourceHeight,
    };
  }

  const visibleHeight = sourceWidth / viewportRatio;
  return {
    sourceX: 0,
    sourceY: (sourceHeight - visibleHeight) / 2,
    sourceWidth,
    sourceHeight: visibleHeight,
  };
}

export function extractSpatialSamples(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): ImageSamples {
  const samples: {
    all: RgbColor[];
    topLeft: RgbColor[];
    topRight: RgbColor[];
    bottomLeft: RgbColor[];
    bottomRight: RgbColor[];
  } = { all: [], topLeft: [], topRight: [], bottomLeft: [], bottomRight: [] };

  for (let index = 0; index + 3 < pixels.length; index += 4) {
    const alpha = pixels[index + 3] ?? 0;
    if (alpha < 192) {
      continue;
    }

    const pixelIndex = index / 4;
    const x = pixelIndex % width;
    const y = Math.floor(pixelIndex / width);
    if (y >= height) {
      break;
    }
    const color = {
      red: pixels[index] ?? 0,
      green: pixels[index + 1] ?? 0,
      blue: pixels[index + 2] ?? 0,
    };
    samples.all.push(color);
    const vertical = y < height / 2 ? 'top' : 'bottom';
    const horizontal = x < width / 2 ? 'Left' : 'Right';
    samples[`${vertical}${horizontal}` as const].push(color);
  }

  return samples;
}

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

export function sampleImageElement(image: HTMLImageElement): ImageSamples {
  const empty: ImageSamples = {
    all: [],
    topLeft: [],
    topRight: [],
    bottomLeft: [],
    bottomRight: [],
  };
  try {
    const canvas = document.createElement('canvas');
    canvas.width = SAMPLE_WIDTH;
    canvas.height = SAMPLE_HEIGHT;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (context === null) {
      return empty;
    }

    const viewportWidth = image.clientWidth || window.innerWidth || image.naturalWidth;
    const viewportHeight = image.clientHeight || window.innerHeight || image.naturalHeight;
    const crop = calculateCoverCrop(
      image.naturalWidth,
      image.naturalHeight,
      viewportWidth,
      viewportHeight,
    );
    context.drawImage(
      image,
      crop.sourceX,
      crop.sourceY,
      crop.sourceWidth,
      crop.sourceHeight,
      0,
      0,
      SAMPLE_WIDTH,
      SAMPLE_HEIGHT,
    );
    const imageData = context.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
    return extractSpatialSamples(imageData.data, SAMPLE_WIDTH, SAMPLE_HEIGHT);
  } catch {
    return empty;
  }
}
