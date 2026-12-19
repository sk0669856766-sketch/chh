import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Package,
  Share,
  Share2,
  Smartphone,
  Terminal,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

const SHARED_APP_URL =
  'https://ais-pre-cujhu7b4mhqz5un47xbs7q-709306503702.asia-southeast1.run.app';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') return;
    }
    setShowModal(true);
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const shareApp = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Chunav Akhada: 1v1 Dangal',
          text: 'Play Chunav Akhada: 1v1 Dangal on Android or browser:',
          url: SHARED_APP_URL,
        });
        return;
      } catch {
        // User cancelled or Web Share blocked; fall back to copy
      }
    }
    await copyText('shareBtn', SHARED_APP_URL);
  };

  const originUrl =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : SHARED_APP_URL;

  const bubblewrapCmd = `npx @bubblewrap/cli init --manifest ${SHARED_APP_URL}/manifest.webmanifest && npx @bubblewrap/cli build`;
  const capacitorCmd =
    'npm install && npm run build && npm i @capacitor/core @capacitor/cli @capacitor/android && npx cap add android && npx cap sync && npx cap open android';

  return (
    <>
      <button
        type="button"
        onClick={() => void handlePrimaryClick()}
        className={`min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
          isInstalled
            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            : isInstallable
            ? 'bg-amber-500 hover:bg-amber-400 border-amber-400 text-slate-950 font-extrabold'
            : 'bg-[#121629]/95 border-emerald-500/40 hover:border-emerald-400 text-emerald-300'
        }`}
        aria-label="Install Android App or APK Options"
      >
        {isInstalled ? (
          <>
            <Check className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">App Installed</span>
            <span className="sm:hidden">Installed</span>
          </>
        ) : isInstallable ? (
          <>
            <Download className="w-3.5 h-3.5" />
            <span>Install App</span>
          </>
        ) : (
          <>
            <Smartphone className="w-3.5 h-3.5" />
            <span>Android / APK</span>
          </>
        )}
      </button>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="android-apk-modal-title"
        >
          <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#121629] p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <h2
                    id="android-apk-modal-title"
                    className="font-display text-lg sm:text-xl font-extrabold text-white"
                  >
                    Android APK &amp; ShareKaro Guide
                  </h2>
                  <p className="text-xs text-slate-400">
                    Generate a real .APK file for ShareKaro, install via Chrome WebAPK, or build offline with Capacitor
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void shareApp()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 hover:bg-emerald-500/30 text-emerald-300 text-xs font-bold cursor-pointer"
                >
                  {copiedKey === 'shareBtn' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied Link
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      Share Link
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Close Android Install Options"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {isInstallable && (
              <div className="rounded-xl border border-amber-400/60 bg-amber-500/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-extrabold text-amber-200">
                    Direct 1-Tap Android Install Ready
                  </div>
                  <div className="text-xs text-amber-100/80">
                    Install directly as a standalone Android WebAPK with offline support.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void promptInstall()}
                  className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer shrink-0"
                >
                  <Download className="w-4 h-4" />
                  Install Now
                </button>
              </div>
            )}

            {/* Option 1: Real .APK File for ShareKaro via PWABuilder */}
            <div className="rounded-xl border border-amber-500/40 bg-[#0E1221] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Package className="w-4 h-4 shrink-0" />
                  Best for ShareKaro: Download Real .APK File (Zero PC Needed)
                </div>
                <a
                  href={`https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(SHARED_APP_URL)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs"
                >
                  Open PWABuilder
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Tap <span className="font-bold text-white">Open PWABuilder</span> above (your public app URL is pre-filled), then tap{' '}
                <span className="font-bold text-white">Package for Stores → Android → Generate Package</span> to download a ZIP containing your installable{' '}
                <code className="text-amber-200">.apk</code> file. Extract the <code className="text-amber-200">.apk</code>, install it on your phone, and share it directly via <span className="font-bold text-white">ShareKaro</span>.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="flex-1 min-w-[180px] truncate px-2.5 py-1.5 rounded-lg bg-[#0B0E1A] border border-slate-800 text-[11px] text-amber-200 font-mono-num">
                  {SHARED_APP_URL}
                </code>
                <button
                  type="button"
                  onClick={() => void copyText('shared', SHARED_APP_URL)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                >
                  {copiedKey === 'shared' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Share URL
                    </>
                  )}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate px-2.5 py-1.5 rounded-lg bg-[#0B0E1A] border border-slate-800 text-[11px] text-slate-400 font-mono-num">
                  {bubblewrapCmd}
                </code>
                <button
                  type="button"
                  onClick={() => void copyText('bubblewrap', bubblewrapCmd)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer shrink-0"
                >
                  {copiedKey === 'bubblewrap' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  CLI
                </button>
              </div>
            </div>

            {/* Option 2: Chrome WebAPK / iOS Add to Home Screen */}
            <div className="rounded-xl border border-slate-800 bg-[#0E1221] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  Instant Install on Your Phone (Chrome WebAPK)
                </div>
              </div>
              {isIOS ? (
                <p className="text-xs text-slate-300 leading-relaxed">
                  Open this page in <span className="font-bold text-white">Safari</span>, tap{' '}
                  <Share className="w-3.5 h-3.5 inline text-sky-400 mx-0.5" />{' '}
                  <span className="font-bold text-white">Share</span>, then tap{' '}
                  <span className="font-bold text-white">Add to Home Screen</span>.
                </p>
              ) : (
                <p className="text-xs text-slate-300 leading-relaxed">
                  Open the Shared URL in <span className="font-bold text-white">Google Chrome on Android</span>, tap Chrome&apos;s{' '}
                  <span className="font-bold text-white">⋮ menu</span> at top-right, and select{' '}
                  <span className="font-bold text-white">Install app</span> (or <span className="font-bold text-white">Add to Home screen</span>). Android installs it as a full-screen standalone app with its own home icon.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <code className="flex-1 min-w-[180px] truncate px-2.5 py-1.5 rounded-lg bg-[#0B0E1A] border border-slate-800 text-[11px] text-slate-300 font-mono-num">
                  {originUrl}
                </code>
                <button
                  type="button"
                  onClick={() => void copyText('origin', originUrl)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                >
                  {copiedKey === 'origin' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy URL
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Option 3: Capacitor Offline Native APK */}
            <div className="rounded-xl border border-slate-800 bg-[#0E1221] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-sky-300 flex items-center gap-2">
                  <Terminal className="w-4 h-4 shrink-0" />
                  100% Offline Native .APK via Capacitor + Android Studio
                </div>
                <a
                  href="/api/download-project.zip"
                  download="chunav-akhada-mobile-ready.zip"
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download ZIP
                </a>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Unzip the project on your PC/Mac with Node.js + Android Studio installed and run:
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate px-2.5 py-1.5 rounded-lg bg-[#0B0E1A] border border-slate-800 text-[11px] text-sky-200 font-mono-num">
                  {capacitorCmd}
                </code>
                <button
                  type="button"
                  onClick={() => void copyText('cap', capacitorCmd)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer shrink-0"
                >
                  {copiedKey === 'cap' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
