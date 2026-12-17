import { useEffect, useRef } from 'react';

interface TwinkleStar {
  x: number;
  y: number;
  size: number;
  cross: boolean;
  alpha: number;
  phase: number;
  speed: number;
  tint: string;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ux: number;
  uy: number;
  len: number;
  width: number;
  life: number;
  max: number;
  color: string;
}

const METEOR_COLORS = [
  '255, 255, 255',
  '125, 211, 252',
  '87, 234, 255',
  '147, 197, 253',
] as const;

const rand = (min: number, max: number) => Math.random() * (max - min) + min;

/**
 * Full-viewport animated starfield and meteor streak canvas.
 * Pre-renders static background stars onto an offscreen canvas, draws twinkling
 * foreground stars with fillRect, and avoids shadowBlur for smooth 30fps rendering.
 * Pauses when the tab is hidden and renders a static starfield under prefers-reduced-motion.
 */
export function GalaxySpaceCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const starBuffer = document.createElement('canvas');
    const starCtx = starBuffer.getContext('2d', { alpha: true });

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduceMotion = motionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let twinkleStars: TwinkleStar[] = [];
    let meteors: Meteor[] = [];
    let lastTime = 0;
    let rafId = 0;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    const isMobile = () => window.innerWidth < 700;

    const makeMeteor = (initial = false): Meteor => {
      const angle = rand(Math.PI * 0.19, Math.PI * 0.34);
      const speed = rand(7, 15);
      const ux = Math.cos(angle);
      const uy = Math.sin(angle);
      const x = initial ? rand(-width * 0.15, width * 1.1) : rand(-width * 0.3, width * 0.95);
      const y = initial ? rand(-height * 0.1, height * 1.05) : rand(-height * 0.35, -20);
      return {
        x,
        y,
        vx: ux * speed,
        vy: uy * speed,
        ux,
        uy,
        len: rand(60, 175),
        width: rand(0.75, 1.7),
        life: initial ? rand(0.15, 1) : 0,
        max: rand(1.1, 2.0),
        color: METEOR_COLORS[Math.floor(Math.random() * METEOR_COLORS.length)],
      };
    };

    const populateStaticStars = (count: number) => {
      if (!starCtx) return;
      starCtx.clearRect(0, 0, width, height);
      for (let i = 0; i < count; i++) {
        const x = rand(0, width);
        const y = rand(0, height);
        const size = rand(0.6, 1.8);
        const alpha = rand(0.18, 0.72);
        const tint = Math.random() < 0.14 ? (Math.random() < 0.5 ? '#9deaff' : '#d4b7ff') : '#ffffff';
        starCtx.globalAlpha = alpha;
        starCtx.fillStyle = tint;
        starCtx.fillRect(x, y, size, size);
      }
      starCtx.globalAlpha = 1;
    };

    const drawStaticOnly = () => {
      ctx.clearRect(0, 0, width, height);
      if (starCtx && starBuffer.width > 0 && starBuffer.height > 0) {
        ctx.drawImage(starBuffer, 0, 0, width, height);
      }
      for (let i = 0; i < twinkleStars.length; i++) {
        const s = twinkleStars[i];
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.tint;
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (starCtx) {
        starBuffer.width = Math.floor(width * dpr);
        starBuffer.height = Math.floor(height * dpr);
        starCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        populateStaticStars(isMobile() ? 320 : 650);
      }

      const twinkleCount = isMobile() ? 65 : 130;
      twinkleStars = Array.from({ length: twinkleCount }, () => {
        const size = rand(1.0, 2.2);
        return {
          x: rand(0, width),
          y: rand(0, height),
          size,
          cross: size > 1.75,
          alpha: rand(0.35, 0.95),
          phase: rand(0, Math.PI * 2),
          speed: rand(0.6, 2.0),
          tint: Math.random() < 0.18 ? (Math.random() < 0.5 ? '#9deaff' : '#d4b7ff') : '#ffffff',
        };
      });

      const targetMeteors = reduceMotion ? 0 : isMobile() ? 14 : 28;
      meteors = Array.from({ length: targetMeteors }, () => makeMeteor(true));

      if (reduceMotion) {
        drawStaticOnly();
      }
    };

    const drawFrame = (now: number) => {
      if (reduceMotion || document.hidden) return;

      const minInterval = isMobile() ? 42 : 33;
      if (now - lastTime < minInterval) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const dt = lastTime ? Math.min((now - lastTime) / 16.67, 2.5) : 1;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      if (starCtx && starBuffer.width > 0 && starBuffer.height > 0) {
        ctx.drawImage(starBuffer, 0, 0, width, height);
      }

      const timeSec = now * 0.001;
      for (let i = 0; i < twinkleStars.length; i++) {
        const s = twinkleStars[i];
        const twinkle = 0.5 + 0.5 * Math.sin(timeSec * s.speed + s.phase);
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.tint;
        ctx.fillRect(s.x, s.y, s.size, s.size);

        if (s.cross && twinkle > 0.86) {
          ctx.globalAlpha = 0.18 * twinkle;
          ctx.fillRect(s.x - 2.5, s.y + s.size * 0.5 - 0.35, 6, 0.7);
          ctx.fillRect(s.x + s.size * 0.5 - 0.35, s.y - 2.5, 0.7, 6);
        }
      }

      for (let i = 0; i < meteors.length; i++) {
        const m = meteors[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life += 0.008 * dt;

        const fade = Math.min(1, m.life * 3, Math.max(0, (m.max - m.life) * 2));
        const tailX = m.x - m.ux * m.len;
        const tailY = m.y - m.uy * m.len;

        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${fade * 0.95})`);
        grad.addColorStop(0.22, `rgba(${m.color}, ${fade * 0.68})`);
        grad.addColorStop(1, 'rgba(120, 130, 255, 0)');

        // Soft outer glow pass without expensive shadowBlur
        ctx.globalAlpha = fade * 0.25;
        ctx.strokeStyle = `rgb(${m.color})`;
        ctx.lineWidth = m.width * 3;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.ux * m.len * 0.45, m.y - m.uy * m.len * 0.45);
        ctx.stroke();

        // Crisp meteor trail
        ctx.globalAlpha = fade;
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.width;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        // Bright meteor head
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(m.x - m.width, m.y - m.width, m.width * 2, m.width * 2);

        if (m.x > width + 220 || m.y > height + 220 || m.life > m.max) {
          meteors[i] = makeMeteor(false);
        }
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(drawFrame);
    };

    const startLoop = () => {
      cancelAnimationFrame(rafId);
      if (!reduceMotion && !document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 120);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        startLoop();
      }
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reduceMotion = event.matches;
      resize();
      startLoop();
    };

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    motionQuery.addEventListener('change', handleMotionChange);

    resize();
    startLoop();

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
