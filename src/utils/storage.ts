import {
  ALL_WEEKDAYS,
  AlertDeliveryPreferences,
  DEFAULT_ENABLED_METRICS,
  EnabledMetrics,
  Gender,
  HealthRecord,
  HomeEntryDraft,
  MeasurementArm,
  MedicationDailyLogs,
  MedicationReminder,
  ThemeMode,
  generateSeedRecords,
  isHomeDraftExpired,
  mergeImportedRecords,
  normalizeMedicationDays,
  normalizeMedicationTimes,
  sortRecordsDesc,
} from './healthMetrics';

const RECORDS_STORAGE_KEY = 'pulselog_health_records_v1';
const INITIALIZED_STORAGE_KEY = 'pulselog_initialized_v1';
const SAMPLE_GRANT_KEY = 'pulselog_sample_seeded_v2';
const SETTINGS_STORAGE_KEY = 'pulselog_settings_v1';
const HOME_DRAFT_STORAGE_KEY = 'pulselog_home_entry_draft_v1';
const REMINDER_STORAGE_KEY = 'pulselog_reminder_v1';
const MEDICATIONS_STORAGE_KEY = 'pulselog_medications_v1';
const MEDICATION_LOGS_STORAGE_KEY = 'pulselog_medication_logs_v1';
const MEDICATION_SNOOZE_STORAGE_KEY = 'pulselog_medication_snooze_minutes_v1';

export interface ReminderSettings {
  enabled: boolean;
  time: string; // HH:mm (24h, primary slot for backwards compatibility)
  times: string[]; // sorted unique HH:mm slots
  daysOfWeek: number[]; // 0=Sun..6=Sat
  snoozeMinutes: number; // 1..120
}

export interface AppSettings {
  theme: ThemeMode;
  gender: Gender;
  defaultArm: MeasurementArm;
  defaultHeightCm: number;
  ageBase: number | null;
  ageBaseYear: number | null;
  enabledMetrics: EnabledMetrics;
  measurementAlert: AlertDeliveryPreferences;
  medicationAlert: AlertDeliveryPreferences;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  gender: 'male',
  defaultArm: 'left',
  defaultHeightCm: 172,
  ageBase: null,
  ageBaseYear: null,
  enabledMetrics: { ...DEFAULT_ENABLED_METRICS },
  measurementAlert: { notification: true, popup: true },
  medicationAlert: { notification: true, popup: true },
};

function isNumberOrNull(v: unknown): v is number | null {
  return v === null || (typeof v === 'number' && Number.isFinite(v));
}

export function loadStoredRecords(): HealthRecord[] {
  try {
    const initialized = window.localStorage.getItem(INITIALIZED_STORAGE_KEY);
    const raw = window.localStorage.getItem(RECORDS_STORAGE_KEY);

    if (!initialized) {
      const seed = generateSeedRecords(new Date());
      saveStoredRecords(seed);
      window.localStorage.setItem(INITIALIZED_STORAGE_KEY, '1');
      window.localStorage.setItem(SAMPLE_GRANT_KEY, '1');
      return seed;
    }

    let validRecords: HealthRecord[] = [];
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        validRecords = sortRecordsDesc(
          parsed
            .filter(
              (item): item is Omit<HealthRecord, 'arm'> & { arm?: MeasurementArm } =>
                typeof item === 'object' &&
                item !== null &&
                typeof item.id === 'string' &&
                typeof item.recordedAt === 'string' &&
                isNumberOrNull(item.systolic) &&
                isNumberOrNull(item.diastolic) &&
                isNumberOrNull(item.heartRate) &&
                isNumberOrNull(item.heightCm) &&
                isNumberOrNull(item.weightKg)
            )
            .map((item) => ({
              ...item,
              arm: item.arm === 'right' ? 'right' : 'left',
            }))
        );
      }
    }

    if (!window.localStorage.getItem(SAMPLE_GRANT_KEY)) {
      window.localStorage.setItem(SAMPLE_GRANT_KEY, '1');
      if (validRecords.length < 5) {
        const seed = generateSeedRecords(new Date());
        const { nextRecords } = mergeImportedRecords(
          validRecords,
          seed,
          (idx) => seed[idx]?.id ?? `seed-grant-${idx}`
        );
        saveStoredRecords(nextRecords);
        return nextRecords;
      }
    }

    return validRecords;
  } catch {
    return generateSeedRecords(new Date());
  }
}

