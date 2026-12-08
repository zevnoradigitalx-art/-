import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  History,
  LayoutDashboard,
  Menu,
  PlayCircle,
  Settings,
  X,
} from 'lucide-react';
import { formatDurationClock } from '../modules/dailyStats';
import { getTranslations } from '../modules/i18n';
import { EvaluatedTimerState } from '../modules/timerEngine';
import { AppLanguage, NavSection } from '../modules/types';
import { PWAInstallButton } from './PWAInstallBanner';

interface NavigationShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  language: AppLanguage;
  timer: EvaluatedTimerState;
  children: React.ReactNode;
}

export const NavigationShell: React.FC<NavigationShellProps> = ({
  activeSection,
  onNavigate,
  language,
  timer,
  children,
}) => {
  const t = getTranslations(language);
  const [moreOpen, setMoreOpen] = useState(false);

  const navItems: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'session', label: t.nav.session, icon: PlayCircle },
    { id: 'daily-reports', label: t.nav.dailyReports, icon: CalendarDays },
    { id: 'history', label: t.nav.history, icon: History },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
    { id: 'guide', label: t.nav.guide, icon: BookOpen },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const primaryMobileIds: NavSection[] = ['dashboard', 'session', 'daily-reports', 'history'];
  const secondaryMobileIds: NavSection[] = ['analytics', 'guide', 'settings'];
  const activeItem = navItems.find((item) => item.id === activeSection) ?? navItems[0];
  const isMoreActive = secondaryMobileIds.includes(activeSection);

  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    setMoreOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 px-4 py-6 z-30">
        <div className="flex items-center gap-3 px-2 mb-8">
          <img
            src="/icon.svg"
            alt="EyeCare 20:20 logo"
            className="w-9 h-9 rounded-xl shrink-0"
          />
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            {t.appTitle}
          </span>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Live Session Shortcut only when an actual session is active */}
        {timer.status !== 'idle' && (
          <button
            type="button"
            onClick={() => handleSelect('session')}
            className={`mt-4 w-full p-3 rounded-xl border text-left transition-colors cursor-pointer ${
              timer.phase === 'eye_rest'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200'
            }`}
          >
            <div className="text-xs font-medium opacity-80">
              {timer.phase === 'eye_rest' ? t.timer.eyeRestPhase : t.timer.focusPhase}
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-2">
              <span className="text-xs truncate">{timer.activityName}</span>
              <span className="text-sm font-bold font-mono-tabular shrink-0">
                {formatDurationClock(timer.phaseRemainingMs)}
              </span>
            </div>
          </button>
        )}

        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <PWAInstallButton />
        </div>
      </aside>

      {/* Mobile Compact Top Header (52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-13 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="EyeCare 20:20"
            className="w-7 h-7 rounded-lg shrink-0"
          />
          <span className="font-display text-base font-bold truncate">
            {activeItem.label}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => handleSelect('settings')}
            aria-label={t.nav.settings}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (64px) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {primaryMobileIds.map((id) => {
            const item = navItems.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[11px] font-medium truncate max-w-full">
                  {id === 'session'
                    ? language === 'bn'
                      ? 'সেশন'
                      : 'Session'
                    : id === 'daily-reports'
                    ? language === 'bn'
                      ? 'রিপোর্ট'
                      : 'Reports'
                    : item.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer ${
              isMoreActive
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Menu className="w-5 h-5 shrink-0" />
            <span className="text-[11px] font-medium">{t.nav.more}</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Bottom Sheet for Analytics, Eye Care Guide, Settings */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-3">
              <span className="font-display text-base font-semibold">
                {t.appTitle}
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1.5">
              {secondaryMobileIds.map((id) => {
                const item = navItems.find((n) => n.id === id)!;
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full min-h-[48px] flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
