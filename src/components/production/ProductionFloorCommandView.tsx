'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { 
  Shirt, 
  Scissors, 
  Layers, 
  Users, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Search, 
  Plus, 
  Edit3, 
  Pencil,
  Trash2, 
  Send, 
  Wallet, 
  ExternalLink, 
  X, 
  ChevronRight, 
  ChevronUp,
  ChevronDown,
  Tag, 
  Package, 
  FileText,
  Filter,
  Check,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Table,
  CheckCheck,
  Play,
  RotateCw,
  Share2,
  Sliders,
  DollarSign,
  ArrowRightLeft,
  Flame,
  LayoutGrid,
  Coins,
  HandCoins,
  Undo2,
  Eye,
  Image as ImageIcon,
  Maximize2,
  Tv
} from 'lucide-react';
import { WorkshopLiveTvBoard } from '@/components/production/WorkshopLiveTvBoard';
import { 
  ProductionJobAllocation, 
  ProductionFloorStage, 
  ProductionWorkstation,
  PRODUCTION_STAGES_CONFIG, 
  DEFAULT_WORKSTATIONS,
  getProductionWorkstations,
  saveProductionWorkstation,
  updateProductionWorkstation,
  deleteProductionWorkstation,
  getProductionJobAllocations, 
  saveProductionJobAllocation, 
  deleteProductionJobAllocation, 
  toggleJobAllocationStatus, 
  clearAllProductionJobAllocations,
  activateJobOnMachine,
  changeJobQueueOrder,
  transferJobToAnotherWorkstation,
  disburseWorkstationSabtuanWages,
  calculateWorkstationLoad,
  formatIndoDayDate,
  formatOrderSizeBreakdown,
  getOrderSizesList,
  parseSizeToken,
  parseSizeBreakdownList,
  calculateParsedTotalQty,
  isSizeSelectedInBreakdown,
  handleSizeChipToggle,
  processPartialJobCompletion,
  reopenJobAllocation,
  createWorkerWhatsAppAssignmentMessage,
  syncProductionFloorFromServer,
  isBoronganEmployeeWorker,
} from '@/lib/productionFloorService';
import { formatRupiah } from '@/lib/utils';
import { getOfficialEmployees, ArmeyOfficialEmployee, syncOfficialEmployeesFromServer } from '@/lib/officialEmployeesData';
import { getSaturdayOfWeek, formatSaturdayDisplay } from '@/lib/boronganPieceRateService';
import { createFinancialTransaction } from '@/actions/finance';

/**
 * Komponen Mockup Otomatis Latar Putih:
 * 1. Menjamin gambar PNG transparan selalu memiliki latar belakang putih bersih (#ffffff).
 * 2. Secara cerdas memeriksa apakah gambar memiliki latar belakang hitam pekat (melalui canvas flood-fill dari 4 sudut),
 *    dan jika terdeteksi hitam, secara otomatis mengubah seluruh area latar belakang luar menjadi putih bersih (#ffffff).
 */
export const AutoWhiteMockupImage: React.FC<{
  src: string;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent<HTMLImageElement>) => void;
  title?: string;
}> = ({ src, alt = 'Mockup Pakaian', className = '', style, onClick, title }) => {
  const [cleanSrc, setCleanSrc] = useState<string>(src);

  useEffect(() => {
    setCleanSrc(src);
    if (!src) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) return;

        // Skala canvas maks 1200px agar pemrosesan instan (< 10ms)
        const maxDim = 1200;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const cw = Math.round(w * scale);
        const ch = Math.round(h * scale);

        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, cw, ch);
        const imgData = ctx.getImageData(0, 0, cw, ch);
        const data = imgData.data;

        // Periksa 4 sudut gambar: (0,0), (cw-1,0), (0,ch-1), (cw-1,ch-1)
        const checkCorner = (x: number, y: number) => {
          const idx = (y * cw + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const a = data[idx + 3];
          return a > 180 && r < 40 && g < 40 && b < 40;
        };

        const blackCorners = [
          checkCorner(0, 0),
          checkCorner(cw - 1, 0),
          checkCorner(0, ch - 1),
          checkCorner(cw - 1, ch - 1)
        ].filter(Boolean).length;

        // Jika 3 atau 4 sudut berwarna hitam, ubah latar belakang hitam menjadi putih bersih
        if (blackCorners >= 3) {
          const visited = new Uint8Array(cw * ch);
          const queue: number[] = [];

          const pushCoord = (x: number, y: number) => {
            const p = y * cw + x;
            if (!visited[p]) {
              visited[p] = 1;
              queue.push(x, y);
            }
          };

          pushCoord(0, 0);
          pushCoord(cw - 1, 0);
          pushCoord(0, ch - 1);
          pushCoord(cw - 1, ch - 1);

          let head = 0;
          while (head < queue.length) {
            const cx = queue[head++];
            const cy = queue[head++];
            const pIdx = (cy * cw + cx) * 4;

            const r = data[pIdx];
            const g = data[pIdx + 1];
            const b = data[pIdx + 2];
            const a = data[pIdx + 3];

            if (a > 10 && r < 50 && g < 50 && b < 50) {
              data[pIdx] = 255;
              data[pIdx + 1] = 255;
              data[pIdx + 2] = 255;
              data[pIdx + 3] = 255;

              if (cx > 0) pushCoord(cx - 1, cy);
              if (cx < cw - 1) pushCoord(cx + 1, cy);
              if (cy > 0) pushCoord(cx, cy - 1);
              if (cy < ch - 1) pushCoord(cx, cy + 1);
            }
          }

          ctx.putImageData(imgData, 0, 0);
          setCleanSrc(canvas.toDataURL('image/png'));
        }
      } catch (err) {
        // Fallback anggun jika ada restriksi CORS
      }
    };
    img.src = src;
  }, [src]);

  return (
    <img
      src={cleanSrc}
      alt={alt}
      title={title}
      onClick={onClick}
      className={`${className} bg-white`}
      style={{ backgroundColor: '#ffffff', ...style }}
    />
  );
};

/**
 * ORNAMEN KHUSUS MEJA PRODUKSI WORKSHOP AL HIJAZ GARMENT:
 * 1. BIKIN POLA -> Kertas Pola Pakaian Utuh + Penggaris Siku L + Garis Kerung/Arah Serat
 * 2. CUTTING / POTONG -> Gunting Potong Garmen Besar Memotong Lapisan Kain Gelaran
 * 3. JAHIT -> Mesin Jahit Industri Konveksi (Needle, Balance Wheel, Presser Foot)
 * 4. BORDIR -> Pemidangan Bordir Bulat (Embroidery Hoop) + Sulaman Bintang Komputer
 * 5. SABLON -> Rakel Sablon & Frame Silk Screen Sablon DTF
 * 6. BUANG BENANG -> Gulungan Benang (Spool) & Gunting Cetet Snip Benang
 * 7. STEAM & PACKING -> Setrika Uap Boiler Konveksi & Kemasan Box/Plastik Baju
 * 8. LOBANG KANCING -> Kancing Baju 4 Titik & Jahitan Lubang Kancing
 */

