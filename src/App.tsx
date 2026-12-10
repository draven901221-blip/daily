import { useEffect, useRef, useState } from 'react';
import { ClipboardList, FilePlus2, LineChart, Menu, Pill, Settings, X } from 'lucide-react';
import { EntryForm } from './components/EntryForm';
import { HomeRecordPage } from './components/HomeRecordPage';
import { ActiveMeasurementAlert, MeasurementReminderPopup } from './components/MeasurementReminderPopup';
import { ActiveMedicationAlert, MedicationReminderPopup } from './components/MedicationReminderPopup';
import { MedicationsPage } from './components/MedicationsPage';
import { RecordsTablePage } from './components/RecordsTablePage';
import { SettingsPage } from './components/SettingsPage';
import { TrendsPage } from './components/TrendsPage';
import {
  HealthRecord,
  MedicationDailyLogs,
  MedicationReminder,
  computeEffectiveAge,
  filterPendingAlertMedications,
  findDueMedications,
  getTodayDateKey,
  isMeasurementReminderDue,
  mergeImportedRecords,
  mergeMedicationsForAlert,
  resolveMeasurementAlertDispatch,
  resolveMedicationAlertDispatch,
  sortRecordsDesc,
  toggleMedicationDoseTime,
} from './utils/healthMetrics';
import {
  AppSettings,
  ReminderSettings,
  loadAppSettings,
  loadMedicationLogs,
  loadMedicationSnoozeMinutes,
  loadMedications,
  loadReminderSettings,
  loadStoredRecords,
  saveAppSettings,
  saveMedicationLogs,
  saveMedicationSnoozeMinutes,
  saveMedications,
  saveReminderSettings,
  saveStoredRecords,
} from './utils/storage';

