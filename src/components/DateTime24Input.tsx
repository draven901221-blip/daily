import { useEffect, useState } from 'react';
import { Clock, X } from 'lucide-react';
import { toLocalDateTimeInputValue } from '../utils/healthMetrics';
import { Clock24Panel } from './Clock24Panel';

interface DateTime24InputProps {
  id: string;
  value: string; // YYYY-MM-DDTHH:mm
  onChange: (nextValue: string) => void;
  hasError?: boolean;
  size?: 'md' | 'sm';
}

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

  const isSmall = size === 'sm';

  return (
    <>
      <div
        className={`flex items-center bg-white dark:bg-slate-800 border transition-colors focus-within:ring-2 focus-within:ring-teal-600/20 focus-within:border-teal-600 ${
          isSmall ? 'h-9 px-2 rounded-md text-xs' : 'h-11 px-3 rounded-lg text-sm'
        } ${hasError ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'}`}
      >
        <input
          id={id}
          type="date"
          value={datePart}
          onChange={(e) => handleDateChange(e.target.value)}
          aria-invalid={hasError}
          className={`flex-1 min-w-0 bg-transparent text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none ${
            isSmall ? 'text-xs' : 'text-sm'
          }`}
        />
        <span aria-hidden="true" className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-2 shrink-0" />
        <button
          type="button"
          onClick={() => setClockOpen(true)}
          aria-label={`調整時間（目前 ${pad2(hourNum)}:${pad2(minuteNum)}，24小時制時鐘）`}
          aria-expanded={clockOpen}
          className={`inline-flex items-center gap-1.5 shrink-0 font-mono-tabular font-medium text-slate-900 dark:text-slate-100 hover:text-teal-700 dark:hover:text-teal-400 rounded px-1.5 py-1 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
            isSmall ? 'text-xs' : 'text-sm'
          }`}
        >
          <Clock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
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
            className="fixed inset-0 bg-slate-900/40 dark:bg-black/65 backdrop-blur-[1px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="24小時制時鐘選擇器"
            className="relative z-10 w-full max-w-[312px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-4 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">調整時間（24小時制）</span>
              <button
                type="button"
                onClick={() => setClockOpen(false)}
                aria-label="關閉時鐘"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <Clock24Panel
              hour={hourNum}
              minute={minuteNum}
              onChange={commitTime}
              onConfirm={() => setClockOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}
