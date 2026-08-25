import type { ImageSamples } from './image-sampling';

export interface RgbColor {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
}

export interface AdaptiveZoneTheme {
  readonly tone: 'light' | 'dark';
  readonly foreground: '#f2efe7' | '#17191a';
  readonly mutedForeground: string;
  readonly scrimColor: '0 0 0' | '255 255 255';
  readonly scrimOpacity: number;
  readonly surfaceColor: '8 9 10' | '255 255 255';
  readonly surfaceOpacity: number;
  readonly borderColor: string;
}

export interface AdaptiveTheme extends AdaptiveZoneTheme {
  readonly ambientColor: string;
  readonly zones: {
    readonly topLeft: AdaptiveZoneTheme;
    readonly topRight: AdaptiveZoneTheme;
    readonly bottomLeft: AdaptiveZoneTheme;
    readonly bottomRight: AdaptiveZoneTheme;
  };
}

const BONE: RgbColor = { red: 242, green: 239, blue: 231 };
const INK: RgbColor = { red: 23, green: 25, blue: 26 };

const FALLBACK_ZONE: AdaptiveZoneTheme = {
  tone: 'light',
  foreground: '#f2efe7',
  mutedForeground: 'rgba(242, 239, 231, 0.72)',
  scrimColor: '0 0 0',
  scrimOpacity: 0.32,
  surfaceColor: '8 9 10',
  surfaceOpacity: 0.42,
  borderColor: 'rgba(242, 239, 231, 0.24)',
};

const FALLBACK_THEME: AdaptiveTheme = {
  ...FALLBACK_ZONE,
  ambientColor: 'rgb(18 20 20)',
  zones: {
    topLeft: FALLBACK_ZONE,
    topRight: FALLBACK_ZONE,
    bottomLeft: FALLBACK_ZONE,
    bottomRight: FALLBACK_ZONE,
  },
};

function linearChannel(channel: number): number {
  const normalized = Math.max(0, Math.min(255, channel)) / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(color: RgbColor): number {
  return (
    0.2126 * linearChannel(color.red) +
    0.7152 * linearChannel(color.green) +
    0.0722 * linearChannel(color.blue)
  );
}

export function contrastRatio(first: RgbColor, second: RgbColor): number {
  const lighter = Math.max(relativeLuminance(first), relativeLuminance(second));
  const darker = Math.min(relativeLuminance(first), relativeLuminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

function roundChannel(value: number): number {
  return Math.round(Math.max(0, Math.min(255, value)));
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function averageColor(samples: readonly RgbColor[]): RgbColor {
  const average = samples.reduce(
    (total, sample) => ({
      red: total.red + sample.red / samples.length,
      green: total.green + sample.green / samples.length,
      blue: total.blue + sample.blue / samples.length,
    }),
    { red: 0, green: 0, blue: 0 },
  );
  return average;
}

function composite(sample: RgbColor, scrim: RgbColor, opacity: number): RgbColor {
  return {
    red: sample.red * (1 - opacity) + scrim.red * opacity,
    green: sample.green * (1 - opacity) + scrim.green * opacity,
    blue: sample.blue * (1 - opacity) + scrim.blue * opacity,
  };
}

function localScrimOpacity(
  samples: readonly RgbColor[],
  foreground: RgbColor,
  scrim: RgbColor,
): number {
  for (let opacity = 0.06; opacity <= 0.56; opacity += 0.02) {
    const contrasts = samples
      .map((sample) => contrastRatio(foreground, composite(sample, scrim, opacity)))
      .sort((first, second) => first - second);
    const lowerQuintile = contrasts[Math.floor((contrasts.length - 1) * 0.2)] ?? 0;
    if (lowerQuintile >= 4.5) {
      return Number(opacity.toFixed(2));
    }
  }

  return 0.56;
}

function deriveZoneTheme(samples: readonly RgbColor[]): AdaptiveZoneTheme {
  if (samples.length === 0) {
    return FALLBACK_ZONE;
  }

  const luminances = samples.map(relativeLuminance);
  const averageLuminance = luminances.reduce((total, value) => total + value, 0) / samples.length;
  const variance =
    luminances.reduce((total, value) => total + Math.pow(value - averageLuminance, 2), 0) /
    samples.length;
  const visualVariation = Math.sqrt(variance);
  const lightScore =
    samples.reduce((total, sample) => total + contrastRatio(BONE, sample), 0) / samples.length;
  const darkScore =
    samples.reduce((total, sample) => total + contrastRatio(INK, sample), 0) / samples.length;
  const useLightForeground = lightScore >= darkScore;
  const foreground = useLightForeground ? BONE : INK;
  const scrim = useLightForeground
    ? { red: 0, green: 0, blue: 0 }
    : { red: 255, green: 255, blue: 255 };
  const requiredOpacity = localScrimOpacity(samples, foreground, scrim);
  const scrimOpacity = Number(
    clamp(Math.max(requiredOpacity, 0.06 + visualVariation * 0.12), 0.06, 0.56).toFixed(2),
  );
  const surfaceOpacity = Number(clamp(scrimOpacity + 0.14, 0.28, 0.7).toFixed(2));

  if (useLightForeground) {
    return {
      tone: 'light',
      foreground: '#f2efe7',
      mutedForeground: 'rgba(242, 239, 231, 0.72)',
      scrimColor: '0 0 0',
      scrimOpacity,
      surfaceColor: '8 9 10',
      surfaceOpacity,
      borderColor: 'rgba(242, 239, 231, 0.24)',
    };
  }

  return {
    tone: 'dark',
    foreground: '#17191a',
    mutedForeground: 'rgba(23, 25, 26, 0.72)',
    scrimColor: '255 255 255',
    scrimOpacity,
    surfaceColor: '255 255 255',
    surfaceOpacity,
    borderColor: 'rgba(23, 25, 26, 0.24)',
  };
}

function normalizeSamples(samples: readonly RgbColor[] | ImageSamples): ImageSamples {
  if (!('all' in samples)) {
    return {
      all: samples,
      topLeft: samples,
      topRight: samples,
      bottomLeft: samples,
      bottomRight: samples,
    };
  }
  return samples;
}

export function deriveAdaptiveTheme(samples: readonly RgbColor[] | ImageSamples): AdaptiveTheme {
  const imageSamples = normalizeSamples(samples);
  if (imageSamples.all.length === 0) {
    return FALLBACK_THEME;
  }

  const average = averageColor(imageSamples.all);
  const overall = deriveZoneTheme(imageSamples.all);
  const zoneOrOverall = (zone: readonly RgbColor[]) =>
    zone.length === 0 ? overall : deriveZoneTheme(zone);

  return {
    ...overall,
    ambientColor: `rgb(${String(roundChannel(average.red))} ${String(roundChannel(average.green))} ${String(roundChannel(average.blue))})`,
    zones: {
      topLeft: zoneOrOverall(imageSamples.topLeft),
      topRight: zoneOrOverall(imageSamples.topRight),
      bottomLeft: zoneOrOverall(imageSamples.bottomLeft),
      bottomRight: zoneOrOverall(imageSamples.bottomRight),
    },
  };
}

export const defaultAdaptiveTheme = FALLBACK_THEME;
