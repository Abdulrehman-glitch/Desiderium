export interface RgbColor {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
}

export interface AdaptiveTheme {
  readonly tone: 'light' | 'dark';
  readonly foreground: '#f2efe7' | '#17191a';
  readonly mutedForeground: string;
  readonly scrimColor: '0 0 0' | '255 255 255';
  readonly scrimOpacity: number;
  readonly surfaceColor: '8 9 10' | '255 255 255';
  readonly surfaceOpacity: number;
  readonly borderColor: string;
  readonly ambientColor: string;
}

const BONE: RgbColor = { red: 242, green: 239, blue: 231 };
const INK: RgbColor = { red: 23, green: 25, blue: 26 };

const FALLBACK_THEME: AdaptiveTheme = {
  tone: 'light',
  foreground: '#f2efe7',
  mutedForeground: 'rgba(242, 239, 231, 0.72)',
  scrimColor: '0 0 0',
  scrimOpacity: 0.32,
  surfaceColor: '8 9 10',
  surfaceOpacity: 0.42,
  borderColor: 'rgba(242, 239, 231, 0.24)',
  ambientColor: 'rgb(18 20 20)',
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

export function deriveAdaptiveTheme(samples: readonly RgbColor[]): AdaptiveTheme {
  if (samples.length === 0) {
    return FALLBACK_THEME;
  }

  const average = samples.reduce(
    (total, sample) => ({
      red: total.red + sample.red / samples.length,
      green: total.green + sample.green / samples.length,
      blue: total.blue + sample.blue / samples.length,
    }),
    { red: 0, green: 0, blue: 0 },
  );
  const luminances = samples.map(relativeLuminance);
  const averageLuminance = luminances.reduce((total, value) => total + value, 0) / samples.length;
  const variance =
    luminances.reduce((total, value) => total + Math.pow(value - averageLuminance, 2), 0) /
    samples.length;
  const visualVariation = Math.sqrt(variance);
  const useLightForeground = contrastRatio(BONE, average) >= contrastRatio(INK, average);
  const scrimOpacity = Number(clamp(0.08 + visualVariation * 0.34, 0.08, 0.3).toFixed(2));
  const surfaceOpacity = Number(clamp(0.2 + visualVariation * 0.36, 0.2, 0.4).toFixed(2));
  const ambientColor = `rgb(${String(roundChannel(average.red))} ${String(roundChannel(average.green))} ${String(roundChannel(average.blue))})`;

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
      ambientColor,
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
    ambientColor,
  };
}

export const defaultAdaptiveTheme = FALLBACK_THEME;
