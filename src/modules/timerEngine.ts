import { getLocalDateKey } from './dailyStats';
import {
  ActiveTimerSnapshot,
  AppSettings,
  SessionMode,
  SessionRecord,
  TimerPhase,
  TimerStatus,
} from './types';

export interface EvaluatedTimerState {
  status: TimerStatus;
  phase: TimerPhase;
  phaseDurationMs: number;
  phaseElapsedMs: number;
  phaseRemainingMs: number;
  phaseProgressPct: number;
  activeDurationMs: number;
  pausedDurationMs: number;
  completedFocusBlocks: number;
  completedEyeBreaks: number;
  completedCycles: number;
  mode: SessionMode | null;
  activityName: string;
  sessionStartedAt: number | null;
  advancedEvents: Array<'focus_complete' | 'eye_rest_complete' | 'auto_stopped'>;
  nextSnapshot: ActiveTimerSnapshot | null;
}

export function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function startTimerSnapshot(
  mode: SessionMode,
  activityName: string,
  settings: AppSettings,
  now: number = Date.now()
): ActiveTimerSnapshot {
  const focusMs = Math.max(5, settings.timer.focusDurationSec) * 1000;
  const restMs = Math.max(5, settings.timer.eyeRestDurationSec) * 1000;

  return {
    sessionId: createSessionId(),
    mode,
    activityName: activityName.trim() || 'Focus Session',
    sessionStartedAt: now,
    status: 'running',
    phase: 'focus',
    focusDurationMs: focusMs,
    eyeRestDurationMs: restMs,
    phaseElapsedBeforeSegmentMs: 0,
    activeElapsedBeforeSegmentMs: 0,
    pausedElapsedBeforeSegmentMs: 0,
    segmentStartedAt: now,
    pausedAt: null,
    completedFocusBlocks: 0,
    completedEyeBreaks: 0,
    completedCycles: 0,
    dailyGoalNotified: false,
  };
}

export function evaluateTimerSnapshot(
  snapshot: ActiveTimerSnapshot | null,
  settings: AppSettings,
  now: number = Date.now()
): EvaluatedTimerState {
  if (!snapshot) {
    const focusMs = Math.max(5, settings.timer.focusDurationSec) * 1000;
    return {
      status: 'idle',
      phase: 'focus',
      phaseDurationMs: focusMs,
      phaseElapsedMs: 0,
      phaseRemainingMs: focusMs,
      phaseProgressPct: 0,
      activeDurationMs: 0,
      pausedDurationMs: 0,
      completedFocusBlocks: 0,
      completedEyeBreaks: 0,
      completedCycles: 0,
      mode: null,
      activityName: '',
      sessionStartedAt: null,
      advancedEvents: [],
      nextSnapshot: null,
    };
  }

  if (snapshot.status === 'paused') {
    const curDur = snapshot.phase === 'focus' ? snapshot.focusDurationMs : snapshot.eyeRestDurationMs;
    const phaseElapsed = Math.min(curDur, Math.max(0, snapshot.phaseElapsedBeforeSegmentMs));
    const phaseRemaining = Math.max(0, curDur - phaseElapsed);
    const extraPaused = snapshot.pausedAt ? Math.max(0, now - snapshot.pausedAt) : 0;

    return {
      status: 'paused',
      phase: snapshot.phase,
      phaseDurationMs: curDur,
      phaseElapsedMs: phaseElapsed,
      phaseRemainingMs: phaseRemaining,
      phaseProgressPct: curDur > 0 ? Math.min(100, (phaseElapsed / curDur) * 100) : 0,
      activeDurationMs: snapshot.activeElapsedBeforeSegmentMs,
      pausedDurationMs: snapshot.pausedElapsedBeforeSegmentMs + extraPaused,
      completedFocusBlocks: snapshot.completedFocusBlocks,
      completedEyeBreaks: snapshot.completedEyeBreaks,
      completedCycles: snapshot.completedCycles,
      mode: snapshot.mode,
      activityName: snapshot.activityName,
      sessionStartedAt: snapshot.sessionStartedAt,
      advancedEvents: [],
      nextSnapshot: snapshot,
    };
  }

  // Running: deterministically step forward across any phase boundaries since segmentStartedAt
  let remainingDelta = Math.max(0, now - snapshot.segmentStartedAt);
  let phase: TimerPhase = snapshot.phase;
  let phaseElapsed = Math.max(0, snapshot.phaseElapsedBeforeSegmentMs);
  let activeMs = snapshot.activeElapsedBeforeSegmentMs;
  const pausedMs = snapshot.pausedElapsedBeforeSegmentMs;
  let completedFocusBlocks = snapshot.completedFocusBlocks;
  let completedEyeBreaks = snapshot.completedEyeBreaks;
  let completedCycles = snapshot.completedCycles;
  let nextStatus: 'running' | 'paused' = 'running';
  let pausedAt: number | null = null;
  let segmentStartedAt = snapshot.segmentStartedAt;
  const advancedEvents: Array<'focus_complete' | 'eye_rest_complete' | 'auto_stopped'> = [];

  // Safety cap so corrupted old snapshots cannot loop infinitely
  let safetyCounter = 0;
  while (remainingDelta > 0 && safetyCounter < 500) {
    safetyCounter++;
    const curDur = phase === 'focus' ? snapshot.focusDurationMs : snapshot.eyeRestDurationMs;
    const needed = Math.max(0, curDur - phaseElapsed);

    if (remainingDelta < needed) {
      phaseElapsed += remainingDelta;
      activeMs += remainingDelta;
      remainingDelta = 0;
    } else {
      remainingDelta -= needed;
      activeMs += needed;

      if (phase === 'focus') {
        completedFocusBlocks++;
        advancedEvents.push('focus_complete');
        phase = 'eye_rest';
        phaseElapsed = 0;
      } else {
        completedEyeBreaks++;
        completedCycles++;
        advancedEvents.push('eye_rest_complete');
        phase = 'focus';
        phaseElapsed = 0;

        if (!settings.timer.autoRestart || !settings.timer.autoStartNextCycle) {
          nextStatus = 'paused';
          pausedAt = now - remainingDelta;
          advancedEvents.push('auto_stopped');
          remainingDelta = 0;
        }
      }
    }
  }

  // Rebase segment checkpoint if phase transitioned so subsequent ticks stay tight
  let updatedSnapshot = snapshot;
  if (advancedEvents.length > 0) {
    segmentStartedAt = now;
    updatedSnapshot = {
      ...snapshot,
      status: nextStatus,
      phase,
      phaseElapsedBeforeSegmentMs: phaseElapsed,
      activeElapsedBeforeSegmentMs: activeMs,
      pausedElapsedBeforeSegmentMs: pausedMs,
      segmentStartedAt,
      pausedAt,
      completedFocusBlocks,
      completedEyeBreaks,
      completedCycles,
    };
  }

  const curDur = phase === 'focus' ? snapshot.focusDurationMs : snapshot.eyeRestDurationMs;
  const phaseRemaining = Math.max(0, curDur - phaseElapsed);

  return {
    status: nextStatus,
    phase,
    phaseDurationMs: curDur,
    phaseElapsedMs: phaseElapsed,
    phaseRemainingMs: phaseRemaining,
    phaseProgressPct: curDur > 0 ? Math.min(100, (phaseElapsed / curDur) * 100) : 0,
    activeDurationMs: activeMs,
    pausedDurationMs: pausedMs,
    completedFocusBlocks,
    completedEyeBreaks,
    completedCycles,
    mode: snapshot.mode,
    activityName: snapshot.activityName,
    sessionStartedAt: snapshot.sessionStartedAt,
    advancedEvents,
    nextSnapshot: updatedSnapshot,
  };
}

