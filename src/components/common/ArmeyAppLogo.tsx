'use client';

import React, { useEffect, useState } from 'react';
import { getSystemSettingsClient } from '@/lib/systemSettings';

interface ArmeyAppLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showBadge?: boolean;
  className?: string;
  customLogoUrl?: string;
}

export const ArmeyAppLogo: React.FC<ArmeyAppLogoProps> = ({
  size = 'md',
  showBadge = true,
  className = '',
  customLogoUrl,
}) => {
  const [logoUrl, setLogoUrl] = useState<string>('');

  useEffect(() => {
    if (customLogoUrl) {
      setLogoUrl(customLogoUrl);
      return;
    }
    const loadLogo = () => {
      try {
        const settings = getSystemSettingsClient();
        if (settings?.company?.logoUrl) {
          setLogoUrl(settings.company.logoUrl);
        } else {
          setLogoUrl('');
        }
      } catch {}
    };
    loadLogo();
    window.addEventListener('alhijaz_settings_updated', loadLogo);
    window.addEventListener('armey_settings_updated', loadLogo);
    return () => {
      window.removeEventListener('alhijaz_settings_updated', loadLogo);
      window.removeEventListener('armey_settings_updated', loadLogo);
    };
  }, [customLogoUrl]);

  const sizeClasses = {
    sm: 'h-8 w-8 rounded-lg',
    md: 'h-9 w-9 rounded-xl',
    lg: 'h-12 w-12 sm:h-14 sm:w-14 rounded-2xl',
    xl: 'h-16 w-16 sm:h-20 sm:w-20 rounded-2xl',
  };

  const iconSizes = {
    sm: 'w-5 h-5',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
    xl: 'w-9 h-9',
  };

  return (
    <div className={`relative group shrink-0 flex items-center justify-center ${className}`}>
      {logoUrl ? (
        <div
          className={`relative ${sizeClasses[size]} bg-white border border-slate-200/90 shadow-xs flex items-center justify-center p-1 overflow-hidden transition-transform duration-200 group-hover:scale-[1.03] select-none`}
          style={{
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoUrl}
            alt="Logo Resmi AL HIJAZ GARMENT"
            className="w-full h-full object-contain"
          />
        </div>
      ) : (
        <div
          className={`relative ${sizeClasses[size]} bg-orange-50 border border-orange-200/90 shadow-xs flex items-center justify-center p-1.5 transition-transform duration-200 group-hover:scale-[1.03] select-none overflow-hidden`}
          style={{
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/alhijaz-mark.png"
            alt="Logo Resmi ALHIJAZ"
            className="w-full h-full object-contain"
          />
        </div>
      )}

      {/* Status Online Indicator */}
      {showBadge && (
        <span
          className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white shadow-xs"
          title="AL HIJAZ Sistem Aktif"
        />
      )}
    </div>
  );
};

export const AlHijazAppLogo = ArmeyAppLogo;
