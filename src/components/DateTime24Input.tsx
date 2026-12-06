import React, { useEffect, useRef, useState } from 'react';
import { Clock, Minus, Plus, X } from 'lucide-react';
import { toLocalDateTimeInputValue } from '../utils/healthMetrics';

interface DateTime24InputProps {
  id: string;
  value: string; // YYYY-MM-DDTHH:mm
  onChange: (nextValue: string) => void;
  hasError?: boolean;
  size?: 'md' | 'sm';
}

const OUTER_HOURS = Array.from({ length: 12 }, (_, i) => i); // 0..11
const INNER_HOURS = Array.from({ length: 12 }, (_, i) => i + 12); // 12..23
const MINUTE_STEPS = Array.from({ length: 12 }, (_, i) => i * 5); // 0,5..55

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function DateTime24Input({
  id,
  value,
  onChange,
  hasError = false,
  size = 'md',
}: DateTime24InputProps) {
  const fallback = toLocalDateTimeInputValue(new Date());
  const datePart = /^\d{4}-\d{2}-\d{2}/.test(value)
    ? value.slice(0, 10)
    : value === ''
      ? ''
      : fallback.slice(0, 10);

  const parsedHour = Number(value.length >= 13 ? value.slice(11, 13) : fallback.slice(11, 13));
  const parsedMinute = Number(value.length >= 16 ? value.slice(14, 16) : fallback.slice(14, 16));
  const hourNum = Number.isInteger(parsedHour) && parsedHour >= 0 && parsedHour <= 23 ? parsedHour : 0;
  const minuteNum =
    Number.isInteger(parsedMinute) && parsedMinute >= 0 && parsedMinute <= 59 ? parsedMinute : 0;

  const [clockOpen, setClockOpen] = useState(false);
  const [mode, setMode] = useState<'hour' | 'minute'>('hour');
  const dialRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (!clockOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setClockOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [clockOpen]);

  const commitTime = (nextHour: number, nextMinute: number) => {
    const safeDate = datePart || fallback.slice(0, 10);
    onChange(`${safeDate}T${pad2(nextHour)}:${pad2(nextMinute)}`);
  };

  const handleDateChange = (nextDate: string) => {
    if (!nextDate) {
      onChange('');
      return;
    }
    onChange(`${nextDate}T${pad2(hourNum)}:${pad2(minuteNum)}`);
  };

  const openClock = () => {
    setMode('hour');
    setClockOpen(true);
  };

  const selectFromPointer = (clientX: number, clientY: number, isFinal: boolean) => {
    const dial = dialRef.current;
    if (!dial) return;
    const rect = dial.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    // Angle in degrees where 0 is 12 o'clock, increasing clockwise
    let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (angleDeg < 0) angleDeg += 360;

    if (mode === 'hour') {
      const step = Math.round(angleDeg / 30) % 12;
      const isInnerRing = dist < rect.width * 0.31;
      const nextHour = isInnerRing ? step + 12 : step;
      commitTime(nextHour, minuteNum);
      if (isFinal) {
        setMode('minute');
      }
    } else {
      const nextMinute = Math.round(angleDeg / 6) % 60;
      commitTime(hourNum, nextMinute);
    }
  };

  const handleDialPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow direct click on hour/minute buttons or drag anywhere on dial
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    selectFromPointer(e.clientX, e.clientY, false);
  };

  const handleDialPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    selectFromPointer(e.clientX, e.clientY, false);
  };

  const handleDialPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    selectFromPointer(e.clientX, e.clientY, true);
  };

  const adjustActiveUnit = (delta: number) => {
    if (mode === 'hour') {
      const nextHour = (hourNum + delta + 24) % 24;
      commitTime(nextHour, minuteNum);
    } else {
      const nextMinute = (minuteNum + delta + 60) % 60;
      commitTime(hourNum, nextMinute);
    }
  };

  // SVG Hand Geometry (240x240 viewBox, center = 120,120)
  const DIAL_SIZE = 240;
  const CENTER = DIAL_SIZE / 2;
  const OUTER_R = 94;
  const INNER_R = 60;

  const activeAngleDeg =
    mode === 'hour' ? (hourNum % 12) * 30 : minuteNum * 6;
  const activeAngleRad = ((activeAngleDeg - 90) * Math.PI) / 180;
  const activeRadius =
    mode === 'hour' ? (hourNum >= 12 ? INNER_R : OUTER_R) : OUTER_R;
  const handX = CENTER + activeRadius * Math.cos(activeAngleRad);
  const handY = CENTER + activeRadius * Math.sin(activeAngleRad);

  const isSmall = size === 'sm';

  return (
    <>
      <div
        className={`flex items-center bg-white border transition-colors focus-within:ring-2 focus-within:ring-teal-600/20 focus-within:border-teal-600 ${
          isSmall ? 'h-9 px-2 rounded-md text-xs' : 'h-11 px-3 rounded-lg text-sm'
        } ${hasError ? 'border-rose-500' : 'border-slate-300'}`}
      >
        <input
          id={id}
          type="date"
          value={datePart}
          onChange={(e) => handleDateChange(e.target.value)}
          aria-invalid={hasError}
          className={`flex-1 min-w-0 bg-transparent text-slate-900 font-mono-tabular focus:outline-none ${
            isSmall ? 'text-xs' : 'text-sm'
          }`}
        />
        <span aria-hidden="true" className="h-5 w-px bg-slate-200 mx-2 shrink-0" />
        <button
          type="button"
          onClick={openClock}
          aria-label={`調整時間（目前 ${pad2(hourNum)}:${pad2(minuteNum)}，24小時制時鐘）`}
          aria-expanded={clockOpen}
          className={`inline-flex items-center gap-1.5 shrink-0 font-mono-tabular font-medium text-slate-900 hover:text-teal-700 rounded px-1.5 py-1 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
            isSmall ? 'text-xs' : 'text-sm'
          }`}
        >
          <Clock className="w-3.5 h-3.5 text-teal-700 shrink-0" aria-hidden="true" />
          <span>
            {pad2(hourNum)}:{pad2(minuteNum)}
          </span>
        </button>
      </div>

      {clockOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            aria-hidden="true"
            onClick={() => setClockOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="24小時制時鐘選擇器"
            className="relative z-10 w-full max-w-[312px] bg-white border border-slate-200 rounded-2xl shadow-xl p-4 space-y-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">調整時間（24小時制）</span>
              <button
                type="button"
                onClick={() => setClockOpen(false)}
                aria-label="關閉時鐘"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Interactive Digital Readout Mode Switcher */}
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setMode('hour')}
                aria-pressed={mode === 'hour'}
                className={`h-12 w-16 rounded-xl font-mono-tabular text-2xl font-semibold border transition-colors ${
                  mode === 'hour'
                    ? 'bg-teal-50 border-teal-300 text-teal-800'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {pad2(hourNum)}
              </button>
              <span aria-hidden="true" className="text-2xl font-bold text-slate-400">
                :
              </span>
              <button
                type="button"
                onClick={() => setMode('minute')}
                aria-pressed={mode === 'minute'}
                className={`h-12 w-16 rounded-xl font-mono-tabular text-2xl font-semibold border transition-colors ${
                  mode === 'minute'
                    ? 'bg-teal-50 border-teal-300 text-teal-800'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {pad2(minuteNum)}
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
                className="relative rounded-full bg-slate-50 border border-slate-200 select-none touch-none cursor-pointer"
              >
                <svg
                  viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  {/* Minute tick ring in minute mode */}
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
                          stroke={isMajor ? '#cbd5e1' : '#e2e8f0'}
                          strokeWidth={isMajor ? 1.5 : 1}
                        />
                      );
                    })}

                  {/* Clock hand */}
                  <line
                    x1={CENTER}
                    y1={CENTER}
                    x2={handX}
                    y2={handY}
                    stroke="#0f766e"
                    strokeWidth="2"
                  />
                  {/* Active selection circle */}
                  <circle cx={handX} cy={handY} r="16" fill="#0f766e" />
                  {/* Small center dot if minute is non-5-step */}
                  {mode === 'minute' && minuteNum % 5 !== 0 && (
                    <circle cx={handX} cy={handY} r="3" fill="#ffffff" />
                  )}
                  {/* Center pivot */}
                  <circle cx={CENTER} cy={CENTER} r="4" fill="#0f766e" />
                </svg>

                {mode === 'hour' ? (
                  <>
                    {OUTER_HOURS.map((h) => {
                      const rad = ((h * 30 - 90) * Math.PI) / 180;
                      const x = CENTER + OUTER_R * Math.cos(rad);
                      const y = CENTER + OUTER_R * Math.sin(rad);
                      const isSelected = hourNum === h;
                      return (
                        <span
                          key={h}
                          style={{ left: x, top: y }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center font-mono-tabular text-xs font-medium pointer-events-none ${
                            isSelected ? 'text-white font-semibold' : 'text-slate-700'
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
                      const isSelected = hourNum === h;
                      return (
                        <span
                          key={h}
                          style={{ left: x, top: y }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center font-mono-tabular text-[11px] font-medium pointer-events-none ${
                            isSelected ? 'text-white font-semibold' : 'text-slate-500'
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
                    const isSelected = minuteNum === m;
                    return (
                      <span
                        key={m}
                        style={{ left: x, top: y }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center font-mono-tabular text-xs font-medium pointer-events-none ${
                          isSelected ? 'text-white font-semibold' : 'text-slate-700'
                        }`}
                      >
                        {pad2(m)}
                      </span>
                    );
                  })
                )}
              </div>
            </div>

            {/* Fine Stepper + Confirm */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustActiveUnit(-1)}
                  aria-label={mode === 'hour' ? '減少1小時' : '減少1分鐘'}
                  className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustActiveUnit(1)}
                  aria-label={mode === 'hour' ? '增加1小時' : '增加1分鐘'}
                  className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setClockOpen(false)}
                className="h-9 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors"
              >
                確定
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
