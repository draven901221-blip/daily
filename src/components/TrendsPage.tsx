import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search, X } from 'lucide-react';
import {
  EnabledMetrics,
  HealthRecord,
  PeriodSelection,
  TimePeriod,
  buildTrendPoints,
  computePeriodStats,
  filterRecordsByRange,
  getAgeBpReferenceRange,
  getAgeHrReferenceRange,
  getBmiReferenceRange,
  getSelectableYears,
  getWeightReferenceRange,
  resolvePeriodRange,
  stepPeriodSelection,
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
  const [selection, setSelection] = useState<PeriodSelection>({ kind: 'latest' });
  const [bodyMetricMode, setBodyMetricMode] = useState<'weight' | 'bmi'>('weight');

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const currentMonthIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const resolvedRange = resolvePeriodRange(period, selection, now);
  const periodRecords = filterRecordsByRange(records, resolvedRange.startMs, resolvedRange.endMs);
  const stats = computePeriodStats(periodRecords);
  const points = buildTrendPoints(periodRecords, period);

  const selectableYears = useMemo(() => getSelectableYears(records, now), [records, now.getFullYear()]);

  const handlePeriodChange = (nextPeriod: TimePeriod) => {
    setPeriod(nextPeriod);
    setSelection({ kind: 'latest' });
  };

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

  const hasAnyChartMetric = enabledMetrics.bp || enabledMetrics.heartRate || enabledMetrics.weight;
  const activeBodyMode: 'weight' | 'bmi' = enabledMetrics.height ? bodyMetricMode : 'weight';

  const prevButtonLabel = period === '1W' ? '前一週' : period === '1M' ? '前一月' : '前一年';
  const nextButtonLabel = period === '1W' ? '後一週' : period === '1M' ? '後一月' : '後一年';

  const weekSearchValue = selection.kind === 'week_date' ? selection.dateStr : '';
  const monthSearchValue =
    selection.kind === 'month'
      ? `${selection.year}-${String(selection.month).padStart(2, '0')}`
      : '';
  const yearSearchValue = selection.kind === 'year' ? String(selection.year) : 'latest';

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">健康數據趨勢圖表</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {resolvedRange.displayLabel}
            {resolvedRange.rangeSublabel ? `（${resolvedRange.rangeSublabel}）` : ''} · 共{' '}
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
                onClick={() => handlePeriodChange(opt.value)}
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

      {/* Historical Chart Search & Period Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelection((prev) => stepPeriodSelection(period, prev, 'older', now))}
            className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>{prevButtonLabel}</span>
          </button>
          <button
            type="button"
            disabled={!resolvedRange.canStepNewer}
            onClick={() => setSelection((prev) => stepPeriodSelection(period, prev, 'newer', now))}
            className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 disabled:pointer-events-none inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>{nextButtonLabel}</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {period === '1W' && (
            <div className="flex items-center h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/50 focus-within:ring-2 focus-within:ring-teal-600/20 focus-within:border-teal-600">
              <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 mr-2 shrink-0 pointer-events-none" aria-hidden="true" />
              <label htmlFor="trends-week-search" className="sr-only">
                搜尋指定日期所屬週別圖表
              </label>
              <input
                id="trends-week-search"
                type="date"
                max={todayIso}
                value={weekSearchValue}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelection(val ? { kind: 'week_date', dateStr: val } : { kind: 'latest' });
                }}
                className="bg-transparent text-xs sm:text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none"
              />
              {weekSearchValue && (
                <button
                  type="button"
                  onClick={() => setSelection({ kind: 'latest' })}
                  aria-label="清除週別搜尋"
                  className="ml-1.5 p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {period === '1M' && (
            <div className="flex items-center h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/50 focus-within:ring-2 focus-within:ring-teal-600/20 focus-within:border-teal-600">
              <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 mr-2 shrink-0 pointer-events-none" aria-hidden="true" />
              <label htmlFor="trends-month-search" className="sr-only">
                搜尋指定月份圖表
              </label>
              <input
                id="trends-month-search"
                type="month"
                max={currentMonthIso}
                value={monthSearchValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) {
                    setSelection({ kind: 'latest' });
                    return;
                  }
                  const [yStr, mStr] = val.split('-');
                  const y = Number(yStr);
                  const m = Number(mStr);
                  if (Number.isInteger(y) && Number.isInteger(m) && m >= 1 && m <= 12) {
                    setSelection({ kind: 'month', year: y, month: m });
                  }
                }}
                className="bg-transparent text-xs sm:text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none"
              />
              {monthSearchValue && (
                <button
                  type="button"
                  onClick={() => setSelection({ kind: 'latest' })}
                  aria-label="清除月份搜尋"
                  className="ml-1.5 p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {period === '1Y' && (
            <div className="flex items-center h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/50 focus-within:ring-2 focus-within:ring-teal-600/20 focus-within:border-teal-600">
              <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 mr-2 shrink-0 pointer-events-none" aria-hidden="true" />
              <label htmlFor="trends-year-search" className="sr-only">
                搜尋指定年份圖表
              </label>
              <select
                id="trends-year-search"
                value={yearSearchValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'latest') {
                    setSelection({ kind: 'latest' });
                  } else {
                    const y = Number(val);
                    if (Number.isInteger(y)) {
                      setSelection({ kind: 'year', year: y });
                    }
                  }
                }}
                className="bg-transparent text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none pr-1"
              >
                <option value="latest" className="bg-white dark:bg-slate-900">
                  近一年（預設）
                </option>
                {selectableYears.map((y) => (
                  <option key={y} value={String(y)} className="bg-white dark:bg-slate-900">
                    {y} 年
                  </option>
                ))}
              </select>
            </div>
          )}

          {!resolvedRange.isLatest && (
            <button
              type="button"
              onClick={() => setSelection({ kind: 'latest' })}
              className="h-9 px-3 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-xs sm:text-sm font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/60 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>回到最新</span>
            </button>
          )}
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
            {resolvedRange.displayLabel}內尚無身體數據紀錄
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {resolvedRange.isLatest
              ? '新增日常量測紀錄後，系統會自動繪製已勾選項目的趨勢圖表。'
              : '此期間沒有量測紀錄，您可以繼續搜尋其他時間區間，或返回最新圖表。'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {!resolvedRange.isLatest && (
              <button
                type="button"
                onClick={() => setSelection({ kind: 'latest' })}
                className="h-11 px-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                回到最新區間
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddModal}
              className="h-11 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors"
            >
              新增身體數據紀錄
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. 收縮壓 */}
          {enabledMetrics.bp && (
            <TrendLineChart
              title={`${resolvedRange.chartTitlePrefix}收縮壓趨勢`}
              points={points}
              series={[{ key: 'systolic', name: '收縮壓', unit: 'mmHg', color: '#E11D48' }]}
              summaryStat={{
                averageLabel: resolvedRange.averageLabel,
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
              title={`${resolvedRange.chartTitlePrefix}舒張壓趨勢`}
              points={points}
              series={[{ key: 'diastolic', name: '舒張壓', unit: 'mmHg', color: '#2563EB' }]}
              summaryStat={{
                averageLabel: resolvedRange.averageLabel,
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
              title={`${resolvedRange.chartTitlePrefix}心率趨勢`}
              points={points}
              series={[{ key: 'heartRate', name: '心率', unit: 'bpm', color: '#D97706' }]}
              summaryStat={{
                averageLabel: resolvedRange.averageLabel,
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
                  ? `${resolvedRange.chartTitlePrefix}體重趨勢`
                  : `${resolvedRange.chartTitlePrefix} BMI 趨勢`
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
                      averageLabel: resolvedRange.averageLabel,
                      averageValue: stats.weightKg ? stats.weightKg.avg.toFixed(1) : '--',
                      unit: 'kg',
                      rangeText: stats.weightKg
                        ? `區間 ${stats.weightKg.min.toFixed(1)}–${stats.weightKg.max.toFixed(1)}`
                        : '無紀錄',
                    }
                  : {
                      averageLabel: resolvedRange.averageLabel,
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
