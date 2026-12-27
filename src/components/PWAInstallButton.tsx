import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ variant = 'card' }: { variant?: 'card' | 'compact' }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/90 hover:bg-white text-[#5f259f] text-xs font-semibold shadow-sm transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Install App
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full h-11 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          <Download className="w-4 h-4" />
          {isInstallable ? 'Install PhonePe App on Device' : 'Install App / Build APK Guide'}
        </button>
      )}

      {showGuide && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl space-y-4 animate-slide-up text-[#1c1626]">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-[#efe8f8] text-[#5f259f] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold">Install PhonePe UPI</h3>
                  <p className="text-[11px] text-slate-500">Full-screen app on Android or iOS</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-xs text-slate-600 space-y-2 leading-relaxed list-decimal list-inside">
                <li>Open your published app URL in <strong>Safari</strong>.</li>
                <li>Tap the <strong>Share</strong> icon in the toolbar.</li>
                <li>Tap <strong>Add to Home Screen</strong> to install PhonePe.</li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <ol className="space-y-1.5 list-decimal list-inside">
                  <li>Open the <strong>published app URL</strong> in Chrome on Android.</li>
                  <li>Tap menu (<strong>⋮</strong>) → <strong>Install app</strong> / <strong>Add to Home screen</strong>.</li>
                </ol>
                <div className="p-3 rounded-xl bg-[#faf8fc] border border-slate-200/80 text-[11px]">
                  <p className="font-bold text-[#1c1626] mb-1">Want a downloadable .apk file?</p>
                  <p>
                    After publishing, paste your live HTTPS URL into{' '}
                    <span className="font-mono font-semibold text-[#5f259f]">pwabuilder.com</span>{' '}
                    and click <strong>Package for Stores → Android</strong> to download a signed APK.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full h-10 rounded-xl bg-[#5f259f] text-white text-xs font-semibold hover:bg-[#4e1d85]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
