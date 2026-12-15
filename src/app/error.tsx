'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCw, Home, ShieldAlert } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Global Client Exception]:', error);
  }, [error]);

  const handleHardRefresh = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  const handleClearCacheAndReload = () => {
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.clear();
      } catch (e) {
        console.warn(e);
      }
      window.location.href = '/';
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-800/90 border border-slate-700 rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-4 backdrop-blur-md">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mx-auto shadow-inner">
          <AlertTriangle className="h-8 w-8" />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl font-black text-white tracking-tight">
            Pembaruan Sistem Tersedia
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Aplikasi mendeteksi pembaruan versi terbaru atau sesi browser perlu disegarkan kembali.
          </p>
          {error?.message && (
            <p className="text-[11px] font-mono text-amber-300/80 bg-black/30 p-2 rounded-xl text-left overflow-x-auto max-h-24">
              {error.message}
            </p>
          )}
        </div>

        <div className="space-y-2 pt-2">
          <button
            onClick={() => reset ? reset() : handleHardRefresh()}
            className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Muat Ulang Halaman</span>
          </button>

          <button
            onClick={handleClearCacheAndReload}
            className="w-full py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 font-semibold text-xs border border-white/10 transition-all cursor-pointer"
          >
            Kembali ke Halaman Utama
          </button>
        </div>

        <p className="text-[10px] text-slate-500">
          AL HIJAZ GARMENT &bull; Sistem Cloud ERP
        </p>
      </div>
    </div>
  );
}