// 1. Ikon Mesin Jahit Industri
export const SewingMachineIcon: React.FC<{ className?: string; size?: number }> = ({ className = "h-4 w-4", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {/* Meja Mesin Jahit */}
    <path d="M2 20h20" strokeWidth="2.2" />
    <path d="M4 20v2M20 20v2" strokeWidth="2" />
    {/* Badan Mesin Jahit Konveksi */}
    <path d="M5 20V8c0-1.2 1-2 2.2-2h9.6c1.8 0 3.2 1.4 3.2 3.2v10.8" fill="currentColor" fillOpacity="0.12" strokeWidth="1.8" />
    <path d="M7 11h7.5c1.1 0 2 .9 2 2v1" strokeWidth="1.8" />
    {/* Roda Pemutar Mesin (Balance Wheel) */}
    <circle cx="19.5" cy="11" r="2.2" fill="currentColor" fillOpacity="0.3" strokeWidth="1.8" />
    <circle cx="19.5" cy="11" r="0.8" fill="currentColor" />
    {/* Jarum Jahit & Sepatu Mesin */}
    <path d="M9.5 11v5" strokeWidth="2" />
    <path d="M8.5 16h2" strokeWidth="2" />
    <path d="M9.5 16v3" strokeWidth="1.2" />
    {/* Tiang Benang di Atas Mesin */}
    <path d="M14 3.5v2.5M13 3.5h2" strokeWidth="1.6" />
    <path d="M14 4.5l-4.5 6.5" strokeWidth="1" strokeDasharray="1.5 1" strokeOpacity="0.7" />
  </svg>
);

// 2. Ikon Gunting Potong Kain & Meja Cutting
export const FabricCuttingIcon: React.FC<{ className?: string; size?: number }> = ({ className = "h-4 w-4", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {/* Gelaran Kain Berlapis di Meja Cutting */}
    <path d="M2 19h20c0 1.2-1 2-2 2H4c-1 0-2-.8-2-2z" fill="currentColor" fillOpacity="0.18" />
    <path d="M2 16h20v3H2v-3z" fill="currentColor" fillOpacity="0.25" strokeWidth="1.5" />
    {/* Gunting Potong Garmen Besar (Tailor Shears) */}
    <circle cx="5" cy="6" r="2.6" fill="currentColor" fillOpacity="0.2" strokeWidth="1.8" />
    <circle cx="5" cy="12" r="2.6" fill="currentColor" fillOpacity="0.2" strokeWidth="1.8" />
    <path d="M7 7.6L18 16" strokeWidth="2.2" />
    <path d="M7 11.4L18 5" strokeWidth="2.2" />
    {/* Baut Poros Gunting & Garis Pemotong Kain */}
    <circle cx="10.8" cy="9.5" r="1.3" fill="currentColor" />
    <path d="M18 10.5h4" strokeDasharray="1.5 1.5" strokeWidth="2" />
  </svg>
);

// 3. Ikon Kertas Pola Pakaian & Penggaris Siku (Bikin Pola / Pattern Making)
export const PatternMakingIcon: React.FC<{ className?: string; size?: number }> = ({ className = "h-4 w-4", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {/* Kertas Lembaran Pola Master Pakaian */}
    <path d="M4 3h11l5 5v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" fill="currentColor" fillOpacity="0.14" />
    <path d="M15 3v5h5" strokeWidth="1.6" />
    {/* Garis Pola Baju Kerung Kerah & Badan (Dashed Pattern Lines) */}
    <path d="M7 9c2-1 4-1 6 0" strokeDasharray="1.5 1.5" strokeWidth="1.6" />
    <path d="M7 9v6c0 1.5 2 2 4 2s4-.5 4-2V9" strokeDasharray="1.5 1.5" strokeWidth="1.6" />
    {/* Tanda Arah Serat Pola (Grainline Arrow ↕) */}
    <path d="M11 11v4M9.5 12.5L11 11l1.5 1.5M9.5 13.5L11 15l1.5-1.5" strokeWidth="1.5" />
    {/* Penggaris Siku Pola L-Square dengan Skala Garis */}
    <path d="M3 14v7h7" strokeWidth="2.2" />
    <path d="M5 21v-2M7 21v-1.5M9 21v-2" strokeWidth="1.3" />
    <path d="M3 16h2M3 18h1.5M3 20h2" strokeWidth="1.3" />
  </svg>
);

// 4. Ikon Pemidangan Bordir Bulat (Embroidery Hoop)
export const EmbroideryHoopIcon: React.FC<{ className?: string; size?: number }> = ({ className = "h-4 w-4", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {/* Sekrup Pengencang Pemidangan Bordir */}
    <path d="M10 2h4v2h-4z" fill="currentColor" fillOpacity="0.3" strokeWidth="1.5" />
    <path d="M12 1v1M9 3h6" strokeWidth="1.5" />
    {/* Lingkaran Luar & Dalam Pemidangan */}
    <circle cx="12" cy="13" r="8.5" strokeWidth="2" fill="currentColor" fillOpacity="0.1" />
    <circle cx="12" cy="13" r="7" strokeWidth="1.2" strokeDasharray="2 1.5" />
    {/* Sulaman Bintang / Jahitan Logo Komputer di Tengah */}
    <path d="M12 9v8M8 13h8M9.2 10.2l5.6 5.6M14.8 10.2L9.2 15.8" strokeWidth="1.6" />
    <circle cx="12" cy="13" r="1.5" fill="currentColor" />
  </svg>
);

// 5. Ikon Screen Sablon & Rakel (Screen Printing DTF)
export const ScreenPrintingIcon: React.FC<{ className?: string; size?: number }> = ({ className = "h-4 w-4", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {/* Frame / Bingkai Screen Sablon */}
    <rect x="3" y="4" width="18" height="15" rx="2" strokeWidth="2" fill="currentColor" fillOpacity="0.08" />
    <rect x="5.5" y="6.5" width="13" height="10" rx="1" strokeWidth="1" strokeDasharray="1.5 1.5" />
    {/* Rakel Karet Sablon (Squeegee) */}
    <path d="M6 8h12v3H6z" fill="currentColor" fillOpacity="0.35" strokeWidth="1.6" />
    <path d="M9 5v3M15 5v3" strokeWidth="1.8" />
    {/* Sapuan Tinta Cat Sablon */}
    <path d="M8 14c1.5 1 2.5-1 4 0s2.5-1 4 0" strokeWidth="1.6" />
  </svg>
);

// 6. Ikon Buang Benang (Spool & Gunting Cetet Snip)
export const ThreadTrimmingIcon: React.FC<{ className?: string; size?: number }> = ({ className = "h-4 w-4", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {/* Gulungan Benang Konveksi */}
    <path d="M4 6c0-1.1 2.2-2 5-2s5 .9 5 2v12c0 1.1-2.2 2-5 2s-5-.9-5-2V6z" fill="currentColor" fillOpacity="0.15" strokeWidth="1.8" />
    <ellipse cx="9" cy="6" rx="5" ry="1.8" fill="currentColor" fillOpacity="0.25" strokeWidth="1.4" />
    <ellipse cx="9" cy="18" rx="5" ry="1.8" strokeWidth="1.4" />
    <path d="M4 9h10M4 12h10M4 15h10" strokeWidth="1.2" strokeOpacity="0.6" />
    {/* Helai Benang Menjuntai ke Gunting Cetet */}
    <path d="M14 11c2.5-1 4.5 1 3.5 3s-1 3 1 4" strokeWidth="1.4" />
    {/* Gunting Cetet Benang Snip */}
    <path d="M18 5l4 6M22 5l-4 6" strokeWidth="1.8" />
    <circle cx="20" cy="11.5" r="1.5" fill="currentColor" />
  </svg>
);

// 7. Ikon Steam & Packing (Setrika Uap Boiler & Dus/Plastik Packing)
export const SteamPackingIcon: React.FC<{ className?: string; size?: number }> = ({ className = "h-4 w-4", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {/* Setrika Uap Boiler Konveksi */}
    <path d="M3 14h8c2.2 0 4-1.8 4-4L16 6H6c-2 0-3 1.5-3 3v5z" fill="currentColor" fillOpacity="0.18" strokeWidth="1.8" />
    <path d="M6 6h7v2.5H6z" strokeWidth="1.4" />
    {/* Butiran Uap Boiler Menyembur ke Bawah */}
    <path d="M4 17v2M7.5 17v2.5M11 17v2" strokeWidth="1.8" strokeLinecap="round" />
    {/* Kemasan Packing Baju / Box / Polybag */}
    <rect x="15" y="10" width="7" height="9" rx="1.5" fill="currentColor" fillOpacity="0.2" strokeWidth="1.6" />
    <path d="M15 13h7M18.5 10v9" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
  </svg>
);

// 8. Ikon Lobang Kancing
export const ButtonHoleIcon: React.FC<{ className?: string; size?: number }> = ({ className = "h-4 w-4", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="8" cy="12" r="5" fill="currentColor" fillOpacity="0.2" strokeWidth="1.8" />
    <circle cx="6.5" cy="10.5" r="0.8" fill="currentColor" />
    <circle cx="9.5" cy="10.5" r="0.8" fill="currentColor" />
    <circle cx="6.5" cy="13.5" r="0.8" fill="currentColor" />
    <circle cx="9.5" cy="13.5" r="0.8" fill="currentColor" />
    <path d="M17 7v10" strokeWidth="2.5" />
    <path d="M15 7h4M15 17h4" strokeWidth="2" />
  </svg>
);

export type MejaOrnamentType = 'POLA' | 'CUTTING' | 'JAHIT' | 'BORDIR' | 'SABLON' | 'BUANG_BENANG' | 'STEAM_PACKING' | 'KANCING' | 'FINISHING';

/**
 * Pendeteksi Ornamen Meja & Pekerjaan:
 * 1. Prioritas Utama: stage enum langsung ('POLA', 'CUTTING', 'JAHIT', 'BORDIR', 'SABLON', 'FINISHING').
 * 2. Prioritas Kedua: nameOrStage (nama meja atau label stage tanpa terkontaminasi teks bio operator).
 * 3. Fallback: specialty hanya jika nameOrStage tidak memuat informasi relevan.
 */
export function detectMejaOrnament(stage?: string, nameOrStage?: string, specialty?: string): MejaOrnamentType {
  // 1. Direct Stage Enum Checking (Absolut & Prioritas #1)
  if (stage) {
    const s = stage.toUpperCase().trim();
    if (s === 'POLA' || s === 'PATTERN' || s === 'BIKIN_POLA' || s === 'BIKIN POLA') return 'POLA';
    if (s === 'CUTTING' || s === 'POTONG') return 'CUTTING';
    if (s === 'JAHIT' || s === 'SEWING') return 'JAHIT';
    if (s === 'BORDIR' || s === 'EMBROIDERY') return 'BORDIR';
    if (s === 'SABLON' || s === 'SCREEN' || s === 'DTF') return 'SABLON';
    if (s === 'BUANG_BENANG' || s === 'BENANG') return 'BUANG_BENANG';
    if (s === 'STEAM_PACKING' || s === 'PACKING' || s === 'STEAM' || s === 'FINISHING') return 'STEAM_PACKING';
    if (s === 'KANCING' || s === 'LOBANG_KANCING') return 'KANCING';
  }

  // 2. Name or Stage Label checking
  if (nameOrStage) {
    const text = nameOrStage.toLowerCase().trim();

    // Check Bikin Pola (kata spesifik pola)
    if (text.includes('bikin pola') || text.includes('buat pola') || text.includes('pattern') || text.includes('meja pola') || text === 'pola') {
      return 'POLA';
    }
    // Check Potong / Cutting
    if (text.includes('potong') || text.includes('cutting')) {
      return 'CUTTING';
    }
    // Check Jahit
    if (text.includes('jahit') || text.includes('sewing') || text.includes('obras') || text.includes('kamput') || text.includes('overdeck')) {
      return 'JAHIT';
    }
    // Check Bordir
    if (text.includes('bordir') || text.includes('embroidery')) {
      return 'BORDIR';
    }
    // Check Sablon
    if (text.includes('sablon') || text.includes('dtf') || text.includes('plastisol')) {
      return 'SABLON';
    }
    // Check Buang Benang
    if (text.includes('buang benang') || text.includes('buang_benang') || text.includes('sisa benang') || text.includes('cetet benang')) {
      return 'BUANG_BENANG';
    }
    // Check Steam & Packing / Finishing
    if (text.includes('steam') || text.includes('packing') || text.includes('finishing') || text.includes('gosok') || text.includes('setrika')) {
      return 'STEAM_PACKING';
    }
    // Check Kancing
    if (text.includes('kancing') || text.includes('button')) {
      return 'KANCING';
    }
    if (text.includes('pola')) {
      return 'POLA';
    }
  }

  // 3. Fallback specialty hanya jika benar-benar tidak ada info stage atau name
  if (specialty) {
    const text = specialty.toLowerCase().trim();
    if (text.includes('pola') && !text.includes('potong') && !text.includes('jahit')) return 'POLA';
    if (text.includes('potong') && !text.includes('jahit')) return 'CUTTING';
    if (text.includes('jahit')) return 'JAHIT';
    if (text.includes('bordir')) return 'BORDIR';
    if (text.includes('sablon')) return 'SABLON';
    if (text.includes('buang benang')) return 'BUANG_BENANG';
    if (text.includes('steam') || text.includes('packing')) return 'STEAM_PACKING';
  }

  return 'JAHIT';
}

export interface MejaOrnamentBadgeProps {
  stage?: string;
  nameOrStage?: string;
  specialty?: string;
  isHeaderActive?: boolean;
  variant?: 'card-badge' | 'column-header' | 'watermark';
  className?: string;
}

export const MejaOrnamentBadge: React.FC<MejaOrnamentBadgeProps> = ({
  stage,
  nameOrStage,
  specialty,
  isHeaderActive = false,
  variant = 'card-badge',
  className = '',
}) => {
  const type = detectMejaOrnament(stage, nameOrStage, specialty);

  const config = {
    POLA: {
      label: 'Bikin Pola',
      activeLabel: 'Lagi Bikin Pola',
      shortLabel: 'Pola',
      icon: PatternMakingIcon,
      badgeClass: 'bg-rose-50 text-rose-800 border-rose-300',
      activeBadgeClass: 'bg-rose-100 text-rose-900 border-rose-400 ring-2 ring-rose-300/60 animate-pulse',
      watermarkColor: 'text-rose-600',
    },
    CUTTING: {
      label: 'Meja Potong',
      activeLabel: 'Lagi Cutting',
      shortLabel: 'Cutting',
      icon: FabricCuttingIcon,
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      activeBadgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-400 ring-2 ring-emerald-300/60 animate-pulse',
      watermarkColor: 'text-emerald-600',
    },
    JAHIT: {
      label: 'Mesin Jahit',
      activeLabel: 'Lagi Jahit',
      shortLabel: 'Jahit',
      icon: SewingMachineIcon,
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-300',
      activeBadgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-400 ring-2 ring-indigo-300/60 animate-pulse',
      watermarkColor: 'text-indigo-600',
    },
    BORDIR: {
      label: 'Bordir Komputer',
      activeLabel: 'Lagi Bordir',
      shortLabel: 'Bordir',
      icon: EmbroideryHoopIcon,
      badgeClass: 'bg-purple-50 text-purple-800 border-purple-300',
      activeBadgeClass: 'bg-purple-100 text-purple-900 border-purple-400 ring-2 ring-purple-300/60 animate-pulse',
      watermarkColor: 'text-purple-600',
    },
    SABLON: {
      label: 'Sablon DTF',
      activeLabel: 'Lagi Sablon',
      shortLabel: 'Sablon',
      icon: ScreenPrintingIcon,
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
      activeBadgeClass: 'bg-amber-100 text-amber-900 border-amber-400 ring-2 ring-amber-300/60 animate-pulse',
      watermarkColor: 'text-amber-600',
    },
    BUANG_BENANG: {
      label: 'Buang Benang',
      activeLabel: 'Lagi Buang Benang',
      shortLabel: 'Benang',
      icon: ThreadTrimmingIcon,
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
      activeBadgeClass: 'bg-amber-100 text-amber-900 border-amber-400 ring-2 ring-amber-300/60 animate-pulse',
      watermarkColor: 'text-amber-600',
    },
    STEAM_PACKING: {
      label: 'Steam & Packing',
      activeLabel: 'Lagi Steam/Pack',
      shortLabel: 'Steam/Pack',
      icon: SteamPackingIcon,
      badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-300',
      activeBadgeClass: 'bg-cyan-100 text-cyan-900 border-cyan-400 ring-2 ring-cyan-300/60 animate-pulse',
      watermarkColor: 'text-cyan-600',
    },
    KANCING: {
      label: 'Lobang Kancing',
      activeLabel: 'Lagi Kancing',
      shortLabel: 'Kancing',
      icon: ButtonHoleIcon,
      badgeClass: 'bg-blue-50 text-blue-800 border-blue-300',
      activeBadgeClass: 'bg-blue-100 text-blue-900 border-blue-400 ring-2 ring-blue-300/60 animate-pulse',
      watermarkColor: 'text-blue-600',
    },
    FINISHING: {
      label: 'Finishing Packing',
      activeLabel: 'Lagi Finishing',
      shortLabel: 'Finishing',
      icon: SteamPackingIcon,
      badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-300',
      activeBadgeClass: 'bg-cyan-100 text-cyan-900 border-cyan-400 ring-2 ring-cyan-300/60 animate-pulse',
      watermarkColor: 'text-cyan-600',
    },
  }[type];

  const IconComponent = config.icon;

  if (variant === 'watermark') {
    return (
      <div 
        className={`pointer-events-none select-none absolute right-2 top-2 opacity-[0.14] transition-opacity group-hover:opacity-[0.24] ${config.watermarkColor} ${className}`}
        aria-hidden="true"
        title={config.label}
      >
        <IconComponent size={60} className="h-14 w-14 sm:h-16 sm:w-16" />
      </div>
    );
  }

  if (variant === 'column-header') {
    const displayLabel = isHeaderActive ? config.activeLabel : config.label;
    const badgeStyle = isHeaderActive ? config.activeBadgeClass : config.badgeClass;

    return (
      <div 
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border shadow-2xs backdrop-blur-xs transition-all ${badgeStyle} ${className}`}
        title={`Status Ornamen Meja: ${displayLabel}`}
      >
        <IconComponent size={15} className="h-4 w-4 shrink-0" />
        <span className="text-[11px] font-black tracking-tight">{displayLabel}</span>
      </div>
    );
  }

  // default: 'card-badge' in the top-right corner of the card
  return (
    <div 
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black border shadow-2xs ${config.badgeClass} ${className}`}
      title={`Tahapan Pengerjaan: ${config.label}`}
    >
      <IconComponent size={13} className="h-3.5 w-3.5 shrink-0" />
      <span>{config.label}</span>
    </div>
  );
};

export function getOperatorInitials(operatorName?: string, wsName?: string): string {
  const name = (operatorName || wsName || '').trim();
  const lower = name.toLowerCase();
  if (lower.includes('pak engkas') && !lower.includes('anak')) {
    return 'PE';
  }
  if (lower.includes('khalih') || (lower.includes('anak') && lower.includes('engkas'))) {
    return 'KH';
  }
  const clean = name.replace(/^(meja\s+(jahit|potong|cutting|pola|sablon|bordir|finishing)\s*(\d+)?\s*(\()?)?/i, '').replace(/\)/g, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1 && parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase();
  return 'OP';
}

interface ProductionFloorCommandViewProps {
  orders: any[];
  currentRole: string;
  onNavigateToPayroll?: () => void;
  onOpenWorkerPayslip?: (workerName: string, saturdayDate?: string) => void;
  onSelectOrder?: (order: any) => void;
}

export const ProductionFloorCommandView: React.FC<ProductionFloorCommandViewProps> = ({
  orders = [],
  currentRole,
  onNavigateToPayroll,
  onOpenWorkerPayslip,
  onSelectOrder,
}) => {
  // State data alokasi pengerjaan dan meja produksi
  const [allocations, setAllocations] = useState<ProductionJobAllocation[]>(() => {
    return typeof window !== 'undefined' ? getProductionJobAllocations() : [];
  });
  const [workstations, setWorkstations] = useState<ProductionWorkstation[]>(() => {
    return typeof window !== 'undefined' ? getProductionWorkstations() : DEFAULT_WORKSTATIONS;
  });

  // Mode Tampilan:
  // 1. 'MEJA_KOLOM' -> Meja Produksi dalam Bentuk Kolom & Sistem Antrean (Ide Utama!)
  // 2. 'BY_SPK' -> Pantau per SPK (pesanan ini dikerjakan siapa saja & berapa ongkosnya)
  // 3. 'BY_WORKER' -> Pantau per Tukang (orang ini pegang apa saja & total upah sabtuan)
  // 4. 'TABLE' -> Rekap Tabel Detail (spreadsheet format)
  const [viewTab, setViewTab] = useState<'MEJA_KOLOM' | 'BY_SPK' | 'BY_WORKER' | 'TABLE'>('MEJA_KOLOM');

  // Filter & Pencarian
  const [selectedStageFilter, setSelectedStageFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSaturdayDate, setSelectedSaturdayDate] = useState<string>(() => getSaturdayOfWeek(new Date()));

  // State Mode Layar TV Workshop (Andon Board)
  const [isTvModeOpen, setIsTvModeOpen] = useState<boolean>(false);

  // Kunci scroll halaman ERP di belakang modal agar header/navbar utama tidak bergeser atau muncul saat TV Mode dibuka
  useEffect(() => {
    if (!isTvModeOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isTvModeOpen]);

  // Modal State: Penugasan Baru / Edit
  const [isTaskModalOpen, setIsTaskModalOpen] = useState<boolean>(false);
  const [editingAllocation, setEditingAllocation] = useState<ProductionJobAllocation | null>(null);

  // Modal State: Oper ke Meja Lain (Delegasi & Split Qty)
  const [isTransferModalOpen, setIsTransferModalOpen] = useState<boolean>(false);
  const [transferTargetAllocation, setTransferTargetAllocation] = useState<ProductionJobAllocation | null>(null);
  const [transferData, setTransferData] = useState({
    targetWorkstationId: '',
    splitMode: 'ALL' as 'ALL' | 'SPLIT',
    splitQty: 25,
    newDeadline: '',
    newWageRate: 15000,
    transferNotes: 'Bantu kejar deadline',
  });

  // Modal State: Pencairan Upah Sabtuan
  const [isDisburseModalOpen, setIsDisburseModalOpen] = useState<boolean>(false);
  const [disburseTargetWorkstation, setDisburseTargetWorkstation] = useState<ProductionWorkstation | null>(null);
  const [disburseAccount, setDisburseAccount] = useState<'BCA' | 'MANDIRI' | 'PETTY_CASH'>('BCA');
  const [disburseAdminNotes, setDisburseAdminNotes] = useState<string>('');
  const [isDisbursing, setIsDisbursing] = useState<boolean>(false);

  // Modal State: Tambah Meja Produksi Baru
  const [isWorkstationModalOpen, setIsWorkstationModalOpen] = useState<boolean>(false);
  const [newWorkstationData, setNewWorkstationData] = useState({
    name: '',
    operatorName: '',
    operatorEmployeeId: '',
    operatorPhone: '',
    specialty: 'Penjahit Borongan',
    stageCategory: 'JAHIT' as ProductionFloorStage,
    dailyCapacityPcs: 25,
    colorTheme: 'indigo' as const,
  });

  // Modal State: Edit Meja Produksi
  const [editingWorkstation, setEditingWorkstation] = useState<ProductionWorkstation | null>(null);
  const [editWorkstationData, setEditWorkstationData] = useState({
    id: '',
    name: '',
    operatorName: '',
    operatorEmployeeId: '',
    operatorPhone: '',
    specialty: 'Penjahit Borongan',
    stageCategory: 'ALL' as ProductionFloorStage | 'ALL',
    dailyCapacityPcs: 25,
    colorTheme: 'indigo' as ProductionWorkstation['colorTheme'],
  });

  // Modal State: Catat Kasbon Tukang di Ruang Produksi
  const [isKasbonModalOpen, setIsKasbonModalOpen] = useState<boolean>(false);
  const [kasbonFormData, setKasbonFormData] = useState({
    employeeId: '',
    employeeName: '',
    amount: 100000,
    date: new Date().toISOString().slice(0, 10),
    reason: 'Kasbon operasional ruang produksi',
    installmentType: '1X_POTONG_BULAN_INI' as '1X_POTONG_BULAN_INI' | '2X_CICILAN',
    isSubmitting: false,
  });

  // Modal State: Penyelesaian SPK & Setoran Sabtuan (Parsial / Penuh)
  const [isCompletionModalOpen, setIsCompletionModalOpen] = useState<boolean>(false);
  const [completionTargetJob, setCompletionTargetJob] = useState<ProductionJobAllocation | null>(null);
  const [completionMode, setCompletionMode] = useState<'FULL' | 'PARTIAL'>('FULL');
  const [partialCompletedQty, setPartialCompletedQty] = useState<number>(1);
  const [partialRemainingDeadline, setPartialRemainingDeadline] = useState<string>('');
  const [partialCompletedSizes, setPartialCompletedSizes] = useState<string>('');
  const [partialRemainingSizes, setPartialRemainingSizes] = useState<string>('');
  const [partialNotes, setPartialNotes] = useState<string>('');
  const [partialSaturdayDate, setPartialSaturdayDate] = useState<string>(() => getSaturdayOfWeek(new Date()));

  // Form State Penugasan
  const [formData, setFormData] = useState({
    spkNumber: '',
    customerName: '',
    customerPhone: '',
    itemModel: 'Kemeja PDH / PDL / Korsa Seragam',
    sizeBreakdown: '',
    stage: 'JAHIT' as ProductionFloorStage,
    assignedWorkerName: 'Pak Engkas',
    workstationId: 'ws-engkas',
    qtyPcs: 10,
    totalOrderQty: 10,
    targetDeadline: new Date().toISOString().slice(0, 10),
    wageRatePerPcs: 15000,
    notes: '',
    syncToPayroll: true,
  });

  // Modal State: Detail SPK & Mockup Gambar Pakaian (Klik Kartu / Mockup)
  const [inspectedJob, setInspectedJob] = useState<ProductionJobAllocation | null>(null);
  // Modal State: Lightbox Perbesar Mockup Gambar Layar Penuh
  const [previewMockupUrl, setPreviewMockupUrl] = useState<string | null>(null);

  // Helper pencari URL mockup desain pakaian dari order induk
  const resolveJobMockupUrl = useCallback((job: ProductionJobAllocation | null | undefined): string => {
    if (!job) return '';
    if (job.mockupUrl && typeof job.mockupUrl === 'string' && job.mockupUrl.trim()) return job.mockupUrl.trim();
    const matched = orders.find(o => o.spkNumber === job.spkNumber || (job.orderId && o.id === job.orderId));
    return matched?.mockupUrl || matched?.customerMockupUrl || matched?.designPreview || '';
  }, [orders]);

  // Helper pencari objek order asli dari data alokasi
  const resolveJobOrder = useCallback((job: ProductionJobAllocation | null | undefined) => {
    if (!job) return null;
    return orders.find(o => o.spkNumber === job.spkNumber || (job.orderId && o.id === job.orderId)) || null;
  }, [orders]);

  // Preview SPK Terpilih di Modal Penugasan
  const selectedOrderPreview = useMemo(() => {
    if (!formData.spkNumber) return null;
    return orders.find(o => o.spkNumber === formData.spkNumber) || null;
  }, [formData.spkNumber, orders]);

  const selectedOrderSizesList = useMemo(() => {
    if (!selectedOrderPreview) return [];
    return getOrderSizesList(selectedOrderPreview);
  }, [selectedOrderPreview]);

  // Mengambil daftar karyawan resmi yang sah dari database Data Karyawan AL HIJAZ (state reaktif agar selalu up-to-date lintas komputer)
  const [officialEmployees, setOfficialEmployees] = useState<ArmeyOfficialEmployee[]>(() =>
    typeof window !== 'undefined' ? getOfficialEmployees() : []
  );

  // Sinkronisasi data realtime
  const refreshData = useCallback(() => {
    if (typeof window !== 'undefined') {
      setOfficialEmployees(getOfficialEmployees());
      setAllocations(getProductionJobAllocations());
      setWorkstations(getProductionWorkstations());
    }
  }, []);

  useEffect(() => {
    const handleUpdate = () => refreshData();
    const syncFromServer = async () => {
      await syncOfficialEmployeesFromServer();
      await syncProductionFloorFromServer();
      refreshData();
    };
    const handleVisibilityOrFocus = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        void syncFromServer();
      }
    };

    window.addEventListener('armey_production_jobs_updated', handleUpdate);
    window.addEventListener('armey_production_workstations_updated', handleUpdate);
    window.addEventListener('armey-employees-updated', handleUpdate);
    window.addEventListener('armey_official_employees_updated', handleUpdate);
    window.addEventListener('armey-borongan-updated', handleUpdate);
    window.addEventListener('armey_borongan_records_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    void syncFromServer();
    const pollInterval = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        void syncFromServer();
      }
    }, 6000);

    return () => {
      window.removeEventListener('armey_production_jobs_updated', handleUpdate);
      window.removeEventListener('armey_production_workstations_updated', handleUpdate);
      window.removeEventListener('armey-employees-updated', handleUpdate);
      window.removeEventListener('armey_official_employees_updated', handleUpdate);
      window.removeEventListener('armey-borongan-updated', handleUpdate);
      window.removeEventListener('armey_borongan_records_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      clearInterval(pollInterval);
    };
  }, [refreshData]);

  // KHUSUS RUANG PRODUKSI: Hanya karyawan dengan sistem gaji BORONGAN
  const boronganEmployees = useMemo(() => {
    return officialEmployees.filter(isBoronganEmployeeWorker);
  }, [officialEmployees]);

  // Tenaga kerja yang sah di Ruang Produksi HANYA yang berskema gaji BORONGAN
  const officialWorkers = useMemo(() => {
    return boronganEmployees.map(e => e.fullName);
  }, [boronganEmployees]);

  // Filter Alokasi berdasarkan pencarian
  const filteredAllocations = useMemo(() => {
    return allocations.filter((alloc) => {
      if (selectedStageFilter !== 'ALL' && alloc.stage !== selectedStageFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchSpk = alloc.spkNumber.toLowerCase().includes(q);
        const matchCustomer = alloc.customerName.toLowerCase().includes(q);
        const matchModel = alloc.itemModel.toLowerCase().includes(q);
        const matchWorker = alloc.assignedWorkerName.toLowerCase().includes(q);
        return matchSpk || matchCustomer || matchModel || matchWorker;
      }
      return true;
    });
  }, [allocations, selectedStageFilter, searchQuery]);

  // Metrik KPI Lantai Produksi
  const kpiMetrics = useMemo(() => {
    const totalJobs = allocations.length;
    const completedJobs = allocations.filter(a => a.status === 'COMPLETED').length;
    const inProgressJobs = allocations.filter(a => a.status !== 'COMPLETED').length;
    const uniqueSpks = new Set(allocations.map(a => a.spkNumber)).size;
    const totalPcsWip = allocations.filter(a => a.status !== 'COMPLETED').reduce((s, a) => s + a.qtyPcs, 0);
    const totalPcsDone = allocations.filter(a => a.status === 'COMPLETED').reduce((s, a) => s + a.qtyPcs, 0);
    const totalUnpaidSabtuan = allocations
      .filter(a => a.status === 'COMPLETED' && !a.isPaidOut)
      .reduce((s, a) => s + a.totalWage, 0);
    const totalWagesAllocated = allocations.reduce((s, a) => s + a.totalWage, 0);

    return {
      totalJobs,
      completedJobs,
      inProgressJobs,
      uniqueSpks,
      totalPcsWip,
      totalPcsDone,
      totalUnpaidSabtuan,
      totalWagesAllocated,
    };
  }, [allocations]);

  // Handler Buka Modal Tambah Tugas
  const handleOpenNewTaskModal = (prefillSpk?: string, defaultStage: ProductionFloorStage = 'JAHIT', prefillWsId?: string) => {
    const matchedOrder = orders.find(o => o.spkNumber === prefillSpk);
    const resolvedOrder = matchedOrder || (orders.length > 0 ? orders[0] : null);
    const stageMeta = PRODUCTION_STAGES_CONFIG[defaultStage];
    const defaultWs = prefillWsId 
      ? workstations.find(w => w.id === prefillWsId)
      : workstations.find(w => w.stageCategory === defaultStage) || workstations[0];

    const sizesList = resolvedOrder ? getOrderSizesList(resolvedOrder) : [];
    const polaQty = sizesList.length > 0 ? sizesList.length : 1;
    const polaSizeBreakdown = sizesList.length > 0 ? sizesList.map(s => s.size).join(', ') : (resolvedOrder ? formatOrderSizeBreakdown(resolvedOrder) : '');
    const standardSizeBreakdown = sizesList.length > 0 
      ? sizesList.map(s => `${s.size} ${s.qty}`).join(', ')
      : (resolvedOrder ? formatOrderSizeBreakdown(resolvedOrder) : '');

    const resolvedTotalQty = sizesList.length > 0
      ? sizesList.reduce((acc, s) => acc + s.qty, 0)
      : (resolvedOrder?.totalQuantity || resolvedOrder?.totalQty || resolvedOrder?.quantity || 10);

    setEditingAllocation(null);
    setFormData({
      spkNumber: prefillSpk || (resolvedOrder?.spkNumber || ''),
      customerName: resolvedOrder?.customerName || '',
      customerPhone: resolvedOrder?.customerPhone || '',
      itemModel: resolvedOrder?.itemModel || resolvedOrder?.productType || 'Kemeja PDH / PDL / Korsa Seragam',
      sizeBreakdown: defaultStage === 'POLA' ? polaSizeBreakdown : standardSizeBreakdown,
      stage: defaultStage,
      assignedWorkerName: defaultWs?.operatorName || stageMeta.defaultWorker,
      workstationId: defaultWs?.id || (workstations[0]?.id || 'ws-engkas'),
      qtyPcs: defaultStage === 'POLA' ? polaQty : resolvedTotalQty,
      totalOrderQty: defaultStage === 'POLA' ? polaQty : resolvedTotalQty,
      targetDeadline: resolvedOrder?.deadline || new Date().toISOString().slice(0, 10),
      wageRatePerPcs: stageMeta.defaultRate,
      notes: '',
      syncToPayroll: true,
    });
    setIsTaskModalOpen(true);
  };

  // Handler Buka Modal Edit Tugas
  const handleOpenEditModal = (alloc: ProductionJobAllocation) => {
    setEditingAllocation(alloc);
    setFormData({
      spkNumber: alloc.spkNumber,
      customerName: alloc.customerName,
      customerPhone: alloc.customerPhone || '',
      itemModel: alloc.itemModel,
      sizeBreakdown: alloc.sizeBreakdown || '',
      stage: alloc.stage,
      assignedWorkerName: alloc.assignedWorkerName,
      workstationId: alloc.workstationId || 'ws-engkas',
      qtyPcs: alloc.qtyPcs,
      totalOrderQty: alloc.totalOrderQty,
      targetDeadline: alloc.targetDeadline,
      wageRatePerPcs: alloc.wageRatePerPcs,
      notes: alloc.notes || '',
      syncToPayroll: alloc.syncToPayroll,
    });
    setIsTaskModalOpen(true);
  };

  // Simpan Form Tugas Baru / Edit
  const handleSubmitTaskForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.spkNumber.trim()) {
      alert('Nomor SPK wajib dipilih / diisi.');
      return;
    }
    if (formData.qtyPcs <= 0) {
      alert('Kuantiti pcs harus lebih dari 0.');
      return;
    }
    if (formData.wageRatePerPcs < 0) {
      alert('Tarif upah tidak boleh negatif.');
      return;
    }

    const satDate = getSaturdayOfWeek(formData.targetDeadline || new Date());
    const stageMeta = PRODUCTION_STAGES_CONFIG[formData.stage];
    const ws = workstations.find(w => w.id === formData.workstationId);

    // Hitung nomor antrean di meja tersebut jika alokasi baru
    const wsJobs = allocations.filter(a => a.workstationId === formData.workstationId);
    const maxQueue = wsJobs.length > 0 ? Math.max(...wsJobs.map(a => a.queueOrder || 0)) : 0;
    const newQueueOrder = editingAllocation?.queueOrder || (maxQueue + 1);

    const allocationToSave: ProductionJobAllocation = {
      id: editingAllocation?.id || `job-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      orderId: editingAllocation?.orderId || orders.find(o => o.spkNumber === formData.spkNumber)?.id,
      spkNumber: formData.spkNumber.trim(),
      customerName: formData.customerName.trim() || '-',
      customerPhone: formData.customerPhone.trim() || '',
      itemModel: formData.itemModel.trim(),
      sizeBreakdown: formData.sizeBreakdown.trim() || undefined,
      mockupUrl: editingAllocation?.mockupUrl || orders.find(o => o.spkNumber === formData.spkNumber)?.mockupUrl,
      stage: formData.stage,
      stageLabel: stageMeta.label,
      assignedWorkerName: ws?.operatorName || formData.assignedWorkerName.trim(),
      assignedWorkerId: editingAllocation?.assignedWorkerId,
      workstationId: formData.workstationId,
      queueOrder: newQueueOrder,
      workStatus: editingAllocation?.workStatus || (newQueueOrder === 1 ? 'ACTIVE_ON_MACHINE' : 'QUEUED'),
      qtyPcs: Number(formData.qtyPcs),
      totalOrderQty: Number(formData.totalOrderQty) || Number(formData.qtyPcs),
      targetDeadline: formData.targetDeadline,
      wageRatePerPcs: Number(formData.wageRatePerPcs),
      totalWage: Number(formData.qtyPcs) * Number(formData.wageRatePerPcs),
      status: editingAllocation?.status || 'IN_PROGRESS',
      notes: formData.notes.trim(),
      createdAt: editingAllocation?.createdAt || Date.now(),
      saturdayPeriodDate: satDate,
      syncToPayroll: formData.syncToPayroll,
      isPaidOut: editingAllocation?.isPaidOut || false,
      isPartialBatch: editingAllocation?.isPartialBatch,
      batchNumber: editingAllocation?.batchNumber,
      parentJobId: editingAllocation?.parentJobId,
      originalTotalQty: editingAllocation?.originalTotalQty,
    };

    saveProductionJobAllocation(allocationToSave);
    refreshData();
    setIsTaskModalOpen(false);
    setEditingAllocation(null);
  };

  // Handler Buka Modal Penyelesaian SPK & Setoran Sabtuan
  const handleOpenCompletionModal = (job: ProductionJobAllocation, defaultMode: 'FULL' | 'PARTIAL' = 'FULL') => {
    setCompletionTargetJob(job);
    const mode = job.qtyPcs > 1 ? defaultMode : 'FULL';
    setCompletionMode(mode);
    const defaultPartial = job.qtyPcs > 1 ? Math.min(20, Math.max(1, Math.round(job.qtyPcs * 0.6))) : 1;
    setPartialCompletedQty(defaultPartial);
    setPartialRemainingDeadline(job.targetDeadline || new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10));
    setPartialCompletedSizes('');
    setPartialRemainingSizes('');
    setPartialNotes(`Setoran sabtuan tahap ${job.batchNumber || 1}: ${defaultPartial} pcs beres, sisa ${job.qtyPcs - defaultPartial} pcs lanjut.`);
    setPartialSaturdayDate(selectedSaturdayDate || getSaturdayOfWeek(new Date()));
    setIsCompletionModalOpen(true);
  };

  // Handler Proses Penyelesaian SPK (Penuh / Setoran Sabtuan)
  const handleProcessCompletion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!completionTargetJob) return;

    if (completionMode === 'FULL') {
      toggleJobAllocationStatus(completionTargetJob.id, partialSaturdayDate);
      refreshData();
      setIsCompletionModalOpen(false);
      setCompletionTargetJob(null);
    } else {
      // Mode PARTIAL / Setor Sabtuan
      if (partialCompletedQty <= 0) {
        alert('Kuantiti selesai harus lebih dari 0.');
        return;
      }
      if (partialCompletedQty >= completionTargetJob.qtyPcs) {
        alert('Kuantiti setor sebagian harus lebih kecil dari total kuantiti di meja. Pilih opsi "Selesai Penuh" jika seluruh pesanan sudah beres.');
        return;
      }

      const res = processPartialJobCompletion({
        jobId: completionTargetJob.id,
        completedQty: Number(partialCompletedQty),
        remainingDeadline: partialRemainingDeadline,
        completedSizes: partialCompletedSizes.trim() || undefined,
        remainingSizes: partialRemainingSizes.trim() || undefined,
        saturdayPeriodDate: partialSaturdayDate,
        notes: partialNotes.trim() || undefined,
      });

      if (res.success) {
        refreshData();
        setIsCompletionModalOpen(false);
        setCompletionTargetJob(null);
        alert(res.message);
      } else {
        alert(res.message);
      }
    }
  };

  // Handler Buka Kembali Pekerjaan Selesai (Undo Selesai)
  const handleReopenJob = (job: ProductionJobAllocation) => {
    if (confirm(`Buka kembali SPK ${job.spkNumber} (${job.qtyPcs} pcs) ke meja mesin sebagai Sedang Dikerjakan?`)) {
      const success = reopenJobAllocation(job.id);
      if (success) {
        refreshData();
      }
    }
  };

  // Handler Buka Modal Oper ke Meja Lain
  const handleOpenTransferModal = (alloc: ProductionJobAllocation) => {
    setTransferTargetAllocation(alloc);
    // Cari meja alternatif selain meja asal
    const otherWs = workstations.find(w => w.id !== alloc.workstationId) || workstations[0];
    setTransferData({
      targetWorkstationId: otherWs ? otherWs.id : '',
      splitMode: 'ALL',
      splitQty: Math.max(1, Math.floor(alloc.qtyPcs / 2)),
      newDeadline: alloc.targetDeadline,
      newWageRate: alloc.wageRatePerPcs,
      transferNotes: 'Bantu kejar deadline tepat waktu',
    });
    setIsTransferModalOpen(true);
  };

  // Eksekusi Oper ke Meja Lain
  const handleExecuteTransfer = () => {
    if (!transferTargetAllocation) return;
    if (!transferData.targetWorkstationId) {
      alert('Pilih meja produksi tujuan.');
      return;
    }

    const splitQtyToUse = transferData.splitMode === 'SPLIT' ? Number(transferData.splitQty) : transferTargetAllocation.qtyPcs;

    if (transferData.splitMode === 'SPLIT' && (splitQtyToUse <= 0 || splitQtyToUse >= transferTargetAllocation.qtyPcs)) {
      alert(`Kuantiti pecah harus antara 1 sampai ${transferTargetAllocation.qtyPcs - 1} pcs.`);
      return;
    }

    const result = transferJobToAnotherWorkstation({
      jobId: transferTargetAllocation.id,
      targetWorkstationId: transferData.targetWorkstationId,
      splitQty: splitQtyToUse,
      newDeadline: transferData.newDeadline,
      newWageRate: transferData.newWageRate,
      transferNotes: transferData.transferNotes,
    });

    if (result.success) {
      alert(result.message);
      refreshData();
      setIsTransferModalOpen(false);
      setTransferTargetAllocation(null);
    } else {
      alert(`Gagal oper pekerjaan: ${result.message}`);
    }
  };

  // Handler Buka Modal Pencairan Upah Sabtuan
  const handleOpenDisburseModal = (ws: ProductionWorkstation) => {
    setDisburseTargetWorkstation(ws);
    setDisburseAccount('BCA');
    setDisburseAdminNotes(`Pencairan upah borongan sabtuan meja ${ws.name}`);
    setIsDisburseModalOpen(true);
  };

  // Eksekusi Pencairan Upah Sabtuan ke Buku Kas & HPP
  const handleExecuteDisburse = async () => {
    if (!disburseTargetWorkstation) return;
    setIsDisbursing(true);

    try {
      const result = await disburseWorkstationSabtuanWages({
        workstationId: disburseTargetWorkstation.id,
        workerName: disburseTargetWorkstation.operatorName,
        saturdayPeriodDate: selectedSaturdayDate,
        bankAccount: disburseAccount,
        adminNotes: disburseAdminNotes,
      });

      alert(result.message);
      if (result.success) {
        refreshData();
        setIsDisburseModalOpen(false);
        setDisburseTargetWorkstation(null);
      }
    } catch (e: any) {
      alert(`Gagal memproses pencairan: ${e.message || 'Error'}`);
    } finally {
      setIsDisbursing(false);
    }
  };

  // Kirim WhatsApp Penugasan ke Tukang
  const handleSendWhatsAppToWorker = (alloc: ProductionJobAllocation) => {
    const text = createWorkerWhatsAppAssignmentMessage(alloc);
    const encoded = encodeURIComponent(text);
    const allEmps = typeof window !== 'undefined' ? getOfficialEmployees() : [];
    const matchedEmp = allEmps.find(e => e.fullName.toLowerCase() === alloc.assignedWorkerName.toLowerCase());
    const phone = matchedEmp?.phone ? matchedEmp.phone.replace(/[^0-9]/g, '') : '';
    
    if (phone) {
      window.open(`https://wa.me/${phone.startsWith('0') ? '62' + phone.slice(1) : phone}?text=${encoded}`, '_blank');
    } else {
      window.open(`https://wa.me/?text=${encoded}`, '_blank');
    }
  };

  // Handler Tambah Meja Produksi
  const handleSaveNewWorkstation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkstationData.operatorEmployeeId || !newWorkstationData.operatorName.trim()) {
      alert('Pekerja wajib dipilih dari Data Karyawan AL HIJAZ yang sudah terdaftar!');
      return;
    }
    if (!newWorkstationData.name.trim()) {
      alert('Nama meja produksi wajib diisi.');
      return;
    }

    const newWs: ProductionWorkstation = {
      id: `ws-custom-${Date.now()}`,
      name: newWorkstationData.name.trim(),
      operatorName: newWorkstationData.operatorName.trim(),
      operatorEmployeeId: newWorkstationData.operatorEmployeeId,
      operatorPhone: newWorkstationData.operatorPhone.trim() || undefined,
      specialty: newWorkstationData.specialty.trim(),
      stageCategory: newWorkstationData.stageCategory,
      dailyCapacityPcs: Number(newWorkstationData.dailyCapacityPcs) || 25,
      colorTheme: newWorkstationData.colorTheme,
      isCustom: true,
    };

    const saved = saveProductionWorkstation(newWs);
    if (saved) {
      refreshData();
      setIsWorkstationModalOpen(false);
      setNewWorkstationData({
        name: '',
        operatorName: '',
        operatorEmployeeId: '',
        operatorPhone: '',
        specialty: 'Penjahit Borongan',
        stageCategory: 'JAHIT',
        dailyCapacityPcs: 25,
        colorTheme: 'indigo',
      });
    }
  };

  // Handler Buka Modal Edit Meja Produksi
  const handleOpenEditWorkstation = (ws: ProductionWorkstation) => {
    setEditingWorkstation(ws);
    setEditWorkstationData({
      id: ws.id,
      name: ws.name,
      operatorName: ws.operatorName,
      operatorEmployeeId: ws.operatorEmployeeId || '',
      operatorPhone: ws.operatorPhone || '',
      specialty: ws.specialty || 'Penjahit Borongan',
      stageCategory: ws.stageCategory || 'ALL',
      dailyCapacityPcs: ws.dailyCapacityPcs || 25,
      colorTheme: ws.colorTheme || 'indigo',
    });
  };

  // Handler Simpan Perubahan Edit Meja Produksi
  const handleSaveEditWorkstation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editWorkstationData.id) return;
    if (!editWorkstationData.name.trim()) {
      alert('Nama meja produksi wajib diisi.');
      return;
    }
    if (!editWorkstationData.operatorName.trim()) {
      alert('Penanggung Jawab (PJ) meja wajib dipilih.');
      return;
    }

    const saved = updateProductionWorkstation(editWorkstationData.id, {
      name: editWorkstationData.name.trim(),
      operatorName: editWorkstationData.operatorName.trim(),
      operatorEmployeeId: editWorkstationData.operatorEmployeeId || undefined,
      operatorPhone: editWorkstationData.operatorPhone.trim() || undefined,
      specialty: editWorkstationData.specialty.trim(),
      stageCategory: editWorkstationData.stageCategory,
      dailyCapacityPcs: Number(editWorkstationData.dailyCapacityPcs) || 25,
      colorTheme: editWorkstationData.colorTheme,
    });

    if (saved) {
      refreshData();
      setEditingWorkstation(null);
    }
  };

  // Handler Hapus Meja Produksi
  const handleDeleteWorkstation = (ws: ProductionWorkstation) => {
    if (confirm(`Apakah Anda yakin ingin menghapus meja produksi "${ws.name}"?\nSPK yang berada di meja ini tetap aman dan dapat dialihkan ke meja lain.`)) {
      deleteProductionWorkstation(ws.id);
      if (editingWorkstation?.id === ws.id) {
        setEditingWorkstation(null);
      }
      refreshData();
    }
  };

  // Handler Buka Modal Kasbon Tukang
  const handleOpenKasbonModal = (prefillWorkerName?: string, prefillWorkerId?: string) => {
    let matchedEmp = prefillWorkerId ? boronganEmployees.find(e => e.id === prefillWorkerId) : undefined;
    if (!matchedEmp && prefillWorkerName) {
      matchedEmp = boronganEmployees.find(e => e.fullName.toLowerCase().includes(prefillWorkerName.toLowerCase()) || prefillWorkerName.toLowerCase().includes(e.fullName.toLowerCase()));
    }
    if (!matchedEmp && boronganEmployees.length > 0) {
      matchedEmp = boronganEmployees[0];
    }

    setKasbonFormData({
      employeeId: matchedEmp?.id || '',
      employeeName: matchedEmp?.fullName || '',
      amount: 100000,
      date: new Date().toISOString().slice(0, 10),
      reason: 'Kasbon operasional ruang produksi',
      installmentType: '1X_POTONG_BULAN_INI',
      isSubmitting: false,
    });
    setIsKasbonModalOpen(true);
  };

  // Handler Simpan Kasbon Tukang
  const handleSaveKasbon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kasbonFormData.employeeId || !kasbonFormData.employeeName) {
      alert('Pilih pekerja borongan yang mengajukan kasbon.');
      return;
    }
    const amountNum = Number(kasbonFormData.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert('Nominal kasbon harus lebih dari Rp 0.');
      return;
    }

    setKasbonFormData(prev => ({ ...prev, isSubmitting: true }));

    try {
      const nowIso = new Date().toISOString();
      const newKasbon = {
        id: `ksb-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        employeeId: kasbonFormData.employeeId,
        employeeName: kasbonFormData.employeeName,
        date: kasbonFormData.date || nowIso.slice(0, 10),
        amount: amountNum,
        remainingBalance: amountNum,
        reason: kasbonFormData.reason.trim() || 'Kasbon operasional ruang produksi',
        installmentType: kasbonFormData.installmentType,
        status: 'APPROVED',
        disbursedAt: nowIso,
        createdAt: nowIso,
      };

      // 1. Simpan ke local storage HR requests
      if (typeof window !== 'undefined') {
        const rawKasbon = localStorage.getItem('armey_kasbon_requests');
        const list = rawKasbon ? JSON.parse(rawKasbon) : [];
        const nextList = [newKasbon, ...(Array.isArray(list) ? list : [])];
        localStorage.setItem('armey_kasbon_requests', JSON.stringify(nextList));
        window.dispatchEvent(new Event('armey_hr_requests_updated'));
        window.dispatchEvent(new Event('storage'));
      }

      // 2. Kirim ke API HR Requests
      fetch('/api/hr/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'kasbon', data: newKasbon }),
      }).catch((err) => console.warn('Gagal sync kasbon ke server:', err));

      // 3. Catat transaksi pengeluaran (Buku Kas Keuangan)
      await createFinancialTransaction({
        type: 'EXPENSE',
        category: 'Pengeluaran Lainnya',
        amount: amountNum,
        description: `Pencairan Kasbon Tukang - ${kasbonFormData.employeeName}: ${kasbonFormData.reason || 'Kasbon operasional'}`,
        bankAccount: 'BCA',
        date: kasbonFormData.date || nowIso.slice(0, 10),
      });

      alert(`Kasbon sebesar ${formatRupiah(amountNum)} untuk ${kasbonFormData.employeeName} berhasil dicatat!\n\nKasbon ini otomatis memotong Slip Gaji Sabtuan minggu ini dan tercatat di Buku Kas Keuangan.`);
      setIsKasbonModalOpen(false);
      refreshData();
    } catch (err: any) {
      alert(`Gagal mencatat kasbon: ${err?.message || 'Terjadi kesalahan'}`);
    } finally {
      setKasbonFormData(prev => ({ ...prev, isSubmitting: false }));
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. BANNER UTAMA RUANG PRODUKSI & WORKSTATION COMMAND */}
      <div className="rounded-2xl border border-indigo-900/40 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-5">
          {/* Header Info & Badges */}
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-black text-emerald-300 border border-emerald-500/30 shadow-2xs">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Sistem Meja Produksi & Antrean SPK</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs font-bold text-indigo-300 border border-indigo-500/30">
                <TrendingUp className="h-3 w-3 text-indigo-400" />
                <span>Sinkron Cash Flow & Audit HPP</span>
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/30 border border-indigo-400/30 text-indigo-300 shadow-2xs">
                <Shirt className="h-5 w-5" />
              </div>
              <span>Ruang Produksi: Meja Kerja & Antrean SPK</span>
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Monitoring beban kerja tiap meja, antrean pengerjaan SPK, estimasi penyelesaian, dan integrasi upah sabtuan borongan otomatis.
            </p>
          </div>

          {/* Action Toolbar Cluster */}
          <div className="flex flex-col sm:flex-row xl:flex-col items-stretch sm:items-center xl:items-end gap-2.5 w-full xl:w-auto shrink-0">
            {/* Primary Actions Row */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleOpenNewTaskModal()}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-4 py-2 text-xs font-black shadow-md shadow-emerald-950/40 border border-emerald-400/40 transition-all active:scale-95 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>+ Tugaskan SPK Baru</span>
              </button>

              <button
                type="button"
                onClick={() => setIsTvModeOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-3.5 py-2 text-xs font-black shadow-md shadow-indigo-950/40 border border-purple-400/40 transition-all active:scale-95 cursor-pointer"
                title="Buka Mode Layar TV Workshop (Andon Board Fullscreen)"
              >
                <Tv className="h-4 w-4 text-purple-200 animate-pulse" />
                <span>Layar TV Workshop</span>
                <span className="rounded bg-white/20 text-[9px] px-1.5 py-0.5 font-mono">LIVE TV</span>
              </button>
            </div>

            {/* Secondary Actions Row */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setIsWorkstationModalOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors cursor-pointer"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-indigo-300" />
                <span>+ Tambah Meja Kerja</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenKasbonModal()}
                className="flex items-center gap-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 px-3 py-1.5 text-xs font-bold text-amber-200 shadow-2xs transition-colors cursor-pointer"
                title="Catat Kasbon Tenaga Kerja Borongan (Langsung Potong Sabtuan & Masuk Buku Kas)"
              >
                <HandCoins className="h-3.5 w-3.5 text-amber-300" />
                <span>+ Catat Kasbon Tukang</span>
              </button>

              {onNavigateToPayroll && (
                <button
                  type="button"
                  onClick={onNavigateToPayroll}
                  className="flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors cursor-pointer"
                >
                  <Wallet className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Payroll Sabtuan</span>
                </button>
              )}

              {allocations.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Kosongkan semua data SPK di meja produksi? Anda akan dapat menginput ulang seluruh pekerjaan secara riil dari awal.')) {
                      clearAllProductionJobAllocations();
                      refreshData();
                    }
                  }}
                  className="flex items-center gap-1 rounded-xl hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 border border-transparent hover:border-rose-500/30 px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                  title="Hapus data bawaan untuk input dari awal secara riil"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Kosongkan Meja</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. METRIK EKSEKUTIF LANTAI PRODUKSI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Meja Produksi Aktif</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <LayoutGrid className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {workstations.length} Meja
          </div>
          <p className="text-[10px] text-slate-500 mt-1 font-medium">
            Pak Engkas & Tim Operator
          </p>
        </div>

        <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-4 shadow-xs hover:border-blue-300 transition-colors">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">SPK di Workshop</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
              <Package className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="text-2xl font-black text-blue-900 font-mono">
            {kpiMetrics.uniqueSpks} SPK
          </div>
          <p className="text-[10px] text-blue-700 mt-1 font-semibold">
            {kpiMetrics.totalJobs} alokasi pengerjaan
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 shadow-xs hover:border-amber-300 transition-colors">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Sedang Dikerjakan</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <Clock className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-900 font-mono">
            {kpiMetrics.totalPcsWip} Pcs
          </div>
          <p className="text-[10px] text-amber-700 mt-1 font-semibold">
            Aktif di mesin & dalam antrean
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 shadow-xs hover:border-emerald-300 transition-colors">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">Pcs Selesai Dibereskan</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-800 font-mono">
            {kpiMetrics.totalPcsDone} Pcs
          </div>
          <p className="text-[10px] text-emerald-700 mt-1 font-semibold">
            Siap cair gajian sabtuan
          </p>
        </div>

        <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-br from-emerald-50 via-teal-50/60 to-emerald-100/50 p-4 shadow-xs hover:border-emerald-500 transition-all">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-900">Upah Siap Cair Sabtuan</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-2xs">
              <Wallet className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-700 font-mono truncate tracking-tight">
            {formatRupiah(kpiMetrics.totalUnpaidSabtuan)}
          </div>
          <p className="text-[10px] text-emerald-800 mt-1 font-bold">
            Siap masuk Cash Flow & HPP
          </p>
        </div>
      </div>

      {/* 3. SWITCHER MODE TAMPILAN & FILTER */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 w-full md:w-auto flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setViewTab('MEJA_KOLOM')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-black transition-all cursor-pointer ${
                viewTab === 'MEJA_KOLOM'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>Meja Produksi & Antrean (Kolom)</span>
              <span className={`rounded-full text-[10px] px-2 py-0.2 font-bold ${viewTab === 'MEJA_KOLOM' ? 'bg-white text-indigo-900' : 'bg-slate-200 text-slate-700'}`}>
                {workstations.length} Meja
              </span>
            </button>

            <button
              type="button"
              onClick={() => setViewTab('BY_SPK')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                viewTab === 'BY_SPK'
                  ? 'bg-white text-indigo-900 shadow-xs ring-1 ring-indigo-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Package className="h-4 w-4 text-indigo-600" />
              <span>Pantau Per SPK</span>
            </button>

            <button
              type="button"
              onClick={() => setViewTab('BY_WORKER')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                viewTab === 'BY_WORKER'
                  ? 'bg-white text-indigo-900 shadow-xs ring-1 ring-indigo-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-4 w-4 text-emerald-600" />
              <span>Pantau Per Tukang</span>
            </button>

            <button
              type="button"
              onClick={() => setViewTab('TABLE')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                viewTab === 'TABLE'
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table className="h-4 w-4 text-slate-500" />
              <span>Tabel Detail</span>
            </button>
          </div>

          {/* Info Siklus Sabtuan */}
          <div className="flex items-center gap-2 self-stretch md:self-auto justify-between md:justify-end">
            <span className="text-xs font-bold text-slate-500">Periode Tutup Buku:</span>
            <input
              type="date"
              value={selectedSaturdayDate}
              onChange={(e) => setSelectedSaturdayDate(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-white focus:bg-white px-3 py-1.5 text-xs font-mono font-bold text-slate-800 shadow-2xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
            />
          </div>
        </div>

        {/* Filter Pencarian & Tahap */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari No SPK, Pelanggan, atau Nama Tukang..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 hover:bg-white focus:bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={selectedStageFilter}
              onChange={(e) => setSelectedStageFilter(e.target.value)}
              className="w-full sm:w-auto rounded-xl border border-slate-200 bg-slate-50 hover:bg-white focus:bg-white px-3 py-2 text-xs font-bold text-slate-800 shadow-2xs focus:ring-2 focus:ring-indigo-500 cursor-pointer transition-colors"
            >
              <option value="ALL">Semua Tahapan Pengerjaan</option>
              <option value="POLA">Bikin Pola (Pattern Making)</option>
              <option value="CUTTING">Meja Potong (Cutting)</option>
              <option value="SABLON">Sablon (DTF / Plastisol)</option>
              <option value="BORDIR">Bordir Komputer / Manual</option>
              <option value="JAHIT">Operator Jahit (Sewing)</option>
              <option value="FINISHING">Finishing, QC & Packing</option>
            </select>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. TAMPILAN UTAMA: MEJA PRODUKSI DALAM BENTUK KOLOM & ANTREAN JAHIT      */}
      {/* ========================================================================= */}
      {viewTab === 'MEJA_KOLOM' && (
        <div className="space-y-4">
          {/* Scrollable Container Kolom Meja Produksi */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-start">
            {workstations.map((ws) => {
              const load = calculateWorkstationLoad(ws, filteredAllocations);
              const activeMockup = resolveJobMockupUrl(load.activeAllocation);

              return (
                <div
                  key={ws.id}
                  className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden flex flex-col hover:border-indigo-300 transition-all"
                >
                  {/* HEADER KOLOM MEJA PRODUKSI */}
                  <div className="p-4 bg-gradient-to-b from-slate-50 via-slate-50 to-slate-100/80 border-b border-slate-200 space-y-3">
                    {/* BARIS 1: AVATAR + NAMA MEJA & SUBTITLE (KIRI) | TOOLS AKSI MEJA (KANAN) */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 text-white font-black text-xs shrink-0 shadow-xs border border-indigo-500/30">
                          {getOperatorInitials(ws.operatorName, ws.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 
                            className="font-black text-slate-900 text-sm leading-snug line-clamp-1" 
                            title={ws.name}
                          >
                            {ws.name}
                          </h3>
                          <span className="text-[11px] font-semibold text-indigo-700 block truncate">
                            PJ: <span className="font-bold">{ws.operatorName}</span> &bull; <span className="text-slate-500 font-normal">{ws.specialty}</span>
                          </span>
                        </div>
                      </div>

                      {/* Micro-toolbar Aksi Meja (Pencil Edit, Trash Hapus, + Tugaskan SPK) */}
                      <div className="flex items-center gap-1 shrink-0 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditWorkstation(ws)}
                          className="text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 p-1.5 rounded-lg border border-transparent hover:border-indigo-200 transition-colors cursor-pointer"
                          title="Ubah / Edit Meja Produksi"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteWorkstation(ws)}
                          className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                          title="Hapus Meja Produksi"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenNewTaskModal(undefined, ws.stageCategory === 'ALL' ? 'JAHIT' : ws.stageCategory, ws.id)}
                          className="rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-600 hover:text-white p-1.5 transition-colors cursor-pointer"
                          title="Tugaskan SPK ke meja ini"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* BARIS 2: BADGE ORNAMEN TAHAP MEJA & STATUS BEBAN KERJA */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <MejaOrnamentBadge 
                        stage={load.activeAllocation?.stage || (ws.stageCategory !== 'ALL' ? ws.stageCategory : undefined)}
                        nameOrStage={load.activeAllocation ? undefined : ws.name}
                        isHeaderActive={Boolean(load.activeAllocation)}
                        variant="column-header" 
                      />

                      <span className={`inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-lg border ${
                        load.workloadStatus === 'SAFE' 
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : load.workloadStatus === 'HEAVY'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200 animate-pulse'
                      }`}>
                        {load.workloadStatus === 'OVERLOAD' && <Flame className="h-3 w-3 text-rose-600" />}
                        <span>{load.workloadStatusLabel}</span>
                      </span>
                    </div>

                    {/* BARIS 3: METRIK BEBAN KERJA & ESTIMASI WAKTU PENYELESAIAN MEJA */}
                    <div className="grid grid-cols-3 gap-2 bg-white p-2.5 rounded-xl border border-slate-200 text-center shadow-2xs">
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Beban SPK</span>
                        <span className="text-xs font-mono font-black text-slate-900">{load.totalSpkCount} SPK</span>
                      </div>
                      <div className="border-x border-slate-100">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Total Kuantiti</span>
                        <span className="text-xs font-mono font-black text-indigo-900">{load.totalPcsAll} Pcs</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Estimasi Waktu</span>
                        <span className="text-xs font-bold text-slate-800">
                          {load.estimatedWorkingDays > 0 ? `${load.estimatedWorkingDays} Hari (~${load.estimatedWeeks} Mgg)` : 'Kosong'}
                        </span>
                      </div>
                    </div>

                    {/* BARIS 4: TOMBOL CEPAT KASBON & SLIP GAJI SABTUAN */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleOpenKasbonModal(ws.operatorName, ws.operatorEmployeeId)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                        title={`Catat kasbon cepat untuk ${ws.operatorName}`}
                      >
                        <Coins className="h-3.5 w-3.5 text-amber-600" />
                        <span>+ Kasbon</span>
                      </button>

                      {onOpenWorkerPayslip && (
                        <button
                          type="button"
                          onClick={() => onOpenWorkerPayslip(ws.operatorName, selectedSaturdayDate)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                          title={`Buka slip gaji sabtuan ${ws.operatorName}`}
                        >
                          <FileText className="h-3.5 w-3.5 text-indigo-600" />
                          <span>Slip Gaji Sabtuan</span>
                        </button>
                      )}
                    </div>

                    {/* BARIS 5: KOTAK AKUMULASI UPAH SABTUAN & TOMBOL CAIRKAN KE KAS & HPP */}
                    <div className="rounded-xl bg-slate-900 text-white p-3 flex items-center justify-between gap-3 shadow-xs">
                      <div>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-300 block">
                          Upah Siap Cair (Sabtuan):
                        </span>
                        <span className="text-sm font-black font-mono text-emerald-400">
                          {formatRupiah(load.totalUnpaidWages)}
                        </span>
                        <span className="text-[9px] text-slate-400 block">
                          Dari {load.completedAllocations.filter(a => !a.isPaidOut).length} SPK selesai
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={load.totalUnpaidWages <= 0}
                        onClick={() => handleOpenDisburseModal(ws)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-black transition-all flex items-center gap-1.5 ${
                          load.totalUnpaidWages > 0
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm cursor-pointer active:scale-95'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                        }`}
                        title={load.totalUnpaidWages > 0 ? 'Cairkan upah sabtuan & sinkron ke Buku Kas serta Audit HPP SPK' : 'Belum ada upah yang selesai untuk dicairkan'}
                      >
                        <DollarSign className="h-3.5 w-3.5" />
                        <span>Cairkan Sabtuan</span>
                      </button>
                    </div>
                  </div>

                  {/* BODY KOLOM: DAFTAR KARTU ANTREAN SPK DI MEJA INI */}
                  <div className="p-4 space-y-4 bg-slate-50/50 min-h-[380px]">
                    {/* 1. BAGIAN: SEDANG DIKERJAKAN (AKTIF DI MESIN) */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                          <Play className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                          <span>1. Sedang Dikerjakan (Aktif di Mesin)</span>
                        </span>
                        {load.activeAllocation && (
                          <span className="rounded-full bg-emerald-100 text-emerald-800 text-[9px] px-2 py-0.2 font-black border border-emerald-300">
                            Aktif
                          </span>
                        )}
                      </div>

                      {load.activeAllocation ? (
                        <div className="rounded-xl border-2 border-emerald-400 bg-white p-3 shadow-sm space-y-2.5 relative hover:border-emerald-500 transition-all overflow-hidden group">
                          {/* Ornamen Meja di Pojok Kanan Atas Kartu (Watermark Halus) */}
                          <MejaOrnamentBadge 
                            stage={load.activeAllocation.stage}
                            nameOrStage={load.activeAllocation.stageLabel} 
                            variant="watermark" 
                          />

                          <div className="flex items-start gap-2.5 relative z-10">
                            {/* Mockup Gambar Thumbnail (Clickable untuk Zoom / Buka Detail SPK) */}
                            <div 
                              onClick={() => setInspectedJob(load.activeAllocation!)}
                              className="relative shrink-0 cursor-pointer group"
                              title="Klik untuk melihat Mockup Gambar & Rincian Size Lengkap"
                            >
                              {activeMockup ? (
                                <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-emerald-200 bg-white shadow-2xs group-hover:border-indigo-500 transition-all relative flex items-center justify-center p-0.5">
                                  <AutoWhiteMockupImage 
                                    src={activeMockup} 
                                    alt={load.activeAllocation.spkNumber} 
                                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                                  />
                                  <div className="absolute inset-0 bg-slate-900/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-slate-700">
                                    <Eye className="h-4 w-4" />
                                  </div>
                                </div>
                              ) : (
                                <div className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-slate-400 group-hover:border-indigo-400 text-center p-1">
                                  <Shirt className="h-6 w-6 text-slate-300" />
                                  <span className="text-[8px] font-bold mt-0.5">Mockup</span>
                                </div>
                              )}
                              <span className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-full p-0.5 shadow-xs">
                                <Sparkles className="h-2.5 w-2.5" />
                              </span>
                            </div>

                            {/* Info SPK & Detail */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => setInspectedJob(load.activeAllocation!)}
                                  className="font-mono font-black text-indigo-950 text-xs hover:text-indigo-600 hover:underline text-left cursor-pointer flex items-center gap-1"
                                  title="Klik untuk melihat mockup & size lengkap"
                                >
                                  <span>{load.activeAllocation.spkNumber}</span>
                                  <ExternalLink className="h-2.5 w-2.5 text-indigo-400" />
                                </button>
                                <span className="rounded bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10px] font-bold px-1.5 py-0.2">
                                  {load.activeAllocation.stageLabel}
                                </span>
                                {load.activeAllocation.isPartialBatch && (
                                  <span className="rounded bg-amber-100 border border-amber-300 text-amber-900 text-[9px] font-black px-1.5 py-0.2">
                                    Tahap {load.activeAllocation.batchNumber || 1}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-bold text-slate-800 mt-0.5 truncate">
                                {load.activeAllocation.customerName}
                              </p>
                              <p className="text-[11px] text-slate-500 line-clamp-1">
                                {load.activeAllocation.itemModel}
                              </p>

                              {/* RINCIAN SIZE / UKURAN */}
                              {load.activeAllocation.sizeBreakdown && (
                                <div className="flex items-center gap-1 flex-wrap mt-1">
                                  <span className="text-[10px] font-bold text-slate-500 flex items-center gap-0.5">
                                    <Scissors className="h-2.5 w-2.5 text-indigo-600" />
                                    <span>Size:</span>
                                  </span>
                                  <span className="font-mono font-bold text-[10px] text-indigo-950 bg-indigo-50 border border-indigo-200/80 rounded px-1.5 py-0.5">
                                    {load.activeAllocation.sizeBreakdown}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Tombol Selesai & Ornamen Meja di Pojok Kanan Kartu */}
                            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0 self-start">
                              <MejaOrnamentBadge 
                                stage={load.activeAllocation.stage}
                                nameOrStage={load.activeAllocation.stageLabel} 
                                variant="card-badge" 
                              />
                              <button
                                type="button"
                                onClick={() => handleOpenCompletionModal(load.activeAllocation!)}
                                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 text-[10px] font-black shadow-xs transition-all flex items-center gap-1 cursor-pointer shrink-0"
                                title="Tandai pengerjaan beres atau setor sebagian gajihan Sabtu"
                              >
                                <Check className="h-3 w-3" />
                                <span>Selesai</span>
                              </button>
                            </div>
                          </div>

                          {/* Info Beban & Target Selesai */}
                          <div className="rounded-lg bg-slate-50 p-2 border border-slate-200 text-xs flex items-center justify-between">
                            <div>
                              <span className="text-slate-400 text-[10px] block">Jumlah Dikerjakan</span>
                              <span className="font-mono font-black text-slate-900">
                                {load.activeAllocation.qtyPcs} {load.activeAllocation.stage === 'POLA' ? 'Size Pola' : 'Pcs'}
                                {load.activeAllocation.originalTotalQty && load.activeAllocation.originalTotalQty !== load.activeAllocation.qtyPcs && (
                                  <span className="text-[10px] text-slate-400 font-normal ml-1">
                                    (dari {load.activeAllocation.originalTotalQty} {load.activeAllocation.stage === 'POLA' ? 'size' : 'pcs'})
                                  </span>
                                )}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-slate-400 text-[10px] block">Target Selesai</span>
                              <span className="font-bold text-indigo-900">{formatIndoDayDate(load.activeAllocation.targetDeadline)}</span>
                            </div>
                          </div>

                          {/* Ongkos Upah */}
                          <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                            <span className="text-slate-500 font-medium">Ongkos Upah:</span>
                            <span className="font-mono font-black text-emerald-800">
                              {formatRupiah(load.activeAllocation.totalWage)} ({formatRupiah(load.activeAllocation.wageRatePerPcs)}/{load.activeAllocation.stage === 'POLA' ? 'size' : 'pcs'})
                            </span>
                          </div>

                          {/* Action Toolbar */}
                          <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-1 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {/* Tombol Lihat Detail Mockup & Size */}
                              <button
                                type="button"
                                onClick={() => setInspectedJob(load.activeAllocation!)}
                                className="rounded-lg bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-900 px-2 py-1 text-[10px] font-black flex items-center gap-1 transition-colors cursor-pointer"
                                title="Lihat foto mockup desain dan rincian size lengkap"
                              >
                                <Eye className="h-3 w-3 text-purple-700" />
                                <span>Mockup & Size</span>
                              </button>

                              {/* Tombol Oper ke Meja Lain (Penyelamat Deadline) */}
                              <button
                                type="button"
                                onClick={() => handleOpenTransferModal(load.activeAllocation!)}
                                className="rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 px-2 py-1 text-[10px] font-black flex items-center gap-1 transition-colors cursor-pointer"
                                title="Oper pesanan ini ke meja kerja lain agar deadline terkejar"
                              >
                                <ArrowRightLeft className="h-3 w-3 text-amber-700" />
                                <span>Oper Meja</span>
                              </button>

                              {/* Tombol Setor Sabtuan Parsial */}
                              <button
                                type="button"
                                onClick={() => handleOpenCompletionModal(load.activeAllocation!, 'PARTIAL')}
                                className="rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-900 px-2 py-1 text-[10px] font-black flex items-center gap-1 transition-colors cursor-pointer"
                                title="Setor sebagian kuantiti yang sudah beres minggu ini untuk dicairkan hari Sabtu"
                              >
                                <Coins className="h-3 w-3 text-indigo-700" />
                                <span>Setor Sabtuan</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleSendWhatsAppToWorker(load.activeAllocation!)}
                                className="p-1 text-slate-400 hover:text-emerald-600 rounded transition-colors cursor-pointer"
                                title="Kirim tugas ke WhatsApp"
                              >
                                <Send className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(load.activeAllocation!)}
                                className="p-1 text-slate-400 hover:text-indigo-600 rounded transition-colors cursor-pointer"
                                title="Edit tugas"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Hapus alokasi SPK ${load.activeAllocation!.spkNumber} dari meja ini?`)) {
                                    deleteProductionJobAllocation(load.activeAllocation!.id);
                                    refreshData();
                                  }
                                }}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                                title="Hapus tugas dari meja kerja"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-4 text-center">
                          <p className="text-xs text-slate-400">Meja sedang kosong / belum ada SPK aktif di mesin.</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">Pilih salah satu SPK di bawah untuk mulai dikerjakan.</p>
                        </div>
                      )}
                    </div>

                    {/* 2. BAGIAN: DALAM ANTREAN (MENUNGGU GILIRAN) */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-500" />
                          <span>2. Dalam Antrean ({load.queuedAllocations.length} SPK Menunggu)</span>
                        </span>
                      </div>

                      <div className="space-y-2">
                        {load.queuedAllocations.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-200 bg-white/40 p-3 text-center text-slate-400 text-[11px]">
                            Tidak ada antrean tunggu di meja ini.
                          </div>
                        ) : (
                          load.queuedAllocations.map((alloc, idx) => {
                            const queuedMockup = resolveJobMockupUrl(alloc);
                            return (
                            <div
                              key={alloc.id}
                              className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs hover:border-indigo-300 transition-all space-y-2 relative overflow-hidden group"
                            >
                              {/* Ornamen Meja di Pojok Kanan Kartu Antrean */}
                              <MejaOrnamentBadge 
                                stage={alloc.stage}
                                nameOrStage={alloc.stageLabel} 
                                variant="watermark" 
                              />

                              <div className="flex items-start justify-between gap-2 relative z-10">
                                <div className="flex items-start gap-2 min-w-0">
                                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-slate-100 text-slate-700 font-mono font-bold text-[10px] shrink-0 border border-slate-200 mt-0.5">
                                    #{idx + 1}
                                  </span>

                                  {/* Mockup Thumbnail Queued */}
                                  <div
                                    onClick={() => setInspectedJob(alloc)}
                                    className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0 cursor-pointer hover:border-indigo-500 transition-all relative group flex items-center justify-center p-0.5"
                                    title="Klik untuk lihat mockup & size lengkap"
                                  >
                                    {queuedMockup ? (
                                      <AutoWhiteMockupImage 
                                        src={queuedMockup} 
                                        alt={alloc.spkNumber} 
                                        className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
                                        <Shirt className="h-4 w-4" />
                                      </div>
                                    )}
                                  </div>

                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1 flex-wrap">
                                      <button
                                        type="button"
                                        onClick={() => setInspectedJob(alloc)}
                                        className="font-mono font-bold text-slate-900 text-xs hover:text-indigo-600 hover:underline text-left cursor-pointer"
                                        title="Klik untuk lihat detail SPK & mockup"
                                      >
                                        {alloc.spkNumber}
                                      </button>
                                      <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1 rounded">
                                        {alloc.qtyPcs} {alloc.stage === 'POLA' ? 'Size Pola' : 'Pcs'}
                                      </span>
                                      {alloc.isPartialBatch && (
                                        <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1 rounded border border-amber-200">
                                          Tahap {alloc.batchNumber || 1}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] font-semibold text-slate-700 leading-tight truncate">
                                      {alloc.customerName}
                                    </p>
                                    <p className="text-[10px] text-slate-400 truncate max-w-[150px]">
                                      {alloc.itemModel}
                                    </p>
                                    {alloc.sizeBreakdown && (
                                      <p className="text-[10px] font-mono font-bold text-indigo-800 mt-0.5 truncate">
                                        Size: {alloc.sizeBreakdown}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <MejaOrnamentBadge 
                                    stage={alloc.stage}
                                    nameOrStage={alloc.stageLabel} 
                                    variant="card-badge" 
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      activateJobOnMachine(alloc.id);
                                      refreshData();
                                    }}
                                    className="rounded-lg bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[10px] font-black transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                                    title="Jadikan SPK ini sedang dikerjakan (aktif di mesin sekarang)"
                                  >
                                    <Play className="h-2.5 w-2.5" />
                                    <span>Kerjakan</span>
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                                <span>Target: <b className="text-slate-700">{formatIndoDayDate(alloc.targetDeadline)}</b></span>
                                <span className="font-mono font-bold text-emerald-800">{formatRupiah(alloc.totalWage)}</span>
                              </div>

                              {/* Action Footer Antrean: Oper Meja & Geser Urutan */}
                              <div className="flex items-center justify-between pt-1.5 border-t border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => handleOpenTransferModal(alloc)}
                                  className="rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 text-[9px] font-bold px-2 py-0.5 border border-amber-200 flex items-center gap-1 cursor-pointer"
                                  title="Oper ke meja lain jika antrean terlalu padat"
                                >
                                  <ArrowRightLeft className="h-2.5 w-2.5" />
                                  <span>Oper Meja</span>
                                </button>

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => changeJobQueueOrder(alloc.id, 'UP')}
                                    disabled={idx === 0}
                                    className={`p-1 rounded ${idx === 0 ? 'text-slate-300' : 'text-slate-500 hover:bg-slate-100 cursor-pointer'}`}
                                    title="Naikkan antrean"
                                  >
                                    <ChevronUp className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => changeJobQueueOrder(alloc.id, 'DOWN')}
                                    disabled={idx === load.queuedAllocations.length - 1}
                                    className={`p-1 rounded ${idx === load.queuedAllocations.length - 1 ? 'text-slate-300' : 'text-slate-500 hover:bg-slate-100 cursor-pointer'}`}
                                    title="Turunkan antrean"
                                  >
                                    <ChevronDown className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditModal(alloc)}
                                    className="p-1 text-slate-400 hover:text-indigo-600 rounded transition-colors cursor-pointer"
                                    title="Edit"
                                  >
                                    <Edit3 className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (confirm(`Hapus alokasi SPK ${alloc.spkNumber} dari antrean meja ini?`)) {
                                        deleteProductionJobAllocation(alloc.id);
                                        refreshData();
                                      }
                                    }}
                                    className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                                    title="Hapus tugas dari antrean"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* 3. BAGIAN: SUDAH SELESAI (SIAP CAIR & SUDAH DICAIRKAN) */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          <span>3. Selesai ({load.completedAllocations.length} SPK)</span>
                        </span>
                      </div>

                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {load.completedAllocations.length === 0 ? (
                          <p className="text-[10px] text-slate-400 italic text-center py-2">Belum ada pekerjaan selesai.</p>
                        ) : (
                          load.completedAllocations.map((alloc) => {
                            const doneMockup = resolveJobMockupUrl(alloc);
                            return (
                            <div
                              key={alloc.id}
                              className="rounded-lg border border-slate-200 bg-white p-2 text-xs flex items-center justify-between gap-2 hover:border-indigo-300 transition-colors"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {doneMockup ? (
                                  <AutoWhiteMockupImage 
                                    src={doneMockup} 
                                    alt={alloc.spkNumber} 
                                    onClick={() => setInspectedJob(alloc)}
                                    className="w-8 h-8 rounded-md object-contain border border-slate-200 cursor-pointer shrink-0 hover:scale-105 transition-transform p-0.5" 
                                    title="Lihat mockup & detail SPK"
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                                    <Check className="h-3 w-3 text-emerald-600" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1 flex-wrap">
                                    <button
                                      type="button"
                                      onClick={() => setInspectedJob(alloc)}
                                      className="font-mono font-bold text-slate-900 leading-tight hover:text-indigo-600 hover:underline text-left cursor-pointer"
                                      title="Klik untuk lihat detail SPK & mockup"
                                    >
                                      {alloc.spkNumber}
                                    </button>
                                    {alloc.isPartialBatch && (
                                      <span className="text-[8px] font-black text-amber-800 bg-amber-100 px-1 rounded">
                                        Tahap {alloc.batchNumber || 1}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] text-slate-500 block truncate">
                                    {alloc.qtyPcs} {alloc.stage === 'POLA' ? 'Size Pola' : 'Pcs'} &bull; {alloc.customerName}
                                    {alloc.sizeBreakdown && <span className="text-indigo-700 font-mono font-bold ml-1">({alloc.sizeBreakdown})</span>}
                                  </span>
                                </div>
                              </div>

                              <div className="text-right flex items-center gap-1.5 shrink-0">
                                <MejaOrnamentBadge 
                                  stage={alloc.stage}
                                  nameOrStage={alloc.stageLabel} 
                                  variant="card-badge" 
                                />
                                <div>
                                  <span className="font-mono font-bold text-emerald-800 text-xs block">
                                    {formatRupiah(alloc.totalWage)}
                                  </span>
                                  {alloc.isPaidOut ? (
                                    <span className="inline-block rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-[9px] font-bold px-1.5">
                                      ✓ Sudah Cair
                                    </span>
                                  ) : (
                                    <span className="inline-block rounded bg-amber-50 border border-amber-200 text-amber-800 text-[9px] font-bold px-1.5">
                                      Siap Sabtuan
                                    </span>
                                  )}
                                </div>

                                {!alloc.isPaidOut && (
                                  <button
                                    type="button"
                                    onClick={() => handleReopenJob(alloc)}
                                    className="p-1 text-slate-400 hover:text-amber-600 rounded transition-colors"
                                    title="Buka kembali pekerjaan ini ke mesin aktif (Undo selesai)"
                                  >
                                    <Undo2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW TAB 2: PANTAU PER SPK (ORDERAN WORKSHOP & SIAPA YANG NGERJAIN)      */}
      {/* ========================================================================= */}
      {viewTab === 'BY_SPK' && (
        <div className="space-y-4">
          {orders.map((order) => {
            const orderAllocs = filteredAllocations.filter(a => a.spkNumber === order.spkNumber);
            const totalWage = orderAllocs.reduce((s, a) => s + a.totalWage, 0);

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden hover:border-indigo-300 transition-all"
              >
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {order.mockupUrl ? (
                      <div 
                        onClick={() => setPreviewMockupUrl(order.mockupUrl)}
                        className="w-14 h-14 rounded-xl overflow-hidden border-2 border-indigo-200 bg-white shrink-0 cursor-pointer hover:border-indigo-500 shadow-2xs group relative flex items-center justify-center p-1"
                        title="Klik untuk memperbesar gambar mockup"
                      >
                        <AutoWhiteMockupImage 
                          src={order.mockupUrl} 
                          alt={order.spkNumber} 
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-slate-900/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-slate-700">
                          <Eye className="h-4 w-4" />
                        </div>
                      </div>
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-600 text-white font-black font-mono text-sm shrink-0">
                        SPK
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-black text-indigo-950 text-base">{order.spkNumber}</span>
                        <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700">
                          Total {order.totalQuantity || order.totalQty || order.quantity || 10} Pcs
                        </span>
                        {formatOrderSizeBreakdown(order) && (
                          <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-xs font-mono font-bold text-indigo-900">
                            Size: {formatOrderSizeBreakdown(order)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-700 mt-0.5">
                        {order.customerName} &bull; <span className="text-slate-500 font-normal">{order.itemModel || order.productType}</span>
                        {order.fabric ? ` • Bahan: ${order.fabric}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                        Total Ongkos Tukang SPK Ini:
                      </span>
                      <span className="text-lg font-black text-emerald-800 font-mono">
                        {formatRupiah(totalWage)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenNewTaskModal(order.spkNumber)}
                      className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Tugaskan Pekerjaan</span>
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  {orderAllocs.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {orderAllocs.map((alloc) => {
                        const meta = PRODUCTION_STAGES_CONFIG[alloc.stage];
                        const isDone = alloc.status === 'COMPLETED';
                        const ws = workstations.find(w => w.id === alloc.workstationId);

                        return (
                          <div
                            key={alloc.id}
                            className={`rounded-xl border p-4 flex flex-col justify-between transition-all ${
                              isDone ? 'bg-emerald-50/40 border-emerald-200' : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${meta.badgeClass}`}>
                                  {meta.label}
                                </span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  isDone ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                }`}>
                                  {isDone ? 'Selesai' : 'Sedang Jalan'}
                                </span>
                              </div>

                              <div className="pt-1 flex items-start justify-between gap-1">
                                <div>
                                  <span className="font-bold text-sm text-slate-900 block">{alloc.assignedWorkerName}</span>
                                  <span className="text-[10px] text-indigo-700 font-semibold">{ws?.name || 'Meja Produksi'}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setInspectedJob(alloc)}
                                  className="text-[10px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-2 py-1 rounded-lg border border-purple-200 transition-colors flex items-center gap-1 cursor-pointer"
                                  title="Lihat foto mockup desain & size lengkap"
                                >
                                  <Eye className="h-3 w-3" />
                                  <span>Mockup</span>
                                </button>
                              </div>

                              <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 space-y-1 text-xs">
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Jumlah:</span>
                                  <span className="font-mono font-bold text-slate-900">
                                    {alloc.qtyPcs} {alloc.stage === 'POLA' ? 'Size Pola' : 'Pcs'}
                                    {alloc.originalTotalQty && alloc.originalTotalQty !== alloc.qtyPcs && (
                                      <span className="text-[10px] text-slate-400 font-normal ml-1">
                                        (dari {alloc.originalTotalQty} {alloc.stage === 'POLA' ? 'size' : 'pcs'})
                                      </span>
                                    )}
                                  </span>
                                </div>
                                {alloc.sizeBreakdown && (
                                  <div className="flex justify-between items-center">
                                    <span className="text-slate-500">Size:</span>
                                    <span className="font-mono font-bold text-indigo-900 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">
                                      {alloc.sizeBreakdown}
                                    </span>
                                  </div>
                                )}
                                {alloc.isPartialBatch && (
                                  <div className="flex justify-between items-center text-amber-800">
                                    <span>Status:</span>
                                    <span className="font-bold bg-amber-100 px-1 rounded text-[10px]">
                                      Tahap {alloc.batchNumber || 1}
                                    </span>
                                  </div>
                                )}
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Target:</span>
                                  <span className="font-bold text-indigo-900">{formatIndoDayDate(alloc.targetDeadline)}</span>
                                </div>
                                <div className="flex justify-between font-bold border-t border-slate-200 pt-1">
                                  <span className="text-slate-700">Subtotal Upah:</span>
                                  <span className="font-mono font-black text-emerald-800">{formatRupiah(alloc.totalWage)}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100">
                              <button
                                type="button"
                                onClick={() => handleOpenTransferModal(alloc)}
                                className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1 cursor-pointer"
                              >
                                <ArrowRightLeft className="h-3 w-3" />
                                <span>Oper Meja</span>
                              </button>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleSendWhatsAppToWorker(alloc)}
                                  className="p-1.5 text-slate-400 hover:text-emerald-600 rounded"
                                  title="WhatsApp"
                                >
                                  <Send className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(alloc)}
                                  className="p-1.5 text-slate-400 hover:text-indigo-600 rounded transition-colors cursor-pointer"
                                  title="Edit"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (confirm(`Hapus alokasi SPK ${alloc.spkNumber} dari meja ${alloc.assignedWorkerName}?`)) {
                                      deleteProductionJobAllocation(alloc.id);
                                      refreshData();
                                    }
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                                  title="Hapus penugasan"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-400">
                      Belum ada tukang yang ditugaskan untuk SPK ini. Klik [+ Tugaskan Pekerjaan] di atas untuk mulai.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW TAB 3: PANTAU PER TUKANG (REKAP GAJIAN SABTUAN)                      */}
      {/* ========================================================================= */}
      {viewTab === 'BY_WORKER' && (
        <div className="space-y-4">
          {officialWorkers.map((workerName) => {
            const workerAllocs = filteredAllocations.filter(a => a.assignedWorkerName.toLowerCase() === workerName.toLowerCase());
            const totalWage = workerAllocs.reduce((s, a) => s + a.totalWage, 0);
            const totalPcs = workerAllocs.reduce((s, a) => s + a.qtyPcs, 0);

            return (
              <div
                key={workerName}
                className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden hover:border-emerald-300 transition-all"
              >
                <div className="bg-gradient-to-r from-slate-50 via-emerald-50/30 to-slate-50 px-6 py-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white font-black text-lg shrink-0">
                      {workerName.slice(0, 1)}
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900">{workerName}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Siklus: <b className="text-slate-800">Setiap Hari Sabtu (Seminggu Sekali)</b> &bull; <span className="text-emerald-700 font-bold">✓ 100% Tersinkron ke Slip Gaji</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="bg-white px-4 py-2 rounded-xl border border-emerald-200 text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Total Upah:</span>
                      <span className="text-lg font-black text-emerald-800 font-mono">{formatRupiah(totalWage)}</span>
                      <span className="text-[10px] text-slate-500 block">{workerAllocs.length} SPK &bull; {totalPcs} Pcs</span>
                    </div>

                    {onOpenWorkerPayslip && (
                      <button
                        type="button"
                        onClick={() => onOpenWorkerPayslip(workerName, selectedSaturdayDate)}
                        className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-4 py-2.5 shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="h-4 w-4" />
                        <span>Lihat Slip Gaji</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-6">
                  {workerAllocs.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] border-b border-slate-200">
                          <tr>
                            <th className="p-3">No. SPK & Pemesan</th>
                            <th className="p-3">Model Pakaian</th>
                            <th className="p-3">Tahapan</th>
                            <th className="p-3 text-center">Qty Pcs</th>
                            <th className="p-3">Target Selesai</th>
                            <th className="p-3 text-right">Ongkos / Pcs</th>
                            <th className="p-3 text-right">Subtotal Upah</th>
                            <th className="p-3 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {workerAllocs.map((alloc) => (
                            <tr key={alloc.id} className="hover:bg-slate-50">
                              <td className="p-3 font-mono font-bold text-indigo-950">
                                <button
                                  type="button"
                                  onClick={() => setInspectedJob(alloc)}
                                  className="text-left hover:text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                                  title="Klik untuk melihat mockup gambar & rincian size"
                                >
                                  <span>{alloc.spkNumber}</span>
                                  <Eye className="h-3 w-3 text-indigo-400" />
                                </button>
                                {alloc.isPartialBatch && (
                                  <span className="text-[9px] font-bold text-amber-800 bg-amber-50 px-1 rounded border border-amber-200">
                                    Tahap {alloc.batchNumber || 1}
                                  </span>
                                )}
                              </td>
                              <td className="p-3 font-semibold text-slate-800">
                                <div>{alloc.itemModel}</div>
                                {alloc.sizeBreakdown && (
                                  <span className="text-[10px] font-mono font-bold text-indigo-700 block">
                                    Size: {alloc.sizeBreakdown}
                                  </span>
                                )}
                              </td>
                              <td className="p-3 font-bold text-slate-700">{alloc.stageLabel}</td>
                              <td className="p-3 text-center font-mono font-bold">
                                {alloc.qtyPcs} {alloc.stage === 'POLA' ? 'Size Pola' : 'Pcs'}
                                {alloc.originalTotalQty && alloc.originalTotalQty !== alloc.qtyPcs && (
                                  <span className="text-[9px] text-slate-400 block font-normal">
                                    (dari {alloc.originalTotalQty} {alloc.stage === 'POLA' ? 'size' : 'pcs'})
                                  </span>
                                )}
                              </td>
                              <td className="p-3 font-bold text-slate-900">{formatIndoDayDate(alloc.targetDeadline)}</td>
                              <td className="p-3 text-right font-mono">{formatRupiah(alloc.wageRatePerPcs)}</td>
                              <td className="p-3 text-right font-mono font-black text-emerald-800">{formatRupiah(alloc.totalWage)}</td>
                              <td className="p-3 text-center">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  alloc.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                }`}>
                                  {alloc.status === 'COMPLETED' ? 'Selesai' : 'Jalan'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-center text-xs text-slate-400 py-3">Belum ada pekerjaan untuk tukang ini.</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW TAB 4: TABEL DETAIL REKAPITULASI (SPREADSHEET FORMAT)                */}
      {/* ========================================================================= */}
      {viewTab === 'TABLE' && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-700 uppercase tracking-wider border-b border-slate-200 text-[11px] font-bold">
                <tr>
                  <th className="p-3">No. SPK & Pemesan</th>
                  <th className="p-3">Model Pakaian</th>
                  <th className="p-3">Tahapan</th>
                  <th className="p-3">Meja Produksi & Operator</th>
                  <th className="p-3 text-center">Qty (Pcs)</th>
                  <th className="p-3">Target Selesai</th>
                  <th className="p-3 text-right">Ongkos / Pcs</th>
                  <th className="p-3 text-right">Subtotal Upah</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center">Status Pencairan Kas</th>
                  <th className="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAllocations.map((alloc) => {
                  const ws = workstations.find(w => w.id === alloc.workstationId);

                  return (
                    <tr key={alloc.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => setInspectedJob(alloc)}
                          className="font-mono font-bold text-indigo-900 hover:text-indigo-600 hover:underline flex items-center gap-1 text-left cursor-pointer"
                          title="Klik untuk melihat mockup gambar & rincian size"
                        >
                          <span>{alloc.spkNumber}</span>
                          <Eye className="h-3 w-3 text-indigo-400" />
                        </button>
                        <span className="text-[11px] text-slate-500 block">{alloc.customerName}</span>
                        {alloc.isPartialBatch && (
                          <span className="text-[9px] font-bold text-amber-800 bg-amber-50 px-1 rounded border border-amber-200 inline-block mt-0.5">
                            Tahap {alloc.batchNumber || 1}
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-semibold text-slate-800">
                        <div>{alloc.itemModel}</div>
                        {alloc.sizeBreakdown && (
                          <span className="text-[10px] font-mono font-bold text-indigo-700 block">
                            Size: {alloc.sizeBreakdown}
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-bold text-slate-700">{alloc.stageLabel}</td>
                      <td className="p-3">
                        <span className="font-bold text-slate-900 block">{alloc.assignedWorkerName}</span>
                        <span className="text-[10px] text-slate-500">{ws?.name || '-'}</span>
                      </td>
                      <td className="p-3 text-center font-mono font-bold">
                        {alloc.qtyPcs} {alloc.stage === 'POLA' ? 'Size Pola' : 'Pcs'}
                        {alloc.originalTotalQty && alloc.originalTotalQty !== alloc.qtyPcs && (
                          <span className="text-[9px] text-slate-400 block font-normal">
                            (dari {alloc.originalTotalQty} {alloc.stage === 'POLA' ? 'size' : 'pcs'})
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-bold text-slate-900">{formatIndoDayDate(alloc.targetDeadline)}</td>
                      <td className="p-3 text-right font-mono">{formatRupiah(alloc.wageRatePerPcs)}</td>
                      <td className="p-3 text-right font-mono font-black text-emerald-800">{formatRupiah(alloc.totalWage)}</td>
                      <td className="p-3 text-center">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          alloc.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {alloc.status === 'COMPLETED' ? 'Selesai' : 'Jalan'}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        {alloc.isPaidOut ? (
                          <span className="rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-bold px-2 py-0.5">
                            Cair ke Kas & HPP
                          </span>
                        ) : (
                          <span className="rounded bg-slate-100 text-slate-600 text-[10px] font-medium px-2 py-0.5">
                            Belum Dicairkan
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenTransferModal(alloc)}
                            className="p-1 text-slate-400 hover:text-amber-600 rounded"
                            title="Oper ke Meja Lain"
                          >
                            <ArrowRightLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(alloc)}
                            className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                            title="Edit"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Hapus alokasi SPK ${alloc.spkNumber}?`)) {
                                deleteProductionJobAllocation(alloc.id);
                                refreshData();
                              }
                            }}
                            className="p-1 text-slate-300 hover:text-rose-600 rounded"
                            title="Hapus"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. MODAL FORM: PENUGASAN PEKERJAAN SPK & MEJA PRODUKSI                   */}
      {/* ========================================================================= */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-indigo-300 border border-white/10">
                  <Shirt className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight">
                    {editingAllocation ? 'Edit Penugasan Meja Produksi' : 'Tugaskan SPK ke Meja Produksi'}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Atur meja pengerjaan, kuantiti pcs, target deadline hari, dan ongkos upah
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsTaskModalOpen(false);
                  setEditingAllocation(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitTaskForm} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor SPK *
                  </label>
                  <select
                    value={formData.spkNumber}
                    onChange={(e) => {
                      const spk = e.target.value;
                      const matched = orders.find(o => o.spkNumber === spk);
                      if (matched) {
                        const matchedSizesList = getOrderSizesList(matched);
                        const isPola = formData.stage === 'POLA';
                        const detectedSizes = matchedSizesList.length > 0
                          ? (isPola 
                              ? matchedSizesList.map(s => s.size).join(', ') 
                              : matchedSizesList.map(s => `${s.size} ${s.qty}`).join(', '))
                          : (formatOrderSizeBreakdown(matched) || '');
                        const total = isPola
                          ? (matchedSizesList.length > 0 ? matchedSizesList.length : 1)
                          : (matchedSizesList.length > 0
                              ? matchedSizesList.reduce((s, x) => s + x.qty, 0)
                              : (matched.totalQuantity || matched.totalQty || matched.quantity || formData.qtyPcs));
                        setFormData(prev => ({
                          ...prev,
                          spkNumber: spk,
                          customerName: matched.customerName || prev.customerName,
                          customerPhone: matched.customerPhone || prev.customerPhone,
                          itemModel: matched.itemModel || matched.productType || prev.itemModel,
                          qtyPcs: total,
                          totalOrderQty: total,
                          sizeBreakdown: detectedSizes,
                        }));
                      } else {
                        setFormData(prev => ({ ...prev, spkNumber: spk }));
                      }
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                    required
                  >
                    <option value="">-- Pilih SPK Terdaftar --</option>
                    {orders.map(o => (
                      <option key={o.id} value={o.spkNumber}>
                        {o.spkNumber} - {o.customerName} ({o.itemModel || o.productType})
                      </option>
                    ))}
                    <option value="SPK-MANUAL">-- SPK Non-Katalog / Jahitan Luar --</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pilih Meja Produksi Pelaksana *
                  </label>
                  <select
                    value={formData.workstationId}
                    onChange={(e) => {
                      const wsId = e.target.value;
                      const matchedWs = workstations.find(w => w.id === wsId);
                      setFormData(prev => ({
                        ...prev,
                        workstationId: wsId,
                        assignedWorkerName: matchedWs?.operatorName || prev.assignedWorkerName,
                        stage: matchedWs && matchedWs.stageCategory !== 'ALL' ? matchedWs.stageCategory : prev.stage,
                      }));
                    }}
                    className="w-full rounded-xl border border-indigo-300 bg-indigo-50/40 px-3 py-2 text-xs font-bold text-indigo-950 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                    required
                  >
                    {workstations.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.operatorName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* KARTU PREVIEW SPK TERPILIH (GAMBAR MOCKUP, TOTAL KUANTITI & RINCIAN SIZE LENGKAP) */}
              {selectedOrderPreview && (
                <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/40 p-3.5 space-y-3 shadow-2xs">
                  <div className="flex items-start gap-3">
                    {/* Thumbnail Mockup Gambar */}
                    <div className="relative shrink-0 group">
                      {selectedOrderPreview.mockupUrl ? (
                        <div 
                          onClick={() => setPreviewMockupUrl(selectedOrderPreview.mockupUrl)}
                          className="w-20 h-20 rounded-xl overflow-hidden border-2 border-indigo-200 bg-white shadow-2xs cursor-pointer group-hover:border-indigo-500 transition-all relative flex items-center justify-center p-1"
                          title="Klik untuk memperbesar gambar mockup"
                        >
                          <AutoWhiteMockupImage 
                            src={selectedOrderPreview.mockupUrl} 
                            alt={selectedOrderPreview.spkNumber} 
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                          />
                          <div className="absolute inset-0 bg-slate-900/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-slate-700">
                            <Eye className="h-4 w-4" />
                          </div>
                        </div>
                      ) : (
                        <div className="w-20 h-20 rounded-xl border-2 border-dashed border-indigo-200 bg-white flex flex-col items-center justify-center text-indigo-400 text-center p-1">
                          <Shirt className="h-7 w-7 text-indigo-300" />
                          <span className="text-[9px] font-bold mt-0.5">No Mockup</span>
                        </div>
                      )}
                      {selectedOrderPreview.mockupUrl && (
                        <span className="absolute -bottom-1 -right-1 bg-indigo-600 text-white rounded-full p-0.5 shadow-xs">
                          <Sparkles className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>

                    {/* Info Ringkas SPK & Total Pcs */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-black text-indigo-950 text-xs">
                          {selectedOrderPreview.spkNumber}
                        </span>
                        <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 border border-emerald-300">
                          Total {selectedOrderPreview.totalQuantity || selectedOrderPreview.totalQty || selectedOrderPreview.quantity || 1} Pcs
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-800 mt-0.5 truncate">
                        {selectedOrderPreview.customerName}
                      </p>
                      <p className="text-[11px] text-slate-600 line-clamp-1">
                        {selectedOrderPreview.itemModel || selectedOrderPreview.productType}
                        {selectedOrderPreview.fabric ? ` • Bahan: ${selectedOrderPreview.fabric}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Rincian Seluruh Size SPK */}
                  <div className="rounded-xl border border-indigo-100 bg-white p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] flex-wrap gap-1">
                      <span className="font-bold text-slate-700 flex items-center gap-1">
                        <Tag className="h-3 w-3 text-indigo-600" />
                        <span>Rincian Size Asli dari SPK:</span>
                      </span>
                      <div className="flex items-center gap-2">
                        {formData.stage === 'POLA' && selectedOrderSizesList.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const sizeNames = selectedOrderSizesList.map(s => s.size).join(', ');
                              const count = selectedOrderSizesList.length;
                              setFormData(prev => ({
                                ...prev,
                                sizeBreakdown: sizeNames,
                                qtyPcs: count,
                                totalOrderQty: count,
                              }));
                            }}
                            className="text-[10px] font-bold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                            title="Otomatis hitung berapa size pola yang dibuat"
                          >
                            Hitung Otomatis Size Pola ({selectedOrderSizesList.length} Size Pola)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (formData.stage === 'POLA') {
                              const sizeNames = selectedOrderSizesList.length > 0
                                ? selectedOrderSizesList.map(s => s.size).join(', ')
                                : formatOrderSizeBreakdown(selectedOrderPreview);
                              const count = selectedOrderSizesList.length > 0 ? selectedOrderSizesList.length : 1;
                              setFormData(prev => ({
                                ...prev,
                                sizeBreakdown: sizeNames,
                                qtyPcs: count,
                                totalOrderQty: count,
                              }));
                            } else {
                              const allBreakdown = selectedOrderSizesList.length > 0
                                ? selectedOrderSizesList.map(s => `${s.size} ${s.qty}`).join(', ')
                                : formatOrderSizeBreakdown(selectedOrderPreview);
                              const total = selectedOrderSizesList.length > 0
                                ? selectedOrderSizesList.reduce((sum, s) => sum + s.qty, 0)
                                : (selectedOrderPreview.totalQuantity || selectedOrderPreview.totalQty || selectedOrderPreview.quantity || formData.qtyPcs);
                              setFormData(prev => ({
                                ...prev,
                                sizeBreakdown: allBreakdown,
                                qtyPcs: total,
                                totalOrderQty: total,
                              }));
                            }
                          }}
                          className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                        >
                          {formData.stage === 'POLA' ? 'Terapkan ke Form Pola' : 'Terapkan Size & Qty ke Form'}
                        </button>
                      </div>
                    </div>

                    {/* Chips Tiap Ukuran (Otomatis Menyesuaikan Kuantiti Pcs Saat Diklik) */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {selectedOrderSizesList.length > 0 ? (
                        selectedOrderSizesList.map((sz, idx) => {
                          const isSelected = isSizeSelectedInBreakdown(formData.sizeBreakdown, sz.size);
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                const res = handleSizeChipToggle(
                                  formData.sizeBreakdown,
                                  sz,
                                  selectedOrderSizesList,
                                  formData.stage === 'POLA'
                                );
                                setFormData(prev => ({
                                  ...prev,
                                  sizeBreakdown: res.breakdown,
                                  qtyPcs: res.qty > 0 ? res.qty : 1,
                                  totalOrderQty: prev.stage === 'POLA' ? (res.qty > 0 ? res.qty : 1) : prev.totalOrderQty,
                                }));
                              }}
                              className={`inline-flex items-center gap-1 font-mono text-[11px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs ring-2 ring-indigo-300 font-black'
                                  : 'bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-900 border-slate-200 hover:border-indigo-300 font-bold'
                              }`}
                              title={formData.stage === 'POLA' ? `Klik untuk memilih size pola ${sz.size}` : `Klik untuk memilih size ${sz.size} (${sz.qty} pcs) - kuantiti otomatis terisi`}
                            >
                              <span className={isSelected ? 'text-indigo-100 font-black' : 'text-indigo-700 font-bold'}>{sz.size}:</span>
                              <span>{formData.stage === 'POLA' ? 'Pola' : `${sz.qty} pcs`}</span>
                            </button>
                          );
                        })
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">
                          {formatOrderSizeBreakdown(selectedOrderPreview) || 'All Size / Tidak ada rincian ukuran khusus.'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Model Pakaian & Bahan
                </label>
                <input
                  type="text"
                  value={formData.itemModel}
                  onChange={(e) => setFormData({ ...formData, itemModel: e.target.value })}
                  placeholder="Contoh: Kemeja PDH Drill Unione 2 Saku"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              {/* Rincian Ukuran / Size yang Dikerjakan */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Rincian Size / Ukuran yang Dikerjakan (Misal: M 25, L 10)
                  </label>
                  <span className="text-[10px] text-slate-400">
                    Kuantiti otomatis tersinkron dengan jumlah pcs
                  </span>
                </div>
                <input
                  type="text"
                  value={formData.sizeBreakdown}
                  onChange={(e) => {
                    const text = e.target.value;
                    const autoQty = calculateParsedTotalQty(text, formData.stage);
                    setFormData(prev => ({
                      ...prev,
                      sizeBreakdown: text,
                      qtyPcs: autoQty > 0 ? autoQty : prev.qtyPcs,
                    }));
                  }}
                  placeholder="Contoh: M 25, L 10 (atau S 10, M 20, L 15)"
                  className="w-full rounded-xl border border-indigo-200 bg-indigo-50/20 px-3 py-2 text-xs font-mono font-bold text-indigo-950 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                />
                {/* Quick Add Size Chips */}
                <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                  <span className="text-[10px] font-bold text-slate-400">Tambah Cepat:</span>
                  {['S', 'M', 'L', 'XL', 'XXL', '3XL', 'All Size'].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        if (sz === 'All Size') {
                          if (formData.stage === 'POLA') {
                            const sizeNames = selectedOrderSizesList.length > 0
                              ? selectedOrderSizesList.map(s => s.size).join(', ')
                              : 'All Size';
                            const count = selectedOrderSizesList.length > 0 ? selectedOrderSizesList.length : 1;
                            setFormData(prev => ({ ...prev, sizeBreakdown: sizeNames, qtyPcs: count, totalOrderQty: count }));
                          } else {
                            const allBreakdown = selectedOrderSizesList.length > 0
                              ? selectedOrderSizesList.map(s => `${s.size} ${s.qty}`).join(', ')
                              : 'All Size';
                            const total = selectedOrderSizesList.length > 0
                              ? selectedOrderSizesList.reduce((sum, s) => sum + s.qty, 0)
                              : (selectedOrderPreview?.totalQuantity || formData.qtyPcs);
                            setFormData(prev => ({ ...prev, sizeBreakdown: allBreakdown, qtyPcs: total, totalOrderQty: total }));
                          }
                          return;
                        }

                        // Untuk ukuran spesifik S, M, L, dll.
                        const matched = selectedOrderSizesList.find(s => s.size.toUpperCase() === sz.toUpperCase());
                        const qty = matched ? matched.qty : 10;
                        const res = handleSizeChipToggle(
                          formData.sizeBreakdown,
                          { size: sz, qty },
                          selectedOrderSizesList,
                          formData.stage === 'POLA'
                        );
                        setFormData(prev => ({
                          ...prev,
                          sizeBreakdown: res.breakdown,
                          qtyPcs: res.qty > 0 ? res.qty : 1,
                          totalOrderQty: prev.stage === 'POLA' ? (res.qty > 0 ? res.qty : 1) : prev.totalOrderQty,
                        }));
                      }}
                      className="rounded-md bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-800 text-[10px] font-bold px-1.5 py-0.5 border border-slate-200 transition-colors cursor-pointer"
                    >
                      + {sz}
                    </button>
                  ))}
                  {formData.sizeBreakdown && (
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, sizeBreakdown: '', qtyPcs: 1 }))}
                      className="text-[10px] text-rose-600 hover:underline ml-1 cursor-pointer font-bold"
                    >
                      Reset Size
                    </button>
                  )}
                </div>
              </div>

              {/* Tahapan */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tahapan Pengerjaan *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                  {(Object.keys(PRODUCTION_STAGES_CONFIG) as ProductionFloorStage[]).map((stageKey) => {
                    const meta = PRODUCTION_STAGES_CONFIG[stageKey];
                    const isSelected = formData.stage === stageKey;
                    const StageIcon = stageKey === 'POLA' ? PatternMakingIcon :
                                      stageKey === 'CUTTING' ? FabricCuttingIcon :
                                      stageKey === 'JAHIT' ? SewingMachineIcon :
                                      stageKey === 'BORDIR' ? EmbroideryHoopIcon :
                                      stageKey === 'SABLON' ? ScreenPrintingIcon : SteamPackingIcon;

                    return (
                      <button
                        key={stageKey}
                        type="button"
                        onClick={() => {
                          const isPola = stageKey === 'POLA';
                          const polaQty = selectedOrderSizesList.length > 0 ? selectedOrderSizesList.length : (formData.stage === 'POLA' ? formData.qtyPcs : 4);
                          const polaBreakdown = selectedOrderSizesList.length > 0 ? selectedOrderSizesList.map(s => s.size).join(', ') : (formData.sizeBreakdown || 'S, M, L, XL');

                          const parsedQty = calculateParsedTotalQty(formData.sizeBreakdown, stageKey);
                          const nonPolaQty = parsedQty > 0 ? parsedQty : (selectedOrderPreview?.totalQuantity || formData.qtyPcs);

                          setFormData({
                            ...formData,
                            stage: stageKey,
                            wageRatePerPcs: meta.defaultRate,
                            qtyPcs: isPola ? polaQty : nonPolaQty,
                            totalOrderQty: isPola ? polaQty : (selectedOrderPreview?.totalQuantity || formData.totalOrderQty),
                            sizeBreakdown: isPola ? polaBreakdown : formData.sizeBreakdown,
                          });
                        }}
                        className={`p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 text-center ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm ring-2 ring-indigo-300'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <StageIcon size={18} className="h-4.5 w-4.5 shrink-0" />
                        <span className="text-[11px] font-black leading-tight">{meta.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Kuantiti & Target Hari */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {formData.stage === 'POLA' ? 'Berapa Size Pola Dibuat? *' : 'Berapa Pcs Dikerjakan? *'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.qtyPcs}
                    onChange={(e) => {
                      const val = Math.max(1, parseInt(e.target.value) || 1);
                      setFormData({ ...formData, qtyPcs: val, totalOrderQty: formData.stage === 'POLA' ? val : formData.totalOrderQty });
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-mono font-black text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                  {formData.stage === 'POLA' && (
                    <p className="text-[10px] text-rose-700 font-bold mt-1">
                      Dihitung per size pola pakaian (contoh: 4 size = S, M, L, XL)
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target Selesai (Sampai Hari Apa) *
                  </label>
                  <input
                    type="date"
                    value={formData.targetDeadline}
                    onChange={(e) => setFormData({ ...formData, targetDeadline: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                    required
                  />
                  <p className="text-[10px] text-indigo-700 font-bold mt-1">
                    Target: {formatIndoDayDate(formData.targetDeadline)}
                  </p>
                </div>
              </div>

              {/* Ongkos Upah per Pcs / Size Pola */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {formData.stage === 'POLA' ? 'Ongkos Upah per Size Pola (Bisa Ditentukan Bebas) *' : 'Ongkos Upah per Pcs (Bisa Ditentukan Bebas) *'}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    step="500"
                    min="0"
                    value={formData.wageRatePerPcs}
                    onChange={(e) => setFormData({ ...formData, wageRatePerPcs: Math.max(0, parseInt(e.target.value) || 0) })}
                    className="w-full rounded-xl border border-indigo-300 bg-indigo-50/40 pl-9 pr-3 py-2 text-sm font-mono font-black text-indigo-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
              </div>

              {/* Preview Total Upah */}
              <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    {formData.stage === 'POLA' ? 'Total Upah Bikin Pola Masuk Slip Sabtuan:' : 'Total Upah Masuk Slip Sabtuan:'}
                  </span>
                  <div className="text-xs text-emerald-700">
                    {formData.qtyPcs} {formData.stage === 'POLA' ? 'Size Pola' : 'Pcs'} x {formatRupiah(formData.wageRatePerPcs)}
                    {formData.stage === 'POLA' ? ' / size' : ''}
                  </div>
                </div>
                <div className="text-xl font-mono font-black text-emerald-900">
                  {formatRupiah(formData.qtyPcs * formData.wageRatePerPcs)}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100 flex-wrap">
                {editingAllocation ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Hapus alokasi SPK ${editingAllocation.spkNumber} (${editingAllocation.customerName}) dari meja kerja ${editingAllocation.assignedWorkerName}?\n\nPekerjaan ini akan dihapus dari antrean meja produksi.`)) {
                        deleteProductionJobAllocation(editingAllocation.id);
                        setIsTaskModalOpen(false);
                        setEditingAllocation(null);
                        refreshData();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer mr-auto"
                    title="Hapus alokasi SPK ini dari meja kerja"
                  >
                    <Trash2 className="h-4 w-4 text-rose-600" />
                    <span>Hapus dari Meja Kerja</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setIsTaskModalOpen(false);
                      setEditingAllocation(null);
                    }}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-xs font-black text-white shadow-sm transition-all cursor-pointer active:scale-95"
                  >
                    {editingAllocation ? 'Perbarui Penugasan' : 'Simpan ke Meja Produksi'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL KHUSUS: OPER KE MEJA LAIN (DELEGASI & PEMBAGIAN BEBAN PARALEL)   */}
      {/* ========================================================================= */}
      {isTransferModalOpen && transferTargetAllocation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-white">
                  <ArrowRightLeft className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight">
                    Oper SPK ke Meja Produksi Lain
                  </h3>
                  <p className="text-[11px] text-amber-100">
                    Bantu kejar deadline tepat waktu dengan memindahkan atau memecah sebagian pcs
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="rounded-lg p-1 text-white/80 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Ringkasan SPK yang akan dioper */}
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-mono font-black text-slate-900">{transferTargetAllocation.spkNumber}</span>
                  <span className="font-bold text-amber-800">{transferTargetAllocation.stageLabel}</span>
                </div>
                <p className="text-xs font-bold text-slate-800">{transferTargetAllocation.customerName} - {transferTargetAllocation.itemModel}</p>
                <p className="text-xs text-slate-600">
                  Total Saat Ini: <b className="text-slate-900">{transferTargetAllocation.qtyPcs} Pcs</b> di {transferTargetAllocation.assignedWorkerName}
                </p>
              </div>

              {/* Pilihan Meja Tujuan */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Oper ke Meja Produksi Mana? *
                </label>
                <select
                  value={transferData.targetWorkstationId}
                  onChange={(e) => setTransferData({ ...transferData, targetWorkstationId: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-amber-500"
                >
                  {workstations.map(w => (
                    <option key={w.id} value={w.id} disabled={w.id === transferTargetAllocation.workstationId}>
                      {w.name} - {w.operatorName} {w.id === transferTargetAllocation.workstationId ? '(Meja Asal Saat Ini)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pilihan Mode: Oper Semua vs Pecah Sebagian (Split) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Bentuk Pembagian Beban Kerja:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTransferData({ ...transferData, splitMode: 'ALL' })}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left cursor-pointer ${
                      transferData.splitMode === 'ALL'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-black">Oper Seluruhnya</div>
                    <div className={`text-[10px] ${transferData.splitMode === 'ALL' ? 'text-amber-100' : 'text-slate-400'}`}>
                      Pindahkan semua {transferTargetAllocation.qtyPcs} pcs ke meja baru
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTransferData({ ...transferData, splitMode: 'SPLIT' })}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left cursor-pointer ${
                      transferData.splitMode === 'SPLIT'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-black">Pecah Paralel (Split)</div>
                    <div className={`text-[10px] ${transferData.splitMode === 'SPLIT' ? 'text-amber-100' : 'text-slate-400'}`}>
                      Dikerjakan bersama di 2 meja secara serentak
                    </div>
                  </button>
                </div>
              </div>

              {/* Kuantiti Pecahan jika mode SPLIT */}
              {transferData.splitMode === 'SPLIT' && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Berapa Pcs yang Dioper ke Meja Tujuan? *
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min="1"
                      max={transferTargetAllocation.qtyPcs - 1}
                      value={transferData.splitQty}
                      onChange={(e) => setTransferData({ ...transferData, splitQty: Math.max(1, parseInt(e.target.value) || 1) })}
                      className="w-32 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono font-black text-slate-900 shadow-2xs"
                    />
                    <span className="text-xs text-slate-600">
                      Sisa di Meja Awal: <b className="text-indigo-900">{transferTargetAllocation.qtyPcs - transferData.splitQty} Pcs</b>
                    </span>
                  </div>
                </div>
              )}

              {/* Catatan Transfer */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Delegasi / Alasan Oper
                </label>
                <input
                  type="text"
                  value={transferData.transferNotes}
                  onChange={(e) => setTransferData({ ...transferData, transferNotes: e.target.value })}
                  placeholder="Contoh: Bantu kejar deadline tanggal 10"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-2xs"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleExecuteTransfer}
                  className="rounded-xl bg-amber-600 hover:bg-amber-700 px-5 py-2 text-xs font-black text-white shadow-sm transition-all cursor-pointer active:scale-95"
                >
                  Eksekusi Oper ke Meja Lain
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. MODAL PENCAIRAN UPAH SABTUAN KE BUKU KAS & AUDIT HPP SPK              */}
      {/* ========================================================================= */}
      {isDisburseModalOpen && disburseTargetWorkstation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-gradient-to-r from-emerald-800 to-teal-800 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-white">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight">
                    Cairkan Upah Sabtuan ke Keuangan & HPP
                  </h3>
                  <p className="text-[11px] text-emerald-100">
                    Otomatis masuk ke Buku Kas/Cash Flow & mengunci biaya CMT di Audit HPP
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDisburseModalOpen(false)}
                className="rounded-lg p-1 text-white/80 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {(() => {
                const load = calculateWorkstationLoad(disburseTargetWorkstation, allocations);
                const eligible = load.completedAllocations.filter(a => !a.isPaidOut);

                return (
                  <>
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Meja Kerja:</span>
                        <span className="font-black text-slate-900">{disburseTargetWorkstation.name}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Penerima Upah:</span>
                        <span className="font-black text-indigo-900">{disburseTargetWorkstation.operatorName}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Jumlah SPK Selesai:</span>
                        <span className="font-mono font-bold text-slate-900">{eligible.length} SPK</span>
                      </div>
                      <div className="flex items-center justify-between border-t border-emerald-200 pt-2">
                        <span className="text-xs font-black text-emerald-900">Total Nominal Siap Cair:</span>
                        <span className="text-xl font-mono font-black text-emerald-800">
                          {formatRupiah(load.totalUnpaidWages)}
                        </span>
                      </div>
                    </div>

                    {/* Pilihan Akun Bank / Kas Sumber Pencairan */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Pilih Sumber Kas / Rekening Pembayaran *
                      </label>
                      <select
                        value={disburseAccount}
                        onChange={(e) => setDisburseAccount(e.target.value as any)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="BCA">BCA Operasional Workshop (014-xxxx)</option>
                        <option value="MANDIRI">Bank Mandiri Corporate</option>
                        <option value="PETTY_CASH">Kas Tunai Workshop (Petty Cash)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Catatan Transaksi Keuangan
                      </label>
                      <input
                        type="text"
                        value={disburseAdminNotes}
                        onChange={(e) => setDisburseAdminNotes(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-2xs"
                      />
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 text-slate-600 text-[11px] space-y-1">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Otomatisasi Sistem:</span>
                      </div>
                      <p>&bull; Pengeluaran kas otomatis tercatat di <b>Buku Kas & Cash Flow</b>.</p>
                      <p>&bull; Biaya CMT langsung masuk ke <b>Audit HPP per SPK</b> untuk menghitung laba bersih aktual.</p>
                      <p>&bull; Status upah di slip gaji sabtuan tukang ditandai <b>LUNAS / TERCURAH</b>.</p>
                    </div>

                    <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setIsDisburseModalOpen(false)}
                        className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={isDisbursing}
                        onClick={handleExecuteDisburse}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-black text-white shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                      >
                        {isDisbursing ? 'Memproses Pencairan...' : 'Konfirmasi & Cairkan Upah Sekarang'}
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 8. MODAL TAMBAH MEJA PRODUKSI BARU                                        */}
      {/* ========================================================================= */}
      {isWorkstationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <LayoutGrid className="h-5 w-5 text-indigo-400" />
                <h3 className="text-sm font-black tracking-tight">Tambah Meja Produksi Baru</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsWorkstationModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewWorkstation} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Operator / Tenaga Kerja Borongan (Wajib Terdaftar di Data Karyawan) *
                </label>
                <select
                  value={newWorkstationData.operatorEmployeeId}
                  onChange={(e) => {
                    const empId = e.target.value;
                    const matchedEmp = boronganEmployees.find(emp => emp.id === empId);
                    if (matchedEmp) {
                      const stageLabel = newWorkstationData.stageCategory === 'POLA' ? 'Meja Bikin Pola' :
                                         newWorkstationData.stageCategory === 'CUTTING' ? 'Meja Potong' :
                                         newWorkstationData.stageCategory === 'JAHIT' ? 'Meja Jahit' :
                                         newWorkstationData.stageCategory === 'SABLON' ? 'Meja Sablon' :
                                         newWorkstationData.stageCategory === 'BORDIR' ? 'Meja Bordir' : 'Meja Finishing';
                      setNewWorkstationData({
                        ...newWorkstationData,
                        operatorEmployeeId: matchedEmp.id,
                        operatorName: matchedEmp.fullName,
                        operatorPhone: matchedEmp.phone || '',
                        specialty: matchedEmp.position || 'Tenaga Produksi Borongan',
                        name: `${stageLabel} (${matchedEmp.fullName})`,
                      });
                    } else {
                      setNewWorkstationData({
                        ...newWorkstationData,
                        operatorEmployeeId: '',
                        operatorName: '',
                        operatorPhone: '',
                        name: '',
                      });
                    }
                  }}
                  className="w-full rounded-xl border border-indigo-300 bg-indigo-50/40 px-3 py-2 text-xs font-bold text-indigo-950 shadow-2xs focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  required
                >
                  <option value="">-- Pilih Tenaga Kerja Borongan AL HIJAZ --</option>
                  {boronganEmployees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} &bull; {emp.position || emp.division} (ID: {emp.id})
                    </option>
                  ))}
                </select>
                <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    <b>Aturan Khusus Ruang Produksi:</b> Hanya menampilkan tenaga kerja dengan skema gaji <b>Borongan</b> (karyawan bulanan dan harian otomatis disaring keluar). Jika ada penjahit/operator baru, pilih skema <b>Gaji Borongan</b> pada menu <b>HRD &gt; Data Karyawan</b>.
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Meja Kerja *
                </label>
                <input
                  type="text"
                  value={newWorkstationData.name}
                  onChange={(e) => setNewWorkstationData({ ...newWorkstationData, name: e.target.value })}
                  placeholder="Misal: Meja Jahit 2 (Pak Engkas)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tahapan Kerja
                  </label>
                  <select
                    value={newWorkstationData.stageCategory}
                    onChange={(e) => {
                      const newStage = e.target.value as any;
                      const stageLabel = newStage === 'POLA' ? 'Meja Bikin Pola' :
                                         newStage === 'CUTTING' ? 'Meja Potong' :
                                         newStage === 'JAHIT' ? 'Meja Jahit' :
                                         newStage === 'SABLON' ? 'Meja Sablon' :
                                         newStage === 'BORDIR' ? 'Meja Bordir' : 'Meja Finishing';
                      setNewWorkstationData(prev => ({
                        ...prev,
                        stageCategory: newStage,
                        name: prev.operatorName ? `${stageLabel} (${prev.operatorName})` : prev.name,
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs cursor-pointer"
                  >
                    <option value="POLA">Bikin Pola (Pattern Making)</option>
                    <option value="JAHIT">Jahit (Sewing)</option>
                    <option value="CUTTING">Meja Potong (Cutting)</option>
                    <option value="SABLON">Sablon</option>
                    <option value="BORDIR">Bordir</option>
                    <option value="FINISHING">Finishing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kapasitas Harian (Pcs) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newWorkstationData.dailyCapacityPcs}
                    onChange={(e) => setNewWorkstationData({ ...newWorkstationData, dailyCapacityPcs: Math.max(1, parseInt(e.target.value) || 25) })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 shadow-2xs"
                    required
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsWorkstationModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-xs font-black text-white shadow-sm cursor-pointer"
                >
                  Simpan Meja Baru
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT MEJA PRODUKSI */}
      {editingWorkstation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Pencil className="h-5 w-5 text-indigo-400" />
                <div>
                  <h3 className="text-sm font-black tracking-tight">Edit Meja Produksi</h3>
                  <p className="text-[11px] text-slate-300">{editingWorkstation.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingWorkstation(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditWorkstation} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Penanggung Jawab (PJ) / Operator *
                </label>
                <select
                  value={editWorkstationData.operatorEmployeeId}
                  onChange={(e) => {
                    const empId = e.target.value;
                    const matchedEmp = boronganEmployees.find(emp => emp.id === empId);
                    if (matchedEmp) {
                      setEditWorkstationData(prev => ({
                        ...prev,
                        operatorEmployeeId: matchedEmp.id,
                        operatorName: matchedEmp.fullName,
                        operatorPhone: matchedEmp.phone || prev.operatorPhone,
                        specialty: matchedEmp.position || prev.specialty,
                      }));
                    }
                  }}
                  className="w-full rounded-xl border border-indigo-300 bg-indigo-50/40 px-3 py-2 text-xs font-bold text-indigo-950 shadow-2xs focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  required
                >
                  <option value="">-- Pilih Tenaga Kerja Borongan AL HIJAZ --</option>
                  {boronganEmployees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} &bull; {emp.position || emp.division} (ID: {emp.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Meja Produksi *
                </label>
                <input
                  type="text"
                  value={editWorkstationData.name}
                  onChange={(e) => setEditWorkstationData({ ...editWorkstationData, name: e.target.value })}
                  placeholder="Misal: Meja Jahit 1 (Pak Engkas)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Spesialisasi / Deskripsi Peran
                </label>
                <input
                  type="text"
                  value={editWorkstationData.specialty}
                  onChange={(e) => setEditWorkstationData({ ...editWorkstationData, specialty: e.target.value })}
                  placeholder="Misal: Penjahit Utama & Meja Potong"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 shadow-2xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tahapan Kerja
                  </label>
                  <select
                    value={editWorkstationData.stageCategory}
                    onChange={(e) => setEditWorkstationData({ ...editWorkstationData, stageCategory: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs cursor-pointer"
                  >
                    <option value="ALL">Semua Tahapan (Fleksibel)</option>
                    <option value="POLA">Bikin Pola (Pattern Making)</option>
                    <option value="CUTTING">Meja Potong (Cutting)</option>
                    <option value="JAHIT">Jahit (Sewing)</option>
                    <option value="SABLON">Sablon</option>
                    <option value="BORDIR">Bordir</option>
                    <option value="FINISHING">Finishing & Packing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kapasitas Harian (Pcs) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={editWorkstationData.dailyCapacityPcs}
                    onChange={(e) => setEditWorkstationData({ ...editWorkstationData, dailyCapacityPcs: Math.max(1, parseInt(e.target.value) || 25) })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 shadow-2xs"
                    required
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleDeleteWorkstation(editingWorkstation)}
                  className="rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 px-3.5 py-2 text-xs font-bold text-rose-700 flex items-center gap-1.5 cursor-pointer"
                  title="Hapus Meja Produksi Ini"
                >
                  <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  <span>Hapus Meja</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingWorkstation(null)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-xs font-black text-white shadow-sm cursor-pointer"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CATAT KASBON TUKANG DI RUANG PRODUKSI */}
      {isKasbonModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-amber-900 px-6 py-4 text-white flex items-center justify-between border-b border-amber-500/20">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  <HandCoins className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight text-white">Catat Kasbon Tenaga Kerja Borongan</h3>
                  <p className="text-[11px] text-amber-200">Langsung memotong Slip Gaji Sabtuan & tercatat di Buku Kas Keuangan</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsKasbonModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveKasbon} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Pekerja Borongan *
                </label>
                <select
                  value={kasbonFormData.employeeId}
                  onChange={(e) => {
                    const empId = e.target.value;
                    const matchedEmp = boronganEmployees.find(emp => emp.id === empId);
                    if (matchedEmp) {
                      setKasbonFormData(prev => ({
                        ...prev,
                        employeeId: matchedEmp.id,
                        employeeName: matchedEmp.fullName,
                      }));
                    }
                  }}
                  className="w-full rounded-xl border border-amber-300 bg-amber-50/30 px-3 py-2 text-xs font-bold text-amber-950 shadow-2xs focus:ring-2 focus:ring-amber-500 cursor-pointer"
                  required
                >
                  <option value="">-- Pilih Tenaga Kerja Borongan --</option>
                  {boronganEmployees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} &bull; {emp.position || emp.division} (ID: {emp.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nominal Kasbon (Rp) *
                  </label>
                  <input
                    type="number"
                    min="1000"
                    step="5000"
                    value={kasbonFormData.amount}
                    onChange={(e) => setKasbonFormData({ ...kasbonFormData, amount: Math.max(0, parseInt(e.target.value) || 0) })}
                    placeholder="Contoh: 100000"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 shadow-2xs"
                    required
                  />
                  <span className="text-[10px] font-mono font-bold text-emerald-700 block mt-1">
                    {formatRupiah(Number(kasbonFormData.amount) || 0)}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tanggal Kasbon *
                  </label>
                  <input
                    type="date"
                    value={kasbonFormData.date}
                    onChange={(e) => setKasbonFormData({ ...kasbonFormData, date: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Keperluan / Catatan Kasbon
                </label>
                <input
                  type="text"
                  value={kasbonFormData.reason}
                  onChange={(e) => setKasbonFormData({ ...kasbonFormData, reason: e.target.value })}
                  placeholder="Misal: Kebutuhan darurat / uang harian"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Skema Pemotongan Sabtuan
                </label>
                <select
                  value={kasbonFormData.installmentType}
                  onChange={(e) => setKasbonFormData({ ...kasbonFormData, installmentType: e.target.value as any })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs cursor-pointer"
                >
                  <option value="1X_POTONG_BULAN_INI">1x Potong Penuh pada Slip Sabtuan Berikutnya (Standar)</option>
                  <option value="2X_CICILAN">2x Cicilan Bertahap Sabtuan</option>
                </select>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-3 text-[11px] text-amber-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-amber-950">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                  <span>SOP Kasbon Terintegrasi AL HIJAZ GARMENT:</span>
                </div>
                <p>
                  Kasbon yang dicatat di sini langsung dipotong secara otomatis pada Slip Gaji Sabtuan pekerja yang bersangkutan (Take Home Pay berkurang otomatis) dan langsung tercatat sebagai transaksi pengeluaran di Buku Kas / Cash Flow Keuangan.
                </p>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsKasbonModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={kasbonFormData.isSubmitting}
                  className="rounded-xl bg-amber-600 hover:bg-amber-700 px-5 py-2 text-xs font-black text-white shadow-sm disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  <HandCoins className="h-4 w-4" />
                  <span>{kasbonFormData.isSubmitting ? 'Menyimpan...' : 'Simpan & Cairkan Kasbon'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 9. MODAL PENYELESAIAN SPK & SETORAN SABTUAN (PARSIAL / PENUH)            */}
      {/* ========================================================================= */}
      {isCompletionModalOpen && completionTargetJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <Coins className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight text-white">
                    Penyelesaian SPK & Setoran Sabtuan
                  </h3>
                  <p className="text-[11px] text-emerald-300">
                    {completionTargetJob.spkNumber} &bull; {completionTargetJob.customerName} ({completionTargetJob.itemModel})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCompletionModalOpen(false);
                  setCompletionTargetJob(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleProcessCompletion} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Ringkasan Beban & Operator Saat Ini */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Operator & Meja:</span>
                  <span className="font-bold text-slate-900">{completionTargetJob.assignedWorkerName} ({completionTargetJob.stageLabel})</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Total Beban di Meja:</span>
                  <span className="font-mono font-black text-slate-900">
                    {completionTargetJob.qtyPcs} {completionTargetJob.stage === 'POLA' ? 'Size Pola' : 'Pcs'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">
                    {completionTargetJob.stage === 'POLA' ? 'Ongkos Upah per Size Pola:' : 'Ongkos Upah per Pcs:'}
                  </span>
                  <span className="font-mono font-bold text-emerald-800">
                    {formatRupiah(completionTargetJob.wageRatePerPcs)} {completionTargetJob.stage === 'POLA' ? '/ size' : '/ pcs'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200/60 pt-1.5">
                  <span className="text-slate-500 font-medium">Target Deadline Asal:</span>
                  <span className="font-bold text-indigo-900">{formatIndoDayDate(completionTargetJob.targetDeadline)}</span>
                </div>
                {completionTargetJob.sizeBreakdown && (
                  <div className="flex items-center justify-between border-t border-slate-200/60 pt-1.5">
                    <span className="text-slate-500 font-medium">Rincian Size:</span>
                    <span className="font-mono font-bold text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                      {completionTargetJob.sizeBreakdown}
                    </span>
                  </div>
                )}
              </div>

              {/* Pilihan Skema Penyelesaian */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Pilih Skema Penyelesaian:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Opsi 1: Selesai Penuh */}
                  <div
                    onClick={() => setCompletionMode('FULL')}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                      completionMode === 'FULL'
                        ? 'border-emerald-500 bg-emerald-50/50 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-black text-slate-900">1. Selesai Penuh</span>
                      <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${completionMode === 'FULL' ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300'}`}>
                        {completionMode === 'FULL' && <Check className="h-3 w-3" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Semua {completionTargetJob.qtyPcs} {completionTargetJob.stage === 'POLA' ? 'size pola' : 'pcs'} sudah tuntas beres.
                    </p>
                    <span className="mt-2 block font-mono font-black text-xs text-emerald-800">
                      Cair 100%: {formatRupiah(completionTargetJob.totalWage)}
                    </span>
                  </div>

                  {/* Opsi 2: Setor Sabtuan Sebagian (Parsial) */}
                  <div
                    onClick={() => setCompletionMode('PARTIAL')}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                      completionMode === 'PARTIAL'
                        ? 'border-indigo-500 bg-indigo-50/50 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-black text-indigo-950">2. Setor Sabtuan Sebagian</span>
                      <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${completionMode === 'PARTIAL' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300'}`}>
                        {completionMode === 'PARTIAL' && <Check className="h-3 w-3" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Sebagian beres minggu ini untuk gajihan Sabtu, sisa lanjut minggu depan.
                    </p>
                    <span className="mt-2 block font-mono font-bold text-xs text-indigo-700">
                      Pencairan Bertahap
                    </span>
                  </div>
                </div>
              </div>

              {/* Jika Mode Parsial: Input Berapa Pcs Beres Minggu Ini */}
              {completionMode === 'PARTIAL' && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        Berapa Pcs Selesai Minggu Ini? *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min="1"
                          max={completionTargetJob.qtyPcs - 1}
                          value={partialCompletedQty}
                          onChange={(e) => {
                            const val = parseInt(e.target.value) || 1;
                            setPartialCompletedQty(Math.min(completionTargetJob.qtyPcs - 1, Math.max(1, val)));
                          }}
                          className="w-full rounded-xl border border-indigo-300 bg-white px-3 py-2 text-sm font-mono font-black text-indigo-950 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                          required
                        />
                        <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">Pcs</span>
                      </div>
                      <span className="text-[10px] text-slate-500 mt-1 block">
                        Maksimal {completionTargetJob.qtyPcs - 1} pcs (sisanya lanjut)
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        Target Selesai untuk Sisa {completionTargetJob.qtyPcs - partialCompletedQty} Pcs *
                      </label>
                      <input
                        type="date"
                        value={partialRemainingDeadline}
                        onChange={(e) => setPartialRemainingDeadline(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                      <span className="text-[10px] text-indigo-700 font-bold mt-1 block">
                        Target: {formatIndoDayDate(partialRemainingDeadline)}
                      </span>
                    </div>
                  </div>

                  {/* Rincian Size yang Beres & Sisa (Opsional) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Size Selesai Sekarang (Opsional)
                      </label>
                      <input
                        type="text"
                        value={partialCompletedSizes}
                        onChange={(e) => setPartialCompletedSizes(e.target.value)}
                        placeholder="Misal: M 20"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Size Sisa Lanjutan (Opsional)
                      </label>
                      <input
                        type="text"
                        value={partialRemainingSizes}
                        onChange={(e) => setPartialRemainingSizes(e.target.value)}
                        placeholder="Misal: M 5, L 5"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 shadow-2xs"
                      />
                    </div>
                  </div>

                  {/* KALKULASI INTERAKTIF REALTIME */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-indigo-200/80">
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50/90 p-3">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 block">
                        1. Upah Cair Sabtu Ini:
                      </span>
                      <span className="text-base font-mono font-black text-emerald-950 block">
                        {formatRupiah(partialCompletedQty * completionTargetJob.wageRatePerPcs)}
                      </span>
                      <span className="text-[10px] text-emerald-700 block">
                        {partialCompletedQty} Pcs x {formatRupiah(completionTargetJob.wageRatePerPcs)}
                      </span>
                    </div>

                    <div className="rounded-xl border border-indigo-300 bg-indigo-50/90 p-3">
                      <span className="text-[10px] font-black uppercase tracking-wider text-indigo-800 block">
                        2. Sisa Upah Cair Sabtu Depan:
                      </span>
                      <span className="text-base font-mono font-black text-indigo-950 block">
                        {formatRupiah((completionTargetJob.qtyPcs - partialCompletedQty) * completionTargetJob.wageRatePerPcs)}
                      </span>
                      <span className="text-[10px] text-indigo-700 block">
                        {completionTargetJob.qtyPcs - partialCompletedQty} Pcs tetap aktif di meja
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tanggal Penutupan Sabtuan */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Periode Penutupan Sabtuan (Gajihan):
                </label>
                <input
                  type="date"
                  value={partialSaturdayDate}
                  onChange={(e) => setPartialSaturdayDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  Upah akan masuk ke Slip Gaji Sabtuan tanggal {formatIndoDayDate(partialSaturdayDate)}
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsCompletionModalOpen(false);
                    setCompletionTargetJob(null);
                  }}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 text-xs font-black shadow-sm transition-all cursor-pointer"
                >
                  {completionMode === 'FULL' ? 'Simpan & Selesaikan Penuh' : 'Simpan & Proses Setoran Sabtuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL DETAIL SPK & MOCKUP PRODUKSI LENGKAP (KLIK KARTU / MOCKUP)      */}
      {/* ========================================================================= */}
      {inspectedJob && (() => {
        const job = inspectedJob;
        const matchedOrder = resolveJobOrder(job);
        const mockupUrl = resolveJobMockupUrl(job);
        const orderSizes = matchedOrder ? getOrderSizesList(matchedOrder) : [];
        const ws = workstations.find(w => w.id === job.workstationId);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
              {/* Header Modal */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-6 py-4 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                    <Shirt className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-black tracking-tight font-mono">
                        {job.spkNumber}
                      </h3>
                      <MejaOrnamentBadge 
                        stage={job.stage}
                        nameOrStage={job.stageLabel} 
                        variant="card-badge" 
                      />
                      {job.workStatus === 'ACTIVE_ON_MACHINE' ? (
                        <span className="rounded bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold px-2 py-0.5">
                          Aktif di Mesin
                        </span>
                      ) : job.workStatus === 'COMPLETED' ? (
                        <span className="rounded bg-blue-500/20 border border-blue-400/30 text-blue-300 text-[10px] font-bold px-2 py-0.5">
                          Selesai
                        </span>
                      ) : (
                        <span className="rounded bg-amber-500/20 border border-amber-400/30 text-amber-300 text-[10px] font-bold px-2 py-0.5">
                          Antrean #{job.queueOrder}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-indigo-200">
                      Detail Mockup Pakaian, Total Kuantiti & Rincian Ukuran SPK
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedJob(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Isi Modal Scrollable */}
              <div className="p-6 overflow-y-auto space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Sisi Kiri: Foto Mockup Gambar Desain Besar */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                          <ImageIcon className="h-4 w-4 text-indigo-600" />
                          <span>Gambar Mockup Desain Pakaian</span>
                        </span>
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          ✓ Latar Putih Otomatis
                        </span>
                      </div>
                      {mockupUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewMockupUrl(mockupUrl)}
                          className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                        >
                          <Maximize2 className="h-3 w-3" />
                          <span>Perbesar Layar Penuh</span>
                        </button>
                      )}
                    </div>

                    {mockupUrl ? (
                      <div 
                        onClick={() => setPreviewMockupUrl(mockupUrl)}
                        className="rounded-2xl border-2 border-slate-200 bg-white p-4 shadow-sm cursor-pointer hover:border-indigo-400 transition-all group relative overflow-hidden flex items-center justify-center min-h-[17rem]"
                        title="Klik untuk melihat resolusi penuh"
                      >
                        <AutoWhiteMockupImage 
                          src={mockupUrl} 
                          alt={job.spkNumber} 
                          className="w-full max-h-64 md:max-h-72 object-contain rounded-xl group-hover:scale-102 transition-transform duration-200"
                        />
                        <div className="absolute inset-0 bg-slate-900/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-slate-800 text-xs font-bold gap-1.5 backdrop-blur-[1px]">
                          <span className="bg-white/90 text-slate-900 px-3 py-1.5 rounded-full shadow-md border border-slate-200 flex items-center gap-1.5">
                            <Maximize2 className="h-3.5 w-3.5 text-indigo-600" />
                            <span>Klik Perbesar Layar Penuh</span>
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="h-64 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-slate-400 text-center p-6">
                        <Shirt className="h-12 w-12 text-slate-300 mb-2" />
                        <p className="font-bold text-sm text-slate-600">Mockup Belum Diunggah</p>
                        <p className="text-xs text-slate-400 mt-1">
                          Pesanan ini belum memiliki lampiran foto mockup desain resmi.
                        </p>
                      </div>
                    )}

                    {/* Info Pelanggan & Model Singkat */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500 font-medium">Pemesan:</span>
                        <span className="font-bold text-slate-900">{job.customerName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 font-medium">Model:</span>
                        <span className="font-semibold text-slate-800">{job.itemModel}</span>
                      </div>
                      {matchedOrder?.fabric && (
                        <div className="flex justify-between">
                          <span className="text-slate-500 font-medium">Bahan Kain:</span>
                          <span className="font-semibold text-indigo-900">{matchedOrder.fabric}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Sisi Kanan: Kuantiti, Rincian Size & Beban Meja */}
                  <div className="space-y-4">
                    {/* Box Kuantiti Total & Meja Ini */}
                    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-purple-50/40 p-4 space-y-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-indigo-900 block">
                        Ringkasan Kuantiti & Upah Produksi
                      </span>
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="rounded-xl bg-white p-3 border border-indigo-100 shadow-2xs">
                          <span className="text-[10px] font-bold text-slate-500 block">Total Pesanan SPK</span>
                          <span className="text-lg font-black font-mono text-indigo-950">
                            {matchedOrder?.totalQuantity || matchedOrder?.totalQty || job.totalOrderQty || job.qtyPcs} Pcs
                          </span>
                        </div>
                        <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-200 shadow-2xs">
                          <span className="text-[10px] font-bold text-emerald-800 block">Dikerjakan Meja Ini</span>
                          <span className="text-lg font-black font-mono text-emerald-900">
                            {job.qtyPcs} {job.stage === 'POLA' ? 'Size Pola' : 'Pcs'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-indigo-100">
                        <span className="text-slate-600 font-semibold">Ongkos Upah:</span>
                        <span className="font-mono font-black text-emerald-800 text-sm">
                          {formatRupiah(job.totalWage)} ({formatRupiah(job.wageRatePerPcs)}/{job.stage === 'POLA' ? 'size' : 'pcs'})
                        </span>
                      </div>
                    </div>

                    {/* Rincian Ukuran / Size Lengkap dari Order */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5 text-indigo-600" />
                          <span>Rincian Size / Ukuran SPK</span>
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          Biar penjahit tahu persis
                        </span>
                      </div>

                      {/* Ukuran yang Ditugaskan di Meja Ini */}
                      {job.sizeBreakdown && (
                        <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-2.5">
                          <span className="text-[10px] font-bold text-indigo-700 block uppercase tracking-wider mb-1">
                            Ukuran yang Dialokasikan ke Meja Ini:
                          </span>
                          <span className="font-mono font-black text-xs text-indigo-950 block">
                            {job.sizeBreakdown}
                          </span>
                        </div>
                      )}

                      {/* Grid Rincian Size Asli Lengkap dari Order */}
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 block mb-1.5">
                          Rincian Seluruh Ukuran dalam SPK:
                        </span>
                        {orderSizes.length > 0 ? (
                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                            {orderSizes.map((sz, idx) => (
                              <div 
                                key={idx}
                                className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-center"
                              >
                                <span className="text-[11px] font-black text-indigo-900 block font-mono">
                                  {sz.size}
                                </span>
                                <span className="text-xs font-bold text-slate-700 font-mono">
                                  {sz.qty} pcs
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="rounded-lg bg-slate-50 p-2.5 text-center text-xs text-slate-500 italic border border-slate-200">
                            {formatOrderSizeBreakdown(matchedOrder) || 'All Size / Tidak ada rincian ukuran khusus.'}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Meja Kerja & Pelaksana */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 text-xs">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-700 block">
                        Meja Kerja & Target Deadline
                      </span>
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Meja Produksi:</span>
                          <span className="font-bold text-indigo-900">{ws?.name || 'Meja Produksi'}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Operator Pelaksana:</span>
                          <span className="font-bold text-slate-900">{job.assignedWorkerName}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Target Selesai:</span>
                          <span className="font-bold text-rose-700">{formatIndoDayDate(job.targetDeadline)}</span>
                        </div>
                        {job.notes && (
                          <div className="pt-1.5 border-t border-slate-100 text-slate-600 italic">
                            Catatan: &ldquo;{job.notes}&rdquo;
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Footer Tombol Aksi */}
              <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSendWhatsAppToWorker(job)}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Kirim Rincian Tugas ke WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInspectedJob(null);
                      handleOpenTransferModal(job);
                    }}
                    className="rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs px-3 py-2 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5 text-amber-700" />
                    <span>Oper Meja</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {job.workStatus !== 'COMPLETED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedJob(null);
                        handleOpenCompletionModal(job);
                      }}
                      className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Setor / Selesai</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setInspectedJob(null)}
                    className="rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs px-4 py-2 transition-colors cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* 7. MODAL LIGHTBOX PERBESAR GAMBAR MOCKUP LAYAR PENUH                    */}
      {/* ========================================================================= */}
      {previewMockupUrl && (
        <div 
          onClick={() => setPreviewMockupUrl(null)}
          className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-in fade-in duration-150 cursor-zoom-out"
        >
          <div className="relative max-w-4xl max-h-[92vh] flex flex-col items-center">
            <div 
              onClick={(e) => e.stopPropagation()} 
              className="bg-white rounded-2xl p-4 shadow-2xl border border-slate-200 flex items-center justify-center max-w-full max-h-[82vh]"
            >
              <AutoWhiteMockupImage 
                src={previewMockupUrl} 
                alt="Preview Mockup Desain" 
                className="max-w-full max-h-[78vh] object-contain rounded-xl" 
              />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <a
                href={previewMockupUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="rounded-full bg-white/20 hover:bg-white/30 text-white px-4 py-1.5 text-xs font-bold border border-white/30 backdrop-blur-xs flex items-center gap-1.5"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Buka di Tab Baru</span>
              </a>
              <button
                type="button"
                onClick={() => setPreviewMockupUrl(null)}
                className="rounded-full bg-white text-slate-900 px-4 py-1.5 text-xs font-black shadow-lg hover:bg-slate-100 cursor-pointer"
              >
                Tutup Layar Penuh
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. MODAL MODE LAYAR TV WORKSHOP (FULLSCREEN ANDON DISPLAY) */}
      {isTvModeOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] overflow-y-auto overflow-x-hidden bg-slate-950">
          <WorkshopLiveTvBoard
            orders={orders}
            workstations={workstations}
            allocations={allocations}
            onClose={() => setIsTvModeOpen(false)}
          />
        </div>,
        document.body
      )}
    </div>
  );
};
