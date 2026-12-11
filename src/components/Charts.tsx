import React, { useState } from 'react';
import {
  ExitReasonItem,
  FactorBucket,
  GroupMetric,
  MonthlyExitPoint,
} from '../types/hr';

const ELECTRIC_BLUE = '#60A5FA';
const VIOLET = '#A78BFA';
const TEAL = '#2DD4BF';
const CORAL = '#FB7185';
const AMBER = '#FBBF24';

function getRateColor(rate: number, benchmark: number): string {
  if (rate >= benchmark + 4) return CORAL;
  if (rate >= benchmark + 1) return AMBER;
  if (rate <= benchmark - 4) return TEAL;
  return ELECTRIC_BLUE;
}

/* 1. Horizontal Rate Bar Chart (Departments) */
export const HorizontalRateChart: React.FC<{
  data: GroupMetric[];
  benchmarkRate: number;
}> = ({ data, benchmarkRate }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data.length) {
    return (
      <div className="py-12 text-center text-sm text-[#94A3B8]">
        No department data matches the current filters.
      </div>
    );
  }

  const maxRate = Math.max(...data.map((d) => d.attritionRate), benchmarkRate, 10);
  const scaleMax = Math.ceil((maxRate * 1.15) / 10) * 10 || 40;
  const benchPct = Math.min(100, (benchmarkRate / scaleMax) * 100);
  const scaleTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(scaleMax * t));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8] pb-2.5 border-b border-white/[0.08]">
        <span className="font-medium text-[#CBD5E1]">Sorted highest to lowest attrition</span>
        <div className="flex items-center gap-4 tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-[#FB7185] inline-block" />
            Elevated (+4 pts)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-[#60A5FA] inline-block" />
            Near avg ({benchmarkRate}%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-[#2DD4BF] inline-block" />
            Lower (-4 pts)
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        {data.map((item, idx) => {
          const widthPct = Math.min(100, (item.attritionRate / scaleMax) * 100);
          const barColor = getRateColor(item.attritionRate, benchmarkRate);
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`rounded-xl px-3 py-2 transition-colors duration-150 ${
                isHovered ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="text-[13px] font-semibold text-white truncate">
                    {item.label}
                  </span>
                  <span className="text-[11px] text-[#94A3B8] tabular-nums shrink-0">
                    {item.voluntaryExits} vol · {item.involuntaryExits} invol
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs tabular-nums shrink-0">
                  <span className="text-[#94A3B8]">
                    {item.exits}/{item.headcount}
                  </span>
                  <span
                    className="font-mono font-bold text-[13px] w-12 text-right"
                    style={{ color: barColor }}
                  >
                    {item.attritionRate.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="relative h-2 w-full rounded-full bg-white/[0.08] overflow-visible">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(widthPct, item.attritionRate > 0 ? 2 : 0)}%`,
                    backgroundColor: barColor,
                  }}
                />
                <div
                  title={`Selection average: ${benchmarkRate}%`}
                  className="absolute -top-1 -bottom-1 w-[1.5px] bg-white/70 pointer-events-none"
                  style={{ left: `${benchPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Scale Axis */}
      <div className="px-3 pt-2 flex items-center justify-between text-[10px] font-mono text-[#94A3B8] tabular-nums border-t border-white/[0.08]">
        {scaleTicks.map((t) => (
          <span key={t}>{t}%</span>
        ))}
      </div>
    </div>
  );
};

/* 2. Vertical Column Chart (Job Levels) */
export const VerticalColumnChart: React.FC<{
  data: GroupMetric[];
  benchmarkRate: number;
}> = ({ data, benchmarkRate }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data.length) {
    return (
      <div className="py-12 text-center text-sm text-[#94A3B8]">
        No job level data matches the current filters.
      </div>
    );
  }

  const maxRate = Math.max(...data.map((d) => d.attritionRate), benchmarkRate, 10);
  const yMax = Math.ceil((maxRate * 1.22) / 5) * 5;
  const svgW = 540;
  const svgH = 250;
  const pad = { top: 28, right: 20, bottom: 54, left: 40 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;
  const slotW = plotW / data.length;
  const barW = Math.min(54, slotW * 0.52);

  const benchY = pad.top + plotH - (benchmarkRate / yMax) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t));

  return (
    <div className="space-y-3">
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Job-level attrition rate column chart"
      >
        {/* Horizontal grid lines */}
        {ticks.map((tick) => {
          const y = pad.top + plotH - (tick / yMax) * plotH;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={svgW - pad.right}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="3 3"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#94A3B8] text-[10.5px] font-mono tabular-nums"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {/* Baseline */}
        <line
          x1={pad.left}
          x2={svgW - pad.right}
          y1={pad.top + plotH}
          y2={pad.top + plotH}
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1"
        />

        {/* Benchmark Dashed Line */}
        <line
          x1={pad.left}
          x2={svgW - pad.right}
          y1={benchY}
          y2={benchY}
          stroke="#E8E9FF"
          strokeWidth="1.25"
          strokeDasharray="4 4"
          opacity={0.55}
        />
        <text
          x={svgW - pad.right}
          y={benchY - 6}
          textAnchor="end"
          className="fill-[#E8E9FF] text-[10px] font-semibold"
        >
          Avg {benchmarkRate}%
        </text>

        {/* Columns */}
        {data.map((d, idx) => {
          const xCenter = pad.left + idx * slotW + slotW / 2;
          const barH = Math.max(0, (d.attritionRate / yMax) * plotH);
          const x = xCenter - barW / 2;
          const y = pad.top + plotH - barH;
          const fill = getRateColor(d.attritionRate, benchmarkRate);
          const isHovered = hoveredIdx === idx;
          const levelCode = d.label.split(' ')[0];
          const levelTitle = d.label.split(' ').slice(1).join(' ');

          return (
            <g
              key={d.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={8}
                fill={fill}
                opacity={hoveredIdx === null || isHovered ? 0.92 : 0.38}
                className="transition-opacity duration-150"
              />
              <text
                x={xCenter}
                y={Math.max(pad.top + 10, y - 7)}
                textAnchor="middle"
                className="fill-white text-[11.5px] font-mono font-bold tabular-nums"
              >
                {d.attritionRate.toFixed(1)}%
              </text>
              <text
                x={xCenter}
                y={pad.top + plotH + 17}
                textAnchor="middle"
                className="fill-white text-[11.5px] font-semibold"
              >
                {levelCode}
              </text>
              <text
                x={xCenter}
                y={pad.top + plotH + 31}
                textAnchor="middle"
                className="fill-[#94A3B8] text-[10px]"
              >
                {levelTitle || 'Staff'}
              </text>
              <text
                x={xCenter}
                y={pad.top + plotH + 44}
                textAnchor="middle"
                className="fill-[#94A3B8] text-[9.5px] font-mono tabular-nums"
              >
                {d.exits}/{d.headcount}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="rounded-xl bg-white/[0.04] border border-white/[0.07] px-3.5 py-2 text-xs text-[#CBD5E1] flex items-center justify-between tabular-nums">
        {hoveredIdx !== null && data[hoveredIdx] ? (
          <>
            <span className="font-semibold text-white">{data[hoveredIdx].label}</span>
            <span>
              {data[hoveredIdx].exits} exits of {data[hoveredIdx].headcount} staff ·{' '}
              <strong className="text-[#60A5FA]">{data[hoveredIdx].attritionRate}%</strong> (
              {data[hoveredIdx].voluntaryExits} voluntary)
            </span>
          </>
        ) : (
          <>
            <span>Hover any column for detailed exit split</span>
            <span className="font-mono text-[11px] text-[#94A3B8]">
              Dashed line: {benchmarkRate}% selection avg
            </span>
          </>
        )}
      </div>
    </div>
  );
};

/* 3. Location Lollipop / Dot-Track Chart */
export const LocationLollipopChart: React.FC<{
  data: GroupMetric[];
  benchmarkRate: number;
}> = ({ data, benchmarkRate }) => {
  if (!data.length) {
    return (
      <div className="py-12 text-center text-sm text-[#94A3B8]">
        No location data matches the current filters.
      </div>
    );
  }

  const maxRate = Math.max(...data.map((d) => d.attritionRate), benchmarkRate, 10);
  const scaleMax = Math.ceil((maxRate * 1.18) / 5) * 5;
  const benchPct = Math.min(100, (benchmarkRate / scaleMax) * 100);

  return (
    <div className="space-y-4 pt-1">
      {data.map((loc) => {
        const pct = Math.min(100, (loc.attritionRate / scaleMax) * 100);
        const color = getRateColor(loc.attritionRate, benchmarkRate);

        return (
          <div key={loc.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-baseline gap-2">
                <span className="font-semibold text-white text-[13px]">{loc.label}</span>
                <span className="text-xs text-[#94A3B8] tabular-nums">
                  {loc.headcount} staff
                </span>
              </div>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="text-xs text-[#94A3B8]">{loc.exits} exits</span>
                <span
                  className="font-mono text-[13px] font-bold w-12 text-right"
                  style={{ color }}
                >
                  {loc.attritionRate.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="relative h-5 flex items-center">
              <div className="w-full h-1.5 rounded-full bg-white/[0.08]" />
              <div
                className="absolute left-0 h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: color, opacity: 0.85 }}
              />
              <div
                className="absolute top-0 bottom-0 w-[1.5px] bg-white/60"
                style={{ left: `${benchPct}%` }}
                title={`Selection average ${benchmarkRate}%`}
              />
              <div
                className="absolute w-3.5 h-3.5 rounded-full border-2 border-[#161F3D] shadow-sm -translate-x-1/2 transition-all duration-300"
                style={{ left: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
      <div className="pt-2.5 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#94A3B8] tabular-nums">
        <span>Vertical marker shows selection average</span>
        <span className="font-mono font-semibold text-white">{benchmarkRate}%</span>
      </div>
    </div>
  );
};

/* 4. Voluntary vs Involuntary Donut Chart */
export const ExitTypeDonutChart: React.FC<{
  voluntary: number;
  involuntary: number;
  unspecified: number;
  totalExits: number;
}> = ({ voluntary, involuntary, unspecified, totalExits }) => {
  const [hoverSlice, setHoverSlice] = useState<string | null>(null);

  if (totalExits === 0) {
    return (
      <div className="py-12 text-center text-sm text-[#94A3B8]">
        No employee exits in the current filter selection.
      </div>
    );
  }

  const segments = [
    {
      key: 'Voluntary',
      count: voluntary,
      pct: Math.round((voluntary / totalExits) * 1000) / 10,
      color: ELECTRIC_BLUE,
      desc: 'Employee-initiated departures',
    },
    {
      key: 'Involuntary',
      count: involuntary,
      pct: Math.round((involuntary / totalExits) * 1000) / 10,
      color: VIOLET,
      desc: 'Performance or restructuring exits',
    },
    ...(unspecified > 0
      ? [
          {
            key: 'Unspecified',
            count: unspecified,
            pct: Math.round((unspecified / totalExits) * 1000) / 10,
            color: TEAL,
            desc: 'Exit type not recorded',
          },
        ]
      : []),
  ];

  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
      <div className="relative w-44 h-44 shrink-0">
        <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="22"
          />
          {segments.map((seg) => {
            const dashLen = (seg.count / totalExits) * circumference;
            const dashOffset = -(cumulativePct / 100) * circumference;
            cumulativePct += (seg.count / totalExits) * 100;
            const isHovered = hoverSlice === seg.key;

            return (
              <circle
                key={seg.key}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? 25 : 22}
                strokeDasharray={`${dashLen} ${circumference - dashLen}`}
                strokeDashoffset={dashOffset}
                onMouseEnter={() => setHoverSlice(seg.key)}
                onMouseLeave={() => setHoverSlice(null)}
                className="cursor-pointer transition-all duration-150"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="font-mono text-2xl font-bold text-white tabular-nums">
            {totalExits}
          </span>
          <span className="text-[11px] font-medium text-[#94A3B8]">Total Exits</span>
        </div>
      </div>

      <div className="flex-1 w-full divide-y divide-white/[0.08]">
        {segments.map((seg) => (
          <div
            key={seg.key}
            onMouseEnter={() => setHoverSlice(seg.key)}
            onMouseLeave={() => setHoverSlice(null)}
            className={`flex items-center justify-between px-3 py-3 transition-colors rounded-xl ${
              hoverSlice === seg.key ? 'bg-white/[0.08]' : ''
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="w-2.5 h-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <div>
                <div className="text-[13px] font-semibold text-white">{seg.key}</div>
                <div className="text-xs text-[#94A3B8]">{seg.desc}</div>
              </div>
            </div>
            <div className="text-right tabular-nums">
              <div className="font-mono text-sm font-bold text-white">
                {seg.pct.toFixed(1)}%
              </div>
              <div className="text-xs text-[#94A3B8]">{seg.count} exits</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* 5. Monthly Exit Trend Area/Line Chart */
export const MonthlyTrendAreaChart: React.FC<{
  data: MonthlyExitPoint[];
}> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data.length) {
    return (
      <div className="py-12 text-center text-sm text-[#94A3B8]">
        No dated exits found in the selected data.
      </div>
    );
  }

  const svgW = 760;
  const svgH = 240;
  const pad = { top: 28, right: 26, bottom: 42, left: 40 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const maxExits = Math.max(...data.map((d) => d.totalExits), 4);
  const yMax = Math.ceil(maxExits / 5) * 5 || 5;

  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? pad.left + plotW / 2
        : pad.left + (idx / (data.length - 1)) * plotW;
    const y = pad.top + plotH - (d.totalExits / yMax) * plotH;
    const yVol = pad.top + plotH - (d.voluntaryExits / yMax) * plotH;
    return { ...d, x, y, yVol };
  });

  const peakPoint = [...points].sort((a, b) => b.totalExits - a.totalExits)[0];

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
      : '';

  const volLinePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yVol.toFixed(1)}`)
    .join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
        <div className="flex items-center gap-5">
          <span className="inline-flex items-center gap-1.5 text-[#CBD5E1]">
            <span className="w-3.5 h-0.5 bg-[#60A5FA] inline-block" />
            Total Exits
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#CBD5E1]">
            <span className="w-3.5 h-0.5 border-b-2 border-dashed border-[#2DD4BF] inline-block" />
            Voluntary Exits
          </span>
        </div>
        {hoveredIdx !== null && points[hoveredIdx] ? (
          <span className="font-mono text-xs font-semibold text-white bg-white/[0.08] px-3 py-1 rounded-lg tabular-nums">
            {points[hoveredIdx].label}: {points[hoveredIdx].totalExits} total (
            {points[hoveredIdx].voluntaryExits} vol ·{' '}
            {points[hoveredIdx].involuntaryExits} invol)
          </span>
        ) : peakPoint && peakPoint.totalExits > 0 ? (
          <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
            Peak: <strong className="text-[#2DD4BF]">{peakPoint.label}</strong> (
            {peakPoint.totalExits} exits)
          </span>
        ) : null}
      </div>

      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Monthly employee exit trend chart"
      >
        <defs>
          <linearGradient id="exitAreaDark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3563F6" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = pad.top + plotH - (tick / yMax) * plotH;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={svgW - pad.right}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="3 3"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#94A3B8] text-[10.5px] font-mono tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        <line
          x1={pad.left}
          x2={svgW - pad.right}
          y1={pad.top + plotH}
          y2={pad.top + plotH}
          stroke="rgba(255,255,255,0.18)"
        />

        {areaPath && <path d={areaPath} fill="url(#exitAreaDark)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={ELECTRIC_BLUE}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {volLinePath && (
          <path
            d={volLinePath}
            fill="none"
            stroke={TEAL}
            strokeWidth="1.9"
            strokeDasharray="5 4"
          />
        )}

        {points.map((p, idx) => {
          const isHovered = hoveredIdx === idx;
          const isPeak = peakPoint && p.monthKey === peakPoint.monthKey && p.totalExits > 0;
          return (
            <g
              key={p.monthKey}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={p.x - 20}
                y={pad.top}
                width={40}
                height={plotH + 26}
                fill="transparent"
              />
              {isHovered && (
                <line
                  x1={p.x}
                  x2={p.x}
                  y1={pad.top}
                  y2={pad.top + plotH}
                  stroke="rgba(255,255,255,0.35)"
                  strokeDasharray="2 2"
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={isHovered ? 6 : isPeak ? 5 : 3.6}
                fill={isPeak ? TEAL : '#151E3B'}
                stroke={isPeak ? '#FFFFFF' : ELECTRIC_BLUE}
                strokeWidth="2"
              />
              <text
                x={p.x}
                y={p.y - 10}
                textAnchor="middle"
                className={`text-[10.5px] font-mono tabular-nums ${
                  isHovered || isPeak ? 'fill-white font-bold' : 'fill-[#CBD5E1]'
                }`}
              >
                {p.totalExits}
              </text>
              <text
                x={p.x}
                y={pad.top + plotH + 18}
                textAnchor="middle"
                className="fill-[#CBD5E1] text-[10.5px] font-medium"
              >
                {p.label.split(' ')[0]}
              </text>
              <text
                x={p.x}
                y={pad.top + plotH + 31}
                textAnchor="middle"
                className="fill-[#94A3B8] text-[9.5px] font-mono"
              >
                {p.label.split(' ')[1]?.slice(2) ? `'${p.label.split(' ')[1].slice(2)}` : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/* 6. Factor Cohort Bar Chart */
export const FactorBarChart: React.FC<{
  buckets: FactorBucket[];
  benchmarkRate: number;
}> = ({ buckets, benchmarkRate }) => {
  if (!buckets.length) {
    return (
      <div className="py-8 text-center text-sm text-[#94A3B8]">
        No cohort data available in current selection.
      </div>
    );
  }

  const maxRate = Math.max(...buckets.map((b) => b.attritionRate), benchmarkRate, 10);
  const scaleMax = Math.ceil((maxRate * 1.18) / 5) * 5;
  const benchPct = Math.min(100, (benchmarkRate / scaleMax) * 100);

  return (
    <div className="space-y-3.5">
      {buckets.map((b) => {
        const pct = Math.min(100, (b.attritionRate / scaleMax) * 100);
        const color = getRateColor(b.attritionRate, benchmarkRate);

        return (
          <div key={b.label} className="space-y-1.5">
            <div className="flex items-baseline justify-between text-xs sm:text-[13px]">
              <span className="font-semibold text-white">{b.label}</span>
              <span className="tabular-nums text-[#94A3B8] text-xs">
                {b.exits} exits / {b.headcount} staff
                <strong
                  className="ml-2.5 font-mono text-[13px] font-bold"
                  style={{ color }}
                >
                  {b.attritionRate.toFixed(1)}%
                </strong>
              </span>
            </div>
            <div className="relative h-2.5 w-full rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(pct, b.attritionRate > 0 ? 2 : 0)}%`,
                  backgroundColor: color,
                }}
              />
              <div
                className="absolute -top-1 -bottom-1 w-[1.5px] bg-white/65"
                style={{ left: `${benchPct}%` }}
                title={`Selection average: ${benchmarkRate}%`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* 7. Exit Reasons Horizontal Chart */
export const ExitReasonsBarChart: React.FC<{
  reasons: ExitReasonItem[];
  accentColor?: string;
}> = ({ reasons, accentColor = ELECTRIC_BLUE }) => {
  if (!reasons.length) {
    return (
      <div className="py-8 text-center text-sm text-[#94A3B8]">
        No recorded exit reasons in the current selection.
      </div>
    );
  }

  const maxCount = Math.max(...reasons.map((r) => r.count), 1);

  return (
    <div className="space-y-3">
      {reasons.map((item) => {
        const widthPct = (item.count / maxCount) * 100;
        return (
          <div key={item.reason} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs sm:text-[13px]">
              <span className="font-semibold text-white truncate">{item.reason}</span>
              <span className="font-mono text-xs font-semibold text-[#CBD5E1] tabular-nums shrink-0">
                {item.count} exits · {item.sharePct.toFixed(1)}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${widthPct}%`, backgroundColor: accentColor }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
