import { ChangeEvent, useRef, useState } from 'react';
import { Download, Moon, Sun, Upload } from 'lucide-react';
import {
  EnabledMetrics,
  Gender,
  HealthRecord,
  MeasurementArm,
  ThemeMode,
  parseRecordsFromCsv,
  recordsToCsv,
} from '../utils/healthMetrics';
import { AppSettings } from '../utils/storage';

interface SettingsPageProps {
  settings: AppSettings;
  records: HealthRecord[];
  onUpdateSettings: (next: AppSettings) => void;
  onImportRecords: (
    imported: Omit<HealthRecord, 'id'>[]
  ) => { addedCount: number; duplicateCount: number };
  onClearAll: () => void;
}

const METRIC_OPTIONS: { key: keyof EnabledMetrics; label: string }[] = [
  { key: 'bp', label: '收縮壓 / 舒張壓' },
  { key: 'heartRate', label: '心率' },
  { key: 'weight', label: '體重' },
  { key: 'age', label: '年齡' },
  { key: 'height', label: '身高' },
];

export function SettingsPage({
  settings,
  records,
  onUpdateSettings,
  onImportRecords,
  onClearAll,
}: SettingsPageProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleThemeChange = (theme: ThemeMode) => {
    onUpdateSettings({ ...settings, theme });
  };

  const handleGenderChange = (gender: Gender) => {
    onUpdateSettings({ ...settings, gender });
  };

  const handleArmChange = (arm: MeasurementArm) => {
    onUpdateSettings({ ...settings, defaultArm: arm });
  };

  const handleToggleMetric = (key: keyof EnabledMetrics) => {
    onUpdateSettings({
      ...settings,
      enabledMetrics: {
        ...settings.enabledMetrics,
        [key]: !settings.enabledMetrics[key],
      },
    });
  };

  const handleToggleAlertChannel = (
    target: 'measurementAlert' | 'medicationAlert',
    channel: 'notification' | 'popup'
  ) => {
    const nextValue = !settings[target][channel];
    if (
      channel === 'notification' &&
      nextValue &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default'
    ) {
      try {
        void Notification.requestPermission().catch(() => {});
      } catch {
        // Ignore notification permission errors in restricted contexts
      }
    }
    onUpdateSettings({
      ...settings,
      [target]: {
        ...settings[target],
        [channel]: nextValue,
      },
    });
  };

  const handleExportCsv = () => {
    const csv = recordsToCsv(records);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pulselog-records-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportCsvFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const { records: parsed, skippedRows } = parseRecordsFromCsv(text);

      if (parsed.length === 0) {
        setImportFeedback({
          tone: 'error',
          message: '找不到可匯入的有效紀錄，請確認為本系統匯出或格式正確的 CSV 檔案。',
        });
        return;
      }

      const { addedCount, duplicateCount } = onImportRecords(parsed);
      if (addedCount === 0) {
        setImportFeedback({
          tone: 'success',
          message: `未新增紀錄（檔案中 ${duplicateCount} 筆資料已存在${skippedRows > 0 ? `，略過 ${skippedRows} 筆無效資料` : ''}）。`,
        });
      } else {
        const extras: string[] = [];
        if (duplicateCount > 0) extras.push(`略過 ${duplicateCount} 筆重複`);
        if (skippedRows > 0) extras.push(`略過 ${skippedRows} 筆無效`);
        setImportFeedback({
          tone: 'success',
          message: `已成功匯入 ${addedCount} 筆記錄資料${extras.length > 0 ? `（${extras.join('、')}）` : ''}。`,
        });
      }
    } catch {
      setImportFeedback({
        tone: 'error',
        message: '讀取檔案失敗，請重試。',
      });
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">偏好與資料設定</h1>
      </div>

      {/* Recording & Appearance Defaults */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        {/* Appearance Theme Row */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">外觀</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">切換淺色或深色介面顯示模式</p>
          </div>
          <div
            role="group"
            aria-label="外觀"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start sm:self-auto"
          >
            <button
              type="button"
              aria-pressed={settings.theme === 'light'}
              onClick={() => handleThemeChange('light')}
              className={`h-9 px-4 rounded-md text-sm font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                settings.theme === 'light'
                  ? 'bg-white dark:bg-slate-700 text-teal-800 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>淺色</span>
            </button>
            <button
              type="button"
              aria-pressed={settings.theme === 'dark'}
              onClick={() => handleThemeChange('dark')}
              className={`h-9 px-4 rounded-md text-sm font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                settings.theme === 'dark'
                  ? 'bg-white dark:bg-slate-700 text-teal-800 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>深色</span>
            </button>
          </div>
        </div>

        {/* Gender Row (above measurement arm) */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">性別</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">（預設男性）</p>
          </div>
          <div
            role="group"
            aria-label="性別"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start sm:self-auto"
          >
            <button
              type="button"
              aria-pressed={settings.gender === 'male'}
              onClick={() => handleGenderChange('male')}
              className={`h-9 px-4 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                settings.gender === 'male'
                  ? 'bg-white dark:bg-slate-700 text-teal-800 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              男性
            </button>
            <button
              type="button"
              aria-pressed={settings.gender === 'female'}
              onClick={() => handleGenderChange('female')}
              className={`h-9 px-4 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                settings.gender === 'female'
                  ? 'bg-white dark:bg-slate-700 text-teal-800 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              女性
            </button>
          </div>
        </div>

        {/* Default Measurement Arm Row */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">預設量測部位</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">（預設左手）</p>
          </div>
          <div
            role="group"
            aria-label="預設量測部位"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start sm:self-auto"
          >
            <button
              type="button"
              aria-pressed={settings.defaultArm === 'left'}
              onClick={() => handleArmChange('left')}
              className={`h-9 px-4 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                settings.defaultArm === 'left'
                  ? 'bg-white dark:bg-slate-700 text-teal-800 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              左手
            </button>
            <button
              type="button"
              aria-pressed={settings.defaultArm === 'right'}
              onClick={() => handleArmChange('right')}
              className={`h-9 px-4 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                settings.defaultArm === 'right'
                  ? 'bg-white dark:bg-slate-700 text-teal-800 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              右手
            </button>
          </div>
        </div>

        {/* Visible Metrics Checkboxes Form */}
        <form onSubmit={(e) => e.preventDefault()} className="p-5 sm:p-6 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">顯示項目</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              勾選欲於首頁、數據與圖表顯示的項目，未勾選的項目將會隱藏
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
            {METRIC_OPTIONS.map((opt) => {
              const checked = settings.enabledMetrics[opt.key];
              return (
                <label
                  key={opt.key}
                  className={`flex items-center gap-2.5 h-11 px-3.5 rounded-lg border text-sm font-medium cursor-pointer transition-colors select-none ${
                    checked
                      ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleMetric(opt.key)}
                    className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 accent-teal-700 focus:ring-teal-600"
                  />
                  <span className="whitespace-nowrap">{opt.label}</span>
                </label>
              );
            })}
          </div>
        </form>
      </section>

      {/* Reminder Alert Delivery Settings */}
      <section
        aria-label="提醒方式設定"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800"
      >
        {/* Measurement Reminder Mode */}
        <div className="p-5 sm:p-6 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">量測提醒方式</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              勾選量測時間到時要接收通知或顯示彈出視窗（螢幕未開啟時僅跳出通知）
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            {(
              [
                { key: 'notification', label: '通知' },
                { key: 'popup', label: '彈出視窗' },
              ] as const
            ).map((opt) => {
              const checked = settings.measurementAlert[opt.key];
              return (
                <label
                  key={opt.key}
                  className={`flex items-center gap-2.5 h-11 px-3.5 rounded-lg border text-sm font-medium cursor-pointer transition-colors select-none ${
                    checked
                      ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleAlertChannel('measurementAlert', opt.key)}
                    aria-label={`量測提醒${opt.label}`}
                    className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 accent-teal-700 focus:ring-teal-600"
                  />
                  <span className="whitespace-nowrap">{opt.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Medication Reminder Mode */}
        <div className="p-5 sm:p-6 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">吃藥提醒方式</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              勾選用藥時間到時要接收通知或顯示彈出視窗（螢幕未開啟時會跳出通知並顯示彈窗）
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            {(
              [
                { key: 'notification', label: '通知' },
                { key: 'popup', label: '彈出視窗' },
              ] as const
            ).map((opt) => {
              const checked = settings.medicationAlert[opt.key];
              return (
                <label
                  key={opt.key}
                  className={`flex items-center gap-2.5 h-11 px-3.5 rounded-lg border text-sm font-medium cursor-pointer transition-colors select-none ${
                    checked
                      ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleAlertChannel('medicationAlert', opt.key)}
                    aria-label={`吃藥提醒${opt.label}`}
                    className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 accent-teal-700 focus:ring-teal-600"
                  />
                  <span className="whitespace-nowrap">{opt.label}</span>
                </label>
              );
            })}
          </div>
        </div>
      </section>

      {/* Data Backup & Reset */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">匯出紀錄資料</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              目前共保存 <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">{records.length}</span> 筆身體數據，可下載為 CSV 檔案備份
            </p>
          </div>
          <button
            type="button"
            disabled={records.length === 0}
            onClick={handleExportCsv}
            className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>匯出 CSV</span>
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">匯入記錄資料</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              選取 CSV 檔案將歷史數據匯入並合併至現有紀錄（自動略過重複資料）
            </p>
            {importFeedback && (
              <p
                role="status"
                className={`text-xs mt-1.5 font-medium ${
                  importFeedback.tone === 'error'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-teal-700 dark:text-teal-400'
                }`}
              >
                {importFeedback.message}
              </p>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImportCsvFile}
            className="hidden"
            aria-label="選擇要匯入的 CSV 檔案"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>匯入 CSV</span>
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">清空全部紀錄</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">清除所有已儲存的身體數據紀錄</p>
          </div>

          {!confirmClear ? (
            <button
              type="button"
              disabled={records.length === 0}
              onClick={() => setConfirmClear(true)}
              className="h-10 px-4 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 text-sm font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
            >
              清空紀錄
            </button>
          ) : (
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="h-9 px-3.5 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700"
              >
                確認清空
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
