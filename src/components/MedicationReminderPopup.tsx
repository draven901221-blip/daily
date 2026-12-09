import { useEffect, useRef } from 'react';
import { Check, Pill, X } from 'lucide-react';
import { MedicationReminder } from '../utils/healthMetrics';

export interface ActiveMedicationAlert {
  medications: MedicationReminder[];
  triggerTime: string;
}

interface MedicationReminderPopupProps {
  alert: ActiveMedicationAlert | null;
  todayTakenByMed: Record<string, string[]>;
  onToggleDose: (medicationId: string, doseTime: string) => void;
  onClose: () => void;
}

export function MedicationReminderPopup({
  alert,
  todayTakenByMed,
  onToggleDose,
  onClose,
}: MedicationReminderPopupProps) {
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
      aria-label="吃藥提醒視窗"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-0 shadow-2xl backdrop:bg-slate-900/50 dark:backdrop:bg-black/65 backdrop:backdrop-blur-xs"
    >
      {alert && (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {alert.medications.map((med, medIdx) => {
            const takenTimes = todayTakenByMed[med.id] ?? [];
            const takenCount = med.times.filter((t) => takenTimes.includes(t)).length;

            return (
              <section key={med.id} className="p-5 sm:p-6 space-y-5">
                {/* Top-left: Medication Name + Dose summary; Top-right: Close button */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Pill className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                        {med.name}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      每次 <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">{med.pillsPerDose}</span> 顆 · 一天{' '}
                      <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">{med.times.length}</span> 次（提醒時間{' '}
                      <span className="font-mono-tabular font-semibold text-teal-700 dark:text-teal-400">{alert.triggerTime}</span>）
                    </p>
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

                {/* Circular Dose Nodes: 1 circle per daily frequency */}
                <div
                  role="group"
                  aria-label={`${med.name} 今日服藥次數`}
                  className="flex flex-wrap items-center justify-center gap-4 py-2"
                >
                  {med.times.map((doseTime, idx) => {
                    const isTaken = takenTimes.includes(doseTime);
                    const isDue = doseTime === alert.triggerTime && !isTaken;

                    return (
                      <div key={doseTime} className="flex flex-col items-center gap-1.5">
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

                {/* Footer Status & Confirm */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    今日進度 <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">{takenCount} / {med.times.length}</span> 次（點擊圓圈標記已服藥）
                  </span>
                  {medIdx === alert.medications.length - 1 && (
                    <button
                      type="button"
                      onClick={onClose}
                      className="h-9 px-4 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors shrink-0"
                    >
                      完成
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </dialog>
  );
}
