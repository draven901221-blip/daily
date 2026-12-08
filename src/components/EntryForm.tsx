import React, { useEffect, useId, useRef, useState } from 'react';
import {
  DEFAULT_ENABLED_METRICS,
  EnabledMetrics,
  HealthRecord,
  HealthRecordInput,
  MeasurementArm,
  calculateBmi,
  classifyBloodPressure,
  classifyBmi,
  classifyHeartRate,
  isHomeDraftExpired,
  toLocalDateTimeInputValue,
  validateEntryInput,
} from '../utils/healthMetrics';
import {
  clearHomeEntryDraft,
  loadHomeEntryDraft,
  saveHomeEntryDraft,
} from '../utils/storage';
import { DateTime24Input } from './DateTime24Input';
import { StatusLabel } from './StatusLabel';

interface EntryFormProps {
  initialRecord?: HealthRecord | null;
  defaultArm?: MeasurementArm;
  defaultHeightCm?: number;
  enabledMetrics?: EnabledMetrics;
  persistDraft?: boolean;
  onSubmit: (data: Omit<HealthRecord, 'id'>, existingId?: string) => void;
  onCancel?: () => void;
  submitLabel?: string;
}

function buildInitialState(
  initialRecord?: HealthRecord | null,
  defaultArm: MeasurementArm = 'left',
  defaultHeightCm: number = 172
): HealthRecordInput {
  if (initialRecord) {
    return {
      recordedAt: toLocalDateTimeInputValue(new Date(initialRecord.recordedAt)),
      arm: initialRecord.arm === 'right' ? 'right' : 'left',
      systolic: initialRecord.systolic !== null ? String(initialRecord.systolic) : '',
      diastolic: initialRecord.diastolic !== null ? String(initialRecord.diastolic) : '',
      heartRate: initialRecord.heartRate !== null ? String(initialRecord.heartRate) : '',
      heightCm: initialRecord.heightCm !== null ? String(initialRecord.heightCm) : '',
      weightKg: initialRecord.weightKg !== null ? String(initialRecord.weightKg) : '',
      note: initialRecord.note ?? '',
    };
  }
  return {
    recordedAt: toLocalDateTimeInputValue(new Date()),
    arm: defaultArm,
    systolic: '',
    diastolic: '',
    heartRate: '',
    heightCm: defaultHeightCm > 0 ? String(defaultHeightCm) : '',
    weightKg: '',
    note: '',
  };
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

export function EntryForm({
  initialRecord = null,
  defaultArm = 'left',
  defaultHeightCm = 172,
  enabledMetrics = DEFAULT_ENABLED_METRICS,
  persistDraft = false,
  onSubmit,
  onCancel,
  submitLabel,
}: EntryFormProps) {
  const formId = useId();
  const initialDraft = persistDraft && !initialRecord ? loadHomeEntryDraft() : null;
  const draftUpdatedAtRef = useRef<number | null>(initialDraft?.updatedAt ?? null);
  const recordedAtEditedRef = useRef<boolean>(Boolean(initialDraft?.recordedAtManual));

  const systolicRef = useRef<HTMLInputElement | null>(null);
  const diastolicRef = useRef<HTMLInputElement | null>(null);
  const heartRateRef = useRef<HTMLInputElement | null>(null);
  const heightCmRef = useRef<HTMLInputElement | null>(null);
  const weightKgRef = useRef<HTMLInputElement | null>(null);
  const submitButtonRef = useRef<HTMLButtonElement | null>(null);

  const [form, setForm] = useState<HealthRecordInput>(() => {
    if (initialDraft) {
      return {
        recordedAt:
          initialDraft.recordedAtManual && initialDraft.recordedAt
            ? initialDraft.recordedAt
            : toLocalDateTimeInputValue(new Date()),
        arm: initialDraft.arm,
        systolic: initialDraft.systolic,
        diastolic: initialDraft.diastolic,
        heartRate: initialDraft.heartRate,
        heightCm: defaultHeightCm > 0 ? String(defaultHeightCm) : '',
        weightKg: initialDraft.weightKg,
        note: '',
      };
    }
    return buildInitialState(initialRecord, defaultArm, defaultHeightCm);
  });
  const formRef = useRef<HealthRecordInput>(form);
  formRef.current = form;

  const [errors, setErrors] = useState<Partial<Record<keyof HealthRecordInput, string>>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (initialRecord) {
      const next = buildInitialState(initialRecord, defaultArm, defaultHeightCm);
      formRef.current = next;
      setForm(next);
      setErrors({});
    }
  }, [initialRecord, defaultArm, defaultHeightCm]);

  useEffect(() => {
    if (initialRecord) return;
    setForm((prev) => {
      const hasDraftContent =
        draftUpdatedAtRef.current !== null ||
        prev.systolic !== '' ||
        prev.diastolic !== '' ||
        prev.heartRate !== '' ||
        prev.weightKg !== '';
      const next = {
        ...prev,
        arm: hasDraftContent ? prev.arm : defaultArm,
        heightCm: defaultHeightCm > 0 ? String(defaultHeightCm) : '',
      };
      formRef.current = next;
      return next;
    });
  }, [initialRecord, defaultArm, defaultHeightCm]);

  useEffect(() => {
    if (initialRecord) return;
    const tickClock = () => {
      if (recordedAtEditedRef.current) return;
      const nowValue = toLocalDateTimeInputValue(new Date());
      if (formRef.current.recordedAt !== nowValue) {
        const next = { ...formRef.current, recordedAt: nowValue };
        formRef.current = next;
        setForm(next);
      }
    };
    tickClock();
    const timerId = window.setInterval(tickClock, 1000);
    window.addEventListener('focus', tickClock);
    document.addEventListener('visibilitychange', tickClock);
    return () => {
      window.clearInterval(timerId);
      window.removeEventListener('focus', tickClock);
      document.removeEventListener('visibilitychange', tickClock);
    };
  }, [initialRecord]);

  useEffect(() => {
    if (!persistDraft || initialRecord) return;
    const expireIfNeeded = () => {
      if (
        draftUpdatedAtRef.current !== null &&
        isHomeDraftExpired(draftUpdatedAtRef.current, new Date())
      ) {
        clearHomeEntryDraft();
        draftUpdatedAtRef.current = null;
        recordedAtEditedRef.current = false;
        const resetState = buildInitialState(null, defaultArm, defaultHeightCm);
        formRef.current = resetState;
        setForm(resetState);
        setErrors({});
        setSavedNotice(null);
      }
    };
    window.addEventListener('focus', expireIfNeeded);
    document.addEventListener('visibilitychange', expireIfNeeded);
    return () => {
      window.removeEventListener('focus', expireIfNeeded);
      document.removeEventListener('visibilitychange', expireIfNeeded);
    };
  }, [persistDraft, initialRecord, defaultArm, defaultHeightCm]);

  const syncDraft = (nextForm: HealthRecordInput) => {
    if (!persistDraft || initialRecord) return;
    const hasDraftContent =
      nextForm.systolic !== '' ||
      nextForm.diastolic !== '' ||
      nextForm.heartRate !== '' ||
      nextForm.weightKg !== '' ||
      nextForm.arm !== defaultArm ||
      recordedAtEditedRef.current;

    if (hasDraftContent) {
      const nowMs = Date.now();
      draftUpdatedAtRef.current = nowMs;
      saveHomeEntryDraft({
        recordedAt: nextForm.recordedAt,
        recordedAtManual: recordedAtEditedRef.current,
        arm: nextForm.arm,
        systolic: nextForm.systolic,
        diastolic: nextForm.diastolic,
        heartRate: nextForm.heartRate,
        weightKg: nextForm.weightKg,
        updatedAt: nowMs,
      });
    } else {
      draftUpdatedAtRef.current = null;
      clearHomeEntryDraft();
    }
  };

  const handleChange = <K extends keyof HealthRecordInput>(field: K, value: HealthRecordInput[K]) => {
    if (field === 'recordedAt') {
      recordedAtEditedRef.current = true;
    }
    const next = { ...formRef.current, [field]: value };
    formRef.current = next;
    setForm(next);
    syncDraft(next);
    const isNumericInputField =
      field === 'systolic' ||
      field === 'diastolic' ||
      field === 'heartRate' ||
      field === 'heightCm' ||
      field === 'weightKg';
    const enteredAnyValue = isNumericInputField && typeof value === 'string' && value.trim() !== '';

    if (errors[field] || enteredAnyValue) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[field];
        if (enteredAnyValue) {
          (['systolic', 'diastolic', 'heartRate', 'heightCm', 'weightKg'] as const).forEach((k) => {
            if (updated[k]?.startsWith('請輸入')) {
              delete updated[k];
            }
          });
        }
        return updated;
      });
    }
    if (savedNotice) setSavedNotice(null);
  };

  const handleSetNow = () => {
    recordedAtEditedRef.current = false;
    const nowValue = toLocalDateTimeInputValue(new Date());
    const next = { ...formRef.current, recordedAt: nowValue };
    formRef.current = next;
    setForm(next);
    syncDraft(next);
    if (errors.recordedAt) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated.recordedAt;
        return updated;
      });
    }
    if (savedNotice) setSavedNotice(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const current = formRef.current;
    const payload: HealthRecordInput = initialRecord
      ? current
      : { ...current, heightCm: defaultHeightCm > 0 ? String(defaultHeightCm) : '' };
    const validation = validateEntryInput(payload, enabledMetrics, {
      countHeightAsEntry: Boolean(initialRecord),
    });
    if (!validation.valid || !validation.parsed) {
      setErrors(validation.errors);
      return;
    }

    const submissionData = initialRecord
      ? {
          ...validation.parsed,
          systolic: enabledMetrics.bp ? validation.parsed.systolic : initialRecord.systolic,
          diastolic: enabledMetrics.bp ? validation.parsed.diastolic : initialRecord.diastolic,
          heartRate: enabledMetrics.heartRate ? validation.parsed.heartRate : initialRecord.heartRate,
          heightCm: enabledMetrics.height ? validation.parsed.heightCm : initialRecord.heightCm,
          weightKg: enabledMetrics.weight ? validation.parsed.weightKg : initialRecord.weightKg,
        }
      : validation.parsed;

    onSubmit(submissionData, initialRecord?.id);
    if (!initialRecord) {
      if (persistDraft) {
        clearHomeEntryDraft();
        draftUpdatedAtRef.current = null;
        recordedAtEditedRef.current = false;
      }
      const resetState = buildInitialState(null, defaultArm, defaultHeightCm);
      formRef.current = resetState;
      setForm(resetState);
      setErrors({});
      setSavedNotice('已儲存身體數據紀錄');
    }
  };

  const showBp = enabledMetrics.bp;
  const showHr = enabledMetrics.heartRate;
  const showWeight = enabledMetrics.weight;
  const showHeight = enabledMetrics.height;
  const showEditHeight = Boolean(initialRecord && showHeight);
  const showBmi = showWeight && showHeight;
  const hasAnyEntryMetric = showBp || showHr || showWeight || showEditHeight;

  const visibleNumericFields = (
    [
      ...(showBp ? (['systolic', 'diastolic'] as const) : []),
      ...(showHr ? (['heartRate'] as const) : []),
      ...(showEditHeight ? (['heightCm'] as const) : []),
      ...(showWeight ? (['weightKg'] as const) : []),
    ]
  );
  const lastNumericField = visibleNumericFields[visibleNumericFields.length - 1];

  const handleFieldKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    currentField: 'systolic' | 'diastolic' | 'heartRate' | 'heightCm' | 'weightKg'
  ) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const fieldRefs: Record<
      'systolic' | 'diastolic' | 'heartRate' | 'heightCm' | 'weightKg',
      React.RefObject<HTMLInputElement | null>
    > = {
      systolic: systolicRef,
      diastolic: diastolicRef,
      heartRate: heartRateRef,
      heightCm: heightCmRef,
      weightKg: weightKgRef,
    };
    const currentIdx = visibleNumericFields.indexOf(currentField);
    if (currentIdx !== -1 && currentIdx < visibleNumericFields.length - 1) {
      const nextKey = visibleNumericFields[currentIdx + 1];
      fieldRefs[nextKey].current?.focus();
    } else if (submitButtonRef.current) {
      submitButtonRef.current.focus();
    }
  };

  const sysNum = Number(form.systolic);
  const diaNum = Number(form.diastolic);
  const hasValidBp =
    showBp &&
    form.systolic.trim() !== '' &&
    form.diastolic.trim() !== '' &&
    Number.isInteger(sysNum) &&
    Number.isInteger(diaNum) &&
    sysNum >= 60 &&
    sysNum <= 260 &&
    diaNum >= 30 &&
    diaNum <= 160 &&
    sysNum > diaNum;
  const liveBp = hasValidBp ? classifyBloodPressure(sysNum, diaNum) : null;

  const hrNum = Number(form.heartRate);
  const hasValidHr =
    showHr &&
    form.heartRate.trim() !== '' &&
    Number.isInteger(hrNum) &&
    hrNum >= 30 &&
    hrNum <= 220;
  const liveHr = hasValidHr ? classifyHeartRate(hrNum) : null;

  const heightNum = initialRecord ? Number(form.heightCm) : defaultHeightCm;
  const weightNum = Number(form.weightKg);
  const hasValidBody =
    showBmi &&
    (initialRecord ? form.heightCm.trim() !== '' : defaultHeightCm > 0) &&
    form.weightKg.trim() !== '' &&
    Number.isFinite(heightNum) &&
    Number.isFinite(weightNum) &&
    heightNum >= 50 &&
    heightNum <= 250 &&
    weightNum >= 20 &&
    weightNum <= 300;
  const liveBmi = hasValidBody ? calculateBmi(heightNum, weightNum) : null;
  const liveBmiStatus = liveBmi && liveBmi > 0 ? classifyBmi(liveBmi) : null;

  const secondaryCount = Number(showHr) + Number(showEditHeight) + Number(showWeight);

  const inputBaseClass =
    'w-full h-11 px-3 rounded-lg border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono-tabular transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600';

  return (
    <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-7">
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor={`${formId}-recordedAt`} className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              日期與時間
            </label>
            <button
              type="button"
              onClick={handleSetNow}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded px-1 py-0.5 whitespace-nowrap shrink-0"
            >
              設為現在時間
            </button>
          </div>
          <DateTime24Input
            id={`${formId}-recordedAt`}
            value={form.recordedAt}
            onChange={(val) => handleChange('recordedAt', val)}
            hasError={Boolean(errors.recordedAt)}
          />
          {errors.recordedAt && (
            <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.recordedAt}
            </p>
          )}
        </div>

        <div className="sm:col-span-5">
          <div
            role="group"
            aria-label="量測部位"
            className="grid grid-cols-2 gap-1 p-1 h-11 bg-slate-100 dark:bg-slate-800 rounded-lg"
          >
            <button
              type="button"
              aria-pressed={form.arm === 'left'}
              onClick={() => handleChange('arm', 'left')}
              className={`rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                form.arm === 'left'
                  ? 'bg-white dark:bg-slate-700 text-teal-800 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              左手
            </button>
            <button
              type="button"
              aria-pressed={form.arm === 'right'}
              onClick={() => handleChange('arm', 'right')}
              className={`rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                form.arm === 'right'
                  ? 'bg-white dark:bg-slate-700 text-teal-800 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              右手
            </button>
          </div>
        </div>
      </div>

      {showBp && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${formId}-systolic`} className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              收縮壓 <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(mmHg)</span>
            </label>
            <input
              ref={systolicRef}
              id={`${formId}-systolic`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={3}
              autoComplete="off"
              enterKeyHint={lastNumericField === 'systolic' ? 'done' : 'next'}
              placeholder="0"
              value={form.systolic}
              onKeyDown={(e) => handleFieldKeyDown(e, 'systolic')}
              onChange={(e) => handleChange('systolic', sanitizeIntegerInput(e.target.value))}
              aria-invalid={Boolean(errors.systolic)}
              className={`${inputBaseClass} ${errors.systolic ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'}`}
            />
            {errors.systolic && (
              <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.systolic}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={`${formId}-diastolic`} className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              舒張壓 <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(mmHg)</span>
            </label>
            <input
              ref={diastolicRef}
              id={`${formId}-diastolic`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={3}
              autoComplete="off"
              enterKeyHint={lastNumericField === 'diastolic' ? 'done' : 'next'}
              placeholder="0"
              value={form.diastolic}
              onKeyDown={(e) => handleFieldKeyDown(e, 'diastolic')}
              onChange={(e) => handleChange('diastolic', sanitizeIntegerInput(e.target.value))}
              aria-invalid={Boolean(errors.diastolic)}
              className={`${inputBaseClass} ${errors.diastolic ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'}`}
            />
            {errors.diastolic && (
              <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.diastolic}
              </p>
            )}
          </div>
        </div>
      )}

      {secondaryCount > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {showHr && (
            <div>
              <label htmlFor={`${formId}-heartRate`} className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                心率 <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(bpm)</span>
              </label>
              <input
                ref={heartRateRef}
                id={`${formId}-heartRate`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={3}
                autoComplete="off"
                enterKeyHint={lastNumericField === 'heartRate' ? 'done' : 'next'}
                placeholder="0"
                value={form.heartRate}
                onKeyDown={(e) => handleFieldKeyDown(e, 'heartRate')}
                onChange={(e) => handleChange('heartRate', sanitizeIntegerInput(e.target.value))}
                aria-invalid={Boolean(errors.heartRate)}
                className={`${inputBaseClass} ${errors.heartRate ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'}`}
              />
              {errors.heartRate && (
                <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.heartRate}
                </p>
              )}
            </div>
          )}

          {showEditHeight && (
            <div>
              <label htmlFor={`${formId}-heightCm`} className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                身高 <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(cm)</span>
              </label>
              <input
                ref={heightCmRef}
                id={`${formId}-heightCm`}
                type="text"
                inputMode="decimal"
                pattern="[0-9.]*"
                maxLength={5}
                autoComplete="off"
                enterKeyHint={lastNumericField === 'heightCm' ? 'done' : 'next'}
                placeholder="0"
                value={form.heightCm}
                onKeyDown={(e) => handleFieldKeyDown(e, 'heightCm')}
                onChange={(e) => handleChange('heightCm', sanitizeDecimalInput(e.target.value))}
                aria-invalid={Boolean(errors.heightCm)}
                className={`${inputBaseClass} ${errors.heightCm ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'}`}
              />
              {errors.heightCm && (
                <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.heightCm}
                </p>
              )}
            </div>
          )}

          {showWeight && (
            <div>
              <label htmlFor={`${formId}-weightKg`} className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                體重 <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(kg)</span>
              </label>
              <input
                ref={weightKgRef}
                id={`${formId}-weightKg`}
                type="text"
                inputMode="decimal"
                pattern="[0-9.]*"
                maxLength={5}
                autoComplete="off"
                enterKeyHint={lastNumericField === 'weightKg' ? 'done' : 'next'}
                placeholder="0"
                value={form.weightKg}
                onKeyDown={(e) => handleFieldKeyDown(e, 'weightKg')}
                onChange={(e) => handleChange('weightKg', sanitizeDecimalInput(e.target.value))}
                aria-invalid={Boolean(errors.weightKg)}
                className={`${inputBaseClass} ${errors.weightKg ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'}`}
              />
              {errors.weightKg && (
                <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.weightKg}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {!hasAnyEntryMetric && (
        <div className="px-3.5 py-4 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-500 dark:text-slate-400 text-center">
          目前未勾選收縮壓／舒張壓、心率或體重，請至「設定」勾選欲紀錄的項目。
        </div>
      )}

      {!initialRecord && (showBp || showHr || showBmi) && (
        <div
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-xs sm:text-sm"
        >
          {showBp && (
            <div className="flex items-center gap-1 whitespace-nowrap">
              <span className="text-xs text-slate-500 dark:text-slate-400">血壓</span>
              {liveBp ? (
                <StatusLabel
                  label={liveBp.label === '血壓偏高' ? '偏高' : liveBp.label}
                  tone={liveBp.tone}
                />
              ) : (
                <span className="text-xs text-slate-400 dark:text-slate-500">--</span>
              )}
            </div>
          )}

          {showHr && (
            <div className="flex items-center gap-1 whitespace-nowrap">
              <span className="text-xs text-slate-500 dark:text-slate-400">心率</span>
              {liveHr ? (
                <>
                  <span className="text-xs sm:text-sm font-semibold font-mono-tabular text-slate-900 dark:text-slate-100">
                    {hrNum}
                  </span>
                  <StatusLabel label={liveHr.label} tone={liveHr.tone} />
                </>
              ) : (
                <span className="text-xs text-slate-400 dark:text-slate-500">--</span>
              )}
            </div>
          )}

          {showBmi && (
            <div className="flex items-center gap-1 font-mono-tabular text-slate-900 dark:text-slate-100 whitespace-nowrap">
              <span className="text-xs font-sans text-slate-500 dark:text-slate-400">BMI</span>
              {liveBmi !== null && liveBmiStatus ? (
                <>
                  <span className="text-xs sm:text-sm font-semibold">{liveBmi.toFixed(1)}</span>
                  <span className="text-xs font-sans text-slate-500 dark:text-slate-400">
                    ({liveBmiStatus.label === '健康體位' ? '健康' : liveBmiStatus.label})
                  </span>
                </>
              ) : (
                <span className="text-xs font-sans text-slate-400 dark:text-slate-500">--</span>
              )}
            </div>
          )}
        </div>
      )}

      {!initialRecord && showHeight && errors.heightCm && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          請先於下方「基本數據」設定有效身高
        </p>
      )}

      {savedNotice && (
        <p role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
          {savedNotice}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-11 px-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            取消
          </button>
        )}
        {hasAnyEntryMetric && (
          <button
            ref={submitButtonRef}
            type="submit"
            className="h-11 px-6 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
          >
            {submitLabel ?? (initialRecord ? '儲存變更' : '儲存數據紀錄')}
          </button>
        )}
      </div>
    </form>
  );
}