type PageTab = 'home' | 'records' | 'trends' | 'medications' | 'settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<PageTab>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [records, setRecords] = useState<HealthRecord[]>(() => loadStoredRecords());
  const [settings, setSettings] = useState<AppSettings>(() => loadAppSettings());
  const [reminder, setReminder] = useState<ReminderSettings>(() => loadReminderSettings());
  const [activeMeasurementAlert, setActiveMeasurementAlert] = useState<ActiveMeasurementAlert | null>(null);
  const lastReminderStampRef = useRef<string>('');
  const [medications, setMedications] = useState<MedicationReminder[]>(() => loadMedications());
  const [medicationLogs, setMedicationLogs] = useState<MedicationDailyLogs>(() => loadMedicationLogs());
  const [medSnoozeMinutes, setMedSnoozeMinutes] = useState<number>(() => loadMedicationSnoozeMinutes());
  const [activeMedicationAlert, setActiveMedicationAlert] = useState<ActiveMedicationAlert | null>(null);
  const lastMedAlertStampRef = useRef<string>('');
  const snoozeTimerIdsRef = useRef<number[]>([]);
  const medicationsRef = useRef<MedicationReminder[]>(medications);
  medicationsRef.current = medications;
  const medicationLogsRef = useRef<MedicationDailyLogs>(medicationLogs);
  medicationLogsRef.current = medicationLogs;
  const settingsRef = useRef<AppSettings>(settings);
  settingsRef.current = settings;
  const reminderRef = useRef<ReminderSettings>(reminder);
  reminderRef.current = reminder;
  const [editingRecord, setEditingRecord] = useState<HealthRecord | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const isScreenOff = () =>
    typeof document !== 'undefined' && document.visibilityState !== 'visible';

  const sendBrowserNotification = (title: string, body: string) => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      return;
    }
    try {
      const notif = new Notification(title, { body });
      notif.onclick = () => {
        try {
          window.focus();
          notif.close();
        } catch {
          // Ignore focus/close errors
        }
      };
    } catch {
      // Ignore notification delivery errors
    }
  };

  useEffect(() => {
    saveStoredRecords(records);
  }, [records]);

  useEffect(() => {
    saveAppSettings(settings);
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings]);

  useEffect(() => {
    saveReminderSettings(reminder);
    lastReminderStampRef.current = '';
  }, [reminder]);

  useEffect(() => {
    if (!reminder.enabled) {
      setActiveMeasurementAlert(null);
      return;
    }
    const checkReminder = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      if (!isMeasurementReminderDue(reminder, currentHHMM, now.getDay())) return;

      const dayStamp = `${getTodayDateKey(now)} ${currentHHMM}`;
      if (lastReminderStampRef.current === dayStamp) return;
      lastReminderStampRef.current = dayStamp;

      const decision = resolveMeasurementAlertDispatch(
        settingsRef.current.measurementAlert,
        isScreenOff()
      );
      if (decision.showPopup) {
        setActiveMeasurementAlert({ triggerTime: currentHHMM });
      }
      if (decision.sendNotification) {
        sendBrowserNotification(
          '日誌量測提醒',
          `現在是 ${currentHHMM}，記得測量並紀錄今天的身體數據`
        );
      }
    };

    checkReminder();
    const timerId = window.setInterval(checkReminder, 15000);
    return () => window.clearInterval(timerId);
  }, [reminder]);

  useEffect(() => {
    saveMedications(medications);
    lastMedAlertStampRef.current = '';
  }, [medications]);

  useEffect(() => {
    saveMedicationLogs(medicationLogs);
  }, [medicationLogs]);

  useEffect(() => {
    saveMedicationSnoozeMinutes(medSnoozeMinutes);
  }, [medSnoozeMinutes]);

  useEffect(() => {
    return () => {
      snoozeTimerIdsRef.current.forEach((id) => window.clearTimeout(id));
      snoozeTimerIdsRef.current = [];
    };
  }, []);

  useEffect(() => {
    const enabledMeds = medications.filter((m) => m.enabled && m.times.length > 0);
    if (enabledMeds.length === 0) return;

    const checkMedicationSchedule = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const dateKey = getTodayDateKey(now);
      const stamp = `${dateKey} ${currentHHMM}`;
      if (lastMedAlertStampRef.current === stamp) return;

      const dueMeds = findDueMedications(enabledMeds, currentHHMM, now.getDay());
      if (dueMeds.length === 0) return;

      const dayLogs = medicationLogs[dateKey] ?? {};
      const pendingMeds = dueMeds.filter((m) => !(dayLogs[m.id] ?? []).includes(currentHHMM));
      lastMedAlertStampRef.current = stamp;
      if (pendingMeds.length === 0) return;

      const decision = resolveMedicationAlertDispatch(
        settingsRef.current.medicationAlert,
        isScreenOff()
      );
      if (decision.showPopup) {
        setActiveMedicationAlert({
          medications: pendingMeds,
          triggerTime: currentHHMM,
        });
      }
      if (decision.sendNotification) {
        const names = pendingMeds.map((m) => `${m.name}（${m.pillsPerDose} 顆）`).join('、');
        sendBrowserNotification('日誌吃藥提醒', `現在是 ${currentHHMM}，請記得服用：${names}`);
      }
    };

    checkMedicationSchedule();
    const timerId = window.setInterval(checkMedicationSchedule, 15000);
    return () => window.clearInterval(timerId);
  }, [medications, medicationLogs]);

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

  const handleImportRecords = (imported: Omit<HealthRecord, 'id'>[]) => {
    const result = mergeImportedRecords(records, imported);
    if (result.addedCount > 0) {
      setRecords(result.nextRecords);
    }
    return {
      addedCount: result.addedCount,
      duplicateCount: result.duplicateCount,
    };
  };

  const handleSaveMedication = (data: Omit<MedicationReminder, 'id'>, existingId?: string) => {
    if (existingId) {
      setMedications((prev) => prev.map((m) => (m.id === existingId ? { ...data, id: existingId } : m)));
    } else {
      const newMed: MedicationReminder = {
        ...data,
        id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      setMedications((prev) => [...prev, newMed]);
    }
  };

  const handleToggleMedicationEnabled = (id: string) => {
    setMedications((prev) => prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m)));
  };

  const handleDeleteMedication = (id: string) => {
    setMedications((prev) => prev.filter((m) => m.id !== id));
  };

  const handleToggleMedicationDose = (medicationId: string, doseTime: string) => {
    const todayKey = getTodayDateKey(new Date());
    setMedicationLogs((prev) => toggleMedicationDoseTime(prev, todayKey, medicationId, doseTime));
  };

  const handlePreviewMedicationPopup = (med: MedicationReminder) => {
    const triggerTime = med.times[0] ?? '08:00';
    const mergedMeds = mergeMedicationsForAlert(medications, triggerTime, med);
    setMenuOpen(false);
    setActiveMedicationAlert({
      medications: mergedMeds,
      triggerTime,
      isPreview: true,
    });
  };

  const handleSnoozeMedicationAlert = (alert: ActiveMedicationAlert) => {
    if (alert.isPreview) return;
    setActiveMedicationAlert(null);
    const delayMs = Math.max(1, Math.min(120, Math.round(medSnoozeMinutes))) * 60 * 1000;
    const timerId = window.setTimeout(() => {
      snoozeTimerIdsRef.current = snoozeTimerIdsRef.current.filter((id) => id !== timerId);
      const now = new Date();
      const dateKey = getTodayDateKey(now);
      const dayLogs = medicationLogsRef.current[dateKey] ?? {};
      const pending = filterPendingAlertMedications(
        alert.medications,
        medicationsRef.current,
        alert.triggerTime,
        dayLogs
      );
      if (pending.length === 0) return;

      const decision = resolveMedicationAlertDispatch(
        settingsRef.current.medicationAlert,
        isScreenOff()
      );
      if (decision.showPopup) {
        setActiveMedicationAlert((prev) => {
          if (!prev) {
            return {
              medications: pending,
              triggerTime: alert.triggerTime,
            };
          }
          const existingIds = new Set(prev.medications.map((m) => m.id));
          const combined = [...prev.medications, ...pending.filter((m) => !existingIds.has(m.id))];
          return {
            medications: combined,
            triggerTime: prev.triggerTime,
          };
        });
      }

      if (decision.sendNotification) {
        const names = pending.map((m) => `${m.name}（${m.pillsPerDose} 顆）`).join('、');
        sendBrowserNotification('日誌吃藥提醒（稍後提醒）', `請記得服用：${names}`);
      }
    }, delayMs);

    snoozeTimerIdsRef.current.push(timerId);
  };

  const handleSnoozeMeasurementAlert = (alert: ActiveMeasurementAlert) => {
    setActiveMeasurementAlert(null);
    const mins = reminderRef.current.snoozeMinutes || 10;
    const delayMs = Math.max(1, Math.min(120, Math.round(mins))) * 60 * 1000;
    const timerId = window.setTimeout(() => {
      snoozeTimerIdsRef.current = snoozeTimerIdsRef.current.filter((id) => id !== timerId);
      const decision = resolveMeasurementAlertDispatch(
        settingsRef.current.measurementAlert,
        isScreenOff()
      );
      if (decision.showPopup) {
        setActiveMeasurementAlert({ triggerTime: alert.triggerTime });
      }
      if (decision.sendNotification) {
        sendBrowserNotification('日誌量測提醒（稍後提醒）', '記得測量並紀錄今天的身體數據');
      }
    }, delayMs);

    snoozeTimerIdsRef.current.push(timerId);
  };

  const todayKey = getTodayDateKey(new Date());
  const todayTakenByMed = medicationLogs[todayKey] ?? {};

  const defaultHeight = settings.defaultHeightCm;

  const menuItems: { id: PageTab; label: string; icon: typeof FilePlus2 }[] = [
    { id: 'home', label: '首頁', icon: FilePlus2 },
    { id: 'records', label: '數據', icon: ClipboardList },
    { id: 'trends', label: '圖表', icon: LineChart },
    { id: 'medications', label: '吃藥提醒', icon: Pill },
    { id: 'settings', label: '設定', icon: Settings },
  ];

  const currentTabTitle = menuItems.find((item) => item.id === activeTab)?.label ?? '首頁';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Header with Top-Left Pop-Out Menu */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 relative">
          {/* Top-Left: Pop-out Menu Button + Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="開啟功能選單"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="h-10 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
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
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
            >
              日誌
            </a>
          </div>

          {/* Subtle Current Section Indicator on Right */}
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            {currentTabTitle}
          </div>

          {/* Top-Left Pop-Out Menu Dropdown */}
          {menuOpen && (
            <>
              <div
                aria-hidden="true"
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 z-40 bg-slate-900/15 dark:bg-black/40"
              />
              <nav
                role="menu"
                aria-label="左上角功能選單"
                className="absolute left-4 sm:left-6 top-[calc(100%+6px)] z-50 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg p-1.5 space-y-1"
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
                          ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-900 dark:text-teal-300'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400 dark:text-slate-500'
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
            reminder={reminder}
            onUpdateBasicData={(next) =>
              setSettings((prev) => ({
                ...prev,
                ageBase: next.ageBase,
                ageBaseYear: next.ageBaseYear,
                defaultHeightCm: next.defaultHeightCm,
              }))
            }
            onUpdateReminder={setReminder}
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

        {activeTab === 'medications' && (
          <MedicationsPage
            medications={medications}
            todayTakenByMed={todayTakenByMed}
            snoozeMinutes={medSnoozeMinutes}
            onChangeSnoozeMinutes={setMedSnoozeMinutes}
            onSaveMedication={handleSaveMedication}
            onToggleMedicationEnabled={handleToggleMedicationEnabled}
            onDeleteMedication={handleDeleteMedication}
            onToggleDose={handleToggleMedicationDose}
            onPreviewPopup={handlePreviewMedicationPopup}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            settings={settings}
            records={records}
            onUpdateSettings={setSettings}
            onImportRecords={handleImportRecords}
            onClearAll={handleClearAll}
          />
        )}
      </main>

      <MedicationReminderPopup
        alert={activeMedicationAlert}
        todayTakenByMed={todayTakenByMed}
        snoozeMinutes={medSnoozeMinutes}
        onToggleDose={handleToggleMedicationDose}
        onSnooze={handleSnoozeMedicationAlert}
        onClose={() => setActiveMedicationAlert(null)}
      />

      <MeasurementReminderPopup
        alert={activeMeasurementAlert}
        snoozeMinutes={reminder.snoozeMinutes}
        showGoToHome={activeTab !== 'home'}
        onGoToHome={() => {
          setActiveMeasurementAlert(null);
          handleNavigate('home');
        }}
        onSnooze={handleSnoozeMeasurementAlert}
        onClose={() => setActiveMeasurementAlert(null)}
      />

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
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-0 shadow-xl backdrop:bg-slate-900/50 dark:backdrop:bg-black/65 backdrop:backdrop-blur-xs"
      >
        {editingRecord && (
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 id="edit-record-dialog-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                修改身體數據紀錄
              </h2>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                aria-label="關閉編輯視窗"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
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
    </div>
  );
}
