import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className="h-9 px-3 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>安裝 App</span>
      </button>
    );
  }

  if (isIOS || isAndroid) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="h-9 px-3 rounded-lg border border-teal-200 bg-teal-50 text-teal-800 text-xs font-medium hover:bg-teal-100 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
          <span>安裝 App</span>
        </button>

        {showGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGuide(false);
            }}
          >
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 id="pwa-install-guide-title" className="text-base font-semibold text-slate-900">
                  {isIOS ? '安裝至 iPhone / iPad' : '安裝為 Android 應用程式'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="關閉安裝說明"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              {isIOS ? (
                <ol className="text-sm text-slate-600 space-y-1.5 list-decimal list-inside">
                  <li>點選 Safari 下方工具列的「分享」圖示。</li>
                  <li>向下滑動並選擇「加入主畫面」。</li>
                  <li>點選右上角「新增」，即可作為獨立 App 使用。</li>
                </ol>
              ) : (
                <ol className="text-sm text-slate-600 space-y-1.5 list-decimal list-inside">
                  <li>使用 Android Chrome 開啟本應用程式網址。</li>
                  <li>點選右上角「⋮」選單，選擇「安裝應用程式」或「加到主畫面」。</li>
                  <li>確認安裝後，桌面會出現「脈動日誌」圖示，可全螢幕離線開啟。</li>
                </ol>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full h-10 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800"
              >
                知道了
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
