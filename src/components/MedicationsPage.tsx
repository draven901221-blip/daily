import { FormEvent, useEffect, useRef, useState } from 'react';
import { Bell, Check, Clock, Minus, Pencil, Pill, Plus, Trash2, X } from 'lucide-react';
import {
  ALL_WEEKDAYS,
  MedicationReminder,
  WEEKDAY_SHORT_LABELS,
  formatMedicationDaysLabel,
  getSuggestedTimesForCount,
  normalizeMedicationDays,
  normalizeMedicationTimes,
} from '../utils/healthMetrics';
import { Clock24Panel } from './Clock24Panel';

interface MedicationsPageProps {
  medications: MedicationReminder[];
  todayTakenByMed: Record<string, string[]>;
  snoozeMinutes: number;
  onChangeSnoozeMinutes: (minutes: number) => void;
  onSaveMedication: (med: Omit<MedicationReminder, 'id'>, existingId?: string) => void;
  onToggleMedicationEnabled: (id: string) => void;
  onDeleteMedication: (id: string) => void;
  onToggleDose: (medicationId: string, doseTime: string) => void;
  onPreviewPopup: () => void;
}

const FREQUENCY_OPTIONS = [1, 2, 3, 4];
const SNOOZE_PRESET_OPTIONS = [5, 10, 15, 30];

