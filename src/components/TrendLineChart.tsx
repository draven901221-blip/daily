import React, { useMemo, useState } from 'react';
import { ChartPoint, buildSmoothCurvePath } from '../utils/healthMetrics';

export interface ChartSeriesConfig {
  key: keyof Pick<ChartPoint, 'systolic' | 'diastolic' | 'heartRate' | 'weightKg' | 'bmi' | 'heightCm'>;
  name: string;
  unit: string;
  color: string;
}

export interface ReferenceBand {
  min: number;
  max: number;
  label: string;
  fill: string;
}

export interface ReferenceGuideLine {
  value: number;
  label: string;
  color: string;
  align?: 'left' | 'right';
  labelPosition?: 'above' | 'below';
}

export interface ChartSummaryStat {
  averageLabel: string;
  averageValue: string;
  unit: string;
  rangeText: string;
}

interface TrendLineChartProps {
  title: string;
  subtitle?: string;
  points: ChartPoint[];
  series: ChartSeriesConfig[];
  summaryStat?: ChartSummaryStat;
  referenceBand?: ReferenceBand;
  referenceBands?: ReferenceBand[];
  referenceLines?: ReferenceGuideLine[];
  referenceSummary?: string;
  height?: number;
  decimals?: number;
  emptyMessage?: string;
  headerAction?: React.ReactNode;
}

