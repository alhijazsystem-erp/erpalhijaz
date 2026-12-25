import type { MassProductionDossier } from './massProductionFormsTypes';
import type { CmtPrepFlowRecord } from './cmtPrepFlowTypes';
import type { CommercialFixOrderRecord } from './commercialFixOrderTypes';
import type {
  CommercialBrandMaster,
  CommercialBuyerProfile,
  CommercialSupplierProfile,
  CustomerArMonitoringItem,
  QuotationWaitingListItem,
} from './commercialMasterTypes';
import type { TechnicalHppSheetRecord } from './technicalHppTypes';
import type { StyleMasterRecord } from './styleMasterTypes';

export type OrderCategory = 'NEW' | 'EXISTING';
export type OrderBusinessModel = 'CMT' | 'BRAND';

export type CmtNegotiationStatus =
  | 'DRAFT'
  | 'WAITING_OWNER_HPP'
  | 'OFFERED_TO_BUYER'
  | 'APPROVED_TO_PPIC'
  | 'REJECTED_BELOW_MIN';

export interface GarmentSopOrder {
  id: string;
  code: string;
  buyerName: string;
  productName: string;
  orderCategory: OrderCategory;
  businessModel: OrderBusinessModel;
  estimatedQty: number;
  dueDate: string;
  estManPower: number;
  estTargetPerDay: number;
  hppPerPcs: number;
  minPricePerPcs: number;
  normalPricePerPcs: number;
  negotiatedPricePerPcs: number;
  status: CmtNegotiationStatus;
  cmtAgreementNo: string;
  cmtNotes: string;
  buyerFabricReceived: boolean;
  buyerAccessoriesReceived: boolean;
  ppicScheduledDate?: string;
  createdAt: string;
}

export interface ActivityOperationItem {
  id: string;
  orderId: string;
  operationName: string;
  machineType: string;
  observedSeconds: number;
  assignedOperator?: string;
}

export interface SampleEngineeringRecord {
  id: string;
  orderId: string;
  sampleCode: string;
  patternNotes: string;
  revisionCount: number;
  salesStatus: 'PENDING' | 'ACC' | 'REVISI';
  buyerStatus: 'PENDING' | 'ACC' | 'REVISI';
  workingHoursPerDay: number;
  targetOutputPerDay: number;
  selectedLineName: string;
  spvProduksiNotes: string;
  spvLineBriefingDone: boolean;
  karuPanelPrepared: boolean;
  helperToolsPrepared: boolean;
}

export interface CuttingRollShadeItem {
  id: string;
  rollCode: string;
  colorLot: string;
  shadeGrade: 'LOT A' | 'LOT B' | 'LOT C';
  fabricMeters: number;
  separated: boolean;
}

export interface CuttingBundleItem {
  id: string;
  bundleNo: string;
  rollCode: string;
  partName: string;
  size: string;
  colorName: string;
  qtyPcs: number;
  tied: boolean;
  numberedVerified?: boolean;
  recountedQty?: number;
  rackSlot?: string;
}

export interface LoadingControlAccessoryItem {
  id: string;
  accessoryName: string;
  sizeSpec: string;
  qtyNeeded: number;
  qtyIssued: number;
  rackCode: string;
  status: 'SIAP' | 'KURANG' | 'DISERAHKAN';
}

export interface LicinDailyTargetItem {
  id: string;
  date: string;
  operatorName: string;
  targetQty: number;
  actualQty: number;
  notes: string;
}

export interface PraCuttingCheckRecord {
  id: string;
  orderId: string;
  // Form Kelengkapan Panel, Color Sample, Spesifikasi
  panelListText: string;
  colorVariants: string;
  sizePackSpec: string;
  patternSpreadChecked: boolean;
  shortageSeverity: 'LENGKAP' | 'MINOR_INTERNAL' | 'MAJOR_BUYER';
  shortageResolution: string;
  // Cutting & Anti-Shading
  fabricColorQtyMatch: boolean;
  markerPrintedAndComplete: boolean;
  rollShadeSeparated: boolean;
  bundleCount: number;
  cuttingOutputQty: number;
  cuttingRecapNotes: string;
  // Detail Custom SOP Cutting Pabrik & Anti-Shading
  ppicMaterialVerified?: boolean;
  fabricDiscrepancyNote?: string;
  markerLengthNote?: string;
  markerPolaComplete?: boolean;
  cuttingRollShades?: CuttingRollShadeItem[];
  cuttingBundles?: CuttingBundleItem[];
  // Area Loading Panel & Control Accessories
  bundleNumberingVerified: boolean;
  loadingShortageReported: string;
  accessoriesSeparatedBySize: boolean;
  accessoriesRackLocation: string;
  licinPanelQty: number;
  loadingControlItems?: LoadingControlAccessoryItem[];
  licinDailyTargets?: LicinDailyTargetItem[];
}