export function saveStoredRecords(records: HealthRecord[]): void {
  try {
    window.localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(sortRecordsDesc(records)));
    window.localStorage.setItem(INITIALIZED_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

export function resetToSeedRecords(): HealthRecord[] {
  const seed = generateSeedRecords(new Date());
  saveStoredRecords(seed);
  return seed;
}

export function loadAppSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    const rawEnabled = parsed?.enabledMetrics;
    return {
      theme: parsed?.theme === 'dark' ? 'dark' : 'light',
      gender: parsed?.gender === 'female' ? 'female' : 'male',
      defaultArm: parsed?.defaultArm === 'right' ? 'right' : 'left',
      defaultHeightCm:
        typeof parsed?.defaultHeightCm === 'number' &&
        parsed.defaultHeightCm >= 50 &&
        parsed.defaultHeightCm <= 250
          ? parsed.defaultHeightCm
          : DEFAULT_SETTINGS.defaultHeightCm,
      ageBase:
        typeof parsed?.ageBase === 'number' &&
        Number.isInteger(parsed.ageBase) &&
        parsed.ageBase >= 0 &&
        parsed.ageBase <= 150
          ? parsed.ageBase
          : null,
      ageBaseYear:
        typeof parsed?.ageBaseYear === 'number' &&
        Number.isInteger(parsed.ageBaseYear) &&
        parsed.ageBaseYear >= 1900 &&
        parsed.ageBaseYear <= 3000
          ? parsed.ageBaseYear
          : null,
      enabledMetrics: {
        bp: typeof rawEnabled?.bp === 'boolean' ? rawEnabled.bp : true,
        heartRate: typeof rawEnabled?.heartRate === 'boolean' ? rawEnabled.heartRate : true,
        weight: typeof rawEnabled?.weight === 'boolean' ? rawEnabled.weight : true,
        age: typeof rawEnabled?.age === 'boolean' ? rawEnabled.age : true,
        height: typeof rawEnabled?.height === 'boolean' ? rawEnabled.height : true,
      },
      measurementAlert: {
        notification:
          typeof parsed?.measurementAlert?.notification === 'boolean'
            ? parsed.measurementAlert.notification
            : true,
        popup:
          typeof parsed?.measurementAlert?.popup === 'boolean'
            ? parsed.measurementAlert.popup
            : true,
      },
      medicationAlert: {
        notification:
          typeof parsed?.medicationAlert?.notification === 'boolean'
            ? parsed.medicationAlert.notification
            : true,
        popup:
          typeof parsed?.medicationAlert?.popup === 'boolean'
            ? parsed.medicationAlert.popup
            : true,
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAppSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadHomeEntryDraft(now: Date = new Date()): HomeEntryDraft | null {
  try {
    const raw = window.localStorage.getItem(HOME_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.updatedAt !== 'number' ||
      isHomeDraftExpired(parsed.updatedAt, now)
    ) {
      window.localStorage.removeItem(HOME_DRAFT_STORAGE_KEY);
      return null;
    }
    return {
      recordedAt: typeof parsed.recordedAt === 'string' ? parsed.recordedAt : '',
      recordedAtManual: Boolean(parsed.recordedAtManual),
      arm: parsed.arm === 'right' ? 'right' : 'left',
      systolic: typeof parsed.systolic === 'string' ? parsed.systolic : '',
      diastolic: typeof parsed.diastolic === 'string' ? parsed.diastolic : '',
      heartRate: typeof parsed.heartRate === 'string' ? parsed.heartRate : '',
      weightKg: typeof parsed.weightKg === 'string' ? parsed.weightKg : '',
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function saveHomeEntryDraft(draft: HomeEntryDraft): void {
  try {
    window.localStorage.setItem(HOME_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearHomeEntryDraft(): void {
  try {
    window.localStorage.removeItem(HOME_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export const DEFAULT_MEDICATION_SNOOZE_MINUTES = 10;

const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: false,
  time: '08:00',
  times: ['08:00'],
  daysOfWeek: [...ALL_WEEKDAYS],
  snoozeMinutes: DEFAULT_MEDICATION_SNOOZE_MINUTES,
};

function clampSnoozeMinutes(value: unknown, fallback = DEFAULT_MEDICATION_SNOOZE_MINUTES): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const rounded = Math.round(value);
    if (rounded >= 1 && rounded <= 120) return rounded;
  }
  return fallback;
}

export function loadReminderSettings(): ReminderSettings {
  try {
    const raw = window.localStorage.getItem(REMINDER_STORAGE_KEY);
    if (!raw) return DEFAULT_REMINDER_SETTINGS;
    const parsed = JSON.parse(raw);
    const validSingleTime =
      typeof parsed?.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.time)
        ? parsed.time
        : DEFAULT_REMINDER_SETTINGS.time;

    const rawTimes = Array.isArray(parsed?.times)
      ? normalizeMedicationTimes(
          parsed.times.filter((t: unknown): t is string => typeof t === 'string')
        )
      : [];
    const times = rawTimes.length > 0 ? rawTimes : [validSingleTime];

    const rawDays = Array.isArray(parsed?.daysOfWeek)
      ? normalizeMedicationDays(
          parsed.daysOfWeek.filter((d: unknown): d is number => typeof d === 'number')
        )
      : [...ALL_WEEKDAYS];
    const daysOfWeek = rawDays.length > 0 ? rawDays : [...ALL_WEEKDAYS];

    return {
      enabled: Boolean(parsed?.enabled),
      time: times[0],
      times,
      daysOfWeek,
      snoozeMinutes: clampSnoozeMinutes(parsed?.snoozeMinutes),
    };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

export function saveReminderSettings(settings: ReminderSettings): void {
  try {
    const cleanTimes = normalizeMedicationTimes(settings.times);
    const times = cleanTimes.length > 0 ? cleanTimes : [DEFAULT_REMINDER_SETTINGS.time];
    const cleanDays = normalizeMedicationDays(settings.daysOfWeek);
    const daysOfWeek = cleanDays.length > 0 ? cleanDays : [...ALL_WEEKDAYS];
    const snoozeMinutes = clampSnoozeMinutes(settings.snoozeMinutes);
    window.localStorage.setItem(
      REMINDER_STORAGE_KEY,
      JSON.stringify({
        enabled: Boolean(settings.enabled),
        time: times[0],
        times,
        daysOfWeek,
        snoozeMinutes,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadMedications(): MedicationReminder[] {
  try {
    const raw = window.localStorage.getItem(MEDICATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is MedicationReminder =>
          typeof item === 'object' &&
          item !== null &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.pillsPerDose === 'number' &&
          Number.isFinite(item.pillsPerDose) &&
          item.pillsPerDose > 0 &&
          Array.isArray(item.times)
      )
      .map((item) => {
        const cleanTimes = normalizeMedicationTimes(
          item.times.filter((t): t is string => typeof t === 'string')
        );
        const rawDays = Array.isArray((item as { daysOfWeek?: unknown }).daysOfWeek)
          ? normalizeMedicationDays(
              ((item as { daysOfWeek?: unknown[] }).daysOfWeek ?? []).filter(
                (d): d is number => typeof d === 'number'
              )
            )
          : [...ALL_WEEKDAYS];
        return {
          id: item.id,
          name: item.name.trim() || '未命名藥品',
          pillsPerDose: Math.round(item.pillsPerDose * 10) / 10,
          times: cleanTimes.length > 0 ? cleanTimes : ['08:00'],
          daysOfWeek: rawDays.length > 0 ? rawDays : [...ALL_WEEKDAYS],
          enabled: Boolean(item.enabled),
        };
      });
  } catch {
    return [];
  }
}

export function saveMedications(medications: MedicationReminder[]): void {
  try {
    window.localStorage.setItem(MEDICATIONS_STORAGE_KEY, JSON.stringify(medications));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadMedicationLogs(): MedicationDailyLogs {
  try {
    const raw = window.localStorage.getItem(MEDICATION_LOGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const clean: MedicationDailyLogs = {};
    for (const [dateKey, dayMap] of Object.entries(parsed)) {
      if (typeof dayMap !== 'object' || dayMap === null || Array.isArray(dayMap)) continue;
      const cleanDay: Record<string, string[]> = {};
      for (const [medId, times] of Object.entries(dayMap)) {
        if (Array.isArray(times)) {
          cleanDay[medId] = times.filter((t): t is string => typeof t === 'string');
        }
      }
      clean[dateKey] = cleanDay;
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveMedicationLogs(logs: MedicationDailyLogs): void {
  try {
    // Keep only the most recent 14 days so localStorage stays lean
    const sortedDates = Object.keys(logs).sort((a, b) => b.localeCompare(a)).slice(0, 14);
    const trimmed: MedicationDailyLogs = {};
    for (const d of sortedDates) {
      trimmed[d] = logs[d];
    }
    window.localStorage.setItem(MEDICATION_LOGS_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadMedicationSnoozeMinutes(): number {
  try {
    const raw = window.localStorage.getItem(MEDICATION_SNOOZE_STORAGE_KEY);
    if (!raw) return DEFAULT_MEDICATION_SNOOZE_MINUTES;
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 120) {
      return parsed;
    }
    return DEFAULT_MEDICATION_SNOOZE_MINUTES;
  } catch {
    return DEFAULT_MEDICATION_SNOOZE_MINUTES;
  }
}

export function saveMedicationSnoozeMinutes(minutes: number): void {
  try {
    const clamped = Math.max(1, Math.min(120, Math.round(minutes)));
    window.localStorage.setItem(MEDICATION_SNOOZE_STORAGE_KEY, String(clamped));
  } catch {
    // Ignore storage quota errors
  }
}
