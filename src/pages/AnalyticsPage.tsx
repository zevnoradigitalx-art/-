import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  computeDailySummary,
  formatDurationShort,
  formatDurationVerbose,
  getLocalDateKey,
  shiftDateKey,
} from '../modules/dailyStats';
import { getTranslations } from '../modules/i18n';
import { generateMonthlyReport, generateWeeklyReport } from '../modules/reportGenerator';
import { AppSettings, SessionRecord } from '../modules/types';

interface AnalyticsPageProps {
  sessions: SessionRecord[];
  settings: AppSettings;
}

type ReportTab = 'daily' | 'weekly' | 'monthly';

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ sessions, settings }) => {
  const t = getTranslations(settings.language);
  const todayKey = getLocalDateKey();
  const [tab, setTab] = useState<ReportTab>('weekly');
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [weekEndKey, setWeekEndKey] = useState(todayKey);

  const nowDate = new Date();
  const [monthValue, setMonthValue] = useState(
    `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}`
  );
  const [hoveredDayKey, setHoveredDayKey] = useState<string | null>(null);

  const dailyReport = useMemo(
    () => computeDailySummary(sessions, selectedDate, settings.goals),
    [sessions, selectedDate, settings.goals]
  );

  const weeklyReport = useMemo(
    () => generateWeeklyReport(sessions, weekEndKey, settings.goals),
    [sessions, weekEndKey, settings.goals]
  );

  const [selYear, selMonth] = useMemo(() => {
    const [y, m] = monthValue.split('-').map(Number);
    return [y || nowDate.getFullYear(), (m ? m - 1 : nowDate.getMonth())];
  }, [monthValue]);

  const monthlyReport = useMemo(
    () => generateMonthlyReport(sessions, selYear, selMonth, settings.goals),
    [sessions, selYear, selMonth, settings.goals]
  );

  const maxWeeklyDayMs = Math.max(
    60 * 1000,
    ...weeklyReport.days.map((d) => d.totalActiveMs)
  );

  const maxMonthlyDayMs = Math.max(
    60 * 1000,
    ...monthlyReport.days.map((d) => d.totalActiveMs)
  );

  const shiftMonth = (delta: number) => {
    const dt = new Date(selYear, selMonth + delta, 1);
    setMonthValue(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const inspectedWeekDay =
    weeklyReport.days.find((d) => d.dateKey === hoveredDayKey) ??
    weeklyReport.days[weeklyReport.days.length - 1];

  const inspectedMonthDay =
    monthlyReport.days.find((d) => d.dateKey === hoveredDayKey) ??
    monthlyReport.mostActiveDay;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {t.nav.analytics}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Daily, weekly, and monthly screen, study, and eye-rest insights.
          </p>
        </div>

        {/* Segmented Tab Control */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 self-start sm:self-auto">
          {(['daily', 'weekly', 'monthly'] as ReportTab[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setTab(r);
                setHoveredDayKey(null);
              }}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                tab === r
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {r} Report
            </button>
          ))}
        </div>
      </div>

      {/* DAILY TAB */}
      {tab === 'daily' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Daily Breakdown</h2>
            <input
              type="date"
              value={selectedDate}
              max={todayKey}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-mono-tabular"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Screen Time</div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular text-blue-600 dark:text-blue-400">
                {formatDurationVerbose(dailyReport.screenTimeMs, settings.language)}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Study Time</div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular text-indigo-600 dark:text-indigo-400">
                {formatDurationVerbose(dailyReport.studyTimeMs, settings.language)}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Active Time</div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular">
                {formatDurationVerbose(dailyReport.totalActiveMs, settings.language)}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Eye Breaks Completed</div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400">
                {dailyReport.completedEyeBreaks}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Session Count</div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular">
                {dailyReport.totalSessions}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Daily Goal Progress</div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular">
                {dailyReport.goalCompletionPct}%
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WEEKLY TAB */}
      {tab === 'weekly' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-slate-600 dark:text-slate-400 font-mono-tabular">
              {weeklyReport.startDateKey} to {weeklyReport.endDateKey}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekEndKey((k) => shiftDateKey(k, -7))}
                aria-label="Previous week"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={weekEndKey >= todayKey}
                onClick={() => setWeekEndKey((k) => shiftDateKey(k, 7))}
                aria-label="Next week"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              {weekEndKey !== todayKey && (
                <button
                  type="button"
                  onClick={() => setWeekEndKey(todayKey)}
                  className="min-h-[40px] px-3 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Current Week
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Weekly Screen Time</div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular text-blue-600 dark:text-blue-400">
                {formatDurationVerbose(weeklyReport.totalScreenMs, settings.language)}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Weekly Study Time</div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular text-indigo-600 dark:text-indigo-400">
                {formatDurationVerbose(weeklyReport.totalStudyMs, settings.language)}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Avg Daily Active Time</div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular">
                {formatDurationVerbose(weeklyReport.averageDailyActiveMs, settings.language)}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Weekly Eye Breaks</div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400">
                {weeklyReport.totalEyeBreaks}
              </div>
            </div>
          </div>

          {/* 7-Day Activity & Comparison Chart */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="text-sm font-semibold">Seven-Day Screen vs Study Comparison</h2>
                {inspectedWeekDay && (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                    {inspectedWeekDay.dateKey} · Screen {formatDurationShort(inspectedWeekDay.screenTimeMs)} · Study{' '}
                    {formatDurationShort(inspectedWeekDay.studyTimeMs)} · Custom{' '}
                    {formatDurationShort(inspectedWeekDay.customTimeMs)}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" /> Screen
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-indigo-500" /> Study
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-teal-500" /> Custom
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-56 pt-4 border-b border-slate-200 dark:border-slate-800">
              {weeklyReport.days.map((d) => {
                const screenH = Math.round((d.screenTimeMs / maxWeeklyDayMs) * 100);
                const studyH = Math.round((d.studyTimeMs / maxWeeklyDayMs) * 100);
                const customH = Math.round((d.customTimeMs / maxWeeklyDayMs) * 100);
                const shortLabel = new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(
                  new Date(`${d.dateKey}T12:00:00`)
                );

                return (
                  <button
                    key={d.dateKey}
                    type="button"
                    onMouseEnter={() => setHoveredDayKey(d.dateKey)}
                    onFocus={() => setHoveredDayKey(d.dateKey)}
                    onClick={() => setHoveredDayKey(d.dateKey)}
                    className="h-full flex flex-col justify-end items-center gap-2 group cursor-pointer focus:outline-none"
                  >
                    <div className="w-full max-w-[44px] flex-1 flex flex-col justify-end gap-0.5">
                      {d.totalActiveMs === 0 ? (
                        <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800" />
                      ) : (
                        <div className="w-full h-full flex flex-col justify-end rounded-t-lg overflow-hidden">
                          {customH > 0 && (
                            <div className="w-full bg-teal-500" style={{ height: `${Math.max(4, customH)}%` }} />
                          )}
                          {studyH > 0 && (
                            <div className="w-full bg-indigo-500" style={{ height: `${Math.max(4, studyH)}%` }} />
                          )}
                          {screenH > 0 && (
                            <div className="w-full bg-blue-600" style={{ height: `${Math.max(4, screenH)}%` }} />
                          )}
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-100 pb-2">
                      {shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MONTHLY TAB */}
      {tab === 'monthly' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold">
              {new Intl.DateTimeFormat(settings.language === 'bn' ? 'bn-BD' : 'en-US', {
                month: 'long',
                year: 'numeric',
              }).format(new Date(selYear, selMonth, 1))}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="month"
                value={monthValue}
                onChange={(e) => e.target.value && setMonthValue(e.target.value)}
                aria-label="Select month"
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-mono-tabular"
              />
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Monthly Screen</div>
              <div className="mt-1.5 text-xl font-bold font-mono-tabular text-blue-600 dark:text-blue-400">
                {formatDurationVerbose(monthlyReport.totalScreenMs, settings.language)}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Monthly Study</div>
              <div className="mt-1.5 text-xl font-bold font-mono-tabular text-indigo-600 dark:text-indigo-400">
                {formatDurationVerbose(monthlyReport.totalStudyMs, settings.language)}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Focus Time</div>
              <div className="mt-1.5 text-xl font-bold font-mono-tabular">
                {formatDurationVerbose(monthlyReport.totalActiveMs, settings.language)}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Avg Active Day</div>
              <div className="mt-1.5 text-xl font-bold font-mono-tabular">
                {formatDurationVerbose(monthlyReport.averageDailyActiveMs, settings.language)}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Most Active Day</div>
              <div className="mt-1.5 text-base font-bold font-mono-tabular">
                {monthlyReport.mostActiveDay
                  ? `${monthlyReport.mostActiveDay.dateKey.slice(5)} (${formatDurationShort(
                      monthlyReport.mostActiveDay.totalActiveMs
                    )})`
                  : 'No data'}
              </div>
            </div>
          </div>

          {/* Monthly Day-by-Day Chart */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <h3 className="text-sm font-semibold">Monthly Activity Trend</h3>
              {inspectedMonthDay && (
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  {inspectedMonthDay.dateKey}: {formatDurationShort(inspectedMonthDay.totalActiveMs)} active ·{' '}
                  {inspectedMonthDay.completedEyeBreaks} eye breaks
                </span>
              )}
            </div>

            <div className="flex items-end gap-1 h-44 pt-4 border-b border-slate-200 dark:border-slate-800">
              {monthlyReport.days.map((d, idx) => {
                const h = Math.round((d.totalActiveMs / maxMonthlyDayMs) * 100);
                return (
                  <button
                    key={d.dateKey}
                    type="button"
                    onMouseEnter={() => setHoveredDayKey(d.dateKey)}
                    onClick={() => setHoveredDayKey(d.dateKey)}
                    title={`${d.dateKey}: ${formatDurationShort(d.totalActiveMs)}`}
                    className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer focus:outline-none"
                  >
                    <div
                      className={`w-full rounded-t-xs transition-colors ${
                        d.totalActiveMs > 0
                          ? 'bg-blue-600 group-hover:bg-blue-500'
                          : 'bg-slate-100 dark:bg-slate-800'
                      }`}
                      style={{ height: d.totalActiveMs > 0 ? `${Math.max(6, h)}%` : '3px' }}
                    />
                    <span className="mt-1.5 text-[10px] font-mono-tabular text-slate-400">
                      {(idx + 1) % 5 === 0 || idx === 0 ? idx + 1 : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weekly Comparison Inside Month */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-semibold">Weekly Comparison</h3>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {monthlyReport.weeklyBreakdown.map((wk) => (
                <div key={wk.label} className="px-5 py-3 flex items-center justify-between text-sm">
                  <span className="font-semibold font-mono-tabular">{wk.label}</span>
                  <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-mono-tabular">
                    <span className="text-blue-600 dark:text-blue-400">
                      Screen: {formatDurationShort(wk.screenTimeMs)}
                    </span>
                    <span className="text-indigo-600 dark:text-indigo-400">
                      Study: {formatDurationShort(wk.studyTimeMs)}
                    </span>
                    <span className="font-semibold">
                      Total: {formatDurationShort(wk.totalActiveMs)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
