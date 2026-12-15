'use client';

import React from 'react';

interface OfficialKopSuratLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/**
 * OfficialKopSuratLogo
 * Komponen resmi lambang ALHIJAZ GARMENT untuk Kop Surat Resmi:
 * Menggunakan mark resmi bunga terracotta ALHIJAZ (#C7603E).
 */
export const OfficialKopSuratLogo: React.FC<OfficialKopSuratLogoProps> = ({
  size = 'md',
  className = '',
}) => {
  const sizeMap: Record<string, { className: string; style: React.CSSProperties }> = {
    sm: {
      className: 'w-10 h-10 p-1.5 rounded-xl',
      style: { width: '40px', height: '40px', minWidth: '40px', minHeight: '40px', maxWidth: '40px', maxHeight: '40px' },
    },
    md: {
      className: 'w-12 h-12 sm:w-14 sm:h-14 p-2 rounded-2xl',
      style: { width: '48px', height: '48px', minWidth: '48px', minHeight: '48px', maxWidth: '56px', maxHeight: '56px' },
    },
    lg: {
      className: 'w-16 h-16 p-2.5 rounded-2xl',
      style: { width: '64px', height: '64px', minWidth: '64px', minHeight: '64px', maxWidth: '64px', maxHeight: '64px' },
    },
    xl: {
      className: 'w-20 h-20 p-3 rounded-3xl',
      style: { width: '80px', height: '80px', minWidth: '80px', minHeight: '80px', maxWidth: '80px', maxHeight: '80px' },
    },
  };

  const config = sizeMap[size] || sizeMap.md;

  return (
    <div
      className={`relative shrink-0 flex items-center justify-center overflow-hidden bg-[#FCEFE7] border border-[#F2C9B6] shadow-xs select-none ${config.className} ${className}`}
      style={{
        ...config.style,
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/alhijaz-mark.png"
        alt="Logo Resmi ALHIJAZ"
        className="w-full h-full max-w-full max-h-full object-contain pointer-events-none"
      />
    </div>
  );
};

/**
 * OfficialKopSuratBrandHeader
 * Unit Kop Surat lengkap: Logo Resmi ALHIJAZ + "Menebarkan Keanggunan" + Identitas Garment
 */
interface OfficialKopSuratBrandHeaderProps {
  subtitle?: string;
  addressLines?: string[];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const OfficialKopSuratBrandHeader: React.FC<OfficialKopSuratBrandHeaderProps> = ({
  subtitle = 'CV AL HIJAZ GARMENT INDONESIA',
  addressLines,
  size = 'md',
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      {/* Logo Resmi Horizontal ALHIJAZ */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/alhijaz-logo.png"
        alt="ALHIJAZ — Menebarkan Keanggunan"
        className={size === 'sm' ? 'h-10 w-auto object-contain shrink-0' : size === 'lg' ? 'h-16 w-auto object-contain shrink-0' : 'h-12 sm:h-14 w-auto object-contain shrink-0'}
        style={{
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
        }}
      />

      <div className="border-l border-slate-200 pl-4">
        <p className="text-xs sm:text-sm font-bold text-[#663300] tracking-wide uppercase">
          {subtitle}
        </p>

        {addressLines && addressLines.length > 0 && (
          <div className="text-[10.5px] text-slate-600 mt-0.5 leading-relaxed">
            {addressLines.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
