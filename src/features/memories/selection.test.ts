import { describe, expect, it } from 'vitest';

import { selectNextMemoryId } from './selection';

describe('selectNextMemoryId', () => {
  it('returns null when the library is empty', () => {
    expect(selectNextMemoryId([], null, () => 0.4)).toBeNull();
  });

  it('returns the only memory when no alternative exists', () => {
    expect(selectNextMemoryId(['solitary'], 'solitary', () => 0.4)).toBe('solitary');
  });

  it('does not immediately repeat a memory when alternatives exist', () => {
    expect(selectNextMemoryId(['first', 'second', 'third'], 'first', () => 0)).toBe('second');
  });

  it('uses the supplied random value across the remaining memories', () => {
    expect(selectNextMemoryId(['first', 'second', 'third'], 'first', () => 0.99)).toBe('third');
  });
});
