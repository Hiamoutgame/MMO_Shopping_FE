import { useState } from 'react';

export interface DonutSegment {
  key: string;
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  segments,
  centerValue,
  centerLabel,
  emptyText = 'Chưa có dữ liệu',
}: {
  segments: DonutSegment[];
  centerValue: string | number;
  centerLabel: string;
  emptyText?: string;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const nonZero = segments.filter((s) => s.value > 0);

  const size = 168;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const arcs = nonZero.reduce<
    Array<DonutSegment & { ratio: number; dashArray: string; dashOffset: number }>
  >((acc, seg) => {
    const ratio = total > 0 ? seg.value / total : 0;
    const dashLength = ratio * circumference;
    const dashArray = `${dashLength} ${circumference - dashLength}`;
    const prevEnd =
      acc.length > 0
        ? -acc[acc.length - 1].dashOffset + acc[acc.length - 1].ratio * circumference
        : 0;
    acc.push({ ...seg, ratio, dashArray, dashOffset: -prevEnd });
    return acc;
  }, []);

  const hovered = arcs.find((a) => a.key === hoveredKey);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={strokeWidth}
          />
          {arcs.map((arc) => {
            const isHovered = hoveredKey === arc.key;
            return (
              <circle
                key={arc.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={arc.dashArray}
                strokeDashoffset={arc.dashOffset}
                strokeLinecap="butt"
                className="cursor-pointer transition-all duration-200"
                style={{
                  opacity: hoveredKey && !isHovered ? 0.45 : 1,
                }}
                onMouseEnter={() => setHoveredKey(arc.key)}
                onMouseLeave={() => setHoveredKey(null)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[22px] font-extrabold leading-none text-white">
            {hovered ? hovered.value : centerValue}
          </span>
          <span className="mt-1 max-w-[92px] truncate text-[11px] font-medium text-[#94A3B8]">
            {hovered ? hovered.label : centerLabel}
          </span>
        </div>
      </div>

      {total === 0 ? (
        <div className="text-[13px] text-[#7c8eb5]">{emptyText}</div>
      ) : (
        <ul className="flex w-full flex-1 flex-col gap-2">
          {segments.map((seg) => {
            const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
            const isHovered = hoveredKey === seg.key;
            return (
              <li
                key={seg.key}
                onMouseEnter={() => setHoveredKey(seg.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={`flex cursor-default items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] transition-colors ${
                  isHovered ? 'bg-white/[0.06]' : ''
                }`}
              >
                <span className="flex items-center gap-2 text-[#DCE4F8]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="truncate">{seg.label}</span>
                </span>
                <span className="ml-2 flex items-center gap-2 font-mono">
                  <span className="font-bold text-white">{seg.value}</span>
                  <span className="w-9 text-right text-[11px] text-[#7c8eb5]">{pct}%</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export interface BarItem {
  key: string;
  label: string;
  value: number;
  displayValue: string;
  color: string;
}

export function HorizontalBarList({ items }: { items: BarItem[] }) {
  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => {
        const widthPct = item.value > 0 ? Math.max((item.value / max) * 100, 3) : 0;
        return (
          <div key={item.key} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="text-[#B4C2E0]">{item.label}</span>
              <span className="font-mono font-bold text-white">{item.displayValue}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface TrendPoint {
  label: string;
  fullLabel: string;
  value: number;
  formattedValue: string;
  secondaryText?: string;
}

export function TrendAreaChart({
  points,
  accentColor = '#0EA5E9',
  height = 210,
  emptyText = 'Chưa có dữ liệu xu hướng',
}: {
  points: TrendPoint[];
  accentColor?: string;
  height?: number;
  emptyText?: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-dashed border-white/10 text-[13px] text-[#7c8eb5]"
        style={{ height }}
      >
        {emptyText}
      </div>
    );
  }

  const width = 640;
  const padLeft = 16;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 30;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxVal = Math.max(...points.map((p) => p.value), 1);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? padLeft + chartW / 2
        : padLeft + (idx / (points.length - 1)) * chartW;
    const y = padTop + chartH - (p.value / maxVal) * chartH;
    return { x, y, point: p };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`
      : '';

  const gradientId = `trend-grad-${accentColor.replace('#', '')}`;
  const active = activeIndex !== null ? coords[activeIndex] : null;

  return (
    <div className="relative w-full select-none">
      {active && (
        <div
          className="pointer-events-none absolute top-1 z-10 rounded-lg border border-white/15 bg-[#080D1D]/95 px-3 py-1.5 text-[11.5px] shadow-lg"
          style={{
            left: `${Math.min(Math.max((active.x / width) * 100, 12), 78)}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <div className="font-mono text-[10px] text-[#7c8eb5]">{active.point.fullLabel}</div>
          <div className="font-mono font-bold text-white">{active.point.formattedValue}</div>
          {active.point.secondaryText && (
            <div className="text-[11px] text-[#94A3B8]">{active.point.secondaryText}</div>
          )}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        preserveAspectRatio="none"
        onMouseLeave={() => setActiveIndex(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.35" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padTop + chartH * (1 - t);
          return (
            <line
              key={t}
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="3 3"
            />
          );
        })}

        {/* Area & Line */}
        {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={accentColor}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Active vertical guide */}
        {active && (
          <line
            x1={active.x}
            y1={padTop}
            x2={active.x}
            y2={padTop + chartH}
            stroke="rgba(255,255,255,0.2)"
            strokeDasharray="3 3"
          />
        )}

        {/* Data points & hit zones */}
        {coords.map((c, idx) => {
          const isActive = activeIndex === idx;
          const showLabel =
            points.length <= 8 || idx === 0 || idx === points.length - 1 || idx % 2 === 0;
          return (
            <g key={c.point.fullLabel}>
              {showLabel && (
                <text
                  x={c.x}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-[#7c8eb5] font-mono text-[10px]"
                >
                  {c.point.label}
                </text>
              )}
              <circle
                cx={c.x}
                cy={c.y}
                r={isActive ? 5 : 3}
                fill={isActive ? '#FFFFFF' : accentColor}
                stroke={accentColor}
                strokeWidth={isActive ? 2.5 : 0}
              />
              <rect
                x={c.x - chartW / Math.max(points.length * 2, 2)}
                y={padTop}
                width={chartW / Math.max(points.length, 1)}
                height={chartH + 20}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(idx)}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
