import React, { useState } from 'react';
import { Download, RefreshCw, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall, useSWRegistration } from '../modules/pwaManager';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'w-full px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'w-full px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Smartphone className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <span>{isIOS ? 'Install on iOS' : 'Install Guide'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 id="install-guide-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Install EyeCare 20:20
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close guide"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Android (Chrome / Edge)</p>
                <ol className="mt-1.5 list-decimal pl-5 space-y-1">
                  <li>Open EyeCare 20:20 in Chrome or Edge.</li>
                  <li>Tap the browser menu icon (three dots) in the top right.</li>
                  <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                  <li>Confirm to launch EyeCare 20:20 as a standalone app offline.</li>
                </ol>
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <p className="font-semibold text-slate-900 dark:text-slate-100">iPhone / iPad (Safari)</p>
                <ol className="mt-1.5 list-decimal pl-5 space-y-1">
                  <li>Tap the <strong>Share</strong> button in the Safari toolbar.</li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                  <li>Tap <strong>Add</strong> to save EyeCare 20:20.</li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineAndUpdateBanners: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { needRefresh, applyUpdate, dismissUpdate } = useSWRegistration();

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 z-40 flex flex-col items-end gap-2 pointer-events-none">
      {!isOnline && (
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl bg-amber-600 text-white px-3.5 py-2 text-xs font-medium shadow-lg">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline Mode — Local storage active</span>
        </div>
      )}

      {needRefresh && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl bg-slate-900 dark:bg-slate-800 text-white px-4 py-2.5 text-xs font-medium shadow-lg border border-slate-700">
          <RefreshCw className="w-4 h-4 text-blue-400 shrink-0" />
          <span>App update ready</span>
          <button
            type="button"
            onClick={applyUpdate}
            className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer whitespace-nowrap"
          >
            Reload
          </button>
          <button
            type="button"
            onClick={dismissUpdate}
            aria-label="Dismiss update"
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