export interface HourlyLineLogRecord {
  id: string;
  orderId: string;
  date: string;
  hourSlot: string; // e.g., "08:00 - 09:00"
  lineName: string;
  processName: string;
  operatorName: string;
  targetQty: number;
  actualQty: number;
  issueNote: string;
  coachingAction: string;
  operatorReplaced?: boolean;
  escalationTarget?: 'NONE' | 'KARU' | 'HELPER' | 'MEKANIK';
  escalationResolved?: boolean;
  escalationResolvedNote?: string;
}

export interface QcPermakRecord {
  id: string;
  orderId: string;
  date: string;
  lineName: string;
  processName: string;
  operatorName: string;
  defectType: string;
  reworkQty: number;
  karuTrained: boolean;
  reworkPassed: boolean;
  notes?: string;
}

export interface FinishingHourlyLogItem {
  id: string;
  stage: 'BUANG_BENANG' | 'SETRIKA';
  date: string;
  hourSlot: string;
  operatorName: string;
  targetPerHour: number;
  actualQty: number;
  notes: string;
}

export interface PackingResultEntry {
  id: string;
  date: string;
  boxOrSackCode: string;
  sizeBreakdown: string;
  colorName: string;
  qtyPcs: number;
  checkerName: string;
  verified: boolean;
}

export interface BrandPoScanItem {
  id: string;
  scannedAt: string;
  barcodePo: string;
  distributorName: string;
  articleName: string;
  qtyPcs: number;
  rackCode: string;
}

export interface CmtSackLabelItem {
  id: string;
  sackCode: string;
  buyerOrDistributor: string;
  sizeBreakdown: string;
  colorName: string;
  qtyPcs: number;
  notes?: string;
}

export interface FinishingPackingRecord {
  id: string;
  orderId: string;
  businessModel: OrderBusinessModel;
  // 4 Tahap Finishing Berjenjang
  accessoriesQty: number;
  buangBenangQty: number;
  setrikaQty: number;
  lipatPlastikQty: number;
  buangBenangTargetPerHour?: number;
  setrikaTargetPerHour?: number;
  finishingHourlyLogs?: FinishingHourlyLogItem[];
  accessoriesNote?: string;
  lipatPackingNote?: string;
  // Custom SOP Gudang Brand vs CMT & Form Hasil Packing
  packingResults?: PackingResultEntry[];
  brandPoScans?: BrandPoScanItem[];
  cmtSacks?: CmtSackLabelItem[];
  // Gudang Brand vs CMT
  brandPoBarcode: string;
  distributorName: string;
  rackLocation: string;
  // Packing Karung (CMT / Siap Kirim)
  sackCode: string;
  sackBuyerOrDistributor: string;
  sackSizeBreakdown: string;
  sackColor: string;
  sackTotalQty: number;
  readyForShipment: boolean;
}

export interface GarmentSopStatePayload {
  orders: GarmentSopOrder[];
  samples: SampleEngineeringRecord[];
  activities: ActivityOperationItem[];
  praCuttingChecks: PraCuttingCheckRecord[];
  hourlyLogs: HourlyLineLogRecord[];
  qcPermaks: QcPermakRecord[];
  finishingPackings: FinishingPackingRecord[];
  massProductionDossiers?: Record<string, MassProductionDossier>;
  cmtPrepFlows?: Record<string, CmtPrepFlowRecord>;
  commercialFixOrders?: Record<string, CommercialFixOrderRecord>;
  buyerProfiles?: CommercialBuyerProfile[];
  brandMasters?: CommercialBrandMaster[];
  supplierProfiles?: CommercialSupplierProfile[];
  arMonitoringItems?: CustomerArMonitoringItem[];
  quotationItems?: QuotationWaitingListItem[];
  styleMasters?: Record<string, StyleMasterRecord>;
  technicalHppSheets?: TechnicalHppSheetRecord[];
  updatedAt?: string;
}

