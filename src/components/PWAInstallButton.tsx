import React, { useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../context/LanguageContext';

interface PWAInstallButtonProps {
  variant?: 'header' | 'login';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { language } = useLanguage();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Suppress install prompt when already running in standalone installed mode
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop flow
  if (isInstallable) {
    if (variant === 'login') {
      return (
        <button
          type="button"
          onClick={install}
          className="w-full py-2.5 px-3 rounded-lg bg-blue-950/90 hover:bg-blue-900 border border-blue-700/80 text-blue-100 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
        >
          <Download className="w-4 h-4 text-amber-400" />
          {language === 'bn' ? 'অ্যাপ ইনস্টল করুন (Android / Desktop)' : 'Install App (Android / Desktop)'}
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className="px-2.5 py-0.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white border border-emerald-500/60 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
        title={language === 'bn' ? 'মোবাইল বা ডেস্কটপে অ্যাপ হিসেবে ইনস্টল করুন' : 'Install as standalone app'}
      >
        <Download className="w-3 h-3 text-amber-300" />
        <span>{language === 'bn' ? 'অ্যাপ ইনস্টল' : 'Install App'}</span>
      </button>
    );
  }

  // iOS Safari flow (beforeinstallprompt is not supported by WebKit)
  if (isIOS) {
    return (
      <>
        {variant === 'login' ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full py-2.5 px-3 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Smartphone className="w-4 h-4 text-amber-400" />
            {language === 'bn' ? 'iPhone / iPad-এ ইনস্টল করুন' : 'Install on iOS'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="w-3 h-3" />
            <span>{language === 'bn' ? 'ইনস্টল (iOS)' : 'Install App'}</span>
          </button>
        )}

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl text-slate-900 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/apple-touch-icon.png"
                    alt="BN System"
                    className="w-10 h-10 rounded-xl border border-slate-200 shrink-0"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {language === 'bn'
                        ? 'iPhone / iPad-এ অ্যাপ ইনস্টল করুন'
                        : 'Install on iPhone / iPad'}
                    </h3>
                    <p className="text-[11px] text-slate-500">Bangladesh Navy Automation System</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <p className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span className="flex items-center gap-1 flex-wrap">
                    {language === 'bn' ? 'Safari টুলবার থেকে' : 'Tap the'}
                    <Share className="w-3.5 h-3.5 text-blue-700 inline" />
                    <strong>{language === 'bn' ? 'Share' : 'Share'}</strong>
                    {language === 'bn' ? 'বাটনে ট্যাপ করুন।' : 'button in Safari toolbar.'}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span className="flex items-center gap-1 flex-wrap">
                    {language === 'bn' ? 'নিচে স্ক্রল করে' : 'Scroll down and tap'}
                    <PlusSquare className="w-3.5 h-3.5 text-blue-700 inline" />
                    <strong>{language === 'bn' ? 'Add to Home Screen' : 'Add to Home Screen'}</strong>
                    {language === 'bn' ? 'সিলেক্ট করুন।' : '.'}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-lg bg-blue-900 hover:bg-blue-950 py-2 text-xs font-bold text-white cursor-pointer transition-colors"
              >
                {language === 'bn' ? 'বুঝেছি / বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
