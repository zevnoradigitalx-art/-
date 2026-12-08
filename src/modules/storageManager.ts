import {
  ActiveTimerSnapshot,
  AppSettings,
  BackupPayload,
  CustomActivity,
  DEFAULT_SETTINGS,
  SessionRecord,
} from './types';

const DB_NAME = 'eyecare_20_20_db';
const DB_VERSION = 1;
const SESSIONS_STORE = 'sessions';

const LS_SETTINGS_KEY = 'eyecare_20_20_settings_v1';
const LS_CUSTOM_ACTIVITIES_KEY = 'eyecare_20_20_custom_activities_v1';
const LS_ACTIVE_TIMER_KEY = 'eyecare_20_20_active_timer_v1';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SESSIONS_STORE)) {
        const store = db.createObjectStore(SESSIONS_STORE, { keyPath: 'id' });
        store.createIndex('dateKey', 'dateKey', { unique: false });
        store.createIndex('startTime', 'startTime', { unique: false });
        store.createIndex('mode', 'mode', { unique: false });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB.'));
    };
  });

  return dbPromise;
}

export async function getAllSessions(): Promise<SessionRecord[]> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(SESSIONS_STORE, 'readonly');
      const store = tx.objectStore(SESSIONS_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as SessionRecord[]) || [];
        rows.sort((a, b) => b.startTime - a.startTime);
        resolve(rows);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read sessions.'));
    });
  } catch (err) {
    console.error('IndexedDB getAllSessions error:', err);
    throw err;
  }
}

export async function saveSessionRecord(record: SessionRecord): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SESSIONS_STORE, 'readwrite');
    const store = tx.objectStore(SESSIONS_STORE);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Failed to save session.'));
  });
}

export async function deleteSessionRecord(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SESSIONS_STORE, 'readwrite');
    const store = tx.objectStore(SESSIONS_STORE);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Failed to delete session.'));
  });
}

export async function clearAllSessions(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SESSIONS_STORE, 'readwrite');
    const store = tx.objectStore(SESSIONS_STORE);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Failed to clear sessions.'));
  });
}

function mergeDeepSettings(raw: Partial<AppSettings> | null | undefined): AppSettings {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SETTINGS);

  const mergedEvents = { ...DEFAULT_SETTINGS.sound.events };
  if (raw.sound?.events) {
    for (const key of Object.keys(mergedEvents) as Array<keyof typeof mergedEvents>) {
      if (raw.sound.events[key]) {
        mergedEvents[key] = {
          enabled: raw.sound.events[key].enabled ?? mergedEvents[key].enabled,
          preset: raw.sound.events[key].preset ?? mergedEvents[key].preset,
        };
      }
    }
  }

  return {
    timer: { ...DEFAULT_SETTINGS.timer, ...(raw.timer ?? {}) },
    sound: {
      masterEnabled: raw.sound?.masterEnabled ?? DEFAULT_SETTINGS.sound.masterEnabled,
      volume: typeof raw.sound?.volume === 'number' ? raw.sound.volume : DEFAULT_SETTINGS.sound.volume,
      events: mergedEvents,
    },
    voice: { ...DEFAULT_SETTINGS.voice, ...(raw.voice ?? {}) },
    notifications: { ...DEFAULT_SETTINGS.notifications, ...(raw.notifications ?? {}) },
    theme: raw.theme ?? DEFAULT_SETTINGS.theme,
    language: raw.language ?? DEFAULT_SETTINGS.language,
    goals: { ...DEFAULT_SETTINGS.goals, ...(raw.goals ?? {}) },
  };
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (!raw) return structuredClone(DEFAULT_SETTINGS);
    return mergeDeepSettings(JSON.parse(raw) as Partial<AppSettings>);
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to persist settings:', err);
  }
}

