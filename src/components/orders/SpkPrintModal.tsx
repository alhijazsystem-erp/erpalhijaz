'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  Printer, 
  Shirt, 
  FileText,
  Download,
  Layers,
  Sparkles,
  Scissors,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Image as ImageIcon,
  ExternalLink
} from 'lucide-react';
import { MockOrder, getOrderItems } from '@/lib/mockData';
import { OrderItem, DesignPlacementItem } from '@/lib/types';
import { formatDateIndo, sortSizes, sortMemberRoster } from '@/lib/utils';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { SmartContrastImage } from '@/components/common/SmartContrastImage';
import { OfficialKopSuratLogo } from '@/components/common/OfficialKopSuratLogo';
import { QrCodeVector } from '@/components/common/QrCodeVector';

// Standar ukuran presisi workshop untuk logo & artwork jika tidak ditentukan eksplisit
function getFormattedPlacementDimension(key: string, rawDim?: string, rawSize?: string): string {
  const val = (rawDim || rawSize || '').trim();
  if (val && val.toLowerCase() !== 'proporsional' && val !== '-') {
    return val;
  }
  switch (key) {
    case 'chestLeft':
    case 'chestRight':
      return '± 8 x 4 cm (Proporsional)';
    case 'chestLeft2':
    case 'chestRight2':
      return '± 6 x 3 cm (Proporsional)';
    case 'sleeveLeft':
    case 'sleeveRight':
      return '± 6-8 cm (Proporsional)';
    case 'back':
      return '± 28 x 20 cm (Standar Punggung)';
    case 'other':
      return '± 6 x 3 cm (Proporsional Kerah)';
    default:
      return '± 7-8 cm (Proporsional)';
  }
}

