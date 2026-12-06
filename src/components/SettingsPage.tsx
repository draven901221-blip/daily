import { useState } from 'react';
import { Download, RotateCcw, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  EnabledMetrics,
  Gender,
  HealthRecord,
  MeasurementArm,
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
  const [showMobileSteps, setShowMobileSteps] = useState(false);
  const { isInstallable, isInstalled, install } = usePWAInstall();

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
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">偏好與資料設定</h1>
        <p className="text-sm text-slate-500 mt-1">管理性別、預設量測部位、顯示項目與個人紀錄資料備份</p>
      </div>

      {/* Recording Defaults */}
      <section className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {/* Gender Row (above measurement arm) */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">性別</h2>
            <p className="text-xs text-slate-500 mt-0.5">（預設男性）</p>
          </div>
          <div
            role="group"
            aria-label="性別"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
          >
            <button
              type="button"
              aria-pressed={settings.gender === 'male'}
              onClick={() => handleGenderChange('male')}
              className={`h-9 px-4 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                settings.gender === 'male'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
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
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              女性
            </button>
          </div>
        </div>

        {/* Default Measurement Arm Row */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">預設量測部位</h2>
            <p className="text-xs text-slate-500 mt-0.5">（預設左手）</p>
          </div>
          <div
            role="group"
            aria-label="預設量測部位"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
          >
            <button
              type="button"
              aria-pressed={settings.defaultArm === 'left'}
              onClick={() => handleArmChange('left')}
              className={`h-9 px-4 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                settings.defaultArm === 'left'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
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
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              右手
            </button>
          </div>
        </div>

        {/* Visible Metrics Checkboxes Form */}
        <form onSubmit={(e) => e.preventDefault()} className="p-5 sm:p-6 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">顯示項目</h2>
            <p className="text-xs text-slate-500 mt-0.5">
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
                      ? 'border-teal-600 bg-teal-50/70 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleMetric(opt.key)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-700 accent-teal-700 focus:ring-teal-600"
                  />
                  <span className="whitespace-nowrap">{opt.label}</span>
                </label>
              );
            })}
          </div>
        </form>
      </section>

      {/* Android / Mobile App Installation */}
      {!isInstalled && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">安裝為 Android / 手機應用程式</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                將脈動日誌安裝至手機主畫面，可全螢幕啟動並離線記錄數據
              </p>
            </div>
            {isInstallable ? (
              <button
                type="button"
                onClick={() => {
                  void install();
                }}
                className="h-10 px-4 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
              >
                <Smartphone className="w-4 h-4" aria-hidden="true" />
                <span>立即安裝 App</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowMobileSteps((prev) => !prev)}
                className="h-10 px-4 rounded-lg border border-teal-200 bg-teal-50 text-teal-800 text-sm font-medium hover:bg-teal-100 inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
              >
                <Smartphone className="w-4 h-4" aria-hidden="true" />
                <span>{showMobileSteps ? '收起安裝步驟' : '查看安裝步驟'}</span>
              </button>
            )}
          </div>

          {showMobileSteps && !isInstallable && (
            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 space-y-1.5">
              <p className="font-medium text-slate-800">Android 手機安裝方式：</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>用手機版 Chrome 開啟本頁面網址。</li>
                <li>點擊右上角「⋮」選單，選擇「安裝應用程式」或「加到主畫面」。</li>
                <li>確認後即可在桌面與應用程式清單中直接像原生 App 一樣開啟。</li>
              </ol>
            </div>
          )}
        </section>
      )}

      {/* Data Backup & Reset */}
      <section className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">匯出紀錄資料</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              目前共保存 <span className="font-mono-tabular font-semibold text-slate-700">{records.length}</span> 筆身體數據，可下載為 CSV 檔案備份
            </p>
          </div>
          <button
            type="button"
            disabled={records.length === 0}
            onClick={handleExportCsv}
            className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>匯出 CSV</span>
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">還原範例測試數據</h2>
            <p className="text-xs text-slate-500 mt-0.5">載入過去一年共 35 筆示範數據，方便檢視一週、一月、一年曲線</p>
          </div>
          <button
            type="button"
            onClick={onRestoreSeed}
            className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>載入範例數據</span>
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">清空全部紀錄</h2>
            <p className="text-xs text-slate-500 mt-0.5">清除所有已儲存的身體數據紀錄</p>
          </div>

          {!confirmClear ? (
            <button
              type="button"
              disabled={records.length === 0}
              onClick={() => setConfirmClear(true)}
              className="h-10 px-4 rounded-lg border border-rose-200 bg-white text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
            >
              清空紀錄
            </button>
          ) : (
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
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
