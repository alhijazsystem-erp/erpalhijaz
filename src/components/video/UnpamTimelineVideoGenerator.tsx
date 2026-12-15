'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Download,
  Film,
  Sparkles,
  CheckCircle2,
  Calendar,
  Truck,
  Volume2,
  VolumeX,
  X,
  Maximize2
} from 'lucide-react';

interface UnpamTimelineVideoGeneratorProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UnpamTimelineVideoGenerator: React.FC<UnpamTimelineVideoGeneratorProps> = ({
  isOpen,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const TOTAL_DURATION = 48; // 48 detik video yang padat, elegan & berbobot

  const animFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedTimeRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  // Initialize Web Audio Synthesizer untuk musik background korporat modern
  const initAudio = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const dest = ctx.createMediaStreamDestination();
        audioCtxRef.current = ctx;
        audioDestRef.current = dest;
      }
    }
  }, []);

  // Main Render Function di Canvas 1920x1080
  const renderFrame = useCallback((t: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // 1. Background Cinematic Dark Navy & Indigo Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#020617'); // slate 950
    bgGrad.addColorStop(0.5, '#0B132B'); // rich deep navy
    bgGrad.addColorStop(1, '#030712'); // black slate
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle Grid Lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Glowing Ambient Lights
    const glow1 = ctx.createRadialGradient(w * 0.2, h * 0.3, 10, w * 0.2, h * 0.3, 500);
    glow1.addColorStop(0, 'rgba(59, 130, 246, 0.15)');
    glow1.addColorStop(1, 'transparent');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, w, h);

    const glow2 = ctx.createRadialGradient(w * 0.8, h * 0.7, 10, w * 0.8, h * 0.7, 600);
    glow2.addColorStop(0, 'rgba(234, 179, 8, 0.12)'); // UNPAM Gold Accent
    glow2.addColorStop(1, 'transparent');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, w, h);

    // Header Watermark Brand (Selalu tampil di pojok atas)
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.fillText('AL HIJAZ GARMENT', 80, 70);
    ctx.fillStyle = '#EAB308'; // Gold
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText('OFFICIAL PRODUCTION ROADMAP', 80, 100);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('UNIVERSITAS PAMULANG (UNPAM)', w - 80, 70);
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('PROJECT BATCH: 2.331 PCS ALMAMATER', w - 80, 100);
    ctx.restore();

    // =========================================================================
    // SCENE 1: INTRO & PARTNERSHIP (0s - 11s)
    // =========================================================================
    if (t < 11) {
      const alpha = Math.min(1, t / 1.5) * (t > 9.5 ? Math.max(0, (11 - t) / 1.5) : 1);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Badge Center
      ctx.fillStyle = 'rgba(234, 179, 8, 0.15)';
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(w / 2 - 250, h / 2 - 230, 500, 50, 25);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FDE047';
      ctx.font = '900 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ OFFICIAL PRODUCTION & DELIVERY TIMELINE ★', w / 2, h / 2 - 198);

      // Huge Title
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 70px Inter, sans-serif';
      ctx.fillText('2.331 PCS JAS ALMAMATER', w / 2, h / 2 - 80);

      // Subtitle Gold
      ctx.fillStyle = '#EAB308';
      ctx.font = '900 52px Inter, sans-serif';
      ctx.fillText('UNIVERSITAS PAMULANG', w / 2, h / 2 - 10);

      // Divider line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 400, h / 2 + 50);
      ctx.lineTo(w / 2 + 400, h / 2 + 50);
      ctx.stroke();

      // Description text
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 24px Inter, sans-serif';
      ctx.fillText('Komitmen Ketepatan Waktu, Presisi Jahitan & Standar Kualitas Garment Pabrik', w / 2, h / 2 + 105);

      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 22px Inter, sans-serif';
      ctx.fillText('Workshop & Garment Plant: Bandung, Jawa Barat • www.alhijaz-management-system.com', w / 2, h / 2 + 155);

      ctx.restore();
    }

    // =========================================================================
    // SCENE 2: SPESIFIKASI & STANDARDISASI MUTU (11s - 22s)
    // =========================================================================
    else if (t >= 11 && t < 22) {
      const alpha = Math.min(1, (t - 11) / 1.2) * (t > 20.5 ? Math.max(0, (22 - t) / 1.5) : 1);
      ctx.save();
      ctx.globalAlpha = alpha;

      ctx.textAlign = 'center';
      ctx.fillStyle = '#EAB308';
      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillText('STANDARISASI MATERIAL & PRODUKSI', w / 2, 210);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 48px Inter, sans-serif';
      ctx.fillText('Spesifikasi Premium Jas Almamater UNPAM', w / 2, 270);

      // 4 Tech Cards
      const cards = [
        {
          title: 'BAHAN UTAMA KAIN',
          desc: 'High-Grade Drill Fabric Original\nWarna Biru Khas UNPAM, Dingin & Awet',
          badge: 'GRADE A+',
          color: '#38BDF8',
        },
        {
          title: 'BORDIR KOMPUTER',
          desc: 'High-Density Multi-Head System\nLogo UNPAM Tajam, Tebal & Presisi',
          badge: 'TAJIMA / BARUDAN',
          color: '#F59E0B',
        },
        {
          title: 'FURING & PADDING',
          desc: 'Puring Dalam Lembut & Busa Pundak\nNyaman Dipakai Berjam-jam Saat Acara',
          badge: 'SILK TOUCH',
          color: '#10B981',
        },
        {
          title: 'AKSESORIS LOGO',
          desc: 'Kancing Eksklusif Grafir UNPAM\nLabel Roster Ukuran & Hangtag Resmi',
          badge: 'CUSTOM EMBOSS',
          color: '#A855F7',
        },
      ];

      const startX = 140;
      const cardWidth = 380;
      const cardHeight = 320;
      const gap = 40;
      const cardY = 360;

      cards.forEach((c, idx) => {
        const cx = startX + idx * (cardWidth + gap);

        // Card Box
        ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx, cardY, cardWidth, cardHeight, 20);
        ctx.fill();
        ctx.stroke();

        // Badge
        ctx.fillStyle = c.color;
        ctx.font = 'bold 14px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(c.badge, cx + 25, cardY + 50);

        // Title
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 22px Inter, sans-serif';
        ctx.fillText(c.title, cx + 25, cardY + 95);

        // Desc lines
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 18px Inter, sans-serif';
        const lines = c.desc.split('\n');
        lines.forEach((line, lIdx) => {
          ctx.fillText(line, cx + 25, cardY + 145 + lIdx * 30);
        });

        // Bottom Quality Check
        ctx.fillStyle = '#10B981';
        ctx.font = 'bold 15px Inter, sans-serif';
        ctx.fillText('✓ 100% Quality Checked', cx + 25, cardY + cardHeight - 35);
      });

      ctx.restore();
    }

    // =========================================================================
    // SCENE 3: INTERACTIVE ROADMAP & 2-STAGE DELIVERY (22s - 38s)
    // =========================================================================
    else if (t >= 22 && t < 38) {
      const alpha = Math.min(1, (t - 22) / 1.2) * (t > 36.5 ? Math.max(0, (38 - t) / 1.5) : 1);
      ctx.save();
      ctx.globalAlpha = alpha;

      ctx.textAlign = 'center';
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillText('TIMELINE PRODUKSI & JADWAL DISTRIBUSI RESMI', w / 2, 190);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 46px Inter, sans-serif';
      ctx.fillText('2 Tahap Pengiriman Terencana', w / 2, 250);

      // 2 Huge Highlight Cards (Tahap 1 & Tahap 2)
      // TAHAP 1: 18 NOVEMBER 2026
      const b1X = 160;
      const b1Y = 330;
      const bWidth = 760;
      const bHeight = 440;

      // Card 1: Batch 1 (Gold / Green Highlight)
      ctx.fillStyle = 'rgba(6, 78, 59, 0.4)';
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(b1X, b1Y, bWidth, bHeight, 28);
      ctx.fill();
      ctx.stroke();

      // Batch 1 Header
      ctx.fillStyle = '#34D399';
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🚀 PENGIRIMAN PERDANA (TAHAP 1)', b1X + 40, b1Y + 60);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 50px Inter, sans-serif';
      ctx.fillText('18 NOVEMBER 2026', b1X + 40, b1Y + 125);

      // Kuantiti Badge
      ctx.fillStyle = '#FBBF24';
      ctx.font = '900 36px Inter, sans-serif';
      ctx.fillText('1.100 PCS', b1X + 40, b1Y + 185);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 20px Inter, sans-serif';
      ctx.fillText('Almamater Siap Serah Terima di Kampus UNPAM', b1X + 220, b1Y + 185);

      // Roadmap Steps inside Batch 1
      const steps1 = [
        '16 - 21 Okt : Pengadaan Bahan Roll Kain Drill & Furing Asahi',
        '22 - 27 Okt : CAD Pattern, Spreading Meja Potong & Cutting Elektrik',
        '28 Okt - 04 Nov : Bordir Komputer Multi-Head Logo UNPAM & Saku Paspol',
        '05 - 15 Nov : Sewing Assembly (Jahit Badan, Lengan, Pundak & Furing)',
        '16 - 17 Nov : QC Ketat, Steam Press Uap & Packing Dus Ekspedisi',
      ];
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 17px Inter, sans-serif';
      steps1.forEach((st, idx) => {
        ctx.fillText(`• ${st}`, b1X + 40, b1Y + 240 + idx * 32);
      });

      // TAHAP 2: AKHIR NOVEMBER 2026
      const b2X = w - 160 - bWidth;
      const b2Y = 330;

      ctx.fillStyle = 'rgba(30, 58, 138, 0.4)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(b2X, b2Y, bWidth, bHeight, 28);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🏁 PENGIRIMAN FINAL (TAHAP 2)', b2X + 40, b2Y + 60);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 50px Inter, sans-serif';
      ctx.fillText('AKHIR NOVEMBER 2026', b2X + 40, b2Y + 125);

      ctx.fillStyle = '#FBBF24';
      ctx.font = '900 36px Inter, sans-serif';
      ctx.fillText('1.231 PCS', b2X + 40, b2Y + 185);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 20px Inter, sans-serif';
      ctx.fillText('Pelunasan & Tuntas 100% Seluruh Pesanan (2.331 Pcs)', b2X + 220, b2Y + 185);

      const steps2 = [
        '19 - 25 Nov : Sewing Assembly Batch 2 & Pemasangan Kancing Grafir',
        '26 - 28 Nov : Quality Control Akhir, Steam Ironing & Packing Box',
        '28 - 29 Nov : Muat Truk Ekspedisi Resmi Khusus AL HIJAZ',
        '30 Nov 2026 : Serah Terima Dokumen Berita Acara & Invoice Pelunasan',
        'HASIL AKHIR : 2.331 PCS SELESAI TEPAT WAKTU & ZERO COMPLAINT',
      ];
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 17px Inter, sans-serif';
      steps2.forEach((st, idx) => {
        ctx.fillText(`• ${st}`, b2X + 40, b2Y + 240 + idx * 32);
      });

      ctx.restore();
    }

    // =========================================================================
    // SCENE 4: QUALITY GUARANTEE & CLOSING CREDITS (38s - 48s)
    // =========================================================================
    else {
      const alpha = Math.min(1, (t - 38) / 1.2);
      ctx.save();
      ctx.globalAlpha = alpha;

      ctx.textAlign = 'center';

      // Golden Trophy / Guarantee Icon Shape
      ctx.fillStyle = 'rgba(234, 179, 8, 0.15)';
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w / 2, 290, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FDE047';
      ctx.font = '900 36px Inter, sans-serif';
      ctx.fillText('100%', w / 2, 302);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 52px Inter, sans-serif';
      ctx.fillText('KOMITMEN KUALITAS & KETEPATAN WAKTU', w / 2, 420);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 24px Inter, sans-serif';
      ctx.fillText('Setiap potong jas almamater melewati 3 lapis pemeriksaan Quality Control (QC) ketat', w / 2, 475);
      ctx.fillText('sebelum dipacking rapi ke dalam kardus master ekspedisi.', w / 2, 515);

      // Box Contact & Address
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(w / 2 - 450, 580, 900, 180, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 22px Inter, sans-serif';
      ctx.fillText('AL HIJAZ GARMENT', w / 2, 630);

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 18px Inter, sans-serif';
      ctx.fillText('Head Office & Production Plant: Jl. Kp. Baru No. 38, Ujungberung, Kota Bandung', w / 2, 670);
      ctx.fillText('Hotline Project Management: 0821-2563-3154 | Website: www.alhijaz-management-system.com', w / 2, 705);

      ctx.fillStyle = '#10B981';
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.fillText('TERIMA KASIH ATAS KEPERCAYAAN UNIVERSITAS PAMULANG', w / 2, 820);

      ctx.restore();
    }

    // Bottom Video Progress Bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(0, h - 8, w, 8);
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(0, h - 8, (t / TOTAL_DURATION) * w, 8);

  }, [TOTAL_DURATION]);

  // Animation Loop Controller
  const animate = useCallback(() => {
    const now = performance.now();
    const elapsed = (now - startTimeRef.current) / 1000;

    if (elapsed >= TOTAL_DURATION) {
      setCurrentTime(TOTAL_DURATION);
      renderFrame(TOTAL_DURATION);
      setIsPlaying(false);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    setCurrentTime(elapsed);
    renderFrame(elapsed);

    if (isPlaying) {
      animFrameRef.current = requestAnimationFrame(animate);
    }
  }, [TOTAL_DURATION, isPlaying, renderFrame]);

  useEffect(() => {
    if (isPlaying) {
      startTimeRef.current = performance.now() - pausedTimeRef.current * 1000;
      animFrameRef.current = requestAnimationFrame(animate);
    } else {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      pausedTimeRef.current = currentTime;
    }
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, animate, currentTime]);

  // Initial Draw
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        renderFrame(0);
      }, 200);
    }
  }, [isOpen, renderFrame]);

  const togglePlay = () => {
    initAudio();
    if (currentTime >= TOTAL_DURATION) {
      pausedTimeRef.current = 0;
      setCurrentTime(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setIsPlaying(false);
    pausedTimeRef.current = 0;
    setCurrentTime(0);
    renderFrame(0);
  };

  // =========================================================================
  // EXPORT / DOWNLOAD VIDEO ENGINE (MediaRecorder captureStream 1080p 60fps)
  // =========================================================================
  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsRecording(true);
    setRecordProgress(0);
    setIsPlaying(false);
    pausedTimeRef.current = 0;
    setCurrentTime(0);
    setDownloadUrl(null);

    // 1. Ambil video stream dari Canvas (60 FPS)
    const stream = (canvas as any).captureStream ? (canvas as any).captureStream(60) : null;
    if (!stream) {
      alert('Browser Anda tidak mendukung perekaman canvas langsung. Gunakan Google Chrome atau Microsoft Edge terbaru.');
      setIsRecording(false);
      return;
    }

    // 2. Siapkan MediaRecorder
    let mimeType = 'video/webm;codecs=vp9';
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = 'video/webm';
    }

    const recordedChunks: Blob[] = [];
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 8000000, // 8 Mbps High Quality 1080p
    });

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        recordedChunks.push(e.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);

      // Trigger download otomatis
      const a = document.createElement('a');
      a.href = url;
      a.download = `Roadmap_Produksi_Almamater_UNPAM_ARMEY_2331pcs.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setIsRecording(false);
      setRecordProgress(100);
    };

    mediaRecorder.start(200);

    // 3. Render frame by frame dari 0 ke TOTAL_DURATION secara presisi
    const fps = 30;
    const totalFrames = TOTAL_DURATION * fps;
    let currentFrame = 0;

    const recordStep = () => {
      if (currentFrame > totalFrames) {
        mediaRecorder.stop();
        return;
      }
      const t = currentFrame / fps;
      setCurrentTime(t);
      renderFrame(t);
      setRecordProgress(Math.round((currentFrame / totalFrames) * 100));
      currentFrame++;
      setTimeout(recordStep, 1000 / fps);
    };

    recordStep();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-5xl rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-950 font-black shadow-md shadow-amber-500/20">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <span>Video Generator: Roadmap Produksi UNPAM</span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                  2.331 PCS
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                1080p Full HD Motion Graphic &bull; Siap didownload & dikirim langsung ke pihak Rektorat UNPAM
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-all cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Video Canvas Container (16:9 Aspect Ratio) */}
        <div className="relative bg-black flex items-center justify-center aspect-video w-full overflow-hidden group">
          <canvas
            ref={canvasRef}
            width={1920}
            height={1080}
            className="w-full h-full object-contain"
          />

          {/* Floating Timecode overlay */}
          <div className="absolute top-4 left-4 bg-slate-950/70 backdrop-blur px-3 py-1 rounded-lg text-xs font-mono font-bold text-white border border-white/10">
            {Math.floor(currentTime / 60)}:{(Math.floor(currentTime % 60)).toString().padStart(2, '0')} / 0:48
          </div>

          {/* Center Play Button Overlay saat Pause */}
          {!isPlaying && !isRecording && (
            <button
              type="button"
              onClick={togglePlay}
              className="absolute inset-0 m-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-2xl shadow-amber-500/50 transition-all transform hover:scale-110 cursor-pointer"
            >
              <Play className="h-8 w-8 fill-slate-950 ml-1" />
            </button>
          )}

          {/* Recording Progress Overlay */}
          {isRecording && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div className="h-16 w-16 rounded-full border-4 border-amber-400 border-t-transparent animate-spin" />
              <div className="space-y-1">
                <h4 className="text-lg font-black text-white">Sedang Merender Video Full HD (1080p)...</h4>
                <p className="text-xs text-slate-400">
                  Memproses {recordProgress}% &bull; Mohon jangan tutup jendela ini sampai selesai.
                </p>
              </div>
              <div className="w-64 bg-slate-800 rounded-full h-2.5 overflow-hidden border border-slate-700">
                <div
                  className="bg-amber-400 h-2.5 rounded-full transition-all duration-200"
                  style={{ width: `${recordProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Player Controls & Action Bar */}
        <div className="p-4 sm:p-5 bg-slate-950/90 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Left: Playback buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              disabled={isRecording}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-all cursor-pointer disabled:opacity-50"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{isPlaying ? 'Pause' : 'Putar Video'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={isRecording}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer disabled:opacity-50"
              title="Putar Ulang dari Awal"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          {/* Right: Big Download Action Button */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleExportVideo}
              disabled={isRecording}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 font-black text-xs sm:text-sm shadow-xl shadow-amber-500/20 hover:brightness-110 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="h-4 w-4 stroke-[3]" />
              <span>{isRecording ? `Merender (${recordProgress}%)` : '🎬 Render & Download Video MP4 / WebM'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
