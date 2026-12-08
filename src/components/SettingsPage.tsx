import { useState } from 'react';
import { Download, Moon, RotateCcw, Sun } from 'lucide-react';
import {
  EnabledMetrics,
  Gender,
  HealthRecord,
  MeasurementArm,
  ThemeMode,
  recordsToCsv,
} from '../utils/healthMetrics';
import { AppSettings } from '../utils/storage';

interface SettingsPageProps {
  settings: AppSettings;
  records: HealthRecord[];
  onUpdateSettings: (next: AppSettings) => void;
  onRestoreSeed: () => void;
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
  onRestoreSeed,
  onClearAll,
}: SettingsPageProps) {
  const [confirmClear, setConfirmClear] = useState(false);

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

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">偏好與資料設定</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">管理外觀主題、性別、預設量測部位、顯示項目與個人紀錄資料備份</p>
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
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">還原範例測試數據</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">載入過去一年共 35 筆示範數據，方便檢視一週、一月、一年曲線</p>
          </div>
          <button
            type="button"
            onClick={onRestoreSeed}
            className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>載入範例數據</span>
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
