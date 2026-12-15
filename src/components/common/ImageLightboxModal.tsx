'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  X, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Download, 
  User, 
  Clock, 
  ChevronLeft, 
  ChevronRight,
  Maximize2,
  Camera,
  ShieldCheck
} from 'lucide-react';
import { formatTrackingDisplayTimestamp } from '@/lib/trackingPhotoUtils';

export interface LightboxPhoto {
  id?: string;
  url: string;
  stageLabel?: string;
  caption?: string;
  operatorName?: string;
  timestamp?: string;
}

interface ImageLightboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  photo: LightboxPhoto | null;
  photos?: LightboxPhoto[];
  currentIndex?: number;
  onNavigate?: (newIndex: number) => void;
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  isOpen,
  onClose,
  photo,
  photos = [],
  currentIndex = 0,
  onNavigate,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [imageError, setImageError] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Active photo determined either from photos[currentIndex] or photo prop
  const activePhoto = (photos && photos.length > 0 && typeof currentIndex === 'number' && photos[currentIndex])
    ? photos[currentIndex]
    : photo;

  // Reset zoom & pan when active photo changes or modal opens
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
    setImageError(false);
  }, [activePhoto?.url, isOpen]);

  // Zoom handlers
  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.5, 4));
  };

  const handleZoomOut = () => {
    setZoom((prev) => {
      const next = Math.max(prev - 0.5, 1);
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleResetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Keyboard navigation & controls
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        handleZoomIn();
      } else if (e.key === '-' || e.key === '_') {
        handleZoomOut();
      } else if (e.key === '0') {
        handleResetZoom();
      } else if (e.key === 'ArrowLeft' && onNavigate && photos.length > 1) {
        if (currentIndex > 0) onNavigate(currentIndex - 1);
      } else if (e.key === 'ArrowRight' && onNavigate && photos.length > 1) {
        if (currentIndex < photos.length - 1) onNavigate(currentIndex + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentIndex, photos.length, onNavigate, onClose]);

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setZoom((prev) => Math.min(prev + 0.25, 4));
    } else {
      setZoom((prev) => {
        const next = Math.max(prev - 0.25, 1);
        if (next === 1) setPan({ x: 0, y: 0 });
        return next;
      });
    }
  };

  // Mouse Pan Dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || zoom <= 1) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch Pan Dragging
  const handleTouchStart = (e: React.TouchEvent) => {
    if (zoom <= 1 || e.touches.length !== 1) return;
    const touch = e.touches[0];
    setIsDragging(true);
    setDragStart({ x: touch.clientX - pan.x, y: touch.clientY - pan.y });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || zoom <= 1 || e.touches.length !== 1) return;
    const touch = e.touches[0];
    setPan({
      x: touch.clientX - dragStart.x,
      y: touch.clientY - dragStart.y,
    });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Download Handler
  const handleDownload = () => {
    if (!activePhoto?.url) return;
    const link = document.createElement('a');
    link.href = activePhoto.url;
    link.download = `bukti-${activePhoto.stageLabel || 'produksi'}-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen || !activePhoto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-md animate-in fade-in duration-200 select-none overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Bar: Info Tahapan & Control Buttons */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3 bg-slate-900/90 border-b border-slate-800 backdrop-blur-sm text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Camera className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-xs bg-indigo-600/90 text-white px-2.5 py-0.5 rounded-lg border border-indigo-400/40">
                {activePhoto.stageLabel || 'Bukti Pengerjaan Workshop'}
              </span>
              {photos.length > 1 && (
                <span className="text-[11px] font-mono font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded-md">
                  {currentIndex + 1} / {photos.length}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400 font-medium mt-0.5">
              {activePhoto.operatorName && (
                <span className="flex items-center gap-1 text-slate-300">
                  <User className="h-3 w-3 text-indigo-400" />
                  <span>{activePhoto.operatorName}</span>
                </span>
              )}
              {activePhoto.timestamp && (
                <span className="flex items-center gap-1 text-emerald-400 font-mono">
                  <Clock className="h-3 w-3" />
                  <span>{formatTrackingDisplayTimestamp(activePhoto.timestamp)}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Toolbar Zoom & Close */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Zoom Out */}
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title="Perkecil (-)"
          >
            <ZoomOut className="h-4 w-4" />
          </button>

          {/* Zoom Indicator */}
          <span className="text-xs font-mono font-bold text-indigo-300 bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-slate-700 min-w-[50px] text-center">
            {Math.round(zoom * 100)}%
          </span>

          {/* Zoom In */}
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 4}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title="Perbesar (+)"
          >
            <ZoomIn className="h-4 w-4" />
          </button>

          {/* Reset Zoom */}
          {zoom > 1 && (
            <button
              type="button"
              onClick={handleResetZoom}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
              title="Reset ke 100% (0)"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}

          {/* Unduh Foto */}
          <button
            type="button"
            onClick={handleDownload}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Unduh file foto ini"
          >
            <Download className="h-4 w-4" />
          </button>

          {/* Close Modal */}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white transition-colors cursor-pointer ml-1 sm:ml-2 shadow-sm"
            title="Tutup (Esc)"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Image Viewport with Pan & Zoom */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        className={`relative flex-1 flex items-center justify-center p-4 overflow-hidden ${
          zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
        }`}
      >
        {/* Navigation Arrows if Multiple Photos */}
        {photos.length > 1 && onNavigate && currentIndex > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate(currentIndex - 1);
            }}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white border border-slate-700 transition-all cursor-pointer shadow-xl backdrop-blur-sm"
            title="Foto Sebelumnya (Panah Kiri)"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        {photos.length > 1 && onNavigate && currentIndex < photos.length - 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate(currentIndex + 1);
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white border border-slate-700 transition-all cursor-pointer shadow-xl backdrop-blur-sm"
            title="Foto Selanjutnya (Panah Kanan)"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}

        {/* Scaled & Translated Image */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 150ms cubic-bezier(0.2, 0, 0, 1)',
            transformOrigin: 'center center',
          }}
          className="relative max-w-full max-h-full flex items-center justify-center"
        >
          {imageError ? (
            <div className="flex flex-col items-center justify-center p-8 bg-slate-900 border border-slate-800 rounded-2xl text-center text-slate-400 space-y-2">
              <Camera className="h-12 w-12 text-slate-500 animate-pulse" />
              <p className="text-sm font-bold text-white">Foto Sedang Disinkronkan</p>
              <p className="text-xs text-slate-400 max-w-xs">File foto fisik sedang dalam antrean sinkronisasi server atau tersimpan di memori perangkat divisi.</p>
            </div>
          ) : (
            <img
              src={activePhoto.url}
              alt={activePhoto.caption || activePhoto.stageLabel || 'Bukti Foto'}
              draggable={false}
              onError={() => setImageError(true)}
              className="max-h-[75vh] max-w-[92vw] sm:max-w-[85vw] object-contain rounded-2xl shadow-2xl pointer-events-none"
            />
          )}
        </div>

        {/* Pan guidance indicator when zoomed */}
        {zoom > 1 && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-900/90 border border-slate-700/80 rounded-full px-3.5 py-1 text-[11px] text-slate-300 font-medium backdrop-blur-sm pointer-events-none shadow-lg">
            🖱️ Klik & geser untuk panning &bull; Scroll untuk zoom
          </div>
        )}
      </div>

      {/* Bottom Bar: Full Caption & Notes */}
      <div className="relative z-10 px-5 py-3.5 bg-slate-900/95 border-t border-slate-800 backdrop-blur-sm text-white">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase tracking-wider font-bold text-amber-400 block">
              Catatan Pengerjaan Petugas:
            </span>
            <p className="text-xs sm:text-sm text-slate-200 font-medium leading-relaxed">
              {activePhoto.caption || 'Dokumentasi bukti pengerjaan tahapan estafet resmi AL HIJAZ GARMENT.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
            <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-500/40 px-3 py-1 rounded-xl shadow-xs">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Terverifikasi Workshop</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
