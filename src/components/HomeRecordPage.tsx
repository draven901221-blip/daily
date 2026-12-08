import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  EnabledMetrics,
  HealthRecord,
  MeasurementArm,
  computeEffectiveAge,
} from '../utils/healthMetrics';
import { ReminderSettings } from '../utils/storage';
import { Clock24Panel } from './Clock24Panel';
import { EntryForm } from './EntryForm';

interface HomeRecordPageProps {
  defaultArm: MeasurementArm;
  defaultHeightCm: number;
  ageBase: number | null;
  ageBaseYear: number | null;
  enabledMetrics: EnabledMetrics;
  reminder: ReminderSettings;
  onUpdateBasicData: (next: {
    ageBase: number | null;
    ageBaseYear: number | null;
    defaultHeightCm: number;
  }) => void;
  onUpdateReminder: (next: ReminderSettings) => void;
  onSaveRecord: (data: Omit<HealthRecord, 'id'>, existingId?: string) => void;
}

function sanitizeIntegerInput(raw: string): string {
  return raw.replace(/\D/g, '');
}

function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^\d.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  if (dotIdx === -1) return cleaned;
  return cleaned.slice(0, dotIdx + 1) + cleaned.slice(dotIdx + 1).replace(/\./g, '');
}

export function HomeRecordPage({
  defaultArm,
  defaultHeightCm,
  ageBase,
  ageBaseYear,
  enabledMetrics,
  reminder,
  onUpdateBasicData,
  onUpdateReminder,
  onSaveRecord,
}: HomeRecordPageProps) {
  const modalId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const reminderDialogRef = useRef<HTMLDialogElement | null>(null);
  const heightInputRef = useRef<HTMLInputElement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [ageInput, setAgeInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [errors, setErrors] = useState<{ age?: string; height?: string }>({});
  const [reminderEnabled, setReminderEnabled] = useState(reminder.enabled);
  const [reminderHour, setReminderHour] = useState<number>(() => {
    const parsed = Number(reminder.time.slice(0, 2));
    return Number.isInteger(parsed) && parsed >= 0 && parsed <= 23 ? parsed : 8;
  });
  const [reminderMinute, setReminderMinute] = useState<number>(() => {
    const parsed = Number(reminder.time.slice(3, 5));
    return Number.isInteger(parsed) && parsed >= 0 && parsed <= 59 ? parsed : 0;
  });

  const showBasicDataButton = enabledMetrics.age || enabledMetrics.height;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modalOpen && !dialog.open) {
      dialog.showModal();
    } else if (!modalOpen && dialog.open) {
      dialog.close();
    }
  }, [modalOpen]);

  useEffect(() => {
    const dialog = reminderDialogRef.current;
    if (!dialog) return;
    if (reminderModalOpen && !dialog.open) {
      dialog.showModal();
    } else if (!reminderModalOpen && dialog.open) {
      dialog.close();
    }
  }, [reminderModalOpen]);

  const handleOpenModal = () => {
    const currentAge = computeEffectiveAge(ageBase, ageBaseYear);
    setAgeInput(currentAge !== null ? String(currentAge) : '');
    setHeightInput(defaultHeightCm > 0 ? String(defaultHeightCm) : '');
    setErrors({});
    setModalOpen(true);
  };

  const handleOpenReminderModal = () => {
    setReminderEnabled(reminder.enabled);
    const parsedH = Number(reminder.time.slice(0, 2));
    const parsedM = Number(reminder.time.slice(3, 5));
    setReminderHour(Number.isInteger(parsedH) && parsedH >= 0 && parsedH <= 23 ? parsedH : 8);
    setReminderMinute(Number.isInteger(parsedM) && parsedM >= 0 && parsedM <= 59 ? parsedM : 0);
    setReminderModalOpen(true);
  };

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      reminderEnabled &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default'
    ) {
      try {
        void Notification.requestPermission().catch(() => {});
      } catch {
        // Ignore notification permission errors in restricted contexts
      }
    }
    onUpdateReminder({
      enabled: reminderEnabled,
      time: `${String(reminderHour).padStart(2, '0')}:${String(reminderMinute).padStart(2, '0')}`,
    });
    setReminderModalOpen(false);
  };

  const handleSaveBasicData = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { age?: string; height?: string } = {};

    let nextAgeBase: number | null = ageBase;
    let nextAgeBaseYear: number | null = ageBaseYear;
    if (enabledMetrics.age) {
      nextAgeBase = null;
      nextAgeBaseYear = null;
      const trimmedAge = ageInput.trim();
      if (trimmedAge !== '') {
        const parsedAge = Number(trimmedAge);
        if (!Number.isInteger(parsedAge) || parsedAge < 0 || parsedAge > 150) {
          nextErrors.age = '請輸入整數年齡 (0–150 歲)';
        } else {
          nextAgeBase = parsedAge;
          nextAgeBaseYear = new Date().getFullYear();
        }
      }
    }

    let nextHeight = defaultHeightCm;
    if (enabledMetrics.height) {
      const parsedHeight = Number(heightInput);
      if (
        heightInput.trim() === '' ||
        !Number.isFinite(parsedHeight) ||
        parsedHeight < 50 ||
        parsedHeight > 250
      ) {
        nextErrors.height = '身高應介於 50–250 cm';
      } else {
        nextHeight = Math.round(parsedHeight * 10) / 10;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onUpdateBasicData({
      ageBase: nextAgeBase,
      ageBaseYear: nextAgeBaseYear,
      defaultHeightCm: nextHeight,
    });
    setModalOpen(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <section
        aria-label="日常身體數據輸入表單"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-8"
      >
        <EntryForm
          defaultArm={defaultArm}
          defaultHeightCm={defaultHeightCm}
          enabledMetrics={enabledMetrics}
          persistDraft
          onSubmit={onSaveRecord}
        />
      </section>

      <div className="flex flex-col items-end gap-3 px-5 sm:px-8">
        {showBasicDataButton && (
          <button
            type="button"
            onClick={handleOpenModal}
            className="h-11 px-6 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            基本數據
          </button>
        )}

        <button
          type="button"
          onClick={handleOpenReminderModal}
          aria-label="提醒"
          title="提醒"
          className="w-11 h-11 rounded-lg bg-teal-700 text-white hover:bg-teal-800 active:scale-[0.99] transition-all inline-flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2.5a1.5 1.5 0 0 1 1.5 1.5v.35A6.5 6.5 0 0 1 18.5 10.5v4.2l1.65 2.05A.75.75 0 0 1 19.56 18H4.44a.75.75 0 0 1-.59-1.25L5.5 14.7v-4.2A6.5 6.5 0 0 1 10.5 4.35V4A1.5 1.5 0 0 1 12 2.5Zm0 19a2.5 2.5 0 0 1-2.45-2h4.9A2.5 2.5 0 0 1 12 21.5Z" />
          </svg>
        </button>
      </div>

      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setModalOpen(false);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            setModalOpen(false);
          }
        }}
        aria-labelledby={`${modalId}-title`}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-0 shadow-xl backdrop:bg-slate-900/50 dark:backdrop:bg-black/65 backdrop:backdrop-blur-xs"
      >
        {modalOpen && (
          <form onSubmit={handleSaveBasicData} noValidate autoComplete="off" className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 id={`${modalId}-title`} className="text-base font-semibold text-slate-900 dark:text-slate-100">
                基本數據
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="關閉基本數據視窗"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {enabledMetrics.age && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor={`${modalId}-age`} className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    年齡 <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(歲)</span>
                  </label>
                  <span className="text-xs text-slate-400 dark:text-slate-500">每年自動加一歲</span>
                </div>
                <input
                  id={`${modalId}-age`}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={3}
                  autoComplete="off"
                  enterKeyHint={enabledMetrics.height ? 'next' : 'done'}
                  placeholder="0"
                  value={ageInput}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && enabledMetrics.height && heightInputRef.current) {
                      e.preventDefault();
                      heightInputRef.current.focus();
                    }
                  }}
                  onChange={(e) => {
                    setAgeInput(sanitizeIntegerInput(e.target.value));
                    if (errors.age) setErrors((prev) => ({ ...prev, age: undefined }));
                  }}
                  aria-invalid={Boolean(errors.age)}
                  className={`w-full h-11 px-3 rounded-lg border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono-tabular transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600 ${
                    errors.age ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'
                  }`}
                />
                {errors.age && (
                  <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.age}
                  </p>
                )}
              </div>
            )}

            {enabledMetrics.height && (
              <div>
                <label htmlFor={`${modalId}-height`} className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                  身高 <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(cm)</span>
                </label>
                <input
                  ref={heightInputRef}
                  id={`${modalId}-height`}
                  type="text"
                  inputMode="decimal"
                  pattern="[0-9.]*"
                  maxLength={5}
                  autoComplete="off"
                  enterKeyHint="done"
                  placeholder="0"
                  value={heightInput}
                  onChange={(e) => {
                    setHeightInput(sanitizeDecimalInput(e.target.value));
                    if (errors.height) setErrors((prev) => ({ ...prev, height: undefined }));
                  }}
                  aria-invalid={Boolean(errors.height)}
                  className={`w-full h-11 px-3 rounded-lg border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono-tabular transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600 ${
                    errors.height ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'
                  }`}
                />
                {errors.height && (
                  <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.height}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                取消
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800"
              >
                儲存
              </button>
            </div>
          </form>
        )}
      </dialog>

      <dialog
        ref={reminderDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setReminderModalOpen(false);
        }}
        onClick={(e) => {
          if (e.target === reminderDialogRef.current) {
            setReminderModalOpen(false);
          }
        }}
        aria-labelledby={`${modalId}-reminder-title`}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-0 shadow-xl backdrop:bg-slate-900/50 dark:backdrop:bg-black/65 backdrop:backdrop-blur-xs"
      >
        {reminderModalOpen && (
          <form onSubmit={handleSaveReminder} className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 id={`${modalId}-reminder-title`} className="text-base font-semibold text-slate-900 dark:text-slate-100">
                量測提醒
              </h2>
              <button
                type="button"
                onClick={() => setReminderModalOpen(false)}
                aria-label="關閉提醒視窗"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 cursor-pointer select-none">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">開啟每日量測提醒</span>
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 accent-teal-700 focus:ring-teal-600"
              />
            </label>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                調整時間（24小時制）
              </span>
              <Clock24Panel
                hour={reminderHour}
                minute={reminderMinute}
                disabled={!reminderEnabled}
                onChange={(nextHour, nextMinute) => {
                  setReminderHour(nextHour);
                  setReminderMinute(nextMinute);
                }}
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReminderModalOpen(false)}
                className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                取消
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800"
              >
                儲存
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