export interface LineBalancingSummary {
  totalSmvSeconds: number;
  totalSmvMinutes: number;
  taktTimeSeconds: number;
  targetPerHour: number;
  recommendedOperators: number;
  machineSummary: Array<{ machineType: string; operatorsNeeded: number; totalSeconds: number }>;
  bottleneckOp: string;
  bottleneckSeconds: number;
  estimatedEfficiencyPercent: number;
}

/**
 * Kalkulator Line Balancing sesuai PDF Page 3 (Admin PPIC) & Page 2 PDF 2 (SPV Produksi)
 */
export function calculateLineBalancing(
  operations: ActivityOperationItem[],
  targetOutputPerDay: number,
  workingHoursPerDay: number = 8
): LineBalancingSummary {
  const safeHours = Math.max(1, Number(workingHoursPerDay) || 8);
  const safeTargetDay = Math.max(1, Number(targetOutputPerDay) || 100);
  const targetPerHour = safeTargetDay / safeHours;
  const availableSecondsPerDay = safeHours * 3600;
  const taktTimeSeconds = availableSecondsPerDay / safeTargetDay;

  if (!Array.isArray(operations) || operations.length === 0) {
    return {
      totalSmvSeconds: 0,
      totalSmvMinutes: 0,
      taktTimeSeconds: Number(taktTimeSeconds.toFixed(1)),
      targetPerHour: Number(targetPerHour.toFixed(1)),
      recommendedOperators: 0,
      machineSummary: [],
      bottleneckOp: '-',
      bottleneckSeconds: 0,
      estimatedEfficiencyPercent: 0,
    };
  }

  let totalSmvSeconds = 0;
  let bottleneckOp = operations[0].operationName;
  let bottleneckSeconds = 0;
  const byMachine = new Map<string, number>();

  operations.forEach((op) => {
    const sec = Math.max(1, Number(op.observedSeconds) || 0);
    totalSmvSeconds += sec;
    if (sec > bottleneckSeconds) {
      bottleneckSeconds = sec;
      bottleneckOp = op.operationName;
    }
    const mType = (op.machineType || 'Jarum 1 (Single Needle)').trim();
    byMachine.set(mType, (byMachine.get(mType) || 0) + sec);
  });

  const recommendedOperators = Math.max(1, Math.ceil(totalSmvSeconds / taktTimeSeconds));
  const machineSummary = Array.from(byMachine.entries()).map(([machineType, totalSeconds]) => ({
    machineType,
    totalSeconds,
    operatorsNeeded: Math.max(1, Math.ceil(totalSeconds / taktTimeSeconds)),
  }));

  const idealTime = recommendedOperators * bottleneckSeconds;
  const rawEfficiency = idealTime > 0 ? Math.min(100, Math.round((totalSmvSeconds / idealTime) * 100)) : 0;

  return {
    totalSmvSeconds,
    totalSmvMinutes: Number((totalSmvSeconds / 60).toFixed(2)),
    taktTimeSeconds: Number(taktTimeSeconds.toFixed(1)),
    targetPerHour: Number(targetPerHour.toFixed(1)),
    recommendedOperators,
    machineSummary,
    bottleneckOp,
    bottleneckSeconds,
    estimatedEfficiencyPercent: rawEfficiency,
  };
}

/**
 * Agregasi Aturan Standar PDF Page 6:
 * Jika di proses yang sama terdapat permak >= 3 kali setelah dilatih Karu,
 * maka operator di proses tersebut WAJIB DIGANTI.
 */
