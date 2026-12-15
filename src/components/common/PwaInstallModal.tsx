'use client';

import React, { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Download, 
  Share2, 
  PlusSquare, 
  CheckCircle2, 
  X, 
  Apple, 
  Sparkles, 
  Copy, 
  Check, 
  Layers, 
  Radio, 
  ShieldCheck,
  ExternalLink,
  AlertCircle
} from 'lucide-react';
import { ArmeyAppLogo } from '@/components/common/ArmeyAppLogo';

interface PwaInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PwaInstallModal: React.FC<PwaInstallModalProps> = ({ isOpen, onClose }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [activeTab, setActiveTab] = useState<'android' | 'ios' | 'pc'>('android');
  const [copied, setCopied] = useState(false);
  const [isIosDevice, setIsIosDevice] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [isChromeIos, setIsChromeIos] = useState(false);
  const [isIpad, setIsIpad] = useState(false);
  const [showIosPointer, setShowIosPointer] = useState(false);

  useEffect(() => {
    // Cek jika sudah dibuka dalam mode standalone (aplikasi terinstall)
    if (typeof window !== 'undefined') {
      const isApp = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
      setIsStandalone(!!isApp);

      const ua = navigator.userAgent || navigator.vendor || (window as any).opera || '';
      const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      setIsIosDevice(isIos);
      
      if (isIos) {
        setActiveTab('ios');
        const inApp = /FBAN|FBAV|Instagram|Line|WhatsApp|Telegram|BytedanceWebview|musical_ly|MicroMessenger/i.test(ua);
        setIsInAppBrowser(inApp);
        const crios = /CriOS/i.test(ua);
        setIsChromeIos(crios);
        const ipad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        setIsIpad(ipad);
      }

      const handleBeforeInstall = (e: any) => {
        e.preventDefault();
        setDeferredPrompt(e);
      };

      window.addEventListener('beforeinstallprompt', handleBeforeInstall);
      return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    }
  }, []);

  if (!isOpen) return null;

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        onClose();
      }
    }
  };

  const handleCopyLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER MODAL */}
        <div className="shrink-0 p-5 bg-[#2A1810] text-white relative">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <ArmeyAppLogo size="md" showBadge={false} />
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-200 text-[10px] font-bold uppercase tracking-wider border border-orange-400/30">
                    Aplikasi Resmi ALHIJAZ ERP
                  </span>
                  {isStandalone && (
                    <span className="px-1.5 py-0.2 rounded-md bg-emerald-500 text-white text-[9px] font-bold">
                      TERPASANG
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-black text-white mt-0.5">
                  Pasang Aplikasi di HP & Komputer
                </h3>
                <p className="text-xs text-slate-300">
                  Akses instan di Android & iPhone tanpa buka browser lagi
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 text-base font-bold"
              title="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* TAB PLATFORM SELECTOR */}
          <div className="mt-4 grid grid-cols-3 gap-1.5 p-1 bg-slate-800/80 rounded-2xl border border-slate-700/60 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('android')}
              className={`py-2 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'android'
                  ? 'bg-emerald-600 text-white shadow-md font-black'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Smartphone className="h-4 w-4" />
              <span>Android</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ios')}
              className={`py-2 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'ios'
                  ? 'bg-slate-700 text-white shadow-md font-black border border-slate-500'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Apple className="h-4 w-4" />
              <span>iPhone / iOS</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pc')}
              className={`py-2 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'pc'
                  ? 'bg-indigo-600 text-white shadow-md font-black'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Download className="h-4 w-4" />
              <span>PC / Laptop</span>
            </button>
          </div>
        </div>

        {/* CONTENT BODY */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* KEUNGGULAN APLIKASI */}
          <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-center">
            <div className="flex flex-col items-center">
              <div className="p-1.5 rounded-xl bg-indigo-600 text-white mb-1">
                <Radio className="h-4 w-4" />
              </div>
              <p className="text-[11px] font-bold text-slate-800">HT Workshop</p>
              <p className="text-[9px] text-slate-500">Bicara langsung suara jernih</p>
            </div>
            <div className="flex flex-col items-center border-x border-indigo-200/60 px-1">
              <div className="p-1.5 rounded-xl bg-emerald-600 text-white mb-1">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <p className="text-[11px] font-bold text-slate-800">Full-Screen</p>
              <p className="text-[9px] text-slate-500">Layar penuh tanpa bilah web</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="p-1.5 rounded-xl bg-amber-500 text-slate-950 mb-1">
                <Sparkles className="h-4 w-4" />
              </div>
              <p className="text-[11px] font-bold text-slate-800">Auto-Update</p>
              <p className="text-[9px] text-slate-500">Fitur selalu versi terbaru</p>
            </div>
          </div>

          {/* TAB ANDROID */}
          {activeTab === 'android' && (
            <div className="space-y-3 animate-in fade-in duration-200">
              {deferredPrompt ? (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                  <p className="text-sm font-bold text-emerald-900 mb-2">
                    ✅ Perangkat Anda Mendukung Pasang 1-Klik Langsung!
                  </p>
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                  >
                    <Download className="h-5 w-5" />
                    <span>KLIK UNTUK PASANG APLIKASI SEKARANG</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                    Cara Pasang di HP Android (Google Chrome / Browser):
                  </p>
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="h-6 w-6 rounded-full bg-indigo-600 text-white font-black flex items-center justify-center shrink-0">1</span>
                    <div>
                      <p className="font-bold text-slate-900">Buka Menu Browser (Titik Tiga ⋮)</p>
                      <p className="text-slate-600 text-[11px]">Ketuk ikon titik tiga di pojok kanan atas browser Google Chrome.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="h-6 w-6 rounded-full bg-indigo-600 text-white font-black flex items-center justify-center shrink-0">2</span>
                    <div>
                      <p className="font-bold text-slate-900">Pilih "Install Aplikasi" atau "Tambahkan ke Layar Utama"</p>
                      <p className="text-slate-600 text-[11px]">Menu ini akan mengunduh aplikasi WebAPK secara resmi ke menu HP Anda.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="h-6 w-6 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center shrink-0">3</span>
                    <div>
                      <p className="font-bold text-slate-900">Selesai! Ikon AL HIJAZ ERP Siap Digunakan</p>
                      <p className="text-slate-600 text-[11px]">Ikon aplikasi AL HIJAZ ERP akan muncul di layar menu HP layaknya aplikasi Play Store.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* PANDUAN PENTING GOOGLE PLAY PROTECT */}
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-black text-amber-900">
                  <ShieldCheck className="h-4 w-4 text-amber-600" />
                  <span>Jika Muncul "Aplikasi Yang Tidak Aman Diblokir (Google Play Protect)":</span>
                </div>
                <p className="text-[11px] text-amber-950 leading-relaxed">
                  Hal ini <strong>sangat normal</strong> karena aplikasi ERP ini adalah sistem internal workshop AL HIJAZ (bukan didaftarkan di toko komersial Google Play Store).
                </p>
                <div className="p-2.5 rounded-xl bg-white/95 border border-amber-200 text-[11px] text-slate-800 space-y-1 font-medium">
                  <p>1. Ketuk tulisan <strong className="text-indigo-600">"Detail selengkapnya ∨"</strong></p>
                  <p>2. Ketuk tombol <strong className="text-emerald-700">"Tetap instal"</strong> <em>(Install anyway)</em></p>
                  <p className="text-emerald-800 font-bold text-[10px] mt-1">
                    ✓ Aplikasi langsung terpasang 100% dan tidak akan ditanyakan lagi.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB IPHONE / IOS */}
          {activeTab === 'ios' && (
            <div className="space-y-3 animate-in fade-in duration-200">
              {/* KASUS 1: JIKA TERDAPAT TOMBOL TITIK TIGA (•••) DI POJOK KANAN BAWAH */}
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border-2 border-amber-500/40 text-slate-800 space-y-2.5">
                <div className="flex items-center gap-2 text-amber-900 font-black text-xs uppercase tracking-wider">
                  <span className="w-5 h-5 rounded-full bg-amber-600 text-white font-black text-[10px] flex items-center justify-center shrink-0">!</span>
                  <span>Jika Layar Bawah Anda Ada Tombol Titik Tiga (•••):</span>
                </div>
                
                {/* Visual Mockup Bilah Bawah In-App Browser */}
                <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/90 border border-amber-300 shadow-xs">
                  <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-600 text-xs font-bold shrink-0">
                    &lt;
                  </div>
                  <div className="flex-1 bg-slate-100/90 rounded-full py-1 px-3 border border-slate-200 text-center text-[10px] font-mono text-slate-600 truncate">
                    www.alhijaz-management-system.com ↻
                  </div>
                  <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-black shrink-0 ring-2 ring-amber-400 ring-offset-1 animate-pulse">
                    •••
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-amber-200 space-y-1.5 text-xs text-slate-800">
                  <p className="text-[11px] font-bold text-amber-950">
                    👉 Apple iOS mewajibkan membuka di browser Safari agar bisa dipasang:
                  </p>
                  <p className="text-[11px] text-slate-700">
                    1. Ketuk tombol lingkaran <strong>Titik Tiga (•••)</strong> di pojok kanan bawah layar HP Anda.
                  </p>
                  <p className="text-[11px] text-slate-700">
                    2. Pilih menu <strong>"Buka di Safari"</strong> <em>(Open in Safari)</em>.
                  </p>
                  <p className="text-[11px] text-emerald-800 font-bold">
                    3. Setelah terbuka di Safari, ikuti Langkah Pemasangan di bawah ini!
                  </p>
                </div>

                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="w-full py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copied ? '✓ Link Tersalin! Buka Aplikasi Safari di iPhone' : 'Salin Link (Buka Manual di Safari)'}</span>
                  </button>
                </div>
              </div>

              {/* KASUS 2: LANGKAH PEMASANGAN RESMI DI SAFARI */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-600">
                    Langkah Pasang di Safari iPhone:
                  </p>
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                    Apple WebClip
                  </span>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="h-6 w-6 rounded-full bg-slate-900 text-white font-black flex items-center justify-center shrink-0">1</span>
                  <div className="flex-1">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      Ketuk Tombol Share (Bagikan) 
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[11px] font-mono font-bold">
                        [↑]
                      </span>
                    </p>
                    <p className="text-slate-600 text-[11px] mt-0.5">
                      Terletak di bilah bawah layar Safari (ikon kotak dengan panah atas).
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-2xl bg-amber-50/90 border-2 border-amber-300 text-xs">
                  <span className="h-6 w-6 rounded-full bg-amber-600 text-white font-black flex items-center justify-center shrink-0">2</span>
                  <div className="flex-1">
                    <p className="font-black text-amber-950">
                      ⚠️ PENTING: Gulir / Scroll Menu ke Bawah!
                    </p>
                    <p className="text-amber-900 text-[11px] mt-0.5 font-medium leading-relaxed">
                      Menu <strong>"Tambah ke Layar Utama"</strong> terletak di bagian bawah lembar (di bawah Salin & Bookmark).
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="h-6 w-6 rounded-full bg-slate-900 text-white font-black flex items-center justify-center shrink-0">3</span>
                  <div className="flex-1">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      Pilih "Tambah ke Layar Utama" (Add to Home Screen)
                      <PlusSquare className="h-4 w-4 text-slate-700" />
                    </p>
                    <p className="text-slate-600 text-[11px] mt-0.5">
                      Ketuk opsi bertanda ikon kotak tanda tambah (+).
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs">
                  <span className="h-6 w-6 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center shrink-0">4</span>
                  <div className="flex-1">
                    <p className="font-bold text-emerald-950">Ketuk "Tambah" (Add) di Pojok Kanan Atas</p>
                    <p className="text-emerald-800 text-[11px] mt-0.5">
                      Selesai! Ikon ungu AL HIJAZ ERP langsung terpasang di layar utama iPhone dan siap digunakan layar penuh.
                    </p>
                  </div>
                </div>

                {/* TOMBOL PENUNJUK LOKASI DI LAYAR */}
                {!isIpad && (
                  <button
                    type="button"
                    onClick={() => setShowIosPointer(true)}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-98"
                  >
                    <Share2 className="h-4 w-4 text-blue-400" />
                    <span>Tunjukkan Posisi Tombol di Layar Saya Sekarang ↓</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB PC / LAPTOP */}
          {activeTab === 'pc' && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                Cara Pasang di Laptop / Komputer (Chrome / Edge):
              </p>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <p className="font-bold text-slate-900 flex items-center gap-2">
                  <Download className="h-4 w-4 text-indigo-600" />
                  Ikon Install di Address Bar Browser
                </p>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Pada bilah alamat (URL bar) di atas, lihat di sebelah kanan akan ada ikon <strong>Komputer dengan tanda panah bawah (Install AL HIJAZ ERP)</strong>. Klik tombol tersebut dan pilih "Install".
                </p>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Aplikasi akan langsung memiliki jendela tersendiri dan ikon shortcut di Desktop Windows / Mac.
                </p>
              </div>
            </div>
          )}

          {/* BAGIKAN KE ANGGOTA TIM LAIN */}
          <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                <Share2 className="h-3.5 w-3.5" />
                Bagikan Link ke WhatsApp Tim Workshop:
              </span>
              <span className="text-[10px] text-slate-400">Siap pasang di semua HP</span>
            </div>

            <div className="flex items-center gap-2">
              <input 
                type="text" 
                readOnly 
                value={currentUrl} 
                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Tersalin!' : 'Salin Link'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Versi PWA 2.4 - Standalone Native Mode</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>

      {/* POINTER OVERLAY PENUNJUK TOMBOL SHARE SAFARI */}
      {showIosPointer && (
        <div 
          className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-xs flex flex-col justify-end p-4 animate-in fade-in duration-200"
          onClick={() => setShowIosPointer(false)}
        >
          <div 
            className="max-w-md mx-auto w-full bg-white rounded-3xl p-5 shadow-2xl border border-slate-200 text-slate-900 mb-6 relative animate-in slide-in-from-bottom-6 duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowIosPointer(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-full cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shrink-0 shadow-md shadow-indigo-600/30">
                <Share2 className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-black text-sm text-slate-900">Tombol Share Ada di Bawah Sini</h4>
                <p className="text-[11px] text-slate-500 font-semibold">Lihat anak panah di bawah layar HP Anda</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 space-y-1">
                <p className="font-black text-amber-950">
                  🔴 Jika ada tombol Titik Tiga (•••) di pojok kanan bawah:
                </p>
                <p className="text-amber-900 text-[11px] leading-relaxed">
                  Ketuk tombol <strong>•••</strong> di pojok kanan bawah layar ➜ pilih menu <strong>"Buka di Safari"</strong> <em>(Open in Safari)</em>.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-bold text-slate-900">
                  🔵 Jika sudah di Safari (ada tombol Share [↑]):
                </p>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Ketuk tombol <strong>Share [↑]</strong> ➜ gulir ke bawah ➜ pilih <strong>"Tambah ke Layar Utama"</strong>.
                </p>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowIosPointer(false);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Tutup & Pasang Sekarang
              </button>
            </div>
          </div>

          <div className="flex items-center justify-around px-4 text-white pb-3 animate-bounce">
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-black uppercase bg-blue-600 text-white px-2.5 py-0.5 rounded-full shadow-md mb-1">
                Share [↑] (Safari)
              </span>
              <div className="w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[10px] border-t-blue-600" />
            </div>

            <div className="flex flex-col items-center">
              <span className="text-[10px] font-black uppercase bg-amber-500 text-slate-950 px-2.5 py-0.5 rounded-full shadow-md mb-1">
                Titik Tiga ••• (Kanan Bawah)
              </span>
              <div className="w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[10px] border-t-amber-500" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
