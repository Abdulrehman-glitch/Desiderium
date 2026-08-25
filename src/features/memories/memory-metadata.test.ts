import { describe, expect, it } from 'vitest';

import { describeDimensions, formatPhotographDate } from './memory-metadata';

describe('formatPhotographDate', () => {
  it('shows the recorded EXIF calendar date without converting its offset', () => {
    expect(formatPhotographDate('2021-07-03T23:58:02-11:00', '2026-08-24T20:00:00.000Z')).toBe(
      'Taken 3 July 2021',
    );
  });

  it('falls back to the import timestamp when capture metadata is absent or malformed', () => {
    expect(formatPhotographDate(null, '2026-08-24T20:00:00.000Z')).toBe('Added 24 August 2026');
    expect(formatPhotographDate('not-a-date', '2026-08-24T20:00:00.000Z')).toBe(
      'Added 24 August 2026',
    );
  });
});

describe('describeDimensions', () => {
  it('accounts for EXIF rotation when describing displayed dimensions', () => {
    expect(describeDimensions(4032, 3024, 6)).toBe('3024 × 4032 · portrait');
  });

  it('describes unrotated landscape and square photographs', () => {
    expect(describeDimensions(1600, 900, null)).toBe('1600 × 900 · landscape');
    expect(describeDimensions(1200, 1200, 1)).toBe('1200 × 1200 · square');
  });
});
