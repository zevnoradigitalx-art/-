import React, { useState } from 'react';
import { Eye, Pause, Play, RotateCcw, Square } from 'lucide-react';
import { formatDurationClock, formatDurationShort } from '../modules/dailyStats';
import { getTranslations } from '../modules/i18n';
import { EvaluatedTimerState } from '../modules/timerEngine';
import { AppLanguage, SessionMode } from '../modules/types';

interface CircularTimerCardProps {
  timer: EvaluatedTimerState;
  language: AppLanguage;
  selectedMode: SessionMode;
  selectedActivity: string;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  compactHeader?: React.ReactNode;
}

const NATURE_BG_PATH = '/src/assets/images/eye_rest_nature_horizon_1796745310514.jpg';

export const CircularTimerCard: React.FC<CircularTimerCardProps> = ({
  timer,
  language,
  selectedMode,
  selectedActivity,
  onStart,
  onPause,
  onResume,
  onStop,
  compactHeader,
}) => {
  const t = getTranslations(language);
  const [imgFailed, setImgFailed] = useState(false);

  const isRunning = timer.status === 'running';
  const isPaused = timer.status === 'paused';
  const isIdle = timer.status === 'idle';
  const isEyeRest = !isIdle && timer.phase === 'eye_rest';

  const activeMode = timer.mode ?? selectedMode;
  const activeActivity = timer.activityName || selectedActivity;
  const modeLabel = t.modes[activeMode];

  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const progress = isIdle ? 0 : Math.max(0, Math.min(100, timer.phaseProgressPct));
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <section
      aria-label="20-20-20 Timer"
      className={`relative overflow-hidden rounded-3xl border transition-colors duration-300 ${
        isEyeRest
          ? 'border-emerald-700/50 bg-emerald-950 text-white'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
      }`}
    >
      {/* Phase 2: Nature horizon background with contrast scrim */}
      {isEyeRest && (
        <>
          {!imgFailed && (
            <img
              src={NATURE_BG_PATH}
              alt="Serene distant forest and mountain horizon for eye rest"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover opacity-80"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-emerald-950/80 via-emerald-950/65 to-emerald-950/90"
          />
        </>
      )}

      <div className="relative z-10 p-6 sm:p-8 flex flex-col items-center">
        {compactHeader && <div className="w-full mb-5">{compactHeader}</div>}

        {/* Phase and Activity Metadata (unboxed typography, zero pill clutter) */}
        <div className="text-center space-y-1">
          <div
            className={`inline-flex items-center gap-2 text-xs font-semibold tracking-wide ${
              isEyeRest
                ? 'text-emerald-200'
                : 'text-blue-600 dark:text-blue-400'
            }`}
          >
            <Eye className="w-4 h-4 shrink-0" />
            <span>
              {isIdle
                ? t.timer.ready
                : isEyeRest
                ? t.timer.eyeRestPhase
                : t.timer.focusPhase}
            </span>
          </div>

          <div
            className={`text-sm flex flex-wrap items-center justify-center gap-2 ${
              isEyeRest ? 'text-emerald-100/90' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="font-medium">{modeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[240px]">{activeActivity}</span>
            {isPaused && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">Paused</span>
              </>
            )}
          </div>
        </div>

        {/* Circular SVG Progress Ring */}
        <div className="relative my-6 flex items-center justify-center w-[256px] h-[256px] sm:w-[276px] sm:h-[276px]">
          <svg
            viewBox="0 0 260 260"
            className="w-full h-full -rotate-90"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="focusRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#4F46E5" />
              </linearGradient>
              <linearGradient id="restRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#A7F3D0" />
              </linearGradient>
            </defs>
            <circle
              cx="130"
              cy="130"
              r={radius}
              fill="none"
              strokeWidth="12"
              className={
                isEyeRest
                  ? 'stroke-white/20'
                  : 'stroke-slate-100 dark:stroke-slate-800'
              }
            />
            <circle
              cx="130"
              cy="130"
              r={radius}
              fill="none"
              strokeWidth="12"
              strokeLinecap="round"
              stroke={isEyeRest ? 'url(#restRingGrad)' : 'url(#focusRingGrad)'}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-200 ease-out"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span
              className={`text-xs font-medium ${
                isEyeRest ? 'text-emerald-200' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {t.timer.remaining}
            </span>
            <div className="mt-1 text-5xl sm:text-6xl font-bold font-mono-tabular tracking-tight">
              {formatDurationClock(timer.phaseRemainingMs)}
            </div>
            {!isIdle && (
              <div
                className={`mt-2 text-xs font-medium tabular-nums ${
                  isEyeRest ? 'text-emerald-100/90' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t.timer.cyclesCompleted}: {timer.completedCycles}
              </div>
            )}
          </div>
        </div>

        {/* Phase Instruction Message */}
        <div className="text-center max-w-md mb-6">
          <p
            className={`text-base font-semibold ${
              isEyeRest ? 'text-white' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {isEyeRest ? t.timer.eyeRestMessage : t.timer.focusMessage}
          </p>
          {isEyeRest && (
            <p className="mt-1 text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
              {t.timer.eyeRestInstruction}
            </p>
          )}
        </div>

        {/* Live Active vs Paused Time */}
        {!isIdle && (
          <div
            className={`w-full max-w-sm grid grid-cols-2 gap-4 py-3 px-4 rounded-2xl mb-6 text-center ${
              isEyeRest
                ? 'bg-emerald-900/50 border border-emerald-700/50'
                : 'bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60'
            }`}
          >
            <div>
              <div
                className={`text-xs ${
                  isEyeRest ? 'text-emerald-200' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t.timer.activeTime}
              </div>
              <div className="mt-0.5 text-sm font-semibold font-mono-tabular">
                {formatDurationShort(timer.activeDurationMs)}
              </div>
            </div>
            <div>
              <div
                className={`text-xs ${
                  isEyeRest ? 'text-emerald-200' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t.timer.pausedTime}
              </div>
              <div className="mt-0.5 text-sm font-semibold font-mono-tabular">
                {formatDurationShort(timer.pausedDurationMs)}
              </div>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-sm">
          {isIdle && (
            <button
              type="button"
              onClick={onStart}
              className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base shadow-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current shrink-0" />
              <span>{t.timer.start}</span>
            </button>
          )}

          {isRunning && (
            <>
              <button
                type="button"
                onClick={onPause}
                className={`flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap ${
                  isEyeRest
                    ? 'bg-white/15 hover:bg-white/25 text-white border border-white/25'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100'
                }`}
              >
                <Pause className="w-4 h-4 shrink-0" />
                <span>{t.timer.pause}</span>
              </button>
              <button
                type="button"
                onClick={onStop}
                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <Square className="w-4 h-4 fill-current shrink-0" />
                <span>{t.timer.stop}</span>
              </button>
            </>
          )}

          {isPaused && (
            <>
              <button
                type="button"
                onClick={onResume}
                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>{t.timer.resume}</span>
              </button>
              <button
                type="button"
                onClick={onStop}
                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <Square className="w-4 h-4 fill-current shrink-0" />
                <span>{t.timer.stop}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
