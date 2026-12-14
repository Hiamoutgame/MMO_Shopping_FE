import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  r: number;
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
  len: number;
  width: number;
  life: number;
  max: number;
  color: string;
  glow: number;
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
 * Pauses when the tab is hidden and renders a static starfield under prefers-reduced-motion.
 */
export function GalaxySpaceCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduceMotion = motionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars: Star[] = [];
    let meteors: Meteor[] = [];
    let lastTime = 0;
    let rafId = 0;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    const isMobile = () => window.innerWidth < 700;

    const makeMeteor = (initial = false): Meteor => {
      const angle = rand(Math.PI * 0.19, Math.PI * 0.34);
      const speed = rand(7, 17);
      const x = initial ? rand(-width * 0.15, width * 1.1) : rand(-width * 0.35, width * 0.95);
      const y = initial ? rand(-height * 0.1, height * 1.05) : rand(-height * 0.45, -20);
      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: rand(55, 190),
        width: rand(0.65, 1.8),
        life: initial ? rand(0.15, 1) : 0,
        max: rand(1.1, 2.1),
        color: METEOR_COLORS[Math.floor(Math.random() * METEOR_COLORS.length)],
        glow: rand(5, 14),
      };
    };

    const drawStaticStars = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.tint;
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile() ? 1.25 : 1.6);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const starCount = isMobile() ? 1400 : 2800;
      stars = Array.from({ length: starCount }, () => ({
        x: rand(0, width),
        y: rand(0, height),
        r: rand(0.35, 1.55),
        alpha: rand(0.22, 0.95),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.5, 2.2),
        tint: Math.random() < 0.12 ? (Math.random() < 0.5 ? '#9deaff' : '#d4b7ff') : '#ffffff',
      }));

      const targetMeteors = reduceMotion ? 0 : isMobile() ? 80 : 150;
      meteors = Array.from({ length: targetMeteors }, () => makeMeteor(true));

      if (reduceMotion) {
        drawStaticStars();
      }
    };

    const drawFrame = (now: number) => {
      if (reduceMotion || document.hidden) return;

      const minInterval = isMobile() ? 30 : 22;
      if (now - lastTime < minInterval) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const dt = lastTime ? Math.min((now - lastTime) / 16.67, 2) : 1;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = 0.55 + 0.45 * Math.sin(now * 0.001 * s.speed + s.phase);
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.r > 1.15 && twinkle > 0.86) {
          ctx.globalAlpha = 0.16 * twinkle;
          ctx.fillRect(s.x - 3, s.y - 0.35, 6, 0.7);
          ctx.fillRect(s.x - 0.35, s.y - 3, 0.7, 6);
        }
      }

      for (let i = 0; i < meteors.length; i++) {
        const m = meteors[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life += 0.008 * dt;

        const fade = Math.min(1, m.life * 3, Math.max(0, (m.max - m.life) * 2));
        const mag = Math.hypot(m.vx, m.vy);
        const ux = m.vx / mag;
        const uy = m.vy / mag;
        const tailX = m.x - ux * m.len;
        const tailY = m.y - uy * m.len;

        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${fade * 0.95})`);
        grad.addColorStop(0.18, `rgba(${m.color}, ${fade * 0.7})`);
        grad.addColorStop(1, 'rgba(120, 130, 255, 0)');

        ctx.globalAlpha = fade;
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.width;
        ctx.shadowBlur = m.glow;
        ctx.shadowColor = `rgb(${m.color})`;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.width * 1.25, 0, Math.PI * 2);
        ctx.fill();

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
