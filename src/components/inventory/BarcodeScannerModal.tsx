'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Scan, 
  CheckCircle, 
  Package, 
  AlertCircle, 
  Camera, 
  CameraOff, 
  RotateCcw, 
  BookOpen, 
  Usb, 
  Smartphone, 
  Info,
  Check,
  Sparkles
} from 'lucide-react';
import { initialInventory } from '@/lib/mockData';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetOrderId?: string;
  onBarcodeLogged: (log: { barcode: string; itemName: string; qty: number; type: string }) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  targetOrderId,
  onBarcodeLogged,
}) => {
  const [barcodeInput, setBarcodeInput] = useState('');
  const [mode, setMode] = useState<'CUTTING' | 'PURCHASING' | 'OPERATOR_PHOTO'>('CUTTING');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [operatorStation, setOperatorStation] = useState<string>('CUTTING');
  const [spkTargetNumber, setSpkTargetNumber] = useState<string>(targetOrderId || 'SPK-2026-001');
  const [qty, setQty] = useState(1);
  const [scannedItem, setScannedItem] = useState<any | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showManualGuide, setShowManualGuide] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const barcodeInputRef = useRef<HTMLInputElement | null>(null);

  // Fungsi menghentikan stream kamera secara bersih
  const stopCameraStream = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // Fungsi menyalakan live kamera fisik (HP / Webcam Laptop)
  const startCameraStream = async () => {
    stopCameraStream();
    setCameraError(null);

    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch((err) => console.warn('Video play warning:', err));
        }

        // Jika browser mendukung native BarcodeDetector API (Chrome/Edge/Android)
        if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
          try {
            const barcodeDetector = new (window as any).BarcodeDetector({
              formats: ['code_128', 'ean_13', 'ean_8', 'qr_code', 'upc_a'],
            });

            scanIntervalRef.current = setInterval(async () => {
              if (videoRef.current && videoRef.current.readyState >= 2) {
                try {
                  const detected = await barcodeDetector.detect(videoRef.current);
                  if (detected && detected.length > 0) {
                    const rawVal = detected[0].rawValue;
                    if (rawVal) {
                      handleScanResolution(rawVal);
                    }
                  }
                } catch {
                  // Frame capture skipped
                }
              }
            }, 500);
          } catch (e) {
            console.warn('BarcodeDetector API initialization fallback:', e);
          }
        }
      } else {
        setCameraError('Browser tidak mendukung akses kamera langsung.');
      }
    } catch (err: any) {
      console.warn('Akses kamera ditolak atau tidak tersedia:', err);
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Silakan izinkan akses kamera di browser Anda.'
          : 'Kamera tidak ditemukan atau sedang digunakan oleh aplikasi lain.'
      );
    }
  };

  // Lifecycle kamera saat modal dibuka/ditutup
  useEffect(() => {
    if (isOpen && isCameraActive) {
      startCameraStream();
      // Auto-focus input agar scanner barcode gun USB/Bluetooth langsung siap baca
      setTimeout(() => {
        barcodeInputRef.current?.focus();
      }, 300);
    } else {
      stopCameraStream();
    }

    return () => {
      stopCameraStream();
    };
  }, [isOpen, isCameraActive]);

  // Resolusi Barcode ke Master Data Bahan
  const handleScanResolution = (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    setBarcodeInput(clean);

    const item = initialInventory.find(
      (i) => i.barcode === clean || i.sku.toLowerCase() === clean.toLowerCase()
    );

    if (item) {
      setScannedItem(item);
    } else {
      setScannedItem(null);
    }
  };

  // Handler input barcode manual atau dari Barcode Gun (auto Enter)
  const handleKeyDownBarcode = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleScanResolution(barcodeInput);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedItem) {
      alert('Item dengan barcode ini tidak ditemukan di master inventory gudang.');
      return;
    }

    onBarcodeLogged({
      barcode: scannedItem.barcode,
      itemName: scannedItem.name,
      qty,
      type: mode === 'CUTTING' ? 'CUTTING_RESTOCK' : 'IN',
    });

    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      setScannedItem(null);
      setBarcodeInput('');
      onClose();
    }, 1200);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-4">
        {/* Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 px-5 sm:px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600/30 border border-indigo-400/30 text-indigo-300">
              <Scan className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-black flex items-center gap-1.5">
                <span>Scanner Barcode Gudang AL HIJAZ</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/30">
                  Live Active
                </span>
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {targetOrderId ? `Alokasi Bahan untuk ${targetOrderId}` : 'Mutasi Stok Bahan Baku & Aksesoris'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowManualGuide(!showManualGuide)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
              title="Cara Pakai Scanner"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4">
          
          {/* PANDUAN CARA PAKAI SCANNER GUDANG (ACCORDION) */}
          {showManualGuide && (
            <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50/90 via-white to-purple-50/70 p-4 text-xs space-y-2.5 shadow-sm animate-in fade-in">
              <div className="flex items-center justify-between pb-1.5 border-b border-indigo-100">
                <span className="font-black text-indigo-950 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  Panduan Cara Pakai Scanner Gudang AL HIJAZ:
                </span>
                <button
                  type="button"
                  onClick={() => setShowManualGuide(false)}
                  className="text-[10px] text-indigo-600 hover:underline font-bold"
                >
                  Tutup Panduan
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-700">
                <div className="p-2.5 rounded-xl bg-white border border-indigo-150 shadow-2xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Usb className="h-3.5 w-3.5 text-indigo-600" />
                    <span>1. Barcode Gun (USB / Wireless)</span>
                  </div>
                  <p className="text-slate-600 text-[10px] leading-relaxed">
                    Colokkan scanner gun ke PC/Laptop meja potong. Arahkan laser ke barcode kain. Saat pelatuk ditarik, barcode otomatis terinput & bahan langsung terpilih.
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-indigo-150 shadow-2xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Smartphone className="h-3.5 w-3.5 text-emerald-600" />
                    <span>2. Kamera HP / Tablet</span>
                  </div>
                  <p className="text-slate-600 text-[10px] leading-relaxed">
                    Buka ERP di browser HP, izinkan akses kamera, arahkan layar ke label barcode rol kain. Sistem otomatis mendeteksi kode secara realtime.
                  </p>
                </div>
              </div>

              <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-[10px] text-amber-900 flex items-start gap-1.5">
                <Info className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <b>Mode Potong (Cutting):</b> Mengurangi stok bahan terpakai untuk SPK aktif.<br />
                  <b>Mode Purchasing:</b> Menambahkan stok bahan baru yang tiba dari supplier kain.
                </span>
              </div>
            </div>
          )}

          {/* Mode Switcher */}
          <div className="flex rounded-2xl bg-slate-100 p-1 border border-slate-200 gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => { setMode('CUTTING'); setCapturedPhoto(null); }}
              className={`flex-1 min-w-[130px] py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                mode === 'CUTTING'
                  ? 'bg-white text-indigo-900 shadow-xs border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Potong (Cutting)
            </button>
            <button
              type="button"
              onClick={() => { setMode('PURCHASING'); setCapturedPhoto(null); }}
              className={`flex-1 min-w-[130px] py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                mode === 'PURCHASING'
                  ? 'bg-white text-emerald-900 shadow-xs border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Bahan Masuk (Purchasing)
            </button>
            <button
              type="button"
              onClick={() => { setMode('OPERATOR_PHOTO'); setCapturedPhoto(null); }}
              className={`flex-1 min-w-[140px] py-1.5 text-xs font-black rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'OPERATOR_PHOTO'
                  ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-xs'
                  : 'text-amber-800 bg-amber-50 hover:bg-amber-100'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Scan & Jepret Meja</span>
            </button>
          </div>

          {/* Live Video Camera Viewfinder with Scanner Overlay */}
          <div className="relative h-52 rounded-2xl bg-slate-950 flex flex-col items-center justify-center overflow-hidden border-2 border-slate-800 shadow-inner">
            {isCameraActive && !cameraError ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 w-full h-full object-cover opacity-85"
              />
            ) : (
              <div className="text-center p-4 text-slate-400 z-10">
                <CameraOff className="h-8 w-8 mx-auto mb-1 opacity-50 text-slate-500" />
                <p className="text-xs font-semibold">{cameraError || 'Kamera sedang dinonaktifkan'}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Anda tetap dapat menggunakan Barcode Gun USB atau mengetik kode manual di bawah.
                </p>
              </div>
            )}

            {/* Viewfinder Target Laser Overlay */}
            {isCameraActive && !cameraError && (
              <div className="relative w-64 h-32 border-2 border-dashed border-indigo-400/90 rounded-2xl flex items-center justify-center pointer-events-none z-10 bg-indigo-950/10 backdrop-blur-2xs">
                {/* Laser Animation Bar */}
                <div className="absolute inset-x-2 top-1/2 h-0.5 bg-rose-500 shadow-[0_0_12px_#f43f5e] animate-pulse" />
                <div className="text-center px-2">
                  <p className="text-[10px] text-indigo-100 font-bold tracking-wide drop-shadow-md">
                    Arahkan Barcode Rol Kain ke Garis Laser
                  </p>
                </div>
              </div>
            )}

            {/* Camera Control Badges on Top of Viewfinder */}
            <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsCameraActive(!isCameraActive)}
                className="flex items-center gap-1 rounded-lg bg-slate-900/80 hover:bg-slate-900 border border-white/20 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold text-white transition-all cursor-pointer"
              >
                {isCameraActive ? (
                  <>
                    <CameraOff className="h-3 w-3 text-rose-400" />
                    <span>Matikan Kamera</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-3 w-3 text-emerald-400" />
                    <span>Nyalakan Kamera</span>
                  </>
                )}
              </button>
            </div>

            {/* Quick Demo Simulation Buttons */}
            <div className="absolute bottom-2.5 inset-x-2 flex justify-center gap-1.5 z-20 flex-wrap">
              <button
                type="button"
                onClick={() => handleScanResolution('89910012401')}
                className="rounded-lg bg-slate-900/80 hover:bg-indigo-600 border border-white/20 backdrop-blur-md px-2 py-0.5 text-[9px] font-bold text-white transition-colors cursor-pointer"
              >
                Scan Combed 24s
              </button>
              <button
                type="button"
                onClick={() => handleScanResolution('89910030104')}
                className="rounded-lg bg-slate-900/80 hover:bg-indigo-600 border border-white/20 backdrop-blur-md px-2 py-0.5 text-[9px] font-bold text-white transition-colors cursor-pointer"
              >
                Scan American Drill
              </button>
              <button
                type="button"
                onClick={() => handleScanResolution('89920010005')}
                className="rounded-lg bg-slate-900/80 hover:bg-indigo-600 border border-white/20 backdrop-blur-md px-2 py-0.5 text-[9px] font-bold text-white transition-colors cursor-pointer"
              >
                Scan Benang Jahit
              </button>
            </div>
          </div>

          {mode === 'OPERATOR_PHOTO' ? (
            /* Mode Scan & Jepret Meja Kerja Operator */
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Pilih No. SPK Pesanan:</label>
                  <input
                    type="text"
                    value={spkTargetNumber}
                    onChange={(e) => setSpkTargetNumber(e.target.value)}
                    placeholder="Contoh: SPK-2026-001"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono font-bold focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Meja Kerja Operator:</label>
                  <select
                    value={operatorStation}
                    onChange={(e) => setOperatorStation(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="CUTTING">Meja 1: Potong Kain (Cutting)</option>
                    <option value="APPLICATION">Meja 2: Sablon DTF / Bordir</option>
                    <option value="SEWING">Meja 3: Penjahitan (Sewing)</option>
                    <option value="QC_PACKING">Meja 4: Finishing, QC & Steam</option>
                  </select>
                </div>
              </div>

              {/* Tombol Jepret Kamera */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (videoRef.current) {
                      try {
                        const canvas = document.createElement('canvas');
                        canvas.width = videoRef.current.videoWidth || 640;
                        canvas.height = videoRef.current.videoHeight || 480;
                        const ctx = canvas.getContext('2d');
                        if (ctx) {
                          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
                          setCapturedPhoto(canvas.toDataURL('image/jpeg', 0.85));
                        }
                      } catch {
                        setCapturedPhoto('/katalog/kaos-distro-combed.png');
                      }
                    } else {
                      setCapturedPhoto('/katalog/kaos-distro-combed.png');
                    }
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Camera className="h-4 w-4" />
                  <span>Ambil Foto Meja Sekarang</span>
                </button>
              </div>

              {/* Hasil Jepretan */}
              {capturedPhoto && (
                <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-3 flex items-center gap-3">
                  <img
                    src={capturedPhoto}
                    alt="Hasil Foto Meja"
                    className="h-16 w-16 object-cover rounded-xl border border-amber-300 shadow-xs"
                  />
                  <div className="flex-1 text-xs">
                    <span className="font-black text-amber-950 block">Foto Berhasil Diambil!</span>
                    <span className="text-[11px] text-amber-800">
                      Akan langsung dikaitkan ke {spkTargetNumber} dan tampil di halaman tracking live konsumen.
                    </span>
                  </div>
                </div>
              )}

              {/* Tombol Simpan & Update Estafet */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!capturedPhoto}
                  onClick={() => {
                    if (!capturedPhoto) return;
                    try {
                      const overridesRaw = localStorage.getItem('armey_orders_status_override') || '{}';
                      const overrides = JSON.parse(overridesRaw);
                      const key = spkTargetNumber.trim();
                      overrides[key] = {
                        ...(overrides[key] || {}),
                        productionStatus: operatorStation,
                        productionPhotos: {
                          ...(overrides[key]?.productionPhotos || {}),
                          [operatorStation.toLowerCase()]: capturedPhoto,
                        },
                      };
                      localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));
                      window.dispatchEvent(new Event('armey_order_updated'));
                    } catch {}

                    alert(`📸 Foto progres ${operatorStation} untuk ${spkTargetNumber} berhasil disimpan dan otomatis terhubung ke link tracing konsumen!`);
                    onClose();
                  }}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 px-5 py-2 text-xs font-black text-white shadow-md transition-all cursor-pointer"
                >
                  ✓ Simpan Foto & Update Estafet
                </button>
              </div>
            </div>
          ) : (
            /* Input & Form */
            <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <span>Nomor Barcode / SKU Terbaca</span>
                  <span className="text-[10px] text-slate-500 font-normal">
                    (Mendukung Barcode Gun USB)
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowManualGuide(!showManualGuide)}
                  className="text-[10px] text-indigo-600 font-bold hover:underline flex items-center gap-1"
                >
                  <BookOpen className="h-3 w-3" />
                  <span>Petunjuk Scanner</span>
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  ref={barcodeInputRef}
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => {
                    setBarcodeInput(e.target.value);
                    handleScanResolution(e.target.value);
                  }}
                  onKeyDown={handleKeyDownBarcode}
                  placeholder="Ketik barcode atau tembak pakai barcode gun..."
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-mono font-bold focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleScanResolution(barcodeInput)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  Cek
                </button>
              </div>
            </div>

            {/* Scanned Item Result Card */}
            {scannedItem && (
              <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50/90 p-3.5 flex items-start gap-3 animate-in fade-in">
                <div className="p-2 rounded-xl bg-emerald-600 text-white shrink-0 shadow-xs">
                  <Package className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-emerald-900">
                      Bahan Teridentifikasi ({scannedItem.category})
                    </span>
                    <span className="text-[10px] font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-200 text-emerald-950">
                      SKU: {scannedItem.sku}
                    </span>
                  </div>
                  <p className="text-xs font-black text-slate-950 mt-0.5">{scannedItem.name}</p>
                  <p className="text-[11px] text-slate-700 mt-0.5">
                    Stok Tersedia di Gudang: <b className="text-emerald-900">{scannedItem.stockQty} {scannedItem.unit}</b>
                  </p>
                </div>
              </div>
            )}

            {scannedItem && (
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {mode === 'CUTTING' ? 'Jumlah Bahan Terpakai Meja Potong' : 'Jumlah Bahan Masuk Gudang'} ({scannedItem.unit}):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={qty}
                    onChange={(e) => setQty(parseFloat(e.target.value) || 1)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                  />
                  <span className="text-xs font-bold text-slate-600 shrink-0">
                    {scannedItem.unit}
                  </span>
                </div>
              </div>
            )}

            {isSuccess && (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-100 p-3 text-center text-xs font-bold text-emerald-900 flex items-center justify-center gap-2 shadow-xs">
                <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Berhasil! Mutasi stok bahan berhasil tercatat di sistem gudang.</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
              >
                Batal / Tutup
              </button>
              <button
                type="submit"
                disabled={!scannedItem}
                className="rounded-xl bg-gradient-to-r from-indigo-700 via-indigo-800 to-armey-900 hover:opacity-95 px-5 py-2 text-xs font-black text-white shadow-md shadow-indigo-600/20 disabled:opacity-40 transition-all cursor-pointer active:scale-95"
              >
                {mode === 'CUTTING' ? 'Konfirmasi Potong Bahan' : 'Konfirmasi Bahan Masuk'}
              </button>
            </div>
          </form>
          )}
        </div>
      </div>
    </div>
  );
};
