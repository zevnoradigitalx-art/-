import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Monitor,
  Sparkles,
  Timer,
} from 'lucide-react';
import {
  computeDailySummary,
  formatDurationShort,
  formatDurationVerbose,
  getLocalDateKey,
  parseLocalDateKey,
  shiftDateKey,
} from '../modules/dailyStats';
import { getTranslations } from '../modules/i18n';
import { AppSettings, NavSection, SessionRecord } from '../modules/types';

interface DailyReportsPageProps {
  sessions: SessionRecord[];
  settings: AppSettings;
  onNavigate: (section: NavSection) => void;
}

export const DailyReportsPage: React.FC<DailyReportsPageProps> = ({
  sessions,
  settings,
  onNavigate,
}) => {
  const t = getTranslations(settings.language);
  const todayKey = getLocalDateKey();
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const summary = useMemo(
    () => computeDailySummary(sessions, selectedDateKey, settings.goals),
    [sessions, selectedDateKey, settings.goals]
  );

  const daySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.dateKey === selectedDateKey)
        .sort((a, b) => b.startTime - a.startTime),
    [sessions, selectedDateKey]
  );

  const formattedDate = new Intl.DateTimeFormat(settings.language === 'bn' ? 'bn-BD' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(parseLocalDateKey(selectedDateKey));

  const totalMs = Math.max(1, summary.totalActiveMs);
  const screenPct = Math.round((summary.screenTimeMs / totalMs) * 100);
  const studyPct = Math.round((summary.studyTimeMs / totalMs) * 100);
  const customPct = Math.max(0, 100 - screenPct - studyPct);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {t.nav.dailyReports}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {formattedDate} · Local timezone calendar record
          </p>
        </div>

        {/* Date Picker Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDateKey((d) => shiftDateKey(d, -1))}
            aria-label="Previous day"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={selectedDateKey}
              max={todayKey}
              onChange={(e) => e.target.value && setSelectedDateKey(e.target.value)}
              aria-label="Select report date"
              className="min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="button"
            disabled={selectedDateKey >= todayKey}
            onClick={() => setSelectedDateKey((d) => shiftDateKey(d, 1))}
            aria-label="Next day"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {selectedDateKey !== todayKey && (
            <button
              type="button"
              onClick={() => setSelectedDateKey(todayKey)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer whitespace-nowrap"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Mode Breakdown Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Screen Mode</span>
            <Monitor className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono-tabular">
            {formatDurationVerbose(summary.screenTimeMs, settings.language)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {summary.screenSessionsCount} sessions
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Study Mode</span>
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono-tabular">
            {formatDurationVerbose(summary.studyTimeMs, settings.language)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {summary.studySessionsCount} sessions
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Custom Mode</span>
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono-tabular">
            {formatDurationVerbose(summary.customTimeMs, settings.language)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {summary.customSessionsCount} sessions
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Completed Eye Breaks</span>
            <Eye className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono-tabular">
            {summary.completedEyeBreaks}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {summary.completedCycles} full 20-20-20 cycles
          </div>
        </div>
      </div>

      {/* Detailed Metrics & Proportion Bar */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Total Active Time</span>
            </div>
            <div className="mt-1 text-xl font-bold font-mono-tabular text-blue-600 dark:text-blue-400">
              {formatDurationVerbose(summary.totalActiveMs, settings.language)}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5" />
              <span>Average Session</span>
            </div>
            <div className="mt-1 text-xl font-bold font-mono-tabular">
              {formatDurationShort(summary.averageSessionMs)}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" />
              <span>Longest Session</span>
            </div>
            <div className="mt-1 text-xl font-bold font-mono-tabular">
              {formatDurationShort(summary.longestSessionMs)}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Goal Progress</div>
            <div className="mt-1 text-xl font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400">
              {summary.goalCompletionPct}%
            </div>
          </div>
        </div>

        {/* Stacked Horizontal Mode Bar */}
        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Activity Mode Distribution</span>
            <span className="font-mono-tabular">Paused: {formatDurationShort(summary.totalPausedMs)}</span>
          </div>
          {summary.totalActiveMs > 0 ? (
            <>
              <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                {summary.screenTimeMs > 0 && (
                  <div className="h-full bg-blue-600" style={{ width: `${screenPct}%` }} />
                )}
                {summary.studyTimeMs > 0 && (
                  <div className="h-full bg-indigo-500" style={{ width: `${studyPct}%` }} />
                )}
                {summary.customTimeMs > 0 && (
                  <div className="h-full bg-teal-500" style={{ width: `${customPct}%` }} />
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                <span>Screen: {screenPct}%</span>
                <span>Study: {studyPct}%</span>
                <span>Custom: {customPct}%</span>
              </div>
            </>
          ) : (
            <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800" />
          )}
        </div>
      </div>

      {/* Day Sessions List */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Sessions on {selectedDateKey}</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {daySessions.length} recorded
          </span>
        </div>

        {daySessions.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No sessions recorded for this calendar date.
            </p>
            {selectedDateKey === todayKey && (
              <button
                type="button"
                onClick={() => onNavigate('session')}
                className="mt-4 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
              >
                Start First Session
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {daySessions.map((s) => (
              <div key={s.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {s.activityName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 mt-0.5 tabular-nums">
                    <span>{t.modes[s.mode]}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {' – '}
                      {new Date(s.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{s.completedEyeBreaks} breaks</span>
                  </div>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="text-sm font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
                    {formatDurationShort(s.activeDurationMs)}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                    Paused: {formatDurationShort(s.pausedDurationMs)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
