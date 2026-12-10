import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSmoothCurvePath,
  buildTrendPoints,
  calculateBmi,
  classifyBloodPressure,
  classifyBmi,
  classifyHeartRate,
  computeEffectiveAge,
  computePeriodStats,
  filterRecordsByDateQuery,
  filterRecordsByPeriod,
  filterRecordsByRange,
  filterRecordsLastMonth,
  filterPendingAlertMedications,
  findDueMedications,
  formatMedicationDaysLabel,
  generateSeedRecords,
  getAgeBpReferenceRange,
  getAgeHrReferenceRange,
  getBmiReferenceRange,
  getSelectableYears,
  getSuggestedTimesForCount,
  getWeightReferenceRange,
  isHomeDraftExpired,
  isMeasurementReminderDue,
  mergeImportedRecords,
  mergeMedicationsForAlert,
  normalizeMedicationDays,
  normalizeMedicationTimes,
  parseRecordsFromCsv,
  recordsToCsv,
  resolveMeasurementAlertDispatch,
  resolveMedicationAlertDispatch,
  resolvePeriodRange,
  stepPeriodSelection,
  toggleMedicationDoseTime,
  validateEntryInput,
} from './healthMetrics';

test('calculateBmi computes BMI accurately to 1 decimal place', () => {
  assert.equal(calculateBmi(172, 68.5), 23.2);
  assert.equal(calculateBmi(180, 81), 25);
  assert.equal(calculateBmi(0, 70), 0);
});

test('computeEffectiveAge increments age by 1 every calendar year', () => {
  assert.equal(computeEffectiveAge(null, null, new Date('2026-12-05')), null);
  assert.equal(computeEffectiveAge(30, 2026, new Date('2026-12-05')), 30);
  assert.equal(computeEffectiveAge(30, 2026, new Date('2027-01-01')), 31);
  assert.equal(computeEffectiveAge(30, 2026, new Date('2031-06-15')), 35);
});

test('isHomeDraftExpired keeps same-day drafts and expires after 1 day', () => {
  const morning = new Date('2026-12-06T08:00:00').getTime();
  assert.equal(isHomeDraftExpired(morning, new Date('2026-12-06T20:30:00')), false);
  assert.equal(isHomeDraftExpired(morning, new Date('2026-12-07T00:05:00')), true);
  assert.equal(isHomeDraftExpired(morning, new Date('2026-12-07T08:00:00')), true);
  assert.equal(isHomeDraftExpired(0, new Date('2026-12-06T08:00:00')), true);
});

test('getAgeBpReferenceRange returns age-appropriate systolic and diastolic bounds', () => {
  assert.deepEqual(getAgeBpReferenceRange(null), {
    ageLabel: '一般成人',
    sysMin: 90,
    sysMax: 120,
    diaMin: 60,
    diaMax: 80,
  });
  assert.deepEqual(getAgeBpReferenceRange(10), {
    ageLabel: '10 歲',
    sysMin: 90,
    sysMax: 115,
    diaMin: 55,
    diaMax: 75,
  });
  assert.deepEqual(getAgeBpReferenceRange(30), {
    ageLabel: '30 歲',
    sysMin: 90,
    sysMax: 120,
    diaMin: 60,
    diaMax: 80,
  });
  assert.deepEqual(getAgeBpReferenceRange(65), {
    ageLabel: '65 歲',
    sysMin: 100,
    sysMax: 130,
    diaMin: 60,
    diaMax: 85,
  });
});

