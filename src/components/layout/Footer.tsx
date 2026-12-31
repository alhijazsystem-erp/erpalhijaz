'use client';

import React from 'react';

interface FooterProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export function Footer({ variant = 'light', className = '' }: FooterProps) {
  const currentYear = new Date().getFullYear();

  const isDark = variant === 'dark';

  return (
    <footer
      className={`w-full print:hidden border-t transition-colors ${
        isDark
          ? 'border-slate-800/80 bg-slate-950/80 text-slate-400'
          : 'border-slate-200/80 bg-white/80 text-slate-500'
      } ${className}`}
    >
      <div className="w-full px-4 py-3 flex items-center justify-center text-center text-xs">
        <p className="text-center">
          &copy; {currentYear}{' '}
          <span
            className={`font-bold tracking-wide ${
              isDark ? 'text-slate-200' : 'text-slate-700'
            }`}
          >
            PT AKSELARASI LANGKAH DIGITAL
          </span>
          . Seluruh Hak Cipta Dilindungi.
        </p>
      </div>
    </footer>
  );
}
