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
  const [editingField, setEditingField] = useState<'hour' | 'minute' | null>(null);
  const [hourDraft, setHourDraft] = useState(() => pad2(hour));
  const [minuteDraft, setMinuteDraft] = useState(() => pad2(minute));

  const dialRef = useRef<HTMLDivElement | null>(null);
  const hourInputRef = useRef<HTMLInputElement | null>(null);
  const minuteInputRef = useRef<HTMLInputElement | null>(null);
  const lastTouchTapRef = useRef<{ field: 'hour' | 'minute'; time: number } | null>(null);
  const isDraggingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const latestRef = useRef({ hour, minute, mode, disabled, onChange });
  latestRef.current = { hour, minute, mode, disabled, onChange };

  const selectFromPointer = (clientX: number, clientY: number, isFinal: boolean) => {
    const {
      hour: curHour,
      minute: curMinute,
      mode: curMode,
      disabled: isDisabled,
      onChange: emitChange,
    } = latestRef.current;
    if (isDisabled) return;
    const dial = dialRef.current;
    if (!dial) return;
    const rect = dial.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (angleDeg < 0) angleDeg += 360;

    if (curMode === 'hour') {
      const step = Math.round(angleDeg / 30) % 12;
      const isInnerRing = dist < rect.width * 0.31;
      const nextHour = isInnerRing ? step + 12 : step;
      emitChange(nextHour, curMinute);
      setHourDraft(pad2(nextHour));
      if (isFinal) {
        setMode('minute');
      }
    } else {
      const nextMinute = Math.round(angleDeg / 6) % 60;
      emitChange(curHour, nextMinute);
      setMinuteDraft(pad2(nextMinute));
    }
  };

  const cleanupWindowListenersRef = useRef<(() => void) | null>(null);

  const stopDragging = (commitCoords?: { x: number; y: number } | null) => {
    if (!isDraggingRef.current) return;
    const pointerId = activePointerIdRef.current;
    isDraggingRef.current = false;
    activePointerIdRef.current = null;

    cleanupWindowListenersRef.current?.();
    cleanupWindowListenersRef.current = null;

    if (pointerId !== null && dialRef.current) {
      try {
        if (dialRef.current.hasPointerCapture(pointerId)) {
          dialRef.current.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore if pointer capture is already released or unsupported
      }
    }

    if (commitCoords) {
      selectFromPointer(commitCoords.x, commitCoords.y, true);
    }
  };

  React.useEffect(() => {
    if (disabled) {
      stopDragging(null);
    }
    return () => {
      cleanupWindowListenersRef.current?.();
      cleanupWindowListenersRef.current = null;
      isDraggingRef.current = false;
      activePointerIdRef.current = null;
    };
  }, [disabled]);

  const handleDialPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.preventDefault();
    hourInputRef.current?.blur();
    minuteInputRef.current?.blur();
    setEditingField(null);

    stopDragging(null);

    isDraggingRef.current = true;
    activePointerIdRef.current = e.pointerId;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Fallback gracefully to window-level pointer listeners
    }

    const onWindowPointerMove = (ev: PointerEvent) => {
      if (!isDraggingRef.current || ev.pointerId !== activePointerIdRef.current) return;
      if (ev.pointerType === 'mouse' && (ev.buttons & 1) === 0) {
        stopDragging({ x: ev.clientX, y: ev.clientY });
        return;
      }
      selectFromPointer(ev.clientX, ev.clientY, false);
    };

    const onWindowPointerUp = (ev: PointerEvent) => {
      if (!isDraggingRef.current || ev.pointerId !== activePointerIdRef.current) return;
      stopDragging({ x: ev.clientX, y: ev.clientY });
    };

    const onWindowPointerCancel = (ev: PointerEvent) => {
      if (!isDraggingRef.current || ev.pointerId !== activePointerIdRef.current) return;
      stopDragging(null);
    };

    const onWindowBlur = () => {
      stopDragging(null);
    };

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);
    window.addEventListener('blur', onWindowBlur);

    cleanupWindowListenersRef.current = () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);
      window.removeEventListener('blur', onWindowBlur);
    };

    selectFromPointer(e.clientX, e.clientY, false);
  };

  const handleDialPointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId === activePointerIdRef.current) {
      stopDragging(null);
    }
  };

  const adjustActiveUnit = (delta: number) => {
    if (disabled) return;
    if (mode === 'hour') {
      const nextHour = (hour + delta + 24) % 24;
      onChange(nextHour, minute);
      setHourDraft(pad2(nextHour));
    } else {
      const nextMinute = (minute + delta + 60) % 60;
      onChange(hour, nextMinute);
      setMinuteDraft(pad2(nextMinute));
    }
  };

  const enterEditMode = (field: 'hour' | 'minute') => {
    if (disabled) return;
    setMode(field);
    if (field === 'hour') {
      setHourDraft(pad2(hour));
      setEditingField('hour');
      requestAnimationFrame(() => {
        hourInputRef.current?.focus();
        hourInputRef.current?.select();
      });
    } else {
      setMinuteDraft(pad2(minute));
      setEditingField('minute');
      requestAnimationFrame(() => {
        minuteInputRef.current?.focus();
        minuteInputRef.current?.select();
      });
    }
  };

  const handleTouchTapCheck = (field: 'hour' | 'minute', e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.pointerType === 'mouse') return;
    const nowMs = Date.now();
    const prev = lastTouchTapRef.current;
    if (prev && prev.field === field && nowMs - prev.time < 350) {
      lastTouchTapRef.current = null;
      enterEditMode(field);
    } else {
      lastTouchTapRef.current = { field, time: nowMs };
    }
  };

  const handleHourChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    if (digits === '') {
      setHourDraft('');
      return;
    }
    if (digits.length === 1) {
      const d = Number(digits);
      if (d >= 3) {
        setHourDraft(pad2(d));
        onChange(d, minute);
        enterEditMode('minute');
      } else {
        setHourDraft(digits);
        onChange(d, minute);
      }
      return;
    }
    const clamped = Math.min(23, Number(digits));
    setHourDraft(pad2(clamped));
    onChange(clamped, minute);
    enterEditMode('minute');
  };

  const handleMinuteChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    if (digits === '') {
      setMinuteDraft('');
      return;
    }
    if (digits.length === 1) {
      const d = Number(digits);
      if (d >= 6) {
        setMinuteDraft(pad2(d));
        onChange(hour, d);
      } else {
        setMinuteDraft(digits);
        onChange(hour, d);
      }
      return;
    }
    const clamped = Math.min(59, Number(digits));
    setMinuteDraft(pad2(clamped));
    onChange(hour, clamped);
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
      {/* Interactive Digital Readout: Single-click switches dial mode; Double-click switches to keyboard input */}
      <div className="flex items-center justify-center gap-2">
        {editingField === 'hour' ? (
          <input
            ref={hourInputRef}
            type="text"
            inputMode="numeric"
            maxLength={2}
            disabled={disabled}
            value={hourDraft}
            aria-label="輸入小時（00 至 23）"
            onBlur={() => {
              setEditingField((prev) => (prev === 'hour' ? null : prev));
              setHourDraft(pad2(hour));
            }}
            onChange={(e) => handleHourChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                const next = (hour + 1) % 24;
                onChange(next, minute);
                setHourDraft(pad2(next));
                requestAnimationFrame(() => hourInputRef.current?.select());
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                const next = (hour + 23) % 24;
                onChange(next, minute);
                setHourDraft(pad2(next));
                requestAnimationFrame(() => hourInputRef.current?.select());
              } else if (e.key === 'Enter' || e.key === 'ArrowRight') {
                e.preventDefault();
                e.stopPropagation();
                enterEditMode('minute');
              } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                setEditingField(null);
              }
            }}
            className="h-12 w-16 rounded-xl font-mono-tabular text-2xl font-semibold text-center border bg-teal-50 dark:bg-teal-950/70 border-teal-400 dark:border-teal-600 text-teal-800 dark:text-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
          />
        ) : (
          <button
            type="button"
            onClick={() => setMode('hour')}
            onDoubleClick={() => enterEditMode('hour')}
            onPointerUp={(e) => handleTouchTapCheck('hour', e)}
            aria-pressed={mode === 'hour'}
            aria-label={`小時 ${pad2(hour)}（點一下切換圓盤，連點兩下鍵盤輸入）`}
            title="點一下切換圓盤，連點兩下鍵盤輸入"
            disabled={disabled}
            className={`h-12 w-16 rounded-xl font-mono-tabular text-2xl font-semibold border transition-colors touch-manipulation ${
              mode === 'hour'
                ? 'bg-teal-50 dark:bg-teal-950/70 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {pad2(hour)}
          </button>
        )}

        <span aria-hidden="true" className="text-2xl font-bold text-slate-400 dark:text-slate-500">
          :
        </span>

        {editingField === 'minute' ? (
          <input
            ref={minuteInputRef}
            type="text"
            inputMode="numeric"
            maxLength={2}
            disabled={disabled}
            value={minuteDraft}
            aria-label="輸入分鐘（00 至 59）"
            onBlur={() => {
              setEditingField((prev) => (prev === 'minute' ? null : prev));
              setMinuteDraft(pad2(minute));
            }}
            onChange={(e) => handleMinuteChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                const next = (minute + 1) % 60;
                onChange(hour, next);
                setMinuteDraft(pad2(next));
                requestAnimationFrame(() => minuteInputRef.current?.select());
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                const next = (minute + 59) % 60;
                onChange(hour, next);
                setMinuteDraft(pad2(next));
                requestAnimationFrame(() => minuteInputRef.current?.select());
              } else if (e.key === 'ArrowLeft' || (e.key === 'Backspace' && minuteDraft === '')) {
                e.preventDefault();
                enterEditMode('hour');
              } else if (e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                setEditingField(null);
                onConfirm?.();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                setEditingField(null);
              }
            }}
            className="h-12 w-16 rounded-xl font-mono-tabular text-2xl font-semibold text-center border bg-teal-50 dark:bg-teal-950/70 border-teal-400 dark:border-teal-600 text-teal-800 dark:text-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
          />
        ) : (
          <button
            type="button"
            onClick={() => setMode('minute')}
            onDoubleClick={() => enterEditMode('minute')}
            onPointerUp={(e) => handleTouchTapCheck('minute', e)}
            aria-pressed={mode === 'minute'}
            aria-label={`分鐘 ${pad2(minute)}（點一下切換圓盤，連點兩下鍵盤輸入）`}
            title="點一下切換圓盤，連點兩下鍵盤輸入"
            disabled={disabled}
            className={`h-12 w-16 rounded-xl font-mono-tabular text-2xl font-semibold border transition-colors touch-manipulation ${
              mode === 'minute'
                ? 'bg-teal-50 dark:bg-teal-950/70 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {pad2(minute)}
          </button>
        )}
      </div>

      {/* Interactive Analog 24-Hour Clock Dial */}
      <div className="flex justify-center">
        <div
          ref={dialRef}
          onPointerDown={handleDialPointerDown}
          onPointerCancel={handleDialPointerCancel}
          onDragStart={(e) => e.preventDefault()}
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
