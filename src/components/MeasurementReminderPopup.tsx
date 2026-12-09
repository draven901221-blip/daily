import { useEffect, useRef } from 'react';
import { Bell, Clock, X } from 'lucide-react';

export interface ActiveMeasurementAlert {
  triggerTime: string;
}

interface MeasurementReminderPopupProps {
  alert: ActiveMeasurementAlert | null;
  snoozeMinutes: number;
  showGoToHome: boolean;
  onGoToHome: () => void;
  onSnooze: (alert: ActiveMeasurementAlert) => void;
  onClose: () => void;
}

export function MeasurementReminderPopup({
  alert,
  snoozeMinutes,
  showGoToHome,
  onGoToHome,
  onSnooze,
  onClose,
}: MeasurementReminderPopupProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (alert && !dialog.open) {
      dialog.showModal();
    } else if (!alert && dialog.open) {
      dialog.close();
    }
  }, [alert]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      aria-label="量測提醒視窗"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-0 shadow-2xl backdrop:bg-slate-900/50 dark:backdrop:bg-black/65 backdrop:backdrop-blur-xs"
    >
      {alert && (
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex items-center gap-2">
              <Bell className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">量測提醒</h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="關閉量測提醒視窗"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-900/60 px-4 py-3.5 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 font-mono-tabular text-sm font-semibold text-teal-800 dark:text-teal-300">
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>{alert.triggerTime}</span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-200">
              記得測量並紀錄今天的身體數據
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onSnooze(alert)}
              title={`${snoozeMinutes} 分鐘後再次提醒`}
              className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shrink-0"
            >
              稍後再提醒
            </button>
            {showGoToHome ? (
              <button
                type="button"
                onClick={onGoToHome}
                className="h-9 px-4 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors shrink-0"
              >
                前往量測
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors shrink-0"
              >
                完成
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
