import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Download,
  FileSpreadsheet,
  Globe,
  Palette,
  Play,
  RotateCcw,
  Smartphone,
  Target,
  Timer,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { getTranslations } from '../modules/i18n';
import {
  getNotificationPermissionState,
  NotificationPermissionState,
  requestNotificationPermission,
} from '../modules/notificationManager';
import { previewSoundEvent } from '../modules/soundManager';
import {
  createBackupPayload,
  exportSessionsToCSV,
  importBackupPayload,
} from '../modules/storageManager';
import {
  AppLanguage,
  AppSettings,
  SessionRecord,
  SoundEventKey,
  SoundPreset,
  ThemeMode,
} from '../modules/types';
import { getVoiceAvailability, testVoice, VoiceAvailability } from '../modules/voiceManager';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PWAInstallButton } from '../components/PWAInstallBanner';

interface SettingsPageProps {
  settings: AppSettings;
  sessions: SessionRecord[];
  onUpdateSettings: (next: AppSettings) => void;
  onRefreshData: () => Promise<void>;
  onResetStatistics: () => Promise<void>;
  onDeleteAllData: () => Promise<void>;
}

const SOUND_PRESET_LABELS: Record<SoundPreset, string> = {
  soft_chime: 'Soft Chime',
  crystal_bell: 'Crystal Bell',
  warm_marimba: 'Warm Marimba',
  zen_bowl: 'Zen Bowl',
  gentle_pulse: 'Gentle Pulse',
};

