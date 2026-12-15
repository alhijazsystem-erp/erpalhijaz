'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Scan, 
  CheckCircle2, 
  ArrowRight, 
  Camera, 
  RotateCcw, 
  Flashlight, 
  Search, 
  Sparkles, 
  Clock, 
  Layers, 
  User, 
  Image as ImageIcon,
  Check,
  AlertCircle
} from 'lucide-react';
import jsQR from 'jsqr';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage } from '@/lib/types';

// Tahapan estafet terurut untuk shop-floor produksi (sesuai spesifikasi WorkflowStage AL HIJAZ ERP)
const STAGE_SEQUENCE: { stage: WorkflowStage; label: string; division: string; color: string }[] = [
  { stage: 'WAITING_DP', label: 'Verifikasi DP (Marketing)', division: 'Marketing', color: 'bg-slate-500' },
  { stage: 'WAITING_DESIGN', label: 'Penyusunan Desain & SPK', division: 'Desain', color: 'bg-indigo-500' },
  { stage: 'WAITING_APPROVAL', label: 'Approval Desain Konsumen', division: 'Desain', color: 'bg-blue-500' },
  { stage: 'WAITING_PURCHASING', label: 'Pembelian Bahan Baku (Kain)', division: 'Purchasing', color: 'bg-amber-500' },
  { stage: 'CUTTING', label: 'Pemotongan Pola Kain (Cutting)', division: 'Produksi', color: 'bg-orange-500' },
  { stage: 'APPLICATION', label: 'Aplikasi Sablon & Bordir', division: 'Produksi', color: 'bg-purple-500' },
  { stage: 'SEWING', label: 'Penjahitan (Sewing)', division: 'Produksi', color: 'bg-cyan-500' },
  { stage: 'QC_PACKING', label: 'QC & Packaging', division: 'Produksi', color: 'bg-emerald-500' },
  { stage: 'WAITING_FINAL_PAYMENT', label: 'Pelunasan Pembayaran', division: 'Finance', color: 'bg-yellow-500' },
  { stage: 'WAITING_SHIPPING', label: 'Pengiriman & Input Resi', division: 'Shipping', color: 'bg-teal-500' },
  { stage: 'COMPLETED', label: 'Pesanan Selesai & Diterima', division: 'Shipping', color: 'bg-green-600' },
];

interface ShopFloorQrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: MockOrder[];
  onAdvanceOrderStage: (orderId: string, nextStage: WorkflowStage, notice?: string) => Promise<void> | void;
  onOpenOrderSpk?: (order: MockOrder) => void;
  currentRole?: string;
}