export function MedicationsPage({
  medications,
  todayTakenByMed,
  snoozeMinutes,
  onChangeSnoozeMinutes,
  onSaveMedication,
  onToggleMedicationEnabled,
  onDeleteMedication,
  onToggleDose,
  onPreviewPopup,
}: MedicationsPageProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [pillsInput, setPillsInput] = useState('1');
  const [timesInput, setTimesInput] = useState<string[]>(['08:00']);
  const [daysInput, setDaysInput] = useState<number[]>([...ALL_WEEKDAYS]);
  const [enabledInput, setEnabledInput] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingTimeIndex, setEditingTimeIndex] = useState<number | null>(null);
  const [clockHour, setClockHour] = useState(8);
  const [clockMinute, setClockMinute] = useState(0);
  const [snoozeModalOpen, setSnoozeModalOpen] = useState(false);
  const [snoozeDraft, setSnoozeDraft] = useState(() => String(snoozeMinutes));

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const snoozeDialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    setSnoozeDraft(String(snoozeMinutes));
  }, [snoozeMinutes]);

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
    const dialog = snoozeDialogRef.current;
    if (!dialog) return;
    if (snoozeModalOpen && !dialog.open) {
      dialog.showModal();
    } else if (!snoozeModalOpen && dialog.open) {
      dialog.close();
    }
  }, [snoozeModalOpen]);

  const openAddModal = () => {
    setEditingId(null);
    setNameInput('');
    setPillsInput('1');
    setTimesInput(['08:00']);
    setDaysInput([...ALL_WEEKDAYS]);
    setEnabledInput(true);
    setFormError(null);
    setEditingTimeIndex(null);
    setModalOpen(true);
  };

  const openEditModal = (med: MedicationReminder) => {
    setEditingId(med.id);
    setNameInput(med.name);
    setPillsInput(String(med.pillsPerDose));
    setTimesInput([...med.times]);
    setDaysInput(
      med.daysOfWeek && med.daysOfWeek.length > 0
        ? normalizeMedicationDays(med.daysOfWeek)
        : [...ALL_WEEKDAYS]
    );
    setEnabledInput(med.enabled);
    setFormError(null);
    setEditingTimeIndex(null);
    setModalOpen(true);
  };

  const handleToggleDay = (day: number) => {
    setDaysInput((prev) => {
      const next = prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day];
      return normalizeMedicationDays(next);
    });
    if (formError) setFormError(null);
  };

  const handleSetFrequency = (count: number) => {
    setTimesInput((prev) => getSuggestedTimesForCount(count, prev));
    setFormError(null);
  };

  const openClockForIndex = (index: number) => {
    const [hhStr, mmStr] = (timesInput[index] ?? '08:00').split(':');
    const hh = Number(hhStr);
    const mm = Number(mmStr);
    setClockHour(Number.isInteger(hh) && hh >= 0 && hh <= 23 ? hh : 8);
    setClockMinute(Number.isInteger(mm) && mm >= 0 && mm <= 59 ? mm : 0);
    setEditingTimeIndex(index);
  };

  const handleConfirmClockTime = () => {
    if (editingTimeIndex === null) return;
    const formatted = `${String(clockHour).padStart(2, '0')}:${String(clockMinute).padStart(2, '0')}`;
    setTimesInput((prev) => prev.map((t, i) => (i === editingTimeIndex ? formatted : t)));
    setEditingTimeIndex(null);
    setFormError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setFormError('請輸入藥品名稱');
      return;
    }
    const parsedPills = Number(pillsInput);
    if (!Number.isFinite(parsedPills) || parsedPills <= 0 || parsedPills > 20) {
      setFormError('每次顆數請輸入 0.5 至 20 之間的數值');
      return;
    }

    const normalizedTimes = normalizeMedicationTimes(timesInput);
    if (normalizedTimes.length === 0) {
      setFormError('請至少設定一個有效服藥時間');
      return;
    }
    if (normalizedTimes.length !== timesInput.length) {
      setFormError('每日服藥時間不可重複，請調整為不同時段');
      return;
    }

    const normalizedDays = normalizeMedicationDays(daysInput);
    if (normalizedDays.length === 0) {
      setFormError('請至少選擇一個服用星期');
      return;
    }

    onSaveMedication(
      {
        name: trimmedName,
        pillsPerDose: Math.round(parsedPills * 10) / 10,
        times: normalizedTimes,
        daysOfWeek: normalizedDays,
        enabled: enabledInput,
      },
      editingId ?? undefined
    );
    setModalOpen(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">吃藥提醒</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            設定每日服用的藥品名稱、每次顆數與提醒時間，時間到將於主畫面彈出服藥確認視窗
          </p>
        </div>

        <div className="w-full sm:w-auto flex items-start justify-between sm:justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={openAddModal}
            className="h-11 px-4 sm:px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 active:scale-[0.99] transition-all inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>新增用藥提醒</span>
          </button>

          <div className="flex flex-col items-end gap-2">
            <button
              type="button"
              onClick={() => setSnoozeModalOpen(true)}
              className="h-11 px-3.5 sm:px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Clock className="w-4 h-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>稍後提醒（{snoozeMinutes} 分鐘）</span>
            </button>

            {medications.length > 0 && (
              <button
                type="button"
                disabled={!medications.some((m) => m.enabled)}
                onClick={onPreviewPopup}
                className="h-11 px-3 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/50 text-xs font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/60 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-teal-50/70 dark:disabled:hover:bg-teal-950/50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>預覽提醒視窗</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Configured Medication Cards */}
      {medications.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 mx-auto flex items-center justify-center">
            <Pill className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-4">尚未設定吃藥提醒</h2>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-5 h-11 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors"
          >
            新增第一個用藥提醒
          </button>
        </section>
      ) : (
        <div className="space-y-4">
          {medications.map((med) => {
            const takenTimes = todayTakenByMed[med.id] ?? [];
            const takenCount = med.times.filter((t) => takenTimes.includes(t)).length;

            return (
              <article
                key={med.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
              >
                {/* Top Row: Name + Pills/Frequency + Enable Toggle */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{med.name}</h2>
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-md ${
                          med.enabled
                            ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {med.enabled ? '提醒開啟' : '已暫停'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {formatMedicationDaysLabel(med.daysOfWeek)}
                      </span>{' '}
                      · 每次{' '}
                      <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">{med.pillsPerDose}</span> 顆 · 一天{' '}
                      <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">{med.times.length}</span> 次 · 今日已服{' '}
                      <span className="font-mono-tabular font-semibold text-teal-700 dark:text-teal-400">{takenCount}/{med.times.length}</span> 次
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={med.enabled}
                    aria-label={`${med.name} 提醒開關`}
                    onClick={() => onToggleMedicationEnabled(med.id)}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                      med.enabled ? 'bg-teal-700' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                        med.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Today's Dose Circles */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {med.times.map((doseTime, idx) => {
                    const isTaken = takenTimes.includes(doseTime);
                    return (
                      <button
                        key={doseTime}
                        type="button"
                        onClick={() => onToggleDose(med.id, doseTime)}
                        aria-pressed={isTaken}
                        aria-label={`切換 ${med.name} ${doseTime} 服藥紀錄`}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                          isTaken
                            ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 text-teal-800 dark:text-teal-300'
                            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-500'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full inline-flex items-center justify-center ${
                            isTaken
                              ? 'bg-teal-600 text-white'
                              : 'border border-slate-400 dark:border-slate-500'
                          }`}
                        >
                          {isTaken && <Check className="w-2.5 h-2.5" aria-hidden="true" />}
                        </span>
                        <span className="font-mono-tabular font-semibold">{doseTime}</span>
                        <span className="text-[11px] opacity-75">第{idx + 1}次</span>
                      </button>
                    );
                  })}
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openEditModal(med)}
                    className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>修改</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMedication(med.id)}
                    aria-label={`刪除 ${med.name}`}
                    className="h-9 w-9 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 inline-flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Medication Modal */}
      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          if (editingTimeIndex !== null) {
            setEditingTimeIndex(null);
          } else {
            setModalOpen(false);
          }
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            setModalOpen(false);
          }
        }}
        aria-labelledby="medication-form-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-0 shadow-xl backdrop:bg-slate-900/50 dark:backdrop:bg-black/65 backdrop:backdrop-blur-xs"
      >
        {modalOpen && (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 id="medication-form-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {editingTimeIndex !== null
                  ? `設定第 ${editingTimeIndex + 1} 次服藥時間`
                  : editingId
                  ? '修改用藥提醒'
                  : '新增用藥提醒'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  if (editingTimeIndex !== null) {
                    setEditingTimeIndex(null);
                  } else {
                    setModalOpen(false);
                  }
                }}
                aria-label="關閉用藥設定視窗"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {editingTimeIndex !== null ? (
              <div className="space-y-3">
                <Clock24Panel
                  hour={clockHour}
                  minute={clockMinute}
                  onChange={(h, m) => {
                    setClockHour(h);
                    setClockMinute(m);
                  }}
                  onConfirm={handleConfirmClockTime}
                  confirmLabel="確定時間"
                />
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-4">
                {/* Medication Name */}
                <div>
                  <label
                    htmlFor="med-name-input"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    藥品名字
                  </label>
                  <input
                    id="med-name-input"
                    type="text"
                    autoComplete="off"
                    value={nameInput}
                    onChange={(e) => {
                      setNameInput(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="例如：降血壓藥、維他命 D"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                </div>

                {/* Pills per dose */}
                <div>
                  <label
                    htmlFor="med-pills-input"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    每次服用顆數
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const cur = Number(pillsInput) || 1;
                        const next = Math.max(0.5, Math.round((cur - 0.5) * 10) / 10);
                        setPillsInput(String(next));
                      }}
                      aria-label="減少顆數"
                      className="h-11 w-11 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center justify-center"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <div className="flex-1 relative">
                      <input
                        id="med-pills-input"
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="20"
                        autoComplete="off"
                        value={pillsInput}
                        onChange={(e) => setPillsInput(e.target.value)}
                        className="w-full h-11 px-3.5 pr-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono-tabular text-sm font-semibold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 dark:text-slate-400 pointer-events-none">
                        顆
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const cur = Number(pillsInput) || 0;
                        const next = Math.min(20, Math.round((cur + 0.5) * 10) / 10);
                        setPillsInput(String(next));
                      }}
                      aria-label="增加顆數"
                      className="h-11 w-11 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Days of Week */}
                <div>
                  <div className="flex items-center justify-end gap-2 mb-1.5">
                    <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                      {daysInput.length > 0 ? formatMedicationDaysLabel(daysInput) : '尚未選擇'}
                    </span>
                    {daysInput.length < ALL_WEEKDAYS.length && (
                      <button
                        type="button"
                        onClick={() => {
                          setDaysInput([...ALL_WEEKDAYS]);
                          if (formError) setFormError(null);
                        }}
                        className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 underline underline-offset-2"
                      >
                        每天
                      </button>
                    )}
                  </div>
                  <div role="group" aria-label="選擇服用星期" className="grid grid-cols-7 gap-1.5">
                    {ALL_WEEKDAYS.map((day) => {
                      const active = daysInput.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => handleToggleDay(day)}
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

                {/* Daily Frequency */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      一天吃幾次
                    </span>
                    <span className="font-mono-tabular text-xs font-semibold text-teal-700 dark:text-teal-400">
                      {timesInput.length} 次
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="grid grid-cols-4 gap-1.5 flex-1">
                      {FREQUENCY_OPTIONS.map((freq) => (
                        <button
                          key={freq}
                          type="button"
                          onClick={() => handleSetFrequency(freq)}
                          aria-pressed={timesInput.length === freq}
                          className={`h-9 rounded-lg border text-xs font-medium transition-colors ${
                            timesInput.length === freq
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
                      disabled={timesInput.length >= 8}
                      onClick={() => handleSetFrequency(timesInput.length + 1)}
                      aria-label="增加每日服藥次數"
                      className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 inline-flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Scheduled Time Slots */}
                <div className="space-y-2">
                  <span className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    服藥時間設定
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {timesInput.map((timeVal, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openClockForIndex(idx)}
                          aria-label={`設定第 ${idx + 1} 次服藥時間（目前 ${timeVal}）`}
                          className="flex-1 h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-between text-sm transition-colors"
                        >
                          <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">{idx + 1}</span>
                          <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                            {timeVal}
                          </span>
                        </button>
                        {timesInput.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setTimesInput((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label={`移除第 ${idx + 1} 次時間`}
                            className="h-10 w-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 inline-flex items-center justify-center"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors"
                  >
                    儲存提醒
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </dialog>

      {/* Snooze Interval Setting Modal */}
      <dialog
        ref={snoozeDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setSnoozeModalOpen(false);
        }}
        onClick={(e) => {
          if (e.target === snoozeDialogRef.current) {
            setSnoozeModalOpen(false);
          }
        }}
        aria-labelledby="med-snooze-dialog-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-0 shadow-xl backdrop:bg-slate-900/50 dark:backdrop:bg-black/65 backdrop:backdrop-blur-xs"
      >
        {snoozeModalOpen && (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
                <h2 id="med-snooze-dialog-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  稍後再提醒間隔
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSnoozeModalOpen(false)}
                aria-label="關閉稍後再提醒設定視窗"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              <div role="group" aria-label="稍後再提醒預設分鐘數" className="grid grid-cols-4 gap-2">
                {SNOOZE_PRESET_OPTIONS.map((mins) => {
                  const active = snoozeMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeSnoozeMinutes(mins)}
                      className={`h-10 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {mins} 分鐘
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="med-snooze-minutes-input"
                  className="text-sm font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                >
                  自訂延後時間
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="med-snooze-minutes-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={3}
                    autoComplete="off"
                    aria-label="自訂稍後再提醒分鐘數"
                    value={snoozeDraft}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                      setSnoozeDraft(digits);
                      if (digits !== '') {
                        const parsed = Number(digits);
                        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 120) {
                          onChangeSnoozeMinutes(parsed);
                        }
                      }
                    }}
                    onBlur={() => {
                      const parsed = Number(snoozeDraft);
                      const clamped =
                        snoozeDraft !== '' && Number.isFinite(parsed)
                          ? Math.max(1, Math.min(120, Math.round(parsed)))
                          : snoozeMinutes;
                      onChangeSnoozeMinutes(clamped);
                      setSnoozeDraft(String(clamped));
                    }}
                    className="w-20 h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono-tabular text-sm font-semibold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                  <span className="text-sm text-slate-500 dark:text-slate-400 whitespace-nowrap">分鐘</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSnoozeModalOpen(false)}
                className="h-10 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors"
              >
                完成
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