const SOUND_EVENT_LABELS: Record<SoundEventKey, string> = {
  appStart: 'App Start',
  sessionStart: 'Session Start',
  focusComplete: 'Focus Complete',
  eyeRestStart: 'Eye Rest Start',
  eyeRestComplete: 'Eye Rest Complete',
  pause: 'Pause',
  resume: 'Resume',
  stop: 'Stop',
  dailyGoalComplete: 'Daily Goal Complete',
};

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  sessions,
  onUpdateSettings,
  onRefreshData,
  onResetStatistics,
  onDeleteAllData,
}) => {
  const t = getTranslations(settings.language);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [notifPerm, setNotifPerm] = useState<NotificationPermissionState>(getNotificationPermissionState());
  const [voiceAvail, setVoiceAvail] = useState<VoiceAvailability>(getVoiceAvailability());
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [dataNotice, setDataNotice] = useState<string | null>(null);
  const [confirmResetStats, setConfirmResetStats] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  useEffect(() => {
    const refreshVoices = () => setVoiceAvail(getVoiceAvailability());
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
    }
  }, []);

  const updateTimer = (patch: Partial<AppSettings['timer']>) => {
    onUpdateSettings({ ...settings, timer: { ...settings.timer, ...patch } });
  };

  const updateSound = (patch: Partial<AppSettings['sound']>) => {
    onUpdateSettings({ ...settings, sound: { ...settings.sound, ...patch } });
  };

  const updateSoundEvent = (key: SoundEventKey, patch: Partial<{ enabled: boolean; preset: SoundPreset }>) => {
    onUpdateSettings({
      ...settings,
      sound: {
        ...settings.sound,
        events: {
          ...settings.sound.events,
          [key]: { ...settings.sound.events[key], ...patch },
        },
      },
    });
  };

  const updateVoice = (patch: Partial<AppSettings['voice']>) => {
    onUpdateSettings({ ...settings, voice: { ...settings.voice, ...patch } });
  };

  const updateNotifications = (patch: Partial<AppSettings['notifications']>) => {
    onUpdateSettings({ ...settings, notifications: { ...settings.notifications, ...patch } });
  };

  const updateGoals = (patch: Partial<AppSettings['goals']>) => {
    onUpdateSettings({ ...settings, goals: { ...settings.goals, ...patch } });
  };

  const handleToggleNotifications = async (checked: boolean) => {
    if (!checked) {
      updateNotifications({ enabled: false });
      return;
    }
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
    updateNotifications({ enabled: perm === 'granted' });
  };

  const handleExportJSON = async () => {
    const payload = await createBackupPayload();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadFile(`eyecare-20-20-backup-${dateStamp}.json`, JSON.stringify(payload, null, 2), 'application/json');
    setDataNotice(`Exported ${payload.sessions.length} session(s) to JSON backup.`);
  };

  const handleExportCSV = () => {
    const csv = exportSessionsToCSV(sessions);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadFile(`eyecare-20-20-report-${dateStamp}.csv`, csv, 'text/csv;charset=utf-8');
    setDataNotice(`Exported ${sessions.length} session(s) to CSV.`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await importBackupPayload(parsed, { restoreSettings: true });
      await onRefreshData();
      setDataNotice(
        `Imported ${res.importedSessions} new session(s), skipped ${res.skippedExistingSessions} existing record(s), and added ${res.importedCustomActivities} custom activity preset(s).`
      );
    } catch (err) {
      setDataNotice(err instanceof Error ? err.message : 'Failed to import backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const focusMinutesValue = Math.max(1, Math.round(settings.timer.focusDurationSec / 60));

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {t.nav.settings}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Customize your 20-20-20 cycle, audio, voice guidance, notifications, goals, and local backups.
        </p>
      </div>

      {/* 1. TIMER SETTINGS */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Timer className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-base font-semibold">Timer</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Focus duration (minutes)
            </span>
            <input
              type="number"
              min={1}
              max={120}
              value={focusMinutesValue}
              onChange={(e) => {
                const mins = Math.max(1, Math.min(120, Number(e.target.value) || 20));
                updateTimer({ focusDurationSec: mins * 60 });
              }}
              className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular text-sm"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Eye rest duration (seconds)
            </span>
            <input
              type="number"
              min={5}
              max={300}
              value={settings.timer.eyeRestDurationSec}
              onChange={(e) => {
                const secs = Math.max(5, Math.min(300, Number(e.target.value) || 20));
                updateTimer({ eyeRestDurationSec: secs });
              }}
              className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular text-sm"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400">Quick presets:</span>
          <button
            type="button"
            onClick={() => updateTimer({ focusDurationSec: 20 * 60, eyeRestDurationSec: 20 })}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Standard 20m / 20s
          </button>
          <button
            type="button"
            onClick={() => updateTimer({ focusDurationSec: 15, eyeRestDurationSec: 5 })}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Quick Test 15s / 5s
          </button>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[40px]">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Auto restart continuous 20-20-20 cycle
            </span>
            <input
              type="checkbox"
              checked={settings.timer.autoRestart}
              onChange={(e) => updateTimer({ autoRestart: e.target.checked })}
              className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[40px]">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Auto start next focus cycle immediately after eye rest
            </span>
            <input
              type="checkbox"
              checked={settings.timer.autoStartNextCycle}
              onChange={(e) => updateTimer({ autoStartNextCycle: e.target.checked })}
              className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
            />
          </label>
        </div>
      </section>

      {/* 2. SOUND SETTINGS */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold">Sound Effects</h2>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Master Sound</span>
            <input
              type="checkbox"
              checked={settings.sound.masterEnabled}
              onChange={(e) => updateSound({ masterEnabled: e.target.checked })}
              className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
            />
          </label>
        </div>

        <div>
          <div className="flex items-center justify-between text-sm mb-1.5">
            <span className="text-slate-700 dark:text-slate-300">Master Volume</span>
            <span className="font-mono-tabular text-xs font-semibold">
              {Math.round(settings.sound.volume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.sound.volume}
            onChange={(e) => updateSound({ volume: Number(e.target.value) })}
            className="w-full accent-blue-600 cursor-pointer"
          />
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
          {(Object.keys(SOUND_EVENT_LABELS) as SoundEventKey[]).map((eventKey) => {
            const cfg = settings.sound.events[eventKey];
            return (
              <div key={eventKey} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="inline-flex items-center gap-3 cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={cfg.enabled}
                    onChange={(e) => updateSoundEvent(eventKey, { enabled: e.target.checked })}
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                  <span className="text-sm text-slate-800 dark:text-slate-200">
                    {SOUND_EVENT_LABELS[eventKey]}
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <select
                    value={cfg.preset}
                    onChange={(e) => updateSoundEvent(eventKey, { preset: e.target.value as SoundPreset })}
                    aria-label={`Sound selection for ${SOUND_EVENT_LABELS[eventKey]}`}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
                  >
                    {(Object.keys(SOUND_PRESET_LABELS) as SoundPreset[]).map((p) => (
                      <option key={p} value={p}>
                        {SOUND_PRESET_LABELS[p]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => previewSoundEvent(cfg.preset, settings.sound.volume, eventKey)}
                    aria-label={`Preview ${SOUND_EVENT_LABELS[eventKey]}`}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. VOICE ANNOUNCEMENTS */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold">Voice Announcements (Web Speech API)</h2>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Enable Voice</span>
            <input
              type="checkbox"
              checked={settings.voice.enabled}
              onChange={(e) => updateVoice({ enabled: e.target.checked })}
              className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
            <div>
              <div className="text-sm font-medium">Bengali Voice (বাংলা)</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {voiceAvail.hasBengaliVoice ? 'Device voice available' : 'Fallback mode if OS lacks Bengali TTS'}
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.voice.bengaliEnabled}
              onChange={(e) => updateVoice({ bengaliEnabled: e.target.checked })}
              className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
            <div>
              <div className="text-sm font-medium">English Voice</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {voiceAvail.hasEnglishVoice ? 'Device voice available' : 'Web Speech fallback'}
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.voice.englishEnabled}
              onChange={(e) => updateVoice({ englishEnabled: e.target.checked })}
              className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span>Voice Speed</span>
              <span className="font-mono-tabular text-xs font-semibold">{settings.voice.speed.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.4}
              step={0.1}
              value={settings.voice.speed}
              onChange={(e) => updateVoice({ speed: Number(e.target.value) })}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>
          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span>Voice Volume</span>
              <span className="font-mono-tabular text-xs font-semibold">
                {Math.round(settings.voice.volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.voice.volume}
              onChange={(e) => updateVoice({ volume: Number(e.target.value) })}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const res = testVoice('bn', settings.voice);
              setVoiceNotice(res.message ?? 'Played Bengali voice sample.');
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Test Bengali Voice
          </button>
          <button
            type="button"
            onClick={() => {
              const res = testVoice('en', settings.voice);
              setVoiceNotice(res.message ?? 'Played English voice sample.');
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Test English Voice
          </button>
        </div>

        {voiceNotice && (
          <p className="text-xs text-slate-600 dark:text-slate-400">{voiceNotice}</p>
        )}
      </section>

      {/* 4. NOTIFICATIONS */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold">Smart Notifications &amp; Vibration</h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 capitalize">
            Permission: {notifPerm}
          </span>
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[40px]">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Enable browser notifications
            </span>
            <input
              type="checkbox"
              checked={settings.notifications.enabled}
              onChange={(e) => handleToggleNotifications(e.target.checked)}
              className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[40px]">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Enable vibration feedback (supported mobile devices)
            </span>
            <input
              type="checkbox"
              checked={settings.notifications.vibrationEnabled}
              onChange={(e) => updateNotifications({ vibrationEnabled: e.target.checked })}
              className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-sm">
          <label className="flex items-center gap-2.5 py-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.notifications.onFocusEnd}
              onChange={(e) => updateNotifications({ onFocusEnd: e.target.checked })}
              className="w-4 h-4 accent-blue-600 rounded"
            />
            <span>Notify when focus ends</span>
          </label>
          <label className="flex items-center gap-2.5 py-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.notifications.onEyeRestStart}
              onChange={(e) => updateNotifications({ onEyeRestStart: e.target.checked })}
              className="w-4 h-4 accent-blue-600 rounded"
            />
            <span>Notify when eye rest begins</span>
          </label>
          <label className="flex items-center gap-2.5 py-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.notifications.onEyeRestEnd}
              onChange={(e) => updateNotifications({ onEyeRestEnd: e.target.checked })}
              className="w-4 h-4 accent-blue-600 rounded"
            />
            <span>Notify when eye rest ends</span>
          </label>
          <label className="flex items-center gap-2.5 py-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.notifications.onDailyGoalComplete}
              onChange={(e) => updateNotifications({ onDailyGoalComplete: e.target.checked })}
              className="w-4 h-4 accent-blue-600 rounded"
            />
            <span>Notify when daily goal completes</span>
          </label>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Note: Browser and OS policies govern background execution in PWAs. EyeCare 20:20 uses timestamp recovery
          to synchronize elapsed time and phase accurately whenever the app returns to focus.
        </p>
      </section>

      {/* 5. APPEARANCE & LANGUAGE */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold">Appearance</h2>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(['light', 'dark', 'system'] as ThemeMode[]).map((theme) => (
              <button
                key={theme}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme })}
                className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                  settings.theme === theme
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {theme}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold">Language</h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'en', label: 'English' },
                { id: 'bn', label: 'বাংলা (Bengali)' },
              ] as Array<{ id: AppLanguage; label: string }>
            ).map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, language: lang.id })}
                className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                  settings.language === lang.id
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* 6. GOALS */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Target className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-base font-semibold">Daily Goals</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Daily focus goal (min)
            </span>
            <input
              type="number"
              min={10}
              max={960}
              value={settings.goals.dailyFocusMinutes}
              onChange={(e) =>
                updateGoals({ dailyFocusMinutes: Math.max(10, Number(e.target.value) || 180) })
              }
              className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Daily study goal (min)
            </span>
            <input
              type="number"
              min={10}
              max={960}
              value={settings.goals.dailyStudyMinutes}
              onChange={(e) =>
                updateGoals({ dailyStudyMinutes: Math.max(10, Number(e.target.value) || 120) })
              }
              className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Daily screen session goal
            </span>
            <input
              type="number"
              min={1}
              max={50}
              value={settings.goals.dailyScreenSessions}
              onChange={(e) =>
                updateGoals({ dailyScreenSessions: Math.max(1, Number(e.target.value) || 4) })
              }
              className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular text-sm"
            />
          </label>
        </div>
      </section>

      {/* 7. PWA INSTALLATION */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-base font-semibold">PWA Installation &amp; Android Guide</h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Install EyeCare 20:20 on Android, desktop Chrome/Edge, or iOS Safari for offline access and a standalone
          app experience with no subscription required.
        </p>
        <div className="max-w-xs">
          <PWAInstallButton />
        </div>
      </section>

      {/* 8. DATA & BACKUP */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="text-base font-semibold">Data, Backups &amp; Exports</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          All session data stays local in your browser’s IndexedDB. Importing a JSON backup adds new records
          without silently overwriting existing sessions.
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportJSON}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Import JSON Backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export CSV Report</span>
          </button>
        </div>

        {dataNotice && (
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">{dataNotice}</p>
        )}

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setConfirmResetStats(true)}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Statistics</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmDeleteAll(true)}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete All Data</span>
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmResetStats}
        title="Reset All Session Statistics?"
        message="This will clear all saved session history while keeping your timer, sound, and voice settings."
        confirmLabel="Reset Statistics"
        onConfirm={async () => {
          await onResetStatistics();
          setConfirmResetStats(false);
          setDataNotice('All session statistics were cleared.');
        }}
        onCancel={() => setConfirmResetStats(false)}
      />

      <ConfirmDialog
        open={confirmDeleteAll}
        title="Delete All Application Data?"
        message="This will permanently erase all saved sessions, custom activity names, and reset all settings to defaults."
        confirmLabel="Delete Everything"
        onConfirm={async () => {
          await onDeleteAllData();
          setConfirmDeleteAll(false);
          setDataNotice('All local data and settings have been reset.');
        }}
        onCancel={() => setConfirmDeleteAll(false)}
      />
    </div>
  );
};
