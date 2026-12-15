'use client';

import React, { useState, useRef } from 'react';
import { 
  Sparkles, 
  Eye, 
  Layers, 
  Maximize2, 
  RefreshCw, 
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Sun,
  Palette,
  ZoomIn,
  ZoomOut,
  Download,
  CheckCircle2,
  Image as ImageIcon
} from 'lucide-react';

export interface Garment3DSimulatorProps {
  mockupUrl?: string;
  productType?: string;
  fabricColor?: string;
  customerName?: string;
  spkNumber?: string;
  ai3dRealisticMockupUrl?: string;
  onSaveAiRealisticUrl?: (url: string) => void;
}

export const Garment3DSimulator: React.FC<Garment3DSimulatorProps> = ({
  mockupUrl,
  productType = 'Kaos Oblong',
  fabricColor = 'Hitam',
  customerName,
  spkNumber,
  ai3dRealisticMockupUrl,
  onSaveAiRealisticUrl,
}) => {
  // Mode Tampilan: '2D_HD' (Preview 2D Tajam), 'AI_STUDIO' (Studio Real-Look 2D), 'COMPARE' (Slider Perbandingan)
  const [viewMode, setViewMode] = useState<'2D_HD' | 'AI_STUDIO' | 'COMPARE'>('2D_HD');
  
  // Kontrol Zoom & Pan 2D
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [contrastFilter, setContrastFilter] = useState<'NORMAL' | 'VIBRANT' | 'HIGH_CONTRAST'>('NORMAL');
  const [activeFabricTexture, setActiveFabricTexture] = useState<'COMBED_30S' | 'COMBED_24S' | 'FLEECE' | 'LACOSTE'>('COMBED_24S');
  
  // State slider perbandingan draf vs final
  const [compareSliderPos, setCompareSliderPos] = useState<number>(50);
  const [aiRenderedUrl, setAiRenderedUrl] = useState<string | null>(ai3dRealisticMockupUrl || null);
  const [isAiGenerating, setIsAiGenerating] = useState<boolean>(false);
  const [aiGenerationStep, setAiGenerationStep] = useState<string>('');

  const containerRef = useRef<HTMLDivElement>(null);

  // Zoom Handler
  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.35, 2.8));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.35, 1));
  const handleResetZoom = () => setZoomLevel(1);

  // Filter Style
  const getFilterClass = () => {
    switch (contrastFilter) {
      case 'VIBRANT':
        return 'contrast-[1.12] saturate-[1.2] brightness-[1.03]';
      case 'HIGH_CONTRAST':
        return 'contrast-[1.25] brightness-[1.05] drop-shadow-[0_15px_30px_rgba(0,0,0,0.9)]';
      default:
        return 'contrast-100 brightness-100';
    }
  };

  // Unduh Mockup 2D Resolusi Penuh
  const handleDownloadMockup = () => {
    const targetUrl = aiRenderedUrl || mockupUrl;
    if (!targetUrl) {
      alert('Tidak ada mockup yang dapat diunduh.');
      return;
    }
    const a = document.createElement('a');
    a.href = targetUrl;
    a.download = `Mockup_2D_${spkNumber || 'AL HIJAZ'}_${productType.replace(/\s+/g, '_')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Simulasi Generasi Studio Real-Look 2D
  const handleGenerateAiStudio = () => {
    if (!mockupUrl) {
      alert('Unggah mockup 2D terlebih dahulu!');
      return;
    }
    setIsAiGenerating(true);
    setAiGenerationStep('Mengoptimalkan tekstur kain 2D...');

    setTimeout(() => {
      setAiGenerationStep('Menerapkan pencahayaan studio...');
      setTimeout(() => {
        setIsAiGenerating(false);
        setAiRenderedUrl(mockupUrl);
        onSaveAiRealisticUrl?.(mockupUrl);
      }, 1000);
    }, 1200);
  };

  return (
    <div className="flex flex-col h-full w-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 text-white shadow-2xl">
      {/* ========================================================================= */}
      {/* TOP BAR KONTROL                                                           */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-md">
            <ImageIcon className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-black tracking-wide text-white flex items-center gap-1.5">
              <span>VISUAL MOCKUP 2D HD INSPECTOR</span>
              <span className="text-[9px] bg-emerald-500/20 text-emerald-300 font-bold px-1.5 py-0.2 rounded-full border border-emerald-500/30">
                Ringan & Presisi
              </span>
            </h4>
            <p className="text-[10px] text-slate-400 font-medium">
              {spkNumber || 'SPK AL HIJAZ'} &bull; {customerName || 'Konsumen'} &bull; {productType} ({fabricColor})
            </p>
          </div>
        </div>

        {/* Tab Pilihan Mode 2D */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setViewMode('2D_HD')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === '2D_HD'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Mockup 2D HD
          </button>
          <button
            type="button"
            onClick={() => setViewMode('AI_STUDIO')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'AI_STUDIO'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Studio Real-Look
          </button>
          <button
            type="button"
            onClick={() => setViewMode('COMPARE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'COMPARE'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ↔ Perbandingan
          </button>
        </div>

        {/* Kontrol Zoom & Download */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoomLevel <= 1}
              className="p-1.5 rounded-md hover:bg-slate-700 text-slate-300 disabled:opacity-40 cursor-pointer"
              title="Perkecil"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetZoom}
              className="px-2 text-[10px] font-mono font-bold text-slate-300 hover:text-white cursor-pointer"
              title="Reset ke 100%"
            >
              {Math.round(zoomLevel * 100)}%
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoomLevel >= 2.8}
              className="p-1.5 rounded-md hover:bg-slate-700 text-slate-300 disabled:opacity-40 cursor-pointer"
              title="Perbesar"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadMockup}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
            title="Download gambar resolusi penuh"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* CANVAS VIEWPORT 2D HD                                                     */}
      {/* ========================================================================= */}
      <div 
        ref={containerRef}
        className="relative flex-1 min-h-[380px] sm:min-h-[460px] w-full flex items-center justify-center p-4 overflow-hidden select-none bg-[radial-gradient(circle_at_center,rgba(30,41,59,0.5)_0%,rgba(2,6,23,0.95)_100%)]"
      >
        {/* Pola Grid Presisi 2D */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b08_1px,transparent_1px),linear-gradient(to_bottom,#1e293b08_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        {/* 1. MODE 2D HD (UTAMA) */}
        {viewMode === '2D_HD' && (
          <div 
            className="relative flex items-center justify-center transition-transform duration-150 ease-out max-h-full max-w-full"
            style={{ transform: `scale(${zoomLevel})` }}
          >
            {mockupUrl ? (
              <img
                src={mockupUrl}
                alt="2D Mockup HD"
                className={`max-h-[430px] max-w-full object-contain rounded-xl shadow-2xl drop-shadow-[0_25px_45px_rgba(0,0,0,0.85)] ${getFilterClass()}`}
              />
            ) : (
              <div className="text-center text-slate-500 space-y-2 p-8 border border-dashed border-slate-800 rounded-2xl">
                <Palette className="h-12 w-12 mx-auto opacity-30 text-indigo-400" />
                <p className="text-xs font-semibold text-slate-400">Mockup visual belum diunggah oleh Tim Desain.</p>
                <p className="text-[11px] text-slate-500">Silakan buka Meja Desain untuk melampirkan lembar mockup 2D.</p>
              </div>
            )}
          </div>
        )}

        {/* 2. MODE STUDIO REAL-LOOK 2D */}
        {viewMode === 'AI_STUDIO' && (
          <div 
            className="relative flex items-center justify-center transition-transform duration-150 ease-out max-h-full max-w-full"
            style={{ transform: `scale(${zoomLevel})` }}
          >
            {mockupUrl ? (
              <div className="relative">
                {/* Bayangan Studio 2D Mewah */}
                <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-4/5 h-8 bg-black/90 rounded-full blur-xl pointer-events-none" />
                
                <img
                  src={aiRenderedUrl || mockupUrl}
                  alt="Studio Real-Look 2D"
                  className={`max-h-[430px] max-w-full object-contain rounded-xl filter drop-shadow-[0_25px_50px_rgba(0,0,0,0.95)] contrast-[1.08] saturate-[1.1] ${getFilterClass()}`}
                />

                {/* Lapisan Tekstur Halus Kain */}
                <div className="absolute inset-0 bg-gradient-to-tr from-black/20 via-transparent to-white/10 pointer-events-none rounded-xl" />
              </div>
            ) : (
              <div className="text-center text-slate-500 p-8">
                <Palette className="h-10 w-10 mx-auto opacity-30" />
                <p className="text-xs mt-2">Mockup belum tersedia.</p>
              </div>
            )}
          </div>
        )}

        {/* 3. MODE SLIDER PERBANDINGAN */}
        {viewMode === 'COMPARE' && (
          <div className="relative w-full h-[430px] flex items-center justify-center select-none overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
            {/* Sisi Kiri (Mockup Datar Asli) */}
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <img
                src={mockupUrl || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&q=80'}
                alt="Original 2D"
                className="max-h-full max-w-full object-contain filter grayscale-15 brightness-95"
              />
              <div className="absolute top-3 left-3 bg-slate-950/90 border border-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-bold text-slate-300">
                1. Draf Desain 2D
              </div>
            </div>

            {/* Sisi Kanan (Studio Enhanced 2D dengan Clip) */}
            <div 
              className="absolute inset-0 flex items-center justify-center p-4 overflow-hidden"
              style={{ clipPath: `inset(0 0 0 ${compareSliderPos}%)` }}
            >
              <div className="relative w-full h-full flex items-center justify-center">
                <img
                  src={aiRenderedUrl || mockupUrl || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&q=80'}
                  alt="Studio 2D Enhanced"
                  className="max-h-full max-w-full object-contain filter contrast-110 saturate-110 drop-shadow-[0_20px_40px_rgba(0,0,0,0.95)]"
                />
                <div className="absolute top-3 right-3 bg-gradient-to-r from-amber-500 to-rose-600 text-white font-black px-2.5 py-1 rounded-lg text-[10px] shadow-lg">
                  2. Studio Real-Look HD
                </div>
              </div>
            </div>

            {/* Divider Line & Handle */}
            <div
              className="absolute top-0 bottom-0 w-1 bg-white cursor-ew-resize shadow-[0_0_15px_rgba(255,255,255,0.8)] z-30"
              style={{ left: `${compareSliderPos}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-8 w-8 rounded-full bg-white text-slate-950 font-black shadow-xl flex items-center justify-center text-[10px]">
                ↔
              </div>
            </div>

            <input
              type="range"
              min="0"
              max="100"
              value={compareSliderPos}
              onChange={(e) => setCompareSliderPos(Number(e.target.value))}
              className="absolute inset-0 opacity-0 cursor-ew-resize w-full h-full z-40"
            />
          </div>
        )}

        {/* Floating Indicator Rasio & Tekstur di Bawah */}
        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <span className="bg-slate-950/85 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-lg text-[10px] font-mono">
            2D HD Flat Standard
          </span>
          <span className="bg-slate-950/85 border border-slate-800 text-amber-300 px-2.5 py-1 rounded-lg text-[10px] font-medium flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-amber-400" />
            <span>Kain: {fabricColor} ({productType})</span>
          </span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BOTTOM CONTROLS & FILTER ENHANCER                                        */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-900 border-t border-slate-800 text-xs">
        {/* Pilihan Pencahayaan / Kontras Teks */}
        <div className="flex items-center gap-2">
          <span className="text-slate-400 text-[11px] font-medium flex items-center gap-1">
            <Sun className="h-3.5 w-3.5 text-amber-400" />
            <span>Pencahayaan Visual:</span>
          </span>
          <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => setContrastFilter('NORMAL')}
              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                contrastFilter === 'NORMAL' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Standar
            </button>
            <button
              type="button"
              onClick={() => setContrastFilter('VIBRANT')}
              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                contrastFilter === 'VIBRANT' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Warna Cerah
            </button>
            <button
              type="button"
              onClick={() => setContrastFilter('HIGH_CONTRAST')}
              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                contrastFilter === 'HIGH_CONTRAST' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
              title="Perjelas detail tulisan sablon & bordir kecil"
            >
              Kontras Tinggi (Detail SPK)
            </button>
          </div>
        </div>

        {/* Tombol Aksi Studio */}
        <div className="flex items-center gap-2">
          {viewMode === 'AI_STUDIO' && (
            <button
              type="button"
              onClick={handleGenerateAiStudio}
              disabled={isAiGenerating}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shadow-md cursor-pointer transition-colors disabled:opacity-50"
            >
              {isAiGenerating ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>{aiGenerationStep}</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>Perbarui Efek Studio 2D</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// Alias export for backward compatibility
export const Garment2DViewer = Garment3DSimulator;
