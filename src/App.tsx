import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { computeDailySummary, getLocalDateKey } from './modules/dailyStats';
import { sendSmartNotification, triggerVibration } from './modules/notificationManager';
import { playSoundEvent } from './modules/soundManager';
import {
  clearAllSessions,
  deleteSessionRecord,
  getAllSessions,
  loadActiveTimerSnapshot,
  loadCustomActivities,
  loadSettings,
  resetAllLocalData,
  saveActiveTimerSnapshot,
  saveCustomActivities,
  saveSessionRecord,
  saveSettings,
} from './modules/storageManager';
import {
  evaluateTimerSnapshot,
  finalizeSessionRecord,
  pauseTimerSnapshot,
  resumeTimerSnapshot,
  startTimerSnapshot,
} from './modules/timerEngine';
import {
  ActiveTimerSnapshot,
  AppSettings,
  CustomActivity,
  DEFAULT_SETTINGS,
  NavSection,
  SCREEN_ACTIVITIES,
  SessionMode,
  SessionRecord,
} from './modules/types';
import { announceVoiceEvent } from './modules/voiceManager';
import { NavigationShell } from './components/NavigationShell';
import { OfflineAndUpdateBanners } from './components/PWAInstallBanner';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DailyReportsPage } from './pages/DailyReportsPage';
import { DashboardPage } from './pages/DashboardPage';
import { EyeCareGuidePage } from './pages/EyeCareGuidePage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { StartSessionPage } from './pages/StartSessionPage';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [customActivities, setCustomActivities] = useState<CustomActivity[]>(() => loadCustomActivities());
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [selectedMode, setSelectedMode] = useState<SessionMode>('screen');
  const [selectedActivity, setSelectedActivity] = useState<string>(SCREEN_ACTIVITIES[0]);

  const [snapshot, setSnapshot] = useState<ActiveTimerSnapshot | null>(() => loadActiveTimerSnapshot());
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const appStartPlayedRef = useRef(false);

  // Sync light / dark / system theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const isDark = settings.theme === 'dark' || (settings.theme === 'system' && mq.matches);
      root.classList.toggle('dark', isDark);
    };

    applyTheme();
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [settings.theme]);

  // Load IndexedDB sessions on mount
  const refreshSessions = useCallback(async () => {
    try {
      const loaded = await getAllSessions();
      setSessions(loaded);
    } catch (err) {
      console.error('Failed to load sessions from IndexedDB:', err);
    }
  }, []);

  useEffect(() => {
    refreshSessions();
  }, [refreshSessions]);

  // Play gentle App Start sound on first user gesture if enabled
  useEffect(() => {
    if (!settings.sound.events.appStart.enabled || appStartPlayedRef.current) return;
    const onFirstInteract = () => {
      if (!appStartPlayedRef.current) {
        appStartPlayedRef.current = true;
        playSoundEvent('appStart', settings.sound);
      }
      window.removeEventListener('pointerdown', onFirstInteract);
    };
    window.addEventListener('pointerdown', onFirstInteract, { once: true });
    return () => window.removeEventListener('pointerdown', onFirstInteract);
  }, [settings.sound]);

  // Tick timer + recover from visibility / focus changes
  useEffect(() => {
    if (!snapshot) return;

    const tick = () => setNowTick(Date.now());
    const intervalId = window.setInterval(tick, 250);
    const onVisibilityOrFocus = () => setNowTick(Date.now());

    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
    };
  }, [snapshot]);

  const evaluatedTimer = useMemo(
    () => evaluateTimerSnapshot(snapshot, settings, nowTick),
    [snapshot, settings, nowTick]
  );

  const todayKey = getLocalDateKey(nowTick);
  const todaySummary = useMemo(
    () => computeDailySummary(sessions, todayKey, settings.goals),
    [sessions, todayKey, settings.goals]
  );

  // Persist phase transitions & trigger audio/voice/notifications cleanly
  useEffect(() => {
    if (!snapshot || evaluatedTimer.advancedEvents.length === 0) return;

    const nextSnap = evaluatedTimer.nextSnapshot;
    if (nextSnap && nextSnap !== snapshot) {
      setSnapshot(nextSnap);
      saveActiveTimerSnapshot(nextSnap);
    }

    const lastEvent = evaluatedTimer.advancedEvents[evaluatedTimer.advancedEvents.length - 1];
    if (lastEvent === 'focus_complete') {
      playSoundEvent('focusComplete', settings.sound);
      playSoundEvent('eyeRestStart', settings.sound);
      announceVoiceEvent('focusComplete', settings.voice);
      triggerVibration([180, 80, 180], settings.notifications);
      if (settings.notifications.onFocusEnd || settings.notifications.onEyeRestStart) {
        sendSmartNotification(
          'EyeCare 20:20 — Eye Rest Time',
          'Focus block complete. Look at an object at least 20 feet away for 20 seconds.',
          'eyecare-rest-start',
          settings.notifications
        );
      }
    } else if (lastEvent === 'eye_rest_complete' || lastEvent === 'auto_stopped') {
      playSoundEvent('eyeRestComplete', settings.sound);
      announceVoiceEvent('restComplete', settings.voice);
      triggerVibration([140], settings.notifications);
      if (settings.notifications.onEyeRestEnd) {
        sendSmartNotification(
          'EyeCare 20:20 — Eye Rest Complete',
          lastEvent === 'auto_stopped'
            ? 'Eye rest finished. Resume when ready for your next cycle.'
            : 'Eye rest finished. Next focus cycle has started.',
          'eyecare-rest-end',
          settings.notifications
        );
      }
    }
  }, [evaluatedTimer, snapshot, settings]);

  // Daily goal completion check
  useEffect(() => {
    if (!snapshot || snapshot.dailyGoalNotified) return;
    const goalTargetMs = Math.max(1, settings.goals.dailyFocusMinutes) * 60 * 1000;
    const liveActiveTodayMs = todaySummary.totalActiveMs + evaluatedTimer.activeDurationMs;

    if (liveActiveTodayMs >= goalTargetMs) {
      const updated = { ...snapshot, dailyGoalNotified: true };
      setSnapshot(updated);
      saveActiveTimerSnapshot(updated);
      playSoundEvent('dailyGoalComplete', settings.sound);
      triggerVibration([120, 60, 120, 60, 200], settings.notifications);
      if (settings.notifications.onDailyGoalComplete) {
        sendSmartNotification(
          'EyeCare 20:20 — Daily Goal Reached',
          `You reached your daily focus goal of ${settings.goals.dailyFocusMinutes} minutes.`,
          'eyecare-daily-goal',
          settings.notifications
        );
      }
    }
  }, [snapshot, todaySummary.totalActiveMs, evaluatedTimer.activeDurationMs, settings]);

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleStart = () => {
    // Prevent duplicate timers
    if (snapshot) return;
    const now = Date.now();
    const fresh = startTimerSnapshot(selectedMode, selectedActivity, settings, now);
    setSnapshot(fresh);
    setNowTick(now);
    saveActiveTimerSnapshot(fresh);
    playSoundEvent('sessionStart', settings.sound);
    announceVoiceEvent('start', settings.voice);
    triggerVibration(80, settings.notifications);
  };

  const handlePause = () => {
    if (!snapshot || evaluatedTimer.status !== 'running') return;
    const now = Date.now();
    const paused = pauseTimerSnapshot(snapshot, settings, now);
    setSnapshot(paused);
    setNowTick(now);
    saveActiveTimerSnapshot(paused);
    playSoundEvent('pause', settings.sound);
    announceVoiceEvent('pause', settings.voice);
  };

  const handleResume = () => {
    if (!snapshot || evaluatedTimer.status !== 'paused') return;
    const now = Date.now();
    const resumed = resumeTimerSnapshot(snapshot, now);
    setSnapshot(resumed);
    setNowTick(now);
    saveActiveTimerSnapshot(resumed);
    playSoundEvent('resume', settings.sound);
    announceVoiceEvent('resume', settings.voice);
  };

  const handleStop = async () => {
    if (!snapshot) return;
    const now = Date.now();
    const record = finalizeSessionRecord(snapshot, settings, now);
    setSnapshot(null);
    saveActiveTimerSnapshot(null);
    playSoundEvent('stop', settings.sound);

    try {
      await saveSessionRecord(record);
      await refreshSessions();
    } catch (err) {
      console.error('Failed to save session record:', err);
    }
  };

  const handleAddCustomActivity = (name: string) => {
    const exists = customActivities.some((c) => c.name.toLowerCase() === name.toLowerCase());
    if (exists) return;
    const next = [
      { id: `act_${Date.now()}`, name, createdAt: Date.now() },
      ...customActivities,
    ];
    setCustomActivities(next);
    saveCustomActivities(next);
  };

  const handleDeleteCustomActivity = (id: string) => {
    const next = customActivities.filter((c) => c.id !== id);
    setCustomActivities(next);
    saveCustomActivities(next);
  };

  const handleDeleteSession = async (id: string) => {
    await deleteSessionRecord(id);
    await refreshSessions();
  };

  const handleDeleteAllSessions = async () => {
    await clearAllSessions();
    await refreshSessions();
  };

  const handleDeleteAllData = async () => {
    await resetAllLocalData();
    setSnapshot(null);
    setSettings(structuredClone(DEFAULT_SETTINGS));
    setCustomActivities([]);
    await refreshSessions();
  };

  return (
    <>
      <NavigationShell
        activeSection={activeSection}
        onNavigate={setActiveSection}
        language={settings.language}
        timer={evaluatedTimer}
      >
        {activeSection === 'dashboard' && (
          <DashboardPage
            settings={settings}
            todaySummary={todaySummary}
            timer={evaluatedTimer}
            selectedMode={selectedMode}
            selectedActivity={selectedActivity}
            customActivities={customActivities}
            onSelectMode={(mode, act) => {
              setSelectedMode(mode);
              setSelectedActivity(act);
            }}
            onStart={handleStart}
            onPause={handlePause}
            onResume={handleResume}
            onStop={handleStop}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'session' && (
          <StartSessionPage
            settings={settings}
            timer={evaluatedTimer}
            selectedMode={selectedMode}
            selectedActivity={selectedActivity}
            customActivities={customActivities}
            onSelectMode={(mode, act) => {
              setSelectedMode(mode);
              setSelectedActivity(act);
            }}
            onAddCustomActivity={handleAddCustomActivity}
            onDeleteCustomActivity={handleDeleteCustomActivity}
            onStart={handleStart}
            onPause={handlePause}
            onResume={handleResume}
            onStop={handleStop}
          />
        )}

        {activeSection === 'daily-reports' && (
          <DailyReportsPage
            sessions={sessions}
            settings={settings}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'history' && (
          <HistoryPage
            sessions={sessions}
            settings={settings}
            onDeleteSession={handleDeleteSession}
            onDeleteAllSessions={handleDeleteAllSessions}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'analytics' && (
          <AnalyticsPage sessions={sessions} settings={settings} />
        )}

        {activeSection === 'guide' && <EyeCareGuidePage language={settings.language} />}

        {activeSection === 'settings' && (
          <SettingsPage
            settings={settings}
            sessions={sessions}
            onUpdateSettings={handleUpdateSettings}
            onRefreshData={async () => {
              setSettings(loadSettings());
              setCustomActivities(loadCustomActivities());
              await refreshSessions();
            }}
            onResetStatistics={handleDeleteAllSessions}
            onDeleteAllData={handleDeleteAllData}
          />
        )}
      </NavigationShell>

      <OfflineAndUpdateBanners />
    </>
  );
}
