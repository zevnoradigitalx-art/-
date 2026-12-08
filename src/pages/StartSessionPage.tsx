import React, { useState } from 'react';
import { BookOpen, Check, Monitor, Plus, Sparkles, Trash2 } from 'lucide-react';
import { getTranslations } from '../modules/i18n';
import { EvaluatedTimerState } from '../modules/timerEngine';
import {
  AppSettings,
  CustomActivity,
  SCREEN_ACTIVITIES,
  STUDY_ACTIVITIES,
  SessionMode,
} from '../modules/types';
import { CircularTimerCard } from '../components/CircularTimerCard';

interface StartSessionPageProps {
  settings: AppSettings;
  timer: EvaluatedTimerState;
  selectedMode: SessionMode;
  selectedActivity: string;
  customActivities: CustomActivity[];
  onSelectMode: (mode: SessionMode, activity: string) => void;
  onAddCustomActivity: (name: string) => void;
  onDeleteCustomActivity: (id: string) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}

export const StartSessionPage: React.FC<StartSessionPageProps> = ({
  settings,
  timer,
  selectedMode,
  selectedActivity,
  customActivities,
  onSelectMode,
  onAddCustomActivity,
  onDeleteCustomActivity,
  onStart,
  onPause,
  onResume,
  onStop,
}) => {
  const t = getTranslations(settings.language);
  const [newCustomName, setNewCustomName] = useState('');
  const isLocked = timer.status !== 'idle';

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCustomName.trim();
    if (!trimmed) return;
    onAddCustomActivity(trimmed);
    onSelectMode('custom', trimmed);
    setNewCustomName('');
  };

  const focusDisplay =
    settings.timer.focusDurationSec >= 60 && settings.timer.focusDurationSec % 60 === 0
      ? `${settings.timer.focusDurationSec / 60} min`
      : `${settings.timer.focusDurationSec} sec`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {t.nav.session}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Choose an activity mode and start your 20-20-20 focus cycle. Only user-started sessions are tracked.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mode & Activity Selector */}
        <div className="lg:col-span-5 space-y-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              1. Select Session Mode
            </h2>
            {isLocked && (
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                Stop the current session before switching modes or starting a duplicate timer.
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'screen', label: t.modes.screen, icon: Monitor },
                { id: 'study', label: t.modes.study, icon: BookOpen },
                { id: 'custom', label: t.modes.custom, icon: Sparkles },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = selectedMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (m.id === 'screen') onSelectMode('screen', SCREEN_ACTIVITIES[0]);
                    else if (m.id === 'study') onSelectMode('study', STUDY_ACTIVITIES[0]);
                    else onSelectMode('custom', customActivities[0]?.name || 'Custom Focus');
                  }}
                  className={`min-h-[56px] flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate max-w-full">{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              2. Choose Activity
            </h3>

            {selectedMode === 'screen' && (
              <div className="space-y-2">
                {SCREEN_ACTIVITIES.map((act) => {
                  const active = selectedActivity === act;
                  return (
                    <button
                      key={act}
                      type="button"
                      disabled={isLocked}
                      onClick={() => onSelectMode('screen', act)}
                      className={`w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                        active
                          ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span>{act}</span>
                      {active && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            {selectedMode === 'study' && (
              <div className="space-y-2">
                {STUDY_ACTIVITIES.map((act) => {
                  const active = selectedActivity === act;
                  return (
                    <button
                      key={act}
                      type="button"
                      disabled={isLocked}
                      onClick={() => onSelectMode('study', act)}
                      className={`w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                        active
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 text-indigo-700 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span>{act}</span>
                      {active && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            {selectedMode === 'custom' && (
              <div className="space-y-3">
                <form onSubmit={handleCreateCustom} className="flex gap-2">
                  <input
                    type="text"
                    value={newCustomName}
                    onChange={(e) => setNewCustomName(e.target.value)}
                    disabled={isLocked}
                    placeholder="e.g., UI Design, Exam Revision..."
                    maxLength={60}
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={isLocked || !newCustomName.trim()}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save</span>
                  </button>
                </form>

                {customActivities.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Save custom activity names above to reuse them in future sessions.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {customActivities.map((act) => {
                      const active = selectedActivity === act.name;
                      return (
                        <div
                          key={act.id}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                            active
                              ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-700 dark:text-blue-300'
                              : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => onSelectMode('custom', act.name)}
                            className="flex-1 min-h-[36px] text-left text-sm font-medium truncate cursor-pointer disabled:opacity-50"
                          >
                            {act.name}
                          </button>
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => onDeleteCustomActivity(act.id)}
                            aria-label={`Remove ${act.name}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
            <span>Cycle: {focusDisplay} focus</span>
            <span aria-hidden="true">·</span>
            <span>{settings.timer.eyeRestDurationSec} sec eye rest</span>
            <span aria-hidden="true">·</span>
            <span>{settings.timer.autoRestart ? 'Auto-repeat ON' : 'Single cycle'}</span>
          </div>
        </div>

        {/* Live 20-20-20 Timer */}
        <div className="lg:col-span-7">
          <CircularTimerCard
            timer={timer}
            language={settings.language}
            selectedMode={selectedMode}
            selectedActivity={selectedActivity}
            onStart={onStart}
            onPause={onPause}
            onResume={onResume}
            onStop={onStop}
          />
        </div>
      </div>
    </div>
  );
};