export function TrendLineChart({
  title,
  subtitle,
  points,
  series,
  summaryStat,
  referenceBand,
  referenceBands,
  referenceLines,
  referenceSummary,
  height = 260,
  decimals = 0,
  emptyMessage = '此時間區間內尚無紀錄資料',
  headerAction,
}: TrendLineChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const bands = useMemo(
    () => referenceBands ?? (referenceBand ? [referenceBand] : []),
    [referenceBands, referenceBand]
  );

  const width = 680;
  const padLeft = 48;
  const padRight = 22;
  const padTop = 26;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { yMin, yMax, yTicks, hasPlottableValues } = useMemo(() => {
    if (points.length === 0) {
      return { yMin: 0, yMax: 100, yTicks: [0, 25, 50, 75, 100], hasPlottableValues: false };
    }
    const allVals: number[] = [];
    for (const p of points) {
      for (const s of series) {
        const val = p[s.key];
        if (typeof val === 'number' && Number.isFinite(val)) {
          allVals.push(val);
        }
      }
    }
    if (allVals.length === 0) {
      return { yMin: 0, yMax: 100, yTicks: [0, 25, 50, 75, 100], hasPlottableValues: false };
    }
    for (const b of bands) {
      allVals.push(b.min, b.max);
    }
    if (referenceLines) {
      for (const line of referenceLines) {
        allVals.push(line.value);
      }
    }
    const rawMin = Math.min(...allVals);
    const rawMax = Math.max(...allVals);
    const span = Math.max(rawMax - rawMin, decimals > 0 ? 4 : 12);
    const margin = span * 0.18;

    const minBound =
      decimals > 0 ? Math.floor((rawMin - margin) * 2) / 2 : Math.floor((rawMin - margin) / 5) * 5;
    const maxBound =
      decimals > 0 ? Math.ceil((rawMax + margin) * 2) / 2 : Math.ceil((rawMax + margin) / 5) * 5;
    const safeMax = maxBound <= minBound ? minBound + 10 : maxBound;

    const tickCount = 5;
    const ticks: number[] = [];
    for (let i = 0; i < tickCount; i++) {
      const val = minBound + ((safeMax - minBound) * i) / (tickCount - 1);
      ticks.push(decimals > 0 ? Math.round(val * 10) / 10 : Math.round(val));
    }
    return { yMin: minBound, yMax: safeMax, yTicks: ticks, hasPlottableValues: true };
  }, [points, series, bands, referenceLines, decimals]);

  const minTs = points.length > 0 ? points[0].timestamp : 0;
  const maxTs = points.length > 0 ? points[points.length - 1].timestamp : 0;
  const tsSpan = maxTs - minTs;

  const getX = (index: number) => {
    if (points.length <= 1) {
      return padLeft + plotW / 2;
    }
    if (tsSpan <= 0) {
      return padLeft + (index / (points.length - 1)) * plotW;
    }
    return padLeft + ((points[index].timestamp - minTs) / tsSpan) * plotW;
  };

  const getY = (value: number) => {
    const ratio = (value - yMin) / (yMax - yMin || 1);
    return padTop + plotH - ratio * plotH;
  };

  const xLabelIndices = useMemo(() => {
    if (points.length === 0) return [];
    if (points.length === 1) return [0];

    const selected: number[] = [0];
    let lastX = getX(0);
    const minSpacing = 76;

    for (let i = 1; i < points.length - 1; i++) {
      const x = getX(i);
      const endX = getX(points.length - 1);
      if (x - lastX >= minSpacing && endX - x >= minSpacing * 0.85) {
        selected.push(i);
        lastX = x;
      }
    }
    selected.push(points.length - 1);
    return selected;
  }, [points, tsSpan, minTs]);

  const activePoint =
    hoveredIndex !== null && points[hoveredIndex]
      ? points[hoveredIndex]
      : points.length > 0
      ? points[points.length - 1]
      : null;

  const activeIdx =
    hoveredIndex !== null && points[hoveredIndex]
      ? hoveredIndex
      : points.length > 0
      ? points.length - 1
      : null;

  return (
    <section
      aria-label={title}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 h-full flex flex-col"
    >
      {/* Integrated Header & Summary Metric */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          {summaryStat && (
            <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {summaryStat.averageLabel}
                </span>
                <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono-tabular">
                  {summaryStat.averageValue}
                </span>
                {summaryStat.unit && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">{summaryStat.unit}</span>
                )}
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                {summaryStat.rangeText}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {series.map((s) => (
              <div key={s.key} className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                <span
                  className="inline-block w-3 h-0.5 rounded-full"
                  style={{ backgroundColor: s.color }}
                  aria-hidden="true"
                />
                <span>{hoveredIndex !== null ? '檢視' : '最新'}</span>
                {activePoint && (
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                    {activePoint[s.key] !== null
                      ? s.unit
                        ? `${Number(activePoint[s.key]).toFixed(decimals)} ${s.unit}`
                        : Number(activePoint[s.key]).toFixed(decimals)
                      : '--'}
                  </span>
                )}
              </div>
            ))}
          </div>
          {headerAction}
        </div>
      </div>

      {/* Metadata Bar: Timestamp + Green Reference Guideline Legend */}
      {(activePoint || referenceSummary) && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pb-3 mb-2 border-b border-slate-100 dark:border-slate-800">
          {activePoint ? (
            <span>
              {hoveredIndex !== null ? '檢視時間：' : '最新紀錄：'}
              <span className="font-mono-tabular text-slate-700 dark:text-slate-200 font-medium">
                {activePoint.fullDateLabel}
              </span>
            </span>
          ) : (
            <span />
          )}

          {(referenceSummary || referenceBand) && (
            <span className="inline-flex items-center gap-1.5 text-green-700 dark:text-emerald-400 font-medium">
              <span
                className="inline-block w-3.5 border-t-2 border-dashed border-green-600 dark:border-emerald-400"
                aria-hidden="true"
              />
              <span>{referenceSummary ?? referenceBand?.label}</span>
            </span>
          )}
        </div>
      )}

      {points.length === 0 || !hasPlottableValues ? (
        <div className="h-[200px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/60 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
          {emptyMessage}
        </div>
      ) : (
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto overflow-visible select-none"
            role="img"
            aria-label={`${title}趨勢折線圖，共 ${points.length} 筆數據點`}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {/* Reference Normal Bands */}
            {bands.map((b) => (
              <rect
                key={b.label}
                x={padLeft}
                y={Math.max(padTop, getY(b.max))}
                width={plotW}
                height={Math.max(
                  0,
                  Math.min(padTop + plotH, getY(b.min)) - Math.max(padTop, getY(b.max))
                )}
                fill={b.fill}
              />
            ))}

            {/* Horizontal Gridlines & Y-Axis Ticks */}
            {yTicks.map((tick) => {
              const y = getY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={padLeft + plotW}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-slate-700"
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono-tabular"
                  >
                    {tick.toFixed(decimals)}
                  </text>
                </g>
              );
            })}

            {/* X-Axis Labels */}
            {xLabelIndices.map((idx) => {
              const x = getX(idx);
              return (
                <text
                  key={`x-${idx}`}
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono-tabular"
                >
                  {points[idx].label}
                </text>
              );
            })}

            {/* Active Crosshair Line */}
            {activeIdx !== null && (
              <line
                x1={getX(activeIdx)}
                y1={padTop}
                x2={getX(activeIdx)}
                y2={padTop + plotH}
                className="stroke-slate-400 dark:stroke-slate-500"
                strokeWidth={1}
                strokeDasharray="2 2"
              />
            )}

            {/* Horizontal Green Reference Guidelines */}
            {referenceLines?.map((line) => {
              const y = getY(line.value);
              const isLeft = line.align === 'left';
              const isBelow = line.labelPosition === 'below';
              return (
                <g key={line.label} aria-hidden="true">
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={padLeft + plotW}
                    y2={y}
                    stroke={line.color}
                    strokeOpacity={0.75}
                    strokeWidth={1.4}
                    strokeDasharray="5 4"
                  />
                  <text
                    x={isLeft ? padLeft + 6 : padLeft + plotW - 6}
                    y={isBelow ? y + 13 : y - 5}
                    textAnchor={isLeft ? 'start' : 'end'}
                    fill={line.color}
                    strokeWidth={3}
                    paintOrder="stroke"
                    className="stroke-white dark:stroke-slate-900 text-[11px] font-semibold font-mono-tabular"
                  >
                    {line.label}
                  </text>
                </g>
              );
            })}

            {/* Series Curves & Data Points */}
            {series.map((s) => {
              const validEntries = points
                .map((p, i) => ({ p, i, val: p[s.key] }))
                .filter(
                  (entry): entry is { p: ChartPoint; i: number; val: number } =>
                    typeof entry.val === 'number'
                );
              const coords = validEntries.map((entry) => ({
                x: getX(entry.i),
                y: getY(entry.val),
              }));
              const curvePath = buildSmoothCurvePath(coords);
              return (
                <g key={s.key}>
                  {coords.length > 1 && (
                    <path
                      fill="none"
                      stroke={s.color}
                      strokeWidth={2.5}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      d={curvePath}
                    />
                  )}
                  {validEntries.map(({ p, i, val }) => {
                    const cx = getX(i);
                    const cy = getY(val);
                    const isFocused = activeIdx === i;
                    return (
                      <circle
                        key={`${s.key}-${p.id}`}
                        cx={cx}
                        cy={cy}
                        r={isFocused ? 5 : points.length > 24 ? 2.5 : 3.75}
                        fill={isFocused ? undefined : s.color}
                        className={isFocused ? 'fill-white dark:fill-slate-900' : undefined}
                        stroke={s.color}
                        strokeWidth={isFocused ? 2.5 : 1.5}
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* Invisible wide hit areas for hover/tap precision */}
            {points.map((p, i) => {
              const cx = getX(i);
              const sliceW = points.length <= 1 ? plotW : plotW / (points.length - 1);
              const rectX = Math.max(padLeft, cx - sliceW / 2);
              const rectW = Math.min(padLeft + plotW - rectX, sliceW);
              return (
                <rect
                  key={`hit-${p.id}`}
                  x={rectX}
                  y={padTop}
                  width={Math.max(12, rectW)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredIndex(i)}
                  onClick={() => setHoveredIndex(i)}
                />
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}
