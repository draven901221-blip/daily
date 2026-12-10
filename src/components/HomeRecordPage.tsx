import React, { useEffect, useId, useRef, useState } from 'react';
import { Clock, Plus, X } from 'lucide-react';
import {
  ALL_WEEKDAYS,
  EnabledMetrics,
  HealthRecord,
  MeasurementArm,
  WEEKDAY_SHORT_LABELS,
  computeEffectiveAge,
  formatMedicationDaysLabel,
  getSuggestedTimesForCount,
  normalizeMedicationDays,
  normalizeMedicationTimes,
} from '../utils/healthMetrics';
import { DEFAULT_MEDICATION_SNOOZE_MINUTES, ReminderSettings } from '../utils/storage';
import { Clock24Panel } from './Clock24Panel';
import { EntryForm } from './EntryForm';

const REMINDER_FREQUENCY_OPTIONS = [1, 2, 3, 4];
const SNOOZE_PRESET_OPTIONS = [5, 10, 15, 30];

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
  const [reminderTimes, setReminderTimes] = useState<string[]>(() =>
    reminder.times?.length ? reminder.times : [reminder.time || '08:00']
  );
  const [reminderDays, setReminderDays] = useState<number[]>(() =>
    reminder.daysOfWeek?.length ? normalizeMedicationDays(reminder.daysOfWeek) : [...ALL_WEEKDAYS]
  );
  const [reminderSnoozeMinutes, setReminderSnoozeMinutes] = useState<number>(
    () => reminder.snoozeMinutes ?? DEFAULT_MEDICATION_SNOOZE_MINUTES
  );
  const [snoozeDraft, setSnoozeDraft] = useState<string>(() =>
    String(reminder.snoozeMinutes ?? DEFAULT_MEDICATION_SNOOZE_MINUTES)
  );
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [editingReminderTimeIndex, setEditingReminderTimeIndex] = useState<number | null>(null);
  const [clockHour, setClockHour] = useState(8);
  const [clockMinute, setClockMinute] = useState(0);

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
    setReminderTimes(reminder.times?.length ? [...reminder.times] : [reminder.time || '08:00']);
    setReminderDays(
      reminder.daysOfWeek?.length ? normalizeMedicationDays(reminder.daysOfWeek) : [...ALL_WEEKDAYS]
    );
    const initialSnooze = reminder.snoozeMinutes ?? DEFAULT_MEDICATION_SNOOZE_MINUTES;
    setReminderSnoozeMinutes(initialSnooze);
    setSnoozeDraft(String(initialSnooze));
    setReminderError(null);
    setEditingReminderTimeIndex(null);
    setReminderModalOpen(true);
  };

  const handleToggleReminderDay = (day: number) => {
    if (!reminderEnabled) return;
    setReminderDays((prev) => {
      const next = prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day];
      return normalizeMedicationDays(next);
    });
    if (reminderError) setReminderError(null);
  };

  const handleSetReminderFrequency = (count: number) => {
    if (!reminderEnabled) return;
    setReminderTimes((prev) => getSuggestedTimesForCount(count, prev));
    if (reminderError) setReminderError(null);
  };

  const openClockForReminderIndex = (index: number) => {
    if (!reminderEnabled) return;
    const [hhStr, mmStr] = (reminderTimes[index] ?? '08:00').split(':');
    const hh = Number(hhStr);
    const mm = Number(mmStr);
    setClockHour(Number.isInteger(hh) && hh >= 0 && hh <= 23 ? hh : 8);
    setClockMinute(Number.isInteger(mm) && mm >= 0 && mm <= 59 ? mm : 0);
    setEditingReminderTimeIndex(index);
  };

  const handleConfirmReminderClockTime = () => {
    if (editingReminderTimeIndex === null) return;
    const formatted = `${String(clockHour).padStart(2, '0')}:${String(clockMinute).padStart(2, '0')}`;
    setReminderTimes((prev) => prev.map((t, i) => (i === editingReminderTimeIndex ? formatted : t)));
    setEditingReminderTimeIndex(null);
    if (reminderError) setReminderError(null);
  };

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedTimes = normalizeMedicationTimes(reminderTimes);
    const normalizedDays = normalizeMedicationDays(reminderDays);
    const parsedSnooze = Number(snoozeDraft);
    const resolvedSnooze =
      snoozeDraft !== '' && Number.isFinite(parsedSnooze)
        ? Math.max(1, Math.min(120, Math.round(parsedSnooze)))
        : reminderSnoozeMinutes;

    if (!reminderEnabled) {
      const fallbackTimes =
        normalizedTimes.length > 0
          ? normalizedTimes
          : reminder.times?.length
          ? reminder.times
          : [reminder.time || '08:00'];
      const fallbackDays =
        normalizedDays.length > 0
          ? normalizedDays
          : reminder.daysOfWeek?.length
          ? normalizeMedicationDays(reminder.daysOfWeek)
          : [...ALL_WEEKDAYS];
      onUpdateReminder({
        enabled: false,
        time: fallbackTimes[0],
        times: fallbackTimes,
        daysOfWeek: fallbackDays,
        snoozeMinutes: resolvedSnooze,
      });
      setReminderModalOpen(false);
      return;
    }

    if (normalizedTimes.length === 0) {
      setReminderError('請至少設定一個有效量測時間');
      return;
    }
    if (normalizedTimes.length !== reminderTimes.length) {
      setReminderError('量測提醒時間不可重複，請調整為不同時段');
      return;
    }
    if (normalizedDays.length === 0) {
      setReminderError('請至少選擇一個提醒星期');
      return;
    }

    if (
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
      enabled: true,
      time: normalizedTimes[0],
      times: normalizedTimes,
      daysOfWeek: normalizedDays,
      snoozeMinutes: resolvedSnooze,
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
          if (editingReminderTimeIndex !== null) {
            setEditingReminderTimeIndex(null);
          } else {
            setReminderModalOpen(false);
          }
        }}
        onClick={(e) => {
          if (e.target === reminderDialogRef.current) {
            setReminderModalOpen(false);
          }
        }}
        aria-labelledby={`${modalId}-reminder-title`}
        className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-0 shadow-xl backdrop:bg-slate-900/50 dark:backdrop:bg-black/65 backdrop:backdrop-blur-xs"
      >
        {reminderModalOpen && (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 id={`${modalId}-reminder-title`} className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {editingReminderTimeIndex !== null
                  ? `設定第 ${editingReminderTimeIndex + 1} 次量測時間`
                  : '量測提醒'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  if (editingReminderTimeIndex !== null) {
                    setEditingReminderTimeIndex(null);
                  } else {
                    setReminderModalOpen(false);
                  }
                }}
                aria-label="關閉提醒視窗"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {editingReminderTimeIndex !== null ? (
              <div className="space-y-3">
                <Clock24Panel
                  hour={clockHour}
                  minute={clockMinute}
                  onChange={(nextHour, nextMinute) => {
                    setClockHour(nextHour);
                    setClockMinute(nextMinute);
                  }}
                  onConfirm={handleConfirmReminderClockTime}
                  confirmLabel="確定時間"
                />
              </div>
            ) : (
              <form onSubmit={handleSaveReminder} className="space-y-4">
                <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 cursor-pointer select-none">
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">開啟量測提醒</span>
                  <input
                    type="checkbox"
                    checked={reminderEnabled}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setReminderEnabled(next);
                      if (!next && reminderError) setReminderError(null);
                    }}
                    className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 accent-teal-700 focus:ring-teal-600"
                  />
                </label>

                <fieldset
                  disabled={!reminderEnabled}
                  aria-disabled={!reminderEnabled}
                  className={`space-y-4 transition-opacity ${
                    !reminderEnabled ? 'opacity-45 pointer-events-none select-none' : ''
                  }`}
                >
                  {/* Days of Week */}
                  <div>
                    <div className="flex items-center justify-end gap-2 mb-1.5">
                      <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                        {reminderDays.length > 0 ? formatMedicationDaysLabel(reminderDays) : '尚未選擇'}
                      </span>
                      {reminderDays.length < ALL_WEEKDAYS.length && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!reminderEnabled) return;
                            setReminderDays([...ALL_WEEKDAYS]);
                            if (reminderError) setReminderError(null);
                          }}
                          className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 underline underline-offset-2"
                        >
                          每天
                        </button>
                      )}
                    </div>
                    <div role="group" aria-label="選擇量測提醒星期" className="grid grid-cols-7 gap-1.5">
                      {ALL_WEEKDAYS.map((day) => {
                        const active = reminderDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => handleToggleReminderDay(day)}
                            aria-pressed={active}
                            aria-label={`星期${WEEKDAY_SHORT_LABELS[day]}`}
                            className={`h-9 rounded-lg border text-xs font-medium transition-colors ${
                              active
                                ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                            }`}
                          >
                            {WEEKDAY_SHORT_LABELS[day]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Daily Reminder Frequency */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        一天提醒幾次
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-teal-700 dark:text-teal-400">
                        {reminderTimes.length} 次
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="grid grid-cols-4 gap-1.5 flex-1">
                        {REMINDER_FREQUENCY_OPTIONS.map((freq) => (
                          <button
                            key={freq}
                            type="button"
                            onClick={() => handleSetReminderFrequency(freq)}
                            aria-pressed={reminderTimes.length === freq}
                            className={`h-9 rounded-lg border text-xs font-medium transition-colors ${
                              reminderTimes.length === freq
                                ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                            }`}
                          >
                            {freq} 次
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={!reminderEnabled || reminderTimes.length >= 8}
                        onClick={() => handleSetReminderFrequency(reminderTimes.length + 1)}
                        aria-label="增加每日量測提醒次數"
                        className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 inline-flex items-center justify-center"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Scheduled Time Slots */}
                  <div className="space-y-2">
                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                      提醒時間設定
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {reminderTimes.map((timeVal, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openClockForReminderIndex(idx)}
                            aria-label={`設定第 ${idx + 1} 次量測提醒時間（目前 ${timeVal}）`}
                            className="flex-1 h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-between text-sm transition-colors"
                          >
                            <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">{idx + 1}</span>
                            <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                              {timeVal}
                            </span>
                          </button>
                          {reminderTimes.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!reminderEnabled) return;
                                setReminderTimes((prev) => prev.filter((_, i) => i !== idx));
                              }}
                              aria-label={`移除第 ${idx + 1} 次量測時間`}
                              className="h-10 w-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 inline-flex items-center justify-center"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Snooze Interval Setting (matching medication snooze) */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        稍後再提醒間隔
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-teal-700 dark:text-teal-400">
                        {reminderSnoozeMinutes} 分鐘
                      </span>
                    </div>
                    <div role="group" aria-label="量測稍後再提醒預設分鐘數" className="grid grid-cols-4 gap-1.5">
                      {SNOOZE_PRESET_OPTIONS.map((mins) => {
                        const active = reminderSnoozeMinutes === mins;
                        return (
                          <button
                            key={mins}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              if (!reminderEnabled) return;
                              setReminderSnoozeMinutes(mins);
                              setSnoozeDraft(String(mins));
                            }}
                            className={`h-9 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                              active
                                ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                            }`}
                          >
                            {mins} 分鐘
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <label
                        htmlFor={`${modalId}-reminder-snooze`}
                        className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
                      >
                        自訂延後時間
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id={`${modalId}-reminder-snooze`}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={3}
                          autoComplete="off"
                          aria-label="自訂量測稍後再提醒分鐘數"
                          value={snoozeDraft}
                          onChange={(e) => {
                            if (!reminderEnabled) return;
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                            setSnoozeDraft(digits);
                            if (digits !== '') {
                              const parsed = Number(digits);
                              if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 120) {
                                setReminderSnoozeMinutes(parsed);
                              }
                            }
                          }}
                          onBlur={() => {
                            const parsed = Number(snoozeDraft);
                            const clamped =
                              snoozeDraft !== '' && Number.isFinite(parsed)
                                ? Math.max(1, Math.min(120, Math.round(parsed)))
                                : reminderSnoozeMinutes;
                            setReminderSnoozeMinutes(clamped);
                            setSnoozeDraft(String(clamped));
                          }}
                          className="w-20 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono-tabular text-sm font-semibold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                        />
                        <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">分鐘</span>
                      </div>
                    </div>
                  </div>
                </fieldset>

                {reminderError && (
                  <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                    {reminderError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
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
          </div>
        )}
      </dialog>
    </div>
  );
}