export function computePermakStrikeMap(
  permaks: QcPermakRecord[]
): Array<{
  key: string;
  orderId: string;
  operatorName: string;
  processName: string;
  lineName: string;
  strikeCount: number;
  karuTrainedCount: number;
  totalReworkQty: number;
  mustReplaceOperator: boolean;
}> {
  const map = new Map<
    string,
    {
      key: string;
      orderId: string;
      operatorName: string;
      processName: string;
      lineName: string;
      strikeCount: number;
      karuTrainedCount: number;
      totalReworkQty: number;
    }
  >();

  (permaks || []).forEach((p) => {
    const op = (p.operatorName || '').trim();
    const proc = (p.processName || '').trim();
    if (!op || !proc) return;
    const key = `${p.orderId}::${op.toLowerCase()}::${proc.toLowerCase()}`;
    const existing = map.get(key);
    const trainedInc = p.karuTrained ? 1 : 0;
    if (existing) {
      existing.strikeCount += 1;
      existing.karuTrainedCount += trainedInc;
      existing.totalReworkQty += Number(p.reworkQty) || 1;
    } else {
      map.set(key, {
        key,
        orderId: p.orderId,
        operatorName: op,
        processName: proc,
        lineName: p.lineName || 'Line 1',
        strikeCount: 1,
        karuTrainedCount: trainedInc,
        totalReworkQty: Number(p.reworkQty) || 1,
      });
    }
  });

  return Array.from(map.values())
    .map((item) => ({
      ...item,
      mustReplaceOperator: item.strikeCount >= 3,
    }))
    .sort((a, b) => b.strikeCount - a.strikeCount);
}

/**
 * Generator template default Form Activity List berdasarkan jenis artikel produk
 */
export function generateDefaultActivityTemplates(
  orderId: string,
  productName: string
): ActivityOperationItem[] {
  const lower = (productName || '').toLowerCase();
  const ts = Date.now();

  if (lower.includes('kaos') || lower.includes('tunik') || lower.includes('polo') || lower.includes('tee')) {
    return [
      { id: `act-${ts}-1`, orderId, operationName: 'Obras Sambung Bahu & Rantai', machineType: 'Obras Benang 4', observedSeconds: 45, assignedOperator: '' },
      { id: `act-${ts}-2`, orderId, operationName: 'Pasang Rib / Kerah Leher', machineType: 'Obras Benang 4', observedSeconds: 65, assignedOperator: '' },
      { id: `act-${ts}-3`, orderId, operationName: 'Pasang Lengan (Kiri & Kanan)', machineType: 'Obras Benang 4', observedSeconds: 85, assignedOperator: '' },
      { id: `act-${ts}-4`, orderId, operationName: 'Obras Sambung Samping & Ketiak', machineType: 'Obras Benang 4', observedSeconds: 75, assignedOperator: '' },
      { id: `act-${ts}-5`, orderId, operationName: 'Overdeck Ujung Lengan & Kelim Bawah', machineType: 'Kam / Overdeck', observedSeconds: 80, assignedOperator: '' },
    ];
  }

  if (lower.includes('koko') || lower.includes('kemeja') || lower.includes('pdh') || lower.includes('kurta')) {
    return [
      { id: `act-${ts}-1`, orderId, operationName: 'Jahit Plaket Kancing & Saku Dada', machineType: 'Jarum 1 (Single Needle)', observedSeconds: 120, assignedOperator: '' },
      { id: `act-${ts}-2`, orderId, operationName: 'Buat & Pasang Kerah Shanghai/Kemeja', machineType: 'Jarum 1 (Single Needle)', observedSeconds: 140, assignedOperator: '' },
      { id: `act-${ts}-3`, orderId, operationName: 'Obras Bahu & Sambung Samping', machineType: 'Obras Benang 4', observedSeconds: 95, assignedOperator: '' },
      { id: `act-${ts}-4`, orderId, operationName: 'Pasang Lengan & Manset', machineType: 'Jarum 1 (Single Needle)', observedSeconds: 150, assignedOperator: '' },
      { id: `act-${ts}-5`, orderId, operationName: 'Lubang Kancing & Pasang Kancing', machineType: 'Lubang & Pasang Kancing', observedSeconds: 70, assignedOperator: '' },
    ];
  }

  return [
    { id: `act-${ts}-1`, orderId, operationName: 'Pasang Kerah / Leher Utama', machineType: 'Jarum 1 (Single Needle)', observedSeconds: 130, assignedOperator: '' },
    { id: `act-${ts}-2`, orderId, operationName: 'Pasang Resleting / Bukaan Depan', machineType: 'Jarum 1 (Sepatu Sebelah)', observedSeconds: 110, assignedOperator: '' },
    { id: `act-${ts}-3`, orderId, operationName: 'Obras Bahu & Sambung Samping', machineType: 'Obras Benang 4', observedSeconds: 145, assignedOperator: '' },
    { id: `act-${ts}-4`, orderId, operationName: 'Pasang Lengan & Manset', machineType: 'Jarum 1 (Single Needle)', observedSeconds: 165, assignedOperator: '' },
    { id: `act-${ts}-5`, orderId, operationName: 'Kelim Bawah & Overdeck Rapi', machineType: 'Kam / Overdeck', observedSeconds: 90, assignedOperator: '' },
  ];
}

