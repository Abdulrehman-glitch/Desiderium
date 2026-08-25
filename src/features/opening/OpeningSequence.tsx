import { useEffect, useRef, useState } from 'react';

import { createParticleField } from './particles';
import './opening-sequence.css';

interface OpeningSequenceProps {
  readonly onComplete: () => void;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReduced(media.matches);
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  return reduced;
}

function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) {
      return;
    }
    const context = canvas.getContext('2d');
    if (context === null) {
      return;
    }
    const drawingSurface = canvas;
    const drawingContext = context;

    let animationFrame = 0;
    let startedAt = performance.now();
    let particles = createParticleField(1, 1, 1);

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      drawingSurface.width = Math.round(width * ratio);
      drawingSurface.height = Math.round(height * ratio);
      drawingSurface.style.width = `${String(width)}px`;
      drawingSurface.style.height = `${String(height)}px`;
      drawingContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.max(18, Math.min(34, Math.round(width / 42)));
      particles = createParticleField(width, height, count);
      startedAt = performance.now();
    }

    function draw(now: number) {
      const elapsed = now - startedAt;
      drawingContext.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (const particle of particles) {
        const age = elapsed - particle.delay;
        if (age <= 0 || age >= particle.life) {
          continue;
        }

        const progress = age / particle.life;
        const presence = Math.sin(progress * Math.PI);
        const shimmer = 0.84 + Math.sin(particle.phase + age * 0.004) * 0.16;
        const x = particle.x + particle.driftX * age + Math.sin(particle.phase + age * 0.001) * 2;
        const y = particle.y + particle.driftY * age;
        drawingContext.beginPath();
        drawingContext.arc(x, y, particle.radius, 0, Math.PI * 2);
        drawingContext.fillStyle = `rgba(214, 167, 127, ${String(particle.alpha * presence * shimmer)})`;
        drawingContext.fill();
      }

      if (elapsed < 2350) {
        animationFrame = requestAnimationFrame(draw);
      }
    }

    resize();
    animationFrame = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="opening-sequence__particles" aria-hidden="true" />;
}

export function OpeningSequence({ onComplete }: OpeningSequenceProps) {
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const timeout = window.setTimeout(onComplete, reducedMotion ? 420 : 2350);
    return () => window.clearTimeout(timeout);
  }, [onComplete, reducedMotion]);

  return (
    <div
      className="opening-sequence"
      data-reduced-motion={reducedMotion}
      role="status"
      aria-label="Desiderium is opening"
    >
      {!reducedMotion ? <ParticleField /> : null}
      {!reducedMotion ? <div className="opening-sequence__halo" aria-hidden="true" /> : null}
      <p className="opening-sequence__name">Desiderium</p>
    </div>
  );
}
