import { describe, expect, it } from 'vitest';

import { createParticleField } from './particles';

describe('createParticleField', () => {
  it('creates a restrained field of fine sparks near the centre', () => {
    const particles = createParticleField(1000, 700, 28, () => 0.5);

    expect(particles).toHaveLength(28);
    expect(particles.every((particle) => particle.radius <= 1.6)).toBe(true);
    expect(particles.every((particle) => Math.abs(particle.x - 500) <= 280)).toBe(true);
    expect(particles.every((particle) => Math.abs(particle.y - 350) <= 210)).toBe(true);
  });

  it('keeps particle drift slow enough to read as atmosphere', () => {
    let value = 0;
    const particles = createParticleField(800, 600, 16, () => {
      value = (value + 0.17) % 1;
      return value;
    });

    expect(particles.every((particle) => Math.abs(particle.driftX) <= 0.09)).toBe(true);
    expect(particles.every((particle) => Math.abs(particle.driftY) <= 0.13)).toBe(true);
  });

  it('does not create particles for a zero-sized surface', () => {
    expect(createParticleField(0, 600, 20, () => 0.5)).toEqual([]);
  });
});
