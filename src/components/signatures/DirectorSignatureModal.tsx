'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Check,
  RotateCcw,
  Upload,
  PenTool,
  Sparkles,
  ShieldCheck,
  Stamp,
  Sliders,
  Eye,
  Trash2
} from 'lucide-react';
import {
  getDirectorSignature,
  saveDirectorSignature,
  resetDirectorSignature,
  DEFAULT_DIRECTOR_SIGNATURE_SVG,
  DirectorSignatureConfig
} from '@/lib/directorSignatureService';

interface DirectorSignatureModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DirectorSignatureModal: React.FC<DirectorSignatureModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'draw' | 'upload' | 'preset'>('draw');
  const [config, setConfig] = useState<DirectorSignatureConfig>(() => getDirectorSignature());
  
  // Canvas State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [penColor, setPenColor] = useState<'#0f2b5c' | '#111827'>('#0f2b5c');
  const [penWidth, setPenWidth] = useState<number>(3.5);
  const [hasDrawnOnCanvas, setHasDrawnOnCanvas] = useState(false);

  // Uploaded Image State
  const [uploadedPreview, setUploadedPreview] = useState<string>('');
  const [autoRemoveWhite, setAutoRemoveWhite] = useState(true);

  // Preset Selection
  const [selectedPreset, setSelectedPreset] = useState<string>('default');

  // Load current signature on open
  useEffect(() => {
    if (isOpen) {
      const current = getDirectorSignature();
      setConfig(current);
      if (current.type === 'upload' && current.signatureDataUrl) {
        setUploadedPreview(current.signatureDataUrl);
      }
    }
  }, [isOpen]);

  // Inisialisasi Canvas saat tab Draw aktif
  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Support High DPI
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penWidth;
  }, [penColor, penWidth]);

  useEffect(() => {
    if (isOpen && activeTab === 'draw') {
      setTimeout(initCanvas, 50);
    }
  }, [isOpen, activeTab, initCanvas]);

  // Helper untuk get koordinat canvas
  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    if ('touches' in e) {
      const touch = e.touches[0];
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      };
    }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    setHasDrawnOnCanvas(true);
    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penWidth;
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.closePath();

    // Simpan dataURL ke config preview
    const dataUrl = canvas.toDataURL('image/png');
    setConfig((prev) => ({
      ...prev,
      type: 'canvas',
      signatureDataUrl: dataUrl,
    }));
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnOnCanvas(false);
    initCanvas();
    setConfig((prev) => ({
      ...prev,
      signatureDataUrl: DEFAULT_DIRECTOR_SIGNATURE_SVG,
    }));
  };

  // Helper Auto-remove background putih dari gambar upload
  const processImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = img.width;
        offCanvas.height = img.height;
        const offCtx = offCanvas.getContext('2d');
        if (!offCtx) return;

        offCtx.drawImage(img, 0, 0);

        if (autoRemoveWhite) {
          const imgData = offCtx.getImageData(0, 0, offCanvas.width, offCanvas.height);
          const data = imgData.data;
          // Loop through all pixels, make bright/white pixels transparent
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            // If pixel is near-white (threshold > 210)
            if (r > 210 && g > 210 && b > 210) {
              data[i + 3] = 0; // Alpha = 0 (transparan)
            } else {
              // Tingkatkan kontras goresan tanda tangan
              const avg = (r + g + b) / 3;
              if (avg < 150) {
                data[i] = Math.max(0, r - 30);
                data[i + 1] = Math.max(0, g - 30);
                data[i + 2] = Math.max(0, b - 10);
              }
            }
          }
          offCtx.putImageData(imgData, 0, 0);
        }

        const transparentDataUrl = offCanvas.toDataURL('image/png');
        setUploadedPreview(transparentDataUrl);
        setConfig((prev) => ({
          ...prev,
          type: 'upload',
          signatureDataUrl: transparentDataUrl,
        }));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageUpload(file);
    }
  };

  // Preset alternatif
  const handleSelectPreset = (key: string) => {
    setSelectedPreset(key);
    let svgUrl = DEFAULT_DIRECTOR_SIGNATURE_SVG;

    if (key === 'modern') {
      svgUrl = `data:image/svg+xml;utf8,${encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 140" width="100%" height="100%">
          <g fill="none" stroke="#0f2b5c" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 40 100 L 70 30 L 110 110" stroke-width="3.5" />
            <path d="M 55 75 L 120 70" stroke-width="2.5" />
            <path d="M 125 90 C 145 60, 160 65, 175 90 C 190 60, 205 65, 220 90" stroke-width="2.6" />
            <path d="M 230 40 L 230 95 C 240 70, 255 70, 270 90" stroke-width="2.8" />
            <path d="M 80 120 C 170 125, 270 115, 380 95" stroke-width="3" />
            <circle cx="340" cy="115" r="2.5" fill="#0f2b5c" />
            <circle cx="365" cy="115" r="2.5" fill="#0f2b5c" />
          </g>
        </svg>
      `)}`;
    }

    setConfig((prev) => ({
      ...prev,
      type: 'preset',
      signatureDataUrl: svgUrl,
    }));
  };

  // Simpan dan Tutup
  const handleSaveAll = () => {
    saveDirectorSignature(config);
    alert('✓ Berhasil! Tanda Tangan Digital & Stempel Direktur Utama telah disimpan dan otomatis berlaku ke SELURUH surat dan dokumen resmi!');
    onClose();
  };

  const handleReset = () => {
    if (confirm('Kembalikan TTD ke bentuk kaligrafi resmi default?')) {
      const def = resetDirectorSignature();
      setConfig(def);
      setUploadedPreview('');
      handleClearCanvas();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200">
        
        {/* HEADER MODAL */}
        <div className="p-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-2xl text-amber-300">
              <PenTool className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight flex items-center gap-2">
                <span>Pengaturan TTD Digital Direktur Utama</span>
                <span className="text-[10px] bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                  Sah & Otomatis
                </span>
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Berlaku otomatis ke Surat UNPAM, SPK, Invoice, Kwitansi & Laporan Resmi
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* TAB NAVIGATION */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-5 pt-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('draw')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-black transition-all border-t border-x ${
              activeTab === 'draw'
                ? 'bg-white border-slate-200 text-indigo-700 shadow-2xs -mb-px'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            <span>1. Gambar / Coret Langsung</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-black transition-all border-t border-x ${
              activeTab === 'upload'
                ? 'bg-white border-slate-200 text-indigo-700 shadow-2xs -mb-px'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>2. Upload Foto TTD</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('preset')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-black transition-all border-t border-x ${
              activeTab === 'preset'
                ? 'bg-white border-slate-200 text-indigo-700 shadow-2xs -mb-px'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>3. Kaligrafi Eksekutif</span>
          </button>
        </div>

        {/* BODY CONTENT */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          
          {/* TAB 1: DRAW CANVAS */}
          {activeTab === 'draw' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">
                  Goreskan tanda tangan Anda pada bidang di bawah ini:
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">Warna Tinta:</span>
                  <button
                    type="button"
                    onClick={() => setPenColor('#0f2b5c')}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      penColor === '#0f2b5c' ? 'scale-110 border-indigo-600 ring-2 ring-indigo-200' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: '#0f2b5c' }}
                    title="Biru Pulpen Eksekutif"
                  />
                  <button
                    type="button"
                    onClick={() => setPenColor('#111827')}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      penColor === '#111827' ? 'scale-110 border-indigo-600 ring-2 ring-indigo-200' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: '#111827' }}
                    title="Hitam Pekat"
                  />
                  
                  <div className="h-4 w-px bg-slate-300 mx-1" />

                  <span className="text-[11px] text-slate-500">Ketebalan:</span>
                  <select
                    value={penWidth}
                    onChange={(e) => setPenWidth(Number(e.target.value))}
                    className="border border-slate-300 rounded-lg px-2 py-0.5 text-xs font-semibold text-slate-700"
                  >
                    <option value={2}>Halus (2px)</option>
                    <option value={3.5}>Standar (3.5px)</option>
                    <option value={5}>Tebal (5px)</option>
                  </select>
                </div>
              </div>

              {/* Canvas Pad */}
              <div className="relative border-2 border-dashed border-indigo-300 rounded-2xl bg-white p-1 overflow-hidden shadow-inner group">
                <canvas
                  ref={canvasRef}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-44 bg-slate-50/50 rounded-xl cursor-crosshair touch-none"
                />
                
                {!hasDrawnOnCanvas && (
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center text-slate-300">
                    <PenTool className="h-8 w-8 mb-1 opacity-50" />
                    <span className="text-xs font-medium">Sentuh / Coret di sini untuk tanda tangan</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleClearCanvas}
                  className="absolute bottom-3 right-3 bg-white/90 hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-xl px-2.5 py-1 text-xs font-bold shadow-xs flex items-center gap-1 transition-all"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Hapus / Ulangi</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: UPLOAD IMAGE */}
          {activeTab === 'upload' && (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-indigo-200 rounded-2xl p-6 text-center bg-indigo-50/20">
                <Upload className="h-10 w-10 text-indigo-500 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800">
                  Pilih file foto/scan tanda tangan dari kertas
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Mendukung PNG, JPG, JPEG (Maks. 5 MB)
                </p>
                <label className="mt-3 inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer shadow-md transition-all">
                  <span>Pilih File Gambar</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-700">
                <input
                  type="checkbox"
                  id="chkAutoWhite"
                  checked={autoRemoveWhite}
                  onChange={(e) => setAutoRemoveWhite(e.target.checked)}
                  className="h-4 w-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500"
                />
                <label htmlFor="chkAutoWhite" className="cursor-pointer font-medium">
                  <b>Otomatis buat latar belakang putih transparan</b> (agar tanda tangan menyatu sempurna di atas kertas dokumen)
                </label>
              </div>

              {uploadedPreview && (
                <div className="p-3 bg-white border border-slate-200 rounded-2xl text-center">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block mb-2">
                    Hasil Upload & Pembersihan Latar:
                  </span>
                  <div className="h-28 flex items-center justify-center bg-slate-50 rounded-xl p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={uploadedPreview}
                      alt="Preview Upload"
                      className="max-h-24 max-w-full object-contain"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PRESET KALIGRAFI */}
          {activeTab === 'preset' && (
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-700 block">
                Pilih gaya tanda tangan kaligrafi resmi yang disiapkan:
              </span>
              <div className="grid grid-cols-2 gap-3">
                <div
                  onClick={() => handleSelectPreset('default')}
                  className={`p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                    selectedPreset === 'default'
                      ? 'border-indigo-600 bg-indigo-50/30 shadow-xs ring-2 ring-indigo-200'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <span className="text-xs font-black text-slate-900 block mb-1">
                    Gaya 1: Executive Cursive
                  </span>
                  <div className="h-20 flex items-center justify-center bg-white rounded-xl p-1 border border-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={DEFAULT_DIRECTOR_SIGNATURE_SVG}
                      alt="Preset 1"
                      className="max-h-16 object-contain"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Goresan pulpen tanda tangan resmi Pak Ardiansyah
                  </span>
                </div>

                <div
                  onClick={() => handleSelectPreset('modern')}
                  className={`p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                    selectedPreset === 'modern'
                      ? 'border-indigo-600 bg-indigo-50/30 shadow-xs ring-2 ring-indigo-200'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <span className="text-xs font-black text-slate-900 block mb-1">
                    Gaya 2: Modern Dynamic
                  </span>
                  <div className="h-20 flex items-center justify-center bg-white rounded-xl p-1 border border-slate-100">
                    <span className="font-serif italic font-black text-lg text-indigo-900">
                      Ardiansyah S.
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Gaya modern garis tegas & cepat
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* OPSI STEMPEL & OTENTIKASI */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Stamp className="h-4 w-4 text-indigo-600" />
                <span>Opsi Stempel Perusahaan & Badge Legalitas:</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showStamp}
                  onChange={(e) => setConfig((prev) => ({ ...prev, showStamp: e.target.checked }))}
                  className="h-4 w-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500"
                />
                <span className="font-semibold text-slate-700">
                  Pasang Stempel Basah Perusahaan
                </span>
              </label>

              <label className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showQrCode}
                  onChange={(e) => setConfig((prev) => ({ ...prev, showQrCode: e.target.checked }))}
                  className="h-4 w-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500"
                />
                <span className="font-semibold text-slate-700">
                  Tampilkan Badge &quot;Sah Secara Digital&quot;
                </span>
              </label>
            </div>

            {config.showStamp && (
              <div className="flex items-center gap-3 pt-1 text-xs">
                <span className="text-slate-500 font-medium">Warna Tinta Stempel:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, stampColor: 'blue' }))}
                    className={`px-3 py-1 rounded-lg font-bold text-xs border ${
                      config.stampColor === 'blue'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-blue-800 border-blue-300'
                    }`}
                  >
                    Biru Standar Kantor
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, stampColor: 'indigo' }))}
                    className={`px-3 py-1 rounded-lg font-bold text-xs border ${
                      config.stampColor === 'indigo'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-indigo-800 border-indigo-300'
                    }`}
                  >
                    Indigo Elegan
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, stampColor: 'red' }))}
                    className={`px-3 py-1 rounded-lg font-bold text-xs border ${
                      config.stampColor === 'red'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-rose-800 border-rose-300'
                    }`}
                  >
                    Merah Resmi
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* LIVE PREVIEW SIMULASI DI SURAT */}
          <div className="p-4 bg-amber-50/40 border border-amber-200 rounded-2xl">
            <span className="text-[10px] font-black text-amber-900 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-amber-700" />
              <span>Pratinjau Langsung Tampilan di Surat:</span>
            </span>

            <div className="bg-white p-4 rounded-xl border border-slate-200 max-w-xs mx-auto text-center relative shadow-xs">
              <p className="text-[10px] font-bold text-slate-500 uppercase">
                AL HIJAZ GARMENT
              </p>

              {/* TTD + Stempel */}
              <div className="relative h-24 w-52 mx-auto flex items-center justify-center my-1">
                <div className="absolute inset-0 flex items-center justify-center p-1 z-10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={config.signatureDataUrl || DEFAULT_DIRECTOR_SIGNATURE_SVG}
                    alt="Preview TTD"
                    className="max-h-20 max-w-[190px] object-contain"
                  />
                </div>

                {config.showStamp && (
                  <div className="absolute left-1/2 top-1/2 -translate-x-[62%] -translate-y-1/2 pointer-events-none select-none z-20 rotate-[-11deg] opacity-85">
                    <div className="w-20 h-20 rounded-full border-2 border-double border-blue-700/85 bg-blue-50/20 flex flex-col items-center justify-between p-1">
                      <span className="text-[6.5px] font-black text-blue-800 uppercase leading-none">
                        AL HIJAZ GARMENT
                      </span>
                      <div className="text-[6.5px] font-black text-blue-800 flex items-center gap-0.5">
                        <span>★</span>
                        <span>DIREKSI</span>
                        <span>★</span>
                      </div>
                      <span className="text-[5.5px] font-bold text-blue-800 uppercase">
                        ORIGINAL DOCUMENT
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <p className="font-black text-slate-950 underline text-xs">
                {config.signerName}
              </p>
              <p className="text-[10px] text-slate-600 font-bold">
                {config.signerTitle}
              </p>

              {config.showQrCode && (
                <div className="mt-1 flex items-center justify-center gap-1 text-[8px] text-emerald-700 font-mono">
                  <ShieldCheck className="h-2.5 w-2.5 text-emerald-600" />
                  <span>Sah Secara Digital</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* FOOTER ACTIONS */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-200 text-xs font-bold transition-all cursor-pointer"
            title="Reset ke tanda tangan bawaan"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Bawaan</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-200 text-xs font-bold transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-lg shadow-indigo-600/30 transition-all cursor-pointer active:scale-95"
            >
              <Check className="h-4 w-4" />
              <span>Simpan & Terapkan ke Seluruh Surat</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
