'use client';

import React, { useState, useEffect } from 'react';
import {
  getDirectorSignature,
  subscribeDirectorSignature,
  DirectorSignatureConfig
} from '@/lib/directorSignatureService';
import { ShieldCheck, Edit3 } from 'lucide-react';
import { DirectorSignatureModal } from './DirectorSignatureModal';

interface DirectorSignatureBlockProps {
  allowEdit?: boolean;
  className?: string;
  signDate?: string;
  showTitle?: boolean;
  compact?: boolean;
}

export const DirectorSignatureBlock: React.FC<DirectorSignatureBlockProps> = ({
  allowEdit = true,
  className = '',
  signDate,
  showTitle = true,
  compact = false,
}) => {
  const [sigConfig, setSigConfig] = useState<DirectorSignatureConfig>(() => getDirectorSignature());
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    // Initial fetch to ensure browser state is synced
    setSigConfig(getDirectorSignature());
    // Subscribe to any updates made from other modals or tabs
    const unsubscribe = subscribeDirectorSignature((newConfig) => {
      setSigConfig(newConfig);
    });
    return () => unsubscribe();
  }, []);

  const formattedDate = signDate || new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  // Warna stempel basah
  const stampColors = {
    blue: {
      border: 'border-blue-700/85',
      text: 'text-blue-800',
      bg: 'bg-blue-50/20',
      shadow: 'drop-shadow-[0_1px_2px_rgba(29,78,216,0.25)]',
    },
    indigo: {
      border: 'border-indigo-700/85',
      text: 'text-indigo-800',
      bg: 'bg-indigo-50/20',
      shadow: 'drop-shadow-[0_1px_2px_rgba(67,56,202,0.25)]',
    },
    red: {
      border: 'border-rose-700/85',
      text: 'text-rose-800',
      bg: 'bg-rose-50/20',
      shadow: 'drop-shadow-[0_1px_2px_rgba(190,18,60,0.25)]',
    },
  }[sigConfig.stampColor || 'blue'];

  return (
    <>
      <div className={`relative group inline-block text-center select-none ${className}`}>
        {/* Tombol Cepat Edit TTD (Hanya muncul saat hover di layar, tidak dicetak) */}
        {allowEdit && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsModalOpen(true);
            }}
            className="absolute -top-3 right-0 opacity-0 group-hover:opacity-100 transition-opacity bg-indigo-600 hover:bg-indigo-700 text-white px-2 py-0.5 rounded-lg text-[9px] font-bold shadow-md flex items-center gap-1 cursor-pointer z-30 print:hidden"
            title="Klik untuk mengubah TTD digital atau atur stempel"
          >
            <Edit3 className="h-2.5 w-2.5" />
            <span>Ganti TTD</span>
          </button>
        )}

        {/* CONTAINER TTD DAN STEMPEL */}
        <div 
          onClick={allowEdit ? () => setIsModalOpen(true) : undefined}
          className={`relative ${compact ? 'h-20 w-48' : 'h-24 w-56'} mx-auto flex items-center justify-center ${allowEdit ? 'cursor-pointer hover:bg-slate-50/60 rounded-xl transition-colors' : ''}`}
          title={allowEdit ? "Klik untuk mengubah goresan tanda tangan digital" : undefined}
        >
          {/* 1. GAMBAR GORES TANDA TANGAN ASLI */}
          <div className="absolute inset-0 flex items-center justify-center p-1 z-10">
            {sigConfig.signatureDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={sigConfig.signatureDataUrl}
                alt="Tanda Tangan Direktur Utama"
                className={`${compact ? 'max-h-16 max-w-[160px]' : 'max-h-20 max-w-[200px]'} object-contain filter drop-shadow-2xs`}
                style={{ imageRendering: 'auto' }}
              />
            ) : (
              <span className={`${compact ? 'text-[10px]' : 'text-xs'} italic text-slate-400 font-serif`}>
                (Tanda Tangan Digital)
              </span>
            )}
          </div>

          {/* 2. STEMPEL BASAH RESMI PERUSAHAAN (OVERLAY TUMPANG TINDIH OTENTIK) */}
          {sigConfig.showStamp && (
            <div
              className={`absolute left-1/2 top-1/2 -translate-x-[62%] -translate-y-1/2 pointer-events-none select-none z-20 rotate-[-11deg] opacity-85 ${stampColors.shadow}`}
            >
              <div
                className={`${compact ? 'w-20 h-20 p-1.5' : 'w-24 h-24 p-1.5'} rounded-full border-2 border-double ${stampColors.border} ${stampColors.bg} flex flex-col items-center justify-between backdrop-blur-[0.5px]`}
              >
                {/* Teks Melingkar Atas */}
                <div className={`${compact ? 'text-[6.5px]' : 'text-[7.5px]'} font-black tracking-wider uppercase text-center ${stampColors.text} leading-tight`}>
                  AL HIJAZ GARMENT
                </div>

                {/* Bagian Tengah Stempel: Bintang & Status */}
                <div className="flex flex-col items-center justify-center my-auto">
                  <div className={`flex items-center gap-1 ${compact ? 'text-[7.5px]' : 'text-[8px]'} font-black ${stampColors.text}`}>
                    <span>★</span>
                    <span className="tracking-widest">DIREKSI</span>
                    <span>★</span>
                  </div>
                  <div className={`${compact ? 'text-[6px]' : 'text-[6.5px]'} font-extrabold tracking-widest uppercase ${stampColors.text} border-t border-b ${stampColors.border} px-1.5 py-0.2 mt-0.5`}>
                    VERIFIED E-SIGN
                  </div>
                </div>

                {/* Teks Bawah */}
                <div className={`${compact ? 'text-[5.5px]' : 'text-[6px]'} font-bold tracking-tight uppercase ${stampColors.text}`}>
                  ORIGINAL DOCUMENT
                </div>
              </div>
            </div>
          )}
        </div>

        {/* NAMA DAN JABATAN DIREKTUR */}
        {showTitle && (
          <div className="mt-2 space-y-0.5">
            <p className="font-black text-slate-950 underline text-xs tracking-normal">
              {sigConfig.signerName || 'ARDIANSYAH SAPUTRA, S.E.'}
            </p>
            <p className="text-[10px] text-slate-700 font-bold leading-normal">
              {sigConfig.signerTitle || 'Direktur Utama'}
            </p>
            <p className="text-[9px] text-slate-500 font-medium leading-normal">
              {sigConfig.companyName || 'AL HIJAZ GARMENT'}
            </p>
          </div>
        )}

        {/* BADGE KEAMANAN / HASH VERIFIKASI DIGITAL */}
        {sigConfig.showQrCode && (
          <div className="mt-1.5 flex items-center justify-center gap-1.5 text-[8px] text-emerald-700 font-mono font-medium">
            <ShieldCheck className="h-3 w-3 text-emerald-600 inline shrink-0" />
            <span>Sah Secara Digital • {formattedDate}</span>
          </div>
        )}
      </div>

      {/* MODAL PENGATURAN TTD (DRAW / UPLOAD / PRESET) */}
      <DirectorSignatureModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
};