export const INITIAL_GARMENT_SOP_DATA: GarmentSopStatePayload = {
  orders: [
    {
      id: 'sop-ord-cmt-01',
      code: 'CMT-AHG-2026-001',
      buyerName: 'PT Busana Syariah Nusantara',
      productName: 'Gamis Twill Premium Series A',
      orderCategory: 'NEW',
      businessModel: 'CMT',
      estimatedQty: 1200,
      dueDate: '2026-12-26',
      estManPower: 14,
      estTargetPerDay: 240,
      hppPerPcs: 14500,
      minPricePerPcs: 17500,
      normalPricePerPcs: 21000,
      negotiatedPricePerPcs: 19000,
      status: 'APPROVED_TO_PPIC',
      cmtAgreementNo: 'PJK-CMT/AHG/12/001',
      cmtNotes: 'Bahan kain rayon twill & resleting YKK dikirim oleh Buyer dalam 8 rol (4 warna).',
      buyerFabricReceived: true,
      buyerAccessoriesReceived: true,
      ppicScheduledDate: '2026-12-14',
      createdAt: '2026-12-10T08:00:00.000Z',
    },
    {
      id: 'sop-ord-brand-02',
      code: 'BRD-AHG-2026-002',
      buyerName: 'Distributor Al Hijaz Jawa Barat',
      productName: 'Koko Kurta Madinah Signature',
      orderCategory: 'EXISTING',
      businessModel: 'BRAND',
      estimatedQty: 800,
      dueDate: '2026-12-28',
      estManPower: 10,
      estTargetPerDay: 200,
      hppPerPcs: 52000,
      minPricePerPcs: 68000,
      normalPricePerPcs: 78000,
      negotiatedPricePerPcs: 75000,
      status: 'APPROVED_TO_PPIC',
      cmtAgreementNo: 'PO-BRD/AHG/12/002',
      cmtNotes: 'Repeat order artikel Koko Kurta, packing plastik berlogo + scan PO per distributor.',
      buyerFabricReceived: true,
      buyerAccessoriesReceived: true,
      ppicScheduledDate: '2026-12-15',
      createdAt: '2026-12-11T09:30:00.000Z',
    },
  ],
  samples: [
    {
      id: 'smp-01',
      orderId: 'sop-ord-cmt-01',
      sampleCode: 'SMP-CMT-001-R1',
      patternNotes: 'Pola kerah shanghai & manset kancing sudah disesuaikan toleransi 0.5 cm sesuai arahan Sales.',
      revisionCount: 1,
      salesStatus: 'ACC',
      buyerStatus: 'ACC',
      workingHoursPerDay: 8,
      targetOutputPerDay: 240,
      selectedLineName: 'Line A — Gamis & Dress',
      spvProduksiNotes: 'Butuh 2 mesin obras 4 benang untuk sambung bahu & samping agar tidak bottleneck.',
      spvLineBriefingDone: true,
      karuPanelPrepared: true,
      helperToolsPrepared: true,
    },
  ],
  activities: [
    { id: 'act-01', orderId: 'sop-ord-cmt-01', operationName: 'Pasang Kerah Shanghai', machineType: 'Jarum 1 (Single Needle)', observedSeconds: 145, assignedOperator: 'Bu Sari' },
    { id: 'act-02', orderId: 'sop-ord-cmt-01', operationName: 'Pasang Resleting Depan (Busui)', machineType: 'Jarum 1 (Sepatu Sebelah)', observedSeconds: 110, assignedOperator: 'Teh Rina' },
    { id: 'act-03', orderId: 'sop-ord-cmt-01', operationName: 'Obras Bahu & Sambung Samping', machineType: 'Obras Benang 4', observedSeconds: 165, assignedOperator: 'Kang Dedi' },
    { id: 'act-04', orderId: 'sop-ord-cmt-01', operationName: 'Pasang Lengan & Manset Kancing', machineType: 'Jarum 1 (Single Needle)', observedSeconds: 190, assignedOperator: 'Bu Yanti' },
    { id: 'act-05', orderId: 'sop-ord-cmt-01', operationName: 'Kelim Bawah & Overdeck', machineType: 'Kam / Overdeck', observedSeconds: 95, assignedOperator: 'Pak Asep' },
    { id: 'act-06', orderId: 'sop-ord-cmt-01', operationName: 'Lubang Kancing & Pasang Kancing', machineType: 'Lubang & Pasang Kancing', observedSeconds: 75, assignedOperator: 'Teh Wulan' },
  ],
  praCuttingChecks: [
    {
      id: 'pracut-01',
      orderId: 'sop-ord-cmt-01',
      panelListText: 'Badan Depan (2), Badan Belakang (1), Lengan (2), Kerah (2), Manset (4), Saku Samping (2)',
      colorVariants: 'Hitam Jetblack, Sage Green, Mocca, Dusty Mauve',
      sizePackSpec: 'S (LD 96), M (LD 100), L (LD 106), XL (LD 112), XXL (LD 120)',
      patternSpreadChecked: true,
      shortageSeverity: 'LENGKAP',
      shortageResolution: 'Seluruh 13 panel terverifikasi lengkap di meja gelar Cutting.',
      fabricColorQtyMatch: true,
      markerPrintedAndComplete: true,
      rollShadeSeparated: true,
      bundleCount: 24,
      cuttingOutputQty: 1200,
      cuttingRecapNotes: 'Sekat kertas warna terpasang tiap 1 rol kain untuk cegah belang shading.',
      bundleNumberingVerified: true,
      loadingShortageReported: '',
      accessoriesSeparatedBySize: true,
      accessoriesRackLocation: 'Rak Loading B2 (Baskom Resleting & Kancing)',
      licinPanelQty: 1200,
    },
  ],
  hourlyLogs: [
    {
      id: 'hl-01',
      orderId: 'sop-ord-cmt-01',
      date: '2026-12-12',
      hourSlot: '08:00 - 09:00',
      lineName: 'Line A — Gamis & Dress',
      processName: 'Pasang Lengan & Manset Kancing',
      operatorName: 'Bu Yanti',
      targetQty: 30,
      actualQty: 24,
      issueNote: 'Benang atas sempat putus 2x saat melewati sambungan manset.',
      coachingAction: 'SPV Line mengecek tension sekoci & Karu bantu briefing ulang.',
      operatorReplaced: false,
    },
    {
      id: 'hl-02',
      orderId: 'sop-ord-cmt-01',
      date: '2026-12-12',
      hourSlot: '09:00 - 10:00',
      lineName: 'Line A — Gamis & Dress',
      processName: 'Pasang Lengan & Manset Kancing',
      operatorName: 'Bu Yanti',
      targetQty: 30,
      actualQty: 31,
      issueNote: '',
      coachingAction: 'Target jam ke-2 tercapai pasca penyesuaian mesin.',
      operatorReplaced: false,
    },
  ],
  qcPermaks: [
    {
      id: 'qcp-01',
      orderId: 'sop-ord-cmt-01',
      date: '2026-12-12',
      lineName: 'Line A',
      processName: 'Pasang Resleting Depan (Busui)',
      operatorName: 'Teh Rina',
      defectType: 'Jahitan meleset 2mm di pangkal resleting',
      reworkQty: 4,
      karuTrained: true,
      reworkPassed: true,
    },
    {
      id: 'qcp-02',
      orderId: 'sop-ord-cmt-01',
      date: '2026-12-12',
      lineName: 'Line A',
      processName: 'Pasang Resleting Depan (Busui)',
      operatorName: 'Teh Rina',
      defectType: 'Gelombang kain di sisi kiri resleting',
      reworkQty: 3,
      karuTrained: true,
      reworkPassed: true,
    },
    {
      id: 'qcp-03',
      orderId: 'sop-ord-cmt-01',
      date: '2026-12-12',
      lineName: 'Line A',
      processName: 'Pasang Resleting Depan (Busui)',
      operatorName: 'Teh Rina',
      defectType: 'Kunci resleting tidak simetris',
      reworkQty: 5,
      karuTrained: true,
      reworkPassed: false,
      notes: 'Mencapai batas 3x permak — Karu/SPV Line wajib evaluasi ganti operator.',
    },
  ],
  finishingPackings: [
    {
      id: 'fp-01',
      orderId: 'sop-ord-cmt-01',
      businessModel: 'CMT',
      accessoriesQty: 960,
      buangBenangQty: 920,
      setrikaQty: 880,
      lipatPlastikQty: 850,
      brandPoBarcode: '',
      distributorName: '',
      rackLocation: 'Zona Karung CMT-01',
      sackCode: 'KRG-CMT-001-A',
      sackBuyerOrDistributor: 'PT Busana Syariah Nusantara',
      sackSizeBreakdown: 'S:100, M:150, L:150, XL:100',
      sackColor: 'Hitam Jetblack & Sage Green',
      sackTotalQty: 500,
      readyForShipment: true,
    },
    {
      id: 'fp-02',
      orderId: 'sop-ord-brand-02',
      businessModel: 'BRAND',
      accessoriesQty: 800,
      buangBenangQty: 800,
      setrikaQty: 780,
      lipatPlastikQty: 760,
      brandPoBarcode: 'PO-DIST-JBR-202612-088',
      distributorName: 'Distributor Al Hijaz Bandung & Priangan',
      rackLocation: 'Rak Brand Dist-B3',
      sackCode: '',
      sackBuyerOrDistributor: 'Distributor Al Hijaz Bandung',
      sackSizeBreakdown: 'M:200, L:300, XL:200, XXL:60',
      sackColor: 'Putih Tulang & Navy',
      sackTotalQty: 760,
      readyForShipment: true,
    },
  ],
  updatedAt: '2026-12-12T02:00:00.000Z',
};

