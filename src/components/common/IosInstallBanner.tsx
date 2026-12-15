'use client';

import React, { useState, useEffect } from 'react';
import { Share2, PlusSquare, X, ExternalLink, Copy, Check, Smartphone, Sparkles, AlertCircle } from 'lucide-react';
import Image from 'next/image';

interface IosInstallBannerProps {
  onOpenModal: () => void;
}

export const IosInstallBanner: React.FC<IosInstallBannerProps> = ({ onOpenModal }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [isIpad, setIsIpad] = useState(false);
  const [showPointer, setShowPointer] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Cek apakah perangkat iOS
    const ua = navigator.userAgent || navigator.vendor || (window as any).opera || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    
    // Cek apakah sudah berjalan di mode standalone (PWA terinstal)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
    
    // Cek apakah user pernah menutup banner di sesi ini
    const isDismissed = sessionStorage.getItem('armey_ios_banner_dismissed') === 'true';

    if (isIos && !isStandalone && !isDismissed) {
      const inApp = /FBAN|FBAV|Instagram|Line|WhatsApp|Telegram|BytedanceWebview|musical_ly|MicroMessenger/i.test(ua);
      const ipad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      
      setIsInAppBrowser(inApp);
      setIsIpad(ipad);
      
      // Beri jeda 1 detik agar tidak mengganggu transisi awal
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 1200);

      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    sessionStorage.setItem('armey_ios_banner_dismissed', 'true');
  };

  const handleCopyLink = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleShowGuide = () => {
    if (isInAppBrowser) {
      onOpenModal();
    } else {
      setShowPointer(true);
    }
  };

  if (!isVisible) return null;

  return (
    <>
      {/* POINTER OVERLAY PENUNJUK TOMBOL SHARE SAFARI */}
      {showPointer && (
        <div 
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xs flex flex-col justify-end p-4 animate-in fade-in duration-200"
          onClick={() => setShowPointer(false)}
        >
          <div 
            className="max-w-md mx-auto w-full bg-white rounded-3xl p-5 shadow-2xl border border-slate-200 text-slate-900 mb-6 relative animate-in slide-in-from-bottom-6 duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowPointer(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1 rounded-full cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shrink-0 shadow-md shadow-indigo-600/30">
                <Share2 className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-black text-sm text-slate-900">Tombol Pasang di Safari</h4>
                <p className="text-[11px] text-slate-500 font-semibold">Ikuti 3 langkah mudah di bawah</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center shrink-0">1</span>
                <div>
                  <p className="font-bold text-slate-900">
                    {isIpad ? 'Ketuk ikon Share di bilah kanan atas' : 'Ketuk ikon Share [↑] di bilah bawah Safari'}
                  </p>
                  <p className="text-slate-500 text-[11px]">Ikon kotak dengan anak panah menghadap ke atas.</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                <span className="w-5 h-5 rounded-full bg-amber-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">2</span>
                <div>
                  <p className="font-bold text-amber-950">
                    PENTING: Gulir / Scroll menu ke bawah!
                  </p>
                  <p className="text-amber-900 text-[11px]">
                    Menu <strong>"Tambah ke Layar Utama"</strong> berada di bawah daftar pilihan.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">3</span>
                <div>
                  <p className="font-bold text-emerald-950">Pilih "Tambah ke Layar Utama" ➜ "Tambah"</p>
                  <p className="text-emerald-800 text-[11px]">Ikon ungu AL HIJAZ ERP langsung muncul di layar utama HP Anda!</p>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowPointer(false);
                  onOpenModal();
                }}
                className="text-xs text-indigo-600 font-bold hover:underline"
              >
                Buka Panduan Lengkap
              </button>
              <button
                type="button"
                onClick={() => setShowPointer(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors"
              >
                Saya Mengerti
              </button>
            </div>
          </div>

          {/* ANIMATED ARROW DOWN (Khusus iPhone) */}
          {!isIpad && (
            <div className="flex flex-col items-center justify-center text-white pb-3 animate-bounce">
              <span className="text-xs font-black tracking-wider uppercase bg-indigo-600 text-white px-3 py-1 rounded-full shadow-lg mb-1">
                Tombol Share Ada di Bawah Sini ↓
              </span>
              <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[14px] border-t-indigo-600" />
            </div>
          )}
        </div>
      )}

      {/* FLOATING BANNER */}
      <div 
        className="fixed bottom-3 inset-x-3 z-40 max-w-lg mx-auto animate-in slide-in-from-bottom-5 duration-300 print:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className={`rounded-2xl p-3 shadow-2xl border flex items-center gap-3 backdrop-blur-md ${
          isInAppBrowser 
            ? 'bg-amber-950/90 text-white border-amber-500/40 shadow-amber-950/50' 
            : 'bg-slate-950/90 text-white border-slate-800 shadow-slate-950/60'
        }`}>
          {/* Logo / Icon */}
          <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-white/10 shrink-0 border border-white/10 flex items-center justify-center">
            <Image
              src="/icon-192.png?v=9.3"
              alt="ALHIJAZ ERP"
              width={40}
              height={40}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Content Text */}
          <div className="flex-1 min-w-0">
            {isInAppBrowser ? (
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[9px] font-black uppercase">
                    Peringatan iOS
                  </span>
                </div>
                <p className="text-xs font-bold text-white truncate mt-0.5">
                  Buka di Safari untuk Pasang Aplikasi
                </p>
                <p className="text-[10px] text-amber-200/80 truncate">
                  WhatsApp/IG melarang pasang icon langsung
                </p>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/30 text-indigo-300 text-[9px] font-black uppercase">
                    Aplikasi iPhone
                  </span>
                </div>
                <p className="text-xs font-bold text-white truncate mt-0.5">
                  Pasang AL HIJAZ ERP di Layar Utama
                </p>
                <p className="text-[10px] text-slate-300 truncate">
                  Layar penuh seperti aplikasi App Store
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            {isInAppBrowser ? (
              <button
                type="button"
                onClick={onOpenModal}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-colors cursor-pointer"
              >
                Petunjuk
              </button>
            ) : (
              <button
                type="button"
                onClick={handleShowGuide}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs transition-colors cursor-pointer shadow-md shadow-indigo-600/30"
              >
                Pasang ➜
              </button>
            )}

            <button
              type="button"
              onClick={handleDismiss}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              title="Tutup banner"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