test('getAgeHrReferenceRange and getWeightReferenceRange compute clinical bounds', () => {
  assert.deepEqual(getAgeHrReferenceRange(null), { ageLabel: '一般成人', min: 60, max: 100 });
  assert.deepEqual(getAgeHrReferenceRange(8), { ageLabel: '8 歲', min: 70, max: 110 });
  assert.deepEqual(getAgeHrReferenceRange(65), { ageLabel: '65 歲', min: 60, max: 100 });

  assert.deepEqual(getWeightReferenceRange(172, 65), {
    label: '65 歲 · 身高 172 cm 正常體重',
    min: 54.7,
    max: 71,
  });
  assert.equal(getWeightReferenceRange(0, 30), null);

  assert.deepEqual(getBmiReferenceRange(null), { ageLabel: '一般成人', min: 18.5, max: 24 });
  assert.deepEqual(getBmiReferenceRange(10), { ageLabel: '10 歲', min: 15, max: 22 });
  assert.deepEqual(getBmiReferenceRange(30), { ageLabel: '30 歲', min: 18.5, max: 24 });
});

test('clinical classification helpers categorize BP, HR, and BMI properly', () => {
  assert.deepEqual(classifyBloodPressure(116, 74), { label: '正常', tone: 'normal' });
  assert.deepEqual(classifyBloodPressure(125, 76), { label: '血壓偏高', tone: 'elevated' });
  assert.deepEqual(classifyBloodPressure(134, 84), { label: '高血壓一期', tone: 'warning' });
  assert.deepEqual(classifyBloodPressure(148, 94), { label: '高血壓二期', tone: 'alert' });
  assert.deepEqual(classifyHeartRate(72), { label: '正常', tone: 'normal' });
  assert.deepEqual(classifyHeartRate(54), { label: '偏慢', tone: 'elevated' });
  assert.deepEqual(classifyHeartRate(108), { label: '偏快', tone: 'warning' });
  assert.deepEqual(classifyBmi(22.4), { label: '健康體位', tone: 'normal' });
  assert.deepEqual(classifyBmi(25.2), { label: '過重', tone: 'warning' });
});

