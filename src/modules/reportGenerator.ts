import { computeDailySummary, getLocalDateKey, shiftDateKey } from './dailyStats';
import { DailySummary, GoalSettings, SessionRecord } from './types';

export interface WeeklyReport {
  startDateKey: string;
  endDateKey: string;
  days: DailySummary[];
  totalScreenMs: number;
  totalStudyMs: number;
  totalCustomMs: number;
  totalActiveMs: number;
  averageDailyActiveMs: number;
  totalEyeBreaks: number;
  totalSessions: number;
}

export interface MonthlyWeekBucket {
  label: string;
  screenTimeMs: number;
  studyTimeMs: number;
  customTimeMs: number;
  totalActiveMs: number;
  eyeBreaks: number;
}

export interface MonthlyReport {
  year: number;
  month: number; // 0-indexed (0..11)
  days: DailySummary[];
  totalScreenMs: number;
  totalStudyMs: number;
  totalCustomMs: number;
  totalActiveMs: number;
  averageDailyActiveMs: number;
  totalEyeBreaks: number;
  totalSessions: number;
  mostActiveDay: DailySummary | null;
  weeklyBreakdown: MonthlyWeekBucket[];
}

export function generateWeeklyReport(
  sessions: SessionRecord[],
  anchorEndDateKey: string,
  goals: GoalSettings
): WeeklyReport {
  const days: DailySummary[] = [];
  for (let i = 6; i >= 0; i--) {
    const dateKey = shiftDateKey(anchorEndDateKey, -i);
    days.push(computeDailySummary(sessions, dateKey, goals));
  }

  let totalScreenMs = 0;
  let totalStudyMs = 0;
  let totalCustomMs = 0;
  let totalActiveMs = 0;
  let totalEyeBreaks = 0;
  let totalSessions = 0;

  for (const d of days) {
    totalScreenMs += d.screenTimeMs;
    totalStudyMs += d.studyTimeMs;
    totalCustomMs += d.customTimeMs;
    totalActiveMs += d.totalActiveMs;
    totalEyeBreaks += d.completedEyeBreaks;
    totalSessions += d.totalSessions;
  }

  return {
    startDateKey: days[0]?.dateKey ?? anchorEndDateKey,
    endDateKey: days[days.length - 1]?.dateKey ?? anchorEndDateKey,
    days,
    totalScreenMs,
    totalStudyMs,
    totalCustomMs,
    totalActiveMs,
    averageDailyActiveMs: Math.round(totalActiveMs / 7),
    totalEyeBreaks,
    totalSessions,
  };
}

export function generateMonthlyReport(
  sessions: SessionRecord[],
  year: number,
  month: number,
  goals: GoalSettings
): MonthlyReport {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days: DailySummary[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const key = getLocalDateKey(new Date(year, month, day));
    days.push(computeDailySummary(sessions, key, goals));
  }

  let totalScreenMs = 0;
  let totalStudyMs = 0;
  let totalCustomMs = 0;
  let totalActiveMs = 0;
  let totalEyeBreaks = 0;
  let totalSessions = 0;
  let mostActiveDay: DailySummary | null = null;

  const weeklyMap = new Map<number, MonthlyWeekBucket>();

  days.forEach((d, idx) => {
    totalScreenMs += d.screenTimeMs;
    totalStudyMs += d.studyTimeMs;
    totalCustomMs += d.customTimeMs;
    totalActiveMs += d.totalActiveMs;
    totalEyeBreaks += d.completedEyeBreaks;
    totalSessions += d.totalSessions;

    if (d.totalActiveMs > 0 && (!mostActiveDay || d.totalActiveMs > mostActiveDay.totalActiveMs)) {
      mostActiveDay = d;
    }

    const weekIdx = Math.floor(idx / 7);
    const existing = weeklyMap.get(weekIdx) ?? {
      label: `W${weekIdx + 1}`,
      screenTimeMs: 0,
      studyTimeMs: 0,
      customTimeMs: 0,
      totalActiveMs: 0,
      eyeBreaks: 0,
    };
    existing.screenTimeMs += d.screenTimeMs;
    existing.studyTimeMs += d.studyTimeMs;
    existing.customTimeMs += d.customTimeMs;
    existing.totalActiveMs += d.totalActiveMs;
    existing.eyeBreaks += d.completedEyeBreaks;
    weeklyMap.set(weekIdx, existing);
  });

  const activeDaysCount = days.filter((d) => d.totalActiveMs > 0).length;

  return {
    year,
    month,
    days,
    totalScreenMs,
    totalStudyMs,
    totalCustomMs,
    totalActiveMs,
    averageDailyActiveMs: activeDaysCount > 0 ? Math.round(totalActiveMs / activeDaysCount) : 0,
    totalEyeBreaks,
    totalSessions,
    mostActiveDay,
    weeklyBreakdown: Array.from(weeklyMap.values()),
  };
}
