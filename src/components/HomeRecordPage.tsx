import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  EnabledMetrics,
  HealthRecord,
  MeasurementArm,
  computeEffectiveAge,
} from '../utils/healthMetrics';
import { EntryForm } from './EntryForm';

interface HomeRecordPageProps {
  defaultArm: MeasurementArm;
  defaultHeightCm: number;
  ageBase: number | null;
  ageBaseYear: number | null;
  enabledMetrics: EnabledMetrics;
  onUpdateBasicData: (next: {
    ageBase: number | null;
    ageBaseYear: number | null;
    defaultHeightCm: number;
  }) => void;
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
  onUpdateBasicData,
  onSaveRecord,
}: HomeRecordPageProps) {
  const modalId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const heightInputRef = useRef<HTMLInputElement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [ageInput, setAgeInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [errors, setErrors] = useState<{ age?: string; height?: string }>({});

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

  const handleOpenModal = () => {
    const currentAge = computeEffectiveAge(ageBase, ageBaseYear);
    setAgeInput(currentAge !== null ? String(currentAge) : '');
    setHeightInput(defaultHeightCm > 0 ? String(defaultHeightCm) : '');
    setErrors({});
    setModalOpen(true);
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
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-8"
      >
        <EntryForm
          defaultArm={defaultArm}
          defaultHeightCm={defaultHeightCm}
          enabledMetrics={enabledMetrics}
          persistDraft
          onSubmit={onSaveRecord}
        />
      </section>

      {showBasicDataButton && (
        <div className="flex justify-end px-5 sm:px-8">
          <button
            type="button"
            onClick={handleOpenModal}
            className="h-11 px-6 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            基本數據
          </button>
        </div>
      )}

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
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-200 bg-white p-0 shadow-xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-xs"
      >
        {modalOpen && (
          <form onSubmit={handleSaveBasicData} noValidate autoComplete="off" className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
              <h2 id={`${modalId}-title`} className="text-base font-semibold text-slate-900">
                基本數據
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="關閉基本數據視窗"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {enabledMetrics.age && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor={`${modalId}-age`} className="block text-sm font-medium text-slate-700">
                    年齡 <span className="text-xs font-normal text-slate-500">(歲)</span>
                  </label>
                  <span className="text-xs text-slate-400">每年自動加一歲</span>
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
                  className={`w-full h-11 px-3 rounded-lg border bg-white text-slate-900 text-sm font-mono-tabular transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600 ${
                    errors.age ? 'border-rose-500' : 'border-slate-300'
                  }`}
                />
                {errors.age && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {errors.age}
                  </p>
                )}
              </div>
            )}

            {enabledMetrics.height && (
              <div>
                <label htmlFor={`${modalId}-height`} className="block text-sm font-medium text-slate-700 mb-1.5">
                  身高 <span className="text-xs font-normal text-slate-500">(cm)</span>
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
                  className={`w-full h-11 px-3 rounded-lg border bg-white text-slate-900 text-sm font-mono-tabular transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600 ${
                    errors.height ? 'border-rose-500' : 'border-slate-300'
                  }`}
                />
                {errors.height && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {errors.height}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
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
