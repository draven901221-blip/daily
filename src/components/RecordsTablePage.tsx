import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Search, Trash2, X } from 'lucide-react';
import {
  EnabledMetrics,
  HealthRecord,
  calculateBmi,
  classifyBloodPressure,
  classifyBmi,
  classifyHeartRate,
  filterRecordsByDateQuery,
  filterRecordsLastMonth,
  formatArmLabel,
  formatDisplayDateTime,
} from '../utils/healthMetrics';
import { StatusLabel } from './StatusLabel';

interface RecordsTablePageProps {
  records: HealthRecord[];
  enabledMetrics: EnabledMetrics;
  onEditRecord: (record: HealthRecord) => void;
  onDeleteRecord: (id: string) => void;
  onGoHome: () => void;
}

export function RecordsTablePage({
  records,
  enabledMetrics,
  onEditRecord,
  onDeleteRecord,
  onGoHome,
}: RecordsTablePageProps) {
  const [dateQuery, setDateQuery] = useState('');
  const stripRef = useRef<HTMLDivElement | null>(null);

  const monthlyRecords = useMemo(() => filterRecordsLastMonth(records), [records]);

  const visibleRecords = useMemo(
    () => filterRecordsByDateQuery(monthlyRecords, dateQuery),
    [monthlyRecords, dateQuery]
  );

  const scrollStrip = (direction: 'newer' | 'older') => {
    const el = stripRef.current;
    if (!el) return;
    const step = Math.max(320, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction === 'older' ? step : -step,
      behavior: 'smooth',
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Row with Top-Right Date Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div />

        {/* Top-Right Controls: Calendar date search */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <div className="flex items-center h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 transition-colors focus-within:ring-2 focus-within:ring-teal-600/20 focus-within:border-teal-600 w-56 sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 dark:text-slate-500 mr-2 shrink-0 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="records-date-search" className="sr-only">
              依日期查詢紀錄
            </label>
            <input
              id="records-date-search"
              type="date"
              value={dateQuery}
              onChange={(e) => setDateQuery(e.target.value)}
              className="flex-1 min-w-0 bg-transparent text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            {dateQuery && (
              <>
                <span aria-hidden="true" className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-2 shrink-0" />
                <button
                  type="button"
                  onClick={() => setDateQuery('')}
                  aria-label="清除日期查詢"
                  className="p-1 rounded text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {monthlyRecords.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">近一個月尚無身體數據紀錄</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
            請先至首頁輸入您的日常身體數據，儲存後即可於此處瀏覽最近一個月的紀錄。
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-6 h-11 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors"
          >
            前往首頁新增紀錄
          </button>
        </section>
      ) : visibleRecords.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            找不到「{dateQuery.replace(/-/g, '/')}」的紀錄
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            請透過上方日曆選擇其他日期，或顯示近一個月全部紀錄。
          </p>
          <button
            type="button"
            onClick={() => setDateQuery('')}
            className="mt-4 h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            顯示全部紀錄
          </button>
        </section>
      ) : (
        <div className="space-y-4">
          {/* Timeline Scroll Controls */}
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>數據</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollStrip('newer')}
                aria-label="向右滑動查看較新紀錄"
                className="h-8 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>較新</span>
              </button>
              <button
                type="button"
                onClick={() => scrollStrip('older')}
                aria-label="向左滑動查看較早紀錄"
                className="h-8 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>較早</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Horizontal Swipeable Timeline Strip (Newest on left -> swipe left for older) */}
          <div
            ref={stripRef}
            data-testid="records-swipe-strip"
            tabIndex={0}
            aria-label="身體數據紀錄時間軸，由新到舊排列，可向左滑動檢視較早紀錄"
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 scroll-smooth focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 rounded-xl"
          >
            {visibleRecords.map((rec, index) => {
              const dt = formatDisplayDateTime(rec.recordedAt);
              const bp =
                enabledMetrics.bp && rec.systolic !== null && rec.diastolic !== null
                  ? classifyBloodPressure(rec.systolic, rec.diastolic)
                  : null;
              const hr =
                enabledMetrics.heartRate && rec.heartRate !== null
                  ? classifyHeartRate(rec.heartRate)
                  : null;
              const bmiVal =
                enabledMetrics.height &&
                enabledMetrics.weight &&
                rec.heightCm !== null &&
                rec.weightKg !== null
                  ? calculateBmi(rec.heightCm, rec.weightKg)
                  : null;
              const bmiStatus = bmiVal && bmiVal > 0 ? classifyBmi(bmiVal) : null;

              return (
                <article
                  key={rec.id}
                  className="snap-start shrink-0 w-[calc(100%-1.5rem)] sm:w-[360px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between"
                >
                  <div>
                    {/* Card Top Metadata (Zero-pill discipline) */}
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {dt.date} {dt.time}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="whitespace-nowrap">{formatArmLabel(rec.arm)}</span>
                          {index === 0 && !dateQuery && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-teal-700 dark:text-teal-400 font-medium whitespace-nowrap">最新</span>
                            </>
                          )}
                        </div>
                        {bp && (
                          <div className="mt-1.5">
                            <StatusLabel
                              label={bp.label === '正常' || bp.label === '偏低' ? `血壓${bp.label}` : bp.label}
                              tone={bp.tone}
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditRecord(rec)}
                          aria-label={`修改 ${dt.date} ${dt.time} 的紀錄`}
                          className="h-8 px-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>修改</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(rec.id)}
                          aria-label={`刪除 ${dt.date} ${dt.time} 的紀錄`}
                          className="h-8 w-8 rounded-md border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 inline-flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <dl className="mt-4 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                      <div className="py-2.5 flex items-center justify-between">
                        <dt className="text-slate-500 dark:text-slate-400">量測部位</dt>
                        <dd className="font-medium text-slate-900 dark:text-slate-100">{formatArmLabel(rec.arm)}</dd>
                      </div>

                      {enabledMetrics.bp && (
                        <div className="py-2.5 flex items-center justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">收縮壓 / 舒張壓</dt>
                          <dd className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                            {rec.systolic !== null || rec.diastolic !== null ? (
                              <>
                                {rec.systolic ?? '--'} / {rec.diastolic ?? '--'}{' '}
                                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">mmHg</span>
                              </>
                            ) : (
                              '--'
                            )}
                          </dd>
                        </div>
                      )}

                      {enabledMetrics.heartRate && (
                        <div className="py-2.5 flex items-center justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">心率</dt>
                          <dd className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                            {rec.heartRate !== null && hr ? (
                              <>
                                {rec.heartRate}{' '}
                                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                                  bpm · {hr.label}
                                </span>
                              </>
                            ) : (
                              '--'
                            )}
                          </dd>
                        </div>
                      )}

                      {enabledMetrics.height && (
                        <div className="py-2.5 flex items-center justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">身高</dt>
                          <dd className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                            {rec.heightCm !== null ? (
                              <>
                                {rec.heightCm}{' '}
                                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">cm</span>
                              </>
                            ) : (
                              '--'
                            )}
                          </dd>
                        </div>
                      )}

                      {enabledMetrics.weight && (
                        <div className="py-2.5 flex items-center justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">體重</dt>
                          <dd className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                            {rec.weightKg !== null ? (
                              <>
                                {rec.weightKg.toFixed(1)}{' '}
                                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">kg</span>
                              </>
                            ) : (
                              '--'
                            )}
                          </dd>
                        </div>
                      )}

                      {enabledMetrics.height && enabledMetrics.weight && (
                        <div className="py-2.5 flex items-center justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">BMI 評估</dt>
                          <dd className="font-mono-tabular text-slate-900 dark:text-slate-100">
                            {bmiVal !== null && bmiStatus ? (
                              <>
                                {bmiVal.toFixed(1)}{' '}
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  ({bmiStatus.label === '健康體位' ? '健康' : bmiStatus.label})
                                </span>
                              </>
                            ) : (
                              '--'
                            )}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
