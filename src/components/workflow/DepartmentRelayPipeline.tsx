'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  Palette, 
  ShoppingCart, 
  Scissors, 
  Shirt, 
  CheckCheck, 
  CreditCard, 
  Truck, 
  BellRing,
  Sparkles,
  ChevronRight,
  MessageSquare,
  AlertCircle,
  Eye,
  Maximize2,
  X,
  Image as ImageIcon,
  FileText,
  Camera,
  Layers,
  Phone,
  Search,
  Check,
  Copy,
  Scan,
  Send,
  Upload,
  Pencil,
  AlertTriangle,
  BadgeCheck,
  Printer,
  Calendar,
  Filter,
  CheckSquare,
  Rotate3d,
  Download,
  ShieldCheck,
  Lock,
  RotateCcw,
  Loader2,
  ShoppingBag,
  Package
} from 'lucide-react';
import { MockOrder, getOrderItems } from '@/lib/mockData';
import { UserRole, WorkflowStage, OrderItem, ProductionPhotoProof, DesignPlacements, DesignPlacementItem, ProductionDelayIssue, InventoryMaterialItem } from '@/lib/types';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { WhatsAppTemplates, createWhatsAppDirectLink } from '@/lib/whatsapp';
import { mergeOrderPhotoProofs } from '@/lib/trackingPhotoUtils';
import { recordSpkNotificationSent, updateFullOrder, rollbackOrderStageAction } from '@/actions/orders';
import { RelayPhotoProofModal } from './RelayPhotoProofModal';
import { OrderRollbackModal } from './OrderRollbackModal';
import { RelayPaymentRecordModal } from './RelayPaymentRecordModal';
import { ProductionDelayModal } from './ProductionDelayModal';
import { DesignSpkUpdateModal } from './DesignSpkUpdateModal';
import { Garment3DSimulator } from '@/components/tracking/Garment3DSimulator';
import { SuratJalanModal } from '@/components/shipping/SuratJalanModal';
import { WorkshopTimelineView } from './WorkshopTimelineView';
import { WorkshopTimelineModal } from './WorkshopTimelineModal';
import { CuttingMaterialHandoverModal } from '@/components/inventory/CuttingMaterialHandoverModal';
import { PurchasingMaterialModal } from '@/components/inventory/PurchasingMaterialModal';
import { AssignMakloonModal } from '@/components/partners/AssignMakloonModal';
import { compressImageClient } from '@/lib/imageCompression';
import { uploadDataUrlToServer, uploadFileToServer } from '@/lib/uploadService';
import { getProductionCategory, PERCETAKAN_STATIONS, getPercetakanStationIndex } from '@/lib/productCategory';

const WORKSHOP_STAGES_BEYOND_DESIGN: WorkflowStage[] = [
  'WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 
  'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'
];

function isOrderSpkApproved(order: MockOrder): boolean {
  return Boolean(
    order.spkApprovalStatus === 'APPROVED' ||
    (order as any).isCustomerAcc === true ||
    order.designStatus === 'APPROVED' ||
    Boolean(order.spkApprovedAt) ||
    WORKSHOP_STAGES_BEYOND_DESIGN.includes(order.productionStatus)
  );
}

interface DepartmentRelayPipelineProps {
  orders: MockOrder[];
  currentRole: UserRole;
  inventory?: InventoryMaterialItem[];
  onAdvanceRelay: (
    orderId: string, 
    nextStage: WorkflowStage, 
    notice: string, 
    photos?: ProductionPhotoProof[],
    additionalUpdates?: Partial<MockOrder>
  ) => void;
  onViewInvoice: (order: MockOrder) => void;
  onViewSpk: (order: MockOrder) => void;
  onOpenBarcodeScanner?: (orderId?: string) => void;
  onOpenEditOrder?: (order: MockOrder) => void;
  onSaveProgressPhotos?: (orderId: string, photos: ProductionPhotoProof[]) => void;
}

// Suara notifikasi serah terima estafet antar-divisi dikelola terpusat oleh MobileNotificationCenter agar tidak dobel
function playChimeSound() {
  // Didelegasikan ke event terpusat armey_mobile_relay_notification
}

// Definisi 9 Stasiun Rantai Estafet Pabrik Konveksi AL HIJAZ GARMENT
export interface RelayStationConfig {
  key: WorkflowStage;
  stepNumber: string;
  deptName: string;
  shortName: string;
  responsibleRole: UserRole[];
  title: string;
  sopInstruction: string;
  icon: React.ComponentType<{ className?: string }>;
  actionLabel: string;
  nextKey: WorkflowStage;
  nextDeptName: string;
  nextNotice: string;
  accentBg: string;
  badgeColor: string;
  borderColor: string;
  textColor: string;
}

export const RELAY_STATIONS: RelayStationConfig[] = [
  {
    key: 'WAITING_DP',
    stepNumber: '01',
    deptName: 'Marketing / Keuangan',
    shortName: 'Marketing & DP',
    responsibleRole: ['owner', 'admin', 'marketing'],
    title: 'Verifikasi DP 50% & Terbitkan Invoice',
    sopInstruction: 'Kirim penawaran invoice resmi via WhatsApp, pastikan DP minimal 50% masuk dan terverifikasi di mutasi bank.',
    icon: CreditCard,
    actionLabel: 'DP 50% Masuk → Oper ke Tim Desain',
    nextKey: 'WAITING_DESIGN',
    nextDeptName: 'Desain Grafis',
    nextNotice: 'Tugas masuk ke Tim Desain: Rancang visual mockup pakaian & kirim tautan persetujuan (ACC) ke konsumen.',
    accentBg: 'bg-blue-50/80',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    borderColor: 'border-blue-300',
    textColor: 'text-blue-900',
  },
  {
    key: 'WAITING_DESIGN',
    stepNumber: '02',
    deptName: 'Desain Grafis',
    shortName: 'Desain Grafis',
    responsibleRole: ['owner', 'admin', 'desain'],
    title: 'Pembuatan Mockup Visual & ACC Konsumen',
    sopInstruction: 'Buat visual mockup 2D/3D sesuai spesifikasi pakaian, upload file mockup & logo master, kirimkan draf konfirmasi ACC ke WhatsApp konsumen hingga disetujui.',
    icon: Palette,
    actionLabel: 'Selesai Mockup → Kirim ke Konsumen (Menunggu ACC)',
    nextKey: 'WAITING_PURCHASING',
    nextDeptName: 'Purchasing & Shipping (Pengadaan Bahan)',
    nextNotice: 'Tugas masuk ke Tim Purchasing: Pengadaan bahan kain & aksesoris di gudang.',
    accentBg: 'bg-purple-50/80',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    borderColor: 'border-purple-300',
    textColor: 'text-purple-900',
  },
  {
    key: 'WAITING_PURCHASING',
    stepNumber: '03',
    deptName: 'Purchasing & Shipping (Pengadaan Bahan)',
    shortName: 'Purchasing & Shipping',
    responsibleRole: ['owner', 'admin', 'purchasing', 'shipping'],
    title: 'Pembelanjaan Bahan Baku & Aksesoris',
    sopInstruction: 'Beli kain sesuai jenis, gramasi & warna di SPK. Siapkan rib leher, kancing, resleting, dan catat mutasi stok via barcode scanner.',
    icon: ShoppingCart,
    actionLabel: 'Bahan Siap di Gudang → Oper ke Meja Cutting',
    nextKey: 'CUTTING',
    nextDeptName: 'Produksi (Meja Potong)',
    nextNotice: 'Tugas masuk ke Meja Potong: Bahan kain siap dihamparkan dan dipotong presisi sesuai matriks ukuran.',
    accentBg: 'bg-amber-50/80',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    borderColor: 'border-amber-300',
    textColor: 'text-amber-900',
  },
  {
    key: 'CUTTING',
    stepNumber: '04',
    deptName: 'Produksi (Meja Potong / Cutting)',
    shortName: 'Meja Potong',
    responsibleRole: ['owner', 'admin', 'produksi', 'potong'],
    title: 'Penghamparan & Pemotongan Bahan Pola',
    sopInstruction: 'Hamparkan kain di meja potong, buat pola sesuai matriks ukuran (S-3XL), potong presisi, dan ikat bundel per ukuran.',
    icon: Scissors,
    actionLabel: 'Selesai Potong Kain → Oper ke Sablon / Bordir',
    nextKey: 'APPLICATION',
    nextDeptName: 'Produksi (Sablon/Bordir)',
    nextNotice: 'Tugas masuk ke Bagian Sablon/Bordir: Cetak grafis pakaian sesuai titik penempatan pada lembar SPK & mockup.',
    accentBg: 'bg-orange-50/80',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-200',
    borderColor: 'border-orange-300',
    textColor: 'text-orange-900',
  },
  {
    key: 'APPLICATION',
    stepNumber: '05',
    deptName: 'Produksi (Sablon, Bordir & Percetakan)',
    shortName: 'Sablon / Bordir / Cetak',
    responsibleRole: ['owner', 'admin', 'produksi', 'sablon', 'bordir'],
    title: 'Pencetakan Sablon / Bordir / Cetak Percetakan',
    sopInstruction: 'Cetak sablon (DTF / Plastisol), bordir komputer, atau cetak merchandise percetakan (DTF UV, sublim, akrilik, stiker). Lakukan curing/press panas & finishing rapi.',
    icon: Palette,
    actionLabel: 'Grafis Selesai → Oper ke Operator Jahit',
    nextKey: 'SEWING',
    nextDeptName: 'Produksi (Operator Jahit)',
    nextNotice: 'Tugas masuk ke Operator Jahit: Rakit potongan kain dan jahit menjadi pakaian utuh siap pakai.',
    accentBg: 'bg-indigo-50/80',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    borderColor: 'border-indigo-300',
    textColor: 'text-indigo-900',
  },
  {
    key: 'SEWING',
    stepNumber: '06',
    deptName: 'Produksi (Operator Jahit / Sewing)',
    shortName: 'Operator Jahit',
    responsibleRole: ['owner', 'admin', 'produksi', 'jahit'],
    title: 'Penjahitan & Perakitan Pakaian',
    sopInstruction: 'Jahit komponen pakaian: obras tepi, stik leher jarum dua/rantai distro, pasang rib, kancing, dan label resmi AL HIJAZ GARMENT.',
    icon: Shirt,
    actionLabel: 'Pakaian Selesai Dijahit → Oper ke QC & Finishing',
    nextKey: 'QC_PACKING',
    nextDeptName: 'Produksi (QC & Finishing)',
    nextNotice: 'Tugas masuk ke Tim QC & Finishing: Cek kerapian jahitan, buang sisa benang, steam uap suhu tinggi & packing polybag.',
    accentBg: 'bg-cyan-50/80',
    badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    borderColor: 'border-cyan-300',
    textColor: 'text-cyan-900',
  },
  {
    key: 'QC_PACKING',
    stepNumber: '07',
    deptName: 'Produksi (Finishing, QC & Packaging)',
    shortName: 'QC & Finishing',
    responsibleRole: ['owner', 'admin', 'produksi', 'finishing'],
    title: 'Inspeksi QC, Steam Uap & Polybag',
    sopInstruction: 'Uji kerapian jahitan & ukuran, bersihkan sisa benang, steam uap suhu tinggi, lipat rapi, dan masukkan ke polybag individual per size.',
    icon: CheckCheck,
    actionLabel: 'Lolos QC 100% & Polybag → Oper ke Keuangan',
    nextKey: 'WAITING_FINAL_PAYMENT',
    nextDeptName: 'Keuangan / Marketing',
    nextNotice: 'Tugas masuk ke Keuangan: Foto hasil jadi pakaian, terbitkan invoice pelunasan sisa 50% + ongkir sebelum pengiriman.',
    accentBg: 'bg-emerald-50/80',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    borderColor: 'border-emerald-300',
    textColor: 'text-emerald-900',
  },
  {
    key: 'WAITING_FINAL_PAYMENT',
    stepNumber: '08',
    deptName: 'Keuangan / Marketing',
    shortName: 'Pelunasan',
    responsibleRole: ['owner', 'admin', 'marketing'],
    title: 'Tagih Sisa Pelunasan 50% & Ongkir',
    sopInstruction: 'Kirim foto produk jadi dan invoice pelunasan ke konsumen via WA, pastikan sisa tagihan telah lunas 100% sebelum barang dikirim.',
    icon: CreditCard,
    actionLabel: 'Pelunasan Terverifikasi 100% → Oper ke Purchasing & Shipping',
    nextKey: 'WAITING_SHIPPING',
    nextDeptName: 'Purchasing & Shipping (Ekspedisi & Kirim)',
    nextNotice: 'Tugas masuk ke Tim Purchasing & Shipping: Packing kardus double-wall, tempel surat jalan/resi & serahkan ke kurir ekspedisi.',
    accentBg: 'bg-rose-50/80',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
    borderColor: 'border-rose-300',
    textColor: 'text-rose-900',
  },
  {
    key: 'WAITING_SHIPPING',
    stepNumber: '09',
    deptName: 'Purchasing & Shipping (Ekspedisi & Pengiriman)',
    shortName: 'Purchasing & Shipping',
    responsibleRole: ['owner', 'admin', 'purchasing', 'shipping'],
    title: 'Pengemasan Kardus, Resi & Ekspedisi',
    sopInstruction: 'Kemas dalam kardus double-wall bersegel aman, tempel stiker fragile & label alamat, serahkan ke kurir, dan input nomor resi pengiriman.',
    icon: Truck,
    actionLabel: 'Paket Diserahkan ke Kurir → Selesaikan Pesanan',
    nextKey: 'COMPLETED',
    nextDeptName: 'Semua Divisi',
    nextNotice: 'Pesanan telah berhasil dikirim ke customer dan selesai 100%!',
    accentBg: 'bg-slate-100',
    badgeColor: 'bg-slate-200 text-slate-800 border-slate-300',
    borderColor: 'border-slate-400',
    textColor: 'text-slate-900',
  },
];

/**
 * Resolver Stasiun: Memetakan status workflow ke Stasiun Meja Kerja Pabrik
 * Stage WAITING_APPROVAL (Menunggu ACC Konsumen) secara fisik & sistem adalah bagian dari Stasiun 02 (Desain Grafis & ACC)
 */
export function getStationForStage(stage: WorkflowStage | string): RelayStationConfig {
  if (stage === 'WAITING_APPROVAL') {
    return RELAY_STATIONS.find((s) => s.key === 'WAITING_DESIGN') || RELAY_STATIONS[1];
  }
  return RELAY_STATIONS.find((s) => s.key === stage) || RELAY_STATIONS[0];
}

/**
 * Resolver Index Stasiun untuk Milestone Progress Bar
 */
export function getStationIndex(stage: WorkflowStage | string): number {
  if (stage === 'WAITING_APPROVAL') {
    return 1; // Indeks 1 = Stasiun 02 Desain Grafis
  }
  return RELAY_STATIONS.findIndex((s) => s.key === stage);
}

export const RELAY_STAGE_ORDER_MAP: Record<string, number> = {
  'WAITING_DP': 0,
  'WAITING_DESIGN': 1,
  'WAITING_APPROVAL': 2,
  'WAITING_PURCHASING': 3,
  'CUTTING': 4,
  'APPLICATION': 5,
  'SEWING': 6,
  'QC_PACKING': 7,
  'WAITING_FINAL_PAYMENT': 8,
  'WAITING_SHIPPING': 9,
  'COMPLETED': 10,
};

export const broadcastRelaySync = (payload: any) => {
  if (typeof window !== 'undefined') {
    try {
      if ('BroadcastChannel' in window) {
        const ch = new BroadcastChannel('armey_relay_sync');
        ch.postMessage(payload);
        ch.close();
      }
    } catch {
      // fallback
    }
  }
};

