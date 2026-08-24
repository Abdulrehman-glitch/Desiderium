import { describe, expect, it } from 'vitest';

import { createPoetryOrder } from './ordering';

describe('createPoetryOrder', () => {
  it('returns every poem exactly once', () => {
    const order = createPoetryOrder(['a', 'b', 'c', 'd'], null, () => 0.5);

    expect([...order].sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('does not begin with the previously focused poem when another exists', () => {
    const order = createPoetryOrder(['a', 'b', 'c'], 'a', () => 0.99);

    expect(order[0]).not.toBe('a');
  });

  it('does not mutate the source collection', () => {
    const source = ['a', 'b', 'c'];

    createPoetryOrder(source, null, () => 0);

    expect(source).toEqual(['a', 'b', 'c']);
  });

  it('returns an empty order for an empty collection', () => {
    expect(createPoetryOrder([], null, () => 0.5)).toEqual([]);
  });
});
