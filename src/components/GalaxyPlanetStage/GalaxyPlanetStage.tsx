import { useEffect, useId, useState } from 'react';
import galaxyPlanetImg from '../../assets/galaxy-planet.png';

const ORBIT_SEGMENT = 'topmxh.top\u3000✦\u3000';
const ORBIT_TEXT = ORBIT_SEGMENT.repeat(4);

const ONE_LAP = 'A 565 145 0 1 1 1565 478 A 565 145 0 1 1 435 478';
const THREE_LAP_ORBIT_PATH = `M 435 478 ${ONE_LAP} ${ONE_LAP} ${ONE_LAP}`;

const MARQUEE_ITEMS = [
  'GALAXY SMM · DIGITAL UNIVERSE',
  'topmxh.top',
  'SÀN KÊNH TIKTOK',
  'BUFF TƯƠNG TÁC',
];

/**
 * Hero planet visual stage with ringed planet artwork, orbiting domain text
 * along the planetary ring, and a horizontal bottom marquee ticker.
 */
export function GalaxyPlanetStage() {
  const orbitId = useId();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return (
    <div
      className="relative aspect-[1648/928] w-full overflow-hidden bg-[#050814] select-none"
      aria-label="Hành tinh có vành đai với chữ xoay quanh quỹ đạo và dải chữ chạy ngang"
    >
      <img
        src={galaxyPlanetImg}
        alt="Hành tinh có vành đai giữa không gian"
        className="h-full w-full object-fill"
        loading="eager"
        decoding="async"
      />

      {/* Subtle bottom vignette so the horizontal ticker reads cleanly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#050814]/90 via-[#050814]/35 to-transparent"
      />

      {/* Orbiting domain text following the planet ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 drop-shadow-[0_0_6px_rgba(230,240,255,0.9)]"
      >
        <svg viewBox="0 0 1648 928" className="h-full w-full overflow-visible">
          <defs>
            {/* Three continuous laps so startOffset 0% -> 33.3333% loops seamlessly without clipping */}
            <path
              id={orbitId}
              d={THREE_LAP_ORBIT_PATH}
              transform="rotate(-19 1000 478)"
            />
          </defs>
          <text className="galaxy-planet-ring-text">
            <textPath href={`#${orbitId}`} startOffset="0%" dominantBaseline="middle">
              {ORBIT_TEXT}
              {!prefersReducedMotion && (
                <animate
                  attributeName="startOffset"
                  from="0%"
                  to="33.3333%"
                  dur="28s"
                  repeatCount="indefinite"
                />
              )}
            </textPath>
          </text>
        </svg>
      </div>

      {/* Horizontal scrolling marquee strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 overflow-hidden border-t border-sky-300/15 bg-[#050814]/70 py-1.5 backdrop-blur-[2px]"
      >
        <div className="galaxy-marquee-track font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-[#c7daff]/85 sm:text-[11px]">
          {[0, 1].map((dupIndex) => (
            <div key={dupIndex} className="flex shrink-0 items-center">
              {MARQUEE_ITEMS.map((item) => (
                <span key={`${dupIndex}-${item}`} className="inline-flex items-center whitespace-nowrap">
                  <span className="px-3">{item}</span>
                  <span className="text-sky-300">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
