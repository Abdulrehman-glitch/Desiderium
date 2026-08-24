import { describe, expect, it } from 'vitest';

import { contrastRatio, deriveAdaptiveTheme, relativeLuminance } from './adaptive-theme';

describe('relativeLuminance', () => {
  it('maps the sRGB endpoints to the WCAG luminance endpoints', () => {
    expect(relativeLuminance({ red: 0, green: 0, blue: 0 })).toBe(0);
    expect(relativeLuminance({ red: 255, green: 255, blue: 255 })).toBe(1);
  });

  it('produces the maximum contrast ratio for black and white', () => {
    expect(contrastRatio({ red: 0, green: 0, blue: 0 }, { red: 255, green: 255, blue: 255 })).toBe(
      21,
    );
  });
});

describe('deriveAdaptiveTheme', () => {
  it('uses warm light foreground over a dark photograph', () => {
    const theme = deriveAdaptiveTheme([
      { red: 8, green: 12, blue: 15 },
      { red: 22, green: 26, blue: 28 },
    ]);

    expect(theme.tone).toBe('light');
    expect(theme.foreground).toBe('#f2efe7');
    expect(theme.scrimOpacity).toBeLessThan(0.2);
  });

  it('uses ink foreground over a bright photograph', () => {
    const theme = deriveAdaptiveTheme([
      { red: 246, green: 242, blue: 229 },
      { red: 225, green: 232, blue: 235 },
    ]);

    expect(theme.tone).toBe('dark');
    expect(theme.foreground).toBe('#17191a');
    expect(theme.scrimColor).toBe('255 255 255');
  });

  it('adds more local veil for a visually varied photograph', () => {
    const even = deriveAdaptiveTheme([
      { red: 42, green: 42, blue: 42 },
      { red: 44, green: 44, blue: 44 },
    ]);
    const varied = deriveAdaptiveTheme([
      { red: 0, green: 0, blue: 0 },
      { red: 255, green: 255, blue: 255 },
    ]);

    expect(varied.scrimOpacity).toBeGreaterThan(even.scrimOpacity);
  });

  it('returns a conservative fallback when no pixels can be sampled', () => {
    expect(deriveAdaptiveTheme([])).toMatchObject({
      tone: 'light',
      foreground: '#f2efe7',
      scrimOpacity: 0.32,
    });
  });
});
