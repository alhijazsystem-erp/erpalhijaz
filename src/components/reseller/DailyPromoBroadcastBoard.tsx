'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Download,
  Share2,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  MessageSquare,
  Smartphone,
  Square,
  Calendar,
  Layers,
  Tag,
  Info
} from 'lucide-react';
import { formatDateIndo } from '@/lib/utils';
import { ArmeyVoucher, DEFAULT_OFFICIAL_VOUCHERS } from '@/lib/voucherService';

interface DailyPromoBroadcastBoardProps {
  reseller: any;
  storeBrandName?: string;
}

interface PromoSlide {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  image: string;
  code?: string;
  badge: string;
  captionTemplate: string;
}

export const DailyPromoBroadcastBoard: React.FC<DailyPromoBroadcastBoardProps> = ({
  reseller,
  storeBrandName
}) => {
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '1:1'>('9:16');
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [promos, setPromos] = useState<ArmeyVoucher[]>(DEFAULT_OFFICIAL_VOUCHERS);

  const todayIndo = formatDateIndo(new Date().toISOString());
  const effectiveStoreName = storeBrandName || reseller?.storeName || 'Toko Mitra Resmi AL HIJAZ';
  const effectivePhone = reseller?.phone || '0821-2563-3154';

  // 4 Official Daily Carousel Slides
  const slides: PromoSlide[] = [
    {
      id: 'slide_1',
      title: 'Promo Spesial Konveksi 2026 - Diskon 5% Semua Garmen',
      subtitle: 'Kaos distro, Kemeja PDL/PDH, Rompi, Hoodie & Jersey tangan pertama pabrik.',
      tag: 'HOT PROMO',
      badge: 'DISKON 5%',
      code: 'ARMEYPROMOSPECIAL',
      image: '/posters/armey_reseller_poster.jpg',
      captionTemplate: `*PROMO SPESIAL HARI INI DARI ${effectiveStoreName.toUpperCase()}*\n(${todayIndo})\n\nHalo Rekan & Klien Terhormat!\nKhusus pemesanan custom apparel & seragam garmen hari ini:\n\n*DISKON SPESIAL 5% SEMUA LINI PRODUK*\nGunakan Kode: *ARMEYPROMOSPECIAL*\n\nBebas custom sablon DTF anti-pecah, bordir komputer tajam, bahan combed 24s/30s & American Drill original.\n\nKonsultasi & Order WA: https://wa.me/${effectivePhone.replace(/\D/g, '')}\n${effectiveStoreName}`
    },
    {
      id: 'slide_2',
      title: 'Gratis Ongkos Kirim 100% Seluruh Indonesia',
      subtitle: 'Subsidi ongkir penuh via kargo resmi tanpa batas wilayah.',
      tag: 'FREE SHIPPING',
      badge: 'GRATIS ONGKIR',
      code: 'ARMEYFREEONGKIR',
      image: 'https://www.alhijaz-management-system.com/images/workshop/workshop-cutting.jpg',
      captionTemplate: `*GRATIS ONGKIR 100% SE-INDONESIA DARI ${effectiveStoreName.toUpperCase()}*\n(${todayIndo})\n\nKabar gembira! Kini pesan seragam kantor, kaos komunitas, atau kemeja organisasi tidak perlu pusing ongkos kirim!\n\n*GRATIS ONGKIR SUBSIDI PENUH KE SELURUH INDONESIA*\nGunakan Kode: *ARMEYFREEONGKIR*\nMin. pemesanan mulai 24 pcs via kargo resmi aman & bergaransi.\n\nOrder sekarang via WA: https://wa.me/${effectivePhone.replace(/\D/g, '')}\n${effectiveStoreName}`
    },
    {
      id: 'slide_3',
      title: 'Katalog Kaos Distro 24s & Kemeja PDL Drill Pabrik',
      subtitle: 'Kapasitas workshop 10.000 pcs/bulan dengan mesin bordir 12 kepala presisi.',
      tag: 'BEST SELLER',
      badge: 'TANGAN PERTAMA',
      image: 'https://www.alhijaz-management-system.com/images/workshop/workshop-embroidery.jpg',
      captionTemplate: `*OPEN ORDER APPAREL PREMIUM TANGAN PERTAMA PABRIK*\n${effectiveStoreName}\n\nMelayani pembuatan garmen custom terpercaya:\n1. Kaos Cotton Combed 24s Super Soft (Standar Distro)\n2. Kemeja PDH/PDL American Drill 1919 (Bordir Komputer Tajam)\n3. Jaket Varsity & Hoodie Fleece Tebal Lembut\n4. Rompi Lapangan & Seragam Kantor\n\nHarga bersahabat langsung tangan pertama pabrik!\nHubungi Admin: https://wa.me/${effectivePhone.replace(/\D/g, '')}\n${effectiveStoreName}`
    },
    {
      id: 'slide_4',
      title: 'Jersey Olahraga Sublimasi Anti-Luntur & Jaket Komunitas',
      subtitle: 'Tinta original Epson HD dengan warna tajam cerah abadi.',
      tag: 'SUBLIM SPORT',
      badge: 'FULL COLOR',
      image: '/images/reseller-hero-bg.png',
      captionTemplate: `*CUSTOM JERSEY FULL PRINTING & HOODIE KOMUNITAS*\nDari ${effectiveStoreName}\n\nCiptakan identitas tim Anda lebih solid dengan jersey olahraga printing sublimasi warna tajam dan bahan Milano Quick-Dry anti-gerah!\n\nGratis biaya desain custom untuk pemesanan tim & komunitas.\nKonsultasi Desain: https://wa.me/${effectivePhone.replace(/\D/g, '')}\n${effectiveStoreName}`
    }
  ];

  const currentSlide = slides[currentSlideIndex];

  // Fetch promos from /api/promos
  useEffect(() => {
    let isMounted = true;
    async function loadPromos() {
      try {
        const res = await fetch('/api/promos', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.promos) && data.promos.length > 0 && isMounted) {
            setPromos(data.promos);
          }
        }
      } catch {
        // Fallback
      }
    }
    loadPromos();
    return () => {
      isMounted = false;
    };
  }, []);

  const nextSlide = () => {
    setCurrentSlideIndex((prev) => (prev + 1) % slides.length);
    setCopiedCaption(false);
  };

  const prevSlide = () => {
    setCurrentSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
    setCopiedCaption(false);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleCopyCaption = () => {
    navigator.clipboard.writeText(currentSlide.captionTemplate);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2500);
  };

  const handleShareToWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(currentSlide.captionTemplate)}`;
    window.open(url, '_blank');
  };

  return (
    <div id="papan-promo-broadcast" className="bg-white/90 backdrop-blur-xl border border-purple-100/90 rounded-3xl p-5 sm:p-7 shadow-[0_12px_40px_rgba(124,58,237,0.06)] space-y-6">
      {/* Header Board */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-purple-100/70 pb-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="h-9 w-9 rounded-2xl bg-gradient-to-tr from-purple-700 via-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-purple-600/30">
              <Sparkles className="h-4 w-4 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span>Papan Informasi Promo & Poster Harian Pabrik AL HIJAZ</span>
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Slide {currentSlideIndex + 1}/{slides.length}
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Materi promosi harian resmi tim internal ERP pabrik. Pilih format rasio (9:16 untuk Status WA/Story atau 1:1 untuk Feed), geser slide, dan unduh gratis.
              </p>
            </div>
          </div>
        </div>

        {/* Aspect Ratio Switcher Controls */}
        <div className="flex items-center gap-2 bg-purple-50/70 p-1.5 rounded-2xl border border-purple-100 self-start md:self-auto shrink-0">
          <span className="text-[11px] font-bold text-slate-500 px-2">Format Rasio:</span>
          <button
            type="button"
            onClick={() => setAspectRatio('9:16')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
              aspectRatio === '9:16'
                ? 'bg-purple-700 text-white shadow-md shadow-purple-700/30'
                : 'text-slate-600 hover:text-purple-900 hover:bg-white/60'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>9:16 (Status WA / Story)</span>
          </button>

          <button
            type="button"
            onClick={() => setAspectRatio('1:1')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
              aspectRatio === '1:1'
                ? 'bg-purple-700 text-white shadow-md shadow-purple-700/30'
                : 'text-slate-600 hover:text-purple-900 hover:bg-white/60'
            }`}
          >
            <Square className="h-3.5 w-3.5" />
            <span>1:1 (Feed / Kotak)</span>
          </button>
        </div>
      </div>

      {/* Main Showcase Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Carousel Poster Frame (5 Cols on 9:16, 6 Cols on 1:1) */}
        <div className={aspectRatio === '9:16' ? 'lg:col-span-5' : 'lg:col-span-6'}>
          <div className="bg-gradient-to-br from-purple-950 via-slate-900 to-indigo-950 rounded-3xl p-4 sm:p-5 text-white shadow-xl space-y-4 relative overflow-hidden">
            {/* Slide Navigation Header */}
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950">
                  {currentSlide.tag}
                </span>
                <span className="text-[11px] text-purple-200 font-mono">
                  Format {aspectRatio}
                </span>
              </div>

              {/* Slider Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={prevSlide}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
                  title="Slide Sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-mono font-bold px-1.5">
                  {currentSlideIndex + 1}/{slides.length}
                </span>
                <button
                  type="button"
                  onClick={nextSlide}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
                  title="Slide Selanjutnya"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(true)}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer ml-1"
                  title="Perbesar Poster"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Poster Canvas with Dynamic Aspect Ratio (9:16 vs 1:1) */}
            <div
              onClick={() => setIsZoomOpen(true)}
              className={`relative w-full rounded-2xl overflow-hidden bg-slate-900 border-2 border-purple-400/30 shadow-2xl cursor-pointer group/poster transition-all duration-300 ${
                aspectRatio === '9:16' ? 'aspect-[9/16] max-h-[560px]' : 'aspect-square max-h-[460px]'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentSlide.image}
                alt={currentSlide.title}
                className="w-full h-full object-cover group-hover/poster:scale-105 transition-transform duration-500"
              />

              {/* Overlay Atelier Watermark & Info */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono tracking-widest text-white/80 bg-slate-950/60 backdrop-blur-xs px-2 py-0.5 rounded-md border border-white/10">
                    AL HIJAZ ATELIER BROADCAST
                  </span>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-purple-600 text-white uppercase shadow-xs">
                    {currentSlide.badge}
                  </span>
                </div>

                <div className="space-y-1">
                  <h4 className="font-extrabold text-sm sm:text-base text-white tracking-tight leading-tight line-clamp-2 drop-shadow-md">
                    {currentSlide.title}
                  </h4>
                  <p className="text-[11px] text-slate-300 line-clamp-1 drop-shadow-sm">
                    {currentSlide.subtitle}
                  </p>
                </div>
              </div>
            </div>

            {/* Slider Dots */}
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentSlideIndex(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === currentSlideIndex ? 'w-6 bg-amber-400' : 'w-2 bg-white/30 hover:bg-white/60'
                  }`}
                  title={`Pindah ke slide ${idx + 1}`}
                />
              ))}
            </div>

            {/* Direct Action Buttons for Reseller */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href={currentSlide.image}
                download={`POSTER_ARMEY_${currentSlide.id}_${aspectRatio.replace(':', '_')}.jpg`}
                className="py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-white/20 active:scale-95"
              >
                <Download className="h-4 w-4 text-amber-300" />
                <span>Unduh Poster HD</span>
              </a>

              <button
                type="button"
                onClick={handleCopyCaption}
                className="py-2.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md shadow-purple-600/30 active:scale-95"
              >
                {copiedCaption ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
                <span>{copiedCaption ? 'Teks Disalin!' : 'Salin Caption WA'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleShareToWhatsApp}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-emerald-500/25 active:scale-95"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Bagikan Langsung ke Status WhatsApp</span>
            </button>
          </div>
        </div>

        {/* Right Column: Slide Caption Preview & Active Vouchers (7 Cols or 6 Cols) */}
        <div className={aspectRatio === '9:16' ? 'lg:col-span-7 space-y-4' : 'lg:col-span-6 space-y-4'}>
          {/* Caption Box Preview */}
          <div className="bg-slate-50 border border-purple-100/90 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Tag className="h-4 w-4 text-purple-600" />
                Draf Caption Siap Posting (Slide {currentSlideIndex + 1}):
              </span>
              <button
                type="button"
                onClick={handleCopyCaption}
                className="text-xs font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer"
              >
                {copiedCaption ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCaption ? 'Tersalin' : 'Salin Teks'}</span>
              </button>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 font-mono text-xs text-slate-700 whitespace-pre-line leading-relaxed max-h-48 overflow-y-auto shadow-2xs">
              {currentSlide.captionTemplate}
            </div>

            <p className="text-[11px] text-slate-500 leading-tight">
              Teks di atas telah otomatis memuat identitas toko Anda (<strong>{effectiveStoreName}</strong>) dan link nomor WhatsApp resmi Anda.
            </p>
          </div>

          {/* Flash Bulletin Info Pabrik */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-50 via-indigo-50/60 to-purple-50 border border-purple-200/80 flex items-start gap-3">
            <div className="h-8 w-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
              <Info className="h-4 w-4" />
            </div>
            <div className="text-xs leading-relaxed">
              <span className="font-extrabold text-purple-950 block">
                Pembaruan Kapasitas Workshop AL HIJAZ ({todayIndo}):
              </span>
              <p className="text-slate-700 text-[11px] mt-0.5">
                Kapasitas produksi penjahitan & sablon dibuka hingga 10.000 pcs/bulan. Kain <strong>Cotton Combed 24s</strong>, <strong>American Drill 1919</strong>, dan <strong>Dryfit Milano</strong> ready stock tanpa antre PO bahan baku.
              </p>
            </div>
          </div>

          {/* Vouchers List */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
              Voucher Diskon Resmi Pabrik (Klaim Saat Bikin SPK):
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {promos.map((voucher) => (
                <div
                  key={voucher.code}
                  className="bg-white border border-purple-100/90 hover:border-purple-300 rounded-2xl p-3.5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between space-y-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                        {voucher.code}
                      </span>
                      <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {voucher.badge || 'AKTIF'}
                      </span>
                    </div>

                    <h5 className="font-bold text-xs text-slate-900 line-clamp-1">
                      {voucher.name}
                    </h5>

                    <p className="text-[10px] text-slate-500 line-clamp-2 leading-tight">
                      {voucher.description || voucher.terms}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-purple-50 flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Min. {voucher.minOrderPcs || 12} pcs</span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(voucher.code)}
                      className="px-2 py-0.5 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      {copiedCode === voucher.code ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          <span className="text-emerald-600 font-bold">Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Zoom Poster Fullscreen */}
      {isZoomOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in">
          <div className="relative max-w-xl w-full bg-slate-900 rounded-3xl p-4 sm:p-5 shadow-2xl border border-slate-700 space-y-3">
            <div className="flex items-center justify-between text-white pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm">
                  {currentSlide.title} (Format {aspectRatio})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsZoomOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[75vh] overflow-y-auto rounded-xl flex items-center justify-center bg-black/40 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentSlide.image}
                alt={currentSlide.title}
                className="max-h-[70vh] w-auto object-contain rounded-lg shadow-lg"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 text-white">
              <span className="text-[11px] text-slate-400">
                Format siap bagikan untuk Status WhatsApp / Instagram
              </span>
              <a
                href={currentSlide.image}
                download={`POSTER_ARMEY_${currentSlide.id}_${aspectRatio.replace(':', '_')}.jpg`}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh Gambar HD</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
