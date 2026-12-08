export type NavSection =
  | 'dashboard'
  | 'session'
  | 'daily-reports'
  | 'history'
  | 'analytics'
  | 'guide'
  | 'settings';

export type SessionMode = 'screen' | 'study' | 'custom';

export type TimerPhase = 'focus' | 'eye_rest';

export type TimerStatus = 'idle' | 'running' | 'paused';

export type SessionStatus = 'completed' | 'partial';

export type ThemeMode = 'light' | 'dark' | 'system';

export type AppLanguage = 'en' | 'bn';

export type SoundPreset =
  | 'soft_chime'
  | 'crystal_bell'
  | 'warm_marimba'
  | 'zen_bowl'
  | 'gentle_pulse';

export type SoundEventKey =
  | 'appStart'
  | 'sessionStart'
  | 'focusComplete'
  | 'eyeRestStart'
  | 'eyeRestComplete'
  | 'pause'
  | 'resume'
  | 'stop'
  | 'dailyGoalComplete';

export interface EventSoundConfig {
  enabled: boolean;
  preset: SoundPreset;
}

export interface SoundSettings {
  masterEnabled: boolean;
  volume: number; // 0 to 1
  events: Record<SoundEventKey, EventSoundConfig>;
}

export interface VoiceSettings {
  enabled: boolean;
  bengaliEnabled: boolean;
  englishEnabled: boolean;
  speed: number; // 0.7 to 1.4
  volume: number; // 0 to 1
}

export interface NotificationSettings {
  enabled: boolean;
  vibrationEnabled: boolean;
  onFocusEnd: boolean;
  onEyeRestStart: boolean;
  onEyeRestEnd: boolean;
  onDailyGoalComplete: boolean;
}

export interface TimerSettings {
  focusDurationSec: number; // Default 1200 (20 min)
  eyeRestDurationSec: number; // Default 20 (20 sec)
  autoRestart: boolean;
  autoStartNextCycle: boolean;
}

export interface GoalSettings {
  dailyFocusMinutes: number; // Default 180 (3 hrs)
  dailyStudyMinutes: number; // Default 120 (2 hrs)
  dailyScreenSessions: number; // Default 4 sessions
}

export interface AppSettings {
  timer: TimerSettings;
  sound: SoundSettings;
  voice: VoiceSettings;
  notifications: NotificationSettings;
  theme: ThemeMode;
  language: AppLanguage;
  goals: GoalSettings;
}

export interface CustomActivity {
  id: string;
  name: string;
  createdAt: number;
}

export interface SessionRecord {
  id: string;
  dateKey: string; // YYYY-MM-DD in local timezone
  mode: SessionMode;
  activityName: string;
  startTime: number; // epoch ms
  endTime: number; // epoch ms
  activeDurationMs: number;
  pausedDurationMs: number;
  completedFocusBlocks: number;
  completedEyeBreaks: number;
  completedCycles: number;
  status: SessionStatus;
  notes?: string;
}

export interface ActiveTimerSnapshot {
  sessionId: string;
  mode: SessionMode;
  activityName: string;
  sessionStartedAt: number;
  status: Exclude<TimerStatus, 'idle'>;
  phase: TimerPhase;
  focusDurationMs: number;
  eyeRestDurationMs: number;
  phaseElapsedBeforeSegmentMs: number;
  activeElapsedBeforeSegmentMs: number;
  pausedElapsedBeforeSegmentMs: number;
  segmentStartedAt: number;
  pausedAt: number | null;
  completedFocusBlocks: number;
  completedEyeBreaks: number;
  completedCycles: number;
  dailyGoalNotified: boolean;
}

export interface DailySummary {
  dateKey: string;
  screenTimeMs: number;
  studyTimeMs: number;
  customTimeMs: number;
  totalActiveMs: number;
  totalPausedMs: number;
  totalSessions: number;
  screenSessionsCount: number;
  studySessionsCount: number;
  customSessionsCount: number;
  completedEyeBreaks: number;
  completedCycles: number;
  averageSessionMs: number;
  longestSessionMs: number;
  goalCompletionPct: number;
}

export interface BackupPayload {
  app: 'EyeCare 20:20';
  version: 1;
  exportedAt: number;
  settings: AppSettings;
  customActivities: CustomActivity[];
  sessions: SessionRecord[];
}

export const SCREEN_ACTIVITIES = [
  'Mobile screen work',
  'Computer work',
  'Online learning',
  'Other digital activities',
] as const;

export const STUDY_ACTIVITIES = [
  'Reading books',
  'Writing',
  'Studying',
  'Learning',
] as const;

export const DEFAULT_SETTINGS: AppSettings = {
  timer: {
    focusDurationSec: 20 * 60,
    eyeRestDurationSec: 20,
    autoRestart: true,
    autoStartNextCycle: true,
  },
  sound: {
    masterEnabled: true,
    volume: 0.7,
    events: {
      appStart: { enabled: false, preset: 'soft_chime' },
      sessionStart: { enabled: true, preset: 'soft_chime' },
      focusComplete: { enabled: true, preset: 'crystal_bell' },
      eyeRestStart: { enabled: true, preset: 'zen_bowl' },
      eyeRestComplete: { enabled: true, preset: 'warm_marimba' },
      pause: { enabled: true, preset: 'gentle_pulse' },
      resume: { enabled: true, preset: 'soft_chime' },
      stop: { enabled: true, preset: 'warm_marimba' },
      dailyGoalComplete: { enabled: true, preset: 'crystal_bell' },
    },
  },
  voice: {
    enabled: true,
    bengaliEnabled: false,
    englishEnabled: true,
    speed: 1.0,
    volume: 0.85,
  },
  notifications: {
    enabled: false,
    vibrationEnabled: true,
    onFocusEnd: true,
    onEyeRestStart: true,
    onEyeRestEnd: true,
    onDailyGoalComplete: true,
  },
  theme: 'system',
  language: 'en',
  goals: {
    dailyFocusMinutes: 180,
    dailyStudyMinutes: 120,
    dailyScreenSessions: 4,
  },
};