// ============================================================
// ORDER MANAGEMENT & MANAGE INVENTORY SERVER SYNC TYPES
// ============================================================
export interface OperationsBookingRecord {
  id: string;
  bookingCode: string;
  clientName: string;
  productName: string;
  qtyPcs: number;
  targetLine: string;
  bookingDate: string;
  targetDelivery: string;
  status: 'Confirmed' | 'Pending DP' | 'Converted to SPK';
  notes: string;
}

export interface OperationsBudgetRecord {
  id: string;
  spkNumber: string;
  clientName: string;
  fabricBudget: number;
  accessoriesBudget: number;
  cmtBudget: number;
  overheadBudget: number;
  actualSpent: number;
  status: 'On Budget' | 'Over Budget' | 'Approved';
}

export interface InventoryUnitRecord {
  id: string;
  code: string;
  name: string;
  category: 'Kain & Bahan' | 'Aksesoris & Packing' | 'Produksi';
  conversionNote: string;
  isActive: boolean;
}

export interface InventoryAccessoryRecord {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  stockQty: number;
  minStock: number;
  unitPrice: number;
  supplier: string;
}

export interface AccessoryOrderRecord {
  id: string;
  poNumber: string;
  spkNumber: string;
  accessoryName: string;
  supplier: string;
  qty: number;
  unit: string;
  unitPrice: number;
  orderDate: string;
  etaDate: string;
  status: 'Ordered' | 'Received' | 'Draft';
}

