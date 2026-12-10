export type TimePeriod = '1W' | '1M' | '1Y';

export type MeasurementArm = 'left' | 'right';

export type Gender = 'male' | 'female';

export type ThemeMode = 'light' | 'dark';

export interface EnabledMetrics {
  bp: boolean;
  heartRate: boolean;
  weight: boolean;
  age: boolean;
  height: boolean;
}

export const DEFAULT_ENABLED_METRICS: EnabledMetrics = {
  bp: true,
  heartRate: true,
  weight: true,
  age: true,
  height: true,
};

export type StatusTone = 'normal' | 'elevated' | 'warning' | 'alert';

export interface HealthRecord {
  id: string;
  recordedAt: string; // ISO string or YYYY-MM-DDTHH:mm
  arm: MeasurementArm; // 量測手臂：左手 / 右手
  systolic: number | null; // 收縮壓 (mmHg)
  diastolic: number | null; // 舒張壓 (mmHg)
  heartRate: number | null; // 心率 (bpm)
  heightCm: number | null; // 身高 (cm)
  weightKg: number | null; // 體重 (kg)
  note?: string;
}

export interface HealthRecordInput {
  recordedAt: string;
  arm: MeasurementArm;
  systolic: string;
  diastolic: string;
  heartRate: string;
  heightCm: string;
  weightKg: string;
  note?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof HealthRecordInput, string>>;
  parsed?: Omit<HealthRecord, 'id'>;
}

export interface MetricSummary {
  avg: number;
  min: number;
  max: number;
  latest: number;
  delta: number | null;
}

export interface PeriodStats {
  count: number;
  systolic: MetricSummary | null;
  diastolic: MetricSummary | null;
  heartRate: MetricSummary | null;
  weightKg: MetricSummary | null;
  bmi: MetricSummary | null;
}

export interface ChartPoint {
  id: string;
  timestamp: number;
  label: string;
  fullDateLabel: string;
  systolic: number | null;
  diastolic: number | null;
  heartRate: number | null;
  heightCm: number | null;
  weightKg: number | null;
  bmi: number | null;
}

