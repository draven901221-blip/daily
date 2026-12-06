import { useEffect, useRef, useState } from 'react';
import { ClipboardList, FilePlus2, LineChart, Menu, Settings, X } from 'lucide-react';
import { EntryForm } from './components/EntryForm';
import { HomeRecordPage } from './components/HomeRecordPage';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RecordsTablePage } from './components/RecordsTablePage';
import { SettingsPage } from './components/SettingsPage';
import { TrendsPage } from './components/TrendsPage';
import { HealthRecord, computeEffectiveAge, sortRecordsDesc } from './utils/healthMetrics';
import {
  AppSettings,
  loadAppSettings,
  loadStoredRecords,
  resetToSeedRecords,
  saveAppSettings,
  saveStoredRecords,
} from './utils/storage';

type PageTab = 'home' | 'records' | 'trends' | 'settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<PageTab>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [records, setRecords] = useState<HealthRecord[]>(() => loadStoredRecords());
  const [settings, setSettings] = useState<AppSettings>(() => loadAppSettings());
  const [editingRecord, setEditingRecord] = useState<HealthRecord | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    saveStoredRecords(records);
  }, [records]);

  useEffect(() => {
    saveAppSettings(settings);
  }, [settings]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (editingRecord && !dialog.open) {
      dialog.showModal();
    } else if (!editingRecord && dialog.open) {
      dialog.close();
    }
  }, [editingRecord]);

  const handleNavigate = (tab: PageTab) => {
    setActiveTab(tab);
    setMenuOpen(false);
  };

  const handleSaveRecord = (data: Omit<HealthRecord, 'id'>, existingId?: string) => {
    if (existingId) {
      setRecords((prev) =>
        sortRecordsDesc(prev.map((r) => (r.id === existingId ? { ...data, id: existingId } : r)))
      );
      setEditingRecord(null);
    } else {
      const newRecord: HealthRecord = {
        ...data,
        id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      setRecords((prev) => sortRecordsDesc([newRecord, ...prev]));
    }
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const handleClearAll = () => {
    setRecords([]);
  };

  const handleRestoreSeed = () => {
    setRecords(resetToSeedRecords());
  };

  const defaultHeight = settings.defaultHeightCm;

  const menuItems: { id: PageTab; label: string; icon: typeof FilePlus2 }[] = [
    { id: 'home', label: '首頁', icon: FilePlus2 },
    { id: 'records', label: '數據', icon: ClipboardList },
    { id: 'trends', label: '圖表', icon: LineChart },
    { id: 'settings', label: '設定', icon: Settings },
  ];

  const currentTabTitle = menuItems.find((item) => item.id === activeTab)?.label ?? '首頁';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Header with Top-Left Pop-Out Menu */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 relative">
          {/* Top-Left: Pop-out Menu Button + Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="開啟功能選單"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="h-10 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              {menuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="text-sm font-medium">選單</span>
            </button>

            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('home');
              }}
              className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              日誌
            </a>
          </div>

          {/* Right: Install App Button (when installable / mobile) + Current Section */}
          <div className="flex items-center gap-3">
            <PWAInstallButton />
            <div className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
              {currentTabTitle}
            </div>
          </div>

          {/* Top-Left Pop-Out Menu Dropdown */}
          {menuOpen && (
            <>
              <div
                aria-hidden="true"
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 z-40 bg-slate-900/15"
              />
              <nav
                role="menu"
                aria-label="左上角功能選單"
                className="absolute left-4 sm:left-6 top-[calc(100%+6px)] z-50 w-48 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 space-y-1"
              >
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3 transition-colors ${
                        isActive
                          ? 'bg-teal-50 text-teal-900'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-teal-700' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium leading-tight">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 md:py-10">
        {activeTab === 'home' && (
          <HomeRecordPage
            defaultArm={settings.defaultArm}
            defaultHeightCm={defaultHeight}
            ageBase={settings.ageBase}
            ageBaseYear={settings.ageBaseYear}
            enabledMetrics={settings.enabledMetrics}
            onUpdateBasicData={(next) =>
              setSettings((prev) => ({
                ...prev,
                ageBase: next.ageBase,
                ageBaseYear: next.ageBaseYear,
                defaultHeightCm: next.defaultHeightCm,
              }))
            }
            onSaveRecord={handleSaveRecord}
          />
        )}

        {activeTab === 'records' && (
          <RecordsTablePage
            records={records}
            enabledMetrics={settings.enabledMetrics}
            onEditRecord={(rec) => setEditingRecord(rec)}
            onDeleteRecord={handleDeleteRecord}
            onGoHome={() => handleNavigate('home')}
          />
        )}

        {activeTab === 'trends' && (
          <TrendsPage
            records={records}
            age={computeEffectiveAge(settings.ageBase, settings.ageBaseYear)}
            defaultHeightCm={defaultHeight}
            enabledMetrics={settings.enabledMetrics}
            onOpenAddModal={() => handleNavigate('home')}
            onOpenSettings={() => handleNavigate('settings')}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            settings={settings}
            records={records}
            onUpdateSettings={setSettings}
            onRestoreSeed={handleRestoreSeed}
            onClearAll={handleClearAll}
          />
        )}
      </main>

      {/* Accessible Edit Modal Dialog (Triggered from Records Table Edit Mode) */}
      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setEditingRecord(null);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            setEditingRecord(null);
          }
        }}
        aria-labelledby="edit-record-dialog-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-0 shadow-xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-xs"
      >
        {editingRecord && (
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-100">
              <div>
                <h2 id="edit-record-dialog-title" className="text-lg font-semibold text-slate-900">
                  修改身體數據紀錄
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  更新日期時間、量測部位、收縮壓、舒張壓、心率、身高與體重
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                aria-label="關閉編輯視窗"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <EntryForm
              initialRecord={editingRecord}
              defaultArm={settings.defaultArm}
              defaultHeightCm={defaultHeight}
              enabledMetrics={settings.enabledMetrics}
              onSubmit={handleSaveRecord}
              onCancel={() => setEditingRecord(null)}
              submitLabel="儲存修改"
            />
          </div>
        )}
      </dialog>
      <OfflineIndicator />
    </div>
  );
}
