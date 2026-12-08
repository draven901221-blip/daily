import { useState } from 'react';
import {
  EnabledMetrics,
  HealthRecord,
  TimePeriod,
  buildTrendPoints,
  computePeriodStats,
  filterRecordsByPeriod,
  getAgeBpReferenceRange,
  getAgeHrReferenceRange,
  getBmiReferenceRange,
  getWeightReferenceRange,
} from '../utils/healthMetrics';
import { TrendLineChart } from './TrendLineChart';

interface TrendsPageProps {
  records: HealthRecord[];
  age: number | null;
  defaultHeightCm: number;
  enabledMetrics: EnabledMetrics;
  onOpenAddModal: () => void;
  onOpenSettings: () => void;
}

const PERIOD_OPTIONS: { value: TimePeriod; label: string; description: string }[] = [
  { value: '1W', label: '一週', description: '近一週' },
  { value: '1M', label: '一月', description: '近一月' },
  { value: '1Y', label: '一年', description: '近一年' },
];

const GREEN_LINE_COLOR = '#16A34A';
const GREEN_BAND_FILL = 'rgba(22, 163, 74, 0.055)';

export function TrendsPage({
  records,
  age,
  defaultHeightCm,
  enabledMetrics,
  onOpenAddModal,
  onOpenSettings,
}: TrendsPageProps) {
  const [period, setPeriod] = useState<TimePeriod>('1W');
  const [bodyMetricMode, setBodyMetricMode] = useState<'weight' | 'bmi'>('weight');

  const periodRecords = filterRecordsByPeriod(records, period, new Date());
  const stats = computePeriodStats(periodRecords);
  const points = buildTrendPoints(periodRecords, period);

  const effectiveAge = enabledMetrics.age ? age : null;
  const bpRef = getAgeBpReferenceRange(effectiveAge);
  const hrRef = getAgeHrReferenceRange(effectiveAge);
  const bmiRef = getBmiReferenceRange(effectiveAge);

  const effectiveHeight = enabledMetrics.height
    ? defaultHeightCm > 0
      ? defaultHeightCm
      : records.find((r) => typeof r.heightCm === 'number')?.heightCm ?? null
    : null;
  const weightRef = getWeightReferenceRange(effectiveHeight, effectiveAge);

  const periodMeta = PERIOD_OPTIONS.find((p) => p.value === period)!;
  const hasAnyChartMetric = enabledMetrics.bp || enabledMetrics.heartRate || enabledMetrics.weight;
  const activeBodyMode: 'weight' | 'bmi' = enabledMetrics.height ? bodyMetricMode : 'weight';

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">健康數據趨勢圖表</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {periodMeta.description} · 共{' '}
            <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-100">{stats.count}</span> 筆量測紀錄
            {period === '1Y' && periodRecords.length > 45 ? '（圖表已依月份彙整平均值）' : ''}
          </p>
        </div>

        <div
          role="group"
          aria-label="選擇趨勢時間區間"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start md:self-auto"
        >
          {PERIOD_OPTIONS.map((opt) => {
            const active = period === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setPeriod(opt.value)}
                className={`min-h-[40px] px-5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {!hasAnyChartMetric ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">未勾選任何圖表顯示項目</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            請至「設定」勾選收縮壓／舒張壓、心率或體重，即可檢視對應的趨勢圖表。
          </p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="mt-5 h-11 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors"
          >
            前往設定
          </button>
        </div>
      ) : stats.count === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {periodMeta.description}內尚無身體數據紀錄
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            新增日常量測紀錄後，系統會自動繪製已勾選項目的趨勢圖表。
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-5 h-11 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors"
          >
            新增身體數據紀錄
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. 收縮壓 */}
          {enabledMetrics.bp && (
            <TrendLineChart
              title={`${periodMeta.label}收縮壓趨勢`}
              points={points}
              series={[{ key: 'systolic', name: '收縮壓', unit: 'mmHg', color: '#E11D48' }]}
              summaryStat={{
                averageLabel: `${periodMeta.label}平均`,
                averageValue: stats.systolic ? String(stats.systolic.avg) : '--',
                unit: 'mmHg',
                rangeText: stats.systolic
                  ? `區間 ${stats.systolic.min}–${stats.systolic.max}`
                  : '無紀錄',
              }}
              referenceBands={[
                {
                  min: bpRef.sysMin,
                  max: bpRef.sysMax,
                  label: `收縮正常 ${bpRef.sysMin}–${bpRef.sysMax}`,
                  fill: GREEN_BAND_FILL,
                },
              ]}
              referenceLines={[
                {
                  value: bpRef.sysMax,
                  label: `上限 ${bpRef.sysMax}`,
                  color: GREEN_LINE_COLOR,
                  align: 'right',
                  labelPosition: 'above',
                },
                {
                  value: bpRef.sysMin,
                  label: `下限 ${bpRef.sysMin}`,
                  color: GREEN_LINE_COLOR,
                  align: 'right',
                  labelPosition: 'below',
                },
              ]}
              referenceSummary={
                enabledMetrics.age
                  ? `${bpRef.ageLabel}正常範圍 ${bpRef.sysMin}–${bpRef.sysMax} mmHg`
                  : `正常範圍 ${bpRef.sysMin}–${bpRef.sysMax} mmHg`
              }
              decimals={0}
            />
          )}

          {/* 2. 舒張壓 */}
          {enabledMetrics.bp && (
            <TrendLineChart
              title={`${periodMeta.label}舒張壓趨勢`}
              points={points}
              series={[{ key: 'diastolic', name: '舒張壓', unit: 'mmHg', color: '#2563EB' }]}
              summaryStat={{
                averageLabel: `${periodMeta.label}平均`,
                averageValue: stats.diastolic ? String(stats.diastolic.avg) : '--',
                unit: 'mmHg',
                rangeText: stats.diastolic
                  ? `區間 ${stats.diastolic.min}–${stats.diastolic.max}`
                  : '無紀錄',
              }}
              referenceBands={[
                {
                  min: bpRef.diaMin,
                  max: bpRef.diaMax,
                  label: `舒張正常 ${bpRef.diaMin}–${bpRef.diaMax}`,
                  fill: GREEN_BAND_FILL,
                },
              ]}
              referenceLines={[
                {
                  value: bpRef.diaMax,
                  label: `上限 ${bpRef.diaMax}`,
                  color: GREEN_LINE_COLOR,
                  align: 'right',
                  labelPosition: 'above',
                },
                {
                  value: bpRef.diaMin,
                  label: `下限 ${bpRef.diaMin}`,
                  color: GREEN_LINE_COLOR,
                  align: 'right',
                  labelPosition: 'below',
                },
              ]}
              referenceSummary={
                enabledMetrics.age
                  ? `${bpRef.ageLabel}正常範圍 ${bpRef.diaMin}–${bpRef.diaMax} mmHg`
                  : `正常範圍 ${bpRef.diaMin}–${bpRef.diaMax} mmHg`
              }
              decimals={0}
            />
          )}

          {/* 3. 心率 */}
          {enabledMetrics.heartRate && (
            <TrendLineChart
              title={`${periodMeta.label}心率趨勢`}
              points={points}
              series={[{ key: 'heartRate', name: '心率', unit: 'bpm', color: '#D97706' }]}
              summaryStat={{
                averageLabel: `${periodMeta.label}平均`,
                averageValue: stats.heartRate ? String(stats.heartRate.avg) : '--',
                unit: 'bpm',
                rangeText: stats.heartRate
                  ? `區間 ${stats.heartRate.min}–${stats.heartRate.max}`
                  : '無紀錄',
              }}
              referenceBands={[
                {
                  min: hrRef.min,
                  max: hrRef.max,
                  label: `心率正常 ${hrRef.min}–${hrRef.max}`,
                  fill: GREEN_BAND_FILL,
                },
              ]}
              referenceLines={[
                {
                  value: hrRef.max,
                  label: `上限 ${hrRef.max}`,
                  color: GREEN_LINE_COLOR,
                  align: 'right',
                  labelPosition: 'above',
                },
                {
                  value: hrRef.min,
                  label: `下限 ${hrRef.min}`,
                  color: GREEN_LINE_COLOR,
                  align: 'right',
                  labelPosition: 'below',
                },
              ]}
              referenceSummary={
                enabledMetrics.age
                  ? `${hrRef.ageLabel}正常範圍 ${hrRef.min}–${hrRef.max} bpm`
                  : `正常範圍 ${hrRef.min}–${hrRef.max} bpm`
              }
              decimals={0}
            />
          )}

          {/* 4. 體重 / BMI 切換圖表 */}
          {enabledMetrics.weight && (
            <TrendLineChart
              title={
                activeBodyMode === 'weight'
                  ? `${periodMeta.label}體重趨勢`
                  : `${periodMeta.label} BMI 趨勢`
              }
              points={points}
              series={
                activeBodyMode === 'weight'
                  ? [{ key: 'weightKg', name: '體重', unit: 'kg', color: '#7C3AED' }]
                  : [{ key: 'bmi', name: 'BMI', unit: '', color: '#0284C7' }]
              }
              summaryStat={
                activeBodyMode === 'weight'
                  ? {
                      averageLabel: `${periodMeta.label}平均`,
                      averageValue: stats.weightKg ? stats.weightKg.avg.toFixed(1) : '--',
                      unit: 'kg',
                      rangeText: stats.weightKg
                        ? `區間 ${stats.weightKg.min.toFixed(1)}–${stats.weightKg.max.toFixed(1)}`
                        : '無紀錄',
                    }
                  : {
                      averageLabel: `${periodMeta.label}平均`,
                      averageValue: stats.bmi ? stats.bmi.avg.toFixed(1) : '--',
                      unit: '',
                      rangeText: stats.bmi
                        ? `區間 ${stats.bmi.min.toFixed(1)}–${stats.bmi.max.toFixed(1)}`
                        : '無紀錄',
                    }
              }
              referenceBands={
                activeBodyMode === 'weight'
                  ? weightRef
                    ? [
                        {
                          min: weightRef.min,
                          max: weightRef.max,
                          label: `${weightRef.label} ${weightRef.min}–${weightRef.max}`,
                          fill: GREEN_BAND_FILL,
                        },
                      ]
                    : undefined
                  : [
                      {
                        min: bmiRef.min,
                        max: bmiRef.max,
                        label: `BMI 正常 ${bmiRef.min.toFixed(1)}–${bmiRef.max.toFixed(1)}`,
                        fill: GREEN_BAND_FILL,
                      },
                    ]
              }
              referenceLines={
                activeBodyMode === 'weight'
                  ? weightRef
                    ? [
                        {
                          value: weightRef.max,
                          label: `上限 ${weightRef.max.toFixed(1)}`,
                          color: GREEN_LINE_COLOR,
                          align: 'right',
                          labelPosition: 'above',
                        },
                        {
                          value: weightRef.min,
                          label: `下限 ${weightRef.min.toFixed(1)}`,
                          color: GREEN_LINE_COLOR,
                          align: 'right',
                          labelPosition: 'below',
                        },
                      ]
                    : undefined
                  : [
                      {
                        value: bmiRef.max,
                        label: `上限 ${bmiRef.max.toFixed(1)}`,
                        color: GREEN_LINE_COLOR,
                        align: 'right',
                        labelPosition: 'above',
                      },
                      {
                        value: bmiRef.min,
                        label: `下限 ${bmiRef.min.toFixed(1)}`,
                        color: GREEN_LINE_COLOR,
                        align: 'right',
                        labelPosition: 'below',
                      },
                    ]
              }
              referenceSummary={
                activeBodyMode === 'weight'
                  ? weightRef
                    ? `${weightRef.label} ${weightRef.min.toFixed(1)}–${weightRef.max.toFixed(1)} kg`
                    : undefined
                  : enabledMetrics.age
                  ? `${bmiRef.ageLabel}正常範圍 ${bmiRef.min.toFixed(1)}–${bmiRef.max.toFixed(1)}`
                  : `正常範圍 ${bmiRef.min.toFixed(1)}–${bmiRef.max.toFixed(1)}`
              }
              decimals={1}
              headerAction={
                enabledMetrics.height ? (
                  <div
                    role="group"
                    aria-label="切換體重或 BMI 圖表"
                    className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg"
                  >
                    <button
                      type="button"
                      aria-pressed={activeBodyMode === 'weight'}
                      onClick={() => setBodyMetricMode('weight')}
                      className={`h-7 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        activeBodyMode === 'weight'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      體重
                    </button>
                    <button
                      type="button"
                      aria-pressed={activeBodyMode === 'bmi'}
                      onClick={() => setBodyMetricMode('bmi')}
                      className={`h-7 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        activeBodyMode === 'bmi'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      BMI
                    </button>
                  </div>
                ) : undefined
              }
            />
          )}
        </div>
      )}
    </div>
  );
}