export interface HomeEntryDraft {
  recordedAt: string;
  recordedAtManual?: boolean;
  arm: MeasurementArm;
  systolic: string;
  diastolic: string;
  heartRate: string;
  weightKg: string;
  updatedAt: number;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function isHomeDraftExpired(updatedAt: number, now: Date = new Date()): boolean {
  if (!Number.isFinite(updatedAt) || updatedAt <= 0) {
    return true;
  }
  if (now.getTime() - updatedAt >= ONE_DAY_MS) {
    return true;
  }
  const draftDate = new Date(updatedAt);
  return (
    draftDate.getFullYear() !== now.getFullYear() ||
    draftDate.getMonth() !== now.getMonth() ||
    draftDate.getDate() !== now.getDate()
  );
}

export function formatArmLabel(arm: MeasurementArm): string {
  return arm === 'right' ? '右手' : '左手';
}

export function computeEffectiveAge(
  ageBase: number | null | undefined,
  ageBaseYear: number | null | undefined,
  referenceDate: Date = new Date()
): number | null {
  if (
    typeof ageBase !== 'number' ||
    !Number.isFinite(ageBase) ||
    ageBase < 0 ||
    typeof ageBaseYear !== 'number' ||
    !Number.isFinite(ageBaseYear)
  ) {
    return null;
  }
  const elapsedYears = Math.max(0, referenceDate.getFullYear() - ageBaseYear);
  return Math.min(150, Math.round(ageBase + elapsedYears));
}

export function calculateBmi(heightCm: number, weightKg: number): number {
  if (!Number.isFinite(heightCm) || !Number.isFinite(weightKg) || heightCm <= 0 || weightKg <= 0) {
    return 0;
  }
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

export function classifyBloodPressure(
  systolic: number,
  diastolic: number
): { label: string; tone: StatusTone } {
  if (systolic < 90 || diastolic < 60) {
    return { label: '偏低', tone: 'elevated' };
  }
  if (systolic >= 140 || diastolic >= 90) {
    return { label: '高血壓二期', tone: 'alert' };
  }
  if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) {
    return { label: '高血壓一期', tone: 'warning' };
  }
  if (systolic >= 120 && systolic <= 129 && diastolic < 80) {
    return { label: '血壓偏高', tone: 'elevated' };
  }
  return { label: '正常', tone: 'normal' };
}

export interface AgeBpReferenceRange {
  ageLabel: string;
  sysMin: number;
  sysMax: number;
  diaMin: number;
  diaMax: number;
}

export function getAgeBpReferenceRange(age: number | null | undefined): AgeBpReferenceRange {
  if (typeof age !== 'number' || !Number.isFinite(age) || age < 0) {
    return { ageLabel: '一般成人', sysMin: 90, sysMax: 120, diaMin: 60, diaMax: 80 };
  }
  if (age < 6) {
    return { ageLabel: `${age} 歲`, sysMin: 80, sysMax: 110, diaMin: 50, diaMax: 70 };
  }
  if (age < 13) {
    return { ageLabel: `${age} 歲`, sysMin: 90, sysMax: 115, diaMin: 55, diaMax: 75 };
  }
  if (age < 18) {
    return { ageLabel: `${age} 歲`, sysMin: 95, sysMax: 120, diaMin: 60, diaMax: 80 };
  }
  if (age < 40) {
    return { ageLabel: `${age} 歲`, sysMin: 90, sysMax: 120, diaMin: 60, diaMax: 80 };
  }
  if (age < 60) {
    return { ageLabel: `${age} 歲`, sysMin: 95, sysMax: 125, diaMin: 60, diaMax: 82 };
  }
  if (age < 70) {
    return { ageLabel: `${age} 歲`, sysMin: 100, sysMax: 130, diaMin: 60, diaMax: 85 };
  }
  return { ageLabel: `${age} 歲`, sysMin: 100, sysMax: 135, diaMin: 60, diaMax: 85 };
}

export interface AgeHrReferenceRange {
  ageLabel: string;
  min: number;
  max: number;
}

export function getAgeHrReferenceRange(age: number | null | undefined): AgeHrReferenceRange {
  if (typeof age !== 'number' || !Number.isFinite(age) || age < 0) {
    return { ageLabel: '一般成人', min: 60, max: 100 };
  }
  if (age < 6) {
    return { ageLabel: `${age} 歲`, min: 80, max: 120 };
  }
  if (age < 13) {
    return { ageLabel: `${age} 歲`, min: 70, max: 110 };
  }
  return { ageLabel: `${age} 歲`, min: 60, max: 100 };
}

export interface BmiReferenceRange {
  ageLabel: string;
  min: number;
  max: number;
}

export function getBmiReferenceRange(age: number | null | undefined): BmiReferenceRange {
  if (typeof age !== 'number' || !Number.isFinite(age) || age < 0) {
    return { ageLabel: '一般成人', min: 18.5, max: 24 };
  }
  if (age < 13) {
    return { ageLabel: `${age} 歲`, min: 15, max: 22 };
  }
  if (age < 18) {
    return { ageLabel: `${age} 歲`, min: 17, max: 23 };
  }
  return { ageLabel: `${age} 歲`, min: 18.5, max: 24 };
}

export interface WeightReferenceRange {
  label: string;
  min: number;
  max: number;
}

export function getWeightReferenceRange(
  heightCm: number | null | undefined,
  age: number | null | undefined
): WeightReferenceRange | null {
  if (typeof heightCm !== 'number' || !Number.isFinite(heightCm) || heightCm <= 0) {
    return null;
  }
  const heightM = heightCm / 100;
  const bmiRange = getBmiReferenceRange(age);
  const min = Math.round(bmiRange.min * heightM * heightM * 10) / 10;
  const max = Math.round(bmiRange.max * heightM * heightM * 10) / 10;
  const agePrefix =
    typeof age === 'number' && Number.isFinite(age) && age >= 0 ? `${age} 歲 · ` : '';
  return {
    label: `${agePrefix}身高 ${Math.round(heightCm * 10) / 10} cm 正常體重`,
    min,
    max,
  };
}

export function classifyHeartRate(heartRate: number): { label: string; tone: StatusTone } {
  if (heartRate < 60) {
    return { label: '偏慢', tone: 'elevated' };
  }
  if (heartRate > 100) {
    return { label: '偏快', tone: 'warning' };
  }
  return { label: '正常', tone: 'normal' };
}

export function classifyBmi(bmi: number): { label: string; tone: StatusTone } {
  if (bmi <= 0) {
    return { label: '未計算', tone: 'normal' };
  }
  if (bmi < 18.5) {
    return { label: '過輕', tone: 'elevated' };
  }
  if (bmi < 24) {
    return { label: '健康體位', tone: 'normal' };
  }
  if (bmi < 27) {
    return { label: '過重', tone: 'warning' };
  }
  return { label: '肥胖', tone: 'alert' };
}

export function validateEntryInput(
  input: HealthRecordInput,
  enabled: Pick<EnabledMetrics, 'bp' | 'heartRate' | 'weight' | 'height'> = DEFAULT_ENABLED_METRICS,
  options?: { countHeightAsEntry?: boolean }
): ValidationResult {
  const errors: Partial<Record<keyof HealthRecordInput, string>> = {};

  if (!input.recordedAt || Number.isNaN(new Date(input.recordedAt).getTime())) {
    errors.recordedAt = '請輸入有效的日期與時間';
  }

  const arm: MeasurementArm = input.arm === 'right' ? 'right' : 'left';

  let parsedSystolic: number | null = null;
  let parsedDiastolic: number | null = null;
  if (enabled.bp) {
    if (input.systolic.trim() !== '') {
      const systolic = Number(input.systolic);
      if (!Number.isFinite(systolic) || !Number.isInteger(systolic)) {
        errors.systolic = '收縮壓請輸入整數';
      } else if (systolic < 60 || systolic > 260) {
        errors.systolic = '收縮壓應介於 60–260 mmHg';
      } else {
        parsedSystolic = systolic;
      }
    }

    if (input.diastolic.trim() !== '') {
      const diastolic = Number(input.diastolic);
      if (!Number.isFinite(diastolic) || !Number.isInteger(diastolic)) {
        errors.diastolic = '舒張壓請輸入整數';
      } else if (diastolic < 30 || diastolic > 160) {
        errors.diastolic = '舒張壓應介於 30–160 mmHg';
      } else {
        parsedDiastolic = diastolic;
      }
    }

    if (
      parsedSystolic !== null &&
      parsedDiastolic !== null &&
      parsedSystolic <= parsedDiastolic
    ) {
      errors.systolic = '收縮壓必須高於舒張壓';
    }
  }

  let parsedHeartRate: number | null = null;
  if (enabled.heartRate && input.heartRate.trim() !== '') {
    const heartRate = Number(input.heartRate);
    if (!Number.isFinite(heartRate) || !Number.isInteger(heartRate)) {
      errors.heartRate = '心率請輸入整數';
    } else if (heartRate < 30 || heartRate > 220) {
      errors.heartRate = '心率應介於 30–220 bpm';
    } else {
      parsedHeartRate = heartRate;
    }
  }

  let parsedHeightCm: number | null = null;
  if (enabled.height && input.heightCm.trim() !== '') {
    const heightCm = Number(input.heightCm);
    if (!Number.isFinite(heightCm)) {
      errors.heightCm = '身高請輸入有效數值';
    } else if (heightCm < 50 || heightCm > 250) {
      errors.heightCm = '身高應介於 50–250 cm';
    } else {
      parsedHeightCm = Math.round(heightCm * 10) / 10;
    }
  }

  let parsedWeightKg: number | null = null;
  if (enabled.weight && input.weightKg.trim() !== '') {
    const weightKg = Number(input.weightKg);
    if (!Number.isFinite(weightKg)) {
      errors.weightKg = '體重請輸入有效數值';
    } else if (weightKg < 20 || weightKg > 300) {
      errors.weightKg = '體重應介於 20–300 kg';
    } else {
      parsedWeightKg = Math.round(weightKg * 10) / 10;
    }
  }

  const hasAnyEnteredNumericValue =
    parsedSystolic !== null ||
    parsedDiastolic !== null ||
    parsedHeartRate !== null ||
    parsedWeightKg !== null ||
    Boolean(options?.countHeightAsEntry && parsedHeightCm !== null);

  if (Object.keys(errors).length === 0 && !hasAnyEnteredNumericValue) {
    if (enabled.bp) {
      errors.systolic = '請輸入收縮壓';
      errors.diastolic = '請輸入舒張壓';
    }
    if (enabled.heartRate) {
      errors.heartRate = '請輸入心率';
    }
    if (enabled.height && options?.countHeightAsEntry) {
      errors.heightCm = '請輸入身高';
    }
    if (enabled.weight) {
      errors.weightKg = '請輸入體重';
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    parsed: {
      recordedAt: toLocalDateTimeInputValue(new Date(input.recordedAt)),
      arm,
      systolic: parsedSystolic,
      diastolic: parsedDiastolic,
      heartRate: parsedHeartRate,
      heightCm: parsedHeightCm,
      weightKg: parsedWeightKg,
      note: input.note?.trim() ? input.note.trim().slice(0, 120) : undefined,
    },
  };
}

export function sortRecordsDesc(records: HealthRecord[]): HealthRecord[] {
  return [...records].sort(
    (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
  );
}

export function sortRecordsAsc(records: HealthRecord[]): HealthRecord[] {
  return [...records].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
  );
}

export function filterRecordsByDateQuery(records: HealthRecord[], query: string): HealthRecord[] {
  const ordered = sortRecordsDesc(records);
  const raw = query.trim().toLowerCase();
  if (!raw) return ordered;

  // Check if query asks for a specific day number like "5號", "05號", "5日", or pure 1-2 digit day "5" / "29"
  const dayOnlyMatch = raw.match(/^(\d{1,2})\s*[號日]?$/);
  if (dayOnlyMatch) {
    const targetDay = Number(dayOnlyMatch[1]);
    if (targetDay >= 1 && targetDay <= 31) {
      return ordered.filter((r) => {
        const d = new Date(r.recordedAt);
        return !Number.isNaN(d.getTime()) && d.getDate() === targetDay;
      });
    }
  }

  // Check month + day query like "12/5", "12-05", "12月5日", "12月5號"
  const monthDayMatch = raw.match(/^(\d{1,2})\s*[/\-月]\s*(\d{1,2})\s*[號日]?$/);
  if (monthDayMatch) {
    const targetMonth = Number(monthDayMatch[1]);
    const targetDay = Number(monthDayMatch[2]);
    return ordered.filter((r) => {
      const d = new Date(r.recordedAt);
      return !Number.isNaN(d.getTime()) && d.getMonth() + 1 === targetMonth && d.getDate() === targetDay;
    });
  }

  // Normalize slashes/dashes for general search (YYYY-MM-DD, YYYY/MM/DD, arm, notes, values)
  const normalized = raw.replace(/-/g, '/');
  return ordered.filter((r) => {
    const dt = formatDisplayDateTime(r.recordedAt);
    const d = new Date(r.recordedAt);
    const shortDate = !Number.isNaN(d.getTime()) ? `${d.getMonth() + 1}/${d.getDate()}` : '';
    const armText = formatArmLabel(r.arm);
    const bpText = r.systolic !== null && r.diastolic !== null ? `${r.systolic}/${r.diastolic}` : '';
    const haystack = `${dt.date} ${shortDate} ${dt.time} ${armText} ${bpText} ${r.heartRate ?? ''} ${r.weightKg ?? ''} ${r.note ?? ''}`.toLowerCase();
    return haystack.includes(normalized) || haystack.includes(raw);
  });
}

export function getPeriodDays(period: TimePeriod): number {
  switch (period) {
    case '1W':
      return 7;
    case '1M':
      return 30;
    case '1Y':
      return 365;
  }
}

export function filterRecordsByPeriod(
  records: HealthRecord[],
  period: TimePeriod,
  referenceDate: Date = new Date()
): HealthRecord[] {
  const days = getPeriodDays(period);
  const endMs = referenceDate.getTime();
  const startMs = endMs - days * 24 * 60 * 60 * 1000;

  return sortRecordsAsc(
    records.filter((r) => {
      const t = new Date(r.recordedAt).getTime();
      return Number.isFinite(t) && t >= startMs && t <= endMs;
    })
  );
}

export type PeriodSelection =
  | { kind: 'latest' }
  | { kind: 'rolling_week'; offsetWeeks: number }
  | { kind: 'week_date'; dateStr: string }
  | { kind: 'month'; year: number; month: number }
  | { kind: 'year'; year: number };

export interface ResolvedPeriodRange {
  startMs: number;
  endMs: number;
  isLatest: boolean;
  displayLabel: string;
  rangeSublabel: string;
  chartTitlePrefix: string;
  averageLabel: string;
  canStepNewer: boolean;
}

function formatShortMD(date: Date): string {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function formatFullYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}/${m}/${d}`;
}

function toISODateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalDateStr(dateStr: string): Date | null {
  const match = dateStr.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return d;
}

function getWeekMonday(date: Date): Date {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  const diff = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - diff);
  return monday;
}

export function filterRecordsByRange(
  records: HealthRecord[],
  startMs: number,
  endMs: number
): HealthRecord[] {
  return sortRecordsAsc(
    records.filter((r) => {
      const t = new Date(r.recordedAt).getTime();
      return Number.isFinite(t) && t >= startMs && t <= endMs;
    })
  );
}

export function resolvePeriodRange(
  period: TimePeriod,
  selection: PeriodSelection,
  referenceDate: Date = new Date()
): ResolvedPeriodRange {
  const DAY_MS = 24 * 60 * 60 * 1000;

  if (period === '1W') {
    if (selection.kind === 'rolling_week' && selection.offsetWeeks >= 1) {
      const endMs = referenceDate.getTime() - selection.offsetWeeks * 7 * DAY_MS;
      const startMs = endMs - 7 * DAY_MS;
      const startDate = new Date(startMs);
      const endDate = new Date(endMs);
      return {
        startMs,
        endMs,
        isLatest: false,
        displayLabel: `前 ${selection.offsetWeeks} 週`,
        rangeSublabel: `${formatFullYMD(startDate)} – ${formatFullYMD(endDate)}`,
        chartTitlePrefix: '該週',
        averageLabel: '該週平均',
        canStepNewer: true,
      };
    }

    if (selection.kind === 'week_date') {
      const target = parseLocalDateStr(selection.dateStr);
      if (target) {
        const monday = getWeekMonday(target);
        const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59, 999);
        const currentMonday = getWeekMonday(referenceDate);
        return {
          startMs: monday.getTime(),
          endMs: sunday.getTime(),
          isLatest: false,
          displayLabel: `${formatFullYMD(monday)} – ${formatFullYMD(sunday)}`,
          rangeSublabel: '',
          chartTitlePrefix: '該週',
          averageLabel: '該週平均',
          canStepNewer: monday.getTime() <= currentMonday.getTime(),
        };
      }
    }

    const endMs = referenceDate.getTime();
    const startMs = endMs - 7 * DAY_MS;
    return {
      startMs,
      endMs,
      isLatest: true,
      displayLabel: '近一週',
      rangeSublabel: `${formatShortMD(new Date(startMs))} – ${formatShortMD(new Date(endMs))}`,
      chartTitlePrefix: '一週',
      averageLabel: '一週平均',
      canStepNewer: false,
    };
  }

  if (period === '1M') {
    if (selection.kind === 'month') {
      const start = new Date(selection.year, selection.month - 1, 1, 0, 0, 0, 0);
      const end = new Date(selection.year, selection.month, 0, 23, 59, 59, 999);
      return {
        startMs: start.getTime(),
        endMs: end.getTime(),
        isLatest: false,
        displayLabel: `${selection.year}年${selection.month}月`,
        rangeSublabel: `${formatShortMD(start)} – ${formatShortMD(end)}`,
        chartTitlePrefix: `${selection.year}年${selection.month}月`,
        averageLabel: '該月平均',
        canStepNewer: true,
      };
    }

    const endMs = referenceDate.getTime();
    const startMs = endMs - 30 * DAY_MS;
    return {
      startMs,
      endMs,
      isLatest: true,
      displayLabel: '近一月',
      rangeSublabel: `${formatShortMD(new Date(startMs))} – ${formatShortMD(new Date(endMs))}`,
      chartTitlePrefix: '一月',
      averageLabel: '一月平均',
      canStepNewer: false,
    };
  }

  // period === '1Y'
  if (selection.kind === 'year') {
    const start = new Date(selection.year, 0, 1, 0, 0, 0, 0);
    const end = new Date(selection.year, 11, 31, 23, 59, 59, 999);
    return {
      startMs: start.getTime(),
      endMs: end.getTime(),
      isLatest: false,
      displayLabel: `${selection.year}年`,
      rangeSublabel: `${formatFullYMD(start)} – ${formatFullYMD(end)}`,
      chartTitlePrefix: `${selection.year}年`,
      averageLabel: '該年平均',
      canStepNewer: true,
    };
  }

  const endMs = referenceDate.getTime();
  const startMs = endMs - 365 * DAY_MS;
  return {
    startMs,
    endMs,
    isLatest: true,
    displayLabel: '近一年',
    rangeSublabel: `${formatFullYMD(new Date(startMs))} – ${formatFullYMD(new Date(endMs))}`,
    chartTitlePrefix: '一年',
    averageLabel: '一年平均',
    canStepNewer: false,
  };
}

export function stepPeriodSelection(
  period: TimePeriod,
  current: PeriodSelection,
  direction: 'older' | 'newer',
  referenceDate: Date = new Date()
): PeriodSelection {
  if (period === '1W') {
    if (current.kind === 'latest') {
      return direction === 'older' ? { kind: 'rolling_week', offsetWeeks: 1 } : { kind: 'latest' };
    }
    if (current.kind === 'rolling_week') {
      if (direction === 'older') {
        return { kind: 'rolling_week', offsetWeeks: current.offsetWeeks + 1 };
      }
      return current.offsetWeeks <= 1
        ? { kind: 'latest' }
        : { kind: 'rolling_week', offsetWeeks: current.offsetWeeks - 1 };
    }
    if (current.kind === 'week_date') {
      const parsed = parseLocalDateStr(current.dateStr);
      if (!parsed) return { kind: 'latest' };
      const shifted = new Date(
        parsed.getFullYear(),
        parsed.getMonth(),
        parsed.getDate() + (direction === 'older' ? -7 : 7),
        12,
        0,
        0,
        0
      );
      if (direction === 'newer') {
        const shiftedMonday = getWeekMonday(shifted);
        const currentMonday = getWeekMonday(referenceDate);
        if (shiftedMonday.getTime() >= currentMonday.getTime()) {
          return { kind: 'latest' };
        }
      }
      return { kind: 'week_date', dateStr: toISODateStr(shifted) };
    }
    return { kind: 'latest' };
  }

  if (period === '1M') {
    const refYear = referenceDate.getFullYear();
    const refMonth = referenceDate.getMonth() + 1;

    if (current.kind === 'latest') {
      if (direction === 'newer') return { kind: 'latest' };
      const prev = new Date(refYear, refMonth - 2, 1);
      return { kind: 'month', year: prev.getFullYear(), month: prev.getMonth() + 1 };
    }

    if (current.kind === 'month') {
      const delta = direction === 'older' ? -1 : 1;
      const target = new Date(current.year, current.month - 1 + delta, 1);
      const y = target.getFullYear();
      const m = target.getMonth() + 1;
      if (direction === 'newer' && (y > refYear || (y === refYear && m >= refMonth))) {
        return { kind: 'latest' };
      }
      return { kind: 'month', year: y, month: m };
    }
    return { kind: 'latest' };
  }

  // period === '1Y'
  const refYear = referenceDate.getFullYear();
  if (current.kind === 'latest') {
    return direction === 'older' ? { kind: 'year', year: refYear - 1 } : { kind: 'latest' };
  }
  if (current.kind === 'year') {
    const nextYear = current.year + (direction === 'older' ? -1 : 1);
    if (direction === 'newer' && nextYear >= refYear) {
      return { kind: 'latest' };
    }
    return { kind: 'year', year: nextYear };
  }
  return { kind: 'latest' };
}

export function getSelectableYears(
  records: HealthRecord[],
  referenceDate: Date = new Date()
): number[] {
  const currentYear = referenceDate.getFullYear();
  let minYear = currentYear - 5;
  for (const r of records) {
    const d = new Date(r.recordedAt);
    if (!Number.isNaN(d.getTime())) {
      const y = d.getFullYear();
      if (y < minYear) minYear = y;
    }
  }
  const years: number[] = [];
  for (let y = currentYear; y >= minYear; y--) {
    years.push(y);
  }
  return years;
}

export function filterRecordsLastMonth(
  records: HealthRecord[],
  referenceDate: Date = new Date()
): HealthRecord[] {
  const startMs = referenceDate.getTime() - 30 * 24 * 60 * 60 * 1000;
  return sortRecordsDesc(
    records.filter((r) => {
      const t = new Date(r.recordedAt).getTime();
      return Number.isFinite(t) && t >= startMs;
    })
  );
}

function summarizeMetric(values: number[], decimals = 1): MetricSummary | null {
  if (values.length === 0) return null;
  const factor = Math.pow(10, decimals);
  const round = (n: number) => Math.round(n * factor) / factor;
  const sum = values.reduce((acc, v) => acc + v, 0);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const latest = values[values.length - 1];
  const first = values[0];
  return {
    avg: round(sum / values.length),
    min: round(min),
    max: round(max),
    latest: round(latest),
    delta: values.length > 1 ? round(latest - first) : null,
  };
}

export function computePeriodStats(orderedAscRecords: HealthRecord[]): PeriodStats {
  if (orderedAscRecords.length === 0) {
    return {
      count: 0,
      systolic: null,
      diastolic: null,
      heartRate: null,
      weightKg: null,
      bmi: null,
    };
  }

  const sysValues = orderedAscRecords
    .map((r) => r.systolic)
    .filter((v): v is number => typeof v === 'number');
  const diaValues = orderedAscRecords
    .map((r) => r.diastolic)
    .filter((v): v is number => typeof v === 'number');
  const hrValues = orderedAscRecords
    .map((r) => r.heartRate)
    .filter((v): v is number => typeof v === 'number');
  const weightValues = orderedAscRecords
    .map((r) => r.weightKg)
    .filter((v): v is number => typeof v === 'number');
  const bmiValues = orderedAscRecords
    .map((r) =>
      typeof r.heightCm === 'number' && typeof r.weightKg === 'number'
        ? calculateBmi(r.heightCm, r.weightKg)
        : 0
    )
    .filter((v) => v > 0);

  return {
    count: orderedAscRecords.length,
    systolic: summarizeMetric(sysValues, 0),
    diastolic: summarizeMetric(diaValues, 0),
    heartRate: summarizeMetric(hrValues, 0),
    weightKg: summarizeMetric(weightValues, 1),
    bmi: summarizeMetric(bmiValues, 1),
  };
}

export function buildTrendPoints(
  orderedAscRecords: HealthRecord[],
  period: TimePeriod
): ChartPoint[] {
  if (orderedAscRecords.length === 0) return [];

  if (period === '1Y' && orderedAscRecords.length > 45) {
    const buckets = new Map<string, HealthRecord[]>();
    for (const rec of orderedAscRecords) {
      const d = new Date(rec.recordedAt);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const arr = buckets.get(monthKey) ?? [];
      arr.push(rec);
      buckets.set(monthKey, arr);
    }

    const points: ChartPoint[] = [];
    for (const [key, list] of buckets.entries()) {
      const avgNullable = (fn: (r: HealthRecord) => number | null, dec = 0): number | null => {
        const vals = list.map(fn).filter((v): v is number => typeof v === 'number');
        if (vals.length === 0) return null;
        const raw = vals.reduce((s, v) => s + v, 0) / vals.length;
        const f = Math.pow(10, dec);
        return Math.round(raw * f) / f;
      };
      const last = list[list.length - 1];
      const [y, m] = key.split('-');
      const avgHeight = avgNullable((r) => r.heightCm, 1);
      const avgWeight = avgNullable((r) => r.weightKg, 1);
      points.push({
        id: `month-${key}`,
        timestamp: new Date(last.recordedAt).getTime(),
        label: `${Number(m)}月`,
        fullDateLabel: `${y}年${Number(m)}月平均 (${list.length}筆)`,
        systolic: avgNullable((r) => r.systolic, 0),
        diastolic: avgNullable((r) => r.diastolic, 0),
        heartRate: avgNullable((r) => r.heartRate, 0),
        heightCm: avgHeight,
        weightKg: avgWeight,
        bmi:
          avgHeight !== null && avgWeight !== null
            ? calculateBmi(avgHeight, avgWeight)
            : null,
      });
    }
    return points;
  }

  return orderedAscRecords.map((r) => {
    const d = new Date(r.recordedAt);
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const yy = String(d.getFullYear()).slice(-2);
    const label = period === '1Y' ? `${yy}/${month}/${day}` : `${month}/${day}`;
    return {
      id: r.id,
      timestamp: d.getTime(),
      label,
      fullDateLabel: `${d.getFullYear()}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')} ${hh}:${mm}`,
      systolic: r.systolic,
      diastolic: r.diastolic,
      heartRate: r.heartRate,
      heightCm: r.heightCm,
      weightKg: r.weightKg,
      bmi:
        typeof r.heightCm === 'number' && typeof r.weightKg === 'number'
          ? calculateBmi(r.heightCm, r.weightKg)
          : null,
    };
  });
}

