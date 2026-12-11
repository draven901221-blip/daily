import { useEffect, useRef } from 'react';
import { Check, Pill, X } from 'lucide-react';
import { MedicationReminder } from '../utils/healthMetrics';

export interface ActiveMedicationAlert {
  medications: MedicationReminder[];
  triggerTime: string;
  isPreview?: boolean;
}

interface MedicationReminderPopupProps {
  alert: ActiveMedicationAlert | null;
  todayTakenByMed: Record<string, string[]>;
  snoozeMinutes: number;
  onToggleDose: (medicationId: string, doseTime: string) => void;
  onSnooze: (alert: ActiveMedicationAlert) => void;
  onClose: () => void;
}

export function MedicationReminderPopup({
  alert,
  todayTakenByMed,
  snoozeMinutes,
  onToggleDose,
  onSnooze,
  onClose,
}: MedicationReminderPopupProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const isPreview = Boolean(alert?.isPreview);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (alert && !dialog.open) {
      dialog.showModal();
    } else if (!alert && dialog.open) {
      dialog.close();
    }
  }, [alert]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      const dialog = dialogRef.current;
      if (
        document.visibilityState === 'visible' &&
        alert &&
        dialog &&
        !dialog.open
      ) {
        dialog.showModal();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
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
      aria-label="吃藥提醒視窗"
      className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-0 shadow-2xl backdrop:bg-slate-900/50 dark:backdrop:bg-black/65 backdrop:backdrop-blur-xs"
    >
      {alert && (
        <div className="p-5 sm:p-6 space-y-5">
          {/* Top-right Close Button */}
          <div className="space-y-5">
            {alert.medications.map((med, medIdx) => {
              const takenTimes = todayTakenByMed[med.id] ?? [];
              const firstUntakenIndex = med.times.findIndex((t) => !takenTimes.includes(t));

              return (
                <section
                  key={med.id}
                  className={
                    medIdx > 0
                      ? 'pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3'
                      : 'space-y-3'
                  }
                >
                  {/* Top-left: Medication Name (+ Top-right Close button on first row) */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex items-center gap-2">
                      <Pill className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                        {med.name}
                      </h2>
                    </div>

                    {medIdx === 0 && (
                      <button
                        type="button"
                        onClick={onClose}
                        aria-label="關閉吃藥提醒視窗"
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Dose Circles Row for this medication */}
                  <div
                    role="group"
                    aria-label={`${med.name} 今日服藥次數`}
                    className="flex flex-wrap items-center justify-center gap-4 py-1"
                  >
                    {med.times.map((doseTime, idx) => {
                      const isTaken = takenTimes.includes(doseTime);
                      const isDue = idx === firstUntakenIndex;

                      return (
                        <div key={`${med.id}-${doseTime}`} className="flex flex-col items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleDose(med.id, doseTime)}
                            aria-pressed={isTaken}
                            aria-label={`${med.name} ${doseTime} 第 ${idx + 1} 次服藥（${med.pillsPerDose} 顆）${isTaken ? '，已服用' : '，未服用'}`}
                            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 flex flex-col items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                              isTaken
                                ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                                : isDue
                                ? 'bg-teal-50 dark:bg-teal-950/70 border-teal-600 dark:border-teal-400 text-teal-800 dark:text-teal-200 ring-4 ring-teal-500/20'
                                : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-teal-500 dark:hover:border-teal-500'
                            }`}
                          >
                            {isTaken ? (
                              <Check className="w-6 h-6" aria-hidden="true" />
                            ) : (
                              <>
                                <span className="text-[11px] font-medium leading-none opacity-80">第{idx + 1}次</span>
                                <span className="font-mono-tabular text-xs font-bold mt-1 leading-none">
                                  {med.pillsPerDose}顆
                                </span>
                              </>
                            )}
                          </button>
                          <span
                            className={`font-mono-tabular text-xs ${
                              isTaken
                                ? 'text-teal-700 dark:text-teal-400 font-semibold'
                                : isDue
                                ? 'text-teal-800 dark:text-teal-300 font-semibold'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {doseTime}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Footer Actions: Snooze + Done */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={isPreview}
              onClick={() => {
                if (!isPreview) onSnooze(alert);
              }}
              title={isPreview ? '預覽模式僅供檢視' : `${snoozeMinutes} 分鐘後再次提醒`}
              className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-slate-800 transition-colors shrink-0"
            >
              稍後再提醒
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors shrink-0"
            >
              完成
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
