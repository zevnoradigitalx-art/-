import React from 'react';
import { BookOpen, Clock, Eye, Layers, Monitor, PauseCircle, Settings, Target } from 'lucide-react';
import { formatDurationVerbose } from '../modules/dailyStats';
import { getTranslations } from '../modules/i18n';
import { EvaluatedTimerState } from '../modules/timerEngine';
import {
  AppLanguage,
  AppSettings,
  CustomActivity,
  DailySummary,
  NavSection,
  SCREEN_ACTIVITIES,
  STUDY_ACTIVITIES,
  SessionMode,
} from '../modules/types';
import { CircularTimerCard } from '../components/CircularTimerCard';

interface DashboardPageProps {
  settings: AppSettings;
  todaySummary: DailySummary;
  timer: EvaluatedTimerState;
  selectedMode: SessionMode;
  selectedActivity: string;
  customActivities: CustomActivity[];
  onSelectMode: (mode: SessionMode, activity: string) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onNavigate: (section: NavSection) => void;
}

function getGreetingKey(): 'morning' | 'afternoon' | 'evening' {
  const hr = new Date().getHours();
  if (hr < 12) return 'morning';
  if (hr < 17) return 'afternoon';
  return 'evening';
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  settings,
  todaySummary,
  timer,
  selectedMode,
  selectedActivity,
  customActivities,
  onSelectMode,
  onStart,
  onPause,
  onResume,
  onStop,
  onNavigate,
}) => {
  const lang: AppLanguage = settings.language;
  const t = getTranslations(lang);
  const greeting = t.greetings[getGreetingKey()];

  const formattedDate = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const handleModeButton = (mode: SessionMode) => {
    if (mode === 'screen') {
      onSelectMode('screen', SCREEN_ACTIVITIES[0]);
    } else if (mode === 'study') {
      onSelectMode('study', STUDY_ACTIVITIES[0]);
    } else {
      onSelectMode('custom', customActivities[0]?.name || 'Custom Focus');
    }
  };

  const liveActiveTodayMs = todaySummary.totalActiveMs + (timer.status !== 'idle' ? timer.activeDurationMs : 0);
  const livePausedTodayMs = todaySummary.totalPausedMs + (timer.status !== 'idle' ? timer.pausedDurationMs : 0);
  const liveScreenMs =
    todaySummary.screenTimeMs + (timer.status !== 'idle' && timer.mode === 'screen' ? timer.activeDurationMs : 0);
  const liveStudyMs =
    todaySummary.studyTimeMs + (timer.status !== 'idle' && timer.mode === 'study' ? timer.activeDurationMs : 0);
  const liveEyeBreaks =
    todaySummary.completedEyeBreaks + (timer.status !== 'idle' ? timer.completedEyeBreaks : 0);

  const goalTargetMs = Math.max(1, settings.goals.dailyFocusMinutes) * 60 * 1000;
  const liveGoalPct = Math.min(100, Math.round((liveActiveTodayMs / goalTargetMs) * 100));

  const quickModeHeader =
    timer.status === 'idle' ? (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {(['screen', 'study', 'custom'] as SessionMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => handleModeButton(mode)}
              className={`flex-1 sm:flex-initial min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                selectedMode === mode
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {t.modes[mode]}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('session')}
          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap text-left sm:text-right"
        >
          Customize activity →
        </button>
      </div>
    ) : undefined;

  return (
    <div className="space-y-6">
      {/* Top Header Section */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src="/icon.svg"
            alt="EyeCare 20:20"
            className="hidden sm:block w-11 h-11 rounded-2xl shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {formattedDate}
            </div>
            <h1 className="mt-0.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {t.appTitle}
            </h1>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              {greeting}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          aria-label={t.nav.settings}
          className="hidden lg:inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {/* Main 20-20-20 Circular Timer */}
      <CircularTimerCard
        timer={timer}
        language={lang}
        selectedMode={selectedMode}
        selectedActivity={selectedActivity}
        onStart={onStart}
        onPause={onPause}
        onResume={onResume}
        onStop={onStop}
        compactHeader={quickModeHeader}
      />

      {/* Four Daily Statistic Cards */}
      <section aria-label="Daily Statistics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.dashboard.totalScreenTime}</span>
            <Monitor className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          </div>
          <div className="mt-3 text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
            {formatDurationVerbose(liveScreenMs, lang)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {todaySummary.screenSessionsCount} sessions today
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.dashboard.totalStudyTime}</span>
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          </div>
          <div className="mt-3 text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
            {formatDurationVerbose(liveStudyMs, lang)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {todaySummary.studySessionsCount} sessions today
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.dashboard.completedEyeBreaks}</span>
            <Eye className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="mt-3 text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
            {liveEyeBreaks}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            20-20-20 rest intervals
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.dashboard.totalSessions}</span>
            <Layers className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />
          </div>
          <div className="mt-3 text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
            {todaySummary.totalSessions}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {todaySummary.customSessionsCount} custom today
          </div>
        </div>
      </section>

      {/* Active vs Paused Time + Daily Focus Goal */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Active &amp; Paused Time Today
            </h2>
            <Clock className="w-4 h-4 text-slate-400 shrink-0" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.totalActive}</div>
              <div className="mt-1 text-xl font-bold font-mono-tabular text-blue-600 dark:text-blue-400">
                {formatDurationVerbose(liveActiveTodayMs, lang)}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t.dashboard.totalPaused}</span>
              </div>
              <div className="mt-1 text-xl font-bold font-mono-tabular text-slate-700 dark:text-slate-300">
                {formatDurationVerbose(livePausedTodayMs, lang)}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.dashboard.dailyFocusGoal}
              </h2>
            </div>
            <span className="text-sm font-bold font-mono-tabular text-blue-600 dark:text-blue-400">
              {liveGoalPct}%
            </span>
          </div>

          <div className="mt-3 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${liveGoalPct}%` }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{formatDurationVerbose(liveActiveTodayMs, lang)}</span>
            <span>Goal: {settings.goals.dailyFocusMinutes} min</span>
          </div>
        </div>
      </section>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {t.trackerNotice}
      </p>
    </div>
  );
};