export interface OperationsSyncPayload {
  bookings: OperationsBookingRecord[];
  budgets: OperationsBudgetRecord[];
  units: InventoryUnitRecord[];
  accessories: InventoryAccessoryRecord[];
  accessoryOrders: AccessoryOrderRecord[];
  updatedAt?: string;
}

export const INITIAL_OPERATIONS_DATA: OperationsSyncPayload = {
  bookings: [
    {
      id: 'bk-1',
      bookingCode: 'BKG-202612-01',
      clientName: 'Butik Khadijah Official',
      productName: 'Gamis Syari Silk Batch 2',
      qtyPcs: 120,
      targetLine: 'Line 1',
      bookingDate: '2026-12-10',
      targetDelivery: '2026-12-28',
      status: 'Confirmed',
      notes: 'Kain Ceruty Babydoll sudah di-lock di gudang',
    },
    {
      id: 'bk-2',
      bookingCode: 'BKG-202612-02',
      clientName: 'Yayasan Al-Falah',
      productName: 'Seragam Koko & Tunik Event',
      qtyPcs: 250,
      targetLine: 'Line 2',
      bookingDate: '2026-12-12',
      targetDelivery: '2027-01-05',
      status: 'Pending DP',
      notes: 'Menunggu ACC sample warna navy & cream',
    },
  ],
  budgets: [],
  units: [
    { id: 'u-1', code: 'YRD', name: 'Yard', category: 'Kain & Bahan', conversionNote: '1 Yard = 0.9144 Meter', isActive: true },
    { id: 'u-2', code: 'MTR', name: 'Meter', category: 'Kain & Bahan', conversionNote: 'Satuan panjang kain standar', isActive: true },
    { id: 'u-3', code: 'KG', name: 'Kilogram', category: 'Kain & Bahan', conversionNote: 'Satuan berat kain rajut/kaos', isActive: true },
    { id: 'u-4', code: 'ROLL', name: 'Roll / Gulung', category: 'Kain & Bahan', conversionNote: '1 Roll ± 50 - 100 Yard', isActive: true },
    { id: 'u-5', code: 'PCS', name: 'Pieces (Pcs)', category: 'Produksi', conversionNote: 'Satuan satuan baju/komponen', isActive: true },
    { id: 'u-6', code: 'GRS', name: 'Gross', category: 'Aksesoris & Packing', conversionNote: '1 Gross = 144 Pcs (Kancing)', isActive: true },
    { id: 'u-7', code: 'CONE', name: 'Cone', category: 'Aksesoris & Packing', conversionNote: 'Benang jahit 3000 - 5000 yard', isActive: true },
    { id: 'u-8', code: 'PACK', name: 'Pack / Bungkus', category: 'Aksesoris & Packing', conversionNote: '1 Pack = 100 Lbr Polybag/Hangtag', isActive: true },
  ],
  accessories: [
    { id: 'acc-1', sku: 'ACC-KNC-01', name: 'Kancing Mutiara 12mm (Gamis)', category: 'Kancing', unit: 'GRS', stockQty: 42, minStock: 15, unitPrice: 35000, supplier: 'Toko Jaya Abadi Bandung' },
    { id: 'acc-2', sku: 'ACC-ZPR-01', name: 'Resleting Jepang YKK 50cm Hitam', category: 'Resleting', unit: 'PCS', stockQty: 320, minStock: 100, unitPrice: 4500, supplier: 'YKK Distributor Resmi' },
    { id: 'acc-3', sku: 'ACC-BNG-01', name: 'Benang Jahit Astra 5000Y Putih', category: 'Benang', unit: 'CONE', stockQty: 85, minStock: 30, unitPrice: 16500, supplier: 'CV Benang Prima' },
    { id: 'acc-4', sku: 'ACC-LBL-01', name: 'Label Woven Brand ALHIJAZ', category: 'Label & Hangtag', unit: 'PCS', stockQty: 1400, minStock: 500, unitPrice: 850, supplier: 'Percetakan Label Mandiri' },
    { id: 'acc-5', sku: 'ACC-PLB-01', name: 'Polybag OPP Seal 30x40cm', category: 'Packing', unit: 'PACK', stockQty: 12, minStock: 20, unitPrice: 28000, supplier: 'Plastik Makmur Jaya' },
  ],
  accessoryOrders: [
    {
      id: 'apo-1',
      poNumber: 'PO-ACC-202612-01',
      spkNumber: 'SPK-AHG-202611-001',
      accessoryName: 'Kancing Mutiara 12mm (Gamis)',
      supplier: 'Toko Jaya Abadi Bandung',
      qty: 20,
      unit: 'GRS',
      unitPrice: 35000,
      orderDate: '2026-12-10',
      etaDate: '2026-12-14',
      status: 'Ordered',
    },
    {
      id: 'apo-2',
      poNumber: 'PO-ACC-202612-02',
      spkNumber: 'RESTOK-GUDANG',
      accessoryName: 'Polybag OPP Seal 30x40cm',
      supplier: 'Plastik Makmur Jaya',
      qty: 30,
      unit: 'PACK',
      unitPrice: 28000,
      orderDate: '2026-12-11',
      etaDate: '2026-12-13',
      status: 'Received',
    },
  ],
  updatedAt: '2026-12-12T02:00:00.000Z',
};