export function loadCustomActivities(): CustomActivity[] {
  try {
    const raw = localStorage.getItem(LS_CUSTOM_ACTIVITIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomActivities(items: CustomActivity[]): void {
  try {
    localStorage.setItem(LS_CUSTOM_ACTIVITIES_KEY, JSON.stringify(items));
  } catch (err) {
    console.error('Failed to persist custom activities:', err);
  }
}

export function loadActiveTimerSnapshot(): ActiveTimerSnapshot | null {
  try {
    const raw = localStorage.getItem(LS_ACTIVE_TIMER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveTimerSnapshot;
    if (!parsed || !parsed.sessionId || !parsed.sessionStartedAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveTimerSnapshot(snapshot: ActiveTimerSnapshot | null): void {
  try {
    if (!snapshot) {
      localStorage.removeItem(LS_ACTIVE_TIMER_KEY);
    } else {
      localStorage.setItem(LS_ACTIVE_TIMER_KEY, JSON.stringify(snapshot));
    }
  } catch (err) {
    console.error('Failed to persist active timer snapshot:', err);
  }
}

export async function createBackupPayload(): Promise<BackupPayload> {
  const sessions = await getAllSessions();
  return {
    app: 'EyeCare 20:20',
    version: 1,
    exportedAt: Date.now(),
    settings: loadSettings(),
    customActivities: loadCustomActivities(),
    sessions,
  };
}

export interface ImportResult {
  importedSessions: number;
  skippedExistingSessions: number;
  importedCustomActivities: number;
  settingsRestored: boolean;
}

export async function importBackupPayload(
  rawData: unknown,
  options: { restoreSettings?: boolean } = { restoreSettings: true }
): Promise<ImportResult> {
  if (!rawData || typeof rawData !== 'object') {
    throw new Error('Invalid backup file format.');
  }

  const data = rawData as Partial<BackupPayload>;
  if (data.app !== 'EyeCare 20:20' || !Array.isArray(data.sessions)) {
    throw new Error('Backup file is not a valid EyeCare 20:20 export.');
  }

  const existing = await getAllSessions();
  const existingIds = new Set(existing.map((s) => s.id));

  let importedSessions = 0;
  let skippedExistingSessions = 0;

  for (const item of data.sessions) {
    if (!item || typeof item.id !== 'string' || typeof item.startTime !== 'number') {
      continue;
    }
    // Never silently overwrite existing records
    if (existingIds.has(item.id)) {
      skippedExistingSessions++;
      continue;
    }
    await saveSessionRecord({
      id: item.id,
      dateKey: String(item.dateKey || ''),
      mode: item.mode === 'screen' || item.mode === 'study' || item.mode === 'custom' ? item.mode : 'custom',
      activityName: String(item.activityName || 'Session'),
      startTime: Number(item.startTime),
      endTime: Number(item.endTime || item.startTime),
      activeDurationMs: Math.max(0, Number(item.activeDurationMs || 0)),
      pausedDurationMs: Math.max(0, Number(item.pausedDurationMs || 0)),
      completedFocusBlocks: Math.max(0, Number(item.completedFocusBlocks || 0)),
      completedEyeBreaks: Math.max(0, Number(item.completedEyeBreaks || 0)),
      completedCycles: Math.max(0, Number(item.completedCycles || 0)),
      status: item.status === 'completed' ? 'completed' : 'partial',
      notes: item.notes ? String(item.notes) : undefined,
    });
    existingIds.add(item.id);
    importedSessions++;
  }

  let importedCustomActivities = 0;
  if (Array.isArray(data.customActivities)) {
    const currentActivities = loadCustomActivities();
    const existingNames = new Set(currentActivities.map((a) => a.name.trim().toLowerCase()));
    const nextActivities = [...currentActivities];
    for (const act of data.customActivities) {
      if (act && typeof act.name === 'string' && act.name.trim()) {
        const key = act.name.trim().toLowerCase();
        if (!existingNames.has(key)) {
          nextActivities.push({
            id: typeof act.id === 'string' ? act.id : `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name: act.name.trim(),
            createdAt: typeof act.createdAt === 'number' ? act.createdAt : Date.now(),
          });
          existingNames.add(key);
          importedCustomActivities++;
        }
      }
    }
    saveCustomActivities(nextActivities);
  }

  let settingsRestored = false;
  if (options.restoreSettings && data.settings) {
    saveSettings(mergeDeepSettings(data.settings));
    settingsRestored = true;
  }

  return {
    importedSessions,
    skippedExistingSessions,
    importedCustomActivities,
    settingsRestored,
  };
}

export function exportSessionsToCSV(sessions: SessionRecord[]): string {
  const headers = [
    'ID',
    'Date',
    'Mode',
    'Activity',
    'Start Time',
    'End Time',
    'Active Duration (sec)',
    'Paused Duration (sec)',
    'Completed Focus Blocks',
    'Completed Eye Breaks',
    'Completed Cycles',
    'Status',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = sessions.map((s) => [
    s.id,
    s.dateKey,
    s.mode,
    s.activityName,
    new Date(s.startTime).toISOString(),
    new Date(s.endTime).toISOString(),
    Math.round(s.activeDurationMs / 1000),
    Math.round(s.pausedDurationMs / 1000),
    s.completedFocusBlocks,
    s.completedEyeBreaks,
    s.completedCycles,
    s.status,
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
}

export function resetAllLocalData(): Promise<void> {
  saveActiveTimerSnapshot(null);
  saveCustomActivities([]);
  saveSettings(structuredClone(DEFAULT_SETTINGS));
  return clearAllSessions();
}