test('validateEntryInput validates arm, ranges, partial entries, and systolic > diastolic', () => {
  const invalid = validateEntryInput({
    recordedAt: '2026-12-05T08:00',
    arm: 'left',
    systolic: '80',
    diastolic: '90',
    heartRate: '250',
    heightCm: '10',
    weightKg: '68',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.systolic);
  assert.ok(invalid.errors.heartRate);
  assert.ok(invalid.errors.heightCm);

  const allEmptyHome = validateEntryInput({
    recordedAt: '2026-12-05T08:00',
    arm: 'left',
    systolic: '',
    diastolic: '',
    heartRate: '',
    heightCm: '172',
    weightKg: '',
  });
  assert.equal(allEmptyHome.valid, false);
  assert.equal(allEmptyHome.errors.systolic, '請輸入收縮壓');
  assert.equal(allEmptyHome.errors.diastolic, '請輸入舒張壓');
  assert.equal(allEmptyHome.errors.heartRate, '請輸入心率');
  assert.equal(allEmptyHome.errors.weightKg, '請輸入體重');

  const weightOnly = validateEntryInput({
    recordedAt: '2026-12-05T08:30',
    arm: 'left',
    systolic: '',
    diastolic: '',
    heartRate: '',
    heightCm: '172',
    weightKg: '68.5',
  });
  assert.equal(weightOnly.valid, true);
  assert.equal(weightOnly.parsed?.systolic, null);
  assert.equal(weightOnly.parsed?.diastolic, null);
  assert.equal(weightOnly.parsed?.heartRate, null);
  assert.equal(weightOnly.parsed?.weightKg, 68.5);

  const systolicOnly = validateEntryInput({
    recordedAt: '2026-12-05T08:30',
    arm: 'right',
    systolic: '122',
    diastolic: '',
    heartRate: '',
    heightCm: '',
    weightKg: '',
  });
  assert.equal(systolicOnly.valid, true);
  assert.equal(systolicOnly.parsed?.systolic, 122);
  assert.equal(systolicOnly.parsed?.diastolic, null);

  const valid = validateEntryInput({
    recordedAt: '2026-12-05T08:30',
    arm: 'right',
    systolic: '122',
    diastolic: '78',
    heartRate: '70',
    heightCm: '172',
    weightKg: '68.5',
    note: '  晨間測量  ',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.parsed?.arm, 'right');
  assert.equal(valid.parsed?.systolic, 122);
  assert.equal(valid.parsed?.note, '晨間測量');

  const partial = validateEntryInput(
    {
      recordedAt: '2026-12-05T08:30',
      arm: 'left',
      systolic: '120',
      diastolic: '80',
      heartRate: '',
      heightCm: '',
      weightKg: '68',
    },
    { bp: true, heartRate: false, weight: true, height: false }
  );
  assert.equal(partial.valid, true);
  assert.equal(partial.parsed?.heartRate, null);
  assert.equal(partial.parsed?.heightCm, null);
  assert.equal(partial.parsed?.systolic, 120);
});

test('filterRecordsByDateQuery finds records by day number, month/day, or full date', () => {
  const ref = new Date('2026-12-05T12:00:00');
  const seed = generateSeedRecords(ref);

  const day5 = filterRecordsByDateQuery(seed, '5號');
  assert.ok(day5.length >= 1);
  assert.ok(day5.every((r) => new Date(r.recordedAt).getDate() === 5));

  const dec4 = filterRecordsByDateQuery(seed, '12/4');
  assert.equal(dec4.length, 1);
  assert.ok(dec4[0].recordedAt.startsWith('2026-12-04'));

  const isoDate = filterRecordsByDateQuery(seed, '2026-12-03');
  assert.equal(isoDate.length, 1);
  assert.ok(isoDate[0].recordedAt.startsWith('2026-12-03'));
});

test('filterRecordsByPeriod, computePeriodStats, and buildSmoothCurvePath work across 1W/1M/1Y', () => {
  const ref = new Date('2026-12-05T12:00:00');
  const seed = generateSeedRecords(ref);

  const week = filterRecordsByPeriod(seed, '1W', ref);
  const month = filterRecordsByPeriod(seed, '1M', ref);
  const year = filterRecordsByPeriod(seed, '1Y', ref);

  assert.equal(week.length, 7);
  assert.equal(month.length, 16);
  assert.equal(year.length, seed.length);

  const lastMonth = filterRecordsLastMonth(seed, ref);
  assert.equal(lastMonth.length, 16);
  assert.ok(new Date(lastMonth[0].recordedAt) >= new Date(lastMonth[lastMonth.length - 1].recordedAt));

  const weekStats = computePeriodStats(week);
  assert.equal(weekStats.count, 7);
  assert.ok(weekStats.systolic && weekStats.systolic.avg > 100);

  const weekPoints = buildTrendPoints(week, '1W');
  assert.equal(weekPoints.length, 7);

  const curve = buildSmoothCurvePath([
    { x: 0, y: 100 },
    { x: 50, y: 80 },
    { x: 100, y: 90 },
  ]);
  assert.ok(curve.startsWith('M 0.00 100.00 C '));
});

test('recordsToCsv exports BOM-prefixed UTF-8 CSV including measurement arm', () => {
  const ref = new Date('2026-12-05T12:00:00');
  const seed = generateSeedRecords(ref).slice(0, 2);
  const csv = recordsToCsv(seed);
  assert.ok(csv.startsWith('\uFEFF日期時間,量測手臂,收縮壓(mmHg),舒張壓(mmHg)'));
  assert.ok(csv.includes('左手'));
  assert.equal(csv.trim().split('\n').length, 3);
});

test('parseRecordsFromCsv round-trips exported CSV, handles quoted notes and partial rows, and skips invalid rows', () => {
  const exported = recordsToCsv([
    {
      id: 'r1',
      recordedAt: '2026-12-05T08:30',
      arm: 'right',
      systolic: 124,
      diastolic: 78,
      heartRate: 71,
      heightCm: 172,
      weightKg: 68.4,
      note: '晨間, "靜息"測量',
    },
    {
      id: 'r2',
      recordedAt: '2026-12-04T21:15',
      arm: 'left',
      systolic: null,
      diastolic: null,
      heartRate: null,
      heightCm: null,
      weightKg: 68.1,
    },
  ]);

  const parsed = parseRecordsFromCsv(exported);
  assert.equal(parsed.skippedRows, 0);
  assert.equal(parsed.records.length, 2);
  assert.equal(parsed.records[0].recordedAt, '2026-12-05T08:30');
  assert.equal(parsed.records[0].arm, 'right');
  assert.equal(parsed.records[0].systolic, 124);
  assert.equal(parsed.records[0].note, '晨間, "靜息"測量');
  assert.equal(parsed.records[1].weightKg, 68.1);
  assert.equal(parsed.records[1].systolic, null);

  const mixed = [
    '日期時間,量測手臂,收縮壓(mmHg),舒張壓(mmHg),心率(bpm),身高(cm),體重(kg),BMI,備註',
    'invalid-date,左手,120,80,70,170,65,22.5,',
    '2026/12/03 07:00,左手,80,95,70,170,65,,收縮壓低於舒張壓',
    '2026-12-02 09:05,左手,118,76,,,,',
  ].join('\n');
  const mixedRes = parseRecordsFromCsv(mixed);
  assert.equal(mixedRes.skippedRows, 2);
  assert.equal(mixedRes.records.length, 1);
  assert.equal(mixedRes.records[0].recordedAt, '2026-12-02T09:05');
});

test('mergeImportedRecords deduplicates identical records and sorts descending', () => {
  const existing = [
    {
      id: 'e1',
      recordedAt: '2026-12-05T08:30',
      arm: 'left' as const,
      systolic: 120,
      diastolic: 78,
      heartRate: 70,
      heightCm: 172,
      weightKg: 68.5,
    },
  ];

  const merged = mergeImportedRecords(
    existing,
    [
      {
        recordedAt: '2026-12-05T08:30',
        arm: 'left',
        systolic: 120,
        diastolic: 78,
        heartRate: 70,
        heightCm: 172,
        weightKg: 68.5,
      },
      {
        recordedAt: '2026-12-06T08:00',
        arm: 'right',
        systolic: 118,
        diastolic: 74,
        heartRate: 68,
        heightCm: 172,
        weightKg: 68.2,
      },
    ],
    (i) => `imp-${i}`
  );

  assert.equal(merged.addedCount, 1);
  assert.equal(merged.duplicateCount, 1);
  assert.equal(merged.nextRecords.length, 2);
  assert.equal(merged.nextRecords[0].id, 'imp-1');
  assert.equal(merged.nextRecords[1].id, 'e1');
});

test('resolvePeriodRange, stepPeriodSelection, and filterRecordsByRange support browsing previous weeks, months, and years', () => {
  const ref = new Date('2026-12-08T12:00:00');
  const seed = generateSeedRecords(ref);

  // 1W stepping backward & searching a specific past date
  const prevWeekSel = stepPeriodSelection('1W', { kind: 'latest' }, 'older', ref);
  assert.deepEqual(prevWeekSel, { kind: 'rolling_week', offsetWeeks: 1 });
  const prevWeekRange = resolvePeriodRange('1W', prevWeekSel, ref);
  const prevWeekRecs = filterRecordsByRange(seed, prevWeekRange.startMs, prevWeekRange.endMs);
  assert.ok(prevWeekRecs.length >= 1);
  assert.equal(prevWeekRange.isLatest, false);

  const searchedWeekRange = resolvePeriodRange('1W', { kind: 'week_date', dateStr: '2026-11-18' }, ref);
  assert.equal(searchedWeekRange.displayLabel, '2026/11/16 – 2026/11/22');
  const searchedWeekRecs = filterRecordsByRange(seed, searchedWeekRange.startMs, searchedWeekRange.endMs);
  assert.ok(searchedWeekRecs.length >= 1);

  // Stepping forward from offsetWeeks: 1 returns to latest
  assert.deepEqual(stepPeriodSelection('1W', prevWeekSel, 'newer', ref), { kind: 'latest' });

  // 1M stepping backward goes to previous calendar month (Nov 2026), then Oct 2026
  const prevMonthSel = stepPeriodSelection('1M', { kind: 'latest' }, 'older', ref);
  assert.deepEqual(prevMonthSel, { kind: 'month', year: 2026, month: 11 });
  const novRange = resolvePeriodRange('1M', prevMonthSel, ref);
  assert.equal(novRange.displayLabel, '2026年11月');
  const novRecs = filterRecordsByRange(seed, novRange.startMs, novRange.endMs);
  assert.ok(novRecs.every((r) => r.recordedAt.startsWith('2026-11')));

  const octSel = stepPeriodSelection('1M', prevMonthSel, 'older', ref);
  assert.deepEqual(octSel, { kind: 'month', year: 2026, month: 10 });
  assert.deepEqual(stepPeriodSelection('1M', prevMonthSel, 'newer', ref), { kind: 'latest' });

  // 1Y stepping backward goes to 2025, and getSelectableYears includes record years
  const prevYearSel = stepPeriodSelection('1Y', { kind: 'latest' }, 'older', ref);
  assert.deepEqual(prevYearSel, { kind: 'year', year: 2025 });
  const year2025Range = resolvePeriodRange('1Y', prevYearSel, ref);
  assert.equal(year2025Range.displayLabel, '2025年');
  const year2025Recs = filterRecordsByRange(seed, year2025Range.startMs, year2025Range.endMs);
  assert.equal(year2025Recs.length, 1);
  assert.ok(year2025Recs[0].recordedAt.startsWith('2025-'));
  assert.deepEqual(stepPeriodSelection('1Y', prevYearSel, 'newer', ref), { kind: 'latest' });

  const years = getSelectableYears(seed, ref);
  assert.ok(years.includes(2026) && years.includes(2025));
});

test('medication reminder helpers normalize times, find due medications, and toggle daily dose circles', () => {
  assert.deepEqual(normalizeMedicationTimes(['20:00', '08:00', '08:00', 'invalid']), ['08:00', '20:00']);
  assert.deepEqual(getSuggestedTimesForCount(3), ['08:00', '12:30', '19:00']);
  assert.deepEqual(getSuggestedTimesForCount(3, ['07:30']), ['07:30', '08:00', '12:30']);

  const meds = [
    { id: 'm1', name: '降血壓藥', pillsPerDose: 1, times: ['08:00', '20:00'], enabled: true },
    { id: 'm2', name: '維他命', pillsPerDose: 2, times: ['08:00'], enabled: false },
    { id: 'm3', name: '葉黃素', pillsPerDose: 1, times: ['12:30'], enabled: true },
  ];

  const dueAt8 = findDueMedications(meds, '08:00');
  assert.equal(dueAt8.length, 1);
  assert.equal(dueAt8[0].id, 'm1');

  const medsOverlap = [
    { id: 'm1', name: '降血壓藥', pillsPerDose: 1, times: ['08:00', '20:00'], enabled: true },
    { id: 'm2', name: '維他命 D', pillsPerDose: 2, times: ['08:00'], enabled: true },
    { id: 'm3', name: '葉黃素', pillsPerDose: 1, times: ['12:30'], enabled: true },
  ];
  const mergedAt8 = mergeMedicationsForAlert(medsOverlap, '08:00', medsOverlap[0]);
  assert.deepEqual(
    mergedAt8.map((m) => m.id),
    ['m1', 'm2']
  );

  const pendingAfterM1Taken = filterPendingAlertMedications(mergedAt8, medsOverlap, '08:00', {
    m1: ['08:00'],
  });
  assert.deepEqual(
    pendingAfterM1Taken.map((m) => m.id),
    ['m2']
  );

  let logs = toggleMedicationDoseTime({}, '2026-12-08', 'm1', '08:00');
  assert.deepEqual(logs['2026-12-08']['m1'], ['08:00']);
  logs = toggleMedicationDoseTime(logs, '2026-12-08', 'm1', '20:00');
  assert.deepEqual(logs['2026-12-08']['m1'], ['08:00', '20:00']);
  logs = toggleMedicationDoseTime(logs, '2026-12-08', 'm1', '08:00');
  assert.deepEqual(logs['2026-12-08']['m1'], ['20:00']);

  // Weekday scheduling normalization, label formatting, and due filtering
  assert.deepEqual(normalizeMedicationDays([5, 1, 3, 1, 9]), [1, 3, 5]);
  assert.equal(formatMedicationDaysLabel([1, 2, 3, 4, 5, 6, 0]), '每天');
  assert.equal(formatMedicationDaysLabel([1, 2, 3, 4, 5]), '週一至週五');
  assert.equal(formatMedicationDaysLabel([6, 0]), '週末');
  assert.equal(formatMedicationDaysLabel([1, 3, 5]), '週一、三、五');

  const weekdayMeds = [
    { id: 'w1', name: '週一三五藥', pillsPerDose: 1, times: ['08:00'], daysOfWeek: [1, 3, 5], enabled: true },
    { id: 'w2', name: '週末藥', pillsPerDose: 1, times: ['08:00'], daysOfWeek: [6, 0], enabled: true },
    { id: 'w3', name: '每日藥', pillsPerDose: 1, times: ['08:00'], enabled: true },
  ];
  assert.deepEqual(
    findDueMedications(weekdayMeds, '08:00', 1).map((m) => m.id),
    ['w1', 'w3']
  );
  assert.deepEqual(
    findDueMedications(weekdayMeds, '08:00', 0).map((m) => m.id),
    ['w2', 'w3']
  );
  assert.deepEqual(
    mergeMedicationsForAlert(weekdayMeds, '08:00', weekdayMeds[0]).map((m) => m.id),
    ['w1', 'w3']
  );

  // Measurement reminder multi-time & weekday scheduling
  const measReminder = {
    enabled: true,
    times: ['08:00', '20:30'],
    daysOfWeek: [1, 3, 5],
  };
  assert.equal(isMeasurementReminderDue(measReminder, '08:00', 1), true);
  assert.equal(isMeasurementReminderDue(measReminder, '20:30', 5), true);
  assert.equal(isMeasurementReminderDue(measReminder, '08:00', 2), false);
  assert.equal(isMeasurementReminderDue(measReminder, '12:00', 1), false);
  assert.equal(isMeasurementReminderDue({ ...measReminder, enabled: false }, '08:00', 1), false);

  // Alert delivery dispatch (screen on vs screen off & user channel checkboxes)
  assert.deepEqual(resolveMeasurementAlertDispatch({ notification: true, popup: true }, false), {
    showPopup: true,
    sendNotification: true,
  });
  assert.deepEqual(resolveMeasurementAlertDispatch({ notification: true, popup: true }, true), {
    showPopup: false,
    sendNotification: true,
  });
  assert.deepEqual(resolveMeasurementAlertDispatch({ notification: false, popup: true }, true), {
    showPopup: false,
    sendNotification: true,
  });
  assert.deepEqual(resolveMeasurementAlertDispatch({ notification: true, popup: false }, false), {
    showPopup: false,
    sendNotification: true,
  });
  assert.deepEqual(resolveMeasurementAlertDispatch({ notification: false, popup: false }, true), {
    showPopup: false,
    sendNotification: false,
  });

  assert.deepEqual(resolveMedicationAlertDispatch({ notification: true, popup: true }, true), {
    showPopup: true,
    sendNotification: true,
  });
  assert.deepEqual(resolveMedicationAlertDispatch({ notification: false, popup: true }, true), {
    showPopup: true,
    sendNotification: true,
  });
  assert.deepEqual(resolveMedicationAlertDispatch({ notification: true, popup: false }, false), {
    showPopup: false,
    sendNotification: true,
  });
  assert.deepEqual(resolveMedicationAlertDispatch({ notification: false, popup: false }, true), {
    showPopup: false,
    sendNotification: false,
  });
});