export function buildSmoothCurvePath(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  if (coords.length === 2) {
    return `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)} L ${coords[1].x.toFixed(2)} ${coords[1].y.toFixed(2)}`;
  }

  // Monotone cubic Hermite / smooth Catmull-Rom spline with clamped control points so curves stay faithful without overshooting
  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const tension = 0.22;
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    // Clamp control point Y within local segment bounds + small margin to avoid unnatural overshoot
    const minY = Math.min(p1.y, p2.y);
    const maxY = Math.max(p1.y, p2.y);
    const safeCp1y = Math.max(minY - 6, Math.min(maxY + 6, cp1y));
    const safeCp2y = Math.max(minY - 6, Math.min(maxY + 6, cp2y));

    d += ` C ${cp1x.toFixed(2)} ${safeCp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${safeCp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export function toLocalDateTimeInputValue(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

export function formatDisplayDateTime(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { date: iso, time: '' };
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return {
    date: `${y}/${m}/${day}`,
    time: `${hh}:${mm}`,
  };
}

export function recordsToCsv(records: HealthRecord[]): string {
  const header = ['日期時間', '量測手臂', '收縮壓(mmHg)', '舒張壓(mmHg)', '心率(bpm)', '身高(cm)', '體重(kg)', 'BMI', '備註'];
  const rows = sortRecordsDesc(records).map((r) => {
    const { date, time } = formatDisplayDateTime(r.recordedAt);
    const bmi =
      typeof r.heightCm === 'number' && typeof r.weightKg === 'number'
        ? calculateBmi(r.heightCm, r.weightKg)
        : '';
    const noteEscaped = r.note ? `"${r.note.replace(/"/g, '""')}"` : '';
    return [
      `${date} ${time}`,
      formatArmLabel(r.arm),
      r.systolic ?? '',
      r.diastolic ?? '',
      r.heartRate ?? '',
      r.heightCm ?? '',
      r.weightKg ?? '',
      bmi,
      noteEscaped,
    ].join(',');
  });
  return '\uFEFF' + [header.join(','), ...rows].join('\n');
}