export const ShopFloorQrScannerModal: React.FC<ShopFloorQrScannerModalProps> = ({
  isOpen,
  onClose,
  orders,
  onAdvanceOrderStage,
  onOpenOrderSpk,
  currentRole = 'produksi',
}) => {
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [manualQuery, setManualQuery] = useState('');
  
  // Scanned order result state
  const [scannedOrder, setScannedOrder] = useState<MockOrder | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [isAdvancing, setIsAdvancing] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastScannedTextRef = useRef<string>('');
  const lastScanTimeRef = useRef<number>(0);

  // Sintesis audio BEEP konfirmasi pemindaian (Web Audio API murni)
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // 880 Hz (A5 pitch)
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.15);
    } catch (e) {}

    // Getar HP haptik 80ms
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(80); } catch (e) {}
    }
  };

  // Hentikan streaming kamera
  const stopCamera = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchEnabled(false);
  };

  // Nyalakan live video streaming
  const startCamera = async () => {
    stopCamera();
    setCameraError(null);

    try {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError('Kamera tidak didukung pada browser ini.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        startScanLoop();
      }
    } catch (err: any) {
      console.warn('[QR Scanner Camera Error]', err);
      setCameraError('Gagal mengakses kamera. Pastikan izin kamera aktif pada browser HP Anda.');
    }
  };

  // Toggle Senter HP (Flashlight)
  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const videoTrack = streamRef.current.getVideoTracks()[0];
    if (videoTrack) {
      try {
        const capabilities: any = videoTrack.getCapabilities?.() || {};
        if (capabilities.torch) {
          const nextState = !torchEnabled;
          await videoTrack.applyConstraints({
            advanced: [{ torch: nextState } as any],
          });
          setTorchEnabled(nextState);
        } else {
          alert('Lampu flash/senter tidak didukung oleh perangkat ini.');
        }
      } catch (err) {
        console.warn('Gagal mengubah torch:', err);
      }
    }
  };

  // Loop pemindaian frame demi frame dengan jsQR
  const startScanLoop = () => {
    const scanFrame = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          // Pindai hanya area tengah untuk performa 60 FPS maksimal
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (code && code.data) {
            const rawText = code.data.trim();
            const now = Date.now();

            // Hindari spam trigger jika QR sama dipindai dalam 2 detik
            if (rawText !== lastScannedTextRef.current || now - lastScanTimeRef.current > 2000) {
              lastScannedTextRef.current = rawText;
              lastScanTimeRef.current = now;
              handleCodeDetected(rawText);
            }
          }
        }
      }

      animationFrameRef.current = requestAnimationFrame(scanFrame);
    };

    animationFrameRef.current = requestAnimationFrame(scanFrame);
  };

  // Proses teks QR hasil scan
  const handleCodeDetected = (text: string) => {
    let targetKey = text;

    // Bersihkan prefix AL HIJAZ-SPK: / ALHIJAZ-SPK: / ARMEY-SPK:
    if (targetKey.startsWith('AL HIJAZ-SPK:')) {
      targetKey = targetKey.replace('AL HIJAZ-SPK:', '').trim();
    } else if (targetKey.startsWith('ALHIJAZ-SPK:')) {
      targetKey = targetKey.replace('ALHIJAZ-SPK:', '').trim();
    } else if (targetKey.startsWith('ARMEY-SPK:')) {
      targetKey = targetKey.replace('ARMEY-SPK:', '').trim();
    }
    // Jika format URL: https://www.alhijaz-management-system.com/track/ord-1234
    if (targetKey.includes('/track/')) {
      const parts = targetKey.split('/track/');
      if (parts[1]) targetKey = parts[1].split('?')[0].trim();
    }

    const cleanSearch = targetKey.toLowerCase().trim();

    // Cari di daftar orders
    const matched = orders.find((o) => {
      const oId = (o.id || '').toLowerCase().trim();
      const oSpk = (o.spkNumber || '').toLowerCase().trim();
      return oId === cleanSearch || oSpk === cleanSearch;
    });

    if (matched) {
      playBeep();
      setScannedOrder(matched);
      setActionSuccessMessage(null);
    }
  };

  // Cari manual via input
  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    handleCodeDetected(manualQuery.trim());
  };

  // Dapatkan tahap selanjutnya dari tahapan saat ini
  const getCurrentStageInfo = (status: string) => {
    const found = STAGE_SEQUENCE.find((s) => s.stage === status);
    return found || STAGE_SEQUENCE[0];
  };

  const getNextStageInfo = (currentStatus: string) => {
    const currentIdx = STAGE_SEQUENCE.findIndex((s) => s.stage === currentStatus);
    if (currentIdx >= 0 && currentIdx < STAGE_SEQUENCE.length - 1) {
      return STAGE_SEQUENCE[currentIdx + 1];
    }
    return null;
  };

  // Eksekusi estafet cepat ke tahap selanjutnya
  const handleFastAdvance = async () => {
    if (!scannedOrder) return;
    const next = getNextStageInfo(scannedOrder.productionStatus);
    if (!next) return;

    setIsAdvancing(true);
    try {
      await onAdvanceOrderStage(
        scannedOrder.id,
        next.stage,
        `Diupdate via Scan QR Shop-Floor oleh ${currentRole.toUpperCase()}`
      );

      // Perbarui tampilan lokal kartu
      setScannedOrder((prev) => prev ? ({ ...prev, productionStatus: next.stage } as MockOrder) : null);
      setActionSuccessMessage(`Berhasil dimajukan ke tahap: ${next.label}!`);
      playBeep();
    } catch (err) {
      console.error(err);
      alert('Gagal memperbarui status order.');
    } finally {
      setIsAdvancing(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setIsCameraActive(true);
      setScannedOrder(null);
      setActionSuccessMessage(null);
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode]);

  if (!isOpen) return null;

  const currentStage = scannedOrder ? getCurrentStageInfo(scannedOrder.productionStatus) : null;
  const nextStage = scannedOrder ? getNextStageInfo(scannedOrder.productionStatus) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        
        {/* HEADER MODAL */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-800/90 border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center ring-1 ring-indigo-500/30">
              <Scan className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                Shop-Floor QR Scanner
                <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  LIVE
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">Scan QR Code pada lembar SPK fisik untuk update instan</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/60 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* AREA KAMERA VIEWFINDER */}
        <div className="relative bg-black flex-1 min-h-[260px] max-h-[340px] flex items-center justify-center overflow-hidden">
          {isCameraActive && !cameraError ? (
            <>
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                autoPlay
                playsInline
                muted
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* OVERLAY VIEWFINDER RETICLE & LASER LINE */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6">
                <div className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-xl border-2 border-emerald-400/60 shadow-[0_0_20px_rgba(52,211,153,0.3)] flex items-center justify-center">
                  {/* Pojok Bracket Viewfinder */}
                  <div className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-emerald-400 rounded-tl" />
                  <div className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-emerald-400 rounded-tr" />
                  <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-emerald-400 rounded-bl" />
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-emerald-400 rounded-br" />

                  {/* Garis Laser Pemindai Animasi */}
                  <div className="absolute inset-x-2 h-0.5 bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_8px_#34d399] animate-[bounce_2s_infinite]" />

                  <span className="text-[10px] font-bold text-emerald-300/80 bg-slate-950/70 px-2 py-0.5 rounded-full backdrop-blur-sm">
                    Arahkan ke QR SPK
                  </span>
                </div>
              </div>

              {/* KONTROL KAMERA (FLASH & ROTASI) */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                <button
                  type="button"
                  onClick={toggleTorch}
                  title="Nyalakan Lampu Senter"
                  className={`p-2 rounded-xl backdrop-blur-md border transition-all cursor-pointer ${
                    torchEnabled 
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-lg shadow-amber-500/30' 
                      : 'bg-slate-900/80 text-white border-slate-700/80 hover:bg-slate-800'
                  }`}
                >
                  <Flashlight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setFacingMode((prev) => prev === 'environment' ? 'user' : 'environment')}
                  title="Balik Kamera Depan / Belakang"
                  className="p-2 rounded-xl bg-slate-900/80 text-white border border-slate-700/80 hover:bg-slate-800 backdrop-blur-md transition-all cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="p-6 text-center text-slate-400 flex flex-col items-center justify-center">
              <Camera className="h-10 w-10 text-slate-600 mb-2" />
              <p className="text-xs text-rose-400 font-medium">{cameraError || 'Kamera sedang dinonaktifkan'}</p>
              <button
                type="button"
                onClick={startCamera}
                className="mt-3 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500 cursor-pointer"
              >
                Coba Nyalakan Lagi
              </button>
            </div>
          )}
        </div>

        {/* HASIL DETEKSI ORDER / KARTU AKSI CEPAT */}
        <div className="p-4 bg-slate-900 flex-1 overflow-y-auto space-y-3">
          {scannedOrder ? (
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-3.5 space-y-3 shadow-lg animate-in slide-in-from-bottom-2 duration-200">
              {/* Header Kartu Order */}
              <div className="flex items-start justify-between gap-2 border-b border-slate-700/70 pb-2.5">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-black text-white text-sm">
                      {scannedOrder.spkNumber}
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase">
                      {scannedOrder.productType}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-200 mt-0.5">
                    {scannedOrder.customerName} {scannedOrder.organization ? `(${scannedOrder.organization})` : ''}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Volume: <b className="text-amber-400">{scannedOrder.totalQty || 1} pcs</b> • Deadline: <b className="text-rose-400">{scannedOrder.deadline}</b>
                  </p>
                </div>

                {/* Badge Status Saat Ini */}
                <div className="text-right shrink-0">
                  <span className="text-[9px] text-slate-400 block mb-0.5">Tahap Saat Ini:</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black text-white ${currentStage?.color || 'bg-slate-600'}`}>
                    {currentStage?.label || scannedOrder.productionStatus}
                  </span>
                </div>
              </div>

              {actionSuccessMessage && (
                <div className="bg-emerald-500/20 border border-emerald-500/40 rounded-lg p-2 text-xs text-emerald-300 font-bold flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{actionSuccessMessage}</span>
                </div>
              )}

              {/* TOMBOL AKSI 1-KLIK ESTAFET KE TAHAP BERIKUTNYA */}
              {nextStage ? (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Aksi Cepat Shop-Floor:
                  </span>
                  <button
                    type="button"
                    onClick={handleFastAdvance}
                    disabled={isAdvancing}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    {isAdvancing ? (
                      <span>Memproses...</span>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>MAJUKAN KE: {nextStage.label.toUpperCase()}</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="bg-slate-700/40 rounded-lg p-2 text-center text-xs text-emerald-400 font-bold">
                  ✅ Pesanan ini sudah berada di tahapan akhir produksi!
                </div>
              )}

              {/* TOMBOL DETAIL SPK */}
              {onOpenOrderSpk && (
                <div className="flex items-center gap-2 pt-1 border-t border-slate-700/60">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenOrderSpk(scannedOrder);
                      onClose();
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-700/70 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Lihat Spesifikasi SPK & Desain</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* INPUT MANUAL FALLBACK */
            <form onSubmit={handleManualSearch} className="space-y-2">
              <span className="text-[11px] text-slate-400 font-medium block">
                Atau cari/ketik nomor SPK manual:
              </span>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    value={manualQuery}
                    onChange={(e) => setManualQuery(e.target.value)}
                    placeholder="Contoh: SPK-2026-001..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cari SPK
                </button>
              </div>
            </form>
          )}
        </div>

      </div>
    </div>
  );
};
