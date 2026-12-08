import { DailySummary, GoalSettings, SessionRecord } from './types';

export function getLocalDateKey(input: number | Date = new Date()): string {
  const d = input instanceof Date ? input : new Date(input);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const dt = parseLocalDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

export function formatDurationShort(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (hrs > 0) {
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  }
  if (mins > 0) {
    return `${mins}m ${secs}s`;
  }
  return `${secs}s`;
}

export function formatDurationClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationVerbose(ms: number, lang: 'en' | 'bn' = 'en'): string {
  const totalMin = Math.floor(Math.max(0, ms) / 60000);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;

  if (lang === 'bn') {
    if (hrs > 0 && mins > 0) return `${hrs} ঘণ্টা ${mins} মিনিট`;
    if (hrs > 0) return `${hrs} ঘণ্টা`;
    if (mins > 0) return `${mins} মিনিট`;
    const secs = Math.floor(Math.max(0, ms) / 1000);
    return `${secs} সেকেন্ড`;
  }

  if (hrs > 0 && mins > 0) return `${hrs} hr ${mins} min`;
  if (hrs > 0) return `${hrs} hr`;
  if (mins > 0) return `${mins} min`;
  const secs = Math.floor(Math.max(0, ms) / 1000);
  return `${secs} sec`;
}

export function computeDailySummary(
  sessions: SessionRecord[],
  dateKey: string,
  goals: GoalSettings
): DailySummary {
  const daySessions = sessions.filter((s) => s.dateKey === dateKey);

  let screenTimeMs = 0;
  let studyTimeMs = 0;
  let customTimeMs = 0;
  let totalActiveMs = 0;
  let totalPausedMs = 0;
  let screenSessionsCount = 0;
  let studySessionsCount = 0;
  let customSessionsCount = 0;
  let completedEyeBreaks = 0;
  let completedCycles = 0;
  let longestSessionMs = 0;

  for (const s of daySessions) {
    totalActiveMs += s.activeDurationMs;
    totalPausedMs += s.pausedDurationMs;
    completedEyeBreaks += s.completedEyeBreaks;
    completedCycles += s.completedCycles;
    if (s.activeDurationMs > longestSessionMs) {
      longestSessionMs = s.activeDurationMs;
    }

    if (s.mode === 'screen') {
      screenTimeMs += s.activeDurationMs;
      screenSessionsCount++;
    } else if (s.mode === 'study') {
      studyTimeMs += s.activeDurationMs;
      studySessionsCount++;
    } else {
      customTimeMs += s.activeDurationMs;
      customSessionsCount++;
    }
  }

  const totalSessions = daySessions.length;
  const averageSessionMs = totalSessions > 0 ? Math.round(totalActiveMs / totalSessions) : 0;
  const goalTargetMs = Math.max(1, goals.dailyFocusMinutes) * 60 * 1000;
  const goalCompletionPct = Math.min(100, Math.round((totalActiveMs / goalTargetMs) * 100));

  return {
    dateKey,
    screenTimeMs,
    studyTimeMs,
    customTimeMs,
    totalActiveMs,
    totalPausedMs,
    totalSessions,
    screenSessionsCount,
    studySessionsCount,
    customSessionsCount,
    completedEyeBreaks,
    completedCycles,
    averageSessionMs,
    longestSessionMs,
    goalCompletionPct,
  };
}