export interface CsvImportResult {
  records: Omit<HealthRecord, 'id'>[];
  skippedRows: number;
}

function parseCsvRows(csvText: string): string[][] {
  const normalized = csvText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((c) => c.trim() !== '')) {
    rows.push(row);
  }
  return rows;
}

function parseCsvDateTime(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const match = trimmed.match(
    /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/
  );
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = match[4] !== undefined ? Number(match[4]) : 0;
    const minute = match[5] !== undefined ? Number(match[5]) : 0;
    const second = match[6] !== undefined ? Number(match[6]) : 0;

    const dt = new Date(year, month - 1, day, hour, minute, second);
    if (
      dt.getFullYear() === year &&
      dt.getMonth() === month - 1 &&
      dt.getDate() === day &&
      dt.getHours() === hour &&
      dt.getMinutes() === minute
    ) {
      return toLocalDateTimeInputValue(dt);
    }
    return null;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return toLocalDateTimeInputValue(parsed);
}

function parseOptionalMetric(
  raw: string | undefined,
  options: { integer: boolean; min: number; max: number }
): { ok: boolean; value: number | null } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || trimmed === '--' || trimmed === '-') {
    return { ok: true, value: null };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return { ok: false, value: null };
  }
  if (options.integer && !Number.isInteger(num)) {
    return { ok: false, value: null };
  }
  if (num < options.min || num > options.max) {
    return { ok: false, value: null };
  }
  return {
    ok: true,
    value: options.integer ? num : Math.round(num * 10) / 10,
  };
}

