'use client';

import React, { useState, useEffect } from 'react';
import { Sun, Moon, Grid } from 'lucide-react';

interface SmartContrastImageProps {
  src?: string;
  alt?: string;
  className?: string;
  containerClassName?: string;
  maxHeight?: string;
  showToggle?: boolean;
  showToggleButtons?: boolean;
}

export const SmartContrastImage: React.FC<SmartContrastImageProps> = ({
  src,
  alt = 'Logo',
  className = 'max-h-full max-w-full object-contain',
  containerClassName = '',
  maxHeight,
  showToggle = true,
  showToggleButtons,
}) => {
  const isToggleVisible = showToggleButtons !== undefined ? showToggleButtons : showToggle;
  // Mode: 'AUTO' | 'LIGHT' | 'DARK' | 'CHECKER'
  const [bgMode, setBgMode] = useState<'AUTO' | 'LIGHT' | 'DARK' | 'CHECKER'>('AUTO');
  const [detectedIsLight, setDetectedIsLight] = useState<boolean>(false);

  // Auto-detect brightness from image non-transparent pixels
  useEffect(() => {
    if (!src) return;

    let isMounted = true;
    const img = new Image();

    // Hanya gunakan anonymous CORS jika absolute URL eksternal
    if (src.startsWith('http://') || src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        canvas.width = 40;
        canvas.height = 40;
        ctx.drawImage(img, 0, 0, 40, 40);

        const imgData = ctx.getImageData(0, 0, 40, 40).data;
        let totalBrightness = 0;
        let countedPixels = 0;
        let lightPixels = 0;

        for (let i = 0; i < imgData.length; i += 4) {
          const alpha = imgData[i + 3];
          if (alpha > 30) { // Hanya pixel yang tidak transparan
            const r = imgData[i];
            const g = imgData[i + 1];
            const b = imgData[i + 2];
            // Luminance formula (ITU-R BT.601)
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            totalBrightness += lum;
            countedPixels++;
            if (lum > 135) {
              lightPixels++;
            }
          }
        }

        if (countedPixels > 0 && isMounted) {
          const avgLum = totalBrightness / countedPixels;
          const lightRatio = lightPixels / countedPixels;
          // Gambar dianggap putih/terang jika rata-rata luminance > 135 atau > 35% pixel tergolong terang
          const isLight = avgLum > 135 || lightRatio > 0.35;
          setDetectedIsLight(isLight);
        }
      } catch (e) {
        // Fallback jika canvas pixel check terhalang SecurityError / CORS
        console.warn('Canvas pixel test skipped for image:', e);
        // Cek nama file jika ada indikasi 'putih' / 'white'
        const lowerSrc = src.toLowerCase();
        if (lowerSrc.includes('white') || lowerSrc.includes('putih') || lowerSrc.includes('light')) {
          if (isMounted) setDetectedIsLight(true);
        }
      }
    };

    img.onerror = () => {
      // Jika gagal dengan crossOrigin, coba lagi tanpa crossOrigin
      if (img.crossOrigin) {
        const fallbackImg = new Image();
        fallbackImg.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (ctx) {
              canvas.width = 30;
              canvas.height = 30;
              ctx.drawImage(fallbackImg, 0, 0, 30, 30);
              const data = ctx.getImageData(0, 0, 30, 30).data;
              let totalLum = 0;
              let count = 0;
              for (let i = 0; i < data.length; i += 4) {
                if (data[i + 3] > 30) {
                  totalLum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                  count++;
                }
              }
              if (count > 0 && isMounted) {
                setDetectedIsLight((totalLum / count) > 135);
              }
            }
          } catch {
            // Abaikan jika tetap error
          }
        };
        fallbackImg.src = src;
      }
    };

    img.src = src;

    return () => {
      isMounted = false;
    };
  }, [src]);

  if (!src) return null;

  const isDark = bgMode === 'DARK' || (bgMode === 'AUTO' && detectedIsLight);

  // Bersihkan class background yang bentrok jika dark mode aktif
  let cleanContainerClass = containerClassName;
  if (isDark) {
    cleanContainerClass = cleanContainerClass
      .replace(/\bbg-\S+/g, '')
      .replace(/\bborder-\S+/g, '')
      .trim();
  }

  // Tentukan warna latar belakang berdasarkan mode dan deteksi otomatis
  let bgClasses = 'bg-white border-slate-200 text-slate-800';
  if (isDark) {
    bgClasses = 'bg-slate-950 border-slate-800 text-white shadow-inner print:bg-slate-950 print:border-slate-800 print:text-white';
  } else if (bgMode === 'LIGHT') {
    bgClasses = 'bg-white border-slate-200 text-slate-800';
  } else if (bgMode === 'CHECKER') {
    bgClasses = 'bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:8px_8px] bg-slate-100 border-slate-300';
  }

  return (
    <div
      className={`relative rounded-xl border p-1 flex flex-col items-center justify-center transition-colors duration-200 group overflow-hidden ${bgClasses} ${cleanContainerClass}`}
      style={{
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact',
        ...(maxHeight ? { minHeight: maxHeight } : {}),
      }}
    >
      <img
        src={src}
        alt={alt}
        loading="eager"
        decoding="sync"
        className={`${className} transition-transform duration-200 group-hover:scale-102`}
      />

      {/* Quick Contrast Controls Floating */}
      {isToggleVisible && (
        <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 bg-slate-950/80 backdrop-blur-xs p-0.5 rounded-lg border border-slate-700 print:hidden z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setBgMode('LIGHT');
            }}
            title="Latar Terang (Putih)"
            className={`p-1 rounded cursor-pointer ${bgMode === 'LIGHT' ? 'bg-white text-slate-950' : 'text-slate-400 hover:text-white'}`}
          >
            <Sun className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setBgMode('DARK');
            }}
            title="Latar Gelap (Hitam)"
            className={`p-1 rounded cursor-pointer ${isDark ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            <Moon className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setBgMode('CHECKER');
            }}
            title="Latar Kotak-Kotak Catur"
            className={`p-1 rounded cursor-pointer ${bgMode === 'CHECKER' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}
          >
            <Grid className="h-2.5 w-2.5" />
          </button>
        </div>
      )}
    </div>
  );
};