export function pauseTimerSnapshot(
  snapshot: ActiveTimerSnapshot,
  settings: AppSettings,
  now: number = Date.now()
): ActiveTimerSnapshot {
  const evaluated = evaluateTimerSnapshot(snapshot, settings, now);
  return {
    ...snapshot,
    status: 'paused',
    phase: evaluated.phase,
    phaseElapsedBeforeSegmentMs: evaluated.phaseElapsedMs,
    activeElapsedBeforeSegmentMs: evaluated.activeDurationMs,
    pausedElapsedBeforeSegmentMs: evaluated.pausedDurationMs,
    segmentStartedAt: now,
    pausedAt: now,
    completedFocusBlocks: evaluated.completedFocusBlocks,
    completedEyeBreaks: evaluated.completedEyeBreaks,
    completedCycles: evaluated.completedCycles,
  };
}

export function resumeTimerSnapshot(
  snapshot: ActiveTimerSnapshot,
  now: number = Date.now()
): ActiveTimerSnapshot {
  const extraPaused = snapshot.pausedAt ? Math.max(0, now - snapshot.pausedAt) : 0;
  return {
    ...snapshot,
    status: 'running',
    pausedElapsedBeforeSegmentMs: snapshot.pausedElapsedBeforeSegmentMs + extraPaused,
    segmentStartedAt: now,
    pausedAt: null,
  };
}

export function finalizeSessionRecord(
  snapshot: ActiveTimerSnapshot,
  settings: AppSettings,
  now: number = Date.now(),
  notes?: string
): SessionRecord {
  const evaluated = evaluateTimerSnapshot(snapshot, settings, now);
  return {
    id: snapshot.sessionId,
    dateKey: getLocalDateKey(snapshot.sessionStartedAt),
    mode: snapshot.mode,
    activityName: snapshot.activityName,
    startTime: snapshot.sessionStartedAt,
    endTime: now,
    activeDurationMs: Math.max(1000, evaluated.activeDurationMs),
    pausedDurationMs: evaluated.pausedDurationMs,
    completedFocusBlocks: evaluated.completedFocusBlocks,
    completedEyeBreaks: evaluated.completedEyeBreaks,
    completedCycles: evaluated.completedCycles,
    status: evaluated.completedCycles >= 1 ? 'completed' : 'partial',
    notes,
  };
}