export function parseRecordsFromCsv(csvText: string): CsvImportResult {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    return { records: [], skippedRows: 0 };
  }

  const firstRowNormalized = rows[0].map((c) => c.trim().toLowerCase());
  const hasHeader = firstRowNormalized.some(
    (c) =>
      c.includes('日期') ||
      c.includes('時間') ||
      c.includes('date') ||
      c.includes('recorded') ||
      c.includes('收縮壓') ||
      c.includes('systolic')
  );

  const findCol = (keywords: string[], fallbackIdx: number): number => {
    if (!hasHeader) return fallbackIdx;
    const idx = firstRowNormalized.findIndex((col) => keywords.some((kw) => col.includes(kw)));
    return idx;
  };

  const colMap = {
    recordedAt: findCol(['日期', '時間', 'date', 'recorded'], 0),
    arm: findCol(['手臂', '部位', 'arm'], 1),
    systolic: findCol(['收縮壓', 'systolic'], 2),
    diastolic: findCol(['舒張壓', 'diastolic'], 3),
    heartRate: findCol(['心率', '脈搏', 'heart'], 4),
    heightCm: findCol(['身高', 'height'], 5),
    weightKg: findCol(['體重', 'weight'], 6),
    note: findCol(['備註', 'note'], 8),
  };

  const dataRows = hasHeader ? rows.slice(1) : rows;
  const records: Omit<HealthRecord, 'id'>[] = [];
  let skippedRows = 0;

  for (const row of dataRows) {
    const getCell = (idx: number) => (idx >= 0 && idx < row.length ? row[idx] : '');

    const recordedAt = parseCsvDateTime(getCell(colMap.recordedAt));
    if (!recordedAt) {
      skippedRows++;
      continue;
    }

    const armRaw = getCell(colMap.arm).trim().toLowerCase();
    const arm: MeasurementArm =
      armRaw === '右手' || armRaw === 'right' || armRaw === 'r' ? 'right' : 'left';

    const sys = parseOptionalMetric(getCell(colMap.systolic), { integer: true, min: 60, max: 260 });
    const dia = parseOptionalMetric(getCell(colMap.diastolic), { integer: true, min: 30, max: 160 });
    const hr = parseOptionalMetric(getCell(colMap.heartRate), { integer: true, min: 30, max: 220 });
    const height = parseOptionalMetric(getCell(colMap.heightCm), { integer: false, min: 50, max: 250 });
    const weight = parseOptionalMetric(getCell(colMap.weightKg), { integer: false, min: 20, max: 300 });

    if (!sys.ok || !dia.ok || !hr.ok || !height.ok || !weight.ok) {
      skippedRows++;
      continue;
    }

    if (sys.value !== null && dia.value !== null && sys.value <= dia.value) {
      skippedRows++;
      continue;
    }

    const hasAnyValue =
      sys.value !== null ||
      dia.value !== null ||
      hr.value !== null ||
      height.value !== null ||
      weight.value !== null;

    if (!hasAnyValue) {
      skippedRows++;
      continue;
    }

    const rawNote = getCell(colMap.note).trim();
    records.push({
      recordedAt,
      arm,
      systolic: sys.value,
      diastolic: dia.value,
      heartRate: hr.value,
      heightCm: height.value,
      weightKg: weight.value,
      note: rawNote ? rawNote.slice(0, 120) : undefined,
    });
  }

  return { records, skippedRows };
}

