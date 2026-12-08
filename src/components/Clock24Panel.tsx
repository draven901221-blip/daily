import React, { useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface Clock24PanelProps {
  hour: number;
  minute: number;
  onChange: (nextHour: number, nextMinute: number) => void;
  disabled?: boolean;
  onConfirm?: () => void;
  confirmLabel?: string;
}

const OUTER_HOURS = Array.from({ length: 12 }, (_, i) => i); // 0..11
const INNER_HOURS = Array.from({ length: 12 }, (_, i) => i + 12); // 12..23
const MINUTE_STEPS = Array.from({ length: 12 }, (_, i) => i * 5); // 0,5..55

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function Clock24Panel({
  hour,
  minute,
  onChange,
  disabled = false,
  onConfirm,
  confirmLabel = '確定',
}: Clock24PanelProps) {
  const [mode, setMode] = useState<'hour' | 'minute'>('hour');
  const dialRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  const selectFromPointer = (clientX: number, clientY: number, isFinal: boolean) => {
    if (disabled) return;
    const dial = dialRef.current;
    if (!dial) return;
    const rect = dial.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (angleDeg < 0) angleDeg += 360;

    if (mode === 'hour') {
      const step = Math.round(angleDeg / 30) % 12;
      const isInnerRing = dist < rect.width * 0.31;
      const nextHour = isInnerRing ? step + 12 : step;
      onChange(nextHour, minute);
      if (isFinal) {
        setMode('minute');
      }
    } else {
      const nextMinute = Math.round(angleDeg / 6) % 60;
      onChange(hour, nextMinute);
    }
  };

  const handleDialPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    selectFromPointer(e.clientX, e.clientY, false);
  };

  const handleDialPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || !isDraggingRef.current) return;
    selectFromPointer(e.clientX, e.clientY, false);
  };

  const handleDialPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || !isDraggingRef.current) return;
    isDraggingRef.current = false;
    selectFromPointer(e.clientX, e.clientY, true);
  };

  const adjustActiveUnit = (delta: number) => {
    if (disabled) return;
    if (mode === 'hour') {
      const nextHour = (hour + delta + 24) % 24;
      onChange(nextHour, minute);
    } else {
      const nextMinute = (minute + delta + 60) % 60;
      onChange(hour, nextMinute);
    }
  };

  const DIAL_SIZE = 240;
  const CENTER = DIAL_SIZE / 2;
  const OUTER_R = 94;
  const INNER_R = 60;

  const activeAngleDeg = mode === 'hour' ? (hour % 12) * 30 : minute * 6;
  const activeAngleRad = ((activeAngleDeg - 90) * Math.PI) / 180;
  const activeRadius = mode === 'hour' ? (hour >= 12 ? INNER_R : OUTER_R) : OUTER_R;
  const handX = CENTER + activeRadius * Math.cos(activeAngleRad);
  const handY = CENTER + activeRadius * Math.sin(activeAngleRad);

  return (
    <div className={`space-y-4 ${disabled ? 'opacity-45 pointer-events-none select-none' : ''}`}>
      {/* Interactive Digital Readout Mode Switcher */}
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setMode('hour')}
          aria-pressed={mode === 'hour'}
          aria-label="切換為調整小時"
          disabled={disabled}
          className={`h-12 w-16 rounded-xl font-mono-tabular text-2xl font-semibold border transition-colors ${
            mode === 'hour'
              ? 'bg-teal-50 dark:bg-teal-950/70 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300'
              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          {pad2(hour)}
        </button>
        <span aria-hidden="true" className="text-2xl font-bold text-slate-400 dark:text-slate-500">
          :
        </span>
        <button
          type="button"
          onClick={() => setMode('minute')}
          aria-pressed={mode === 'minute'}
          aria-label="切換為調整分鐘"
          disabled={disabled}
          className={`h-12 w-16 rounded-xl font-mono-tabular text-2xl font-semibold border transition-colors ${
            mode === 'minute'
              ? 'bg-teal-50 dark:bg-teal-950/70 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300'
              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          {pad2(minute)}
        </button>
      </div>

      {/* Interactive Analog 24-Hour Clock Dial */}
      <div className="flex justify-center">
        <div
          ref={dialRef}
          onPointerDown={handleDialPointerDown}
          onPointerMove={handleDialPointerMove}
          onPointerUp={handleDialPointerUp}
          style={{ width: DIAL_SIZE, height: DIAL_SIZE }}
          className="relative rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 select-none touch-none cursor-pointer"
        >
          <svg
            viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {mode === 'minute' &&
              Array.from({ length: 60 }, (_, m) => {
                const rad = ((m * 6 - 90) * Math.PI) / 180;
                const isMajor = m % 5 === 0;
                const r1 = isMajor ? 112 : 114;
                const r2 = 118;
                return (
                  <line
                    key={m}
                    x1={CENTER + r1 * Math.cos(rad)}
                    y1={CENTER + r1 * Math.sin(rad)}
                    x2={CENTER + r2 * Math.cos(rad)}
                    y2={CENTER + r2 * Math.sin(rad)}
                    className={
                      isMajor
                        ? 'stroke-slate-300 dark:stroke-slate-600'
                        : 'stroke-slate-200 dark:stroke-slate-700'
                    }
                    strokeWidth={isMajor ? 1.5 : 1}
                  />
                );
              })}

            <line x1={CENTER} y1={CENTER} x2={handX} y2={handY} stroke="#0f766e" strokeWidth="2" />
            <circle cx={handX} cy={handY} r="16" fill="#0f766e" />
            {mode === 'minute' && minute % 5 !== 0 && (
              <circle cx={handX} cy={handY} r="3" fill="#ffffff" />
            )}
            <circle cx={CENTER} cy={CENTER} r="4" fill="#0f766e" />
          </svg>

          {mode === 'hour' ? (
            <>
              {OUTER_HOURS.map((h) => {
                const rad = ((h * 30 - 90) * Math.PI) / 180;
                const x = CENTER + OUTER_R * Math.cos(rad);
                const y = CENTER + OUTER_R * Math.sin(rad);
                const isSelected = hour === h;
                return (
                  <span
                    key={h}
                    style={{ left: x, top: y }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center font-mono-tabular text-xs font-medium pointer-events-none ${
                      isSelected ? 'text-white font-semibold' : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {pad2(h)}
                  </span>
                );
              })}
              {INNER_HOURS.map((h) => {
                const rad = (((h - 12) * 30 - 90) * Math.PI) / 180;
                const x = CENTER + INNER_R * Math.cos(rad);
                const y = CENTER + INNER_R * Math.sin(rad);
                const isSelected = hour === h;
                return (
                  <span
                    key={h}
                    style={{ left: x, top: y }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center font-mono-tabular text-[11px] font-medium pointer-events-none ${
                      isSelected ? 'text-white font-semibold' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {pad2(h)}
                  </span>
                );
              })}
            </>
          ) : (
            MINUTE_STEPS.map((m) => {
              const rad = ((m * 6 - 90) * Math.PI) / 180;
              const x = CENTER + OUTER_R * Math.cos(rad);
              const y = CENTER + OUTER_R * Math.sin(rad);
              const isSelected = minute === m;
              return (
                <span
                  key={m}
                  style={{ left: x, top: y }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center font-mono-tabular text-xs font-medium pointer-events-none ${
                    isSelected ? 'text-white font-semibold' : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {pad2(m)}
                </span>
              );
            })
          )}
        </div>
      </div>

      {/* Fine Stepper (+ optional Confirm) */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => adjustActiveUnit(-1)}
            disabled={disabled}
            aria-label={mode === 'hour' ? '減少1小時' : '減少1分鐘'}
            className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center justify-center"
          >
            <Minus className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => adjustActiveUnit(1)}
            disabled={disabled}
            aria-label={mode === 'hour' ? '增加1小時' : '增加1分鐘'}
            className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center justify-center"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {onConfirm && (
          <button
            type="button"
            onClick={onConfirm}
            className="h-9 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors"
          >
            {confirmLabel}
          </button>
        )}
      </div>
    </div>
  );
}
