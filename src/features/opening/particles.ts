export interface OpeningParticle {
  readonly x: number;
  readonly y: number;
  readonly driftX: number;
  readonly driftY: number;
  readonly radius: number;
  readonly alpha: number;
  readonly delay: number;
  readonly life: number;
  readonly phase: number;
}

export function createParticleField(
  width: number,
  height: number,
  count: number,
  random: () => number = Math.random,
): OpeningParticle[] {
  if (width <= 0 || height <= 0 || count <= 0) {
    return [];
  }

  return Array.from({ length: count }, () => ({
    x: width * 0.5 + (random() - 0.5) * width * 0.56,
    y: height * 0.5 + (random() - 0.5) * height * 0.6,
    driftX: (random() - 0.5) * 0.18,
    driftY: -0.03 - random() * 0.1,
    radius: 0.35 + random() * 1.25,
    alpha: 0.16 + random() * 0.5,
    delay: random() * 900,
    life: 1600 + random() * 1000,
    phase: random() * Math.PI * 2,
  }));
}