function getRecordFingerprint(r: Omit<HealthRecord, 'id'>): string {
  return [
    r.recordedAt,
    r.arm,
    r.systolic ?? '',
    r.diastolic ?? '',
    r.heartRate ?? '',
    r.heightCm ?? '',
    r.weightKg ?? '',
  ].join('|');
}

export function mergeImportedRecords(
  existing: HealthRecord[],
  imported: Omit<HealthRecord, 'id'>[],
  createId: (index: number) => string = (idx) =>
    `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`
): { nextRecords: HealthRecord[]; addedCount: number; duplicateCount: number } {
  const seen = new Set(existing.map((r) => getRecordFingerprint(r)));
  const additions: HealthRecord[] = [];
  let duplicateCount = 0;

  imported.forEach((item, idx) => {
    const fp = getRecordFingerprint(item);
    if (seen.has(fp)) {
      duplicateCount++;
      return;
    }
    seen.add(fp);
    additions.push({
      ...item,
      id: createId(idx),
    });
  });

  return {
    nextRecords: sortRecordsDesc([...additions, ...existing]),
    addedCount: additions.length,
    duplicateCount,
  };
}

export function generateSeedRecords(referenceDate: Date = new Date()): HealthRecord[] {
  const records: HealthRecord[] = [];
  const heightCm = 172;

  const dayOffsets: number[] = [
    0, 1, 2, 3, 4, 5, 6,
    8, 10, 12, 15, 18, 21, 24, 27, 29,
    35, 45, 58, 72, 88, 105, 122, 140, 158, 175, 194, 212, 230, 250, 270, 290, 310, 330, 350,
  ];

  dayOffsets.forEach((daysAgo, idx) => {
    const d = new Date(referenceDate.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    const minuteOffset = (idx * 17) % 45;
    d.setHours(8, minuteOffset, 0, 0);
    if (d.getTime() > referenceDate.getTime()) {
      d.setTime(referenceDate.getTime() - (idx + 1) * 3600 * 1000);
    }

    const progress = 1 - daysAgo / 365;
    const wave = Math.sin(idx * 1.15) * 3;
    const waveSm = Math.cos(idx * 0.85) * 2;

    const systolic = Math.round(128 - progress * 9 + wave);
    const diastolic = Math.round(83 - progress * 6 + waveSm);
    const heartRate = Math.round(74 - progress * 4 + Math.sin(idx * 1.6) * 4);
    const weightKg = Math.round((72.2 - progress * 3.8 + Math.sin(idx * 0.7) * 0.4) * 10) / 10;

    const notes = ['晨間靜息測量', '運動後休息30分', '晚餐前紀錄', '例行量測'];
    records.push({
      id: `seed-${daysAgo}`,
      recordedAt: toLocalDateTimeInputValue(d),
      arm: 'left',
      systolic,
      diastolic,
      heartRate,
      heightCm,
      weightKg,
      note: idx % 3 === 0 ? notes[idx % notes.length] : undefined,
    });
  });

  return sortRecordsDesc(records);
}

export const ALL_WEEKDAYS = [1, 2, 3, 4, 5, 6, 0] as const;

export const WEEKDAY_SHORT_LABELS: Record<number, string> = {
  1: '一',
  2: '二',
  3: '三',
  4: '四',
  5: '五',
  6: '六',
  0: '日',
};

export interface MedicationReminder {
  id: string;
  name: string;
  pillsPerDose: number;
  times: string[]; // sorted unique HH:mm (length = doses per day)
  daysOfWeek?: number[]; // 0=Sun..6=Sat; omitted or all 7 means every day
  enabled: boolean;
}

export type MedicationDailyLogs = Record<string, Record<string, string[]>>;

const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export function normalizeMedicationDays(days?: number[]): number[] {
  if (!days) return [...ALL_WEEKDAYS];
  const validSet = new Set(
    days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
  );
  return ALL_WEEKDAYS.filter((d) => validSet.has(d));
}

export function isMedicationScheduledOnDay(
  med: Pick<MedicationReminder, 'daysOfWeek'>,
  dayOfWeek: number
): boolean {
  if (!med.daysOfWeek || med.daysOfWeek.length === 0) {
    return true;
  }
  return med.daysOfWeek.includes(dayOfWeek);
}

export function formatMedicationDaysLabel(days?: number[]): string {
  const normalized = normalizeMedicationDays(days);
  if (normalized.length === 0 || normalized.length === ALL_WEEKDAYS.length) {
    return '每天';
  }
  if (
    normalized.length === 5 &&
    [1, 2, 3, 4, 5].every((d, idx) => normalized[idx] === d)
  ) {
    return '週一至週五';
  }
  if (normalized.length === 2 && normalized[0] === 6 && normalized[1] === 0) {
    return '週末';
  }
  return `週${normalized.map((d) => WEEKDAY_SHORT_LABELS[d]).join('、')}`;
}

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function normalizeMedicationTimes(times: string[]): string[] {
  const valid = times
    .map((t) => t.trim())
    .filter((t) => TIME_HHMM_REGEX.test(t));
  return Array.from(new Set(valid)).sort((a, b) => a.localeCompare(b));
}

const DEFAULT_DOSE_PRESETS: Record<number, string[]> = {
  1: ['08:00'],
  2: ['08:00', '20:00'],
  3: ['08:00', '12:30', '19:00'],
  4: ['08:00', '12:00', '17:00', '21:00'],
  5: ['07:30', '11:00', '14:30', '18:00', '21:30'],
  6: ['07:00', '10:00', '13:00', '16:00', '19:00', '22:00'],
};

export function getSuggestedTimesForCount(count: number, currentTimes: string[] = []): string[] {
  const safeCount = Math.max(1, Math.min(8, Math.round(count)));
  const cleanCurrent = currentTimes.filter((t) => TIME_HHMM_REGEX.test(t));
  if (cleanCurrent.length === safeCount) {
    return cleanCurrent;
  }
  if (cleanCurrent.length > safeCount) {
    return cleanCurrent.slice(0, safeCount);
  }
  const preset = DEFAULT_DOSE_PRESETS[safeCount] ?? DEFAULT_DOSE_PRESETS[4];
  const result = [...cleanCurrent];
  for (const candidate of preset) {
    if (result.length >= safeCount) break;
    if (!result.includes(candidate)) {
      result.push(candidate);
    }
  }
  let fallbackHour = 8;
  while (result.length < safeCount && fallbackHour < 24) {
    const t = `${String(fallbackHour).padStart(2, '0')}:00`;
    if (!result.includes(t)) {
      result.push(t);
    }
    fallbackHour++;
  }
  return result.sort((a, b) => a.localeCompare(b));
}

export function findDueMedications(
  medications: MedicationReminder[],
  currentHHMM: string,
  currentDayOfWeek?: number
): MedicationReminder[] {
  if (!TIME_HHMM_REGEX.test(currentHHMM)) return [];
  return medications.filter(
    (m) =>
      m.enabled &&
      m.times.includes(currentHHMM) &&
      (typeof currentDayOfWeek !== 'number' || isMedicationScheduledOnDay(m, currentDayOfWeek))
  );
}

export function mergeMedicationsForAlert(
  medications: MedicationReminder[],
  triggerTime: string,
  primaryMed?: MedicationReminder,
  currentDayOfWeek?: number
): MedicationReminder[] {
  const due = findDueMedications(medications, triggerTime, currentDayOfWeek);
  if (!primaryMed) return due;

  const primaryDays = normalizeMedicationDays(primaryMed.daysOfWeek);
  const others = due.filter((m) => {
    if (m.id === primaryMed.id) return false;
    if (typeof currentDayOfWeek === 'number') return true;
    const otherDays = normalizeMedicationDays(m.daysOfWeek);
    return otherDays.some((d) => primaryDays.includes(d));
  });
  const resolvedPrimary = medications.find((m) => m.id === primaryMed.id) ?? primaryMed;
  return [resolvedPrimary, ...others];
}

export function filterPendingAlertMedications(
  alertMeds: MedicationReminder[],
  allMedications: MedicationReminder[],
  triggerTime: string,
  dayLogs: Record<string, string[]> = {}
): MedicationReminder[] {
  return alertMeds
    .map((m) => allMedications.find((cur) => cur.id === m.id) ?? m)
    .filter((m) => {
      const stillExists = allMedications.some((cur) => cur.id === m.id);
      if (!stillExists) return false;
      const takenTimes = dayLogs[m.id] ?? [];
      return !takenTimes.includes(triggerTime);
    });
}

export function toggleMedicationDoseTime(
  logs: MedicationDailyLogs,
  dateKey: string,
  medicationId: string,
  doseTime: string
): MedicationDailyLogs {
  const dayLogs = logs[dateKey] ?? {};
  const existing = dayLogs[medicationId] ?? [];
  const exists = existing.includes(doseTime);
  const nextMedLogs = exists
    ? existing.filter((t) => t !== doseTime)
    : [...existing, doseTime];

  return {
    ...logs,
    [dateKey]: {
      ...dayLogs,
      [medicationId]: nextMedLogs,
    },
  };
}

export function isMeasurementReminderDue(
  reminder: { enabled: boolean; times: string[]; daysOfWeek?: number[] },
  currentHHMM: string,
  dayOfWeek: number
): boolean {
  if (!reminder.enabled || !TIME_HHMM_REGEX.test(currentHHMM)) {
    return false;
  }
  if (!reminder.times.includes(currentHHMM)) {
    return false;
  }
  if (!reminder.daysOfWeek || reminder.daysOfWeek.length === 0) {
    return true;
  }
  return reminder.daysOfWeek.includes(dayOfWeek);
}

export interface AlertDeliveryPreferences {
  notification: boolean;
  popup: boolean;
}

export interface AlertDispatchDecision {
  showPopup: boolean;
  sendNotification: boolean;
}

export function resolveMeasurementAlertDispatch(
  prefs: AlertDeliveryPreferences,
  isScreenOff: boolean
): AlertDispatchDecision {
  return {
    showPopup: !isScreenOff && prefs.popup,
    sendNotification: isScreenOff ? prefs.notification || prefs.popup : prefs.notification,
  };
}

export function resolveMedicationAlertDispatch(
  prefs: AlertDeliveryPreferences,
  isScreenOff: boolean
): AlertDispatchDecision {
  return {
    showPopup: prefs.popup,
    sendNotification: isScreenOff ? prefs.notification || prefs.popup : prefs.notification,
  };
}
