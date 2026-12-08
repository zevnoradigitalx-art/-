import React, { useMemo, useState } from 'react';
import { Calendar, Eye, Search, Trash2, X } from 'lucide-react';
import { formatDurationShort } from '../modules/dailyStats';
import { getTranslations } from '../modules/i18n';
import { AppSettings, NavSection, SessionMode, SessionRecord } from '../modules/types';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface HistoryPageProps {
  sessions: SessionRecord[];
  settings: AppSettings;
  onDeleteSession: (id: string) => Promise<void>;
  onDeleteAllSessions: () => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  sessions,
  settings,
  onDeleteSession,
  onDeleteAllSessions,
  onNavigate,
}) => {
  const t = getTranslations(settings.language);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | SessionMode>('all');
  const [detailSession, setDetailSession] = useState<SessionRecord | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (filterMode !== 'all' && s.mode !== filterMode) return false;
      if (filterDate && s.dateKey !== filterDate) return false;
      if (q) {
        const matchesActivity = s.activityName.toLowerCase().includes(q);
        const matchesMode = t.modes[s.mode].toLowerCase().includes(q);
        const matchesDate = s.dateKey.includes(q);
        if (!matchesActivity && !matchesMode && !matchesDate) return false;
      }
      return true;
    });
  }, [sessions, searchQuery, filterDate, filterMode, t.modes]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {t.nav.history}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {sessions.length} saved session{sessions.length === 1 ? '' : 's'} stored locally in IndexedDB
          </p>
        </div>

        {sessions.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Delete All Records</span>
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search activity or mode..."
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="relative flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              aria-label="Filter by date"
              className="flex-1 min-h-[44px] pl-10 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {filterDate && (
              <button
                type="button"
                onClick={() => setFilterDate('')}
                aria-label="Clear date filter"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['all', 'screen', 'study', 'custom'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setFilterMode(m)}
                className={`flex-1 min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  filterMode === m
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {m === 'all' ? 'All' : m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Session List / Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {sessions.length === 0
                ? 'No sessions saved yet. Completed or stopped sessions appear here automatically.'
                : 'No sessions match your current search or filters.'}
            </p>
            {sessions.length === 0 && (
              <button
                type="button"
                onClick={() => onNavigate('session')}
                className="mt-4 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
              >
                Start a Session
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((s) => (
              <div
                key={s.id}
                className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {s.activityName}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {t.modes[s.mode]}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 tabular-nums">
                    <span className="font-mono-tabular">{s.dateKey}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {' – '}
                      {new Date(s.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{s.completedCycles} cycle{s.completedCycles === 1 ? '' : 's'}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        s.status === 'completed'
                          ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {s.status === 'completed' ? 'Completed' : 'Partial'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                  <div className="text-left md:text-right">
                    <div className="text-sm font-bold font-mono-tabular">
                      Active: {formatDurationShort(s.activeDurationMs)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                      Paused: {formatDurationShort(s.pausedDurationMs)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDetailSession(s)}
                      aria-label="View session details"
                      className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(s.id)}
                      aria-label="Delete session"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:border-red-300 dark:hover:border-red-800 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Session Details Modal */}
      {detailSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="session-detail-title"
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="session-detail-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {detailSession.activityName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.modes[detailSession.mode]} · {detailSession.dateKey}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailSession(null)}
                aria-label="Close details"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="mt-5 space-y-3 text-sm border-t border-slate-100 dark:border-slate-800 pt-4">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Start Time</dt>
                <dd className="font-mono-tabular font-medium">
                  {new Date(detailSession.startTime).toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">End Time</dt>
                <dd className="font-mono-tabular font-medium">
                  {new Date(detailSession.endTime).toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Active Duration</dt>
                <dd className="font-mono-tabular font-semibold text-blue-600 dark:text-blue-400">
                  {formatDurationShort(detailSession.activeDurationMs)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Paused Duration</dt>
                <dd className="font-mono-tabular font-medium">
                  {formatDurationShort(detailSession.pausedDurationMs)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Completed Cycles</dt>
                <dd className="font-mono-tabular font-medium">{detailSession.completedCycles}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Completed Eye Breaks</dt>
                <dd className="font-mono-tabular font-medium">{detailSession.completedEyeBreaks}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                <dd className="font-medium capitalize">{detailSession.status}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => setDetailSession(null)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="Delete Session Record?"
        message="This session record will be permanently removed from your local history."
        confirmLabel="Delete"
        onConfirm={async () => {
          if (pendingDeleteId) {
            await onDeleteSession(pendingDeleteId);
          }
          setPendingDeleteId(null);
        }}
        onCancel={() => setPendingDeleteId(null)}
      />

      <ConfirmDialog
        open={confirmClearAll}
        title="Delete All Session History?"
        message="This will permanently delete all saved sessions from IndexedDB. Export a JSON backup in Settings first if you want to keep a copy."
        confirmLabel="Delete All"
        onConfirm={async () => {
          await onDeleteAllSessions();
          setConfirmClearAll(false);
        }}
        onCancel={() => setConfirmClearAll(false)}
      />
    </div>
  );
};