export const DepartmentRelayPipeline: React.FC<DepartmentRelayPipelineProps> = ({
  orders,
  currentRole,
  inventory = [],
  onAdvanceRelay,
  onViewInvoice,
  onViewSpk,
  onOpenBarcodeScanner,
  onOpenEditOrder,
  onSaveProgressPhotos,
}) => {
  // Filter Divisi Aktif di Roadmap
  const [selectedStationFilter, setSelectedStationFilter] = useState<WorkflowStage | 'ALL'>('ALL');
  const [filterMode, setFilterMode] = useState<'MY_DEPT' | 'ALL'>(() => {
    return ['owner', 'admin'].includes(currentRole) ? 'ALL' : 'MY_DEPT';
  });

  useEffect(() => {
    if (!['owner', 'admin'].includes(currentRole)) {
      setFilterMode('MY_DEPT');
    } else {
      setFilterMode('ALL');
    }
  }, [currentRole]);

  const [searchQuery, setSearchQuery] = useState<string>('');

  // Notifikasi Sukses Estafet
  const [notificationToast, setNotificationToast] = useState<{
    title: string;
    description: string;
    nextDept: string;
  } | null>(null);

  // Input Khusus Shipping
  const [shippingResiInput, setShippingResiInput] = useState<{ [orderId: string]: string }>({});
  const [shippingCourierInput, setShippingCourierInput] = useState<{ [orderId: string]: string }>({});
  const [isSavingResi, setIsSavingResi] = useState<{ [orderId: string]: boolean }>({});

  // Lightbox Preview Mockup
  const [previewMockupUrl, setPreviewMockupUrl] = useState<{ url: string; title: string } | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  // State untuk Syarat Wajib Foto Proses Estafet (Gate Check)
  const [proofModalTarget, setProofModalTarget] = useState<{
    order: MockOrder;
    currentConfig: RelayStationConfig;
  } | null>(null);

  // State untuk Pratinjau 3D Simulator Pakaian
  const [simulator3DOrder, setSimulator3DOrder] = useState<MockOrder | null>(null);

  // State untuk Upload File Master Vector (CDR, PSD, AI, PDF)
  const [masterUploadTarget, setMasterUploadTarget] = useState<{
    order: MockOrder;
    positionKey: 'chestLeft' | 'chestRight' | 'sleeveLeft' | 'sleeveRight' | 'back';
    positionLabel: string;
  } | null>(null);

  // State untuk Modal Kendala Keterlambatan Produksi (Catatan Meja Kerja & Revisi Deadline)
  const [delayModalOrder, setDelayModalOrder] = useState<MockOrder | null>(null);

  // Tampilan 10 Tahapan Estafet Workshop (Full Timeline Modal & Tab Alur Lengkap)
  const [pipelineViewMode, setPipelineViewMode] = useState<'kanban' | 'timeline'>('kanban');
  const [selectedTimelineOrder, setSelectedTimelineOrder] = useState<MockOrder | null>(null);
  const [isTimelineModalOpen, setIsTimelineModalOpen] = useState(false);

  // State untuk Modal Update / Finalisasi Desain & Mockup SPK (Single Source of Truth)
  const [designModalOrder, setDesignModalOrder] = useState<MockOrder | null>(null);

  // State untuk Modal Penugasan Maklon ke Mitra Produksi
  const [makloonModalOrder, setMakloonModalOrder] = useState<MockOrder | null>(null);

  // State untuk Cetak Surat Jalan Profesional (Purchasing & Shipping)
  const [suratJalanTarget, setSuratJalanTarget] = useState<{
    order: MockOrder;
    mode: 'MATERIAL_TO_WORKSHOP' | 'PRODUCT_TO_CUSTOMER';
  } | null>(null);

  // State untuk Modal Catat Pembayaran DP & Pelunasan (Estafet)
  const [paymentModalTarget, setPaymentModalTarget] = useState<{
    order: MockOrder;
    type: 'DP' | 'DP_LANJUTAN' | 'PELUNASAN';
    advanceRelayOnSuccess?: boolean;
    nextStage?: WorkflowStage;
    nextStageLabel?: string;
  } | null>(null);

  // State untuk Modal Serah Terima Meja Cutting (Catat Pemakaian & Sisa Bahan Masuk Gudang)
  const [cuttingModalTarget, setCuttingModalTarget] = useState<MockOrder | null>(null);
  // State untuk Modal Belanja Bahan Purchasing (Catat Bahan & Aksesoris Masuk Gudang)
  const [purchasingModalTarget, setPurchasingModalTarget] = useState<MockOrder | null>(null);

  // State untuk Modal Mundurkan SPK (Khusus Role Owner)
  const [rollbackTargetOrder, setRollbackTargetOrder] = useState<MockOrder | null>(null);
  const [internalInventory, setInternalInventory] = useState<InventoryMaterialItem[]>(inventory || []);

  useEffect(() => {
    if (inventory && inventory.length > 0) {
      setInternalInventory(inventory);
    }
  }, [inventory]);

  const loadInv = useCallback(async () => {
    try {
      const res = await fetch(`/api/inventory?t=${Date.now()}`);
      const data = await res.json();
      const items = Array.isArray(data?.data) ? data.data : (Array.isArray(data?.inventory) ? data.inventory : []);
      if (items.length > 0 || data?.success) setInternalInventory(items);
    } catch (e) {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadInv();
    window.addEventListener('armey_inventory_updated', loadInv);
    return () => window.removeEventListener('armey_inventory_updated', loadInv);
  }, [loadInv]);

  // State loading saat WA Gateway sedang memproses pengiriman notifikasi ACC SPK
  const [sendingAccOrderId, setSendingAccOrderId] = useState<string | null>(null);

  // Hak Akses Finansial
  const canSeeInvoice = ['owner', 'admin', 'marketing'].includes(currentRole);

  // Sinkronisasi realtime dengan armey_orders_status_override di localStorage
  const [localOverrides, setLocalOverrides] = useState<Record<string, Partial<MockOrder>>>({});

  const reloadOverrides = useCallback(() => {
    try {
      const stored = localStorage.getItem('armey_orders_status_override');
      if (stored) {
        const parsed = JSON.parse(stored);
        const now = Date.now();
        let changed = false;
        const valid: Record<string, Partial<MockOrder>> = {};

        for (const [key, val] of Object.entries(parsed)) {
          const entry = val as any;
          const savedAt = entry._savedAt || 0;
          // Kadaluwarsa override lokal setelah 24 jam (86.400.000 ms) agar status pekerjaan tidak terhapus prematur
          if (savedAt && now - savedAt > 24 * 3600 * 1000) {
            changed = true;
          } else {
            valid[key] = entry;
          }
        }

        if (changed) {
          localStorage.setItem('armey_orders_status_override', JSON.stringify(valid));
        }
        setLocalOverrides(valid);
      } else {
        setLocalOverrides({});
      }
    } catch (e) {
      console.warn('Gagal load overrides:', e);
    }
  }, []);

  useEffect(() => {
    reloadOverrides();

    const handleStorageEvent = () => reloadOverrides();
    window.addEventListener('storage', handleStorageEvent);
    window.addEventListener('armey_order_updated', handleStorageEvent);

    return () => {
      window.removeEventListener('storage', handleStorageEvent);
      window.removeEventListener('armey_order_updated', handleStorageEvent);
    };
  }, [reloadOverrides]);

  // Gabungkan orders prop dengan localOverrides agar status, approval & foto bukti instan tersinkron
  const mergedOrders = useMemo(() => {
    return orders.map((o) => {
      const rawOv = localOverrides[o.id] || (o.spkNumber ? localOverrides[o.spkNumber] : null) || {};
      
      const serverStageIdx = RELAY_STAGE_ORDER_MAP[o.productionStatus] ?? 0;
      const ovStageIdx = rawOv.productionStatus ? (RELAY_STAGE_ORDER_MAP[rawOv.productionStatus] ?? -1) : -1;

      // Logika prioritas status:
      // 1. Jika ada revisi desain / SPK, izinkan kembali ke WAITING_DESIGN
      // 2. Jika override lokal lebih maju (baru saja ditekan Oper Estafet dalam 20 detik), prioritaskan ov.productionStatus
      // 3. Jika server sama atau LEBIH MAJU dari override lokal, gunakan o (server single-source-of-truth) dan abaikan override
      let resolvedStatus = o.productionStatus;
      let isOvAhead = false;
      let effectiveOv = rawOv;

      if (rawOv.productionStatus) {
        if (rawOv.productionStatus === 'WAITING_DESIGN' && (rawOv.designStatus === 'REVISION' || rawOv.spkApprovalStatus === 'REVISION_REQUESTED')) {
          resolvedStatus = 'WAITING_DESIGN';
          isOvAhead = true;
        } else if (ovStageIdx > serverStageIdx) {
          resolvedStatus = rawOv.productionStatus;
          isOvAhead = true;
        } else if (serverStageIdx >= ovStageIdx) {
          // Server sudah berada di tahap yang sama atau lebih maju
          resolvedStatus = o.productionStatus;
        }
      }

      // 4. AUTO-FORWARD KE PURCHASING: Begitu konsumen/admin ACC resmi SPK & Desain,
      // tiket pesanan otomatis langsung berpindah ke antrean Tim Purchasing & SPK Bahan
      const isAcc = (
        effectiveOv.spkApprovalStatus === 'APPROVED' ||
        (effectiveOv as any).isCustomerAcc === true ||
        o.spkApprovalStatus === 'APPROVED' ||
        (o as any).isCustomerAcc === true ||
        effectiveOv.designStatus === 'APPROVED' ||
        o.designStatus === 'APPROVED'
      );
      const isRev = (
        effectiveOv.spkApprovalStatus === 'REVISION_REQUESTED' ||
        effectiveOv.designStatus === 'REVISION' ||
        o.spkApprovalStatus === 'REVISION_REQUESTED' ||
        o.designStatus === 'REVISION'
      );

      if (isAcc && !isRev && (resolvedStatus === 'WAITING_DESIGN' || resolvedStatus === 'WAITING_APPROVAL')) {
        const isPercetakanOrder = getProductionCategory(o) === 'PERCETAKAN';
        resolvedStatus = isPercetakanOrder ? 'APPLICATION' : 'WAITING_PURCHASING';
      }

      const mergedTimestamps = {
        ...(o.stageTimestamps || {}),
        ...(effectiveOv.stageTimestamps || {}),
      };

      // Gabungkan foto bukti dari localStorage dan Server DB agar tidak pernah hilang
      const resolvedPhotos = mergeOrderPhotoProofs(
        effectiveOv.progressPhotos,
        effectiveOv.productionPhotos,
        o.progressPhotos,
        o.productionPhotos,
        o.deletedPhotoUrls,
        effectiveOv.deletedPhotoUrls
      );

      return {
        ...o,
        ...effectiveOv,
        productionStatus: resolvedStatus,
        currentDepartmentNotice: isOvAhead 
          ? (effectiveOv.currentDepartmentNotice || o.currentDepartmentNotice) 
          : (o.currentDepartmentNotice || effectiveOv.currentDepartmentNotice),
        paymentStatus: effectiveOv.paymentStatus || o.paymentStatus,
        remainingAmount: effectiveOv.remainingAmount !== undefined ? effectiveOv.remainingAmount : o.remainingAmount,
        progressPhotos: resolvedPhotos,
        productionPhotos: resolvedPhotos,
        stageTimestamps: mergedTimestamps,
        trackingNumber: effectiveOv.trackingNumber || o.trackingNumber,
        courier: effectiveOv.courier || o.courier,
      };
    });
  }, [orders, localOverrides]);

  // Hitung Jumlah Pesanan di Tiap Stasiun
  const stationCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    RELAY_STATIONS.forEach((st) => {
      if (st.key === 'WAITING_DESIGN') {
        // Stasiun 02 mencakup pesanan dalam tahap Desain Draf, Revisi, maupun Menunggu ACC Konsumen
        counts[st.key] = mergedOrders.filter(
          (o) => o.productionStatus === 'WAITING_DESIGN' || o.productionStatus === 'WAITING_APPROVAL'
        ).length;
      } else if (st.key === 'WAITING_PURCHASING' || st.key === 'CUTTING' || st.key === 'SEWING') {
        // Meja Pengadaan Kain, Meja Potong, dan Operator Jahit hanya untuk pakaian Konveksi/Sublim
        counts[st.key] = mergedOrders.filter((o) => {
          if (o.productionStatus !== st.key) return false;
          return getProductionCategory(o) !== 'PERCETAKAN';
        }).length;
      } else {
        counts[st.key] = mergedOrders.filter((o) => o.productionStatus === st.key).length;
      }
    });
    return counts;
  }, [mergedOrders]);

  // Periksa apakah role saat ini bertanggung jawab atas stasiun tertentu
  // Alur wajib berurutan: Divisi hanya bertanggung jawab atas pesanan yang berada di stasiun kerjanya
  const isMyRoleResponsible = (stageKey: WorkflowStage) => {
    if (['owner', 'admin'].includes(currentRole)) return true;
    const st = getStationForStage(stageKey);
    return st ? st.responsibleRole.includes(currentRole) : false;
  };

  // Filter Pesanan Sesuai Kondisi
  const displayedOrders = useMemo(() => {
    return mergedOrders.filter((o) => {
      if (o.productionStatus === 'COMPLETED') return false;

      // Filter stasiun yang diklik:
      // PENTING: Jika pengguna mengklik stasiun kerja tertentu (misal: Desain Grafis, Meja Potong, Sablon),
      // TAMPILKAN SEMUA SPK di stasiun tersebut agar pengguna dari role manapun bisa melihat antrean stasiun!
      if (selectedStationFilter !== 'ALL') {
        if (selectedStationFilter === 'WAITING_DESIGN') {
          if (o.productionStatus !== 'WAITING_DESIGN' && o.productionStatus !== 'WAITING_APPROVAL') {
            return false;
          }
        } else if (selectedStationFilter === 'WAITING_PURCHASING' || selectedStationFilter === 'CUTTING' || selectedStationFilter === 'SEWING') {
          if (o.productionStatus !== selectedStationFilter) return false;
          // Jangan tampilkan pesanan percetakan di stasiun pengadaan kain, meja potong, atau jahit
          if (getProductionCategory(o) === 'PERCETAKAN') return false;
        } else {
          if (o.productionStatus !== selectedStationFilter) {
            return false;
          }
        }
      } else {
        // Filter 'Tugas Divisi Saya' vs 'Semua' HANYA aktif saat mode ALL stasiun (keseluruhan alur pabrik)
        if (filterMode === 'MY_DEPT' && currentRole !== 'owner' && currentRole !== 'admin') {
          if (!isMyRoleResponsible(o.productionStatus)) return false;
        }
      }

      // Filter Pencarian
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchSpk = o.spkNumber?.toLowerCase().includes(q);
        const matchCust = o.customerName?.toLowerCase().includes(q);
        const matchOrg = o.organization?.toLowerCase().includes(q);
        const matchPhone = o.customerPhone?.includes(q);
        const matchProd = o.productType?.toLowerCase().includes(q);
        const matchFabric = o.fabricType?.toLowerCase().includes(q);
        return matchSpk || matchCust || matchOrg || matchPhone || matchProd || matchFabric;
      }

      return true;
    });
  }, [mergedOrders, selectedStationFilter, filterMode, currentRole, searchQuery]);

  // Download File Master Logo / Desain (CDR / PSD / PDF)
  const handleDownloadPlacementLogo = (fileUrl: string, spkNumber: string, positionLabel: string, originalFileName?: string) => {
    const ext = originalFileName?.split('.').pop()?.toLowerCase() || 'cdr';
    const safePosition = positionLabel.replace(/[^a-zA-Z0-9]/g, '_');
    const safeSpk = spkNumber.replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `MASTER_${safeSpk}_${safePosition}_ARMEY.${ext}`;
    
    const a = document.createElement('a');
    a.href = fileUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Handler Khusus Owner: Mundurkan SPK ke Milestone Sebelumnya dan Bersihkan Data/Foto Terkait
  const handleConfirmRollback = async (order: MockOrder, targetStage: WorkflowStage, reason: string) => {
    try {
      const res = await rollbackOrderStageAction({
        orderId: order.id,
        targetStage,
        rolledBackBy: 'Owner (Ardiansyah Saputra, S.E)',
        reason
      });

      if (!res.success) {
        alert(res.error || 'Gagal memundurkan SPK');
        return;
      }

      // Bersihkan local storage override agar UI tidak tertahan di stage depan
      try {
        const storedOverrides = localStorage.getItem('armey_orders_status_override');
        if (storedOverrides) {
          const parsed = JSON.parse(storedOverrides);
          delete parsed[order.id];
          if (order.spkNumber) delete parsed[order.spkNumber];
          localStorage.setItem('armey_orders_status_override', JSON.stringify(parsed));
        }
      } catch (e) {
        console.error('Failed to clean local status override', e);
      }

      // Kirim event realtime broadcast agar seluruh komponen sinkron seketika
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));
      window.dispatchEvent(new Event('armey_inventory_updated'));
      window.dispatchEvent(new Event('armey_finance_updated'));

      if (onAdvanceRelay) {
        onAdvanceRelay(
          order.id,
          targetStage,
          `SPK dimundurkan oleh Owner ke tahap ${targetStage}${reason ? `: ${reason}` : ''}`,
          res.data?.progressPhotos || [],
          {
            productionStatus: targetStage,
            progressPhotos: res.data?.progressPhotos || [],
            stageTimestamps: res.data?.stageTimestamps || {}
          }
        );
      }

      setRollbackTargetOrder(null);
      alert(`SPK ${order.spkNumber} berhasil dimundurkan ke tahap ${targetStage}. Seluruh data input dan foto pada tahap sebelumnya telah dibersihkan secara otomatis.`);
    } catch (err: any) {
      alert(`Terjadi kesalahan saat memundurkan SPK: ${err.message || 'Error'}`);
    }
  };

  // Eksekusi Serah Terima Estafet dengan Gate Check (Syarat Wajib Foto untuk Semua Role)
  const handlePassBaton = (order: MockOrder) => {
    const currentConfig = getStationForStage(order.productionStatus);
    if (!currentConfig) return;

    // 0. Validasi Wewenang Divisi (Alur Wajib Berurutan)
    if (!['owner', 'admin'].includes(currentRole) && !currentConfig.responsibleRole.includes(currentRole)) {
      alert(
        `⚠️ HAK AKSES DIBATASI:\n\nStasiun kerja "${currentConfig.deptName}" saat ini bukan wewenang divisi Anda (${currentRole}).\n\nAlur estafet berjalan secara ketat dan berurutan. Pesanan ini harus diselesaikan dan diserah-terimakan oleh Tim ${currentConfig.deptName} terlebih dahulu.`
      );
      return;
    }

    // 1. Validasi ACC SPK Konsumen jika hendak dioper ke Purchasing (Strict Enterprise Gate Check)
    const isSpkAcc = isOrderSpkApproved(order);
    const isRevision = order.spkApprovalStatus === 'REVISION_REQUESTED' || order.designStatus === 'REVISION';

    // KHUSUS STASIUN 02 DESAIN GRAFIS:
    // Jika desain masih dalam pengerjaan dan belum di-ACC konsumen, cegah oper manual ke Purchasing tanpa tombol resmi Oper ke Konsumen
    if (currentConfig.key === 'WAITING_DESIGN') {
      if (isRevision) {
        alert(
          `⛔ ESTAFET REVISI:\n\nSPK ${order.spkNumber} (${order.customerName}) masih dalam status REVISI DESAIN.\n\nSilakan perbaiki visual mockup dan kirimkan hasil revisi ke konsumen.`
        );
        return;
      }

      if (!isSpkAcc) {
        alert(
          `🎨 TAHAP DESAIN BELUM DI-ACC:\n\nSPK ${order.spkNumber} (${order.customerName}) masih dalam proses pengerjaan Studio Desain.\n\n` +
          `SOP Workshop AL HIJAZ mewajibkan:\n` +
          `1. Selesaikan rancangan visual mockup & titik logo pada form 'Edit Mockup'.\n` +
          `2. Klik tombol resmi '🎨 Selesai Desain & Oper ke Konsumen (Kirim WA Otomatis)' jika visual desain sudah siap dikirim ke konsumen.\n\n` +
          `Pesanan dilarang diteruskan ke antrean Purchasing sebelum konsumen memeriksa dan menyetujui (ACC) lembar SPK.`
        );
        return;
      }
    }

    const isPercetakanOrder = getProductionCategory(order) === 'PERCETAKAN';
    if (!isSpkAcc && (currentConfig.nextKey === 'WAITING_PURCHASING' || (isPercetakanOrder && (order.productionStatus === 'WAITING_DESIGN' || order.productionStatus === 'WAITING_APPROVAL')))) {
      alert(
        `⛔ ESTAFET TERKUNCI:\n\nSPK ${order.spkNumber} (${order.customerName}) BELUM DI-ACC oleh konsumen.\n\nSesuai SOP ketat AL HIJAZ GARMENT, pesanan DILARANG KERAS dioper ke tahap produksi sebelum status berubah menjadi ACC SPK/Desain.\n\n(Jika ingin verifikasi ACC manual, silakan gunakan tombol "Bypass ACC" khusus Admin/Owner pada kartu pesanan).`
      );
      return;
    }

    // 2. Syarat Wajib Foto Proses Estafet (Gate Check) untuk SEMUA divisi
    // Hanya foto milik tahapan/divisi saat ini yang dihitung (minimal 1 foto, maksimal 3 foto)
    const stagePhotos = (order.progressPhotos || order.productionPhotos || []).filter(
      (p) => p.stage === order.productionStatus && !p.photoUrl?.includes('images.unsplash.com')
    );
    const hasMockupAsProof = order.productionStatus === 'WAITING_DESIGN' && !!(order.mockupUrl || (order as any).mockupDesign);
    const hasPhotoForThisStage = stagePhotos.length >= 1 || hasMockupAsProof;

    // Khusus CUTTING: Buka form Catat Pemakaian Bahan & Sisa Kain Meja Potong
    if (currentConfig.key === 'CUTTING') {
      setCuttingModalTarget(order);
      return;
    }

    // Khusus WAITING_PURCHASING: Jika belum ada pencatatan bahan baku di gudang untuk SPK ini, wajibkan input belanja bahan
    if (currentConfig.key === 'WAITING_PURCHASING') {
      const hasPurchasedMaterials = !!(
        order.purchasedMaterialsSummary ||
        internalInventory.some((inv) => (order.spkNumber && inv.spkNumber === order.spkNumber) || (order.id && inv.orderId === order.id))
      );
      if (!hasPurchasedMaterials) {
        setPurchasingModalTarget(order);
        return;
      }
    }

    // Khusus WAITING_FINAL_PAYMENT: Jika sisa tagihan belum lunas, wajibkan catat pelunasan
    if (currentConfig.key === 'WAITING_FINAL_PAYMENT') {
      const isPaidFull = order.paymentStatus === 'PAID' || (order.remainingAmount !== undefined && order.remainingAmount <= 0);
      if (!isPaidFull) {
        setPaymentModalTarget({
          order,
          type: 'PELUNASAN',
          advanceRelayOnSuccess: true,
          nextStage: currentConfig.nextKey,
          nextStageLabel: currentConfig.nextDeptName,
        });
        return;
      }
    }

    // Khusus WAITING_DP: Wajibkan verifikasi DP minimal 50% dan foto bukti transfer sebelum estafet ke Tim Desain
    if (currentConfig.key === 'WAITING_DP') {
      const isDpVerified = (order.paymentStatus === 'DP_PAID' || order.paymentStatus === 'PAID') && stagePhotos.length >= 1;
      if (!isDpVerified) {
        setPaymentModalTarget({
          order,
          type: 'DP',
          advanceRelayOnSuccess: true,
          nextStage: currentConfig.nextKey,
          nextStageLabel: currentConfig.nextDeptName,
        });
        return;
      }
    }

    if (!hasPhotoForThisStage) {

      alert(
        `⚠️ SYARAT WAJIB ESTAFET BELUM TERPENUHI:\n\nDivisi "${currentConfig.deptName}" WAJIB mengunggah minimal 1 foto bukti pengerjaan sebelum pesanan dapat dioper ke "${currentConfig.nextDeptName}".\n\nSilakan ambil kamera atau upload foto bukti pengerjaan aktual sekarang.`
      );
      // Wajibkan upload foto sebelum oper estafet
      setProofModalTarget({ order, currentConfig });
      return;
    }

    // Jika foto sudah ada, eksekusi oper estafet langsung
    executeAdvanceRelay(order, currentConfig);
  };

  // Kirim Notifikasi ACC SPK ke WhatsApp Konsumen secara Otomatis saat Desain Dioper
  const handleSendSpkAccNotification = async (order: MockOrder) => {
    if (!['owner', 'admin', 'marketing', 'desain', 'produksi', 'operator', 'keuangan'].includes(currentRole)) {
      alert('Anda tidak memiliki wewenang untuk mengirim notifikasi ACC SPK ke konsumen.');
      return;
    }

    if (!order.customerPhone) {
      alert(`⚠️ Nomor WhatsApp konsumen pada SPK ${order.spkNumber} belum diisi.\n\nHarap lengkapi nomor WhatsApp konsumen pada lembar SPK agar sistem dapat mengirimkan notifikasi ACC via WhatsApp Gateway.`);
      return;
    }

    const trackingUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/track/${order.id}`
      : `https://www.alhijaz-management-system.com/track/${order.id}`;

    const isRevision = order.spkApprovalStatus === 'REVISION_REQUESTED' || order.designStatus === 'REVISION';

    const currentHour = parseInt(
      new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: 'numeric',
        hour12: false,
      }).format(new Date()),
      10
    );
    const greeting = currentHour >= 4 && currentHour < 11
      ? 'Halo selamat pagi'
      : currentHour >= 11 && currentHour < 15
      ? 'Halo selamat siang'
      : currentHour >= 15 && currentHour < 18
      ? 'Halo selamat sore'
      : 'Halo selamat malam';

    const message = isRevision
      ? `*AL HIJAZ GARMENT PRODUCTION*\n` +
        `*HASIL REVISI DESAIN & PERSETUJUAN (ACC) SPK*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n\n` +
        `${greeting} Kak *${order.customerName}* 👋,\n\n` +
        `Visual Mockup Desain & Lembar SPK resmi untuk pesanan Anda telah *SELESAI DIREVISI* oleh Tim Desainer AL HIJAZ GARMENT:\n\n` +
        `📦 *DATA PESANAN*\n` +
        `• *No. SPK*       : ${order.spkNumber || order.id}\n` +
        `• *Produk*        : ${order.productType || 'Pakaian Custom'}\n` +
        `• *Kuantitas*     : ${order.totalQty || 1} Pcs\n` +
        (order.spkRevisionNotes ? `• *Catatan Revisi*: "${order.spkRevisionNotes}"\n\n` : `\n`) +
        `⚠️ *PENTING - WAJIB DI-ACC SEBELUM PRODUKSI:*\n` +
        `Sesuai standar operasional (SOP) Workshop AL HIJAZ, proses produksi fisik (pengadaan bahan kain, pemotongan pola / cutting, dan cetak sablon/bordir) *BARU DAPAT DIMULAI* setelah Anda memeriksa dan menyetujui (ACC) hasil revisi lembar desain ini.\n\n` +
        `Hal ini sangat penting untuk memastikan hasil jadi pakaian 100% presisi sesuai spesifikasi yang disepakati.\n\n` +
        `👉 *MOHON SEGERA KLIK LINK DI BAWAH INI UNTUK ACC DESAIN:*\n` +
        `${trackingUrl}\n\n` +
        `_(Melalui tautan di atas, Anda dapat memeriksa visual mockup resolusi tinggi hasil revisi, mengunduh SPK format PDF A4, dan menekan tombol ACC Resmi dengan verifikasi nomor WhatsApp Anda)._\n\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Mohon kesediaannya untuk segera melakukan konfirmasi agar pesanan Anda dapat langsung kami jadwalkan ke meja potong kain tepat waktu 😊🙏\n\n` +
        `Salam hormat,\n` +
        `*AL HIJAZ GARMENT*`
      : `*AL HIJAZ GARMENT PRODUCTION*\n` +
        `*PERSETUJUAN (ACC) DESAIN & SPK*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n\n` +
        `${greeting} Kak *${order.customerName}* 👋,\n\n` +
        `Visual Mockup Desain & Lembar SPK resmi untuk pesanan Anda telah selesai dirancang oleh Tim Desainer AL HIJAZ GARMENT:\n\n` +
        `📦 *DATA PESANAN*\n` +
        `• *No. SPK*       : ${order.spkNumber || order.id}\n` +
        `• *Produk*        : ${order.productType || 'Pakaian Custom'}\n` +
        `• *Kuantitas*     : ${order.totalQty || 1} Pcs\n\n` +
        `⚠️ *PENTING - WAJIB DI-ACC SEBELUM PRODUKSI:*\n` +
        `Sesuai standar operasional (SOP) Workshop AL HIJAZ, proses produksi fisik (pengadaan bahan kain, pemotongan pola / cutting, dan cetak sablon/bordir) *BARU DAPAT DIMULAI* setelah Anda memeriksa dan menyetujui (ACC) lembar desain ini.\n\n` +
        `Hal ini sangat penting untuk memastikan hasil jadi pakaian 100% presisi sesuai spesifikasi yang disepakati.\n\n` +
        `👉 *MOHON SEGERA KLIK LINK DI BAWAH INI UNTUK ACC DESAIN:*\n` +
        `${trackingUrl}\n\n` +
        `_(Melalui tautan di atas, Anda dapat memeriksa visual mockup resolusi tinggi, mengunduh SPK format PDF A4, dan menekan tombol ACC Resmi dengan verifikasi nomor WhatsApp Anda)._\n\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Mohon kesediaannya untuk segera melakukan konfirmasi agar pesanan Anda dapat langsung kami jadwalkan ke meja potong kain tepat waktu 😊🙏\n\n` +
        `Salam hormat,\n` +
        `*AL HIJAZ GARMENT*`;

    // 1. Kirim via Gateway API otomatis di latar belakang server (Bukan manual tim desain)
    let sentViaGateway = false;
    setSendingAccOrderId(order.id);

    try {
      let mockupFix = order.mockupUrl || order.items?.[0]?.mockupUrl;
      if (!mockupFix) {
        const dp = (order.progressPhotos || order.productionPhotos || []).find((p) => p.stage === 'WAITING_DESIGN');
        if (dp?.photoUrl) mockupFix = dp.photoUrl;
      }
      let fullMockupUrl: string | undefined = undefined;
      if (mockupFix && typeof mockupFix === 'string') {
        if (mockupFix.startsWith('http')) fullMockupUrl = mockupFix;
        else if (mockupFix.startsWith('/')) fullMockupUrl = `https://www.alhijaz-management-system.com${mockupFix}`;
      }

      const res = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: order.customerPhone,
          message,
          orderId: order.id,
          stageNotice: 'ACC_SPK_NOTIFICATION',
          customerName: order.customerName,
          mediaUrl: fullMockupUrl, // HANYA FOTO MOCKUP FIX PESANAN!
        }),
      });

      const data = await res.json();
      if (data.success || data.data?.success || data.data?.status === 'SENT' || data.data?.status === 'SIMULATED') {
        sentViaGateway = true;
      }
    } catch (e) {
      console.warn('Gateway ACC SPK error:', e);
    } finally {
      setSendingAccOrderId(null);
    }

    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
    const isAlreadyAcc = isOrderSpkApproved(order);

    try {
      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};

      const approvalWaitData = {
        _savedAt: Date.now(),
        spkNotifiedAt: formattedTimestamp,
        productionStatus: (isAlreadyAcc && !isRevision) ? (order.productionStatus || 'WAITING_PURCHASING') : ('WAITING_APPROVAL' as WorkflowStage),
        designStatus: (isAlreadyAcc && !isRevision) ? 'APPROVED' : ('WAITING_APPROVAL' as any),
        spkApprovalStatus: (isAlreadyAcc && !isRevision) ? 'APPROVED' : ('WAITING_APPROVAL' as any),
        isCustomerAcc: (isAlreadyAcc && !isRevision) ? true : order.isCustomerAcc,
        spkApprovedAt: order.spkApprovedAt,
        spkApprovedBy: order.spkApprovedBy,
        spkApprovedPhone: order.spkApprovedPhone,
        currentDepartmentNotice: (isAlreadyAcc && !isRevision)
          ? `📲 Salinan lembar SPK & tracking telah dikirim via WhatsApp Gateway ke konsumen (${order.customerName}) pada ${formattedTimestamp}. Pesanan sudah resmi di-ACC dan berada di antrean produksi.`
          : `📲 Tautan ACC Mockup & SPK ${isRevision ? 'Hasil Revisi ' : ''}telah otomatis dikirim via WhatsApp Gateway ke WhatsApp konsumen (${order.customerName}) pada ${formattedTimestamp}. Menunggu persetujuan konsumen sebelum masuk Purchasing.`,
        stageTimestamps: {
          ...(order.stageTimestamps || {}),
          ...((!isAlreadyAcc || isRevision) ? { WAITING_APPROVAL: formattedTimestamp } : {}),
        },
      };

      // Jika pesanan sudah di-ACC, bersihkan override WAITING_APPROVAL yang mungkin tersimpan sebelumnya
      if (isAlreadyAcc && !isRevision) {
        if (map[order.id]?.productionStatus === 'WAITING_APPROVAL') {
          delete map[order.id];
        }
        if (order.spkNumber && map[order.spkNumber]?.productionStatus === 'WAITING_APPROVAL') {
          delete map[order.spkNumber];
        }
      } else {
        map[order.id] = {
          ...(map[order.id] || {}),
          ...approvalWaitData,
        };
        if (order.spkNumber) {
          map[order.spkNumber] = map[order.id];
        }
      }
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));

      const clientRaw = localStorage.getItem('armey_client_submitted_orders');
      if (clientRaw) {
        const clientOrders: MockOrder[] = JSON.parse(clientRaw);
        const idx = clientOrders.findIndex((o) => o.id === order.id);
        if (idx !== -1) {
          clientOrders[idx] = { ...clientOrders[idx], ...approvalWaitData };
          localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
        }
      }

      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));

      // Sinkronisasi server
      try {
        await updateFullOrder(order.id, approvalWaitData);
      } catch (eServer) {
        console.warn('Gagal sync updateFullOrder ke server:', eServer);
      }

      // Oper estafet ke WAITING_APPROVAL HANYA jika memang belum di-ACC atau sedang mengajukan revisi
      if (!isAlreadyAcc || isRevision) {
        onAdvanceRelay(
          order.id,
          'WAITING_APPROVAL',
          `ACC_ALREADY_SENT_DIRECTLY: Tautan ACC Mockup & SPK ${isRevision ? 'Hasil Revisi ' : ''}telah otomatis dikirim via WhatsApp Gateway ke WhatsApp konsumen (${order.customerName}). Menunggu persetujuan konsumen sebelum masuk Purchasing.`,
          undefined,
          approvalWaitData
        );
      }
    } catch (err) {
      console.warn('Gagal rekam notif sent & oper ke WAITING_APPROVAL:', err);
    }

    recordSpkNotificationSent(order.id).catch((err) => {
      console.warn('Gagal sync notif sent ke server:', err);
    });

    setNotificationToast({
      title: isRevision ? 'WhatsApp Gateway: Revisi ACC Terkirim' : 'WhatsApp Gateway: ACC SPK Terkirim',
      description: `Sistem WhatsApp Gateway telah berhasil mengirim draf mockup visual ${isRevision ? 'hasil revisi ' : ''}dan formulir ACC SPK ${order.spkNumber} langsung ke nomor konsumen (${order.customerPhone}).`,
      nextDept: 'Konsumen',
    });
    setTimeout(() => setNotificationToast(null), 6000);
  };

  // Handler: Persetujuan Konsumen (ACC SPK & Desain) -> Khusus Owner & Admin (Bypass Manual)
  const handleCustomerAccSpk = async (order: MockOrder) => {
    if (!['owner', 'admin'].includes(currentRole)) {
      alert('⚠️ HAK AKSES DIBATASI:\n\nSesuai SOP, hanya wewenang Owner dan Admin yang dapat memverifikasi ACC SPK manual.');
      return;
    }

    // 1. Jika pesanan masih di WAITING_DP (DP belum diverifikasi Marketing dengan foto bukti)
    if (order.productionStatus === 'WAITING_DP') {
      alert(
        `⚠️ SOP ESTAFET BERURUTAN:\n\nPesanan ${order.spkNumber} saat ini masih berada di stasiun 01/09 (Marketing/Keuangan: Verifikasi DP 50%).\n\nMarketing WAJIB mengunggah foto bukti pembayaran DP terlebih dahulu dan mengoper estafet ke Tim Desain.`
      );
      return;
    }

    // 2. Jika di WAITING_DESIGN atau WAITING_APPROVAL, periksa apakah Tim Desain sudah melampirkan mockup visual atau foto bukti
    const designPhotos = (order.progressPhotos || order.productionPhotos || []).filter(
      (p) => p.stage === 'WAITING_DESIGN'
    );
    const hasDesignMockup = designPhotos.length > 0 || Boolean(order.mockupUrl || (order as any).mockupDesign || order.items?.[0]?.mockupUrl);
    if (!hasDesignMockup) {
      alert(
        `⚠️ SOP ESTAFET BERURUTAN:\n\nTim Desain belum mengunggah mockup visual atau foto bukti pengerjaan untuk pesanan ${order.spkNumber}.\n\nSetiap stasiun WAJIB mengunggah minimal 1 mockup / foto bukti sebelum estafet dapat diteruskan ke Tim Purchasing!`
      );
      return;
    }

    if (!confirm(`Konfirmasi ACC SPK resmi untuk ${order.spkNumber} (${order.customerName})?\n\nSebagai ${currentRole.toUpperCase()}, pesanan ini akan disahkan status ACC-nya. Tombol penerusan ke antrean Purchasing akan langsung aktif.`)) {
      return;
    }

    playChimeSound();
    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
    const approverLabel = `${currentRole.toUpperCase()} (Verifikasi Manual)`;

    const isPercetakanOrder = getProductionCategory(order) === 'PERCETAKAN';
    const existingStageIdx = RELAY_STAGE_ORDER_MAP[order.productionStatus] ?? -1;
    const nextTargetStage: WorkflowStage = isPercetakanOrder ? 'APPLICATION' : 'WAITING_PURCHASING';
    const targetStageIdx = RELAY_STAGE_ORDER_MAP[nextTargetStage];
    const targetStatus = (existingStageIdx < targetStageIdx ? nextTargetStage : order.productionStatus) as WorkflowStage;

    const approvalData = {
      _savedAt: Date.now(),
      spkApprovalStatus: 'APPROVED' as any,
      isCustomerAcc: true,
      designStatus: 'APPROVED' as any,
      spkApprovedAt: formattedTimestamp,
      spkApprovedBy: approverLabel,
      productionStatus: targetStatus,
      currentDepartmentNotice: existingStageIdx < targetStageIdx
        ? (isPercetakanOrder
            ? `✅ SPK telah di-ACC (Diverifikasi oleh ${approverLabel}) pada ${formattedTimestamp}. Pesanan diteruskan ke Proses Produksi Percetakan (Cetak Merchandise & Finishing).`
            : `✅ SPK telah di-ACC (Diverifikasi oleh ${approverLabel}) pada ${formattedTimestamp}. Pesanan otomatis diteruskan ke Tim Purchasing: Pengadaan bahan kain & aksesoris.`)
        : (order.currentDepartmentNotice || `✅ SPK telah di-ACC (Diverifikasi oleh ${approverLabel}) pada ${formattedTimestamp}. Pesanan dalam proses produksi bengkel AL HIJAZ.`),
      stageTimestamps: {
        ...(order.stageTimestamps || {}),
        WAITING_APPROVAL: formattedTimestamp,
        ...(existingStageIdx < targetStageIdx ? { [nextTargetStage]: formattedTimestamp } : {}),
      },
    };

    try {
      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};
      map[order.id] = {
        ...(map[order.id] || {}),
        ...approvalData,
      };
      if (order.spkNumber) {
        map[order.spkNumber] = map[order.id];
      }
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));
    } catch (e) {
      console.warn('Gagal update local override:', e);
    }

    // Sinkronisasi permanen ke database server pusat
    try {
      await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'APPROVE_SPK',
          isOwnerBypass: true,
          approverName: approverLabel,
        }),
      });
    } catch (serverErr) {
      console.warn('Gagal sync ACC manual ke server:', serverErr);
    }

    // Perbarui state di komponen utama: Pesanan otomatis diteruskan langsung ke Purchasing / Produksi jika belum sampai sana
    onAdvanceRelay(
      order.id,
      targetStatus,
      existingStageIdx < targetStageIdx
        ? (isPercetakanOrder
            ? `SPK ${order.spkNumber} telah di-ACC resmi (Diverifikasi oleh ${approverLabel}). Pesanan diteruskan ke Proses Produksi Percetakan.`
            : `SPK ${order.spkNumber} telah di-ACC resmi (Diverifikasi oleh ${approverLabel}). Pesanan otomatis masuk ke antrean Tim Purchasing & SPK Bahan.`)
        : (order.currentDepartmentNotice || `SPK ${order.spkNumber} telah di-ACC resmi (Diverifikasi oleh ${approverLabel}).`),
      undefined,
      approvalData
    );

    // Kirim notifikasi chat ke Tim Desain & Marketing
    try {
      await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: 'marketing_design',
          senderRole: currentRole,
          senderName: currentRole === 'marketing' ? 'Rapi Adriansyah, S.Sos' : 'Admin Keuangan',
          text: `🎉 *SPK TELAH DI-ACC RESMI:* Pesanan *${order.spkNumber}* (${order.customerName} - ${order.totalQty} Pcs) telah disetujui! Pesanan otomatis diteruskan ke antrean Tim Purchasing untuk pengadaan bahan.`,
          spkMention: order.spkNumber,
        }),
      });
    } catch (e) {
      console.warn('Gagal kirim notif chat:', e);
    }

    setNotificationToast({
      title: 'SPK Di-ACC & Masuk Purchasing',
      description: `Pesanan ${order.spkNumber} (${order.customerName}) telah disahkan dan otomatis diteruskan ke antrean Tim Purchasing & SPK Bahan.`,
      nextDept: 'Purchasing & Shipping',
    });
    setTimeout(() => setNotificationToast(null), 7000);
  };

  // Handler: Catat Permintaan Revisi Konsumen -> Otomatis Kembalikan ke Tim Desain
  const handleCustomerRequestRevision = async (order: MockOrder) => {
    if (!['owner', 'admin', 'marketing'].includes(currentRole)) {
      alert('Wewenang mencatat revisi konsumen ada pada Admin, Marketing, dan Owner.');
      return;
    }

    const notes = window.prompt(
      `Masukkan Catatan Revisi Desain dari Konsumen (${order.spkNumber} - ${order.customerName}):\n(Contoh: Warna rib leher diganti hitam, sablon punggung diperbesar 3cm)`,
      order.spkRevisionNotes || ''
    );

    if (notes === null || !notes.trim()) {
      return;
    }

    playChimeSound();
    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

    const revisionData = {
      spkApprovalStatus: 'REVISION_REQUESTED' as any,
      spkRevisionNotes: notes.trim(),
      revisionNotes: notes.trim(),
      designStatus: 'REVISION' as any,
      productionStatus: 'WAITING_DESIGN' as WorkflowStage,
      isCustomerAcc: false,
      currentDepartmentNotice: `⚠️ Permintaan revisi konsumen diterima pada ${formattedTimestamp}: "${notes.trim()}". Tugas dikembalikan ke Tim Desain untuk penyempurnaan mockup & logo SPK.`,
    };

    try {
      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};
      map[order.id] = {
        ...(map[order.id] || {}),
        ...revisionData,
      };
      if (order.spkNumber) {
        map[order.spkNumber] = map[order.id];
      }
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));
    } catch (e) {
      console.warn('Gagal update local override:', e);
    }

    // Kembalikan alur estafet ke WAITING_DESIGN dengan flag REVISION
    onAdvanceRelay(
      order.id,
      'WAITING_DESIGN',
      `Konsumen mengajukan revisi SPK ${order.spkNumber}: "${notes.trim()}". Tugas dikembalikan ke Tim Desain.`,
      undefined,
      revisionData
    );

    // Kirim notifikasi chat ke Tim Desain
    try {
      await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: 'marketing_design',
          senderRole: currentRole,
          senderName: currentRole === 'marketing' ? 'Rapi Adriansyah, S.Sos' : 'Admin Keuangan',
          text: `⚠️ *PERMINTAAN REVISI KONSUMEN:* SPK *${order.spkNumber}* (${order.customerName}) memerlukan perbaikan desain!\n📝 *Catatan:* "${notes.trim()}".\n👉 Mohon Tim Desain klik *Edit Mockup & Logo* untuk memperbarui SPK.`,
          spkMention: order.spkNumber,
        }),
      });
    } catch (e) {
      console.warn('Gagal kirim notif chat:', e);
    }

    setNotificationToast({
      title: 'Permintaan Revisi Dicatat! ⚠️',
      description: `SPK ${order.spkNumber} berhasil dikembalikan ke stasiun Tim Desain dengan catatan: "${notes.trim()}". Tim Desain telah dinotifikasi.`,
      nextDept: 'Desain Grafis',
    });
    setTimeout(() => setNotificationToast(null), 7000);
  };

  // Eksekusi Lanjutan Estafet & Rekam Timestamp Serah Terima (Tanggal & Jam WIB)
  const executeAdvanceRelay = (
    order: MockOrder, 
    currentConfig: RelayStationConfig,
    customPhotos?: ProductionPhotoProof[],
    extraData?: { trackingNumber?: string; courier?: string }
  ) => {
    playChimeSound();

    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

    const isOrderFullyPaid = order.paymentStatus === 'PAID' || (order.remainingAmount !== undefined && order.remainingAmount <= 0);
    const isPercetakanOrder = getProductionCategory(order) === 'PERCETAKAN';

    let nextStageKey = currentConfig.nextKey;
    let nextStageDeptName = currentConfig.nextDeptName;
    let nextStageNotice = currentConfig.nextNotice;

    // Alur Khusus Percetakan:
    // 1. Dari Desain Grafis / Menunggu ACC -> Langsung ke Proses Produksi Percetakan (APPLICATION)
    // 2. Dari Proses Produksi Percetakan -> Langsung ke Pelunasan (atau Ekspedisi jika sudah lunas)
    if (isPercetakanOrder) {
      if (currentConfig.key === 'WAITING_DESIGN' || currentConfig.key === 'WAITING_APPROVAL') {
        nextStageKey = 'APPLICATION';
        nextStageDeptName = 'Produksi (Proses Cetak Percetakan)';
        nextStageNotice = 'SPK & Desain telah di-ACC resmi. Pesanan merchandise masuk proses cetak, finishing & rakit percetakan.';
      } else if (currentConfig.key === 'APPLICATION') {
        if (isOrderFullyPaid) {
          nextStageKey = 'WAITING_SHIPPING';
          nextStageDeptName = 'Purchasing & Shipping (Ekspedisi & Kirim)';
          nextStageNotice = 'Produksi percetakan selesai & pesanan sudah lunas 100%. Antrean diteruskan ke Tim Ekspedisi untuk pengiriman.';
        } else {
          nextStageKey = 'WAITING_FINAL_PAYMENT';
          nextStageDeptName = 'Keuangan / Marketing (Pelunasan)';
          nextStageNotice = 'Produksi percetakan selesai. Foto hasil jadi merchandise siap dikirim ke konsumen untuk penagihan pelunasan sisa pesanan.';
        }
      }
    } else {
      // Logika Otomatisasi Alur Estafet Konveksi Pakaian:
      // Jika pesanan berada di tahap QC & Finishing (QC_PACKING):
      // Apabila pesanan SUDAH LUNAS di awal (paymentStatus === 'PAID' atau remainingAmount <= 0),
      // sistem otomatis langsung mengoper ke WAITING_SHIPPING (Meja Ekspedisi & Shipping)!
      // Tidak perlu mampir ke Meja Tagih Pelunasan karena sudah lunas di awal.
      if (currentConfig.key === 'QC_PACKING') {
        if (isOrderFullyPaid) {
          nextStageKey = 'WAITING_SHIPPING';
          nextStageDeptName = 'Purchasing & Shipping (Ekspedisi & Kirim)';
          nextStageNotice = 'Pesanan sudah lunas di awal dan telah lolos QC 100%. Antrean otomatis diteruskan ke Tim Purchasing & Shipping untuk pengemasan kardus & serah terima kurir ekspedisi.';
        } else {
          nextStageKey = 'WAITING_FINAL_PAYMENT';
          nextStageDeptName = 'Keuangan / Marketing';
          nextStageNotice = 'Lolos QC 100%. Tugas masuk ke Keuangan: Foto hasil jadi pakaian & terbitkan invoice tagihan pelunasan sisa tagihan sebelum pengiriman.';
        }
      }
    }

    const existingTimestamps = order.stageTimestamps || {};
    const updatedTimestamps: Record<string, string> = {
      ...existingTimestamps,
      [currentConfig.key]: existingTimestamps[currentConfig.key] || formattedTimestamp,
      [nextStageKey]: formattedTimestamp,
    };

    const initialExistingPhotos = (order.progressPhotos || order.productionPhotos || []) as ProductionPhotoProof[];
    let photosToSave: ProductionPhotoProof[] = mergeOrderPhotoProofs(
      customPhotos,
      initialExistingPhotos
    );

    const resiNumber = (extraData?.trackingNumber !== undefined && extraData?.trackingNumber !== '')
      ? extraData.trackingNumber
      : (shippingResiInput[order.id] !== undefined ? shippingResiInput[order.id] : (order.trackingNumber || ''));
    const courierName = extraData?.courier || shippingCourierInput[order.id] || order.courier || 'J&T Cargo';
    const isFinishingPayment = currentConfig.key === 'WAITING_FINAL_PAYMENT' || nextStageKey === 'WAITING_SHIPPING' || nextStageKey === 'COMPLETED';
    const isPassingDp = currentConfig.key === 'WAITING_DP';
    const updatedPaymentStatus = isFinishingPayment 
      ? 'PAID' 
      : (isPassingDp ? (isOrderFullyPaid ? 'PAID' : 'DP_PAID') : (order.paymentStatus || 'DP_PAID'));
    const updatedRemaining = isFinishingPayment ? 0 : order.remainingAmount;

    try {
      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};
      const localExisting = (map[order.id]?.progressPhotos || map[order.spkNumber]?.progressPhotos || []) as ProductionPhotoProof[];
      if (localExisting.length > 0) {
        photosToSave = mergeOrderPhotoProofs(customPhotos, photosToSave, localExisting);
      }

      map[order.id] = {
        ...(map[order.id] || {}),
        productionStatus: nextStageKey,
        currentDepartmentNotice: nextStageNotice,
        paymentStatus: updatedPaymentStatus,
        remainingAmount: updatedRemaining,
        stageTimestamps: updatedTimestamps,
        lastUpdatedAt: formattedTimestamp,
        progressPhotos: photosToSave,
        productionPhotos: photosToSave,
        ...((currentConfig.key === 'WAITING_SHIPPING' || nextStageKey === 'COMPLETED') && resiNumber ? {
          trackingNumber: resiNumber,
          shippingTrackingNumber: resiNumber,
          courier: courierName,
          shippingCourier: courierName,
        } : {}),
      };
      if (order.spkNumber) {
        map[order.spkNumber] = map[order.id];
      }
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));

      // Juga sinkronkan ke client_submitted_orders jika ada
      const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
      if (clientOrdersRaw) {
        const clientOrders: MockOrder[] = JSON.parse(clientOrdersRaw);
        const idx = clientOrders.findIndex((o) => o.id === order.id || o.spkNumber === order.spkNumber);
        if (idx !== -1) {
          clientOrders[idx] = {
            ...clientOrders[idx],
            productionStatus: nextStageKey,
            currentDepartmentNotice: nextStageNotice,
            paymentStatus: updatedPaymentStatus,
            remainingAmount: updatedRemaining,
            stageTimestamps: updatedTimestamps,
            progressPhotos: photosToSave,
            productionPhotos: photosToSave,
            ...((currentConfig.key === 'WAITING_SHIPPING' || nextStageKey === 'COMPLETED') && resiNumber ? {
              trackingNumber: resiNumber,
              shippingTrackingNumber: resiNumber,
              courier: courierName,
              shippingCourier: courierName as any,
            } : {}),
          };
          localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
        }
      }

      setLocalOverrides({ ...map });
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));
      broadcastRelaySync({
        type: 'ORDER_SYNC',
        orderId: order.id,
        spkNumber: order.spkNumber,
        productionStatus: nextStageKey,
        currentDepartmentNotice: nextStageNotice,
        stageTimestamps: updatedTimestamps,
        photos: photosToSave,
        timestamp: Date.now(),
      });
    } catch (err) {
      console.warn('Gagal simpan stage timestamps:', err);
    }

    onAdvanceRelay(
      order.id, 
      nextStageKey, 
      nextStageNotice,
      photosToSave,
      {
        paymentStatus: updatedPaymentStatus,
        remainingAmount: updatedRemaining,
        stageTimestamps: updatedTimestamps,
        lastUpdatedAt: formattedTimestamp,
        isCustomerAcc: order.isCustomerAcc || currentConfig.key !== 'WAITING_DP',
        spkApprovalStatus: order.spkApprovalStatus || (currentConfig.key !== 'WAITING_DP' ? 'APPROVED' : 'PENDING'),
        ...((currentConfig.key === 'WAITING_SHIPPING' || nextStageKey === 'COMPLETED') ? {
          trackingNumber: resiNumber || '',
          shippingTrackingNumber: resiNumber || '',
          courier: courierName,
          shippingCourier: courierName as any,
        } : {}),
      }
    );

    // Jaminan Dual-Path Real-Time Server Persistence:
    // Kirim sinkronisasi PATCH langsung ke database server untuk SEMUA tahapan estafet
    try {
      fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productionStatus: nextStageKey,
          currentDepartmentNotice: nextStageNotice,
          stageTimestamps: updatedTimestamps,
          progressPhotos: photosToSave,
          productionPhotos: photosToSave,
          paymentStatus: updatedPaymentStatus,
          remainingAmount: updatedRemaining,
          isCustomerAcc: order.isCustomerAcc || currentConfig.key !== 'WAITING_DP',
          spkApprovalStatus: order.spkApprovalStatus || (currentConfig.key !== 'WAITING_DP' ? 'APPROVED' : 'PENDING'),
          ...((currentConfig.key === 'WAITING_SHIPPING' || nextStageKey === 'COMPLETED') && resiNumber ? {
            trackingNumber: resiNumber,
            shippingTrackingNumber: resiNumber,
            courier: courierName,
            shippingCourier: courierName,
          } : {}),
        }),
      }).catch((err) => console.warn('[executeAdvanceRelay] Direct PATCH to server error:', err));
    } catch (patchErr) {
      console.warn('[executeAdvanceRelay] Direct PATCH invocation failed:', patchErr);
    }

    setNotificationToast({
      title: `Estafet Berhasil Diteruskan`,
      description: `Pesanan ${order.spkNumber} (${order.customerName}) telah diserahkan dari [${currentConfig.deptName}] ke [${nextStageDeptName}] pada ${formattedTimestamp}.`,
      nextDept: nextStageDeptName,
    });

    setTimeout(() => {
      setNotificationToast(null);
    }, 7000);
  };

  // Konfirmasi Foto dari Modal & Lanjutkan Estafet
  const handleConfirmAdvanceWithPhoto = (photos: ProductionPhotoProof[], extraData?: { trackingNumber?: string; courier?: string }) => {
    if (!proofModalTarget) return;
    const { order, currentConfig } = proofModalTarget;

    if (extraData?.trackingNumber) {
      setShippingResiInput((prev) => ({ ...prev, [order.id]: extraData.trackingNumber! }));
    }
    if (extraData?.courier) {
      setShippingCourierInput((prev) => ({ ...prev, [order.id]: extraData.courier! }));
    }

    const existingPhotos = (order.progressPhotos || order.productionPhotos || []) as ProductionPhotoProof[];
    const otherStagePhotos = existingPhotos.filter((p) => p.stage !== currentConfig.key);
    const updatedPhotos = mergeOrderPhotoProofs(photos, otherStagePhotos);

    try {
      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};

      map[order.id] = {
        ...(map[order.id] || {}),
        progressPhotos: updatedPhotos,
        productionPhotos: updatedPhotos,
      };
      if (order.spkNumber) {
        map[order.spkNumber] = map[order.id];
      }
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));

      // Juga sinkronkan ke client_submitted_orders jika ada
      const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
      if (clientOrdersRaw) {
        const clientOrders: MockOrder[] = JSON.parse(clientOrdersRaw);
        const idx = clientOrders.findIndex((o) => o.id === order.id || o.spkNumber === order.spkNumber);
        if (idx !== -1) {
          clientOrders[idx] = {
            ...clientOrders[idx],
            progressPhotos: updatedPhotos,
            productionPhotos: updatedPhotos,
          };
          localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
        }
      }

      setLocalOverrides({ ...map });
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));
      onSaveProgressPhotos?.(order.id, updatedPhotos);

      // Sinkronkan foto langsung ke REST API database server
      try {
        fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            progressPhotos: updatedPhotos,
            productionPhotos: updatedPhotos,
            currentDepartmentNotice: `📸 ${photos.length} foto bukti pengerjaan (${currentConfig.deptName}) berhasil diunggah oleh ${photos[0]?.operatorName || 'Operator'}.`,
          }),
        }).catch((err) => console.warn('[handleSavePhotoProofOnly] Direct PATCH foto error:', err));
      } catch {}
    } catch (err) {
      console.warn('Gagal simpan foto bukti:', err);
    }

    // 1. Validasi ACC SPK Konsumen jika hendak dioper ke Purchasing
    const isSpkAcc = isOrderSpkApproved(order);

    // KHUSUS STASIUN 02 DESAIN GRAFIS:
    // Foto bukti pengerjaan tersimpan tanpa otomatis memicu kirim WA ACC ke konsumen.
    // Pengiriman WA ACC hanya dieksekusi saat Tim Desain secara eksplisit mengklik tombol "Selesai Desain & Oper ke Konsumen".
    if (currentConfig.key === 'WAITING_DESIGN' && !isSpkAcc) {
      setProofModalTarget(null);
      alert(
        `📷 BUKTI FOTO DESAIN TERSIMPAN:\n\nFoto bukti pengerjaan desain SPK ${order.spkNumber || order.id} (${order.customerName}) berhasil disimpan.\n\n⚠️ Notifikasi WhatsApp ACC ke konsumen BELUM dikirim.\nJika visual mockup sudah selesai dan siap di-ACC konsumen, silakan gunakan tombol '🎨 Selesai Desain & Oper ke Konsumen (Kirim WA Otomatis)' pada kartu pesanan.`
      );
      return;
    }

    if (currentConfig.nextKey === 'WAITING_PURCHASING' && !isSpkAcc) {
      alert(
        `⛔ OPER ESTAFET DITOLAK:\n\nFoto bukti pengerjaan berhasil disimpan, namun SPK ${order.spkNumber || order.id} (${order.customerName}) BELUM disetujui (ACC) oleh konsumen via link tracking!\n\nSesuai SOP ketat AL HIJAZ GARMENT, pesanan TIDAK DAPAT dioper ke Purchasing sampai konsumen melakukan persetujuan resmi melalui nomor WhatsApp atau link tracking.`
      );
      setProofModalTarget(null);
      return;
    }

    setProofModalTarget(null);
    executeAdvanceRelay(order, currentConfig, updatedPhotos, extraData);
  };

  // Simpan Foto Bukti Saja (Tanpa Langsung Oper Estafet) -> Membuka Kunci Tombol Oper
  const handleSavePhotoProofOnly = (photos: ProductionPhotoProof[]) => {
    if (!proofModalTarget) return;
    const { order, currentConfig } = proofModalTarget;

    try {
      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};
      const existingPhotos = (order.progressPhotos || order.productionPhotos || []) as ProductionPhotoProof[];
      const otherStagePhotos = existingPhotos.filter((p) => p.stage !== currentConfig.key);
      const updatedPhotos = mergeOrderPhotoProofs(photos, otherStagePhotos);

      map[order.id] = {
        ...(map[order.id] || {}),
        progressPhotos: updatedPhotos,
        productionPhotos: updatedPhotos,
        currentDepartmentNotice: `📸 ${photos.length} foto bukti pengerjaan (${currentConfig.deptName}) berhasil diunggah oleh ${photos[0]?.operatorName || 'Operator'}.`,
      };
      if (order.spkNumber) {
        map[order.spkNumber] = map[order.id];
      }
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));

      // Juga sinkronkan ke client_submitted_orders jika ada
      const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
      if (clientOrdersRaw) {
        const clientOrders: MockOrder[] = JSON.parse(clientOrdersRaw);
        const idx = clientOrders.findIndex((o) => o.id === order.id || o.spkNumber === order.spkNumber);
        if (idx !== -1) {
          clientOrders[idx] = {
            ...clientOrders[idx],
            progressPhotos: updatedPhotos,
            productionPhotos: updatedPhotos,
          };
          localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
        }
      }

      onSaveProgressPhotos?.(order.id, updatedPhotos);

      // Sinkronkan foto langsung ke REST API database server
      try {
        fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            progressPhotos: updatedPhotos,
            productionPhotos: updatedPhotos,
            currentDepartmentNotice: `📸 ${photos.length} foto bukti pengerjaan (${currentConfig.deptName}) berhasil diunggah oleh ${photos[0]?.operatorName || 'Operator'}.`,
          }),
        }).catch((err) => console.warn('[handleSavePhotoProofOnly] Direct PATCH foto error:', err));
      } catch {}

      setLocalOverrides({ ...map });
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));
      broadcastRelaySync({
        type: 'PHOTO_UPDATED',
        orderId: order.id,
        spkNumber: order.spkNumber,
        photos: updatedPhotos,
        timestamp: Date.now(),
      });
      playChimeSound();
    } catch (err) {
      console.warn('Gagal simpan foto bukti:', err);
    }

    setProofModalTarget(null);
    setNotificationToast({
      title: `${photos.length} Foto Bukti Berhasil Diunggah! 📸`,
      description: `Dokumentasi untuk ${currentConfig.deptName} telah tersimpan (${photos.length} foto). Tombol "Oper ke Tim Selanjutnya" sekarang TERBUKA dan dapat diklik!`,
      nextDept: currentConfig.deptName,
    });
    setTimeout(() => {
      setNotificationToast(null);
    }, 6000);
  };

  // Simpan Nomor Resi & Kurir Ekspedisi oleh Divisi Shipping / Manajemen (Sinkron Langsung ke Server & Multi-Device)
  const handleSaveResiInfo = async (orderId: string) => {
    const currentOrder = orders.find((o) => o.id === orderId);
    const resi = shippingResiInput[orderId] !== undefined ? shippingResiInput[orderId] : (currentOrder?.trackingNumber || '');
    const courier = shippingCourierInput[orderId] || currentOrder?.courier || 'J&T Cargo';
    if (!resi || !resi.trim()) {
      alert('Silakan ketik nomor resi pengiriman terlebih dahulu.');
      return;
    }

    const cleanResi = resi.trim();
    const cleanCourier = courier.trim();
    const noticeText = `Nomor Resi Ekspedisi ${cleanCourier}: ${cleanResi} telah diinput oleh Tim Shipping. Paket dalam perjalanan.`;

    setIsSavingResi((prev) => ({ ...prev, [orderId]: true }));

    try {
      // 1. Simpan ke database server via REST API PATCH
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackingNumber: cleanResi,
          shippingTrackingNumber: cleanResi,
          courier: cleanCourier,
          shippingCourier: cleanCourier,
          currentDepartmentNotice: noticeText,
        }),
      });

      if (!res.ok) {
        console.warn('Gagal PATCH resi ke server:', res.statusText);
      }

      // 2. Simpan ke localStorage override
      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};
      map[orderId] = {
        ...(map[orderId] || {}),
        trackingNumber: cleanResi,
        shippingTrackingNumber: cleanResi,
        courier: cleanCourier,
        shippingCourier: cleanCourier,
        currentDepartmentNotice: noticeText,
      };
      if (currentOrder?.spkNumber) {
        map[currentOrder.spkNumber] = map[orderId];
      }
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));

      const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
      if (clientOrdersRaw) {
        const clientOrders: MockOrder[] = JSON.parse(clientOrdersRaw);
        const idx = clientOrders.findIndex((o) => o.id === orderId || o.spkNumber === orderId);
        if (idx !== -1) {
          clientOrders[idx] = {
            ...clientOrders[idx],
            trackingNumber: cleanResi,
            shippingTrackingNumber: cleanResi,
            courier: cleanCourier,
            shippingCourier: cleanCourier as any,
            currentDepartmentNotice: noticeText,
          };
          localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
        }
      }

      setLocalOverrides({ ...map });
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));
      broadcastRelaySync({
        type: 'RESI_UPDATED',
        orderId,
        spkNumber: currentOrder?.spkNumber,
        trackingNumber: cleanResi,
        courier: cleanCourier,
        timestamp: Date.now(),
      });
      playChimeSound();
      setNotificationToast({
        title: 'Nomor Resi Berhasil Disimpan & Disinkronkan',
        description: `Resi ${cleanResi} (${cleanCourier}) telah tersimpan ke server database & live tracking konsumen aktif.`,
        nextDept: 'Shipping & Ekspedisi',
      });
      setTimeout(() => setNotificationToast(null), 6000);
    } catch (e) {
      console.error('Error simpan resi:', e);
      alert('Gagal menyimpan nomor resi ke server.');
    } finally {
      setIsSavingResi((prev) => ({ ...prev, [orderId]: false }));
    }
  };

  // Upload File Master Produksi (CDR, PSD, AI, PDF) untuk Posisi Sablon / Bordir
  const handleMasterFileUpload = async (orderId: string, positionKey: 'chestLeft' | 'chestRight' | 'sleeveLeft' | 'sleeveRight' | 'back', positionLabel: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const isImage = /\.(png|jpe?g|webp|gif)$/i.test(file.name);
      let finalUrl = '';

      if (isImage) {
        const compressed = await compressImageClient(file, 900, 900, 0.88);
        finalUrl = compressed;
        const uploadRes = await uploadDataUrlToServer(compressed, file.name || `master_${Date.now()}.png`, 'designs');
        if (uploadRes && uploadRes.success && uploadRes.url) {
          finalUrl = uploadRes.url;
        }
      } else {
        const uploadRes = await uploadFileToServer(file, 'designs');
        if (uploadRes && uploadRes.success && uploadRes.url) {
          finalUrl = uploadRes.url;
        }
      }

      if (!finalUrl) {
        finalUrl = await new Promise<string>((resolve) => {
          const r = new FileReader();
          r.onload = (ev) => resolve((ev.target?.result as string) || '');
          r.readAsDataURL(file);
        });
      }

      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};
      const currentOrder = orders.find((o) => o.id === orderId);
      const existingPlacements = currentOrder?.designPlacements || {};

      const updatedPlacements: DesignPlacements = {
        ...existingPlacements,
        [positionKey]: {
          ...(existingPlacements as any)[positionKey],
          enabled: true,
          productionFileUrl: finalUrl,
          productionFileName: file.name,
          fileUrl: finalUrl,
          fileName: file.name,
          description: `File master ${file.name} telah diunggah oleh tim desain`,
        },
      };

      map[orderId] = {
        ...(map[orderId] || {}),
        designPlacements: updatedPlacements,
        currentDepartmentNotice: `🎨 File master sablon/bordir (${file.name}) posisi ${positionLabel} telah di-upload oleh Tim Desain.`,
      };

      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
      window.dispatchEvent(new Event('storage'));
      alert(`✅ File master produksi (${file.name}) untuk ${positionLabel} berhasil di-upload! Otomatis siap diakses tim sablon & bordir.`);
      setMasterUploadTarget(null);
    } catch (err) {
      console.error(err);
    }
  };

  // Salin Nomor SPK / Link
  const handleCopy = (text: string, id: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedOrderId(id);
      setTimeout(() => setCopiedOrderId(null), 2000);
    }
  };

  // Simpan / Perbarui Kendala Keterlambatan Produksi & Revisi Estimasi Deadline
  const handleSaveProductionDelay = (orderId: string, delayData: ProductionDelayIssue | null | undefined) => {
    try {
      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};
      map[orderId] = {
        ...(map[orderId] || {}),
        productionDelay: delayData || undefined,
        currentDepartmentNotice: delayData?.hasDelay
          ? `⚠️ KENDALA PRODUKSI (${delayData.department}): ${delayData.description} (Target baru: ${delayData.revisedDeadline})`
          : '✅ Kendala produksi terselesaikan / tepat waktu.',
      };
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      console.error('Gagal update kendala produksi:', err);
    }
  };

  // Upload Mockup oleh Desainer (Format Potret 9:16, Cepat & Terkompresi)
  const handleMockupUpload = async (orderId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      alert('⚠️ Ukuran file melebihi batas maksimal 25MB!');
      return;
    }

    try {
      // 1. Kompresi kilat client-side (<100ms)
      const compressedDataUrl = await compressImageClient(file, 1200, 1600, 0.85);
      let finalMockupUrl = compressedDataUrl;

      // 2. Upload ke server storage di latar belakang
      uploadDataUrlToServer(compressedDataUrl, file.name || `mockup_${Date.now()}.png`, 'designs')
        .then((res) => {
          if (res && res.success && res.url) {
            const stored = localStorage.getItem('armey_orders_status_override');
            const map = stored ? JSON.parse(stored) : {};
            if (map[orderId]) {
              map[orderId].mockupUrl = res.url;
              localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
              window.dispatchEvent(new Event('storage'));
            }
          }
        })
        .catch(() => {});

      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};
      const targetOrder = orders.find(o => o.id === orderId || o.spkNumber === orderId);
      const isPastDesign = targetOrder && ['WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'].includes(targetOrder.productionStatus);
      const isAlreadyAcc = Boolean(targetOrder && (targetOrder.isCustomerAcc || targetOrder.spkApprovalStatus === 'APPROVED' || targetOrder.spkApprovedAt || isPastDesign));
      const isRevision = Boolean(targetOrder && (targetOrder.designStatus === 'REVISION' || targetOrder.spkApprovalStatus === 'REVISION_REQUESTED'));

      map[orderId] = {
        ...(map[orderId] || {}),
        mockupUrl: finalMockupUrl,
        designStatus: (isAlreadyAcc && !isRevision) ? 'APPROVED' : 'WAITING_APPROVAL',
        currentDepartmentNotice: (isAlreadyAcc && !isRevision)
          ? '🎨 Mockup 9:16 telah di-upload oleh Tim Desain. Status pesanan tetap ACC resmi dan berada di antrean produksi.'
          : '🎨 Mockup 9:16 telah di-upload oleh Tim Desain. Menunggu persetujuan (ACC) dari konsumen.',
      };
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
      window.dispatchEvent(new Event('storage'));
      alert('✅ Mockup visual portrait (9:16) berhasil di-upload! Otomatis tersinkronisasi ke SPK & Live Tracking.');
    } catch (err) {
      console.error(err);
    }
  };

  // Kirim WhatsApp Sesuai Milestone (Khusus Owner, Admin, Marketing)
  const handleSendWA = async (order: MockOrder, type: 'DP' | 'MOCKUP' | 'PELUNASAN' | 'SHIPPED') => {
    if (!['owner', 'admin', 'marketing'].includes(currentRole)) {
      alert(`⛔ WEWENANG TERBATAS:\n\nPengiriman pesan notifikasi WhatsApp kepada konsumen hanya boleh dilakukan oleh Admin, Marketing, atau Owner.\n\nDivisi ${currentRole.toUpperCase()} tidak memiliki hak akses mengirim WhatsApp kepada konsumen.`);
      return;
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.alhijaz-management-system.com';
    const trackingUrl = `${origin}/track/${order.spkNumber || order.id}`;
    let message = '';

    if (type === 'DP') {
      message = WhatsAppTemplates.quotationCreated({
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        orderNumber: order.quotationNumber,
        totalPrice: order.totalPrice,
        dpAmount: order.dpAmount,
        trackingUrl,
      });
    } else if (type === 'MOCKUP') {
      message = WhatsAppTemplates.mockupReadyForApproval({
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        orderNumber: order.spkNumber,
        productType: order.productType,
        totalQty: order.totalQty,
        trackingUrl,
      });
    } else if (type === 'PELUNASAN') {
      message = WhatsAppTemplates.readyToShip({
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        orderNumber: order.spkNumber,
        remainingAmount: order.remainingAmount,
        trackingUrl,
      });
    } else if (type === 'SHIPPED') {
      const resi = shippingResiInput[order.id] || order.trackingNumber || 'AL HIJAZ-EXPRESS-01';
      const courier = shippingCourierInput[order.id] || order.courier || 'J&T Cargo';
      message = WhatsAppTemplates.orderShipped({
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        orderNumber: order.spkNumber,
        courier,
        trackingNumber: resi,
        trackingUrl,
      });
    }

    // Coba kirim via Gateway API otomatis di server
    try {
      const res = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: order.customerPhone,
          message,
          orderId: order.id,
          stageNotice: `MILESTONE_${type}`,
          customerName: order.customerName,
        }),
      });
      const data = await res.json();
      if (data.success && (data.result?.status === 'SENT' || data.result?.status === 'SIMULATED')) {
        setNotificationToast({
          title: `WhatsApp Terkirim (${data.result?.provider || 'Gateway'})`,
          description: `Notifikasi ${type} untuk ${order.customerName} (${order.customerPhone}) berhasil diproses oleh sistem.`,
          nextDept: 'Konsumen',
        });
        setTimeout(() => setNotificationToast(null), 5000);
        return;
      }
    } catch (err) {
      console.warn('Gateway API tidak merespons, beralih ke direct wa.me link:', err);
    }

    // Fallback: Buka WhatsApp Web / Direct Link
    const waLink = createWhatsAppDirectLink(order.customerPhone, message);
    window.open(waLink, '_blank');
  };

  return (
    <div className="space-y-6">
      
      {/* ========================================================================= */}
      {/* 1. HEADER UTAMA DENGAN DESAIN ENTERPRISE B2B SAAS (Mekari / Paper.id)     */}
      {/* ========================================================================= */}
      <div className="rounded-2xl bg-white border border-slate-200/90 text-slate-900 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-xl bg-[#2A1810] text-white shadow-xs shrink-0">
              <Layers className="h-6 w-6 text-orange-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Workshop Production Relay
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200">
                  Pipeline 9 Stasiun
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Live Sync
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 mt-0.5">
                Rantai Estafet Antar-Divisi Workshop
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Alur manufaktur standar atelier konveksi: Dari Marketing, Desain, Meja Potong, Sablon, Jahit, hingga Ekspedisi.
              </p>
            </div>
          </div>

          {/* Kontrol Toggle View Mode & Filter Divisi */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Toggle Mode: 10 Tahapan Estafet (Full Timeline) vs Antrean Divisi (Kanban) */}
            <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setPipelineViewMode('timeline')}
                className={`px-3 py-1.5 font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  pipelineViewMode === 'timeline'
                    ? 'bg-white text-slate-950 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Clock className="h-3.5 w-3.5 text-orange-600" />
                <span>10 Tahapan Estafet</span>
              </button>
              <button
                type="button"
                onClick={() => setPipelineViewMode('kanban')}
                className={`px-3 py-1.5 font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  pipelineViewMode === 'kanban'
                    ? 'bg-white text-slate-950 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="h-3.5 w-3.5 text-orange-600" />
                <span>Antrean Meja Divisi</span>
              </button>
            </div>

            <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs">
              <button
                onClick={() => setFilterMode('MY_DEPT')}
                className={`px-3 py-1.5 font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterMode === 'MY_DEPT'
                    ? 'bg-white text-slate-950 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Tugas Divisi Saya ({orders.filter((o) => o.productionStatus !== 'COMPLETED' && isMyRoleResponsible(o.productionStatus)).length})</span>
              </button>
              <button
                onClick={() => setFilterMode('ALL')}
                className={`px-3 py-1.5 font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterMode === 'ALL'
                    ? 'bg-white text-slate-950 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Semua Divisi ({orders.filter((o) => o.productionStatus !== 'COMPLETED').length})</span>
              </button>
            </div>
          </div>
        </div>

        {/* ROADMAP HORIZONTAL: 9 STASIUN DENGAN COUNTER AKTIF */}
        <div className="mt-5 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2 mb-2.5 text-xs">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              Filter Stasiun Kerja Pabrik:
            </span>
            {selectedStationFilter !== 'ALL' && (
              <button
                onClick={() => setSelectedStationFilter('ALL')}
                className="text-xs font-semibold text-orange-600 hover:text-orange-800 underline cursor-pointer"
              >
                Tampilkan Semua Stasiun ({orders.filter((o) => o.productionStatus !== 'COMPLETED').length})
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2">
            {RELAY_STATIONS.map((st) => {
              const Icon = st.icon;
              const count = stationCounts[st.key] || 0;
              const isSelected = selectedStationFilter === st.key;
              const isMine = st.responsibleRole.includes(currentRole) || currentRole === 'owner' || currentRole === 'admin';

              return (
                <button
                  key={st.key}
                  onClick={() => setSelectedStationFilter(isSelected ? 'ALL' : st.key)}
                  className={`p-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between relative overflow-hidden group ${
                    isSelected
                      ? 'bg-[#2A1810] text-white border-[#2A1810] shadow-sm ring-1 ring-[#2A1810]'
                      : 'bg-slate-50/70 hover:bg-orange-50/40 border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className={`text-[10px] font-mono font-bold ${isSelected ? 'text-white/70' : 'text-slate-400'}`}>
                      {st.stepNumber}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md tabular-nums ${
                      count > 0 
                        ? (isSelected ? 'bg-orange-600 text-white font-bold' : 'bg-orange-50 text-orange-700 border border-orange-200 font-bold')
                        : (isSelected ? 'bg-white/10 text-white/60' : 'bg-slate-200/80 text-slate-600')
                    }`}>
                      {count} SPK
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 mt-2">
                    <div className={`p-1 rounded-lg ${isSelected ? 'bg-white/10 text-white' : 'bg-white text-slate-700 border border-slate-200 shadow-2xs'}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-[11px] font-bold truncate leading-tight">
                      {st.shortName}
                    </span>
                  </div>

                  {isMine && !isSelected && (
                    <span className="absolute bottom-1 right-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500" title="Divisi Anda" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bilah Akses & Pencarian Cepat */}
        <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="text-[11px] text-slate-500">
            Peran Aktif: <b className="text-slate-900 capitalize px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200">{currentRole}</b> &bull; {canSeeInvoice ? 'Hak Akses: Finansial & SPK Lengkap' : 'Hak Akses: Operasional SPK Workshop'}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari SPK, Pemesan, Bahan, Baju..."
              className="w-full rounded-xl bg-slate-50 border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20 focus:outline-none transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-bold"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>



      {/* ========================================================================= */}
      {/* 2. TOAST NOTIFIKASI SUKSES SERAH TERIMA ESTAFET                          */}
      {/* ========================================================================= */}
      {notificationToast && (
        <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 text-emerald-950 shadow-xl flex items-center justify-between animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <BellRing className="h-5 w-5 animate-bounce" />
            </div>
            <div>
              <p className="text-xs font-black text-emerald-950">{notificationToast.title}</p>
              <p className="text-[11px] text-emerald-800 mt-0.5">{notificationToast.description}</p>
            </div>
          </div>
          <button
            onClick={() => setNotificationToast(null)}
            className="text-xs font-bold text-emerald-800 hover:text-emerald-950 px-3 py-1.5 rounded-lg bg-emerald-200/60 hover:bg-emerald-200 transition-colors"
          >
            Tutup
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. TAMPILAN 10 TAHAPAN ESTAFET (TIMELINE) ATAU ANTREAN MEJA KERJA (KANBAN) */}
      {/* ========================================================================= */}
      {pipelineViewMode === 'timeline' ? (
        <WorkshopTimelineView
          order={selectedTimelineOrder || displayedOrders[0] || mergedOrders[0]}
          allOrders={mergedOrders}
          currentRole={currentRole}
          onSelectOrder={(ord) => setSelectedTimelineOrder(ord)}
          onViewSpk={onViewSpk}
          onViewInvoice={onViewInvoice}
          onAdvanceRelay={onAdvanceRelay}
          onOpenDelayModal={(ord) => setDelayModalOrder(ord)}
          onOpenProofModal={(ord, stg) => {
            const conf = RELAY_STATIONS.find((s) => s.key === stg) || RELAY_STATIONS[0];
            setProofModalTarget({ order: ord, currentConfig: conf });
          }}
        />
      ) : (
        <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span>Antrean Pengerjaan Meja Divisi:</span>
              <span className="text-xs text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-200 font-semibold tabular-nums">
                {displayedOrders.length} SPK Aktif
              </span>
            </h3>
            {selectedStationFilter !== 'ALL' ? (
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 border border-amber-300">
                  Stasiun: <b>{RELAY_STATIONS.find((s) => s.key === selectedStationFilter)?.shortName}</b>
                </span>
                <button
                  onClick={() => setSelectedStationFilter('ALL')}
                  className="text-xs font-semibold text-orange-600 hover:text-orange-800 underline cursor-pointer"
                >
                  (Tampilkan Semua Stasiun)
                </button>
              </div>
            ) : (
              filterMode === 'MY_DEPT' && currentRole !== 'owner' && currentRole !== 'admin' && (
                <span className="text-xs text-slate-500 font-medium">
                  (Khusus Tugas Tim {currentRole.toUpperCase()})
                </span>
              )
            )}
          </div>

          <span className="text-[11px] text-slate-500">
            Urutan: Prioritas Deadline Terdekat
          </span>
        </div>

        {displayedOrders.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center text-slate-400 space-y-3">
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto opacity-80" />
            <h4 className="text-base font-black text-slate-800">Tidak Ada Antrean SPK di Stasiun Ini!</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Semua tugas pada stasiun kerja ini telah selesai dikerjakan atau dioper ke meja divisi berikutnya. Kerja bagus tim workshop.
            </p>
            {selectedStationFilter !== 'ALL' && (
              <button
                onClick={() => setSelectedStationFilter('ALL')}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-50 text-orange-700 font-semibold text-xs hover:bg-orange-100 transition-colors cursor-pointer"
              >
                <span>Lihat Seluruh Stasiun Workshop</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5">
            {displayedOrders.map((order) => {
              const isPercetakanOrder = getProductionCategory(order) === 'PERCETAKAN';
              const percetakanIdx = getPercetakanStationIndex(order.productionStatus);
              const percetakanConfig = PERCETAKAN_STATIONS[percetakanIdx] || PERCETAKAN_STATIONS[0];
              const currentStation = getStationForStage(order.productionStatus);
              const isMine = isMyRoleResponsible(order.productionStatus);
              const Icon = isPercetakanOrder ? percetakanConfig.icon : currentStation.icon;
              const items = getOrderItems(order);
              const isMulti = items.length > 1;

              return (
                <div
                  key={order.id}
                  className={`rounded-2xl bg-white border shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col justify-between ${
                    isMine ? 'border-orange-300 ring-2 ring-orange-500/10' : 'border-slate-200'
                  }`}
                >
                  {/* ------------------------------------------------------------- */}
                  {/* BARIS HEADER KARTU: KONSOLIDASI INFORMASI SPK, PEMESAN & FINANSIAL */}
                  {/* ------------------------------------------------------------- */}
                  <div className="bg-slate-50/90 px-4 sm:px-5 py-2.5 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                    {/* Sisi Kiri: Stasiun Aktif, No SPK, Nama Pemesan & Kontak */}
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2A1810] text-white font-bold text-xs shadow-2xs border border-[#3E2418]">
                        <Icon className="h-3.5 w-3.5 text-orange-300" />
                        <span className="font-mono text-[10px] text-white/75">
                          {isPercetakanOrder ? `${percetakanConfig.stepNumber}/05` : `${currentStation.stepNumber}/09`}
                        </span>
                        <span className="truncate max-w-[140px] sm:max-w-none">
                          {isPercetakanOrder ? percetakanConfig.deptName : currentStation.deptName}
                        </span>
                      </div>

                      {/* Sub-status khusus Meja Desain Grafis & ACC */}
                      {(order.productionStatus === 'WAITING_DESIGN' || order.productionStatus === 'WAITING_APPROVAL') && (() => {
                        const isOrderAcc = isOrderSpkApproved(order);
                        const isOrderRev = !isOrderAcc && (order.spkApprovalStatus === 'REVISION_REQUESTED' || order.designStatus === 'REVISION');

                        if (isOrderAcc) {
                          return (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 shadow-2xs">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                              <span>ACC SPK & Desain</span>
                            </span>
                          );
                        }
                        if (isOrderRev) {
                          return (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1 shadow-2xs">
                              <AlertTriangle className="h-3 w-3 text-rose-600" />
                              <span>Revisi Desain</span>
                            </span>
                          );
                        }
                        if (order.productionStatus === 'WAITING_APPROVAL') {
                          return (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1 shadow-2xs">
                              <Clock className="h-3 w-3 text-amber-600" />
                              <span>Menunggu ACC Konsumen</span>
                            </span>
                          );
                        }
                        return (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200 flex items-center gap-1 shadow-2xs">
                            <Palette className="h-3 w-3 text-orange-600" />
                            <span>Draf Desain</span>
                          </span>
                        );
                      })()}

                      <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs">
                        <span className="font-mono text-xs font-bold text-slate-900 tracking-tight">
                          {order.spkNumber}
                        </span>
                        <button
                          onClick={() => handleCopy(order.spkNumber, order.id)}
                          className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer transition-colors"
                          title="Salin Nomor SPK"
                        >
                          {copiedOrderId === order.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-slate-700">
                        <span className="font-bold text-slate-900">{order.customerName}</span>
                        {order.organization && (
                          <span className="text-[10px] font-medium text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.2 rounded">
                            {order.organization}
                          </span>
                        )}
                        <span className="text-slate-300">•</span>
                        <span className="text-[11px] font-bold text-slate-800 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
                          {order.totalQty} Pcs
                        </span>
                      </div>
                    </div>

                    {/* Sisi Kanan: Finansial & Deadline */}
                    <div className="flex items-center gap-2 flex-wrap self-end lg:self-auto text-xs">
                      {canSeeInvoice ? (
                        <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs text-[11px]">
                          <span className="font-bold text-slate-900 font-mono">
                            {formatRupiah(order.totalPrice)}
                          </span>
                          <span className="text-slate-300">|</span>
                          <span className="font-bold text-emerald-700">
                            DP: {formatRupiah(order.dpAmount || 0)}
                          </span>
                          <span className="text-slate-300">|</span>
                          <span className={`font-bold ${
                            (order.paymentStatus === 'PAID' || (order.remainingAmount !== undefined && order.remainingAmount <= 0))
                              ? 'text-emerald-700'
                              : 'text-rose-600'
                          }`}>
                            {order.paymentStatus === 'PAID'
                              ? 'LUNAS'
                              : `Sisa: ${formatRupiah(order.remainingAmount !== undefined ? order.remainingAmount : Math.max(0, Number(order.totalPrice || 0) - Number(order.dpAmount || 0)))}`}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
                          Lembar Kerja Workshop
                        </span>
                      )}

                      <span className="flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg shadow-2xs">
                        <Clock className="h-3 w-3 text-rose-500" />
                        <span>Deadline: <b className="font-mono">{order.deadline}</b></span>
                      </span>

                      {/* Tombol Delegasi ke Mitra Makloon */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMakloonModalOrder(order);
                        }}
                        className={`flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-all cursor-pointer shadow-2xs active:scale-95 ${
                          Array.isArray((order as any).makloonTasks) && (order as any).makloonTasks.length > 0
                            ? 'bg-orange-600 text-white border-orange-600 hover:bg-orange-700'
                            : 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
                        }`}
                        title="Tugaskan SPK ini ke Mitra Produksi (Maklon Sablon, Bordir, atau Jahit)"
                      >
                        <Layers className={`h-3.5 w-3.5 ${
                          Array.isArray((order as any).makloonTasks) && (order as any).makloonTasks.length > 0 ? 'text-white' : 'text-orange-600'
                        }`} />
                        <span>
                          {Array.isArray((order as any).makloonTasks) && (order as any).makloonTasks.length > 0
                            ? `Maklon (${(order as any).makloonTasks.length})`
                            : 'Tugaskan Maklon'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* ------------------------------------------------------------- */}
                  {/* SLIM STEPPER: ROADMAP STASIUN PRODUKSI                        */}
                  {/* ------------------------------------------------------------- */}
                  <div 
                    onClick={() => {
                      setSelectedTimelineOrder(order);
                      setIsTimelineModalOpen(true);
                    }}
                    className="px-4 sm:px-5 py-2 bg-slate-50/70 border-b border-slate-200/70 overflow-x-auto scrollbar-none cursor-pointer hover:bg-slate-100/70 transition-colors"
                    title={isPercetakanOrder ? "Alur Khusus Percetakan (5 Tahapan)" : "Detail 9 Tahapan Estafet Workshop Konveksi"}
                  >
                    <div className="flex items-center gap-1 min-w-[680px] text-[10px]">
                      {isPercetakanOrder ? (
                        PERCETAKAN_STATIONS.map((st, idx) => {
                          const currentIndex = getPercetakanStationIndex(order.productionStatus);
                          const isCurrent = idx === currentIndex;
                          const isPassed = idx < currentIndex;

                          return (
                            <React.Fragment key={st.key}>
                              <div
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
                                  isCurrent
                                    ? 'bg-orange-600 text-white font-bold shadow-xs ring-1 ring-orange-500/30'
                                    : isPassed
                                    ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200/80'
                                    : 'bg-white text-slate-400 border border-slate-200/60 font-medium'
                                }`}
                                title={st.deptName}
                              >
                                {isPassed ? (
                                  <Check className="h-2.5 w-2.5 text-emerald-600 stroke-[2.5]" />
                                ) : (
                                  <span className="font-mono text-[9px] opacity-75">{st.stepNumber}</span>
                                )}
                                <span className="truncate max-w-[95px]">{st.shortName}</span>
                              </div>
                              {idx < PERCETAKAN_STATIONS.length - 1 && (
                                <ChevronRight className={`h-2.5 w-2.5 shrink-0 ${idx < currentIndex ? 'text-emerald-500' : 'text-slate-300'}`} />
                              )}
                            </React.Fragment>
                          );
                        })
                      ) : (
                        RELAY_STATIONS.map((st, idx) => {
                          const currentIndex = getStationIndex(order.productionStatus);
                          const isCurrent = idx === currentIndex;
                          const isPassed = idx < currentIndex;

                          return (
                            <React.Fragment key={st.key}>
                              <div
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
                                  isCurrent
                                    ? 'bg-orange-600 text-white font-bold shadow-xs ring-1 ring-orange-500/30'
                                    : isPassed
                                    ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200/80'
                                    : 'bg-white text-slate-400 border border-slate-200/60 font-medium'
                                }`}
                                title={st.deptName}
                              >
                                {isPassed ? (
                                  <Check className="h-2.5 w-2.5 text-emerald-600 stroke-[2.5]" />
                                ) : (
                                  <span className="font-mono text-[9px] opacity-75">{st.stepNumber}</span>
                                )}
                                <span className="truncate max-w-[85px]">{st.shortName}</span>
                              </div>
                              {idx < RELAY_STATIONS.length - 1 && (
                                <ChevronRight className={`h-2.5 w-2.5 shrink-0 ${idx < currentIndex ? 'text-emerald-500' : 'text-slate-300'}`} />
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* ------------------------------------------------------------- */}
                  {/* BANNER KENDALA (JIKA ADA)                                     */}
                  {/* ------------------------------------------------------------- */}
                  {order.productionDelay?.hasDelay && (
                    <div className="bg-rose-50 border-b border-rose-200 px-4 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="flex h-2 w-2 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-600"></span>
                        </span>
                        <span className="font-bold text-rose-800 bg-rose-100 border border-rose-200 px-2 py-0.5 rounded-md flex items-center gap-1 text-[11px]">
                          <AlertTriangle className="h-3 w-3 text-rose-600 shrink-0" />
                          <span>KENDALA [{order.productionDelay.department} - {order.productionDelay.reasonCategory}]</span>
                        </span>
                        <span className="font-medium text-rose-900">
                          {order.productionDelay.description}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 line-through">
                          Awal: {order.productionDelay.originalDeadline || order.deadline}
                        </span>
                        <span className="font-bold text-rose-700 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-md">
                          Revisi: {order.productionDelay.revisedDeadline}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDelayModalOrder(order)}
                          className="text-[11px] font-bold text-rose-700 hover:text-rose-900 underline cursor-pointer"
                        >
                          Update Kendala
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ------------------------------------------------------------- */}
                  {/* KONTEN UTAMA: GRID KOMPAK (MOCKUP KIRI + DETAIL TEKNIS KANAN) */}
                  {/* ------------------------------------------------------------- */}
                  <div className="p-3.5 sm:p-4 space-y-2.5">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                      
                      {/* Kolom Kiri: Thumbnail Mockup + Quick Visual Actions */}
                      <div className="md:col-span-3 lg:col-span-2 flex flex-col gap-2">
                        <div
                          onClick={() => {
                            if (order.mockupUrl) {
                              setPreviewMockupUrl({ url: order.mockupUrl, title: `${order.spkNumber} - ${order.customerName}` });
                            }
                          }}
                          className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-50 group cursor-pointer shadow-2xs flex items-center justify-center p-1.5 hover:border-indigo-300 transition-all min-h-[145px] max-h-[170px]"
                        >
                          {/* Floating Status ACC Badge */}
                          <div className="absolute top-2 left-2 z-10 pointer-events-none">
                            {order.designStatus === 'APPROVED' ? (
                              <span className="font-bold text-[10px] text-emerald-800 bg-white/95 backdrop-blur-xs border border-emerald-300/80 rounded-md px-1.5 py-0.5 flex items-center gap-1 shadow-xs">
                                <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                                <span>ACC Desain</span>
                              </span>
                            ) : (
                              <span className="font-bold text-[10px] text-amber-800 bg-white/95 backdrop-blur-xs border border-amber-300/80 rounded-md px-1.5 py-0.5 flex items-center gap-1 shadow-xs">
                                <Clock className="h-3 w-3 text-amber-600 shrink-0" />
                                <span>Menunggu ACC</span>
                              </span>
                            )}
                          </div>

                          {order.mockupUrl ? (
                            <>
                              <img
                                src={order.mockupUrl}
                                alt={`Mockup ${order.productType}`}
                                className="w-full h-auto max-h-[155px] object-contain rounded-lg group-hover:scale-102 transition-transform duration-200"
                              />
                              <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl">
                                <span className="rounded-full bg-white/95 text-slate-900 px-2.5 py-1 text-[10px] font-bold flex items-center gap-1 shadow-md">
                                  <Maximize2 className="h-3 w-3" />
                                  <span>Perbesar</span>
                                </span>
                              </div>
                            </>
                          ) : (
                            <div className="text-center py-6 text-slate-400 space-y-1">
                              <ImageIcon className="h-6 w-6 mx-auto text-slate-400" />
                              <p className="text-[10px] font-bold text-slate-600">Belum Ada Mockup</p>
                            </div>
                          )}
                        </div>

                        {/* Tombol Mockup 2D HD Inspector */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSimulator3DOrder(order);
                          }}
                          className="w-full font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs text-[11px]"
                          title="Buka Mockup 2D HD Inspector & Detail Desain"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                          <span>Mockup 2D HD</span>
                        </button>

                        {/* Tombol Khusus Edit Mockup & Logo */}
                        {['owner', 'admin', 'desain'].includes(currentRole) && (
                          <div className="flex flex-col gap-1 w-full">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDesignModalOrder(order);
                              }}
                              className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer transition-all shadow-xs active:scale-95 text-center"
                              title="Buka Editor Mockup & Logo SPK"
                            >
                              <Palette className="h-3.5 w-3.5 shrink-0 text-white/90" />
                              <span>Kelola Mockup & Logo</span>
                            </button>
                            <label className="flex items-center justify-center gap-1 px-2 py-1 rounded-md border border-dashed border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[10px] font-medium cursor-pointer transition-colors text-center">
                              <Upload className="h-2.5 w-2.5 text-slate-500 shrink-0" />
                              <span>Ganti Cepat</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleMockupUpload(order.id, e)}
                                className="hidden"
                              />
                            </label>
                          </div>
                        )}
                      </div>

                      {/* Kolom Kanan: Rincian Spesifikasi & SOP Meja Kerja */}
                      <div className="md:col-span-9 lg:col-span-10 space-y-2">
                        
                        {/* 1. Baris Spesifikasi Produk & Rincian Ukuran (Clean Flat Strip) */}
                        <div className="rounded-xl bg-slate-50/70 p-2.5 border border-slate-200/70 space-y-2">
                          {isMulti ? (
                            /* Multi-Produk View */
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs font-black text-indigo-950">
                                <span className="flex items-center gap-1">
                                  <Shirt className="h-3.5 w-3.5 text-indigo-600" />
                                  <span>Multi-Produk ({items.length} Item):</span>
                                </span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {items.map((it, idx) => {
                                  const subCode = String.fromCharCode(65 + idx);
                                  return (
                                    <div key={it.id || idx} className="bg-white p-2 rounded-lg border border-slate-200/80 text-xs space-y-1">
                                      <div className="flex items-center justify-between font-bold border-b border-slate-100 pb-0.5">
                                        <span className="flex items-center gap-1 text-slate-900">
                                          <span className="h-3.5 w-3.5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[9px]">
                                            {subCode}
                                          </span>
                                          <span>{it.productType}</span>
                                        </span>
                                        <span className="text-indigo-700 font-mono">{it.totalQty || it.quantity} pcs</span>
                                      </div>
                                      <p className="text-[11px] text-slate-600">
                                        {it.fabricType} ({it.fabricColor || 'Standar'}) • <b className="text-purple-700">{it.applicationType}</b>
                                      </p>
                                      <div className="flex flex-wrap gap-1 pt-0.5">
                                        {it.sizes?.map((s) => (
                                          <span key={s.size} className="text-[10px] bg-slate-100 text-slate-800 px-1.5 py-0.2 rounded border border-slate-200">
                                            {s.size}: <b>{s.qty}</b>
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            /* Single-Produk View: 4-Kolom Ramping + Matrix Ukuran */
                            <div className="space-y-2">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                                  <span className="text-[10px] text-slate-400 block font-semibold">Model Pakaian:</span>
                                  <span className="font-bold text-slate-900 truncate block">{order.productType}</span>
                                </div>
                                <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                                  <span className="text-[10px] text-slate-400 block font-semibold">Bahan / Kain:</span>
                                  <span className="font-bold text-slate-900 truncate block">{order.fabricType}</span>
                                </div>
                                <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                                  <span className="text-[10px] text-slate-400 block font-semibold">Warna Kain:</span>
                                  <span className="font-bold text-slate-900 truncate block">{order.fabricColor || 'Standar'}</span>
                                </div>
                                <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                                  <span className="text-[10px] text-slate-400 block font-semibold">Sablon / Bordir:</span>
                                  <span className="font-bold text-slate-900 truncate block">{order.applicationType}</span>
                                </div>
                              </div>

                              {/* Matrix Ukuran Inline */}
                              <div className="flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-lg border border-slate-200/80 text-xs">
                                <span className="text-[11px] font-bold text-slate-500 mr-1 shrink-0">Rincian Ukuran:</span>
                                {order.sizes.map((s) => (
                                  <span
                                    key={s.size}
                                    className="text-[11px] font-semibold bg-slate-50 text-slate-800 px-2 py-0.5 rounded-md border border-slate-200"
                                  >
                                    {s.size}: <b className="text-slate-900 font-bold">{s.qty} pcs</b>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Catatan Khusus Produksi */}
                          {order.notes && (
                            <div className="text-[11px] bg-amber-50/80 border border-amber-200/80 rounded-lg p-2 text-amber-900 flex items-start gap-1.5">
                              <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <div>
                                <b className="font-bold">Catatan Khusus:</b> {order.notes}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* 2. SOP & Instruksi Kerja Meja Ini (Compact Callout) */}
                        <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-2.5 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                              <CheckSquare className="h-3.5 w-3.5 text-indigo-600" />
                              <span>SOP Meja Kerja ({currentStation.deptName}):</span>
                            </span>
                            <span className="text-[10px] font-semibold text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                              Wajib Diselesaikan
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 font-normal leading-relaxed pl-5">
                            {currentStation.sopInstruction}
                          </p>
                          {order.currentDepartmentNotice && (() => {
                            const isAcc = isOrderSpkApproved(order);
                            const isRev = order.designStatus === 'REVISION' || order.spkApprovalStatus === 'REVISION_REQUESTED';
                            let notice = order.currentDepartmentNotice;
                            if (isAcc && !isRev && /menunggu.*acc|belum.*acc|konfirmasi acc|siap dikirimkan.*acc|terkunci.*acc/i.test(notice)) {
                              notice = '✅ SPK & Desain telah di-ACC resmi. Pesanan dalam proses produksi.';
                            }
                            return (
                              <p className="text-[10px] text-slate-700 bg-white rounded-lg p-1.5 border border-slate-200/80 font-mono mt-1 flex items-center gap-1.5">
                                <MessageSquare className="h-3 w-3 text-slate-400 shrink-0" />
                                <span><b className="font-semibold text-slate-900">Catatan Estafet Terakhir:</b> {notice}</span>
                              </p>
                            );
                          })()}
                        </div>

                        {/* 3. Status ACC Konsumen & Action Bar (Sleek Horizontal Banner) */}
                        {(() => {
                          const isOrderAcc = isOrderSpkApproved(order);
                          const isOrderRev = !isOrderAcc && (order.spkApprovalStatus === 'REVISION_REQUESTED' || order.designStatus === 'REVISION');
                          const isWaitingAcc = !isOrderAcc && !isOrderRev && (order.productionStatus === 'WAITING_APPROVAL' || !!order.spkNotifiedAt);

                          return (
                            <div className={`rounded-xl p-2.5 text-xs border flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all ${
                              isOrderAcc
                                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                                : isOrderRev
                                ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                                : isWaitingAcc
                                ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}>
                              <div className="flex items-center gap-2">
                                {isOrderAcc ? (
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                ) : isOrderRev ? (
                                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                                ) : isWaitingAcc ? (
                                  <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                                ) : (
                                  <Palette className="h-4 w-4 text-indigo-600 shrink-0" />
                                )}
                                <div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-xs">
                                      {isOrderAcc
                                        ? 'SPK Telah Di-ACC Konsumen'
                                        : isOrderRev
                                        ? 'Konsumen Mengajukan Revisi SPK'
                                        : isWaitingAcc
                                        ? 'Menunggu Persetujuan (ACC) SPK Konsumen'
                                        : 'Draf Desain Sedang Dikerjakan (Tim Desain Grafis)'}
                                    </span>
                                    {order.spkNotifiedAt && (
                                      <span className="text-[9px] bg-white border border-slate-200 px-1.5 py-0.2 rounded font-mono text-slate-600">
                                        WA: {order.spkNotifiedAt}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-600">
                                    {isOrderAcc
                                      ? `Disetujui oleh: ${order.spkApprovedBy || order.customerName || 'Konsumen'}`
                                      : isOrderRev
                                      ? `Catatan Revisi: "${order.spkRevisionNotes || (order as any).revisionNotes || '-'}"`
                                      : isWaitingAcc
                                      ? 'Tautan ACC telah dikirim via WA. Menunggu ACC konsumen atau verifikasi manual oleh Admin/Owner.'
                                      : 'Setelah visual mockup selesai, klik tombol "Selesai Desain & Kirim WA Konsumen" di bawah.'}
                                  </p>
                                </div>
                              </div>

                              {/* Action Buttons ACC & WhatsApp */}
                              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                                {['owner', 'admin', 'marketing'].includes(currentRole) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const confirmSend = window.confirm(
                                        `Kirim dokumen draf desain & formulir ACC SPK ke WhatsApp ${order.customerName}?`
                                      );
                                      if (confirmSend) {
                                        handleSendSpkAccNotification(order);
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] shadow-2xs cursor-pointer active:scale-95 transition-all"
                                    title="Kirim dokumen desain & SPK ke WhatsApp konsumen"
                                  >
                                    <Send className="h-3 w-3" />
                                    <span>Kirim WA</span>
                                  </button>
                                )}

                                {['owner', 'admin'].includes(currentRole) && !isOrderAcc && (
                                  <button
                                    type="button"
                                    onClick={() => handleCustomerAccSpk(order)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold text-[11px] shadow-2xs cursor-pointer active:scale-95 transition-all"
                                    title="Bypass ACC manual khusus Owner & Admin jika konsumen konfirmasi via telepon"
                                  >
                                    <CheckCircle2 className="h-3 w-3" />
                                    <span>Bypass ACC (Owner/Admin)</span>
                                  </button>
                                )}

                                {['owner', 'admin', 'marketing'].includes(currentRole) && !isOrderAcc && (
                                  <button
                                    type="button"
                                    onClick={() => handleCustomerRequestRevision(order)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[11px] shadow-2xs cursor-pointer active:scale-95 transition-all"
                                    title="Catat revisi & kembalikan ke tim desain"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    <span>Minta Revisi</span>
                                  </button>
                                )}

                                {!['owner', 'admin'].includes(currentRole) && !isOrderAcc && (
                                  <span className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md font-medium">
                                    Menunggu Konsumen ACC di Link Tracking
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })()}

                        {/* 4. Tools Spesifik Divisi & Pembayaran Cepat (Inline Strip) */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {/* WhatsApp Tim Desain (Kirim Notifikasi ACC Desain & SPK Resmi) */}
                          {order.productionStatus === 'WAITING_DESIGN' && ['owner', 'admin', 'marketing', 'desain'].includes(currentRole) && (
                            <button
                              type="button"
                              onClick={() => {
                                const confirmSend = window.confirm(
                                  `Kirim Notifikasi ACC Desain ke WhatsApp Konsumen?\n\n` +
                                  `Pesan WhatsApp resmi akan dikirim ke ${order.customerPhone || 'Konsumen'} (${order.customerName}).\n\n` +
                                  `Pastikan desain sudah siap di-ACC sebelum mengirim. Lanjutkan?`
                                );
                                if (confirmSend) {
                                  handleSendSpkAccNotification(order);
                                }
                              }}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] shadow-2xs transition-colors cursor-pointer"
                              title="Kirim notifikasi ACC Desain & SPK resmi ke WhatsApp konsumen"
                            >
                              <Send className="h-3 w-3" />
                              <span>Kirim Notif ACC (WA)</span>
                            </button>
                          )}

                          {/* Upload Master Sablon */}
                          {order.productionStatus === 'WAITING_DESIGN' && ['owner', 'admin', 'desain'].includes(currentRole) && (
                            <button
                              type="button"
                              onClick={() => setMasterUploadTarget({
                                order,
                                positionKey: 'chestLeft',
                                positionLabel: 'Dada Kiri / Penempatan Logo',
                              })}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-[11px] shadow-xs transition-colors cursor-pointer"
                            >
                              <Upload className="h-3 w-3" />
                              <span>Upload Master CDR/PSD</span>
                            </button>
                          )}

                          {/* Unduh Master Sablon / Bordir */}
                          {(order.productionStatus === 'APPLICATION' || order.productionStatus === 'CUTTING') && (
                            <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200">
                              <span className="text-[10px] font-semibold text-slate-700 flex items-center gap-1">
                                <Download className="h-3 w-3 text-slate-500" />
                                <span>Master Sablon/Bordir:</span>
                              </span>
                              {(() => {
                                const placements = order.designPlacements || {
                                  chestLeft: { enabled: true, type: order.applicationType || 'Bordir Komputer', fileName: 'logo_dada.cdr' },
                                  back: { enabled: true, type: order.applicationType || 'Sablon DTF', fileName: 'grafis_punggung.pdf' },
                                };
                                const activeItems = Object.entries(placements).filter(([_, v]) => (v as any)?.enabled);
                                if (activeItems.length === 0) {
                                  return <span className="text-[10px] text-slate-500 italic">Tidak ada logo</span>;
                                }

                                return activeItems.map(([key, val]) => {
                                  const item = val as any;
                                  const fileUrl = item.productionFileUrl || item.fileUrl || order.mockupUrl || '';
                                  const posLabel = key === 'chestLeft' ? 'Dada Kiri' : key === 'chestRight' ? 'Dada Kanan' : key === 'sleeveLeft' ? 'Lengan Kiri' : key === 'sleeveRight' ? 'Lengan Kanan' : 'Punggung';
                                  const ext = (item.productionFileName || item.fileName || 'cdr').split('.').pop()?.toUpperCase() || 'CDR';

                                  return (
                                    <button
                                      key={key}
                                      type="button"
                                      onClick={() => handleDownloadPlacementLogo(fileUrl, order.spkNumber, posLabel, item.productionFileName || item.fileName || `logo_${key}.cdr`)}
                                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-[10px] font-bold shadow-2xs cursor-pointer"
                                    >
                                      <Download className="h-2.5 w-2.5 text-indigo-600" />
                                      <span>{posLabel} ({ext})</span>
                                    </button>
                                  );
                                });
                              })()}
                            </div>
                          )}

                          {/* Barcode & Surat Jalan Purchasing */}
                          {(order.productionStatus === 'WAITING_PURCHASING' || order.productionStatus === 'CUTTING') && onOpenBarcodeScanner && (
                            <button
                              type="button"
                              onClick={() => onOpenBarcodeScanner(order.id)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 text-amber-900 border border-amber-300 font-bold text-[11px] shadow-2xs transition-colors cursor-pointer"
                            >
                              <Scan className="h-3 w-3 text-amber-600" />
                              <span>Scan Barcode Bahan</span>
                            </button>
                          )}

                          {order.productionStatus === 'WAITING_PURCHASING' && (
                            <button
                              type="button"
                              onClick={() => setSuratJalanTarget({ order, mode: 'MATERIAL_TO_WORKSHOP' })}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-[11px] shadow-2xs transition-colors cursor-pointer"
                            >
                              <FileText className="h-3 w-3 text-slate-500" />
                              <span>Surat Jalan Bahan</span>
                            </button>
                          )}

                          {order.productionStatus === 'WAITING_PURCHASING' && (
                            <button
                              type="button"
                              onClick={() => setPurchasingModalTarget(order)}
                              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] shadow-2xs transition-all cursor-pointer ${
                                order.purchasedMaterialsSummary
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
                                  : 'bg-amber-600 hover:bg-amber-700 text-white border border-amber-700'
                              }`}
                            >
                              <ShoppingBag className="h-3 w-3" />
                              <span>{order.purchasedMaterialsSummary ? 'Ubah Belanja Bahan' : 'Input Belanja Bahan (Gudang)'}</span>
                            </button>
                          )}

                          {order.productionStatus === 'WAITING_PURCHASING' && order.purchasedMaterialsSummary && (
                            <div className="w-full mt-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[10px] text-emerald-900 flex items-center gap-1.5 font-medium">
                              <Package className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate"><strong>Stok Gudang:</strong> {order.purchasedMaterialsSummary}</span>
                            </div>
                          )}

                          {/* Resi & Surat Jalan Shipping */}
                          {order.productionStatus === 'WAITING_SHIPPING' && ['owner', 'admin', 'shipping', 'purchasing'].includes(currentRole) && (
                            <div className="flex flex-wrap items-center gap-1.5 w-full pt-1">
                              <input
                                type="text"
                                placeholder="No. Resi..."
                                value={shippingResiInput[order.id] !== undefined ? shippingResiInput[order.id] : (order.trackingNumber || '')}
                                onChange={(e) => setShippingResiInput({ ...shippingResiInput, [order.id]: e.target.value })}
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 font-mono w-36"
                              />
                              <select
                                value={shippingCourierInput[order.id] || order.courier || 'J&T Cargo'}
                                onChange={(e) => setShippingCourierInput({ ...shippingCourierInput, [order.id]: e.target.value })}
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 font-bold"
                              >
                                <option value="J&T Cargo">J&T Cargo</option>
                                <option value="J&T Express">J&T Express</option>
                                <option value="JNE Trucking (JTR)">JNE Trucking</option>
                                <option value="SiCepat Cargo">SiCepat Cargo</option>
                                <option value="Indah Logistik">Indah Logistik</option>
                                <option value="Dakota Cargo">Dakota Cargo</option>
                                <option value="Kurir Toko / Ambil Sendiri">Kurir Toko</option>
                              </select>
                              <button
                                type="button"
                                disabled={isSavingResi[order.id]}
                                onClick={() => handleSaveResiInfo(order.id)}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-[11px] shadow-xs cursor-pointer disabled:opacity-60"
                              >
                                {isSavingResi[order.id] ? (
                                  <>
                                    <span className="h-3 w-3 rounded-full border border-white border-t-transparent animate-spin" />
                                    <span>Menyimpan...</span>
                                  </>
                                ) : (
                                  <span>Simpan Resi</span>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setSuratJalanTarget({ order, mode: 'PRODUCT_TO_CUSTOMER' })}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-[11px] shadow-2xs cursor-pointer"
                              >
                                <span>Surat Jalan Ekspedisi</span>
                              </button>
                            </div>
                          )}

                          {/* Quick Catat DP & Catat Pelunasan */}
                          {['owner', 'admin', 'marketing'].includes(currentRole) && (() => {
                            const isPaidFull = order.paymentStatus === 'PAID' || (order.remainingAmount !== undefined && order.remainingAmount <= 0);
                            if (isPaidFull) {
                              return (
                                <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold text-[11px] shadow-2xs">
                                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                  <span>Lunas 100%</span>
                                </span>
                              );
                            }

                            const hasRecordedPayments = Array.isArray(order.payments) && order.payments.length > 0;
                            const isAlreadyDp = order.paymentStatus !== 'UNPAID' && hasRecordedPayments && (order.dpAmount || 0) > 0;

                            return (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setPaymentModalTarget({ order, type: isAlreadyDp ? 'DP_LANJUTAN' : 'DP' })}
                                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold text-[11px] transition-all cursor-pointer shadow-2xs"
                                  title={isAlreadyDp ? 'Catat Tambahan DP (DP Ke-2)' : 'Catat Uang Muka (DP)'}
                                >
                                  <CreditCard className="h-3 w-3 text-emerald-600" />
                                  <span>{isAlreadyDp ? '+ Tambah DP (Ke-2)' : '+ Catat DP'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPaymentModalTarget({
                                    order,
                                    type: 'PELUNASAN',
                                    advanceRelayOnSuccess: true,
                                    nextStage: 'WAITING_SHIPPING',
                                    nextStageLabel: 'Purchasing & Shipping (Ekspedisi & Kirim)'
                                  })}
                                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold text-[11px] transition-all cursor-pointer shadow-2xs"
                                  title="Catat Pelunasan 100%"
                                >
                                  <CheckCheck className="h-3 w-3 text-indigo-600" />
                                  <span>+ Catat Pelunasan</span>
                                </button>
                              </div>
                            );
                          })()}
                        </div>

                      </div>
                    </div>
                  </div>

                  {/* ------------------------------------------------------------- */}
                  {/* BARIS FOOTER KARTU: TOOLBAR AKSI SEKUNDER & OPER ESTAFET       */}
                  {/* ------------------------------------------------------------- */}
                  <div className="bg-slate-50/90 px-4 sm:px-5 py-2.5 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-2.5">
                    {/* Secondary Actions (Harmonious Clean SaaS Style) */}
                    <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTimelineOrder(order);
                          setIsTimelineModalOpen(true);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold shadow-2xs active:scale-95 transition-all cursor-pointer"
                        title="Buka 10 Tahapan Estafet Workshop"
                      >
                        <Clock className="h-3.5 w-3.5 text-slate-500" />
                        <span>10 Tahapan</span>
                      </button>

                      <button
                        onClick={() => onViewSpk(order)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100/80 text-amber-950 border border-amber-300 font-bold text-xs shadow-2xs active:scale-95 transition-all cursor-pointer"
                        title="Cetak SPK Workshop (A4)"
                      >
                        <FileText className="h-3.5 w-3.5 text-amber-600" />
                        <span>Cetak SPK</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDelayModalOrder(order)}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-2xs cursor-pointer border ${
                          order.productionDelay?.hasDelay
                            ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300 font-bold'
                            : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                        }`}
                        title="Catat kendala produksi"
                      >
                        <AlertTriangle className={`h-3.5 w-3.5 ${order.productionDelay?.hasDelay ? 'text-rose-600' : 'text-slate-400'}`} />
                        <span>{order.productionDelay?.hasDelay ? 'Kendala Aktif' : '+ Kendala'}</span>
                      </button>

                      <a
                        href={`/track/${order.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors shadow-2xs"
                        title="Buka Live Tracking Konsumen"
                      >
                        <Camera className="h-3.5 w-3.5 text-slate-500" />
                        <span>Live Tracking</span>
                      </a>

                      {currentRole === 'owner' && order.productionStatus !== 'WAITING_DP' && (
                        <button
                          type="button"
                          onClick={() => setRollbackTargetOrder(order)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 font-bold text-xs shadow-2xs active:scale-95 transition-all cursor-pointer"
                          title="Mundurkan tahap SPK jika ada salah pencet / salah pengerjaan"
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-rose-600" />
                          <span>Mundurkan SPK</span>
                        </button>
                      )}

                      {canSeeInvoice && (
                        <>
                          {(() => {
                            const isPaidFull = order.paymentStatus === 'PAID' || (order.remainingAmount !== undefined && order.remainingAmount <= 0);
                            if (isPaidFull) return null;

                            const hasRecordedPayments = Array.isArray(order.payments) && order.payments.length > 0;
                            const isAlreadyDp = order.paymentStatus !== 'UNPAID' && hasRecordedPayments && (order.dpAmount || 0) > 0;

                            return (
                              <button
                                type="button"
                                onClick={() => setPaymentModalTarget({ order, type: isAlreadyDp ? 'DP_LANJUTAN' : 'DP' })}
                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 text-emerald-800 border border-slate-200 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                                title="Input Pembayaran"
                              >
                                <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Pembayaran</span>
                              </button>
                            );
                          })()}

                          <button
                            onClick={() => onViewInvoice(order)}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                            title="Lihat Faktur Invoice"
                          >
                            <Printer className="h-3.5 w-3.5 text-slate-500" />
                            <span>Invoice</span>
                          </button>
                        </>
                      )}

                      {onOpenEditOrder && ['owner', 'admin', 'marketing'].includes(currentRole) && (
                        <button
                          onClick={() => onOpenEditOrder(order)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                          title="Edit Rincian Pesanan"
                        >
                          <Pencil className="h-3.5 w-3.5 text-slate-500" />
                          <span>Edit</span>
                        </button>
                      )}
                    </div>

                    {/* Primary Action CTA (Oper Estafet) */}
                    {(() => {
                      if (!isMine) {
                        return (
                          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-500 text-xs font-semibold">
                            <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>Giliran Tim {currentStation.deptName}</span>
                          </div>
                        );
                      }

                      const stagePhotos = (order.progressPhotos || order.productionPhotos || []).filter(
                        (p) => p.stage === order.productionStatus && !p.photoUrl?.includes('images.unsplash.com')
                      );
                      const hasPhotoForThisStage = stagePhotos.length >= 1;

                      // KHUSUS STASIUN 01: WAITING_DP (Marketing / Keuangan -> Desain Grafis)
                      if (order.productionStatus === 'WAITING_DP') {
                        const isDpPaid = (order.paymentStatus === 'DP_PAID' || order.paymentStatus === 'PAID') && hasPhotoForThisStage;
                        if (!isDpPaid) {
                          return (
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                              <button
                                type="button"
                                onClick={() => setPaymentModalTarget({
                                  order,
                                  type: 'DP',
                                  advanceRelayOnSuccess: true,
                                  nextStage: currentStation.nextKey,
                                  nextStageLabel: currentStation.nextDeptName,
                                })}
                                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                                title="Catat pembayaran DP 50% & upload bukti transfer untuk langsung meneruskan ke Tim Desain"
                              >
                                <CreditCard className="h-4 w-4 text-emerald-200" />
                                <span>Input DP 50% & Teruskan ke Desain</span>
                                <ArrowRight className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        }
                      }

                      // KHUSUS STASIUN 02: DESAIN GRAFIS & ACC KONSUMEN (WAITING_DESIGN & WAITING_APPROVAL)
                      if (order.productionStatus === 'WAITING_DESIGN' || order.productionStatus === 'WAITING_APPROVAL') {
                        const isOrderAcc = isOrderSpkApproved(order);
                        const isOrderRev = !isOrderAcc && (order.spkApprovalStatus === 'REVISION_REQUESTED' || order.designStatus === 'REVISION');
                        const hasMockup = !!(order.mockupUrl || (order as any).mockupDesign || (order.items?.[0]?.mockupUrl));

                        // 1. KONDISI SUDAH ACC: Status ACC SPK/Desain -> Tombol ke Purchasing AKTIF!
                        if (isOrderAcc) {
                          return (
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                              <button
                                type="button"
                                onClick={() => setDesignModalOrder(order)}
                                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                                title="Lihat / Edit Desain Mockup Fix"
                              >
                                <Palette className="h-3.5 w-3.5 text-slate-500" />
                                <span>Mockup Fix</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePassBaton(order)}
                                className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                                title={isPercetakanOrder ? "SPK & Desain telah di-ACC konsumen! Teruskan ke Proses Produksi Percetakan" : "SPK & Desain telah di-ACC konsumen! Teruskan ke Divisi Purchasing"}
                              >
                                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                                <span>{isPercetakanOrder ? 'Oper ke Proses Produksi Percetakan' : 'Oper ke Purchasing'}</span>
                                <ArrowRight className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        }

                        // 2. KONDISI REVISI: Tim Desain wajib merevisi pola & kirim ulang ACC
                        if (isOrderRev) {
                          const isSending = sendingAccOrderId === order.id;

                          return (
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                              <button
                                type="button"
                                onClick={() => setDesignModalOrder(order)}
                                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                                title="Edit / perbaiki visual mockup & titik logo sesuai catatan revisi konsumen"
                              >
                                <Palette className="h-3.5 w-3.5 text-slate-500" />
                                <span>Edit Mockup Revisi</span>
                              </button>

                              {isSending ? (
                                <button
                                  type="button"
                                  disabled
                                  className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 text-white font-bold text-xs shadow-xs opacity-85 cursor-wait"
                                >
                                  <Loader2 className="h-4 w-4 animate-spin text-slate-300" />
                                  <span>Mengirim via WA Gateway...</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSendSpkAccNotification(order)}
                                  className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                                  title="Kirim hasil revisi desain & formulir ACC SPK ke WhatsApp konsumen via WhatsApp Gateway"
                                >
                                  <Send className="h-4 w-4 text-white/90" />
                                  <span>Lanjutkan ke Konsumen untuk di-ACC</span>
                                  <ArrowRight className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          );
                        }

                        // 3. KONDISI MENUNGGU ACC / SUDAH ADA MOCKUP: Tombol AKTIF untuk Minta ACC Konsumen
                        if (order.productionStatus === 'WAITING_APPROVAL' || hasMockup) {
                          const isSent = !!order.spkNotifiedAt;
                          const isSending = sendingAccOrderId === order.id;

                          return (
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                              <button
                                type="button"
                                onClick={() => setDesignModalOrder(order)}
                                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                                title="Edit atau ganti visual mockup"
                              >
                                <Palette className="h-3.5 w-3.5 text-slate-500" />
                                <span>Edit Mockup</span>
                              </button>

                              {isSending ? (
                                <button
                                  type="button"
                                  disabled
                                  className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 text-white font-bold text-xs shadow-xs opacity-85 cursor-wait"
                                >
                                  <Loader2 className="h-4 w-4 animate-spin text-slate-300" />
                                  <span>Mengirim via WA Gateway...</span>
                                </button>
                              ) : isSent ? (
                                <div className="flex flex-wrap items-center gap-2">
                                  {['owner', 'admin'].includes(currentRole) && (
                                    <button
                                      type="button"
                                      onClick={() => handleCustomerAccSpk(order)}
                                      className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                                      title={isPercetakanOrder ? "Bypass ACC manual khusus Owner dan Admin untuk langsung meneruskan ke Proses Produksi Percetakan" : "Bypass ACC manual khusus Owner dan Admin untuk langsung meneruskan ke Tim Purchasing"}
                                    >
                                      <CheckCircle2 className="h-4 w-4 text-teal-200" />
                                      <span>{isPercetakanOrder ? 'Bypass ACC & Oper ke Produksi Percetakan' : 'Bypass ACC & Oper ke Purchasing'}</span>
                                      <ArrowRight className="h-4 w-4" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleSendSpkAccNotification(order)}
                                    className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer group"
                                    title={`Draf ACC telah terkirim otomatis via WA Gateway (${order.spkNotifiedAt}). Klik jika ingin mengirim ulang ke konsumen.`}
                                  >
                                    <CheckCheck className="h-4 w-4 text-emerald-200" />
                                    <span>ACC Terkirim ke Konsumen</span>
                                    <span className="text-[10px] bg-emerald-800/80 px-1.5 py-0.5 rounded text-emerald-100 font-semibold group-hover:bg-emerald-900">
                                      Kirim Ulang
                                    </span>
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const confirmSend = window.confirm(
                                      `Kirim Visual Mockup & Minta ACC ke Konsumen?\n\n` +
                                      `Pesan WhatsApp resmi berserta visual mockup dan tautan lembar ACC resmi akan dikirim ke nomor ${order.customerPhone || 'Konsumen'} (${order.customerName}).\n\n` +
                                      `Pastikan visual mockup sudah dicek dan siap diperiksa konsumen. Lanjutkan pengiriman?`
                                    );
                                    if (confirmSend) {
                                      handleSendSpkAccNotification(order);
                                    }
                                  }}
                                  className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                                  title="Kirim draf visual mockup & formulir ACC SPK ke WhatsApp konsumen via WhatsApp Gateway"
                                >
                                  <Send className="h-4 w-4 text-slate-300" />
                                  <span>Selesai Desain & Kirim WA Konsumen</span>
                                  <ArrowRight className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          );
                        }

                        // 4. KONDISI DRAFT AWAL: Belum upload mockup (Tombol Buka Studio Desain)
                        return (
                          <div className="flex items-center gap-2 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={() => setDesignModalOrder(order)}
                              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                              title="Buka form desain untuk upload mockup visual 2D/3D & atur penempatan logo"
                            >
                              <Palette className="h-4 w-4 text-slate-300" />
                              <span>Buka Desain & Rancang Mockup</span>
                            </button>
                          </div>
                        );
                      }

                      if (currentStation.key === 'CUTTING') {
                        return (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={() => setCuttingModalTarget(order)}
                              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                              title="Catat pemakaian bahan aktual & sisa kain perca/rol untuk SPK ini otomatis ke Gudang Bahan Baku"
                            >
                              <Scissors className="h-4 w-4" />
                              <span>Catat Bahan Terpakai & Oper Estafet</span>
                              <ArrowRight className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      }

                      // KHUSUS STASIUN 08: WAITING_FINAL_PAYMENT (Keuangan / Marketing -> Ekspedisi & Shipping)
                      if (currentStation.key === 'WAITING_FINAL_PAYMENT') {
                        const isOrderPaidFull = order.paymentStatus === 'PAID' || (order.remainingAmount !== undefined && order.remainingAmount <= 0);
                        if (!isOrderPaidFull) {
                          return (
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                              <button
                                type="button"
                                onClick={() => setPaymentModalTarget({
                                  order,
                                  type: 'PELUNASAN',
                                  advanceRelayOnSuccess: true,
                                  nextStage: 'WAITING_SHIPPING',
                                  nextStageLabel: 'Purchasing & Shipping (Ekspedisi & Kirim)',
                                })}
                                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                                title="Catat pelunasan 100% & upload bukti transfer untuk langsung meneruskan ke Tim Ekspedisi & Shipping"
                              >
                                <CreditCard className="h-4 w-4 text-emerald-200" />
                                <span>Input Pelunasan 100% & Teruskan ke Shipping</span>
                                <ArrowRight className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        }
                      }

                      // KHUSUS STASIUN 09: WAITING_SHIPPING (Purchasing & Shipping -> Selesai 100%)
                      if (currentStation.key === 'WAITING_SHIPPING') {
                        const currentResi = (shippingResiInput[order.id] !== undefined ? shippingResiInput[order.id] : (order.trackingNumber || '')).trim();
                        const currentCourier = (shippingCourierInput[order.id] || order.courier || 'J&T Cargo').trim();
                        return (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={() => {
                                setProofModalTarget({ order, currentConfig: currentStation });
                              }}
                              className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                              title="Upload foto paket kardus / label resi fisik ekspedisi dan selesaikan pengiriman"
                            >
                              <Camera className="h-4 w-4" />
                              <span>{hasPhotoForThisStage ? `${stagePhotos.length} Foto Bukti (Kelola)` : 'Upload Bukti Foto & Resi'}</span>
                              <ArrowRight className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (!currentResi) {
                                  alert('Silakan ketik nomor resi pengiriman terlebih dahulu sebelum menyelesaikan pesanan.');
                                  return;
                                }
                                if (confirm(`Konfirmasi Serah Terima:\n\nSerahkan pesanan SPK ${order.spkNumber || order.id} (${order.customerName}) ke kurir ${currentCourier} dengan No. Resi ${currentResi} dan tandai SELESAI 100%?`)) {
                                  executeAdvanceRelay(order, currentStation, stagePhotos, {
                                    trackingNumber: currentResi,
                                    courier: currentCourier,
                                  });
                                }
                              }}
                              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                              title="Tandai pesanan telah diserahkan ke kurir dan selesai 100%"
                            >
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                              <span>Serahkan ke Kurir → Selesai (100%)</span>
                              <ArrowRight className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      }

                      if (hasPhotoForThisStage) {
                        return (
                          <div className="flex items-center gap-2 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={() => setProofModalTarget({ order, currentConfig: currentStation })}
                              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                              title="Lihat foto bukti"
                            >
                              <Camera className="h-3.5 w-3.5 text-slate-500" />
                              <span>{stagePhotos.length} Foto Bukti</span>
                            </button>
                            {(() => {
                              const isQcPacking = currentStation.key === 'QC_PACKING';
                              const isApplication = currentStation.key === 'APPLICATION';
                              const isOrderPaid = order.paymentStatus === 'PAID' || (order.remainingAmount !== undefined && order.remainingAmount <= 0);

                              let effectiveActionLabel = currentStation.actionLabel;
                              let effectiveNextDept = currentStation.nextDeptName;

                              if (isPercetakanOrder && isApplication) {
                                if (isOrderPaid) {
                                  effectiveActionLabel = 'Selesai Cetak Percetakan → Oper ke Ekspedisi (Sudah Lunas)';
                                  effectiveNextDept = 'Purchasing & Shipping (Ekspedisi & Kirim)';
                                } else {
                                  effectiveActionLabel = 'Selesai Cetak Percetakan → Oper ke Pelunasan';
                                  effectiveNextDept = 'Keuangan / Marketing (Pelunasan)';
                                }
                              } else if (!isPercetakanOrder && isQcPacking) {
                                if (isOrderPaid) {
                                  effectiveActionLabel = 'Lolos QC 100% → Oper Langsung ke Shipping (Sudah Lunas)';
                                  effectiveNextDept = 'Purchasing & Shipping (Ekspedisi & Kirim)';
                                }
                              }

                              return (
                                <button
                                  type="button"
                                  onClick={() => handlePassBaton(order)}
                                  className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                                  title={`Oper tugas ke ${effectiveNextDept}`}
                                >
                                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                                  <span>{effectiveActionLabel}</span>
                                  <ArrowRight className="h-4 w-4" />
                                </button>
                              );
                            })()}
                          </div>
                        );
                      }

                      return (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={() => {
                              setProofModalTarget({ order, currentConfig: currentStation });
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                            title={`Upload foto bukti pengerjaan sebelum oper ke ${currentStation.nextDeptName}`}
                          >
                            <Camera className="h-4 w-4" />
                            <span>Upload Bukti & Oper Estafet</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                </div>
            );
          })}
        </div>
      )}
    </div>
  )}

      {/* ========================================================================= */}
      {/* LIGHTBOX MODAL: FULL PREVIEW MOCKUP DESAIN                               */}
      {/* ========================================================================= */}
      {previewMockupUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="relative max-w-2xl w-full rounded-3xl bg-white p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 px-2">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Palette className="h-4 w-4 text-orange-600" />
                <span>Visual Mockup Desain Acuan: {previewMockupUrl.title}</span>
              </h3>
              <button
                onClick={() => setPreviewMockupUrl(null)}
                className="p-1 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-square max-h-[70vh] mx-auto rounded-2xl overflow-hidden bg-white flex items-center justify-center border border-slate-200">
              <img
                src={previewMockupUrl.url}
                alt="Full Mockup"
                className="max-h-full max-w-full object-contain p-2"
              />
            </div>
            <div className="flex justify-end pt-1">
              <button
                onClick={() => setPreviewMockupUrl(null)}
                className="rounded-xl bg-slate-900 text-white px-5 py-2 text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3D GARMENT SIMULATOR (SIMULASI 3D PUTAR 360 DERAJAT)                */}
      {/* ========================================================================= */}
      {simulator3DOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md animate-in fade-in">
          <div className="relative max-w-2xl w-full rounded-3xl bg-slate-900 border border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-400" />
                <div>
                  <h3 className="text-sm font-black text-white">
                    Visual Mockup 2D HD Inspector: {simulator3DOrder.productType}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    No. SPK: {simulator3DOrder.spkNumber} &bull; Pemesan: {simulator3DOrder.customerName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSimulator3DOrder(null)}
                className="rounded-full bg-slate-800 p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <Garment3DSimulator
              mockupUrl={simulator3DOrder.mockupUrl}
              productType={simulator3DOrder.productType}
              fabricColor={simulator3DOrder.fabricColor}
              customerName={simulator3DOrder.customerName}
              spkNumber={simulator3DOrder.spkNumber}
              ai3dRealisticMockupUrl={simulator3DOrder.ai3dRealisticMockupUrl}
              onSaveAiRealisticUrl={(url: string) => {
                try {
                  const stored = localStorage.getItem('armey_orders_status_override');
                  const map = stored ? JSON.parse(stored) : {};
                  map[simulator3DOrder.id] = {
                    ...(map[simulator3DOrder.id] || {}),
                    ai3dRealisticMockupUrl: url,
                  };
                  localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
                  window.dispatchEvent(new Event('storage'));
                } catch (e) {
                  console.warn(e);
                }
              }}
            />

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSimulator3DOrder(null)}
                className="rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-4 py-2 transition-colors cursor-pointer"
              >
                Kembali ke Pipeline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL GATE CHECK: WAJIB UPLOAD FOTO BUKTI SEBELUM ESTAFET                */}
      {/* ========================================================================= */}
      {proofModalTarget && (
        <RelayPhotoProofModal
          isOpen={true}
          onClose={() => setProofModalTarget(null)}
          order={proofModalTarget.order}
          currentStage={proofModalTarget.currentConfig.key}
          currentStageLabel={proofModalTarget.currentConfig.deptName}
          nextStage={
            (() => {
              const isPerc = getProductionCategory(proofModalTarget.order) === 'PERCETAKAN';
              const isPaid = proofModalTarget.order.paymentStatus === 'PAID' || (proofModalTarget.order.remainingAmount !== undefined && proofModalTarget.order.remainingAmount <= 0);
              if (isPerc && proofModalTarget.currentConfig.key === 'APPLICATION') {
                return isPaid ? 'WAITING_SHIPPING' : 'WAITING_FINAL_PAYMENT';
              }
              if (!isPerc && proofModalTarget.currentConfig.key === 'QC_PACKING') {
                return isPaid ? 'WAITING_SHIPPING' : 'WAITING_FINAL_PAYMENT';
              }
              return proofModalTarget.currentConfig.nextKey;
            })()
          }
          nextStageLabel={
            (() => {
              const isPerc = getProductionCategory(proofModalTarget.order) === 'PERCETAKAN';
              const isPaid = proofModalTarget.order.paymentStatus === 'PAID' || (proofModalTarget.order.remainingAmount !== undefined && proofModalTarget.order.remainingAmount <= 0);
              if (isPerc && proofModalTarget.currentConfig.key === 'APPLICATION') {
                return isPaid ? 'Purchasing & Shipping (Ekspedisi & Kirim)' : 'Keuangan / Marketing (Pelunasan)';
              }
              if (!isPerc && proofModalTarget.currentConfig.key === 'QC_PACKING') {
                return isPaid ? 'Purchasing & Shipping (Ekspedisi & Kirim)' : 'Keuangan / Marketing (Pelunasan)';
              }
              return proofModalTarget.currentConfig.nextDeptName;
            })()
          }
          initialTrackingNumber={shippingResiInput[proofModalTarget.order.id] !== undefined ? shippingResiInput[proofModalTarget.order.id] : (proofModalTarget.order.trackingNumber || '')}
          initialCourier={shippingCourierInput[proofModalTarget.order.id] || proofModalTarget.order.courier || 'J&T Cargo'}
          onConfirmAdvance={handleConfirmAdvanceWithPhoto}
          onSavePhotoOnly={handleSavePhotoProofOnly}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL KENDALA KETERLAMBATAN PRODUKSI & REVISI DEADLINE (MEJA KERJA)       */}
      {/* ========================================================================= */}
      {delayModalOrder && (
        <ProductionDelayModal
          isOpen={true}
          onClose={() => setDelayModalOrder(null)}
          order={delayModalOrder}
          onSaveDelay={(delayData) => handleSaveProductionDelay(delayModalOrder.id, delayData)}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL PENUGASAN MAKLON KE MITRA PRODUKSI                                  */}
      {/* ========================================================================= */}
      {makloonModalOrder && (
        <AssignMakloonModal
          order={makloonModalOrder}
          isOpen={!!makloonModalOrder}
          onClose={() => setMakloonModalOrder(null)}
          onSuccess={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new Event('storage'));
            }
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL UPLOAD FILE MASTER VEKTOR (CDR, PSD, AI, PDF) KHUSUS TIM DESAIN     */}
      {/* ========================================================================= */}
      {masterUploadTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="relative max-w-md w-full rounded-2xl bg-white p-5 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between border-b pb-2.5">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Upload className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-black text-slate-900">Upload File Master Produksi</h3>
                  <p className="text-[10px] text-slate-500">Order: {masterUploadTarget.order.spkNumber}</p>
                </div>
              </div>
              <button
                onClick={() => setMasterUploadTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Pilih Posisi Penempatan Logo:
                </label>
                <select
                  value={masterUploadTarget.positionKey}
                  onChange={(e) => {
                    const key = e.target.value as any;
                    const labels: Record<string, string> = {
                      chestLeft: '1. Dada Kiri',
                      chestRight: '2. Dada Kanan',
                      sleeveLeft: '3. Lengan Kiri',
                      sleeveRight: '4. Lengan Kanan',
                      back: '5. Punggung Belakang',
                    };
                    setMasterUploadTarget({
                      ...masterUploadTarget,
                      positionKey: key,
                      positionLabel: labels[key],
                    });
                  }}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs bg-slate-50 font-bold"
                >
                  <option value="chestLeft">1. Dada Kiri</option>
                  <option value="chestRight">2. Dada Kanan</option>
                  <option value="sleeveLeft">3. Lengan Kiri</option>
                  <option value="sleeveRight">4. Lengan Kanan</option>
                  <option value="back">5. Punggung Belakang</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Pilih File Master (Support: .CDR, .PSD, .AI, .PDF, .PNG High-Res):
                </label>
                <input
                  type="file"
                  accept=".cdr,.psd,.ai,.pdf,.eps,.png,.jpg"
                  onChange={(e) => handleMasterFileUpload(
                    masterUploadTarget.order.id,
                    masterUploadTarget.positionKey,
                    masterUploadTarget.positionLabel,
                    e
                  )}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-purple-600 file:text-white hover:file:bg-purple-700 cursor-pointer"
                />
              </div>

              <div className="rounded-xl bg-purple-50 p-2.5 text-[10px] text-purple-900 border border-purple-200">
                <b>Petunjuk:</b> File master yang diunggah akan otomatis menggantikan logo lama di SPK dan langsung memunculkan tombol download resmi untuk mesin sablon dan bordir workshop.
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t">
              <button
                type="button"
                onClick={() => setMasterUploadTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL UPDATE / FINALISASI DESAIN & MOCKUP SPK (SINGLE SOURCE OF TRUTH)   */}
      {/* ========================================================================= */}
      {designModalOrder && (
        <DesignSpkUpdateModal
          isOpen={!!designModalOrder}
          onClose={() => setDesignModalOrder(null)}
          order={designModalOrder}
          onAdvanceRelay={onAdvanceRelay}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL SURAT JALAN PENGADAAN BAHAN / PENGIRIMAN PRODUK (A4 PRINTABLE)     */}
      {/* ========================================================================= */}
      {suratJalanTarget && (
        <SuratJalanModal
          isOpen={!!suratJalanTarget}
          order={suratJalanTarget.order as any}
          mode={suratJalanTarget.mode}
          onClose={() => setSuratJalanTarget(null)}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL INPUT PEMBAYARAN DP & PELUNASAN (ESTAFET WORKFLOW - AUTO KAS SYNC)  */}
      {/* ========================================================================= */}
      {paymentModalTarget && (
        <RelayPaymentRecordModal
          isOpen={!!paymentModalTarget}
          onClose={() => setPaymentModalTarget(null)}
          order={paymentModalTarget.order}
          initialType={paymentModalTarget.type}
          currentRole={currentRole}
          advanceRelayOnSuccess={paymentModalTarget.advanceRelayOnSuccess}
          nextStage={paymentModalTarget.nextStage}
          nextStageLabel={paymentModalTarget.nextStageLabel}
          onAdvanceRelay={onAdvanceRelay}
          onPaymentSuccess={(updatedOrder, newTx) => {
            if (updatedOrder.productionStatus === 'WAITING_SHIPPING' && onAdvanceRelay) {
              onAdvanceRelay(
                updatedOrder.id,
                'WAITING_SHIPPING',
                updatedOrder.currentDepartmentNotice || `Pelunasan pesanan telah dibayarkan. Antrean resmi diteruskan ke Ekspedisi & Shipping.`,
                updatedOrder.progressPhotos || [],
                updatedOrder
              );
            }

            // Update localOverrides agar tampilan estafet langsung terbarui seketika
            setLocalOverrides((prev) => {
              const next = {
                ...prev,
                [updatedOrder.id]: {
                  ...(prev[updatedOrder.id] || {}),
                  ...updatedOrder,
                },
              };
              if (typeof window !== 'undefined') {
                try {
                  localStorage.setItem('armey_orders_status_override', JSON.stringify(next));
                } catch {}
              }
              return next;
            });

            // Trigger event storage untuk re-render instan lintas modul & tab
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new Event('storage'));
              window.dispatchEvent(new Event('armey_order_updated'));
            }
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL 10 TAHAPAN ESTAFET WORKSHOP (PERSIS media_1791612289309.png)         */}
      {/* ========================================================================= */}
      <WorkshopTimelineModal
        isOpen={isTimelineModalOpen}
        onClose={() => setIsTimelineModalOpen(false)}
        order={selectedTimelineOrder}
        allOrders={mergedOrders}
        currentRole={currentRole}
        onSelectOrder={(ord) => setSelectedTimelineOrder(ord)}
        onViewSpk={onViewSpk}
        onViewInvoice={onViewInvoice}
        onAdvanceRelay={onAdvanceRelay}
        onOpenDelayModal={(ord) => setDelayModalOrder(ord)}
        onOpenProofModal={(ord, stg) => {
          if (stg === ord.productionStatus) {
            handlePassBaton(ord);
            return;
          }
          const conf = getStationForStage(stg);
          setProofModalTarget({ order: ord, currentConfig: conf });
        }}
      />

      {/* ========================================================================= */}
      {/* MODAL SERAH TERIMA & CATAT SISA BAHAN MEJA POTONG (CUTTING)               */}
      {/* ========================================================================= */}
      {cuttingModalTarget && (
        <CuttingMaterialHandoverModal
          isOpen={!!cuttingModalTarget}
          onClose={() => setCuttingModalTarget(null)}
          order={cuttingModalTarget}
          inventory={internalInventory}
          onSuccess={(notice, photoUrl) => {
            const ord = cuttingModalTarget;
            setCuttingModalTarget(null);
            if (ord) {
              const currentConfig = getStationForStage(ord.productionStatus);
              const nextStage = currentConfig?.nextKey || 'APPLICATION';
              const photos: ProductionPhotoProof[] = photoUrl ? [{
                id: `proof-${Date.now()}`,
                stage: 'CUTTING',
                stageLabel: 'Meja Potong (Cutting)',
                photoUrl: photoUrl,
                uploadedAt: new Date().toISOString(),
                timestamp: new Date().toISOString(),
                uploadedBy: 'Operator Meja Potong',
                operatorName: 'Operator Meja Potong',
                caption: 'Hasil cutting dan sisa bahan tercatat otomatis ke gudang'
              }] : [];
              onAdvanceRelay(ord.id, nextStage, notice, photos, {
                isCustomerAcc: true,
                spkApprovalStatus: 'APPROVED',
                designStatus: 'APPROVED',
              });
              loadInv();
            }
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL CATAT BELANJA BAHAN BAKU PURCHASING KE GUDANG                       */}
      {/* ========================================================================= */}
      {purchasingModalTarget && (
        <PurchasingMaterialModal
          isOpen={!!purchasingModalTarget}
          onClose={() => setPurchasingModalTarget(null)}
          order={purchasingModalTarget}
          orders={orders}
          onSuccess={() => {
            setPurchasingModalTarget(null);
            loadInv();
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('armey_inventory_updated'));
              window.dispatchEvent(new Event('storage'));
            }
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL MUNDURKAN SPK (KHUSUS ROLE OWNER)                                   */}
      {/* ========================================================================= */}
      {rollbackTargetOrder && (
        <OrderRollbackModal
          isOpen={!!rollbackTargetOrder}
          onClose={() => setRollbackTargetOrder(null)}
          order={rollbackTargetOrder}
          onConfirmRollback={handleConfirmRollback}
        />
      )}

    </div>
  );
};