// Standar acuan pola ukuran (Lebar Dada x Panjang Badan) per kategori produk
function getSizeChartData(productType?: string) {
  const p = (productType || '').toLowerCase();
  if (p.includes('kaos') || p.includes('t-shirt') || p.includes('tshirt')) {
    return {
      category: 'Kaos / T-Shirt Distro',
      headers: ['Ukuran', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'],
      ld: ['Lebar Dada (cm)', '46', '48', '50', '52', '54', '56', '58', '60'],
      pb: ['Panjang Badan (cm)', '66', '68', '70', '72', '74', '76', '78', '80'],
    };
  }
  if (p.includes('polo') || p.includes('wangki')) {
    return {
      category: 'Kaos Polo / Wangki',
      headers: ['Ukuran', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'],
      ld: ['Lebar Dada (cm)', '47', '49', '51', '53', '55', '57', '59', '61'],
      pb: ['Panjang Badan (cm)', '66', '68', '70', '72', '74', '76', '78', '80'],
    };
  }
  if (p.includes('jaket') || p.includes('hoodie') || p.includes('rompi') || p.includes('bomber') || p.includes('windbreaker') || p.includes('workjacket') || p.includes('varsity')) {
    return {
      category: 'Outerwear (Jaket / Rompi / Hoodie)',
      headers: ['Ukuran', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'],
      ld: ['Lebar Dada (cm)', '50', '53', '56', '59', '62', '65', '68', '71'],
      pb: ['Panjang Badan (cm)', '64', '66', '68', '70', '72', '74', '76', '78'],
    };
  }
  return {
    category: 'Kemeja PDH / PDL / Workshirt',
    headers: ['Ukuran', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'],
    ld: ['Lebar Dada (cm)', '48', '50', '52', '54', '56', '58', '60', '62'],
    pb: ['Panjang Badan (cm)', '66', '68', '70', '72', '74', '76', '78', '80'],
  };
}

interface SpkPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder | null;
  autoTriggerPrint?: boolean;
  onEditOrder?: (order: MockOrder) => void;
}

export const SpkPrintModal: React.FC<SpkPrintModalProps> = ({
  isOpen,
  onClose,
  order: propOrder,
  autoTriggerPrint = false,
  onEditOrder,
}) => {
  // Selalu gabungkan dengan update logo & mockup terbaru dari localStorage override
  const order = useMemo(() => {
    if (!propOrder) return null;
    if (typeof window === 'undefined') return propOrder;
    try {
      const raw = localStorage.getItem('armey_orders_status_override');
      if (!raw) return propOrder;
      const map = JSON.parse(raw);
      const ov = map[propOrder.id] || (propOrder.spkNumber ? map[propOrder.spkNumber] : null);
      if (!ov) return propOrder;
      return {
        ...propOrder,
        ...ov,
        mockupUrl: ov.mockupUrl || propOrder.mockupUrl,
        designPlacements: ov.designPlacements || propOrder.designPlacements,
        items: ov.items || propOrder.items,
      };
    } catch {
      return propOrder;
    }
  }, [propOrder, isOpen]);

  // Seluruh item pakaian dalam pesanan (Backward-compatible)
  const orderItems: OrderItem[] = useMemo(() => {
    if (!order) return [];
    return getOrderItems(order);
  }, [order]);

  // Tab Selektor SPK: 'ALL' untuk cetak semua SPK sekaligus, atau index angka (0, 1, ...) untuk item tertentu
  const [selectedItemView, setSelectedItemView] = useState<number | 'ALL'>('ALL');

  // State Lightbox Modal Zoom HD
  const [zoomMockup, setZoomMockup] = useState<{ url: string; title: string } | null>(null);
  const [zoomScale, setZoomScale] = useState<number>(1);

  // Reset tampilan selektor saat modal dibuka ulang atau ganti order
  useEffect(() => {
    if (isOpen) {
      setSelectedItemView('ALL');
      setZoomMockup(null);
      setZoomScale(1);
    }
  }, [isOpen, order?.id]);

  // Fungsi cetak browser & sesuaikan judul dokumen PDF
  const handlePrint = () => {
    if (!order) return;
    const cleanCust = order.customerName.replace(/[^a-zA-Z0-9]/g, '_');
    let docTitle = `SPK_${order.spkNumber}_${cleanCust}_ARMEY_CUSTOM`;

    if (orderItems.length > 1 && typeof selectedItemView === 'number') {
      const activeItem = orderItems[selectedItemView];
      const subCode = String.fromCharCode(65 + selectedItemView);
      const cleanProd = (activeItem?.productType || 'ITEM').replace(/[^a-zA-Z0-9]/g, '_');
      docTitle = `SPK_${order.spkNumber}_${subCode}_${cleanProd}_${cleanCust}_ARMEY_CUSTOM`;
    } else if (orderItems.length > 1 && selectedItemView === 'ALL') {
      docTitle = `SPK_ALL_${orderItems.length}ITEMS_${order.spkNumber}_${cleanCust}_ARMEY_CUSTOM`;
    }

    triggerPrintDocument('printable-spk', docTitle);
  };

  // Fungsi cetak Khusus Mockup Saja (Full A4 Landscape / Portrait) untuk Papan Kerja Produksi
  const handlePrintMockupOnly = (itemIndex?: number) => {
    if (!order) return;
    const targetIdx = typeof itemIndex === 'number' ? itemIndex : (typeof selectedItemView === 'number' ? selectedItemView : 0);
    const targetItem = orderItems[targetIdx] || orderItems[0];
    const cleanCust = order.customerName.replace(/[^a-zA-Z0-9]/g, '_');
    const cleanProd = (targetItem?.productType || 'PRODUK').replace(/[^a-zA-Z0-9]/g, '_');
    const docTitle = `MOCKUP_HD_FULL_A4_${order.spkNumber}_${cleanProd}_${cleanCust}`;

    const printContainerId = `printable-mockup-full-${targetIdx}`;
    triggerPrintDocument(printContainerId, docTitle);
  };

  // Unduh File Master Logo / Desain (CDR, PSD, AI, PDF, PNG)
  const handleDownloadLogo = (fileUrl: string, positionName: string, fileName?: string) => {
    if (!order) return;
    const safeSpk = order.spkNumber.replace(/[^a-zA-Z0-9]/g, '_');
    const safePos = positionName.replace(/[^a-zA-Z0-9]/g, '_');
    const ext = fileName?.split('.').pop()?.toLowerCase() || 'png';
    const downloadName = `MASTER_${safeSpk}_${safePos}.${ext}`;

    const a = document.createElement('a');
    a.href = fileUrl;
    a.download = downloadName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Otomatis trigger print jika flag autoTriggerPrint disetel true
  useEffect(() => {
    if (isOpen && autoTriggerPrint) {
      const timer = setTimeout(() => {
        handlePrint();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isOpen, autoTriggerPrint]);

  if (!isOpen || !order) return null;

  // Tentukan item mana saja yang akan dirender (semua item atau hanya 1 item yang dipilih)
  const itemsToRender: { item: OrderItem; index: number }[] = (() => {
    if (orderItems.length <= 1) {
      return orderItems.map((item, index) => ({ item, index }));
    }
    if (selectedItemView === 'ALL') {
      return orderItems.map((item, index) => ({ item, index }));
    }
    const targetIdx = typeof selectedItemView === 'number' ? selectedItemView : 0;
    const single = orderItems[targetIdx] || orderItems[0];
    return single ? [{ item: single, index: targetIdx }] : [];
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/80 p-2 sm:p-6 backdrop-blur-xs overflow-y-auto print:p-0 print:m-0 print:bg-transparent print:static print:overflow-visible print:block print:w-full">
      <div className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-100 my-4 sm:my-8 overflow-hidden print:m-0 print:p-0 print:border-none print:shadow-none print:rounded-none print:max-w-none print:w-full">
        
        {/* ========================================================================= */}
        {/* TOP CONTROL BAR (STICKY & ALWAYS VISIBLE ON SCREEN, HIDDEN ON PRINT)      */}
        {/* ========================================================================= */}
        <div className="sticky top-0 z-30 bg-slate-900 text-white print:hidden border-b border-slate-800 shadow-md">
          {/* Baris 1: Judul SPK & Tombol Aksi Cetak */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3 gap-2">
            <div className="flex items-center justify-between w-full sm:w-auto">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4 w-4 text-amber-400 shrink-0" />
                <span className="text-xs font-bold text-slate-200 truncate">
                  SPK Workshop ({order.spkNumber})
                </span>
                {orderItems.length > 1 && (
                  <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-400/30 shrink-0">
                    {orderItems.length} Model
                  </span>
                )}
              </div>

              {/* Tombol Tutup Khusus Mobile */}
              <button
                type="button"
                onClick={onClose}
                className="sm:hidden flex items-center gap-1 rounded-lg bg-rose-600/90 hover:bg-rose-600 px-2.5 py-1 text-xs font-bold text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
                <span>Tutup</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none w-full sm:w-auto">
              {onEditOrder && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditOrder(order);
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-slate-200 transition-colors border border-slate-700 cursor-pointer active:scale-95 shrink-0"
                  title="Edit rincian SPK atau Hapus pesanan"
                >
                  <FileText className="h-3.5 w-3.5 text-amber-400" />
                  <span>Edit / Hapus</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handlePrintMockupOnly()}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-white transition-all shadow-sm active:scale-95 cursor-pointer shrink-0"
                title="Cetak lembar visual mockup ukuran raksasa A4 khusus ditempel di meja potong/papan kerja"
              >
                <ImageIcon className="h-3.5 w-3.5 text-amber-300" />
                <span>Mockup A4</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 px-3 sm:px-3.5 py-1.5 text-xs font-black text-slate-950 transition-all shadow-md shadow-amber-500/20 active:scale-95 cursor-pointer shrink-0"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>
                  {orderItems.length > 1 && selectedItemView === 'ALL'
                    ? `Cetak Semua (${orderItems.length * 3} Hal)`
                    : 'Unduh / Cetak (3 Hal)'}
                </span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="hidden sm:flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-rose-600 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer border border-slate-700 shrink-0"
              >
                <X className="h-4 w-4" />
                <span>Tutup</span>
              </button>
            </div>
          </div>

          {/* Baris 2: Selektor Tab SPK per Item (Jika order memiliki lebih dari 1 produk) */}
          {orderItems.length > 1 && (
            <div className="bg-slate-950/80 px-4 sm:px-6 py-2.5 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                <Layers className="h-3.5 w-3.5 text-indigo-400" />
                <span className="font-semibold">Pilih Lembar SPK:</span>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setSelectedItemView('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    selectedItemView === 'ALL'
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md font-black ring-2 ring-amber-400/40'
                      : 'bg-slate-800/90 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700'
                  }`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Cetak Semua ({orderItems.length} Model)</span>
                </button>

                {orderItems.map((it, idx) => {
                  const isSelected = selectedItemView === idx;
                  const subLetter = String.fromCharCode(65 + idx);
                  return (
                    <button
                      key={it.id || idx}
                      type="button"
                      onClick={() => setSelectedItemView(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 shadow-md font-black ring-2 ring-amber-400/40'
                          : 'bg-slate-800/90 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700'
                      }`}
                    >
                      <Shirt className="h-3.5 w-3.5" />
                      <span>
                        SPK #{idx + 1} ({subLetter}): {it.productType} ({it.totalQty} pcs)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* PRINTABLE PRODUCTION SPK CONTAINER                                       */}
        {/* ========================================================================= */}
        <div className="text-slate-900 bg-white print:p-0" id="printable-spk">
          {itemsToRender.map(({ item, index }, renderIdx) => {
            const isMulti = orderItems.length > 1;
            const subLetter = String.fromCharCode(65 + index);
            const spkDisplayCode = isMulti ? `${order.spkNumber}/${subLetter}` : order.spkNumber;

            // Hitung Matrix Ukuran untuk Item Ini (Prioritas item.sizes, jangan ambil order.sizes jika multi-item)
            const rawItemSizes = Array.isArray(item.sizes) && item.sizes.length > 0
              ? item.sizes
              : (!isMulti && order.sizes && order.sizes.length > 0 ? order.sizes : [{ size: 'All Size', qty: item.totalQty || 1, surcharge: 0 }]);
            const itemSizes = sortSizes(rawItemSizes);

            const itemTotalQty = item.totalQty || itemSizes.reduce((acc: number, s: any) => acc + s.qty, 0);

            // Roster Nama Anggota Khusus Item Ini (Otomatis terurut berurutan dari S -> M -> L -> XL dst.)
            const rawRoster = Array.isArray(item.memberRoster) && item.memberRoster.length > 0
              ? item.memberRoster
              : (!isMulti && Array.isArray(order.memberRoster) && order.memberRoster.length > 0 ? order.memberRoster : []);
            const effectiveRoster = sortMemberRoster(rawRoster);

            const activeMockupUrl = item.mockupUrl 
              || (item as any).mockupDesign
              || (item as any).mockup
              || (Array.isArray(order.progressPhotos) ? (
                  order.progressPhotos.find((p: any) => p.stage === 'WAITING_DESIGN' && (p.caption?.includes(`Item #${index + 1}`) || p.caption?.toLowerCase().includes((item.productType || '').toLowerCase())))?.photoUrl
                  || order.progressPhotos.filter((p: any) => p.stage === 'WAITING_DESIGN')[index]?.photoUrl
                ) : undefined)
              || (Array.isArray(order.productionPhotos) ? (
                  order.productionPhotos.find((p: any) => p.stage === 'WAITING_DESIGN' && (p.caption?.includes(`Item #${index + 1}`) || p.caption?.toLowerCase().includes((item.productType || '').toLowerCase())))?.photoUrl
                  || order.productionPhotos.filter((p: any) => p.stage === 'WAITING_DESIGN')[index]?.photoUrl
                ) : undefined)
              || (index === 0 || !isMulti ? (order.mockupUrl || order.mockupDesign) : undefined);
            const placements = item.designPlacements || order.designPlacements || {
              chestLeft: { enabled: true, type: item.applicationType || 'Bordir Komputer', dimensions: '8 x 8 cm', description: 'Logo Dada Kiri' },
              chestRight: { enabled: false },
              sleeveLeft: { enabled: false },
              sleeveRight: { enabled: true, type: 'Sablon DTF', dimensions: '6 x 6 cm', description: 'Patch Manset Lengan' },
              back: { enabled: true, type: item.applicationType || 'Sablon DTF', dimensions: 'A4 (21 x 29 cm)', description: 'Grafis Punggung Belakang' },
            };

            const placementItems: { key: string; positionName: string; data?: DesignPlacementItem }[] = [
              { key: 'chestLeft', positionName: 'Dada Kiri 1', data: placements.chestLeft },
              { key: 'chestLeft2', positionName: 'Dada Kiri 2', data: placements.chestLeft2 },
              { key: 'chestRight', positionName: 'Dada Kanan 1', data: placements.chestRight },
              { key: 'chestRight2', positionName: 'Dada Kanan 2', data: placements.chestRight2 },
              { key: 'back', positionName: 'Punggung', data: placements.back },
              { key: 'sleeveLeft', positionName: 'Lengan Kiri', data: placements.sleeveLeft },
              { key: 'sleeveRight', positionName: 'Lengan Kanan', data: placements.sleeveRight },
              { key: 'other', positionName: 'Kerah / Tambahan', data: placements.other },
            ];

            const primaryCode = item.primaryColorCode || order.primaryColorCode || '';
            const comboCodes = [
              order.comboColorCode1 || item.comboColorCode1,
              order.comboColorCode2 || item.comboColorCode2,
              order.comboColorCode3 || item.comboColorCode3,
            ].filter(Boolean);

            const colorCodeDisplay = [
              primaryCode ? `Utama: ${primaryCode}` : '',
              comboCodes.length > 0 ? `Kombinasi: ${comboCodes.join(', ')}` : '',
            ].filter(Boolean).join(' • ') || 'Standar Sesuai Desain';

            const accessoriesRaw = item.accessories || order.accessories;
            const accessoriesDisplay = Array.isArray(accessoriesRaw)
              ? (accessoriesRaw.length > 0 ? accessoriesRaw.join(', ') : 'Standar Polos')
              : (accessoriesRaw ? String(accessoriesRaw) : 'Standar Polos');

            const salesPersonDisplay = order.salesPerson || 'Admin Sales & Marketing';

            const baseNotes = item.notes || order.notes || 'Jahitan standar distro rapi, stik leher jarum dua, buang benang bersih.';
            const hasRosterNames = effectiveRoster && effectiveRoster.some((r: any) => Boolean(r.nama || r.catatan));
            const finalNotes = baseNotes.toLowerCase().includes('nama') || hasRosterNames
              ? baseNotes
              : `${baseNotes} • Tanpa bordir nama individu (polos).`;

            // URL resmi pelacakan pesanan (Shop-Floor Live Tracking)
            const qrTrackingUrl = typeof window !== 'undefined' && window.location.origin && window.location.origin.includes('AL HIJAZ')
              ? `${window.location.origin}/track/${encodeURIComponent(order.spkNumber || order.id)}`
              : `https://www.alhijaz-management-system.com/track/${encodeURIComponent(order.spkNumber || order.id)}`;

            return (
              <div 
                key={item.id || index}
                className={renderIdx > 0 ? 'print:break-before-page break-before-page pt-6' : ''}
              >
                {/* ================================================================= */}
                {/* HALAMAN 1 (UTAMA): KOP S/D TANDA TANGAN SERAH TERIMA (PAS 1 A4)  */}
                {/* ================================================================= */}
                <div 
                  className="spk-page-1 p-3 sm:p-5 print:p-0 print:m-0 flex flex-col justify-between"
                  style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
                >
                  <div>
                    {/* Kop SPK Resmi AL HIJAZ GARMENT */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-slate-900 pb-2.5 print:pb-1 gap-2.5 print:gap-2 print:flex-row print:items-center">
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <OfficialKopSuratLogo size="md" />
                        <div className="min-w-0">
                          <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-950 leading-none">
                            AL <span className="text-[#8B5CF6]">HIJAZ</span>
                          </h1>
                          <p className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5 truncate">
                            AL HIJAZ GARMENT • Divisi Manufaktur Konveksi
                          </p>
                          <p className="text-[8px] sm:text-[9px] text-slate-500 leading-tight mt-0.5">
                            Jl. Kp. Baru No. 38, RT 003/005, Kel. Cigending, Kec. Ujungberung, Kota Bandung
                          </p>
                          <p className="text-[8px] sm:text-[9px] text-slate-500 font-medium">
                            No. Telp / WA: <b className="text-slate-900 font-mono">0821-2563-3154</b> • Web: <b className="text-indigo-700 font-mono">www.alhijaz-management-system.com</b>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-slate-200 print:border-none print:pt-0">
                        <div className="text-left sm:text-right">
                          <div className="flex flex-col items-start sm:items-end gap-0.5">
                            <span className="inline-block rounded bg-amber-500 text-slate-950 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider">
                              SURAT PERINTAH KERJA (SPK)
                            </span>
                            {isMulti && (
                              <span className="inline-block rounded bg-indigo-950 text-amber-300 px-2 py-0.2 text-[9px] font-black uppercase tracking-wider">
                                ITEM #{index + 1} DARI {orderItems.length} MODEL
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono font-black text-slate-950 mt-1">
                            NO: {spkDisplayCode}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Tgl Terbit: {formatDateIndo(new Date())}
                          </p>
                          <p className="text-[11px] font-bold text-rose-700">
                            Target Deadline: {order.deadline}
                          </p>
                        </div>

                        {/* QR CODE RESMI SHOP-FLOOR TRACKING (100% Offline Vector SVG) */}
                        <div 
                          onClick={() => {
                            if (typeof window !== 'undefined') {
                              window.open(qrTrackingUrl, '_blank');
                            }
                          }}
                          className="flex flex-col items-center bg-white border border-slate-300 hover:border-indigo-500 rounded-lg p-1.5 shrink-0 shadow-xs transition-all cursor-pointer group/qr print:border-slate-400 print:p-0.5"
                          title="Klik untuk membuka atau menguji halaman lacak pesanan"
                        >
                          <QrCodeVector
                            value={qrTrackingUrl}
                            size={72}
                            margin={3}
                            className="w-16 h-16 sm:w-18 sm:h-18 print:w-14 print:h-14 group-hover/qr:scale-102 transition-transform"
                          />
                          <span className="text-[7.5px] font-mono font-black text-slate-800 uppercase tracking-tight mt-0.5 print:text-[6px] group-hover/qr:text-indigo-600 flex items-center gap-0.5">
                            <span>SCAN PROGRES</span>
                            <ExternalLink className="h-2 w-2 print:hidden text-indigo-500" />
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Baris Ringkas: Identitas Pemesan, Sales PIC, Target Volume & Validasi Desain */}
                    <div className="my-1.5 print:my-0.5 grid grid-cols-2 sm:grid-cols-4 gap-2 print:gap-1.5 bg-slate-50 border border-slate-300 rounded-lg p-2 print:p-1 text-xs print:text-[9.5px]">
                      <div>
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">
                          Identitas Pemesan:
                        </span>
                        <p className="font-bold text-slate-950 text-xs truncate leading-tight">{order.customerName}</p>
                        <p className="text-[10px] text-indigo-800 font-semibold truncate">{order.organization || 'Pribadi'}</p>
                      </div>

                      <div>
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">
                          Sales PIC / Marketing:
                        </span>
                        <p className="font-black text-slate-950 text-xs truncate leading-tight">{salesPersonDisplay}</p>
                        <p className="text-[10px] text-slate-600 truncate mt-0.5">Ekspedisi: <b className="text-slate-800">{order.shippingCourier || 'Ambil ke Kantor'}</b></p>
                        <p className="text-[9px] text-slate-500 truncate">{order.destinationRegion ? order.destinationRegion.replace(/_/g, ' ') : 'Standar'}</p>
                      </div>

                      <div>
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">
                          Target Volume & Model:
                        </span>
                        <p className="font-black text-indigo-950 text-sm">
                          {itemTotalQty} PCS
                        </p>
                        <p className="text-[10px] text-slate-700 font-bold truncate">
                          {item.productType}
                        </p>
                        <p className="text-[9px] text-slate-500 truncate">
                          {item.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'} • {item.cuttingType || order.cuttingType || 'Standar'}
                        </p>
                      </div>

                      <div>
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">
                          Validasi Desain Resmi:
                        </span>
                        {order.designStatus === 'APPROVED' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-100 border border-emerald-500 text-emerald-950 px-2 py-0.5 text-[10px] font-black uppercase mt-0.5">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                            DESAIN FIX (ACC RESMI)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 border border-amber-500 text-amber-950 px-2 py-0.5 text-[10px] font-black uppercase mt-0.5">
                            <AlertTriangle className="h-3 w-3 text-amber-600 shrink-0" />
                            DRAFT (MENUNGGU ACC)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Visual Mockup Box HD (Ukuran Diperbesar + Interaktif Zoom & Cetak A4) */}
                    <div className="my-1.5 print:my-1 rounded-xl border-2 border-slate-900 p-2 print:p-1.5 bg-white flex flex-col items-center shadow-xs">
                      <div className="w-full flex items-center justify-between mb-1 print:mb-0.5 pb-1 print:pb-0.5 border-b border-slate-200">
                        <div className="flex items-center gap-1.5">
                          <Shirt className="h-3.5 w-3.5 text-indigo-600" />
                          <span className="text-[10px] font-black text-slate-950 uppercase tracking-wider">
                            Visual Mockup Produksi (Full HD):
                          </span>
                          <span className="text-[9px] font-bold px-2 py-0.2 rounded text-indigo-950 bg-indigo-50 border border-indigo-200">
                            {item.productType} ({item.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'})
                          </span>
                        </div>

                        {/* Tombol Aksi Layar (Hidden on Print) */}
                        <div className="flex items-center gap-1.5 print:hidden">
                          {activeMockupUrl && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setZoomMockup({ url: activeMockupUrl, title: `Mockup ${item.productType} (${spkDisplayCode})` });
                                  setZoomScale(1);
                                }}
                                className="flex items-center gap-1 rounded bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 px-2 py-0.5 text-[9px] font-bold border border-slate-300 transition-colors cursor-pointer"
                                title="Klik untuk memperbesar & zoom in/out detail"
                              >
                                <Maximize2 className="h-2.5 w-2.5" />
                                <span>Zoom Detail (HD)</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handlePrintMockupOnly(index)}
                                className="flex items-center gap-1 rounded bg-amber-500 hover:bg-amber-600 text-slate-950 px-2 py-0.5 text-[9px] font-black border border-amber-600 transition-colors cursor-pointer shadow-2xs"
                                title="Cetak lembar gambar mockup ini saja dalam ukuran 1 lembar kertas A4 penuh"
                              >
                                <Printer className="h-2.5 w-2.5" />
                                <span>Cetak Full A4</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Wadah Gambar Mockup: Tetap Besar & Jelas (HD) Mengisi Ruang Halaman 1 */}
                      <div 
                        onClick={() => {
                          if (activeMockupUrl) {
                            setZoomMockup({ url: activeMockupUrl, title: `Mockup ${item.productType} (${spkDisplayCode})` });
                            setZoomScale(1);
                          }
                        }}
                        className={`w-full min-h-[340px] sm:min-h-[400px] h-[380px] sm:h-[440px] print:h-[285px] print:min-h-[285px] print:max-h-[285px] rounded-lg overflow-hidden bg-slate-50/50 flex items-center justify-center relative group ${
                          activeMockupUrl ? 'cursor-zoom-in' : ''
                        }`}
                        title={activeMockupUrl ? 'Klik untuk membuka Mode Zoom Layar Penuh HD' : ''}
                      >
                        {activeMockupUrl ? (
                          <>
                            <img
                              key={`spk-mockup-${index}-${activeMockupUrl}`}
                              src={activeMockupUrl}
                              alt={`Mockup ${item.productType}`}
                              loading="eager"
                              decoding="sync"
                              className="max-w-full max-h-full w-auto h-auto object-contain mx-auto transition-transform duration-200 group-hover:scale-[1.02] print:max-h-[280px]"
                            />
                            <div className="absolute bottom-2 right-2 bg-slate-900/80 backdrop-blur-xs text-white text-[9px] font-bold px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 print:hidden pointer-events-none">
                              <ZoomIn className="h-3 w-3 text-amber-300" />
                              <span>Klik untuk Zoom Layar Penuh</span>
                            </div>
                          </>
                        ) : (
                          <div className="text-center p-3 text-slate-400">
                            <Shirt className="h-12 w-12 mx-auto mb-1 opacity-30 text-indigo-600" />
                            <span className="text-xs font-bold text-slate-600">Mockup Visual Belum Diunggah</span>
                            <span className="text-[10px] text-slate-400 block">Hubungi Tim Desainer AL HIJAZ GARMENT</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Instruksi Spesifikasi Teknis & Bahan Produksi Lengkap */}
                    <div className="my-1.5 print:my-0.5 rounded-lg border border-slate-300 p-2.5 print:p-1.5 bg-slate-50 text-xs print:text-[9.5px] space-y-1.5 print:space-y-0.5">
                      <div className="flex items-center justify-between border-b pb-1 print:pb-0.5">
                        <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1">
                          <Scissors className="h-3 w-3 text-indigo-600" />
                          Instruksi Spesifikasi Teknis & Bahan Produksi:
                        </span>
                        <span className="text-[9px] font-bold text-slate-500">
                          Sesuai Form Pesanan Baru
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1.5 print:gap-y-0.5 text-xs print:text-[9.5px]">
                        <div>
                          <span className="text-slate-500 text-[9px] print:text-[8px] block">Model Pakaian:</span>
                          <span className="font-black text-indigo-900 text-[11px] print:text-[9.5px] block">{item.productType}</span>
                        </div>

                        <div>
                          <span className="text-slate-500 text-[9px] print:text-[8px] block">Jenis Bahan / Kain:</span>
                          <span className="font-bold text-slate-900 text-[11px] print:text-[9.5px] block">{item.fabricType}</span>
                        </div>

                        <div>
                          <span className="text-slate-500 text-[9px] print:text-[8px] block">Warna Kain:</span>
                          <span className="font-bold text-slate-900 text-[11px] print:text-[9.5px] block">
                            {item.fabricColor || order.fabricColor || 'Standar Sesuai Desain'}
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-500 text-[9px] print:text-[8px] block">Kode Warna Bahan:</span>
                          <span className="font-bold text-indigo-950 text-[10px] print:text-[9px] block font-mono bg-indigo-50 border border-indigo-200 rounded px-1.5 py-0.2 truncate" title={colorCodeDisplay}>
                            {colorCodeDisplay}
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-500 text-[9px] print:text-[8px] block">Lengan & Cutingan:</span>
                          <span className="font-bold text-slate-900 text-[11px] print:text-[9.5px] block">
                            {item.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'} • {item.cuttingType || order.cuttingType || 'Standar'}
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-500 text-[9px] print:text-[8px] block">Model Kancing / Bukaan:</span>
                          <span className="font-bold text-slate-900 text-[11px] print:text-[9.5px] block">
                            {item.buttonType || order.buttonType || 'Kancing Senada Bahan'}
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-500 text-[9px] print:text-[8px] block">Aplikasi Grafis:</span>
                          <span className="font-bold text-purple-900 text-[11px] print:text-[9.5px] block">{item.applicationType || 'Bordir / Sablon'}</span>
                        </div>

                        <div>
                          <span className="text-slate-500 text-[9px] print:text-[8px] block">Aksesoris & Finishing:</span>
                          <span className="font-bold text-emerald-900 text-[10px] print:text-[9px] block bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.2 truncate" title={accessoriesDisplay}>
                            {accessoriesDisplay}
                          </span>
                        </div>
                      </div>

                      {/* Catatan Khusus Pengerjaan */}
                      <div className="pt-1 print:pt-0.5">
                        <span className="text-slate-500 text-[9px] print:text-[8px] block mb-0.5">Catatan Khusus Pengerjaan Workshop:</span>
                        <p className="font-medium text-slate-900 bg-amber-50 border border-amber-200 rounded p-1.5 print:p-1 text-[10px] print:text-[9px] leading-tight">
                          {finalNotes}
                        </p>
                      </div>
                    </div>

                    {/* Rincian Ukuran / Data Size (Halaman 1 Utama) */}
                    <div className="my-1.5 print:my-0.5 rounded-lg border-2 border-slate-900 bg-white p-2 print:p-1">
                      <div className="flex items-center justify-between border-b pb-1 print:pb-0.5 mb-1.5 print:mb-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-black text-slate-950 uppercase tracking-wider flex items-center gap-1">
                            <Layers className="h-3 w-3 text-indigo-600" />
                            Data Ukuran & Rincian Size (Meja Potong & Jahit):
                          </span>
                          <span className="text-[8px] font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 px-1.5 py-0.2 rounded">
                            {item.productType}
                          </span>
                        </div>
                        <div className="text-[10px] font-bold text-slate-900">
                          Total Target: <b className="text-indigo-950 font-black text-xs">{itemTotalQty} PCS</b>
                        </div>
                      </div>

                      {/* Grid Size Badges Halaman 1 */}
                      <div className="flex flex-wrap items-center gap-1.5 print:gap-1">
                        {itemSizes.map((s: any) => (
                          <div key={s.size} className="flex-1 min-w-[50px] print:min-w-[40px] rounded border border-slate-300 bg-slate-50 p-1 print:p-0.5 text-center">
                            <span className="block text-[8px] font-bold text-slate-500 uppercase">Size</span>
                            <span className="block text-xs print:text-[10px] font-black text-slate-900">{s.size}</span>
                            <span className="block text-[11px] print:text-[9.5px] font-black text-indigo-700 leading-tight">
                              {s.qty} <span className="text-[8px] font-normal text-slate-500">pcs</span>
                            </span>
                          </div>
                        ))}
                        <div className="flex-1 min-w-[65px] print:min-w-[50px] rounded border-2 border-slate-900 bg-slate-950 p-1 print:p-0.5 text-center text-white">
                          <span className="block text-[8px] font-bold text-amber-300 uppercase">TOTAL</span>
                          <span className="block text-xs print:text-[10px] font-black text-amber-400">{itemTotalQty}</span>
                          <span className="block text-[8px] font-bold text-white">PCS</span>
                        </div>
                      </div>
                    </div>

                    {/* Detail Posisi Logo (Hanya Tampilkan Yang Dipilih / Aktif) */}
                    {(() => {
                      const activePlacementItems = placementItems.filter((pl) => Boolean(pl.data?.enabled));
                      if (activePlacementItems.length === 0) return null;

                      return (
                        <div className="my-2 print:my-0.5 rounded-lg border border-slate-900 p-2 print:p-1 bg-white">
                          <div className="flex items-center justify-between border-b pb-1 print:pb-0.5 mb-1.5 print:mb-0.5">
                            <span className="text-[10px] font-black text-slate-950 uppercase tracking-wider flex items-center gap-1">
                              <Sparkles className="h-3 w-3 text-amber-600" />
                              Detail Posisi Logo & File Master Produksi:
                            </span>
                            <span className="text-[8px] font-bold text-slate-500">
                              Format: CDR, PSD, AI, PDF, PNG High-Res
                            </span>
                          </div>

                          <div className={`grid gap-1.5 ${
                            activePlacementItems.length === 1 ? 'grid-cols-1 max-w-xs' :
                            activePlacementItems.length === 2 ? 'grid-cols-2' :
                            activePlacementItems.length === 3 ? 'grid-cols-3' :
                            activePlacementItems.length === 4 ? 'grid-cols-4' :
                            'grid-cols-5'
                          }`}>
                            {activePlacementItems.map((pl, plIdx) => {
                              const fileToDownload = pl.data?.productionFileUrl || pl.data?.fileUrl;
                              const displayLabel = `${plIdx + 1}. ${pl.positionName}`;

                              return (
                                <div
                                  key={pl.key}
                                  className="rounded border p-1 print:p-0.5 text-[9px] flex flex-col justify-between bg-indigo-50/70 border-indigo-200"
                                >
                                  <div>
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-slate-900 truncate">{displayLabel}</span>
                                      <span className="text-[8px] font-black px-1 rounded bg-emerald-100 text-emerald-800">
                                        AKTIF
                                      </span>
                                    </div>

                                    <div className="mt-1 space-y-0.5">
                                      {fileToDownload && (
                                        <div className="my-1.5 print:my-0.5 h-24 sm:h-28 print:h-13 w-full rounded-lg border border-indigo-200 p-0.5 flex items-center justify-center overflow-hidden shadow-2xs">
                                          <SmartContrastImage
                                            src={fileToDownload}
                                            alt={displayLabel}
                                            className="max-h-full max-w-full w-auto h-auto object-contain"
                                            containerClassName="w-full h-full p-1 border-0"
                                            showToggleButtons={true}
                                          />
                                        </div>
                                      )}
                                      <p className="font-bold text-indigo-900 truncate">
                                        {pl.data?.type || item.applicationType || 'Sablon/Bordir'}
                                      </p>
                                      <p className="text-slate-600 truncate print:text-[8px]">
                                        Uk: <b className="text-slate-900">{getFormattedPlacementDimension(pl.key, pl.data?.dimensions, pl.data?.size)}</b>
                                      </p>
                                    </div>
                                  </div>

                                  <div className="mt-1 pt-0.5 border-t border-indigo-100 print:hidden">
                                    {fileToDownload ? (
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadLogo(fileToDownload, displayLabel, pl.data?.productionFileName || pl.data?.fileName)}
                                        className="w-full flex items-center justify-center gap-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[8px] font-bold py-0.5 px-1 transition-all cursor-pointer"
                                        title="Unduh File Master untuk Mesin"
                                      >
                                        <Download className="h-2.5 w-2.5" />
                                        <span>Master</span>
                                      </button>
                                    ) : (
                                      <span className="text-[8px] text-slate-400 block text-center italic">
                                        Sesuai Mockup
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Status Kendala Produksi (Meja Kerja) */}
                    <div className={`my-1.5 print:my-0.5 rounded-lg border p-1.5 print:p-1 text-xs print:text-[9px] print:break-inside-avoid break-inside-avoid ${
                      order.productionDelay?.hasDelay 
                        ? 'border-rose-600 bg-rose-50/80 text-rose-950' 
                        : 'border-slate-300 bg-slate-50 text-slate-700'
                    }`}>
                      {order.productionDelay?.hasDelay ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                            <span className="text-[10px] font-bold">
                              Kendala {order.productionDelay.department}: {order.productionDelay.reasonCategory} - {order.productionDelay.description}
                            </span>
                          </div>
                          <span className="text-[10px] font-black text-rose-700 font-mono bg-rose-100 px-2 py-0.5 rounded">
                            Revisi: {order.productionDelay.revisedDeadline}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-medium text-slate-700">
                            ✓ Produksi On-Schedule • Target penyelesaian: <b className="font-mono text-slate-900">{order.deadline}</b>
                          </span>
                          <span className="font-mono text-slate-400">
                            Paraf Meja Kerja: [ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ]
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Tanda Tangan Serah Terima Antar-Divisi Workshop (4 Divisi) */}
                    <div className="my-2 print:my-0.5 pt-1 print:pt-0.5 border-t border-slate-200 print:break-inside-avoid break-inside-avoid">
                      <span className="text-[10px] font-bold text-slate-900 uppercase tracking-wider block mb-1">
                        Tanda Tangan Serah Terima Antar-Divisi Workshop ({item.productType}):
                      </span>
                      <div className="grid grid-cols-4 gap-2 text-center text-xs">
                        <div className="rounded border border-slate-300 p-1 print:p-0.5 bg-slate-50">
                          <p className="text-[9px] font-bold text-slate-700 uppercase">1. Meja Potong</p>
                          <div className="h-7 print:h-5 border-b border-dashed border-slate-300 my-0.5 print:my-0.5" />
                          <p className="text-[8px] print:text-[7.5px] text-slate-500">Tgl: ..... / Paraf</p>
                        </div>
                        <div className="rounded border border-slate-300 p-1 print:p-0.5 bg-slate-50">
                          <p className="text-[9px] font-bold text-slate-700 uppercase">2. Sablon / Bordir</p>
                          <div className="h-7 print:h-5 border-b border-dashed border-slate-300 my-0.5 print:my-0.5" />
                          <p className="text-[8px] print:text-[7.5px] text-slate-500">Tgl: ..... / Paraf</p>
                        </div>
                        <div className="rounded border border-slate-300 p-1 print:p-0.5 bg-slate-50">
                          <p className="text-[9px] font-bold text-slate-700 uppercase">3. Operator Jahit</p>
                          <div className="h-7 print:h-5 border-b border-dashed border-slate-300 my-0.5 print:my-0.5" />
                          <p className="text-[8px] print:text-[7.5px] text-slate-500">Tgl: ..... / Paraf</p>
                        </div>
                        <div className="rounded border border-slate-300 p-1 print:p-0.5 bg-slate-50">
                          <p className="text-[9px] font-bold text-slate-700 uppercase">4. QC & Packing</p>
                          <div className="h-7 print:h-5 border-b border-dashed border-slate-300 my-0.5 print:my-0.5" />
                          <p className="text-[8px] print:text-[7.5px] text-slate-500">Tgl: ..... / Paraf</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Footer Lembar 1 */}
                  <div className="text-[8px] print:text-[7px] text-slate-500 pt-1 print:pt-0.5 border-t border-slate-200 flex justify-between items-center mt-2 print:mt-0.5 print:break-inside-avoid break-inside-avoid">
                    <span>
                      AL HIJAZ GARMENT WORKSHOP OPERATIONAL SHEET • AL HIJAZ GARMENT • HALAMAN 1 DARI 3 (LEMBAR UTAMA WORKSHOP)
                    </span>
                    <span className="font-mono font-bold text-slate-800">
                      SPK ID: {spkDisplayCode} {isMulti ? `(Item ${index + 1}/${orderItems.length})` : ''}
                    </span>
                  </div>
                </div>

                {/* ================================================================= */}
                {/* HALAMAN 2: LEMBAR KHUSUS SPESIFIKASI LOGO & ARTWORK WORKSHOP      */}
                {/* ================================================================= */}
                <div 
                  className="spk-page-logo print:break-before-page break-before-page p-5 sm:p-7 print:p-0 pt-6 border-t-4 border-dashed border-purple-300 print:border-none print:pt-0 mt-6 print:mt-0 flex flex-col justify-between"
                  style={{ pageBreakBefore: 'always', breakBefore: 'page', breakInside: 'avoid', pageBreakInside: 'avoid' }}
                >
                  <div className="space-y-3.5">
                    {/* Kop Halaman 2 (Logo) */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-slate-900 pb-2 gap-2 print:flex-row print:items-center">
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <OfficialKopSuratLogo size="md" />
                        <div className="min-w-0">
                          <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-950 leading-none">
                            AL <span className="text-[#8B5CF6]">HIJAZ</span> &bull; <span className="text-purple-900 font-black text-xs sm:text-sm">SPESIFIKASI KHUSUS LOGO & ARTWORK</span>
                          </h2>
                          <p className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5 truncate">
                            AL HIJAZ GARMENT • Panduan Presisi Operator Sablon DTF/Plastisol & Bordir Komputer
                          </p>
                        </div>
                      </div>

                      <div className="text-left sm:text-right pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-200 print:border-none print:pt-0">
                        <span className="inline-block rounded bg-purple-950 text-white px-2.5 py-0.5 text-[10px] font-mono font-bold">
                          NO. SPK: {spkDisplayCode}
                        </span>
                        <p className="text-[9px] text-slate-500 mt-0.5">
                          Pelanggan: <b className="text-slate-900 font-bold">{order.customerName}</b> ({order.organization || '-'})
                        </p>
                      </div>
                    </div>

                    {/* Baris Ringkasan Pakaian */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-purple-50/70 border border-purple-200 px-3 py-1.5 text-xs">
                      <div>
                        <span className="text-[9px] text-slate-500 block uppercase font-bold">Model Pakaian</span>
                        <span className="font-black text-slate-900">{item.productType}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 block uppercase font-bold">Bahan & Warna</span>
                        <span className="font-bold text-indigo-950">{item.fabricType || order.fabricType} ({colorCodeDisplay})</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 block uppercase font-bold">Total Qty</span>
                        <span className="font-black text-purple-900">{itemTotalQty} Pcs</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 block uppercase font-bold">Target Deadline</span>
                        <span className="font-mono font-black text-rose-700">{order.deadline}</span>
                      </div>
                    </div>

                    {/* Hitung urutan seksi secara dinamis agar nomor tidak pernah melompat */}
                    {(() => {
                      const hasBack = Boolean(placements.back?.enabled);
                      const activeChestList = [
                        { key: 'chestLeft', label: 'Dada Kiri 1 (Utama)', data: placements.chestLeft },
                        { key: 'chestLeft2', label: 'Dada Kiri 2 (Tambahan)', data: placements.chestLeft2 },
                        { key: 'chestRight', label: 'Dada Kanan 1 (Utama)', data: placements.chestRight },
                        { key: 'chestRight2', label: 'Dada Kanan 2 (Tambahan)', data: placements.chestRight2 },
                      ].filter((chest) => Boolean(chest.data?.enabled));

                      const activeArmList = [
                        { key: 'sleeveLeft', label: 'Lengan Kiri', data: placements.sleeveLeft },
                        { key: 'sleeveRight', label: 'Lengan Kanan', data: placements.sleeveRight },
                        { key: 'other', label: 'Kerah / Tambahan', data: placements.other },
                      ].filter((arm) => Boolean(arm.data?.enabled));

                      let secCounter = 0;
                      const backSecNum = hasBack ? ++secCounter : 0;
                      const chestSecNum = activeChestList.length > 0 ? ++secCounter : 0;
                      const armSecNum = activeArmList.length > 0 ? ++secCounter : 0;

                      return (
                        <>
                          {/* 1. SEKSI DESAIN PUNGGUNG BELAKANG (PROMINENT BESAR) */}
                          {hasBack && (
                            <div className="rounded-xl border-2 border-slate-900 p-2.5 bg-white">
                              <div className="flex items-center justify-between border-b pb-1 mb-2">
                                <span className="text-xs font-black text-slate-950 uppercase tracking-wide flex items-center gap-1.5">
                                  <Sparkles className="h-4 w-4 text-purple-600" />
                                  {backSecNum}. Desain / Grafis Punggung Belakang (A3 / A4)
                                </span>
                                <span className="text-[9px] font-black px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                  PRODUKSI AKTIF
                                </span>
                              </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                          <div className="md:col-span-5 bg-slate-50 rounded-xl border border-slate-200 p-2 flex flex-col items-center justify-center min-h-[160px] max-h-[220px] h-[190px] overflow-hidden">
                            {placements.back?.productionFileUrl || placements.back?.fileUrl ? (
                              <SmartContrastImage
                                src={placements.back?.productionFileUrl || placements.back?.fileUrl}
                                alt="Desain Belakang"
                                className="max-h-[170px] max-w-full w-auto h-auto object-contain"
                                containerClassName="w-full h-full p-1"
                                showToggleButtons={true}
                              />
                            ) : (
                              <div className="text-center text-slate-400 p-2">
                                <Shirt className="h-9 w-9 mx-auto text-slate-300" />
                                <p className="text-[10px] font-bold text-slate-600 mt-1">Acuan Sesuai Mockup SPK Lembar 1</p>
                              </div>
                            )}
                          </div>
                          <div className="md:col-span-7 space-y-1.5 text-xs">
                            <div className="grid grid-cols-2 gap-2">
                              <div className="rounded-lg bg-slate-100 p-1.5 border border-slate-200">
                                <span className="text-[9px] font-bold text-slate-500 uppercase block">Teknik Aplikasi:</span>
                                <span className="text-xs font-black text-purple-950">{placements.back?.type || item.applicationType || 'Sablon DTF'}</span>
                              </div>
                              <div className="rounded-lg bg-slate-100 p-1.5 border border-slate-200">
                                <span className="text-[9px] font-bold text-slate-500 uppercase block">Dimensi / Ukuran:</span>
                                <span className="text-xs font-black text-slate-900">{placements.back?.dimensions || 'A3 (± 28 x 38 cm) / Standar Punggung'}</span>
                              </div>
                            </div>
                            <div className="rounded-lg bg-purple-50 p-1.5 border border-purple-200">
                              <span className="text-[9px] font-bold text-purple-800 uppercase block">Instruksi Meja Kerja:</span>
                              <p className="text-[11px] text-purple-950 font-medium">
                                {placements.back?.description || 'Pastikan posisi lurus di tengah punggung, jarak ± 8-10 cm dari pangkal kerah belakang.'}
                              </p>
                            </div>
                            {(placements.back?.productionFileUrl || placements.back?.fileUrl) && (
                              <div className="print:hidden pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => handleDownloadLogo(placements.back?.productionFileUrl || placements.back?.fileUrl || '', 'PUNGGUNG_BELAKANG', placements.back?.productionFileName || placements.back?.fileName)}
                                  className="flex items-center gap-1.5 px-2.5 py-1 bg-purple-700 hover:bg-purple-800 text-white rounded-lg text-[10px] font-bold transition-all cursor-pointer shadow-xs"
                                >
                                  <Download className="h-3 w-3" />
                                  <span>Unduh Master Desain Belakang</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                          {/* 2. GRID DETAIL LOGO DADA (KIRI 1 & 2, KANAN 1 & 2) */}
                          {activeChestList.length > 0 && (
                            <div className="rounded-xl border border-slate-300 p-2.5 bg-white space-y-1.5">
                              <div className="flex items-center justify-between border-b pb-1">
                                <span className="text-xs font-black text-slate-950 uppercase tracking-wide flex items-center gap-1.5">
                                  <Layers className="h-4 w-4 text-indigo-600" />
                                  {chestSecNum}. Detail Posisi Logo Dada ({activeChestList.length} Aktif)
                                </span>
                                <span className="text-[9px] font-bold text-slate-500">Maksimal 2 Logo per Sisi Dada</span>
                              </div>

                              <div className={`grid grid-cols-1 ${
                                activeChestList.length === 1 ? 'sm:grid-cols-1 max-w-sm' :
                                activeChestList.length === 2 ? 'sm:grid-cols-2' :
                                activeChestList.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'
                              } gap-2`}>
                                {activeChestList.map((chest) => {
                              const file = chest.data?.productionFileUrl || chest.data?.fileUrl;

                              return (
                                <div
                                  key={chest.key}
                                  className="rounded-xl border p-2 flex flex-col justify-between text-xs bg-indigo-50/60 border-indigo-300"
                                >
                                  <div>
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="font-black text-slate-900 text-[10px] truncate">{chest.label}</span>
                                      <span className="text-[8px] font-black px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                                        AKTIF
                                      </span>
                                    </div>

                                    <div className="space-y-1 mt-1">
                                      <div className="h-28 sm:h-32 rounded-xl border border-slate-300 p-0.5 flex items-center justify-center overflow-hidden">
                                        {file ? (
                                          <SmartContrastImage src={file} alt={chest.label} className="max-h-full max-w-full w-auto h-auto object-contain" containerClassName="w-full h-full p-1 border-0" showToggleButtons={true} />
                                        ) : (
                                          <span className="text-[9px] text-slate-400 italic">Sesuai Mockup</span>
                                        )}
                                      </div>
                                      <div className="pt-0.5">
                                        <p className="font-bold text-indigo-950 truncate text-[10px]">{chest.data?.type || 'Bordir Komputer'}</p>
                                        <p className="text-[9px] text-slate-600">Uk: <b className="text-slate-900">{getFormattedPlacementDimension(chest.key, chest.data?.dimensions, chest.data?.size)}</b></p>
                                        {chest.data?.description && (
                                          <p className="text-[8px] text-slate-500 truncate" title={chest.data?.description}>
                                            {chest.data?.description}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {file && (
                                    <div className="pt-1 border-t border-indigo-100 print:hidden mt-1">
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadLogo(file, chest.label, chest.data?.productionFileName || chest.data?.fileName)}
                                        className="w-full py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[9px] font-bold flex items-center justify-center gap-1 transition-colors"
                                      >
                                        <Download className="h-2.5 w-2.5" />
                                        <span>Master</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* 3. GRID DETAIL LOGO LENGAN & KERAH / TAMBAHAN */}
                      {activeArmList.length > 0 && (
                        <div className="rounded-xl border border-slate-300 p-2.5 bg-white space-y-1.5">
                          <div className="flex items-center justify-between border-b pb-1">
                            <span className="text-xs font-black text-slate-950 uppercase tracking-wide flex items-center gap-1.5">
                              <Shirt className="h-4 w-4 text-emerald-600" />
                              {armSecNum}. Detail Logo Lengan & Posisi Tambahan ({activeArmList.length} Aktif)
                            </span>
                            <span className="text-[9px] font-bold text-slate-500">Lengan Kiri, Lengan Kanan & Kerah</span>
                          </div>

                          <div className={`grid grid-cols-1 ${
                            activeArmList.length === 1 ? 'sm:grid-cols-1 max-w-sm' :
                            activeArmList.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
                          } gap-2`}>
                            {activeArmList.map((arm) => {
                              const file = arm.data?.productionFileUrl || arm.data?.fileUrl;

                              return (
                                <div
                                  key={arm.key}
                                  className="rounded-xl border p-2 flex flex-col justify-between text-xs bg-emerald-50/60 border-emerald-300"
                                >
                                  <div>
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="font-black text-slate-900 text-[10px] truncate">{arm.label}</span>
                                      <span className="text-[8px] font-black px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                                        AKTIF
                                      </span>
                                    </div>

                                    <div className="space-y-1 mt-1">
                                      <div className="h-28 sm:h-32 rounded-xl border border-slate-300 p-0.5 flex items-center justify-center overflow-hidden">
                                        {file ? (
                                          <SmartContrastImage src={file} alt={arm.label} className="max-h-full max-w-full w-auto h-auto object-contain" containerClassName="w-full h-full p-1 border-0" showToggleButtons={true} />
                                        ) : (
                                          <span className="text-[9px] text-slate-400 italic">Sesuai Mockup</span>
                                        )}
                                      </div>
                                      <div className="pt-0.5">
                                        <p className="font-bold text-emerald-950 truncate text-[10px]">{arm.data?.type || 'Bordir / Sablon'}</p>
                                        <p className="text-[9px] text-slate-600">Uk: <b className="text-slate-900">{getFormattedPlacementDimension(arm.key, arm.data?.dimensions, arm.data?.size)}</b></p>
                                        {arm.data?.description && (
                                          <p className="text-[8px] text-slate-500 truncate" title={arm.data?.description}>
                                            {arm.data?.description}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {file && (
                                    <div className="pt-1 border-t border-emerald-100 print:hidden mt-1">
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadLogo(file, arm.label, arm.data?.productionFileName || arm.data?.fileName)}
                                        className="w-full py-0.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[9px] font-bold flex items-center justify-center gap-1 transition-colors"
                                      >
                                        <Download className="h-2.5 w-2.5" />
                                        <span>Master</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Jika tidak ada logo sama sekali yang aktif di halaman 2 */}
                      {!hasBack && activeChestList.length === 0 && activeArmList.length === 0 && (
                        <div className="rounded-xl border border-slate-200 p-5 bg-slate-50 text-center">
                          <Shirt className="h-8 w-8 mx-auto text-slate-400 mb-1.5" />
                          <p className="text-xs font-bold text-slate-700">Tidak ada aplikasi grafis / logo bordir atau sablon khusus pada item ini (Polos).</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">Produksi berjalan langsung mengikuti pola kain dan spesifikasi lembar 1 & 3.</p>
                        </div>
                      )}
                    </>
                  );
                })()}

                    {/* 4. CHECKLIST STANDAR MUTU MEJA SABLON & BORDIR + TTD */}
                    <div className="rounded-xl border border-slate-300 p-2 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
                      <div className="space-y-0.5 flex-1">
                        <span className="font-black text-slate-900 text-[10px] uppercase block">
                          Checklist Kontrol Mutu Meja Sablon & Bordir:
                        </span>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[8.5px] text-slate-700">
                          <span>[ &nbsp; ] 1. Posisi Sesuai Acuan SPK</span>
                          <span>[ &nbsp; ] 2. Warna Tinta / Benang Sesuai Mockup</span>
                          <span>[ &nbsp; ] 3. Kerapian Bordir / Matang Sablon DTF</span>
                          <span>[ &nbsp; ] 4. Pembersihan Sisa Kain Keras & Benang</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 text-center">
                        <div className="rounded border border-slate-300 bg-white p-1 w-28">
                          <p className="text-[8px] font-bold text-slate-700 uppercase">Operator Sablon/Bordir</p>
                          <div className="h-5 border-b border-dashed border-slate-300 my-0.5" />
                          <p className="text-[7.5px] text-slate-500">Tgl: ... / Paraf</p>
                        </div>
                        <div className="rounded border border-slate-300 bg-white p-1 w-28">
                          <p className="text-[8px] font-bold text-slate-700 uppercase">QC Stasiun Grafis</p>
                          <div className="h-5 border-b border-dashed border-slate-300 my-0.5" />
                          <p className="text-[7.5px] text-slate-500">Tgl: ... / Paraf</p>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* Footer Halaman 2 */}
                  <div className="text-[8px] text-slate-500 pt-1 border-t border-slate-200 flex justify-between items-center mt-2">
                    <span>
                      AL HIJAZ GARMENT WORKSHOP OPERATIONAL SHEET • AL HIJAZ GARMENT • HALAMAN 2 DARI 3 (SPESIFIKASI KHUSUS LOGO & ARTWORK)
                    </span>
                    <span className="font-mono font-bold text-slate-800">
                      SPK ID: {spkDisplayCode} {isMulti ? `(Item ${index + 1}/${orderItems.length})` : ''}
                    </span>
                  </div>
                </div>

                {/* ================================================================= */}
                {/* HALAMAN 3: LAMPIRAN DATA UKURAN & MEJA KERJA PRODUKSI             */}
                {/* ================================================================= */}
                <div 
                  className="spk-page-2 print:break-before-page break-before-page p-5 sm:p-7 print:p-0 pt-6 border-t-4 border-dashed border-indigo-200 print:border-none print:pt-0 mt-6 print:mt-0 flex flex-col justify-between"
                  style={{ pageBreakBefore: 'always', breakBefore: 'page' }}
                >
                  <div className="space-y-4">
                    {/* Kop Halaman 3 */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-slate-900 pb-2.5 gap-2 print:flex-row print:items-center">
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <OfficialKopSuratLogo size="md" />
                        <div className="min-w-0">
                          <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-950 leading-none">
                            AL <span className="text-[#8B5CF6]">HIJAZ</span> &bull; <span className="text-slate-800 font-bold text-xs sm:text-sm">LAMPIRAN DATA UKURAN</span>
                          </h2>
                          <p className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5 truncate">
                            AL HIJAZ GARMENT • Lembar Kontrol Matriks Ukuran & Meja Kerja Produksi
                          </p>
                        </div>
                      </div>

                      <div className="text-left sm:text-right pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-200 print:border-none print:pt-0">
                        <span className="inline-block rounded bg-indigo-950 text-white px-2.5 py-0.5 text-[10px] font-mono font-bold">
                          NO. SPK: {spkDisplayCode}
                        </span>
                        <p className="text-[9px] text-slate-500 mt-0.5">
                          Target Selesai: <b className="text-rose-700 font-bold">{order.deadline}</b>
                        </p>
                      </div>
                    </div>

                    {/* Info Ringkas Pemesan & Model */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-100 p-2 border border-slate-300 text-xs">
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase block font-medium">Pemesan:</span>
                        <b className="text-slate-950 text-xs">{order.customerName}</b> ({order.organization || 'Pribadi'})
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase block font-medium">Model & Bahan:</span>
                        <b className="text-slate-900">{item.productType}</b> &bull; <span className="text-slate-700">{item.fabricType}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] text-slate-500 uppercase block font-medium">Total Target:</span>
                        <b className="text-indigo-900 text-sm">{itemTotalQty} Pcs</b>
                      </div>
                    </div>

                    {/* Matrix Ukuran & Checklist Meja Kerja Produksi */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                          Matrix Ukuran & Checklist Meja Kerja Produksi ({item.productType}):
                        </span>
                        <span className="text-xs font-bold text-slate-700">
                          Total Target: <b className="text-indigo-900 font-black">{itemTotalQty} pcs</b>
                        </span>
                      </div>

                      <div className="overflow-x-auto rounded-lg border-2 border-slate-900">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-slate-950 text-white font-bold">
                            <tr>
                              <th className="p-2 border-r border-slate-800 text-center w-24">Ukuran</th>
                              <th className="p-2 border-r border-slate-800 text-center w-24">Target (Qty)</th>
                              <th className="p-2 border-r border-slate-800 text-center">Hasil Cutting [✓]</th>
                              <th className="p-2 border-r border-slate-800 text-center">Hasil Sablon/Bordir [✓]</th>
                              <th className="p-2 border-r border-slate-800 text-center">Hasil Sewing [✓]</th>
                              <th className="p-2 text-center">Lolos QC [✓]</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-300">
                            {itemSizes.map((s: any) => (
                              <tr key={s.size} className="hover:bg-slate-50 print:break-inside-avoid">
                                <td className="p-2 border-r border-slate-300 text-center font-black text-sm bg-slate-100">
                                  {s.size}
                                </td>
                                <td className="p-2 border-r border-slate-300 text-center font-bold text-slate-950 text-sm">
                                  {s.qty} Pcs
                                </td>
                                <td className="p-2 border-r border-slate-300 text-center text-slate-400 font-mono">
                                  ( ..... pcs )
                                </td>
                                <td className="p-2 border-r border-slate-300 text-center text-slate-400 font-mono">
                                  ( ..... pcs )
                                </td>
                                <td className="p-2 border-r border-slate-300 text-center text-slate-400 font-mono">
                                  ( ..... pcs )
                                </td>
                                <td className="p-2 text-center text-slate-400 font-mono">
                                  ( ..... pcs )
                                </td>
                              </tr>
                            ))}
                            <tr className="bg-slate-100 font-bold border-t-2 border-slate-900">
                              <td className="p-2 border-r border-slate-300 text-center">TOTAL</td>
                              <td className="p-2 border-r border-slate-300 text-center text-sm font-black text-indigo-950">
                                {itemTotalQty} Pcs
                              </td>
                              <td className="p-2 border-r border-slate-300 text-center font-mono">( ..... pcs )</td>
                              <td className="p-2 border-r border-slate-300 text-center font-mono">( ..... pcs )</td>
                              <td className="p-2 border-r border-slate-300 text-center font-mono">( ..... pcs )</td>
                              <td className="p-2 text-center font-mono">( ..... pcs )</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Acuan Standar Pola Ukuran (Lebar Dada x Panjang Badan) */}
                    {(() => {
                      const chart = getSizeChartData(item.productType);
                      return (
                        <div className="rounded-lg border-2 border-slate-900 bg-white p-2 print:p-1.5 space-y-1">
                          <div className="flex items-center justify-between border-b pb-1">
                            <div className="flex items-center gap-1.5">
                              <Scissors className="h-3.5 w-3.5 text-indigo-600" />
                              <span className="text-[10px] font-black text-slate-950 uppercase tracking-wider">
                                Acuan Standar Size Chart Pola Potong ({chart.category}):
                              </span>
                            </div>
                            <span className="text-[8.5px] font-bold text-amber-800 bg-amber-50 border border-amber-300 px-1.5 py-0.2 rounded">
                              Toleransi Jahitan: ± 1.5 cm • LD = Lebar Dada (1/2 Lingkar), PB = Panjang Badan
                            </span>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-center text-xs print:text-[9.5px] border-collapse">
                              <thead>
                                <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                                  {chart.headers.map((h, i) => (
                                    <th key={i} className={`py-1 px-1.5 ${i === 0 ? 'text-left font-black w-28 bg-slate-200/70' : 'border-l border-slate-300 font-black'}`}>
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200">
                                <tr>
                                  {chart.ld.map((v, i) => (
                                    <td key={i} className={`py-1 px-1.5 font-mono ${i === 0 ? 'text-left font-bold text-slate-700 bg-slate-50' : 'border-l border-slate-200 font-bold text-indigo-950'}`}>
                                      {v}
                                    </td>
                                  ))}
                                </tr>
                                <tr>
                                  {chart.pb.map((v, i) => (
                                    <td key={i} className={`py-1 px-1.5 font-mono ${i === 0 ? 'text-left font-bold text-slate-700 bg-slate-50' : 'border-l border-slate-200 font-bold text-slate-900'}`}>
                                      {v}
                                    </td>
                                  ))}
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Jika tidak ada roster nama (pesanan polos tanpa bordir nama), tampilkan SOP Finishing & QC */}
                    {(!effectiveRoster || effectiveRoster.length === 0) && (
                      <div className="rounded-lg border border-slate-300 bg-slate-50 p-2 text-xs space-y-1">
                        <span className="text-[10px] font-black text-slate-900 uppercase tracking-wider block">
                          SOP Finishing, Quality Control (QC) & Packaging:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[9px] text-slate-700">
                          <div className="bg-white border border-slate-200 rounded p-1.5">
                            <b className="text-indigo-900 block font-bold mb-0.5">1. Kancing & Jahitan</b>
                            <span>Warna kancing senada kain utama, lubang kancing rapi & terkunci. Seluruh sisa benang telah dibuang bersih.</span>
                          </div>
                          <div className="bg-white border border-slate-200 rounded p-1.5">
                            <b className="text-purple-900 block font-bold mb-0.5">2. Sablon & Bordir</b>
                            <span>Bordir/sablon terpasang lurus presisi, kain keras bawah bordir telah dibersihkan tanpa merusak serat.</span>
                          </div>
                          <div className="bg-white border border-slate-200 rounded p-1.5">
                            <b className="text-emerald-900 block font-bold mb-0.5">3. Steam & Polybag</b>
                            <span>Pakaian di-steam uap halus, dilipat rapi standar distro, polybag satuan transparan + label size.</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Jika ada data roster nama anggota dari Excel */}
                    {effectiveRoster && effectiveRoster.length > 0 && (
                      <div className="space-y-1.5 pt-2">
                        <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block">
                          Tabel Roster Nama Anggota ({effectiveRoster.length} Anggota):
                        </span>
                        <div className="overflow-x-auto rounded-lg border-2 border-slate-900">
                          <table className="w-full text-left text-[9px] border-collapse">
                            <thead className="bg-slate-950 text-white font-bold uppercase tracking-wider">
                              <tr>
                                <th className="p-1 border-r border-slate-800 text-center w-8">No</th>
                                <th className="p-1 border-r border-slate-800 min-w-[120px]">Nama Lengkap</th>
                                <th className="p-1 border-r border-slate-800 text-center w-12">Ukuran</th>
                                <th className="p-1 border-r border-slate-800 min-w-[80px]">Jabatan / Divisi</th>
                                <th className="p-1 border-r border-slate-800 min-w-[70px]">NIM / NIK</th>
                                <th className="p-1 border-r border-slate-800 min-w-[60px]">Lengan</th>
                                <th className="p-1 border-r border-slate-800 min-w-[130px]">Catatan / Bordir Nama</th>
                                <th className="p-1 text-center w-12">Cek QC</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-300">
                              {effectiveRoster.map((m: any, idx: number) => (
                                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                  <td className="p-1 border-r border-slate-300 text-center text-slate-500 font-mono font-bold">
                                    {m.no || idx + 1}
                                  </td>
                                  <td className="p-1 border-r border-slate-300 font-bold text-slate-950">
                                    {m.nama || '-'}
                                  </td>
                                  <td className="p-1 border-r border-slate-300 text-center font-black text-indigo-700 bg-indigo-50/60">
                                    {m.ukuran}
                                  </td>
                                  <td className="p-1 border-r border-slate-300 text-slate-700">
                                    {m.jabatan || '-'}
                                  </td>
                                  <td className="p-1 border-r border-slate-300 text-slate-600 font-mono">
                                    {m.nim || '-'}
                                  </td>
                                  <td className="p-1 border-r border-slate-300 text-slate-700">
                                    {m.sleeveLength || (item.sleeveType === 'LONG' ? 'Panjang' : 'Pendek')}
                                  </td>
                                  <td className="p-1 border-r border-slate-300 text-slate-700 font-medium">
                                    {m.catatan || m.keterangan || '-'}
                                  </td>
                                  <td className="p-1 text-center text-slate-400 font-mono">
                                    [ &nbsp; ]
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Tanda Tangan Khusus Halaman 2 */}
                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <div className="rounded-lg border border-slate-300 bg-white p-2 text-center">
                        <p className="text-[9px] font-bold text-slate-700 uppercase">
                          Verifikasi Operator Bordir / Sablon Nama
                        </p>
                        <div className="h-8 border-b border-dashed border-slate-300 my-1" />
                        <p className="text-[9px] text-slate-600">Tgl: ................. / Paraf: .................</p>
                      </div>

                      <div className="rounded-lg border border-slate-300 bg-white p-2 text-center">
                        <p className="text-[9px] font-bold text-slate-700 uppercase">
                          Verifikasi QC Finishing & Packaging Polybag
                        </p>
                        <div className="h-8 border-b border-dashed border-slate-300 my-1" />
                        <p className="text-[9px] text-slate-600">Tgl: ................. / Paraf: .................</p>
                      </div>
                    </div>
                  </div>

                  {/* Footer Halaman 3 */}
                  <div className="text-[8px] text-slate-500 pt-1 border-t border-slate-200 flex justify-between items-center mt-3">
                    <span>
                      AL HIJAZ GARMENT WORKSHOP OPERATIONAL SHEET • AL HIJAZ GARMENT • HALAMAN 3 DARI 3 (DATA UKURAN & MEJA KERJA PRODUKSI)
                    </span>
                    <span className="font-mono font-bold text-slate-800">
                      SPK ID: {spkDisplayCode} {isMulti ? `(Item ${index + 1}/${orderItems.length})` : ''}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ========================================================================= */}
        {/* BOTTOM STICKY CONTROL BAR (PRINT:HIDDEN)                                  */}
        {/* ========================================================================= */}
        <div className="sticky bottom-0 z-30 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/95 backdrop-blur-md px-6 py-3.5 text-white print:hidden border-t border-slate-800 shadow-lg">
          <div className="flex items-center gap-2 text-slate-300 text-xs">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              Format Standar 3 Halaman A4 Workshop • Hal 1 (Mockup & TTD) + Hal 2 (Detail Logo & Artwork) + Hal 3 (Matrix Ukuran)
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-700 hover:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-300 transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 px-5 py-2 text-xs font-black text-slate-950 transition-all shadow-lg shadow-amber-500/25 active:scale-95 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <Printer className="h-4 w-4" />
              <span>
                {orderItems.length > 1 && selectedItemView === 'ALL'
                  ? `Cetak Semua (${orderItems.length * 3} Halaman SPK)`
                  : 'Download / Print SPK (3 Halaman A4)'}
              </span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* PRINTABLE FULL-PAGE MOCKUP CONTAINER (100% FULL A4 MOCKUP SHEET)          */}
        {/* Digunakan saat operator klik "Cetak Mockup A4 (Besar)"                    */}
        {/* ========================================================================= */}
        {orderItems.map((it, itIdx) => {
          const isMulti = orderItems.length > 1;
          const itemPhoto = (order.progressPhotos || []).find((p: any) => 
            p.caption?.toLowerCase().includes(`item #${itIdx + 1}`) || 
            p.caption?.toLowerCase().includes(`item ${itIdx + 1}`) ||
            p.caption?.toLowerCase().includes(it.productType.toLowerCase())
          );
          const mockupImg = 
            it.mockupUrl || 
            it.mockupDesign || 
            itemPhoto?.url || 
            (itIdx === 0 || !isMulti ? (order.mockupUrl || order.mockupDesign) : undefined);
          const subLetter = String.fromCharCode(65 + itIdx);
          const spkCode = isMulti ? `${order.spkNumber}/${subLetter}` : order.spkNumber;

          return (
            <div 
              key={`full-mockup-${it.id || itIdx}`}
              id={`printable-mockup-full-${itIdx}`}
              className="hidden print:block p-4 sm:p-6 bg-white text-slate-900"
            >
              <div className="flex flex-col justify-between min-h-[96vh] h-full border-2 border-slate-900 rounded-xl p-4">
                {/* Header Lembar Mockup */}
                <div>
                  <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2.5">
                    <div className="flex items-center gap-3">
                      <OfficialKopSuratLogo size="md" />
                      <div>
                        <h2 className="text-xl font-black tracking-tight text-slate-950 leading-none">
                          AL <span className="text-[#8B5CF6]">HIJAZ</span> &bull; <span className="text-amber-600 font-black">LEMBAR ACUAN VISUAL MOCKUP HD</span>
                        </h2>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
                          AL HIJAZ GARMENT • PANDUAN KERJA KHUSUS MEJA POTONG, SABLON/BORDIR & OPERATOR JAHIT
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="inline-block rounded bg-indigo-950 text-amber-300 px-3 py-1 text-xs font-mono font-black">
                        NO. SPK: {spkCode}
                      </span>
                      <p className="text-[10px] text-slate-600 mt-1 font-bold">
                        Target Selesai: <b className="text-rose-700">{order.deadline}</b>
                      </p>
                    </div>
                  </div>

                  {/* Info Baris Singkat */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-100 border border-slate-300 rounded-lg p-2 mt-2 text-xs">
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase block font-semibold">Pemesan:</span>
                      <b className="text-slate-950">{order.customerName}</b> ({order.organization || 'Pribadi'})
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase block font-semibold">Model Pakaian:</span>
                      <b className="text-indigo-950">{it.productType}</b> ({it.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'})
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase block font-semibold">Bahan & Warna:</span>
                      <b className="text-slate-900">{it.fabricType}</b> ({it.fabricColor || 'Standar Sesuai Desain'})
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase block font-semibold">Total Target:</span>
                      <b className="text-indigo-900 text-sm font-black">{it.totalQty || 1} Pcs</b>
                    </div>
                  </div>
                </div>

                {/* Gambar Mockup Raksasa (Memenuhi 75% Halaman Kertas A4) */}
                <div className="my-3 flex-1 flex items-center justify-center p-2 rounded-xl bg-slate-50/50 border border-slate-200 overflow-hidden min-h-[600px]">
                  {mockupImg ? (
                    <img 
                      key={`full-mockup-img-${itIdx}-${mockupImg}`}
                      src={mockupImg} 
                      alt={`Mockup Raksasa ${it.productType}`}
                      loading="eager"
                      decoding="sync"
                      className="max-h-[650px] max-w-full w-auto h-auto object-contain mx-auto"
                    />
                  ) : (
                    <div className="text-center text-slate-400 p-8">
                      <Shirt className="h-20 w-20 mx-auto text-slate-300 mb-2" />
                      <p className="text-base font-bold text-slate-600">Mockup Visual Belum Diunggah</p>
                    </div>
                  )}
                </div>

                {/* Footer Keterangan Cetak Lembar Papan Kerja */}
                <div className="pt-2 border-t-2 border-slate-900 flex justify-between items-center text-[9px] text-slate-600">
                  <span className="font-bold uppercase tracking-wider text-slate-800">
                    AL HIJAZ GARMENT WORKSHOP OPERATIONAL SHEET • LEMBAR KHUSUS MOCKUP FULL A4 (DITEMPEL DI PAPAN KERJA)
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    SPK ID: {spkCode}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* ========================================================================= */}
        {/* INTERACTIVE FULL-SCREEN ZOOM LIGHTBOX MODAL (PRINT:HIDDEN)                */}
        {/* Memungkinkan operator zoom in/out hingga 300% pada gambar mockup           */}
        {/* ========================================================================= */}
        {zoomMockup && (
          <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-md text-white print:hidden animate-in fade-in duration-200">
            {/* Header Toolbar Lightbox */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-900/90 shrink-0">
              <div className="flex items-center gap-2">
                <Shirt className="h-5 w-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold text-white leading-tight">
                    {zoomMockup.title}
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    Mode Pemeriksaan Detail Visual Mockup (Resolusi Penuh HD)
                  </span>
                </div>
              </div>

              {/* Controls: Zoom In, Zoom Out, Reset, Download, Close */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomScale((prev) => Math.max(0.5, prev - 0.25))}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                  title="Zoom Out (-25%)"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>

                <span className="text-xs font-mono font-bold text-amber-300 w-12 text-center">
                  {Math.round(zoomScale * 100)}%
                </span>

                <button
                  type="button"
                  onClick={() => setZoomScale((prev) => Math.min(3, prev + 0.25))}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                  title="Zoom In (+25%)"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setZoomScale(1)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                  title="Reset Zoom ke 100%"
                >
                  100%
                </button>

                <button
                  type="button"
                  onClick={() => handlePrintMockupOnly()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-md cursor-pointer ml-2"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Cetak A4</span>
                </button>

                <button
                  type="button"
                  onClick={() => setZoomMockup(null)}
                  className="p-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer ml-2"
                  title="Tutup Mode Zoom"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Viewer Canvas Zoomable */}
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center cursor-grab active:cursor-grabbing">
              <div 
                className="transition-transform duration-150 ease-out flex items-center justify-center max-w-none"
                style={{ transform: `scale(${zoomScale})` }}
              >
                <img
                  src={zoomMockup.url}
                  alt={zoomMockup.title}
                  className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg shadow-2xl bg-white/5 border border-white/10"
                />
              </div>
            </div>

            {/* Footer Tips Lightbox */}
            <div className="px-6 py-2 border-t border-slate-800/80 bg-slate-900/80 text-center text-xs text-slate-400 shrink-0">
              <Sparkles className="h-4 w-4 inline mr-1 text-indigo-400" /> <span className="font-semibold text-slate-300">Tips Workshop:</span> Gunakan tombol zoom di kanan atas untuk memeriksa posisi saku, variasi kerah, dan detail tulisan bordir/sablon.
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
