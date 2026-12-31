import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { 
  initialOrders, 
  initialInventory, 
  initialTransactions, 
  initialEmployees, 
  MockOrder 
} from './mockData';
import { generateUniqueSpkCode, generateSpkNumber, getNextSpkSequence } from './utils';
import { ArmeyOfficialEmployee, INITIAL_OFFICIAL_EMPLOYEES } from './officialEmployeesData';
import { hashPassword, isPasswordHashed } from './passwordHash';

import { ResellerApplicationData, MemberApplicationData, ResellerPriceProposal } from './memberResellerHelpers';
import { ProductHppConfig, DEFAULT_HPP_CONFIGS } from './hppService';
import { DEFAULT_PRODUCT_TYPES, DEFAULT_FABRIC_OPTIONS } from './catalogService';
import { OFFICIAL_MASTER_PRODUCT_NAMES } from './masterProductsCatalog';
import { OFFICIAL_MASTER_MATERIAL_NAMES } from './masterMaterialsCatalog';
import { broadcastRealtimeUpdate } from './realtimeHub';
import { syncStateToPostgres } from './postgresSync';
import { deduplicateTransactionsList, extractImageSignature, normalizeExpenseText } from './orderFinanceReconciler';
import { cleanupCompletedOrderPhotos } from './completedOrderPhotoCleanup';
import {
  GarmentSopStatePayload,
  INITIAL_GARMENT_SOP_DATA,
  OperationsSyncPayload,
  INITIAL_OPERATIONS_DATA,
} from './garmentSopTypes';

// Lokasi file database lokal persisten khusus AL HIJAZ ERP
const DATA_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'alhijaz_erp_database.json');
const LEGACY_DB_FILE = path.join(DATA_DIR, 'armey_erp_database.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
let lastBackupTime = 0;

export const RELAY_STAGE_ORDER_MAP: Record<string, number> = {
  WAITING_DP: 0,
  WAITING_DESIGN: 1,
  WAITING_APPROVAL: 2,
  WAITING_PURCHASING: 3,
  CUTTING: 4,
  APPLICATION: 5,
  SEWING: 6,
  QC_PACKING: 7,
  WAITING_FINAL_PAYMENT: 8,
  WAITING_SHIPPING: 9,
  COMPLETED: 10,
};

export interface ChatMessageRecord {
  id: string;
  channel: 'all' | 'production' | 'marketing_design' | 'finance_hrd';
  senderRole: string;
  senderName: string;
  clientSenderId?: string;
  text: string;
  spkMention?: string;
  timestamp: string;
  mediaType?: 'image' | 'video' | 'audio';
  mediaUrl?: string;
  mediaName?: string;
  reactions?: Record<string, string[]>;
  createdAt: number;
}

export interface HtTransmissionRecord {
  id: string;
  senderRole: string;
  senderName: string;
  clientSenderId?: string;
  channelId: string;
  channelName: string;
  timestamp: string;
  durationSeconds: number;
  audioData?: string;
  transcriptText?: string;
  createdAt: number;
}

export interface PresenceRecord {
  role: string;
  lastSeen: number;
  employeeName?: string;
  isOnline: boolean;
}

export interface PasswordRequestRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  division: string;
  username: string;
  passwordHint?: string;
  requestedAt: number;
  status: 'PENDING' | 'RESOLVED';
  resolvedAt?: number;
  message?: string;
}

export interface ManualCustomerRecord {
  id: string;
  name: string;
  phone: string;
  organization?: string;
  address?: string;
  notes?: string;
  createdAt?: string;
}

export interface DatabaseState {
  orders: MockOrder[];
  transactions: any[];
  inventory: any[];
  employees: any[];
  officialEmployees?: ArmeyOfficialEmployee[];
  passwordRequests?: PasswordRequestRecord[];
  attendances: any[];
  resellerApplications: ResellerApplicationData[];
  memberApplications: MemberApplicationData[];
  resellerPriceProposals?: ResellerPriceProposal[];
  chatMessages: ChatMessageRecord[];
  htTransmissions: HtTransmissionRecord[];
  presence: Record<string, PresenceRecord>;
  whatsappGatewayConfig: {
    provider: 'FONNTE' | 'WAHA' | 'CUSTOM';
    apiKey: string;
    endpointUrl: string;
    senderNumber: string;
    autoSendOnRelay: boolean;
    autoSendOnNewOrder: boolean;
  };
  deletedOrderIds?: string[];
  deletedTransactionIds?: string[];
  customers?: ManualCustomerRecord[];
  catalogCustomImages?: Record<string, string>;
  geminiApiKey?: string;
  hppConfigs?: ProductHppConfig[];
  catalogProductTypes?: string[];
  catalogFabricOptions?: string[];
  catalogCustomDetails?: Record<string, any>;
  catalogCustomPrices?: Record<string, string>;
  masterDataArchitecture?: any;
  overtimeRequests?: any[];
  reimburseRequests?: any[];
  kasbonRequests?: any[];
  fixedAssets?: any[];
  vendorPayables?: any[];
  systemSettings?: any;
  sponsorshipProposals?: any[];
  contentPlannerItems?: any[];
  instagramConfig?: {
    connected: boolean;
    username: string;
    accountId?: string;
    accessToken?: string;
    lastSyncTime?: string;
    autoSyncEnabled?: boolean;
    syncIntervalMinutes?: number;
  };
  fieldLocations?: any[];
  marketingLeads?: any[];
  productionWorkstations?: any[];
  deletedWorkstationIds?: string[];
  productionJobAllocations?: any[];
  deletedAllocationIds?: string[];
  boronganWorkRecords?: any[];
  deletedBoronganIds?: string[];
  garmentSopData?: GarmentSopStatePayload;
  operationsData?: OperationsSyncPayload;
  version?: number;
}

const DEFAULT_STATE: DatabaseState = {
  orders: initialOrders,
  transactions: initialTransactions,
  inventory: initialInventory,
  employees: INITIAL_OFFICIAL_EMPLOYEES,
  officialEmployees: INITIAL_OFFICIAL_EMPLOYEES,
  passwordRequests: [],
  attendances: [],
  resellerApplications: [],
  memberApplications: [],
  resellerPriceProposals: [],
  chatMessages: [],
  htTransmissions: [],
  presence: {},
  deletedOrderIds: [],
  contentPlannerItems: [],
  instagramConfig: {
    connected: false,
    username: 'alhijazgarment',
    accountId: '',
    accessToken: '',
    lastSyncTime: '',
    autoSyncEnabled: true,
    syncIntervalMinutes: 60,
  },
  fieldLocations: [],
  marketingLeads: [],
  deletedTransactionIds: [],
  customers: [],
  hppConfigs: DEFAULT_HPP_CONFIGS,
  catalogProductTypes: DEFAULT_PRODUCT_TYPES,
  catalogFabricOptions: DEFAULT_FABRIC_OPTIONS,
  catalogCustomDetails: {},
  catalogCustomPrices: {},
  masterDataArchitecture: null,
  overtimeRequests: [],
  reimburseRequests: [],
  kasbonRequests: [],
  fixedAssets: [],
  vendorPayables: [],
  productionWorkstations: [],
  deletedWorkstationIds: [],
  productionJobAllocations: [],
  deletedAllocationIds: [],
  boronganWorkRecords: [],
  deletedBoronganIds: [],
  garmentSopData: INITIAL_GARMENT_SOP_DATA,
  operationsData: INITIAL_OPERATIONS_DATA,
  whatsappGatewayConfig: {
    provider: 'FONNTE',
    apiKey: 'ARMEY_DEV_KEY_FONNTE_888',
    endpointUrl: 'https://api.fonnte.com/send',
    senderNumber: '081299887766',
    autoSendOnRelay: true,
    autoSendOnNewOrder: true,
  }
};

/**
 * Bersihkan format array deletedOrderIds
 */
function sanitizeDeletedIds(list: any): string[] {
  if (!Array.isArray(list)) return [];
  return list.map((id) => String(id).toLowerCase().trim()).filter(Boolean);
}

// In-memory state cache untuk akses 0ms ultra-cepat tanpa disk bottleneck
const globalForDb = globalThis as unknown as {
  __armey_memory_db?: DatabaseState;
  __armey_last_mtime?: number;
  __armey_presence?: Record<string, PresenceRecord>;
};

/**
 * Membaca data state database dari file disk dengan cache memori instan
 */
export function getDb(): DatabaseState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      if (fs.existsSync(LEGACY_DB_FILE)) {
        fs.copyFileSync(LEGACY_DB_FILE, DB_FILE);
      } else {
        fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_STATE), 'utf-8');
        globalForDb.__armey_memory_db = DEFAULT_STATE;
        try { globalForDb.__armey_last_mtime = fs.statSync(DB_FILE).mtimeMs; } catch {}
        return DEFAULT_STATE;
      }
    }

    const stat = fs.statSync(DB_FILE);
    if (globalForDb.__armey_memory_db && globalForDb.__armey_last_mtime === stat.mtimeMs) {
      return globalForDb.__armey_memory_db;
    }

    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw);

    const rawOrders = Array.isArray(parsed.orders) ? parsed.orders : [];
    const delList = sanitizeDeletedIds(parsed.deletedOrderIds);
    const delSet = new Set(delList.map((d: string) => String(d).toLowerCase().trim()));
    
    // Pastikan ord-1791452212439 a.n. Mr Dedi Cobuzer terhapus permanen
    delSet.add('ord-1791452212439');

    // Filter HANYA order yang benar-benar cocok exact ID atau exact SPK (TIDAK fuzzy/substring agar tidak menghilangkan order valid)
    const cleanRawOrders = rawOrders.filter((o: MockOrder) => {
      if ((o as any).isDeleted === true) return false;
      const oId = (o.id || '').toLowerCase().trim();
      const oSpk = (o.spkNumber || '').toLowerCase().trim();
      const cName = (o.customerName || '').toLowerCase().trim();

      if (delSet.has(oId) || (oSpk && delSet.has(oSpk))) return false;
      if (cName.includes('dedi cobuzer')) return false;
      return true;
    });

    const WORKSHOP_STAGES_BEYOND_DESIGN = [
      'WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 
      'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'
    ];

    const allDbOrders = cleanRawOrders.map((o: MockOrder) => {
      const isPastDesign = WORKSHOP_STAGES_BEYOND_DESIGN.includes(o.productionStatus);
      const isAcc = Boolean(o.isCustomerAcc || o.spkApprovalStatus === 'APPROVED' || o.spkApprovedAt || isPastDesign);
      const isRevision = o.designStatus === 'REVISION' || o.spkApprovalStatus === 'REVISION_REQUESTED';

      if (isAcc && !isRevision) {
        let notice = o.currentDepartmentNotice || '';
        if (/menunggu.*acc|belum.*acc|konfirmasi acc|siap dikirimkan.*acc|terkunci.*acc/i.test(notice)) {
          if (o.productionStatus === 'WAITING_PURCHASING') {
            notice = '✅ SPK & Desain telah di-ACC resmi. Pesanan masuk antrean Tim Purchasing & Bahan.';
          } else if (o.productionStatus === 'CUTTING') {
            notice = '✂️ Bahan kain siap dihamparkan dan dipotong di Meja Cutting Workshop.';
          } else if (o.productionStatus === 'APPLICATION') {
            notice = '🎨 Proses cetak grafis sablon / bordir pakaian sedang dikerjakan.';
          } else if (o.productionStatus === 'SEWING') {
            notice = '🧵 Pengerjaan jahit rakit potongan pakaian sedang berlangsung.';
          } else if (o.productionStatus === 'QC_PACKING') {
            notice = '🔍 Quality control & packaging akhir produk.';
          } else {
            notice = '✅ SPK & Desain telah di-ACC resmi. Pesanan dalam proses produksi bengkel AL HIJAZ.';
          }
        }
        return {
          ...o,
          isCustomerAcc: true,
          spkApprovalStatus: 'APPROVED' as const,
          designStatus: o.designStatus !== 'REVISION' ? 'APPROVED' as const : o.designStatus,
          currentDepartmentNotice: notice,
        };
      }
      return o;
    });

    const loadedState: DatabaseState = {
      ...DEFAULT_STATE,
      ...parsed,
      version: parsed.version || Date.now(),
      orders: allDbOrders,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      inventory: Array.isArray(parsed.inventory)
        ? parsed.inventory.filter((i: any) => !i.id?.startsWith('inv-') || i.isReal)
        : [],
      officialEmployees: Array.isArray(parsed.officialEmployees) && parsed.officialEmployees.length > 0 
        ? parsed.officialEmployees 
        : (Array.isArray(parsed.employees) && parsed.employees.length > 0 ? parsed.employees : INITIAL_OFFICIAL_EMPLOYEES),
      passwordRequests: Array.isArray(parsed.passwordRequests) ? parsed.passwordRequests : [],
      attendances: Array.isArray(parsed.attendances) ? parsed.attendances : [],
      resellerApplications: Array.isArray(parsed.resellerApplications) ? parsed.resellerApplications : [],
      memberApplications: Array.isArray(parsed.memberApplications) ? parsed.memberApplications : [],
      resellerPriceProposals: Array.isArray(parsed.resellerPriceProposals) ? parsed.resellerPriceProposals : [],
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
      htTransmissions: Array.isArray(parsed.htTransmissions) ? parsed.htTransmissions : [],
      presence: parsed.presence || {},
      deletedOrderIds: sanitizeDeletedIds(parsed.deletedOrderIds),
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      hppConfigs: Array.isArray(parsed.hppConfigs) && parsed.hppConfigs.length > 0 ? parsed.hppConfigs : DEFAULT_HPP_CONFIGS,
      catalogProductTypes: (() => {
        if (!Array.isArray(parsed.catalogProductTypes) || parsed.catalogProductTypes.length === 0) {
          return DEFAULT_PRODUCT_TYPES;
        }
        const filtered = parsed.catalogProductTypes.filter((p: string) => {
          if (!p || typeof p !== 'string') return false;
          if (p === 'Opsi Sendiri') return true;
          return OFFICIAL_MASTER_PRODUCT_NAMES.has(p.toLowerCase().trim());
        });
        return filtered.length > 0 ? filtered : DEFAULT_PRODUCT_TYPES;
      })(),
      catalogFabricOptions: (() => {
        if (!Array.isArray(parsed.catalogFabricOptions) || parsed.catalogFabricOptions.length === 0) {
          return DEFAULT_FABRIC_OPTIONS;
        }
        const filtered = parsed.catalogFabricOptions.filter((f: string) => {
          if (!f || typeof f !== 'string') return false;
          if (f === 'Opsi Bahan Sendiri') return true;
          return OFFICIAL_MASTER_MATERIAL_NAMES.has(f.toLowerCase().trim());
        });
        return filtered.length > 0 ? filtered : DEFAULT_FABRIC_OPTIONS;
      })(),
      catalogCustomDetails: parsed.catalogCustomDetails && typeof parsed.catalogCustomDetails === 'object' ? parsed.catalogCustomDetails : {},
      catalogCustomPrices: parsed.catalogCustomPrices && typeof parsed.catalogCustomPrices === 'object' ? parsed.catalogCustomPrices : {},
      overtimeRequests: Array.isArray(parsed.overtimeRequests) ? parsed.overtimeRequests : [],
      reimburseRequests: Array.isArray(parsed.reimburseRequests) ? parsed.reimburseRequests : [],
      kasbonRequests: Array.isArray(parsed.kasbonRequests) ? parsed.kasbonRequests : [],
      fixedAssets: Array.isArray(parsed.fixedAssets) ? parsed.fixedAssets : [],
      vendorPayables: Array.isArray(parsed.vendorPayables) ? parsed.vendorPayables : [],
      productionWorkstations: Array.isArray(parsed.productionWorkstations) ? parsed.productionWorkstations : [],
      deletedWorkstationIds: Array.isArray(parsed.deletedWorkstationIds) ? parsed.deletedWorkstationIds : [],
      productionJobAllocations: Array.isArray(parsed.productionJobAllocations) ? parsed.productionJobAllocations : [],
      deletedAllocationIds: Array.isArray(parsed.deletedAllocationIds) ? parsed.deletedAllocationIds : [],
      boronganWorkRecords: Array.isArray(parsed.boronganWorkRecords) ? parsed.boronganWorkRecords : [],
      deletedBoronganIds: Array.isArray(parsed.deletedBoronganIds) ? parsed.deletedBoronganIds : [],
      garmentSopData: parsed.garmentSopData && typeof parsed.garmentSopData === 'object'
        ? {
            ...INITIAL_GARMENT_SOP_DATA,
            ...parsed.garmentSopData,
            orders: Array.isArray(parsed.garmentSopData.orders) ? parsed.garmentSopData.orders : INITIAL_GARMENT_SOP_DATA.orders,
            samples: Array.isArray(parsed.garmentSopData.samples) ? parsed.garmentSopData.samples : INITIAL_GARMENT_SOP_DATA.samples,
            activities: Array.isArray(parsed.garmentSopData.activities) ? parsed.garmentSopData.activities : INITIAL_GARMENT_SOP_DATA.activities,
            praCuttingChecks: Array.isArray(parsed.garmentSopData.praCuttingChecks) ? parsed.garmentSopData.praCuttingChecks : INITIAL_GARMENT_SOP_DATA.praCuttingChecks,
            hourlyLogs: Array.isArray(parsed.garmentSopData.hourlyLogs) ? parsed.garmentSopData.hourlyLogs : INITIAL_GARMENT_SOP_DATA.hourlyLogs,
            qcPermaks: Array.isArray(parsed.garmentSopData.qcPermaks) ? parsed.garmentSopData.qcPermaks : INITIAL_GARMENT_SOP_DATA.qcPermaks,
            finishingPackings: Array.isArray(parsed.garmentSopData.finishingPackings) ? parsed.garmentSopData.finishingPackings : INITIAL_GARMENT_SOP_DATA.finishingPackings,
            massProductionDossiers:
              parsed.garmentSopData.massProductionDossiers && typeof parsed.garmentSopData.massProductionDossiers === 'object'
                ? parsed.garmentSopData.massProductionDossiers
                : {},
            cmtPrepFlows:
              parsed.garmentSopData.cmtPrepFlows && typeof parsed.garmentSopData.cmtPrepFlows === 'object'
                ? parsed.garmentSopData.cmtPrepFlows
                : {},
            commercialFixOrders:
              parsed.garmentSopData.commercialFixOrders && typeof parsed.garmentSopData.commercialFixOrders === 'object'
                ? parsed.garmentSopData.commercialFixOrders
                : {},
            buyerProfiles: Array.isArray(parsed.garmentSopData.buyerProfiles) ? parsed.garmentSopData.buyerProfiles : [],
            brandMasters: Array.isArray(parsed.garmentSopData.brandMasters) ? parsed.garmentSopData.brandMasters : [],
            supplierProfiles: Array.isArray(parsed.garmentSopData.supplierProfiles) ? parsed.garmentSopData.supplierProfiles : [],
            arMonitoringItems: Array.isArray(parsed.garmentSopData.arMonitoringItems) ? parsed.garmentSopData.arMonitoringItems : [],
            quotationItems: Array.isArray(parsed.garmentSopData.quotationItems) ? parsed.garmentSopData.quotationItems : [],
            styleMasters:
              parsed.garmentSopData.styleMasters && typeof parsed.garmentSopData.styleMasters === 'object'
                ? parsed.garmentSopData.styleMasters
                : {},
            technicalHppSheets: Array.isArray(parsed.garmentSopData.technicalHppSheets) ? parsed.garmentSopData.technicalHppSheets : [],
            updatedAt: parsed.garmentSopData.updatedAt || INITIAL_GARMENT_SOP_DATA.updatedAt,
          }
        : INITIAL_GARMENT_SOP_DATA,
      operationsData: parsed.operationsData && typeof parsed.operationsData === 'object'
        ? {
            bookings: Array.isArray(parsed.operationsData.bookings) ? parsed.operationsData.bookings : INITIAL_OPERATIONS_DATA.bookings,
            budgets: Array.isArray(parsed.operationsData.budgets) ? parsed.operationsData.budgets : INITIAL_OPERATIONS_DATA.budgets,
            units: Array.isArray(parsed.operationsData.units) && parsed.operationsData.units.length > 0 ? parsed.operationsData.units : INITIAL_OPERATIONS_DATA.units,
            accessories: Array.isArray(parsed.operationsData.accessories) && parsed.operationsData.accessories.length > 0 ? parsed.operationsData.accessories : INITIAL_OPERATIONS_DATA.accessories,
            accessoryOrders: Array.isArray(parsed.operationsData.accessoryOrders) ? parsed.operationsData.accessoryOrders : INITIAL_OPERATIONS_DATA.accessoryOrders,
            updatedAt: parsed.operationsData.updatedAt || INITIAL_OPERATIONS_DATA.updatedAt,
          }
        : INITIAL_OPERATIONS_DATA,
      whatsappGatewayConfig: {
        ...DEFAULT_STATE.whatsappGatewayConfig,
        ...(parsed.whatsappGatewayConfig || {})
      }
    };

    // Auto-Rekonsiliasi Dua Arah Otomatis saat database dimuat
    if (autoReconcileDatabaseState(loadedState)) {
      saveDb(loadedState);
    }

    globalForDb.__armey_memory_db = loadedState;
    globalForDb.__armey_last_mtime = stat.mtimeMs;

    return loadedState;
  } catch (error) {
    console.error('[DB] Gagal membaca file database, menggunakan state memori:', error);
    return globalForDb.__armey_memory_db || DEFAULT_STATE;
  }
}

/**
 * Membuat backup file database secara otomatis
 */
export function createBackupFile(): string | null {
  try {
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) return null;

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(BACKUP_DIR, `armey_backup_${timestamp}.json`);
    fs.copyFileSync(DB_FILE, backupPath);

    // Bersihkan file backup lama, pertahankan maksimal 10 file backup terbaru
    const files = fs.readdirSync(BACKUP_DIR)
      .filter((f) => f.startsWith('armey_backup_') && f.endsWith('.json'))
      .map((f) => ({
        name: f,
        fullPath: path.join(BACKUP_DIR, f),
        time: fs.statSync(path.join(BACKUP_DIR, f)).mtimeMs,
      }))
      .sort((a, b) => b.time - a.time);

    if (files.length > 10) {
      files.slice(10).forEach((f) => {
        try { fs.unlinkSync(f.fullPath); } catch {}
      });
    }

    return backupPath;
  } catch (err) {
    console.error('[DB] Gagal membuat backup otomatis:', err);
    return null;
  }
}

const CATALOG_IMAGES_FILE = path.join(DATA_DIR, 'catalog_images.json');

/**
 * Menyimpan data URL base64 ke file fisik di folder public/uploads,
 * dan mengembalikan URL publik singkat (misal /uploads/proofs/file.jpg).
 */
export function offloadBase64ToDisk(dataUrlOrPath: string, subfolder: string, prefix = 'media'): string {
  if (!dataUrlOrPath || typeof dataUrlOrPath !== 'string') return dataUrlOrPath;
  if (!dataUrlOrPath.startsWith('data:')) return dataUrlOrPath;

  try {
    const publicDir = path.join(process.cwd(), 'public');
    const uploadsDir = path.join(publicDir, 'uploads', subfolder);
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const matches = dataUrlOrPath.match(/^data:([A-Za-z0-9\-+/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) return dataUrlOrPath;

    const mimeType = matches[1];
    const base64Data = matches[2];

    let ext = 'jpg';
    if (mimeType.includes('png')) ext = 'png';
    else if (mimeType.includes('webp')) ext = 'webp';
    else if (mimeType.includes('jpeg') || mimeType.includes('jpg')) ext = 'jpg';
    else if (mimeType.includes('pdf')) ext = 'pdf';
    else if (mimeType.includes('audio') || mimeType.includes('webm')) ext = 'webm';

    const buffer = Buffer.from(base64Data, 'base64');
    const contentHash = crypto.createHash('md5').update(buffer).digest('hex').slice(0, 12);
    const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${cleanPrefix}_${contentHash}.${ext}`;
    const filePath = path.join(uploadsDir, fileName);

    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, buffer);
    }

    return `/uploads/${subfolder}/${fileName}`;
  } catch (err) {
    console.warn(`[DB Offload] Gagal menyimpan base64 ke disk (${subfolder}):`, err);
    return dataUrlOrPath;
  }
}

/**
 * Memindai seluruh data state dan mengonversi semua base64 image menjadi file disk
 * sehingga ukuran file database menyusut 98% dan RAM server menjadi sangat ringan.
 */
export function stripBase64FromState(state: DatabaseState): void {
  if (!state || typeof state !== 'object') return;

  // 1. Offload Media pada Seluruh Pesanan (Orders)
  if (Array.isArray(state.orders)) {
    state.orders.forEach((o) => {
      if (o.mockupUrl && o.mockupUrl.startsWith('data:')) {
        o.mockupUrl = offloadBase64ToDisk(o.mockupUrl, 'mockups', `mockup_${o.id || 'ord'}`);
      }
      if (o.ai3dRealisticMockupUrl && o.ai3dRealisticMockupUrl.startsWith('data:')) {
        o.ai3dRealisticMockupUrl = offloadBase64ToDisk(o.ai3dRealisticMockupUrl, 'mockups', `3d_${o.id || 'ord'}`);
      }

      // Foto Bukti Estafet & Pengerjaan (Proses satu sumber dan sinkronkan ke keduanya untuk cegah duplikasi)
      const rawPhotos = (Array.isArray(o.progressPhotos) && o.progressPhotos.length > 0)
        ? o.progressPhotos
        : (Array.isArray(o.productionPhotos) ? o.productionPhotos : []);

      if (rawPhotos.length > 0) {
        const offloaded = rawPhotos.map((p) => {
          if (p.photoUrl && p.photoUrl.startsWith('data:')) {
            return {
              ...p,
              photoUrl: offloadBase64ToDisk(p.photoUrl, 'proofs', `proof_${p.stage || 'st'}_${o.id || 'ord'}`),
            };
          }
          return p;
        });

        // Deduplikasi cerdas per stage agar database tidak menggelembung
        const cleanPhotos: typeof offloaded = [];
        const seenUrls = new Set<string>();
        const seenDesignItems = new Set<string>();
        const seenStageCaptions = new Set<string>();

        offloaded.forEach((p) => {
          const url = (p.photoUrl || '').trim();
          if (!url || seenUrls.has(url)) return;

          const stage = p.stage || 'WAITING_DP';
          if (stage === 'WAITING_DESIGN') {
            const match = (p.caption || '').match(/Item #?(\d+)/i);
            const itemKey = match ? `item_${match[1]}` : 'single_mockup';
            if (seenDesignItems.has(itemKey)) return;
            seenDesignItems.add(itemKey);
          } else {
            const normCaption = (p.caption || '')
              .replace(/\(Dokumentasi \d+\/\d+\)/g, '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase();
            const capKey = `${stage}::${normCaption}`;
            if (normCaption && seenStageCaptions.has(capKey)) return;
            if (normCaption) seenStageCaptions.add(capKey);
          }

          seenUrls.add(url);
          cleanPhotos.push({ ...p, photoUrl: url });
        });

        o.progressPhotos = cleanPhotos;
        o.productionPhotos = cleanPhotos;
      }

      // Logo Penempatan Desain
      if (o.designPlacements && typeof o.designPlacements === 'object') {
        for (const key of Object.keys(o.designPlacements)) {
          const ditem = (o.designPlacements as any)[key];
          if (ditem && ditem.fileUrl && ditem.fileUrl.startsWith('data:')) {
            ditem.fileUrl = offloadBase64ToDisk(ditem.fileUrl, 'logos', `logo_${key}_${o.id || 'ord'}`);
          }
          if (ditem && ditem.productionFileUrl && ditem.productionFileUrl.startsWith('data:')) {
            ditem.productionFileUrl = offloadBase64ToDisk(ditem.productionFileUrl, 'designs', `prodfile_${key}_${o.id || 'ord'}`);
          }
        }
      }

      if ((o as any).mockupDesign && typeof (o as any).mockupDesign === 'string' && (o as any).mockupDesign.startsWith('data:')) {
        (o as any).mockupDesign = offloadBase64ToDisk((o as any).mockupDesign, 'mockups', `mockup_design_${o.id || 'ord'}`);
      }

      // Multi-Items Sub-Produk
      if (Array.isArray(o.items)) {
        o.items.forEach((it) => {
          if (it.mockupUrl && it.mockupUrl.startsWith('data:')) {
            it.mockupUrl = offloadBase64ToDisk(it.mockupUrl, 'mockups', `item_mockup_${it.id || 'it'}`);
          }
          if ((it as any).mockupDesign && typeof (it as any).mockupDesign === 'string' && (it as any).mockupDesign.startsWith('data:')) {
            (it as any).mockupDesign = offloadBase64ToDisk((it as any).mockupDesign, 'mockups', `item_mockup_design_${it.id || 'it'}`);
          }
          if (it.designPlacements && typeof it.designPlacements === 'object') {
            for (const key of Object.keys(it.designPlacements)) {
              const ditem = (it.designPlacements as any)[key];
              if (ditem && ditem.fileUrl && ditem.fileUrl.startsWith('data:')) {
                ditem.fileUrl = offloadBase64ToDisk(ditem.fileUrl, 'logos', `item_logo_${key}_${it.id || 'it'}`);
              }
              if (ditem && ditem.productionFileUrl && ditem.productionFileUrl.startsWith('data:')) {
                ditem.productionFileUrl = offloadBase64ToDisk(ditem.productionFileUrl, 'designs', `item_prodfile_${key}_${it.id || 'it'}`);
              }
            }
          }
        });
      }
    });
  }

  // 2. Offload Media Karyawan (Avatar & Enrolled Face Recognition)
  const processEmployees = (empList: any[]) => {
    if (Array.isArray(empList)) {
      empList.forEach((emp) => {
        if (emp.avatar && typeof emp.avatar === 'string' && emp.avatar.startsWith('data:')) {
          emp.avatar = offloadBase64ToDisk(emp.avatar, 'attendance', `emp_avatar_${emp.id || 'emp'}`);
        }
        if (emp.enrolledFaceUrl && typeof emp.enrolledFaceUrl === 'string' && emp.enrolledFaceUrl.startsWith('data:')) {
          emp.enrolledFaceUrl = offloadBase64ToDisk(emp.enrolledFaceUrl, 'attendance', `face_${emp.id || 'emp'}`);
        }
      });
    }
  };
  processEmployees(state.employees);
  processEmployees(state.officialEmployees || []);

  // 3. Offload Media Selfie Absensi Wajah (Attendance)
  if (Array.isArray(state.attendances)) {
    state.attendances.forEach((att) => {
      if (att.photo && typeof att.photo === 'string' && att.photo.startsWith('data:')) {
        att.photo = offloadBase64ToDisk(att.photo, 'attendance', `att_${att.employeeId || 'emp'}_${att.id || Date.now()}`);
      }
    });
  }

  // 4. Offload Media Chat Antar-Divisi
  if (Array.isArray(state.chatMessages)) {
    state.chatMessages.forEach((m) => {
      if (m.mediaUrl && typeof m.mediaUrl === 'string' && m.mediaUrl.startsWith('data:')) {
        m.mediaUrl = offloadBase64ToDisk(m.mediaUrl, 'chat', `chat_${m.id || Date.now()}`);
      }
    });
  }

  // 5. Offload Media Walkie-Talkie (HT Audio)
  if (Array.isArray(state.htTransmissions)) {
    state.htTransmissions.forEach((ht: any) => {
      if (ht.audioUrl && typeof ht.audioUrl === 'string' && ht.audioUrl.startsWith('data:')) {
        ht.audioUrl = offloadBase64ToDisk(ht.audioUrl, 'walkie-talkie', `ht_${ht.id || Date.now()}`);
      }
    });
  }

  // 6. Offload Media Katalog Kain & Produk
  if (state.catalogCustomImages && typeof state.catalogCustomImages === 'object') {
    for (const key of Object.keys(state.catalogCustomImages)) {
      const val = state.catalogCustomImages[key];
      if (val && typeof val === 'string' && val.startsWith('data:')) {
        state.catalogCustomImages[key] = offloadBase64ToDisk(val, 'catalog', `cat_${key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 20)}`);
      }
    }
  }

  // 7. Offload Media Bukti Transaksi Keuangan (Nota Fisik, Kwitansi, Struk Transfer DP / Pelunasan)
  if (Array.isArray(state.transactions)) {
    state.transactions.forEach((tx: any) => {
      ['receiptUrl', 'receiptPhotoUrl', 'proofUrl', 'attachmentUrl', 'attachment_url'].forEach((field) => {
        if (tx[field] && typeof tx[field] === 'string' && tx[field].startsWith('data:')) {
          tx[field] = offloadBase64ToDisk(tx[field], 'receipts', `receipt_${tx.id || 'tx'}`);
        }
      });
    });
  }

  // 7b. Offload Media Bukti Belanja & Foto Gudang (Inventory)
  if (Array.isArray(state.inventory)) {
    state.inventory.forEach((inv: any) => {
      ['receiptPhotoUrl', 'photoUrl'].forEach((field) => {
        if (inv[field] && typeof inv[field] === 'string' && inv[field].startsWith('data:')) {
          inv[field] = offloadBase64ToDisk(inv[field], 'receipts', `inv_receipt_${inv.id || 'inv'}`);
        }
      });
    });
  }

  // 7c. Offload Media Reseller & Member (KTP & Identitas)
  if (Array.isArray(state.resellerApplications)) {
    state.resellerApplications.forEach((r: any) => {
      ['ktpPhotoUrl', 'identityPhotoUrl'].forEach((field) => {
        if (r[field] && typeof r[field] === 'string' && r[field].startsWith('data:')) {
          r[field] = offloadBase64ToDisk(r[field], 'resellers', `reseller_${r.id || 'res'}_${field}`);
        }
      });
    });
  }

  // 8. Offload Bukti Nota Fisik Reimburse Karyawan
  if (Array.isArray(state.reimburseRequests)) {
    state.reimburseRequests.forEach((r: any) => {
      if (r.receiptPhotoUrl && typeof r.receiptPhotoUrl === 'string' && r.receiptPhotoUrl.startsWith('data:')) {
        r.receiptPhotoUrl = offloadBase64ToDisk(r.receiptPhotoUrl, 'proofs', `receipt_rmb_${r.id || Date.now()}`);
      }
    });
  }
}

// Debounce timers & throttling state for saveDb (Mencegah disk saturation & SSE storms)
let saveDebounceTimer: NodeJS.Timeout | null = null;
let lastDiskWriteTime = 0;
let lastSSEBroadcastTime = 0;
let sseBroadcastTimer: NodeJS.Timeout | null = null;
let pendingBroadcastPayload: any = null;

function broadcastThrottled(payload: any) {
  pendingBroadcastPayload = payload;
  const now = Date.now();
  if (now - lastSSEBroadcastTime >= 3000) {
    lastSSEBroadcastTime = now;
    if (sseBroadcastTimer) {
      clearTimeout(sseBroadcastTimer);
      sseBroadcastTimer = null;
    }
    try {
      broadcastRealtimeUpdate(payload);
    } catch (err) {
      console.warn('[DB] Gagal broadcast SSE:', err);
    }
  } else if (!sseBroadcastTimer) {
    const delay = Math.max(100, 3000 - (now - lastSSEBroadcastTime));
    sseBroadcastTimer = setTimeout(() => {
      sseBroadcastTimer = null;
      lastSSEBroadcastTime = Date.now();
      if (pendingBroadcastPayload) {
        try {
          broadcastRealtimeUpdate(pendingBroadcastPayload);
        } catch (err) {
          console.warn('[DB] Gagal broadcast SSE throttled:', err);
        }
      }
    }, delay);
  }
}

export function flushDbToDisk(): void {
  const state = globalForDb.__armey_memory_db;
  if (!state) return;
  try {
    const stateToSave = { ...state };
    if (stateToSave.catalogCustomImages && Object.keys(stateToSave.catalogCustomImages).length > 0) {
      try {
        fs.writeFileSync(CATALOG_IMAGES_FILE, JSON.stringify(stateToSave.catalogCustomImages), 'utf-8');
      } catch (catErr) {
        console.warn('[DB] Gagal simpan catalog_images.json:', catErr);
      }
      delete stateToSave.catalogCustomImages;
    }

    const jsonString = JSON.stringify(stateToSave);
    const tempFile = path.join(DATA_DIR, `armey_erp_database.tmp.${Date.now()}`);
    fs.writeFileSync(tempFile, jsonString, 'utf-8');
    fs.renameSync(tempFile, DB_FILE);

    try {
      globalForDb.__armey_last_mtime = fs.statSync(DB_FILE).mtimeMs;
    } catch {}
    lastDiskWriteTime = Date.now();

    // Background PostgreSQL sync
    try {
      syncStateToPostgres(stateToSave).catch((pgErr) => {
        console.warn('[DB] Background sync ke PostgreSQL gagal:', pgErr);
      });
    } catch (pgSyncErr) {
      console.warn('[DB] Inisiasi sync PostgreSQL error:', pgSyncErr);
    }

    // Auto-backup setiap 30 menit
    const now = Date.now();
    if (now - lastBackupTime > 30 * 60 * 1000) {
      lastBackupTime = now;
      createBackupFile();
    }
  } catch (error) {
    console.error('[DB] Gagal flushDbToDisk:', error);
  }
}

/**
 * Menyimpan data state database ke file disk secara aman (Atomic Write) & Auto-Backup
 */
export function saveDb(state: DatabaseState): void {
  try {
    // 0. Otomatis pisahkan file base64 ke disk fisik agar file database tetap ultra-ringan (~150 KB)
    stripBase64FromState(state);

    // 1. Perbarui versi DB secara global untuk realtime sync lintas device
    state.version = Date.now();
    globalForDb.__armey_memory_db = state;

    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    // Pastikan ID dan SPK pesanan aktif tidak pernah tercatat di deletedOrderIds
    if (Array.isArray(state.orders) && Array.isArray(state.deletedOrderIds)) {
      const activeIds = new Set(state.orders.map((o) => (o.id || '').toLowerCase().trim()).filter(Boolean));
      const activeSpks = new Set(state.orders.map((o) => (o.spkNumber || '').toLowerCase().trim()).filter(Boolean));
      state.deletedOrderIds = state.deletedOrderIds.filter((del) => {
        const d = String(del).toLowerCase().trim();
        return !activeIds.has(d) && !activeSpks.has(d);
      });
    }

    // Pastikan ID transaksi aktif tidak pernah tercatat di deletedTransactionIds
    if (Array.isArray(state.transactions) && Array.isArray(state.deletedTransactionIds)) {
      const activeTxIds = new Set(state.transactions.map((t: any) => String(t.id || '').trim()).filter(Boolean));
      state.deletedTransactionIds = state.deletedTransactionIds.filter((del) => !activeTxIds.has(String(del).trim()));
    }

    // 2. Pastikan disk JSON tersinkronisasi secara langsung agar mtime & cache selalu konsisten
    if (saveDebounceTimer) {
      clearTimeout(saveDebounceTimer);
      saveDebounceTimer = null;
    }
    flushDbToDisk();

    // 3. Broadcast realtime update setelah disk & memori sama-sama konsisten
    broadcastThrottled({
      type: 'DB_MUTATED',
      version: state.version,
      orderCount: state.orders?.length || 0,
      txCount: state.transactions?.length || 0,
    });
  } catch (error) {
    console.error('[DB] Gagal menyimpan file database ke disk:', error);
  }
}

/**
 * Ambil isi JSON database lengkap untuk keperluan download backup
 */
export function getDatabaseBackupJson(): string {
  try {
    if (!fs.existsSync(DB_FILE)) {
      return JSON.stringify(DEFAULT_STATE, null, 2);
    }
    return fs.readFileSync(DB_FILE, 'utf-8');
  } catch {
    return JSON.stringify(DEFAULT_STATE, null, 2);
  }
}

/**
 * Pulihkan database dari file backup JSON
 */
export function restoreDatabaseFromJson(jsonString: string): boolean {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object') return false;
    
    // Validasi struktur dasar
    if (!Array.isArray(parsed.orders) && !Array.isArray(parsed.transactions)) {
      return false;
    }

    // Buat backup penyelamat sebelum overwrite
    createBackupFile();

    saveDb({
      ...DEFAULT_STATE,
      ...parsed,
    });
    return true;
  } catch (err) {
    console.error('[DB] Gagal me-restore database:', err);
    return false;
  }
}

// ==========================================
// ORDER OPERATIONS
// ==========================================
export function getOrders(): MockOrder[] {
  const db = getDb();
  if (autoReconcileDatabaseState(db)) {
    saveDb(db);
  }
  return db.orders;
}

export function getOrderById(id: string): MockOrder | undefined {
  if (!id) return undefined;
  const db = getDb();
  const clean = id.trim().toLowerCase();
  const cleanNorm = clean.replace(/[^a-z0-9]/g, '');
  const cleanDigits = clean.replace(/\D/g, '');

  if (Array.isArray(db.deletedOrderIds) && db.deletedOrderIds.length > 0) {
    const delSet = new Set(db.deletedOrderIds.map((s) => s.toLowerCase().trim()));
    if (delSet.has(clean) || delSet.has(cleanNorm)) {
      return undefined;
    }
  }

  const matchesOrder = (o: MockOrder) => {
    const oIdNorm = (o.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const spkNorm = (o.spkNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const quotNorm = (o.quotationNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const phoneDigits = (o.customerPhone || '').replace(/\D/g, '');
    const isPhoneMatch = cleanDigits.length >= 5 && (phoneDigits.includes(cleanDigits) || cleanDigits.includes(phoneDigits));
    const isCustomerNameMatch = clean.length >= 4 && (o.customerName || '').toLowerCase().includes(clean);

    return (
      o.id.toLowerCase() === clean ||
      oIdNorm === cleanNorm ||
      (o.spkNumber && o.spkNumber.toLowerCase() === clean) ||
      spkNorm === cleanNorm ||
      (cleanNorm.length >= 3 && spkNorm.endsWith(cleanNorm)) ||
      (o.quotationNumber && o.quotationNumber.toLowerCase() === clean) ||
      quotNorm === cleanNorm ||
      isPhoneMatch ||
      isCustomerNameMatch
    );
  };

  const found = db.orders.find(matchesOrder);

  if (found) {
    // Sinkronkan stageTimestamps dengan foto bukti fisik yang diunggah tiap divisi
    const photos = found.progressPhotos || found.productionPhotos || [];
    if (photos.length > 0) {
      if (!found.stageTimestamps) found.stageTimestamps = {};
      photos.forEach((p) => {
        if (p.stage && p.timestamp) {
          found.stageTimestamps![p.stage] = p.timestamp;
        }
      });
    }
    return found;
  }

  return initialOrders.find(matchesOrder);
}

export function saveOrder(newOrder: MockOrder): MockOrder {
  const db = getDb();
  const oId = (newOrder.id || '').toLowerCase().trim();
  const oSpk = (newOrder.spkNumber || '').toLowerCase().trim();

  // Pastikan order yang baru disimpan ini tidak diblacklist oleh cache tombstone lama
  if (Array.isArray(db.deletedOrderIds) && db.deletedOrderIds.length > 0) {
    db.deletedOrderIds = db.deletedOrderIds.filter((del) => {
      const d = del.toLowerCase().trim();
      return d !== oId && d !== oSpk;
    });
  }

  // 1. Cek apakah ada order dengan ID yang sama persis
  const existingIdIdx = db.orders.findIndex((o) => o.id === newOrder.id);
  if (existingIdIdx >= 0) {
    db.orders[existingIdIdx] = { ...db.orders[existingIdIdx], ...newOrder };
    autoReconcileDatabaseState(db);
    saveDb(db);
    return db.orders[existingIdIdx];
  }

  // 2. Jika ID baru, pastikan SPK number tidak menabrak order lama yang berbeda ID
  let finalSpk = newOrder.spkNumber;
  const isSpkColliding = db.orders.some((o) => o.spkNumber === finalSpk && o.id !== newOrder.id);
  if (isSpkColliding || !finalSpk) {
    const nextSeq = getNextSpkSequence(db.orders);
    finalSpk = generateSpkNumber(nextSeq);
    newOrder.spkNumber = finalSpk;
  }

  // 3. Tambahkan pesanan baru ke daftar tanpa pernah menghilangkan data pesanan lama
  db.orders = [newOrder, ...db.orders];
  autoReconcileDatabaseState(db);
  saveDb(db);
  return newOrder;
}

export function updateOrder(id: string, updates: Partial<MockOrder>): MockOrder | null {
  const db = getDb();
  if (!id) return null;
  const clean = id.trim().toLowerCase();
  const cleanNorm = clean.replace(/[^a-z0-9]/g, '');

  let idx = db.orders.findIndex((o) => {
    const oIdNorm = (o.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const spkNorm = (o.spkNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const quotNorm = (o.quotationNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return (
      o.id === id || 
      o.spkNumber === id || 
      o.id.toLowerCase() === clean || 
      oIdNorm === cleanNorm || 
      spkNorm === cleanNorm ||
      (cleanNorm.length >= 3 && spkNorm.endsWith(cleanNorm)) ||
      (o.quotationNumber && o.quotationNumber.toLowerCase() === clean) ||
      quotNorm === cleanNorm
    );
  });

  if (idx === -1) {
    // 1. Cek di initialOrders jika ada
    const fromInitial = initialOrders.find((o) => {
      const oId = (o.id || '').trim().toLowerCase();
      const oIdNorm = oId.replace(/[^a-z0-9]/g, '');
      const spk = (o.spkNumber || '').trim().toLowerCase();
      const spkNorm = spk.replace(/[^a-z0-9]/g, '');
      return (
        o.id === id || 
        o.spkNumber === id || 
        oId === clean || 
        oIdNorm === cleanNorm || 
        spk === clean ||
        spkNorm === cleanNorm
      );
    });

    if (fromInitial) {
      const merged: MockOrder = {
        ...fromInitial,
        ...updates,
        id: fromInitial.id || id,
        progressPhotos: updates.progressPhotos || fromInitial.progressPhotos || [],
        productionPhotos: updates.productionPhotos || fromInitial.productionPhotos || [],
      };
      db.orders.unshift(merged);
      saveDb(db);
      return merged;
    }

    // 2. Buat record baru di db.orders agar foto dan perubahan tidak pernah hilang
    const baseOrder: MockOrder = {
      id: (updates as any).id || id,
      spkNumber: updates.spkNumber || id,
      customerName: updates.customerName || 'Konsumen Workshop',
      orderTitle: updates.orderTitle || 'Pesanan Custom',
      quantity: updates.quantity || 1,
      totalAmount: updates.totalAmount || 0,
      paidAmount: updates.paidAmount || 0,
      productionStatus: updates.productionStatus || 'WAITING_DP',
      createdAt: updates.createdAt || new Date().toISOString(),
      ...updates,
      progressPhotos: updates.progressPhotos || [],
      productionPhotos: updates.productionPhotos || [],
    } as MockOrder;
    db.orders.unshift(baseOrder);
    saveDb(db);
    return baseOrder;
  }

  const existingTimestamps = db.orders[idx].stageTimestamps || {};
  const mergedTimestamps = updates.stageTimestamps 
    ? { ...existingTimestamps, ...updates.stageTimestamps }
    : existingTimestamps;

  // SAFEGUARD MUTLAK (MONOTONIC FORWARD PROGRESSION):
  // Alur produksi bengkel bergerak maju searah. Cegah penurunan/regresi tahapan SPK
  // kecuali ada permintaan revisi resmi dari konsumen (REVISION_REQUESTED / REVISION).
  const WORKSHOP_STAGES_BEYOND_DESIGN = [
    'WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 
    'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'
  ];
  const existingOrder = db.orders[idx];
  const existingStageIdx = RELAY_STAGE_ORDER_MAP[existingOrder.productionStatus as string] ?? -1;
  const newStageIdx = updates.productionStatus ? (RELAY_STAGE_ORDER_MAP[updates.productionStatus as string] ?? -1) : -1;
  const isRevisionRequest = updates.spkApprovalStatus === 'REVISION_REQUESTED' || updates.designStatus === 'REVISION' || (updates as any).action === 'REVISION_SPK';

  if (updates.productionStatus && newStageIdx < existingStageIdx && !isRevisionRequest) {
    console.warn(`[Anti-Regression Guard] Mencegah kemunduran tahapan SPK ${existingOrder.spkNumber} dari ${existingOrder.productionStatus} (idx ${existingStageIdx}) ke ${updates.productionStatus} (idx ${newStageIdx})`);
    delete updates.productionStatus;
  }

  const isExistingBeyondDesign = WORKSHOP_STAGES_BEYOND_DESIGN.includes(existingOrder.productionStatus as any);
  const isUpdateBeyondDesign = updates.productionStatus && WORKSHOP_STAGES_BEYOND_DESIGN.includes(updates.productionStatus as any);

  const isAlreadyAcc = Boolean(
    existingOrder.isCustomerAcc || 
    existingOrder.spkApprovalStatus === 'APPROVED' || 
    existingOrder.spkApprovedAt ||
    isExistingBeyondDesign ||
    isUpdateBeyondDesign ||
    existingStageIdx >= 3
  );

  if (isAlreadyAcc && !isRevisionRequest) {
    if (updates.productionStatus === 'WAITING_APPROVAL' || updates.productionStatus === 'WAITING_DESIGN') {
      delete updates.productionStatus;
    }
    if ((updates.spkApprovalStatus as string) === 'WAITING_APPROVAL' || updates.spkApprovalStatus === 'PENDING') {
      delete updates.spkApprovalStatus;
    }
    if (updates.designStatus === 'WAITING_APPROVAL') {
      delete updates.designStatus;
    }
    if (updates.isCustomerAcc === false) {
      delete updates.isCustomerAcc;
    }
    // Pastikan status tetap terverifikasi ACC
    updates.isCustomerAcc = true;
    if (!updates.spkApprovalStatus) updates.spkApprovalStatus = 'APPROVED';
    if (!updates.designStatus || updates.designStatus !== 'REVISION') updates.designStatus = 'APPROVED';

    // Auto-Sanitasi Notice: Jika notice lama atau notice baru masih menyebutkan "menunggu ACC / belum di-ACC / konfirmasi ACC"
    const targetNotice = updates.currentDepartmentNotice !== undefined 
      ? updates.currentDepartmentNotice 
      : db.orders[idx].currentDepartmentNotice;
      
    if (targetNotice && /menunggu.*acc|belum.*acc|konfirmasi acc|siap dikirimkan.*acc|terkunci.*acc/i.test(targetNotice)) {
      const activeStage = updates.productionStatus || db.orders[idx].productionStatus;
      if (activeStage === 'WAITING_PURCHASING') {
        updates.currentDepartmentNotice = '✅ SPK & Desain telah di-ACC resmi. Pesanan masuk antrean Tim Purchasing & Bahan.';
      } else if (activeStage === 'CUTTING') {
        updates.currentDepartmentNotice = '✂️ Bahan kain siap dihamparkan dan dipotong di Meja Cutting Workshop.';
      } else if (activeStage === 'APPLICATION') {
        updates.currentDepartmentNotice = '🎨 Proses cetak grafis sablon / bordir pakaian sedang dikerjakan.';
      } else if (activeStage === 'SEWING') {
        updates.currentDepartmentNotice = '🧵 Pengerjaan jahit rakit potongan pakaian sedang berlangsung.';
      } else if (activeStage === 'QC_PACKING') {
        updates.currentDepartmentNotice = '🔍 Quality control & packaging akhir produk.';
      } else {
        updates.currentDepartmentNotice = '✅ SPK & Desain telah di-ACC resmi. Pesanan dalam proses produksi bengkel AL HIJAZ.';
      }
    }
  }

  const existingPhotos = (db.orders[idx].progressPhotos?.length ? db.orders[idx].progressPhotos : db.orders[idx].productionPhotos) || [];
  let mergedPhotos = existingPhotos;
  if (Array.isArray(updates.progressPhotos)) {
    if ((updates as any).replacePhotos === true || (updates as any).directReplacePhotos === true) {
      mergedPhotos = updates.progressPhotos;
    } else if (updates.progressPhotos.length > 0) {
      const updatedStages = new Set(updates.progressPhotos.map((p) => p.stage));
      const preserved = existingPhotos.filter((p) => !updatedStages.has(p.stage));
      mergedPhotos = [...updates.progressPhotos, ...preserved];
    } else {
      // PERLINDUNGAN MUTLAK: Jangan pernah menimpa foto yang sudah ada dengan array kosong []
      // kecuali secara eksplisit ada flag replacePhotos!
      mergedPhotos = existingPhotos;
    }
  } else if (Array.isArray(updates.productionPhotos)) {
    if ((updates as any).replacePhotos === true || (updates as any).directReplacePhotos === true) {
      mergedPhotos = updates.productionPhotos;
    } else if (updates.productionPhotos.length > 0) {
      const updatedStages = new Set(updates.productionPhotos.map((p) => p.stage));
      const preserved = existingPhotos.filter((p) => !updatedStages.has(p.stage));
      mergedPhotos = [...updates.productionPhotos, ...preserved];
    } else {
      mergedPhotos = existingPhotos;
    }
  }

  // Filter foto yang telah masuk blacklist deletedPhotoUrls
  const allDeletedUrls = [
    ...(Array.isArray(db.orders[idx].deletedPhotoUrls) ? db.orders[idx].deletedPhotoUrls : []),
    ...(Array.isArray((updates as any).deletedPhotoUrls) ? (updates as any).deletedPhotoUrls : [])
  ];
  if (allDeletedUrls.length > 0) {
    const delSet = new Set(allDeletedUrls.map((s: string) => String(s).toLowerCase().trim()));
    mergedPhotos = mergedPhotos.filter((p) => {
      const u = (p.photoUrl || (p as any).url || '').toLowerCase().trim();
      const pId = (p.id || '').toLowerCase().trim();
      return !delSet.has(u) && !delSet.has(pId);
    });
  }

  // SINKRONISASI MUTLAK: Setiap kali foto disimpan, stageTimestamps tahapan tersebut WAJIB ikut diupdate
  if (mergedPhotos && mergedPhotos.length > 0) {
    mergedPhotos.forEach((p) => {
      if (p.stage && p.timestamp) {
        mergedTimestamps[p.stage] = p.timestamp;
      }
    });
  }

  db.orders[idx] = {
    ...db.orders[idx],
    ...updates,
    stageTimestamps: mergedTimestamps,
    progressPhotos: mergedPhotos,
    productionPhotos: mergedPhotos,
  };

  // OTOMATISASI PEMBERSIHAN FOTO SPK SELESAI:
  // Jika pesanan telah berstatus COMPLETED, otomatis bersihkan foto fisik produksi dari disk & database
  // dengan tetap mempertahankan Mockup Desain & Bukti Pembayaran Keuangan.
  if (db.orders[idx].productionStatus === 'COMPLETED') {
    try {
      const { remainingPhotos } = cleanupCompletedOrderPhotos(db.orders[idx], db.orders);
      db.orders[idx].progressPhotos = remainingPhotos;
      db.orders[idx].productionPhotos = remainingPhotos;
    } catch (cleanErr) {
      console.warn('[updateOrder] Auto-cleanup completed order photos error:', cleanErr);
    }
  }

  autoReconcileDatabaseState(db);
  saveDb(db);
  return db.orders[idx];
}

export function deleteOrder(id: string): boolean {
  const db = getDb();
  if (!id) return false;

  const clean = id.trim().toLowerCase();
  const cleanNorm = clean.replace(/[^a-z0-9]/g, '');

  // Kumpulkan semua order yang cocok dengan ID / SPK / No Quotation
  const matchedOrders = db.orders.filter((o) => {
    const oId = (o.id || '').trim().toLowerCase();
    const oIdNorm = oId.replace(/[^a-z0-9]/g, '');
    const oSpk = (o.spkNumber || '').trim().toLowerCase();
    const oSpkNorm = oSpk.replace(/[^a-z0-9]/g, '');
    const oQuot = (o.quotationNumber || '').trim().toLowerCase();
    const oQuotNorm = oQuot.replace(/[^a-z0-9]/g, '');

    return (
      oId === clean || oIdNorm === cleanNorm ||
      (oSpk && (oSpk === clean || oSpkNorm === cleanNorm)) ||
      (oQuot && (oQuot === clean || oQuotNorm === cleanNorm))
    );
  });

  // Himpun hanya ID unik dan SPK unik (TIDAK menyertakan kuotasi atau substring normalisasi)
  const idSet = new Set<string>();
  idSet.add(clean);

  matchedOrders.forEach((o) => {
    if (o.id) {
      idSet.add(o.id.toLowerCase().trim());
    }
    if (o.spkNumber) {
      idSet.add(o.spkNumber.toLowerCase().trim());
    }
  });

  const beforeLen = db.orders.length;
  // 1. Hapus dari db.orders
  db.orders = db.orders.filter((o) => {
    const oId = (o.id || '').trim().toLowerCase();
    const oIdNorm = oId.replace(/[^a-z0-9]/g, '');
    const oSpk = (o.spkNumber || '').trim().toLowerCase();
    const oSpkNorm = oSpk.replace(/[^a-z0-9]/g, '');
    const oQuot = (o.quotationNumber || '').trim().toLowerCase();
    const oQuotNorm = oQuot.replace(/[^a-z0-9]/g, '');

    return (
      !idSet.has(oId) && !idSet.has(oIdNorm) &&
      (!oSpk || (!idSet.has(oSpk) && !idSet.has(oSpkNorm))) &&
      (!oQuot || (!idSet.has(oQuot) && !idSet.has(oQuotNorm)))
    );
  });

  // 2. Hapus seluruh Transaksi Keuangan (DP, Pelunasan, Kas, Invoice) terkait SPK ini
  if (Array.isArray(db.transactions)) {
    db.transactions = db.transactions.filter((t: any) => {
      const tOrderId = (t.orderId || '').trim().toLowerCase();
      const tOrderIdNorm = tOrderId.replace(/[^a-z0-9]/g, '');
      const tSpk = (t.spkNumber || '').trim().toLowerCase();
      const tSpkNorm = tSpk.replace(/[^a-z0-9]/g, '');
      const tId = (t.id || '').toLowerCase();

      if (tOrderId && (idSet.has(tOrderId) || idSet.has(tOrderIdNorm))) return false;
      if (tSpk && (idSet.has(tSpk) || idSet.has(tSpkNorm))) return false;
      if (tId.startsWith('tx-dp-') || tId.startsWith('tx-pelunasan-')) {
        const extracted = tId.replace('tx-dp-', '').replace('tx-pelunasan-', '').trim().toLowerCase();
        if (idSet.has(extracted) || idSet.has(extracted.replace(/[^a-z0-9]/g, ''))) return false;
      }
      if (t.description) {
        const descLower = t.description.toLowerCase();
        for (const identifier of Array.from(idSet)) {
          if (identifier.length >= 4 && descLower.includes(identifier)) return false;
        }
      }
      return true;
    });
  }

  // 2b. Hapus seluruh Stok Gudang Bahan Baku & Aksesoris (db.inventory) terkait SPK / Pesanan ini
  if (Array.isArray(db.inventory)) {
    const beforeInvCount = db.inventory.length;
    db.inventory = db.inventory.filter((item: any) => {
      const iSpk = (item.spkNumber || '').trim().toLowerCase();
      const iSpkNorm = iSpk.replace(/[^a-z0-9]/g, '');
      const iOrderId = (item.orderId || '').trim().toLowerCase();
      const iOrderIdNorm = iOrderId.replace(/[^a-z0-9]/g, '');

      if (iSpk && (idSet.has(iSpk) || idSet.has(iSpkNorm))) return false;
      if (iOrderId && (idSet.has(iOrderId) || idSet.has(iOrderIdNorm))) return false;

      // Cek apakah nomor SPK ada dalam catatan bahan
      if (item.notes) {
        const notesLower = item.notes.toLowerCase();
        for (const identifier of Array.from(idSet)) {
          if (identifier.length >= 6 && notesLower.includes(identifier)) return false;
        }
      }
      return true;
    });

    if (db.inventory.length !== beforeInvCount) {
      console.log(`[deleteOrder] Dihapus ${beforeInvCount - db.inventory.length} item stok gudang terkait SPK ${id}`);
    }
  }

  // 3. Bersihkan mention di Chat Antar-Divisi
  if (Array.isArray(db.chatMessages)) {
    db.chatMessages = db.chatMessages.map((m) => {
      if (m.spkMention && idSet.has(m.spkMention.toLowerCase())) {
        return { ...m, spkMention: undefined };
      }
      return m;
    });
  }

  // 4. Catat ke daftar blacklist (Tombstone List) hanya untuk ID atau SPK unik (TIDAK untuk nomor urut kuotasi)
  if (!Array.isArray(db.deletedOrderIds)) {
    db.deletedOrderIds = [];
  }
  const safeIdSet = Array.from(idSet).map((x) => x.toLowerCase().trim()).filter(Boolean);
  const mergedDeleted = new Set([...db.deletedOrderIds, ...safeIdSet]);
  db.deletedOrderIds = Array.from(mergedDeleted).slice(-1000);

  saveDb(db);

  // Broadcast pembaruan real-time ke semua modul yang sedang terbuka
  try {
    broadcastRealtimeUpdate({ type: 'inventory_updated', count: Array.isArray(db.inventory) ? db.inventory.length : 0 });
    broadcastRealtimeUpdate({ type: 'orders_updated', orderId: id });
    broadcastRealtimeUpdate({ type: 'finance_updated' });
    broadcastRealtimeUpdate({ type: 'DB_MUTATED', version: Date.now() });
  } catch {}

  return true;
}

export function clearAllOrders(): boolean {
  const db = getDb();
  db.orders = [];
  db.transactions = [];
  db.attendances = [];
  db.chatMessages = [];
  db.htTransmissions = [];
  if (Array.isArray(db.inventory)) {
    // Hapus seluruh bahan yang teralokasi ke SPK tertentu, pertahankan stok umum
    db.inventory = db.inventory.filter((item: any) => !item.spkNumber && !item.orderId);
  }
  saveDb(db);
  try {
    broadcastRealtimeUpdate({ type: 'inventory_updated', count: Array.isArray(db.inventory) ? db.inventory.length : 0 });
    broadcastRealtimeUpdate({ type: 'DB_MUTATED', version: Date.now() });
  } catch {}
  return true;
}

export function deleteCustomerOrders(customerKey: string): number {
  const db = getDb();
  const normalizedKey = customerKey.replace(/[^0-9]/g, '').trim().toLowerCase();
  const beforeLen = db.orders.length;

  const matchedCustomerOrders = db.orders.filter((o) => {
    const phoneNorm = (o.customerPhone || '').replace(/[^0-9]/g, '');
    const nameNorm = (o.customerName || '').trim().toLowerCase();
    return phoneNorm === normalizedKey || nameNorm === customerKey.trim().toLowerCase();
  });

  const idSet = new Set<string>();
  matchedCustomerOrders.forEach((o) => {
    if (o.id) idSet.add(o.id.toLowerCase());
    if (o.spkNumber) idSet.add(o.spkNumber.toLowerCase());
    if (o.quotationNumber) idSet.add(o.quotationNumber.toLowerCase());
  });

  db.orders = db.orders.filter((o) => {
    const phoneNorm = (o.customerPhone || '').replace(/[^0-9]/g, '');
    const nameNorm = (o.customerName || '').trim().toLowerCase();
    return phoneNorm !== normalizedKey && nameNorm !== customerKey.trim().toLowerCase();
  });

  // Hapus juga transaksi pesanan konsumen tersebut
  if (Array.isArray(db.transactions) && idSet.size > 0) {
    db.transactions = db.transactions.filter((t: any) => {
      const tOrderId = (t.orderId || '').trim().toLowerCase();
      const tSpk = (t.spkNumber || '').trim().toLowerCase();
      if (tOrderId && idSet.has(tOrderId)) return false;
      if (tSpk && idSet.has(tSpk)) return false;
      return true;
    });
  }

  // Hapus juga stok gudang terkait pesanan konsumen tersebut
  if (Array.isArray(db.inventory) && idSet.size > 0) {
    db.inventory = db.inventory.filter((item: any) => {
      const iSpk = (item.spkNumber || '').trim().toLowerCase();
      const iOrderId = (item.orderId || '').trim().toLowerCase();
      if (iSpk && idSet.has(iSpk)) return false;
      if (iOrderId && idSet.has(iOrderId)) return false;
      return true;
    });
  }

  // Catat ke deletedOrderIds
  if (idSet.size > 0) {
    if (!Array.isArray(db.deletedOrderIds)) db.deletedOrderIds = [];
    const merged = new Set([...db.deletedOrderIds, ...Array.from(idSet)]);
    db.deletedOrderIds = Array.from(merged).slice(-500);
  }

  const deletedCount = beforeLen - db.orders.length;
  if (deletedCount > 0) {
    saveDb(db);
    try {
      broadcastRealtimeUpdate({ type: 'inventory_updated', count: Array.isArray(db.inventory) ? db.inventory.length : 0 });
      broadcastRealtimeUpdate({ type: 'DB_MUTATED', version: Date.now() });
    } catch {}
  }
  return deletedCount;
}

// ==========================================
// TRANSACTION & CASHFLOW OPERATIONS
// ==========================================
export function getDeletedTransactionIdsDb(): string[] {
  const db = getDb();
  return Array.isArray(db.deletedTransactionIds) ? db.deletedTransactionIds : [];
}

/**
 * Auto-Rekonsiliasi Dua Arah: Transaksi Kas <-> Pesanan (SPK)
 * Menjamin 100% konsistensi data antara Buku Kas dan Meja Estafet SPK di seluruh perangkat (HP & PC).
 */
export function autoReconcileDatabaseState(db: DatabaseState): boolean {
  if (!db || !Array.isArray(db.orders) || !Array.isArray(db.transactions)) return false;
  let changed = false;

  const deletedSet = new Set(Array.isArray(db.deletedTransactionIds) ? db.deletedTransactionIds.map((s) => String(s).trim()) : []);

  // 0. Bersihkan transaksi invalid (nominal < 1000, tanpa deskripsi, tanpa kategori) & masukkan ke deletedTransactionIds
  if (!Array.isArray(db.deletedTransactionIds)) {
    db.deletedTransactionIds = [];
  }
  const beforeInvalidFilter = db.transactions.length;
  db.transactions = db.transactions.filter((t: any) => {
    if (!t || !t.id) return false;
    const cleanId = String(t.id).trim();
    const amt = Number(t.amount || 0);
    const isInvalid = amt < 1000 || !t.category || String(t.category).trim() === '' || !t.description || String(t.description).trim() === '' || String(t.description).trim() === '-';
    if (isInvalid) {
      if (!deletedSet.has(cleanId)) {
        if (!Array.isArray(db.deletedTransactionIds)) db.deletedTransactionIds = [];
        (db.deletedTransactionIds as string[]).push(cleanId);
        deletedSet.add(cleanId);
      }
      return false;
    }
    return true;
  });
  if (db.transactions.length !== beforeInvalidFilter) {
    changed = true;
  }

  // 0b. Deduplikasi transaksi berdasarkan ID unik (mencegah duplicate entry pada database)
  const seenTxIds = new Set<string>();
  const beforeIdDedup = db.transactions.length;
  db.transactions = db.transactions.filter((t: any) => {
    if (!t || !t.id) return false;
    const cleanId = String(t.id).trim();
    if (seenTxIds.has(cleanId)) return false;
    seenTxIds.add(cleanId);
    return true;
  });
  if (db.transactions.length !== beforeIdDedup) {
    changed = true;
  }

  // 0c. Deduplikasi Semantik Ketat Transaksi Keuangan (Membasmi DP Ganda & Pengeluaran Berulang)
  const { cleanList: semanticClean, prunedIds: semanticPrunedIds } = deduplicateTransactionsList(
    db.transactions,
    db.orders,
    deletedSet
  );
  if (semanticPrunedIds.length > 0) {
    if (!Array.isArray(db.deletedTransactionIds)) db.deletedTransactionIds = [];
    semanticPrunedIds.forEach((pid) => {
      const cleanPid = String(pid).trim();
      if (!deletedSet.has(cleanPid)) {
        (db.deletedTransactionIds as string[]).push(cleanPid);
        deletedSet.add(cleanPid);
      }
    });
    db.transactions = semanticClean;
    changed = true;
  }

  // 1. Bersihkan transaksi yang tercatat di daftar hapus permanen (Tombstone List)
  if (deletedSet.size > 0) {
    const beforeFilter = db.transactions.length;
    db.transactions = db.transactions.filter((t: any) => !deletedSet.has(String(t.id).trim()));
    if (db.transactions.length !== beforeFilter) {
      changed = true;
    }
  }

  // 2. Bersihkan transaksi sistem yatim (orphan income DP/Pelunasan) dari order yang telah dihapus permanen
  const activeOrderIds = new Set(db.orders.map((o) => (o.id || '').trim().toLowerCase()).filter(Boolean));
  const activeSpkNumbers = new Set(db.orders.map((o) => (o.spkNumber || '').trim().toLowerCase()).filter(Boolean));
  const beforeTxLen = db.transactions.length;
  db.transactions = db.transactions.filter((t: any) => {
    // PENTING: Transaksi pengeluaran (belanja bahan, operasional, dll) adalah riil kas keluar dan TIDAK PERNAH dihapus otomatis!
    if (t.type === 'EXPENSE') return true;

    const tOrderId = (t.orderId || '').trim().toLowerCase();
    const tSpk = (t.spkNumber || '').trim().toLowerCase();

    // Abaikan penanda manual/umum
    if (tOrderId === '__manual__' || tOrderId === 'manual' || tOrderId === 'umum' || tOrderId === 'non_spk') {
      return true;
    }

    if (tOrderId) {
      return activeOrderIds.has(tOrderId) || activeSpkNumbers.has(tOrderId);
    }
    if (tSpk) {
      return activeSpkNumbers.has(tSpk) || activeOrderIds.has(tSpk);
    }

    if (t.id?.startsWith('tx-dp-') && !t.id?.includes('lanjutan')) {
      const orderIdFromId = t.id.replace('tx-dp-', '').trim().toLowerCase();
      if (orderIdFromId && !activeOrderIds.has(orderIdFromId) && !activeSpkNumbers.has(orderIdFromId)) return false;
    }
    if (t.id?.startsWith('tx-pelunasan-')) {
      const orderIdFromId = t.id.replace('tx-pelunasan-', '').trim().toLowerCase();
      if (orderIdFromId && !activeOrderIds.has(orderIdFromId) && !activeSpkNumbers.has(orderIdFromId)) return false;
    }
    return true;
  });
  if (db.transactions.length !== beforeTxLen) {
    changed = true;
  }

  // 2b. Bersihkan stok bahan gudang yatim (orphan inventory) dari order/SPK yang telah dihapus permanen
  if (Array.isArray(db.inventory)) {
    const deletedOrderSet = new Set<string>();
    if (Array.isArray(db.deletedOrderIds)) {
      db.deletedOrderIds.forEach((s) => {
        const clean = String(s).trim().toLowerCase();
        if (clean) {
          deletedOrderSet.add(clean);
          deletedOrderSet.add(clean.replace(/[^a-z0-9]/g, ''));
        }
      });
    }

    const activeOrderSpkSet = new Set<string>();
    db.orders.forEach((o) => {
      if (o.id) {
        activeOrderSpkSet.add(o.id.trim().toLowerCase());
        activeOrderSpkSet.add(o.id.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
      }
      if (o.spkNumber) {
        activeOrderSpkSet.add(o.spkNumber.trim().toLowerCase());
        activeOrderSpkSet.add(o.spkNumber.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
      }
    });

    const beforeInvLen = db.inventory.length;
    db.inventory = db.inventory.filter((item: any) => {
      const iSpk = (item.spkNumber || '').trim().toLowerCase();
      const iSpkNorm = iSpk.replace(/[^a-z0-9]/g, '');
      const iOrderId = (item.orderId || '').trim().toLowerCase();
      const iOrderIdNorm = iOrderId.replace(/[^a-z0-9]/g, '');

      // Jika teralokasi ke SPK/Order yang ada di deletedOrderIds -> hapus
      if (iSpk && (deletedOrderSet.has(iSpk) || deletedOrderSet.has(iSpkNorm))) return false;
      if (iOrderId && (deletedOrderSet.has(iOrderId) || deletedOrderSet.has(iOrderIdNorm))) return false;

      // Jika item memiliki spkNumber atau orderId spesifik tapi SPK tersebut TIDAK ADA di active orders -> hapus
      const hasSpecificAllocation = Boolean(
        (iSpk && iSpk !== '-' && iSpk !== 'umum' && iSpk !== 'stok umum') ||
        (iOrderId && iOrderId !== '-' && iOrderId !== 'umum')
      );
      if (hasSpecificAllocation) {
        const isSpkActive = Boolean(iSpk && (activeOrderSpkSet.has(iSpk) || activeOrderSpkSet.has(iSpkNorm)));
        const isOrderActive = Boolean(iOrderId && (activeOrderSpkSet.has(iOrderId) || activeOrderSpkSet.has(iOrderIdNorm)));
        if (!isSpkActive && !isOrderActive) {
          return false;
        }
      }

      return true;
    });

    if (db.inventory.length !== beforeInvLen) {
      changed = true;
      console.log(`[autoReconcileDatabaseState] Dihapus ${beforeInvLen - db.inventory.length} item stok gudang yatim dari SPK yang telah dihapus.`);
    }
  }

  const now = new Date();
  const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

  // 3. SINKRONISASI REVERSE: TRANSAKSI KAS -> STATUS PESANAN (SPK)
  // Menjamin jika pelunasan / DP sudah ada di Buku Kas, status SPK otomatis LUNAS dan tahapan estafet maju
  db.orders.forEach((o) => {
    if (!o || !o.id) return;
    const oId = (o.id || '').toLowerCase().trim();
    const oSpk = (o.spkNumber || '').toLowerCase().trim();
    const totalPrice = Number(o.totalPrice) || 0;

    // KUNCI: JIKA ORDER MEMILIKI RIWAYAT PEMBAYARAN BERTAHAP (o.payments) RIIL,
    // MAKA o.payments MENJADI SATU-SATUNYA SUMBER KEBENARAN OTORITATIF.
    const hasRealPayments = Array.isArray(o.payments) && o.payments.some((p: any) => p && !String(p.id).includes('pay-init') && Number(p.amount) > 0);
    if (hasRealPayments) {
      const cleanPayments = (o.payments || []).filter((p: any) => p && !String(p.id).includes('pay-init') && Number(p.amount) > 0);
      const totalRecorded = cleanPayments.reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0);
      const hasPelunasanPayment = cleanPayments.some((p: any) => p.type === 'PELUNASAN');
      const calcRem = Math.max(0, totalPrice - totalRecorded);

      const isLunas = hasPelunasanPayment || (totalPrice > 0 && totalRecorded >= totalPrice && calcRem <= 0);
      if (isLunas) {
        if (o.paymentStatus !== 'PAID') {
          o.paymentStatus = 'PAID';
          changed = true;
        }
        if (o.remainingAmount !== 0) {
          o.remainingAmount = 0;
          changed = true;
        }
        if (o.productionStatus === 'WAITING_FINAL_PAYMENT') {
          o.productionStatus = 'WAITING_SHIPPING';
          o.currentDepartmentNotice = `Pelunasan pesanan telah terverifikasi lunas di Buku Kas Keuangan. Antrean resmi diteruskan ke Divisi Pengiriman & Ekspedisi.`;
          o.stageTimestamps = {
            ...(o.stageTimestamps || {}),
            WAITING_FINAL_PAYMENT: o.stageTimestamps?.WAITING_FINAL_PAYMENT || formattedTimestamp,
            WAITING_SHIPPING: o.stageTimestamps?.WAITING_SHIPPING || formattedTimestamp,
          };
          changed = true;
        }
      } else if (totalRecorded > 0) {
        if (o.paymentStatus !== 'DP_PAID') {
          o.paymentStatus = 'DP_PAID';
          changed = true;
        }
        if (o.remainingAmount !== calcRem) {
          o.remainingAmount = calcRem;
          changed = true;
        }
        if (o.dpAmount !== totalRecorded) {
          o.dpAmount = totalRecorded;
          changed = true;
        }
      }
      return;
    }

    const matchingIncomeTxs = db.transactions.filter((t: any) => {
      if (!t || t.type !== 'INCOME') return false;
      const tOrderId = (t.orderId || '').toLowerCase().trim();
      const tSpk = (t.spkNumber || '').toLowerCase().trim();
      if (tOrderId && tOrderId === oId) return true;
      if (tSpk && oSpk && tSpk === oSpk) return true;
      if (t.id && (t.id.toLowerCase().includes(oId) || (oSpk && t.id.toLowerCase().includes(oSpk)))) return true;
      if (t.description && (t.description.includes(o.id) || (o.spkNumber && t.description.includes(o.spkNumber)))) return true;
      return false;
    });

    const totalPaidInTx = matchingIncomeTxs.reduce((sum: number, t: any) => sum + (Number(t.amount) || 0), 0);

    const hasPelunasanTx = matchingIncomeTxs.some((t: any) => 
      t.category === 'Pelunasan Pesanan Konveksi' || 
      (t.id && String(t.id).toLowerCase().includes('pelunasan')) ||
      (t.description && String(t.description).toLowerCase().includes('pelunasan'))
    );

    const isFullyPaid = (totalPrice > 0 && totalPaidInTx >= totalPrice) || hasPelunasanTx;

    if (isFullyPaid) {
      if (o.paymentStatus !== 'PAID') {
        o.paymentStatus = 'PAID';
        changed = true;
      }
      if (o.remainingAmount !== 0) {
        o.remainingAmount = 0;
        changed = true;
      }
      if (o.productionStatus === 'WAITING_FINAL_PAYMENT') {
        o.productionStatus = 'WAITING_SHIPPING';
        o.currentDepartmentNotice = `Pelunasan pesanan telah terverifikasi lunas di Buku Kas Keuangan. Antrean resmi diteruskan ke Divisi Pengiriman & Ekspedisi.`;
        o.stageTimestamps = {
          ...(o.stageTimestamps || {}),
          WAITING_FINAL_PAYMENT: o.stageTimestamps?.WAITING_FINAL_PAYMENT || formattedTimestamp,
          WAITING_SHIPPING: o.stageTimestamps?.WAITING_SHIPPING || formattedTimestamp,
        };
        changed = true;
      }
    } else if (totalPaidInTx > 0) {
      const calcRemaining = Math.max(0, totalPrice - totalPaidInTx);
      if (calcRemaining === 0) {
        if (o.paymentStatus !== 'PAID') {
          o.paymentStatus = 'PAID';
          changed = true;
        }
        if (o.remainingAmount !== 0) {
          o.remainingAmount = 0;
          changed = true;
        }
        if (o.productionStatus === 'WAITING_FINAL_PAYMENT') {
          o.productionStatus = 'WAITING_SHIPPING';
          o.currentDepartmentNotice = `Pelunasan pesanan telah terverifikasi lunas di Buku Kas Keuangan. Antrean resmi diteruskan ke Divisi Pengiriman & Ekspedisi.`;
          o.stageTimestamps = {
            ...(o.stageTimestamps || {}),
            WAITING_FINAL_PAYMENT: o.stageTimestamps?.WAITING_FINAL_PAYMENT || formattedTimestamp,
            WAITING_SHIPPING: o.stageTimestamps?.WAITING_SHIPPING || formattedTimestamp,
          };
          changed = true;
        }
      } else {
        if (o.paymentStatus !== 'DP_PAID') {
          o.paymentStatus = 'DP_PAID';
          changed = true;
        }
        if (o.remainingAmount !== calcRemaining) {
          o.remainingAmount = calcRemaining;
          changed = true;
        }
      }
    }

    if ((o.paymentStatus as any) === 'PAID_FULL') {
      o.paymentStatus = 'PAID';
      o.remainingAmount = 0;
      changed = true;
    }
  });

  // 4. SINKRONISASI FORWARD: STATUS PESANAN -> TRANSAKSI KAS
  db.orders.forEach((order) => {
    if (!order || !order.id) return;

    if (Array.isArray(order.payments) && order.payments.length > 0) {
      const hasRealPayment = order.payments.some((p: any) => p && p.id && !String(p.id).includes('pay-init') && Number(p.amount) > 0);
      if (hasRealPayment) {
        const cleanPayments = order.payments.filter((p: any) => p && !String(p.id).includes('pay-init'));
        if (cleanPayments.length !== order.payments.length) {
          order.payments = cleanPayments;
          changed = true;
        }

        const beforeInitFilter = db.transactions.length;
        db.transactions = db.transactions.filter((t: any) => {
          if (t.orderId === order.id && t.type === 'INCOME' && t.id && String(t.id).includes('pay-init')) {
            return false;
          }
          return true;
        });
        if (db.transactions.length !== beforeInitFilter) {
          changed = true;
        }
      }

      const validDpPayments = order.payments.filter((p: any) => p && (p.type === 'DP_AWAL' || !p.type) && Number(p.amount) > 0);
      if (validDpPayments.length === 1) {
        let foundFirstDp = false;
        const beforeExtraDp = db.transactions.length;
        db.transactions = db.transactions.filter((t: any) => {
          if (t.orderId === order.id && t.type === 'INCOME' && t.category === 'Penerimaan Uang Muka (DP Order)') {
            if (foundFirstDp) return false;
            foundFirstDp = true;
          }
          return true;
        });
        if (db.transactions.length !== beforeExtraDp) {
          changed = true;
        }
      }

      order.payments.forEach((p: any, pIdx: number) => {
        const payAmount = Number(p.amount || 0);
        if (payAmount <= 0) return;

        const isDpLanjutan = p.type === 'DP_LANJUTAN' || pIdx > 0;
        const isPel = p.type === 'PELUNASAN';
        const txCategory = isPel 
          ? 'Pelunasan Pesanan Konveksi' 
          : (isDpLanjutan ? 'Penerimaan Tambahan DP (DP Ke-2)' : 'Penerimaan Uang Muka (DP Order)');

        const txId = p.id && String(p.id).startsWith('tx-') 
          ? p.id 
          : `tx-${isPel ? 'pelunasan' : (isDpLanjutan ? 'dp-lanjutan' : 'dp')}-${order.id}-${p.id || pIdx}`;

        const existingTx = db.transactions.find((t: any) => {
          if (t.id === txId) return true;
          if (p.id && t.id && String(t.id).includes(p.id)) return true;
          if (t.orderId === order.id && Number(t.amount) === payAmount && (t.date === (p.date ? String(p.date).split('T')[0] : null) || pIdx === 0)) return true;
          if (isDpLanjutan && t.orderId === order.id && (t.category === 'Penerimaan Tambahan DP (DP Ke-2)' || (t.description && t.description.includes('Tambahan DP')))) return true;
          return false;
        });

        if (!existingTx && !deletedSet.has(txId)) {
          const item = {
            id: txId,
            date: p.date ? String(p.date).split('T')[0] : (order.orderDate ? String(order.orderDate).split('T')[0] : new Date().toISOString().split('T')[0]),
            type: 'INCOME',
            category: txCategory,
            amount: payAmount,
            description: p.notes 
              ? `${txCategory}: ${order.spkNumber || order.id} - ${order.customerName || 'Konsumen'} (${order.productType || 'Pesanan Custom'}) [${p.notes}]`
              : `${txCategory}: ${order.spkNumber || order.id} - ${order.customerName || 'Konsumen'} (${order.productType || 'Pesanan Custom'})`,
            bankAccount: (p.method === 'MANDIRI' ? 'MANDIRI' : (p.method === 'PETTY_CASH' || p.method === 'TUNAI' ? 'PETTY_CASH' : 'BCA')),
            receiptUrl: p.proofUrl || order.paymentProofUrl || (order as any).dpProofUrl,
            orderId: order.id,
            spkNumber: order.spkNumber,
            createdAt: p.createdAt || new Date().toISOString(),
          };
          db.transactions = [item, ...db.transactions];
          changed = true;
        }
      });

      // Bersihkan transaksi pelunasan siluman jika order memiliki pembayaran bertahap tapi BELUM lunas (sisa > 0)
      const hasPelunasanInPayments = order.payments.some((p: any) => p && p.type === 'PELUNASAN');
      if (!hasPelunasanInPayments && Number(order.remainingAmount || 0) > 0) {
        const beforePelunasanFilter = db.transactions.length;
        db.transactions = db.transactions.filter((t: any) => {
          if (t.orderId === order.id && (t.id === `tx-pelunasan-${order.id}` || t.category === 'Pelunasan Pesanan Konveksi')) {
            if (!deletedSet.has(t.id)) {
              if (!Array.isArray(db.deletedTransactionIds)) db.deletedTransactionIds = [];
              db.deletedTransactionIds.push(t.id);
              deletedSet.add(t.id);
            }
            return false;
          }
          return true;
        });
        if (db.transactions.length !== beforePelunasanFilter) {
          changed = true;
        }
      }
    } else {
      const dpTxId = `tx-dp-${order.id}`;
      const totalPrice = Number(order.totalPrice || 0);
      const configuredDp = Number(order.dpAmount || order.downPaymentAmount || 0);

      const hasDpPaid =
        order.paymentStatus === 'DP_PAID' ||
        order.paymentStatus === 'PAID' ||
        (order.productionStatus && order.productionStatus !== 'WAITING_DP' && configuredDp > 0);

      const effectiveDp = configuredDp > 0 ? configuredDp : (totalPrice > 0 ? Math.round(totalPrice * 0.5) : 0);

      if (hasDpPaid && effectiveDp > 0 && !deletedSet.has(dpTxId)) {
        const hasDpTx = db.transactions.some((t: any) => 
          t.type === 'INCOME' &&
          t.category === 'Penerimaan Uang Muka (DP Order)' &&
          (t.orderId === order.id || (order.spkNumber && (t.spkNumber === order.spkNumber || (t.description && t.description.includes(order.spkNumber)))))
        );

        if (!hasDpTx) {
          const item = {
            id: dpTxId,
            date: order.orderDate ? String(order.orderDate).split('T')[0] : new Date().toISOString().split('T')[0],
            type: 'INCOME',
            category: 'Penerimaan Uang Muka (DP Order)',
            amount: effectiveDp,
            description: `Penerimaan DP ${order.spkNumber || order.id} - ${order.customerName || 'Konsumen'} (${order.productType || 'Pesanan Custom'})`,
            bankAccount: 'BCA',
            orderId: order.id,
            spkNumber: order.spkNumber,
            createdAt: new Date().toISOString(),
          };
          db.transactions = [item, ...db.transactions];
          changed = true;
        }
      }
    }

    // Skema legacy pelunasan: HANYA jika BELUM ada riwayat order.payments dan pesanan benar-benar lunas
    const hasStructuredPayments = Array.isArray(order.payments) && order.payments.length > 0;
    if (!hasStructuredPayments) {
      const pelunasanTxId = `tx-pelunasan-${order.id}`;
      const totalPrice = Number(order.totalPrice || 0);
      const configuredDp = Number(order.dpAmount || order.downPaymentAmount || 0);
      const effectiveDp = configuredDp > 0 ? configuredDp : (totalPrice > 0 ? Math.round(totalPrice * 0.5) : 0);

      const hasFullPayment =
        order.paymentStatus === 'PAID' ||
        order.productionStatus === 'WAITING_SHIPPING' ||
        order.productionStatus === 'COMPLETED';

      if (hasFullPayment && totalPrice > 0 && Number(order.remainingAmount || 0) === 0 && !deletedSet.has(pelunasanTxId)) {
        const remaining = Number(
          order.remainingAmount !== undefined && order.remainingAmount > 0
            ? order.remainingAmount
            : Math.max(0, totalPrice - effectiveDp)
        );
        const effectivePelunasan = remaining > 0 ? remaining : Math.max(0, totalPrice - effectiveDp);

        if (effectivePelunasan > 0) {
          const hasPelunasanTx = db.transactions.some((t: any) => 
            t.type === 'INCOME' &&
            t.category === 'Pelunasan Pesanan Konveksi' &&
            (t.orderId === order.id || (order.spkNumber && (t.spkNumber === order.spkNumber || (t.description && t.description.includes(order.spkNumber)))))
          );

          if (!hasPelunasanTx) {
            const item = {
              id: pelunasanTxId,
              date: order.stageTimestamps?.WAITING_SHIPPING ? new Date().toISOString().split('T')[0] : (order.deadline ? String(order.deadline).split('T')[0] : new Date().toISOString().split('T')[0]),
              type: 'INCOME',
              category: 'Pelunasan Pesanan Konveksi',
              amount: effectivePelunasan,
              description: `Pelunasan Pesanan ${order.spkNumber || order.id} - ${order.customerName || 'Konsumen'} (${order.productType || 'Pesanan Custom'})`,
              bankAccount: 'BCA',
              orderId: order.id,
              spkNumber: order.spkNumber,
              createdAt: new Date().toISOString(),
            };
            db.transactions = [item, ...db.transactions];
            changed = true;
          }
        }
      }
    }
  });

  return changed;
}

export function getTransactions(): any[] {
  const db = getDb();
  if (autoReconcileDatabaseState(db)) {
    saveDb(db);
  }
  return db.transactions;
}

export function addTransaction(transaction: any): any {
  if (!transaction) return null;
  const db = getDb();

  // Validasi data transaksi
  const amt = Number(transaction.amount || 0);
  if (amt < 1000) {
    console.warn('[DB] Menolak transaksi dengan nominal tidak valid (< Rp 1.000):', transaction);
    return null;
  }
  if (!transaction.category || String(transaction.category).trim() === '') {
    console.warn('[DB] Menolak transaksi tanpa kategori:', transaction);
    return null;
  }
  if (!transaction.description || String(transaction.description).trim() === '' || String(transaction.description).trim() === '-') {
    console.warn('[DB] Menolak transaksi tanpa deskripsi:', transaction);
    return null;
  }

  const txId = String(transaction.id || `tx-${Date.now()}`).trim();

  // Tolak penambahan jika ID transaksi ini ada di daftar hapus permanen (Tombstone)
  if (Array.isArray(db.deletedTransactionIds) && db.deletedTransactionIds.includes(txId)) {
    console.warn(`[DB] Menolak penambahan transaksi yang sudah dihapus permanen: ${txId}`);
    return null;
  }

  const item = {
    id: txId,
    date: transaction.date || new Date().toISOString().split('T')[0],
    bankAccount: transaction.bankAccount || 'BCA',
    ...transaction
  };

  const existingIdx = db.transactions.findIndex((t: any) => 
    t.id === item.id
  );

  if (existingIdx >= 0) {
    db.transactions[existingIdx] = { ...db.transactions[existingIdx], ...item };
  } else {
    db.transactions = [item, ...db.transactions];
  }

  autoReconcileDatabaseState(db);
  saveDb(db);
  return item;
}

export function syncMultipleTransactions(txList: any[]): any[] {
  if (!Array.isArray(txList) || txList.length === 0) return [];
  const db = getDb();
  const deletedSet = new Set(Array.isArray(db.deletedTransactionIds) ? db.deletedTransactionIds.map((s) => String(s).trim()) : []);
  const saved: any[] = [];

  txList.forEach((tx) => {
    if (!tx || !tx.type) return;
    const cleanId = String(tx.id || '').trim();
    // Tolak transaksi yang sudah dihapus permanen
    if (cleanId && deletedSet.has(cleanId)) {
      return;
    }

    const amt = Number(tx.amount || 0);
    if (amt < 1000) return;
    if (!tx.category || String(tx.category).trim() === '') return;
    if (!tx.description || String(tx.description).trim() === '' || String(tx.description).trim() === '-') return;

    const item = {
      id: cleanId || `tx-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      date: tx.date || new Date().toISOString().split('T')[0],
      bankAccount: tx.bankAccount || 'BCA',
      ...tx,
    };

    const itemSig = extractImageSignature(tx.receiptUrl);
    const itemNormDesc = normalizeExpenseText(tx.description);

    const existingIdx = db.transactions.findIndex((t: any) => {
      if (t.id === item.id) return true;
      if (item.type === 'INCOME' && item.orderId && t.orderId === item.orderId && t.category === item.category) return true;
      if (item.type === 'EXPENSE' && item.orderId && t.orderId === item.orderId && Number(t.amount) === amt) {
        const tSig = extractImageSignature(t.receiptUrl);
        if (itemSig && tSig && itemSig === tSig) return true;
        if (itemNormDesc && normalizeExpenseText(t.description) === itemNormDesc) return true;
      }
      return false;
    });

    if (existingIdx >= 0) {
      db.transactions[existingIdx] = { ...db.transactions[existingIdx], ...item };
    } else {
      db.transactions = [item, ...db.transactions];
    }
    saved.push(item);
  });

  autoReconcileDatabaseState(db);
  saveDb(db);
  return saved;
}

export function updateTransaction(id: string, updates: any): any {
  const db = getDb();
  const idx = db.transactions.findIndex((t: any) => t.id === id);
  if (idx >= 0) {
    db.transactions[idx] = {
      ...db.transactions[idx],
      ...updates,
      id,
    };
    saveDb(db);
    return db.transactions[idx];
  }
  return null;
}

export function deleteTransaction(id: string): boolean {
  if (!id) return false;
  const db = getDb();
  const cleanId = String(id).trim();

  // 1. Hapus dari array aktif
  db.transactions = db.transactions.filter((t: any) => String(t.id).trim() !== cleanId);

  // 2. Simpan ke tombstone blacklist agar sinkronisasi background atau offline client tidak membangkitkan transaksi ini lagi
  if (!Array.isArray(db.deletedTransactionIds)) {
    db.deletedTransactionIds = [];
  }
  if (!db.deletedTransactionIds.includes(cleanId)) {
    db.deletedTransactionIds.push(cleanId);
    if (db.deletedTransactionIds.length > 2000) {
      db.deletedTransactionIds = db.deletedTransactionIds.slice(-2000);
    }
  }

  saveDb(db);
  return true;
}

// ==========================================
// ATTENDANCE OPERATIONS
// ==========================================
export function getAttendances(): any[] {
  return getDb().attendances;
}

export function addAttendance(attendance: any): any {
  const db = getDb();
  const now = new Date();
  const timeStr = attendance.time || now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).replace('.', ':');
  const dateStr = attendance.date || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(now);
  const item = {
    id: attendance.id || `att-${Date.now()}`,
    time: timeStr,
    date: dateStr,
    ...attendance
  };
  db.attendances = [item, ...(db.attendances || []).filter((a: any) => a.id !== item.id)];
  saveDb(db);
  return item;
}

export function updateAttendance(id: string, updates: any): any {
  const db = getDb();
  let found = false;
  db.attendances = (db.attendances || []).map((a: any) => {
    if (a.id === id) {
      found = true;
      return { ...a, ...updates };
    }
    return a;
  });
  if (found) {
    saveDb(db);
    return db.attendances.find((a: any) => a.id === id);
  }
  return null;
}

// ==========================================
// WHATSAPP GATEWAY CONFIG
// ==========================================
export function getWhatsappGatewayConfig() {
  return getDb().whatsappGatewayConfig;
}

export function updateWhatsappGatewayConfig(config: Partial<DatabaseState['whatsappGatewayConfig']>) {
  const db = getDb();
  db.whatsappGatewayConfig = {
    ...db.whatsappGatewayConfig,
    ...config
  };
  saveDb(db);
  return db.whatsappGatewayConfig;
}

// ==========================================
// RESELLER & MEMBER APPLICATIONS
// ==========================================
export function getResellerApplications(): ResellerApplicationData[] {
  const db = getDb();
  const list = db.resellerApplications || DEFAULT_STATE.resellerApplications;
  let migrated = false;
  const updated = list.map((app) => {
    if (app.password && !isPasswordHashed(app.password)) {
      migrated = true;
      return { ...app, password: hashPassword(app.password) };
    }
    return app;
  });
  if (migrated) {
    db.resellerApplications = updated;
    saveDb(db);
  }
  return updated;
}

export function saveResellerApplication(app: ResellerApplicationData): ResellerApplicationData {
  const db = getDb();
  const list = db.resellerApplications || [];
  const prepared: ResellerApplicationData = {
    ...app,
    ...(app.password ? { password: hashPassword(app.password) } : {}),
  };
  const idx = list.findIndex((a) => a.id === prepared.id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...prepared };
  } else {
    list.unshift(prepared);
  }
  db.resellerApplications = list;
  saveDb(db);
  return prepared;
}

export function updateResellerApplication(id: string, updates: Partial<ResellerApplicationData>): ResellerApplicationData | null {
  const db = getDb();
  const list = db.resellerApplications || [];
  const idx = list.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  const preparedUpdates: Partial<ResellerApplicationData> = {
    ...updates,
    ...(updates.password ? { password: hashPassword(updates.password) } : {}),
  };
  list[idx] = { ...list[idx], ...preparedUpdates };
  db.resellerApplications = list;
  saveDb(db);
  return list[idx];
}

export function getMemberApplications(): MemberApplicationData[] {
  const db = getDb();
  const list = db.memberApplications || DEFAULT_STATE.memberApplications;
  let migrated = false;
  const updated = list.map((app) => {
    if (app.password && !isPasswordHashed(app.password)) {
      migrated = true;
      return { ...app, password: hashPassword(app.password) };
    }
    return app;
  });
  if (migrated) {
    db.memberApplications = updated;
    saveDb(db);
  }
  return updated;
}

export function saveMemberApplication(app: MemberApplicationData): MemberApplicationData {
  const db = getDb();
  const list = db.memberApplications || [];
  const prepared: MemberApplicationData = {
    ...app,
    ...(app.password ? { password: hashPassword(app.password) } : {}),
  };
  const idx = list.findIndex((a) => a.id === prepared.id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...prepared };
  } else {
    list.unshift(prepared);
  }
  db.memberApplications = list;
  saveDb(db);
  return prepared;
}

export function updateMemberApplication(id: string, updates: Partial<MemberApplicationData>): MemberApplicationData | null {
  const db = getDb();
  const list = db.memberApplications || [];
  const idx = list.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  const preparedUpdates: Partial<MemberApplicationData> = {
    ...updates,
    ...(updates.password ? { password: hashPassword(updates.password) } : {}),
  };
  list[idx] = { ...list[idx], ...preparedUpdates };
  db.memberApplications = list;
  saveDb(db);
  return list[idx];
}

export function deleteResellerApplication(id: string): boolean {
  const db = getDb();
  const list = db.resellerApplications || [];
  const filtered = list.filter((a) => a.id !== id);
  db.resellerApplications = filtered;
  saveDb(db);
  return true;
}

export function deleteMemberApplication(id: string): boolean {
  const db = getDb();
  const list = db.memberApplications || [];
  const filtered = list.filter((a) => a.id !== id);
  db.memberApplications = filtered;
  saveDb(db);
  return true;
}

// ==========================================
// RESELLER PRICE PROPOSALS / NEGO HARGA KHUSUS
// ==========================================
export function getResellerPriceProposals(resellerId?: string): ResellerPriceProposal[] {
  const db = getDb();
  const list = db.resellerPriceProposals || [];
  if (resellerId) {
    return list.filter((p) => p.resellerId === resellerId);
  }
  return list;
}

export function saveResellerPriceProposal(proposal: ResellerPriceProposal): ResellerPriceProposal {
  const db = getDb();
  const list = db.resellerPriceProposals || [];
  const idx = list.findIndex((p) => p.id === proposal.id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...proposal, updatedAt: new Date().toISOString() };
  } else {
    list.unshift(proposal);
  }
  db.resellerPriceProposals = list;
  saveDb(db);
  return proposal;
}

export function updateResellerPriceProposal(
  id: string,
  updates: Partial<ResellerPriceProposal>
): ResellerPriceProposal | null {
  const db = getDb();
  const list = db.resellerPriceProposals || [];
  const idx = list.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...updates, updatedAt: new Date().toISOString() };
  db.resellerPriceProposals = list;
  saveDb(db);
  return list[idx];
}

export function deleteResellerPriceProposal(id: string): boolean {
  const db = getDb();
  const list = db.resellerPriceProposals || [];
  const filtered = list.filter((p) => p.id !== id);
  db.resellerPriceProposals = filtered;
  saveDb(db);
  return true;
}

// ==========================================
// INTER-DEPARTMENT CHAT OPERATIONS
// ==========================================
export function getChatMessages(channel?: string): ChatMessageRecord[] {
  const db = getDb();
  const all = db.chatMessages || [];
  if (!channel || channel === 'all') {
    return all;
  }
  return all.filter((m) => m.channel === channel || m.channel === 'all');
}

export function addChatMessage(msg: Partial<ChatMessageRecord>): ChatMessageRecord {
  const db = getDb();
  const createdAt = msg.createdAt || Date.now();
  const now = new Date(createdAt);
  const timeStr = msg.timestamp || now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).replace('.', ':');
  const newMsg: ChatMessageRecord = {
    id: msg.id || `msg-${createdAt}-${Math.random().toString(36).substring(2, 7)}`,
    channel: msg.channel || 'all',
    senderRole: msg.senderRole || 'owner',
    senderName: msg.senderName || 'Anonymous',
    clientSenderId: msg.clientSenderId,
    text: msg.text || '',
    spkMention: msg.spkMention,
    timestamp: timeStr,
    mediaType: msg.mediaType,
    mediaUrl: msg.mediaUrl,
    mediaName: msg.mediaName,
    reactions: msg.reactions || {},
    createdAt: createdAt,
  };

  db.chatMessages = [...(db.chatMessages || []).slice(-150), newMsg];
  saveDb(db);
  return newMsg;
}

export function toggleChatMessageReaction(messageId: string, emoji: string, senderName: string): ChatMessageRecord | null {
  const db = getDb();
  const list = db.chatMessages || [];
  const idx = list.findIndex((m) => m.id === messageId);
  if (idx === -1) return null;

  const target = { ...list[idx] };
  const currentReactions = { ...(target.reactions || {}) };
  const usersForEmoji = currentReactions[emoji] || [];

  if (usersForEmoji.includes(senderName)) {
    // Hapus reaksi jika sudah ada
    currentReactions[emoji] = usersForEmoji.filter((u) => u !== senderName);
    if (currentReactions[emoji].length === 0) {
      delete currentReactions[emoji];
    }
  } else {
    // Tambahkan reaksi
    currentReactions[emoji] = [...usersForEmoji, senderName];
  }

  target.reactions = currentReactions;
  list[idx] = target;
  db.chatMessages = list;
  saveDb(db);
  return target;
}

// ==========================================
// REAL-TIME TEAM PRESENCE (ONLINE / OFFLINE) - IN-MEMORY ONLY
// ==========================================
// Presence bersifat ephemeral (status online sesaat), sehingga disimpan murni di memori
// tanpa saveDb() agar tidak menulis ulang file DB 2MB+, tidak memicu sync PostgreSQL,
// dan tidak mengubah db.version setiap 5 detik.
function getPresenceStore(): Record<string, PresenceRecord> {
  if (!globalForDb.__armey_presence) {
    globalForDb.__armey_presence = {};
  }
  return globalForDb.__armey_presence;
}

export function updateTeamPresence(role: string, employeeName?: string): Record<string, PresenceRecord> {
  const store = getPresenceStore();

  store[role] = {
    role,
    lastSeen: Date.now(),
    employeeName: employeeName || store[role]?.employeeName || role,
    isOnline: true,
  };

  return getTeamPresence();
}

export function getTeamPresence(): Record<string, PresenceRecord> {
  const now = Date.now();
  const rawPresence = getPresenceStore();
  const evaluated: Record<string, PresenceRecord> = {};

  // Semua divisi resmi
  const ROLES = ['owner', 'admin', 'desain', 'marketing', 'purchasing', 'produksi', 'content', 'digital_marketing', 'shipping'];
  ROLES.forEach((r) => {
    const entry = rawPresence[r];
    const isLive = entry ? (now - entry.lastSeen < 15000) : false; // Aktif dalam 15 detik terakhir
    evaluated[r] = {
      role: r,
      lastSeen: entry?.lastSeen || 0,
      employeeName: entry?.employeeName,
      isOnline: isLive,
    };
  });

  return evaluated;
}

// ==========================================
// WORKSHOP WALKIE-TALKIE (HT) TRANSMISSIONS
// ==========================================
export function getHtTransmissions(
  optionsOrLimit: number | {
    limit?: number;
    sinceId?: string;
    sinceTime?: number;
    channelId?: string;
  } = 30
): { transmissions: HtTransmissionRecord[]; latestId?: string; count: number } {
  const db = getDb();
  const all = db.htTransmissions || [];
  
  let limit = 30;
  let sinceId: string | undefined = undefined;
  let sinceTime: number = 0;
  let channelId: string | undefined = undefined;

  if (typeof optionsOrLimit === 'number') {
    limit = optionsOrLimit;
  } else if (optionsOrLimit) {
    limit = optionsOrLimit.limit || 30;
    sinceId = optionsOrLimit.sinceId;
    sinceTime = optionsOrLimit.sinceTime || 0;
    channelId = optionsOrLimit.channelId;
  }

  let list = all;

  // Filter by channel jika ada spesifik channel
  if (channelId && channelId !== 'all') {
    list = list.filter((t) => t.channelId === channelId || t.channelId === 'all');
  }

  // Delta filtering: jika client mengirim sinceId
  if (sinceId) {
    const idx = list.findIndex((t) => t.id === sinceId);
    if (idx >= 0) {
      list = list.slice(idx + 1);
    } else if (sinceTime > 0) {
      list = list.filter((t) => (t.createdAt || 0) > sinceTime);
    }
  } else if (sinceTime > 0) {
    list = list.filter((t) => (t.createdAt || 0) > sinceTime);
  } else {
    list = list.slice(-limit);
  }

  const latestTx = all[all.length - 1];

  // Optimasi ukuran paket: Hanya 3 transmisi terbaru yang menyertakan data audio base64
  // Riwayat lebih lama cukup metadata & transcriptText agar respon instan (<50ms)
  const result = list.map((t, idx, arr) => {
    const isRecent = idx >= arr.length - 3;
    if (isRecent) return t;
    return {
      ...t,
      audioData: undefined,
    };
  });

  return {
    transmissions: result.reverse(),
    latestId: latestTx ? latestTx.id : undefined,
    count: list.length,
  };
}

export function addHtTransmission(tx: Partial<HtTransmissionRecord>): HtTransmissionRecord {
  const db = getDb();
  const createdAt = tx.createdAt || Date.now();
  const now = new Date(createdAt);
  const timeStr = tx.timestamp || now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).replace('.', ':');
  const newTx: HtTransmissionRecord = {
    id: tx.id || `ht-tx-${createdAt}-${Math.random().toString(36).substring(2, 6)}`,
    senderRole: tx.senderRole || 'owner',
    senderName: tx.senderName || 'Workshop Radio',
    clientSenderId: tx.clientSenderId,
    channelId: tx.channelId || 'all',
    channelName: tx.channelName || 'ALL WORKSHOP',
    timestamp: timeStr,
    durationSeconds: tx.durationSeconds || 3,
    audioData: tx.audioData,
    transcriptText: tx.transcriptText || 'Panggilan Radio HT',
    createdAt: createdAt,
  };

  // Bersihkan audioData lama pada riwayat di atas 6 item agar db.json tetap ringan (<300KB)
  const existing = (db.htTransmissions || []).slice(-30).map((item, idx, arr) => {
    if (idx < arr.length - 6) {
      return { ...item, audioData: undefined };
    }
    return item;
  });

  db.htTransmissions = [...existing, newTx];
  saveDb(db);
  return newTx;
}

// ============================================================================
// Custom Images Katalog Pakaian & Bahan Kain (Khusus Tim Desain)
// ============================================================================
export function getCatalogCustomImages(): Record<string, string> {
  try {
    if (fs.existsSync(CATALOG_IMAGES_FILE)) {
      return JSON.parse(fs.readFileSync(CATALOG_IMAGES_FILE, 'utf-8'));
    }
  } catch {}
  const db = getDb();
  return db.catalogCustomImages || {};
}

export function saveCatalogCustomImage(itemId: string, imageData: string): Record<string, string> {
  const images = getCatalogCustomImages();
  let finalPath = imageData;
  if (imageData && typeof imageData === 'string' && imageData.startsWith('data:')) {
    finalPath = offloadBase64ToDisk(imageData, 'catalog', `cat_${itemId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30)}`);
  }
  images[itemId] = finalPath;
  try {
    fs.writeFileSync(CATALOG_IMAGES_FILE, JSON.stringify(images), 'utf-8');
  } catch (err) {
    console.warn('[DB] Gagal simpan catalog image:', err);
  }
  return images;
}

export function resetCatalogCustomImage(itemId: string): Record<string, string> {
  const images = getCatalogCustomImages();
  if (images[itemId]) {
    delete images[itemId];
    try {
      fs.writeFileSync(CATALOG_IMAGES_FILE, JSON.stringify(images), 'utf-8');
    } catch {}
  }
  return images;
}

// ============================================================================
// Data Karyawan Resmi AL HIJAZ (Central Cloud Persistence & Multi-Device Sync)
// ============================================================================
export function getOfficialEmployeesDb(): ArmeyOfficialEmployee[] {
  const db = getDb();
  let list: ArmeyOfficialEmployee[] = [];
  if (Array.isArray(db.officialEmployees) && db.officialEmployees.length > 0) {
    list = [...db.officialEmployees];
  } else if (Array.isArray(db.employees) && db.employees.length > 0) {
    list = [...db.employees as ArmeyOfficialEmployee[]];
  } else {
    list = [...INITIAL_OFFICIAL_EMPLOYEES];
  }

  // Purge dummy unsplash URLs dari enrolledFaceUrl database & migrasi otomatis password plaintext ke hash scrypt
  let needsDbSave = false;
  list = list.map((emp) => {
    let updatedEmp = emp;
    if (updatedEmp.enrolledFaceUrl && updatedEmp.enrolledFaceUrl.includes('unsplash.com')) {
      needsDbSave = true;
      updatedEmp = { ...updatedEmp, enrolledFaceUrl: '' };
    }
    if (updatedEmp.password && !isPasswordHashed(updatedEmp.password)) {
      needsDbSave = true;
      updatedEmp = { ...updatedEmp, password: hashPassword(updatedEmp.password) };
    }
    return updatedEmp;
  });

  // Pastikan seluruh 9 akun resmi dari INITIAL_OFFICIAL_EMPLOYEES selalu ada
  INITIAL_OFFICIAL_EMPLOYEES.forEach((initEmp) => {
    if (!list.some((v) => v.id === initEmp.id || (v.division === initEmp.division && v.username === initEmp.username))) {
      list.push({
        ...initEmp,
        password: hashPassword(initEmp.password),
      });
      needsDbSave = true;
    }
  });

  if (needsDbSave) {
    saveOfficialEmployeesDb(list);
  }

  return list;
}

export function saveOfficialEmployeesDb(employees: ArmeyOfficialEmployee[]): boolean {
  const db = getDb();
  const current = (Array.isArray(db.officialEmployees) && db.officialEmployees.length > 0)
    ? db.officialEmployees
    : (Array.isArray(db.employees) && db.employees.length > 0)
    ? (db.employees as ArmeyOfficialEmployee[])
    : [];

  const sanitized = employees.map((emp) => {
    const existing = current.find(c => c.id === emp.id);
    let enrolledFace = emp.enrolledFaceUrl;
    // Strip dummy unsplash
    if (enrolledFace && enrolledFace.includes('unsplash.com')) {
      enrolledFace = '';
    }
    // Jika data baru tidak ada wajah, tapi di database sudah ada wajah asli, pertahankan!
    if (!enrolledFace && existing && existing.enrolledFaceUrl && !existing.enrolledFaceUrl.includes('unsplash.com')) {
      enrolledFace = existing.enrolledFaceUrl;
    }

    const rawPassword = (emp.password || '').trim();
    const resolvedPassword =
      rawPassword && rawPassword !== '••••••••' && rawPassword !== '********'
        ? hashPassword(rawPassword)
        : existing?.password
        ? hashPassword(existing.password)
        : hashPassword('alhijaz2026');

    return {
      ...emp,
      password: resolvedPassword,
      avatar: (typeof emp.avatar === 'string' && emp.avatar.length > 1500000)
        ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'
        : emp.avatar,
      enrolledFaceUrl: (typeof enrolledFace === 'string' && enrolledFace.length > 1500000)
        ? ''
        : enrolledFace,
    };
  });
  db.officialEmployees = sanitized;
  db.employees = sanitized;
  saveDb(db);
  return true;
}

// ============================================================================
// Permintaan Bantuan / Lupa Password Divisi (Notifikasi ke Admin)
// ============================================================================
export function getPasswordRequests(): PasswordRequestRecord[] {
  const db = getDb();
  return Array.isArray(db.passwordRequests) ? db.passwordRequests : [];
}

export function addPasswordRequest(req: Omit<PasswordRequestRecord, 'id' | 'requestedAt' | 'status'>): PasswordRequestRecord {
  const db = getDb();
  const list = Array.isArray(db.passwordRequests) ? db.passwordRequests : [];
  
  // Cek apakah sudah ada permintaan pending untuk karyawan ini
  const existingPending = list.find((r) => r.employeeId === req.employeeId && r.status === 'PENDING');
  if (existingPending) {
    existingPending.requestedAt = Date.now();
    existingPending.passwordHint = req.passwordHint || existingPending.passwordHint;
    existingPending.message = req.message || existingPending.message;
    saveDb(db);
    return existingPending;
  }

  const newRecord: PasswordRequestRecord = {
    ...req,
    id: `pwd-req-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    requestedAt: Date.now(),
    status: 'PENDING',
  };

  db.passwordRequests = [newRecord, ...list].slice(0, 50);
  saveDb(db);
  return newRecord;
}

export function resolvePasswordRequest(id: string): boolean {
  const db = getDb();
  const list = Array.isArray(db.passwordRequests) ? db.passwordRequests : [];
  const idx = list.findIndex((r) => r.id === id);
  if (idx !== -1) {
    list[idx].status = 'RESOLVED';
    list[idx].resolvedAt = Date.now();
    db.passwordRequests = list;
    saveDb(db);
    return true;
  }
  return false;
}

// ============================================================================
// Konfigurasi Gemini Vision AI Key
// ============================================================================
export function getGeminiApiKeyDb(): string {
  const db = getDb();
  return (db.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
}

export function saveGeminiApiKeyDb(key: string): boolean {
  const db = getDb();
  db.geminiApiKey = key.trim();
  saveDb(db);
  return true;
}

// ============================================================================
// Multi-Device Sinkronisasi Database Konsumen (CRM)
// ============================================================================
export function getCustomersDb(): ManualCustomerRecord[] {
  const db = getDb();
  return Array.isArray(db.customers) ? db.customers : [];
}

export function saveCustomerDb(cust: ManualCustomerRecord): ManualCustomerRecord {
  const db = getDb();
  if (!Array.isArray(db.customers)) {
    db.customers = [];
  }
  const cleanPhone = (cust.phone || '').replace(/[^0-9]/g, '');
  const cleanName = (cust.name || '').trim().toLowerCase();

  const idx = db.customers.findIndex((c) => {
    if (c.id && cust.id && c.id === cust.id) return true;
    const cPhone = (c.phone || '').replace(/[^0-9]/g, '');
    if (cleanPhone && cPhone && cleanPhone === cPhone) return true;
    const cName = (c.name || '').trim().toLowerCase();
    if (cleanName && cName && cleanName === cName) return true;
    return false;
  });

  if (idx >= 0) {
    db.customers[idx] = { ...db.customers[idx], ...cust };
  } else {
    db.customers = [cust, ...db.customers];
  }
  saveDb(db);
  return cust;
}

export function deleteCustomerDb(idOrKey: string): boolean {
  const db = getDb();
  if (!Array.isArray(db.customers) || db.customers.length === 0) return false;
  const cleanKey = idOrKey.trim().toLowerCase();
  const cleanNum = cleanKey.replace(/[^0-9]/g, '');

  const before = db.customers.length;
  db.customers = db.customers.filter((c) => {
    if (c.id && c.id.toLowerCase() === cleanKey) return false;
    if (c.name && c.name.toLowerCase() === cleanKey) return false;
    const cNum = (c.phone || '').replace(/[^0-9]/g, '');
    if (cleanNum && cNum && (cNum === cleanNum || cNum.includes(cleanNum) || cleanNum.includes(cNum))) return false;
    return true;
  });

  const deleted = db.customers.length < before;
  if (deleted) {
    saveDb(db);
  }
  return deleted;
}

// ============================================================================
// Master Data Acuan HPP Bahan & Ongkos Produksi (Cloud DB Persistence)
// ============================================================================
export function getHppConfigsDb(): ProductHppConfig[] {
  const db = getDb();
  if (Array.isArray(db.hppConfigs) && db.hppConfigs.length > 0) {
    return db.hppConfigs;
  }
  return DEFAULT_HPP_CONFIGS;
}

export function saveHppConfigsDb(configs: ProductHppConfig[]): ProductHppConfig[] {
  const db = getDb();
  db.hppConfigs = configs;
  saveDb(db);
  return configs;
}

// ============================================================================
// Master Data Katalog Produk Pakaian & Bahan Baku (Single Source of Truth)
// ============================================================================
export function getCatalogMasterDb(): {
  products: string[];
  fabrics: string[];
  customDetails: Record<string, any>;
  customPrices: Record<string, string>;
} {
  const db = getDb();
  return {
    products: Array.isArray(db.catalogProductTypes) && db.catalogProductTypes.length > 0 ? db.catalogProductTypes : DEFAULT_PRODUCT_TYPES,
    fabrics: Array.isArray(db.catalogFabricOptions) && db.catalogFabricOptions.length > 0 ? db.catalogFabricOptions : DEFAULT_FABRIC_OPTIONS,
    customDetails: db.catalogCustomDetails && typeof db.catalogCustomDetails === 'object' ? db.catalogCustomDetails : {},
    customPrices: db.catalogCustomPrices && typeof db.catalogCustomPrices === 'object' ? db.catalogCustomPrices : {},
  };
}

export function saveCatalogMasterDb(
  products?: string[],
  fabrics?: string[],
  customDetails?: Record<string, any>,
  customPrices?: Record<string, string>
): {
  products: string[];
  fabrics: string[];
  customDetails: Record<string, any>;
  customPrices: Record<string, string>;
} {
  const db = getDb();
  if (Array.isArray(products) && products.length > 0) {
    const valid = products.filter((p) => {
      if (!p || typeof p !== 'string') return false;
      if (p === 'Opsi Sendiri') return true;
      return OFFICIAL_MASTER_PRODUCT_NAMES.has(p.toLowerCase().trim());
    });
    db.catalogProductTypes = valid.length > 0 ? valid : DEFAULT_PRODUCT_TYPES;
  } else if (!Array.isArray(db.catalogProductTypes) || db.catalogProductTypes.length === 0) {
    db.catalogProductTypes = DEFAULT_PRODUCT_TYPES;
  }

  if (Array.isArray(fabrics) && fabrics.length > 0) {
    const valid = fabrics.filter((f) => {
      if (!f || typeof f !== 'string') return false;
      if (f === 'Opsi Bahan Sendiri') return true;
      return OFFICIAL_MASTER_MATERIAL_NAMES.has(f.toLowerCase().trim());
    });
    db.catalogFabricOptions = valid.length > 0 ? valid : DEFAULT_FABRIC_OPTIONS;
  } else if (!Array.isArray(db.catalogFabricOptions) || db.catalogFabricOptions.length === 0) {
    db.catalogFabricOptions = DEFAULT_FABRIC_OPTIONS;
  }

  if (customDetails && typeof customDetails === 'object') {
    db.catalogCustomDetails = { ...(db.catalogCustomDetails || {}), ...customDetails };
  }
  if (customPrices && typeof customPrices === 'object') {
    db.catalogCustomPrices = { ...(db.catalogCustomPrices || {}), ...customPrices };
  }
  saveDb(db);
  return {
    products: Array.isArray(db.catalogProductTypes) ? db.catalogProductTypes : DEFAULT_PRODUCT_TYPES,
    fabrics: Array.isArray(db.catalogFabricOptions) ? db.catalogFabricOptions : DEFAULT_FABRIC_OPTIONS,
    customDetails: db.catalogCustomDetails || {},
    customPrices: db.catalogCustomPrices || {},
  };
}

// ==========================================
// MASTER DATA ARCHITECTURE (3 KATEGORI & HPP)
// ==========================================
export function getMasterDataArchitectureDb(): any {
  const db = getDb();
  return db.masterDataArchitecture || null;
}

export function saveMasterDataArchitectureDb(state: any): any {
  const db = getDb();
  db.masterDataArchitecture = state;
  saveDb(db);
  return db.masterDataArchitecture;
}

// ==========================================
// EMPLOYEE HR REQUESTS (OVERTIME, REIMBURSE, KASBON)
// ==========================================
export function getEmployeeRequestsDb(): {
  overtimeRequests: any[];
  reimburseRequests: any[];
  kasbonRequests: any[];
} {
  const db = getDb();
  return {
    overtimeRequests: Array.isArray(db.overtimeRequests) ? db.overtimeRequests : [],
    reimburseRequests: Array.isArray(db.reimburseRequests) ? db.reimburseRequests : [],
    kasbonRequests: Array.isArray(db.kasbonRequests) ? db.kasbonRequests : [],
  };
}

export function saveEmployeeRequestDb(
  type: 'overtime' | 'reimburse' | 'kasbon',
  data: any
): any {
  const db = getDb();
  if (!data) return null;

  if (type === 'overtime') {
    if (!Array.isArray(db.overtimeRequests)) db.overtimeRequests = [];
    const idx = db.overtimeRequests.findIndex((r: any) => r.id === data.id);
    if (idx >= 0) {
      db.overtimeRequests[idx] = { ...db.overtimeRequests[idx], ...data };
    } else {
      db.overtimeRequests.unshift(data);
    }
  } else if (type === 'reimburse') {
    if (!Array.isArray(db.reimburseRequests)) db.reimburseRequests = [];
    const idx = db.reimburseRequests.findIndex((r: any) => r.id === data.id);
    if (idx >= 0) {
      db.reimburseRequests[idx] = { ...db.reimburseRequests[idx], ...data };
    } else {
      db.reimburseRequests.unshift(data);
    }
  } else if (type === 'kasbon') {
    if (!Array.isArray(db.kasbonRequests)) db.kasbonRequests = [];
    const idx = db.kasbonRequests.findIndex((r: any) => r.id === data.id);
    if (idx >= 0) {
      db.kasbonRequests[idx] = { ...db.kasbonRequests[idx], ...data };
    } else {
      db.kasbonRequests.unshift(data);
    }
  }

  saveDb(db);
  return data;
}

export function updateEmployeeRequestStatusDb(
  type: 'overtime' | 'reimburse' | 'kasbon',
  id: string,
  updates: Record<string, any>
): any {
  const db = getDb();
  let updatedItem = null;

  if (type === 'overtime') {
    if (!Array.isArray(db.overtimeRequests)) db.overtimeRequests = [];
    const idx = db.overtimeRequests.findIndex((r: any) => r.id === id);
    if (idx >= 0) {
      db.overtimeRequests[idx] = { ...db.overtimeRequests[idx], ...updates };
      updatedItem = db.overtimeRequests[idx];
    }
  } else if (type === 'reimburse') {
    if (!Array.isArray(db.reimburseRequests)) db.reimburseRequests = [];
    const idx = db.reimburseRequests.findIndex((r: any) => r.id === id);
    if (idx >= 0) {
      db.reimburseRequests[idx] = { ...db.reimburseRequests[idx], ...updates };
      updatedItem = db.reimburseRequests[idx];
    }
  } else if (type === 'kasbon') {
    if (!Array.isArray(db.kasbonRequests)) db.kasbonRequests = [];
    const idx = db.kasbonRequests.findIndex((r: any) => r.id === id);
    if (idx >= 0) {
      db.kasbonRequests[idx] = { ...db.kasbonRequests[idx], ...updates };
      updatedItem = db.kasbonRequests[idx];
    }
  }

  if (updatedItem) {
    saveDb(db);
  }
  return updatedItem;
}

export function syncMultipleEmployeeRequestsDb(data: {
  overtimeRequests?: any[];
  reimburseRequests?: any[];
  kasbonRequests?: any[];
}): boolean {
  const db = getDb();
  let changed = false;

  if (Array.isArray(data.overtimeRequests) && data.overtimeRequests.length > 0) {
    if (!Array.isArray(db.overtimeRequests)) db.overtimeRequests = [];
    data.overtimeRequests.forEach((req) => {
      const idx = db.overtimeRequests!.findIndex((r: any) => r.id === req.id);
      if (idx >= 0) {
        const existing = db.overtimeRequests![idx];
        // Lindungi status server: jika sudah APPROVED atau REJECTED, jangan pernah di-revert ke PENDING dari client
        const serverIsFinal = existing.status === 'APPROVED' || existing.status === 'REJECTED';
        const clientStatus = req.status;
        const finalStatus = (serverIsFinal && clientStatus === 'PENDING')
          ? existing.status
          : (clientStatus || existing.status);

        db.overtimeRequests![idx] = { 
          ...existing, 
          ...req, 
          status: finalStatus,
          approvedBy: existing.approvedBy || req.approvedBy
        };
      } else {
        db.overtimeRequests!.unshift(req);
      }
    });
    changed = true;
  }

  if (Array.isArray(data.reimburseRequests) && data.reimburseRequests.length > 0) {
    if (!Array.isArray(db.reimburseRequests)) db.reimburseRequests = [];
    data.reimburseRequests.forEach((req) => {
      const idx = db.reimburseRequests!.findIndex((r: any) => r.id === req.id);
      if (idx >= 0) {
        const existing = db.reimburseRequests![idx];
        // Lindungi status server: jika sudah DISBURSED atau REJECTED, jangan pernah di-revert ke SUBMITTED dari client
        const serverIsFinal = existing.status === 'DISBURSED' || existing.status === 'REJECTED';
        const clientStatus = req.status;
        const finalStatus = (serverIsFinal && clientStatus === 'SUBMITTED')
          ? existing.status
          : (clientStatus || existing.status);

        db.reimburseRequests![idx] = { 
          ...existing, 
          ...req, 
          status: finalStatus,
          disbursedDate: existing.disbursedDate || req.disbursedDate
        };
      } else {
        db.reimburseRequests!.unshift(req);
      }
    });
    changed = true;
  }

  if (Array.isArray(data.kasbonRequests) && data.kasbonRequests.length > 0) {
    if (!Array.isArray(db.kasbonRequests)) db.kasbonRequests = [];
    data.kasbonRequests.forEach((req) => {
      const idx = db.kasbonRequests!.findIndex((r: any) => r.id === req.id);
      if (idx >= 0) {
        const existing = db.kasbonRequests![idx];
        // Lindungi status server: jika sudah APPROVED, REJECTED, atau PAID_OFF, jangan di-revert ke PENDING_APPROVAL
        const serverIsFinal = existing.status === 'APPROVED' || existing.status === 'REJECTED' || existing.status === 'PAID_OFF';
        const clientStatus = req.status;
        const finalStatus = (serverIsFinal && clientStatus === 'PENDING_APPROVAL')
          ? existing.status
          : (clientStatus || existing.status);

        db.kasbonRequests![idx] = { 
          ...existing, 
          ...req, 
          status: finalStatus,
          remainingBalance: typeof existing.remainingBalance === 'number' ? existing.remainingBalance : req.remainingBalance
        };
      } else {
        db.kasbonRequests!.unshift(req);
      }
    });
    changed = true;
  }

  if (changed) {
    saveDb(db);
  }
  return true;
}

// ==========================================
// ACCOUNTING (NERACA, ASET TETAP & UTANG VENDOR)
// ==========================================
export function getAccountingDataDb(): {
  fixedAssets: any[];
  vendorPayables: any[];
} {
  const db = getDb();
  return {
    fixedAssets: Array.isArray(db.fixedAssets) ? db.fixedAssets : [],
    vendorPayables: Array.isArray(db.vendorPayables) ? db.vendorPayables : [],
  };
}

export function saveFixedAssetsDb(assets: any[]): any[] {
  const db = getDb();
  db.fixedAssets = Array.isArray(assets) ? assets : [];
  saveDb(db);
  return db.fixedAssets;
}

export function saveVendorPayablesDb(payables: any[]): any[] {
  const db = getDb();
  db.vendorPayables = Array.isArray(payables) ? payables : [];
  saveDb(db);
  return db.vendorPayables;
}

// ==========================================
// SYSTEM SETTINGS & COMPANY PROFILE
// ==========================================
export function getSystemSettingsDb(): any {
  const db = getDb();
  return db.systemSettings || null;
}

export function saveSystemSettingsDb(settings: any): any {
  const db = getDb();
  db.systemSettings = settings;
  saveDb(db);
  flushDbToDisk();
  broadcastRealtimeUpdate({ type: 'SYSTEM_SETTINGS_UPDATE', entity: 'system_settings' });
  return db.systemSettings;
}

// ==========================================
// SPONSORSHIP & PARTNERSHIP PROPOSALS
// ==========================================
export function getSponsorshipProposalsDb(): any[] {
  const db = getDb();
  if (!Array.isArray(db.sponsorshipProposals)) {
    db.sponsorshipProposals = [];
  }
  return db.sponsorshipProposals;
}

export function saveSponsorshipProposalDb(proposal: any): any {
  const db = getDb();
  if (!Array.isArray(db.sponsorshipProposals)) {
    db.sponsorshipProposals = [];
  }
  
  const existingIdx = db.sponsorshipProposals.findIndex((p: any) => p.id === proposal.id);
  if (existingIdx >= 0) {
    db.sponsorshipProposals[existingIdx] = { ...db.sponsorshipProposals[existingIdx], ...proposal };
  } else {
    db.sponsorshipProposals.unshift(proposal);
  }
  saveDb(db);
  broadcastRealtimeUpdate({ 
    type: 'SPONSORSHIP_UPDATE', 
    entity: 'sponsorship', 
    action: existingIdx >= 0 ? 'UPDATE' : 'CREATE',
    proposal 
  });
  return proposal;
}

export function updateSponsorshipStatusDb(id: string, updateData: {
  status: string;
  meetingType?: string;
  meetingDate?: string;
  approvalNotes?: string;
  rejectionReason?: string;
  handledBy?: string;
}): any | null {
  const db = getDb();
  if (!Array.isArray(db.sponsorshipProposals)) {
    db.sponsorshipProposals = [];
  }
  const item = db.sponsorshipProposals.find((p: any) => p.id === id);
  if (!item) return null;

  Object.assign(item, updateData, { handledAt: new Date().toISOString() });
  saveDb(db);
  broadcastRealtimeUpdate({ 
    type: 'SPONSORSHIP_UPDATE', 
    entity: 'sponsorship', 
    action: 'STATUS_CHANGE',
    proposal: item 
  });
  return item;
}

export function deleteSponsorshipProposalDb(id: string): boolean {
  const db = getDb();
  if (!Array.isArray(db.sponsorshipProposals)) return false;
  const initialLen = db.sponsorshipProposals.length;
  db.sponsorshipProposals = db.sponsorshipProposals.filter((p: any) => p.id !== id);
  if (db.sponsorshipProposals.length !== initialLen) {
    saveDb(db);
    broadcastRealtimeUpdate({ 
      type: 'SPONSORSHIP_UPDATE', 
      entity: 'sponsorship', 
      action: 'DELETE',
      id 
    });
    return true;
  }
  return false;
}

export function clearAllSponsorshipProposalsDb(): void {
  const db = getDb();
  db.sponsorshipProposals = [];
  saveDb(db);
  broadcastRealtimeUpdate({ 
    type: 'SPONSORSHIP_UPDATE', 
    entity: 'sponsorship', 
    action: 'CLEAR_ALL' 
  });
}

// ==========================================
// PRODUCTION FLOOR (MEJA PRODUKSI, ALOKASI SPK & BORONGAN) DB
// ==========================================

export interface ProductionFloorDbPayload {
  workstations: any[];
  deletedWorkstationIds: string[];
  allocations: any[];
  deletedAllocationIds: string[];
  boronganRecords: any[];
  deletedBoronganIds: string[];
}

function normalizeExactIds(list: any): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of list) {
    const id = String(raw || '').trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

function mergeSyncedEntities(
  serverList: any[],
  incomingList: any[],
  serverDeletedIds: string[],
  incomingDeletedIds: string[]
): { merged: any[]; mergedDeletedIds: string[]; changed: boolean } {
  const cleanServerDeleted = normalizeExactIds(serverDeletedIds);
  const mergedDeletedIds = normalizeExactIds([...cleanServerDeleted, ...(Array.isArray(incomingDeletedIds) ? incomingDeletedIds : [])]);
  const deletedSet = new Set(mergedDeletedIds);
  let changed = mergedDeletedIds.length !== cleanServerDeleted.length;

  const mergedMap = new Map<string, any>();
  for (const item of Array.isArray(serverList) ? serverList : []) {
    const id = String(item?.id || '').trim();
    if (!id) continue;
    if (deletedSet.has(id)) {
      changed = true;
      continue;
    }
    mergedMap.set(id, item);
  }

  for (const item of Array.isArray(incomingList) ? incomingList : []) {
    const id = String(item?.id || '').trim();
    if (!id || deletedSet.has(id)) continue;
    const existing = mergedMap.get(id);
    if (!existing) {
      mergedMap.set(id, item);
      changed = true;
      continue;
    }
    const existingTs = Number(existing.updatedAt || 0);
    const incomingTs = Number(item.updatedAt || 0);
    if (incomingTs > existingTs) {
      if (JSON.stringify(existing) !== JSON.stringify(item)) {
        changed = true;
      }
      mergedMap.set(id, item);
    }
  }

  return {
    merged: Array.from(mergedMap.values()),
    mergedDeletedIds,
    changed,
  };
}

function upsertItemInList(
  list: any[],
  deletedIds: string[],
  item: any
): { nextList: any[]; nextDeletedIds: string[] } {
  const id = String(item?.id || '').trim();
  if (!id) {
    return {
      nextList: Array.isArray(list) ? list : [],
      nextDeletedIds: normalizeExactIds(deletedIds),
    };
  }
  const normalizedItem = { ...item, id, updatedAt: Number(item.updatedAt || Date.now()) };
  const current = Array.isArray(list) ? [...list] : [];
  const idx = current.findIndex((entry) => String(entry?.id || '').trim() === id);
  if (idx >= 0) {
    current[idx] = normalizedItem;
  } else {
    current.push(normalizedItem);
  }
  const nextDeletedIds = normalizeExactIds(deletedIds).filter((delId) => delId !== id);
  return { nextList: current, nextDeletedIds };
}

function deleteItemFromList(
  list: any[],
  deletedIds: string[],
  id: string
): { nextList: any[]; nextDeletedIds: string[]; changed: boolean } {
  const targetId = String(id || '').trim();
  const current = Array.isArray(list) ? list : [];
  const nextList = current.filter((entry) => String(entry?.id || '').trim() !== targetId);
  const currentDeleted = normalizeExactIds(deletedIds);
  const nextDeletedIds = targetId ? normalizeExactIds([...currentDeleted, targetId]) : currentDeleted;
  const changed = nextList.length !== current.length || nextDeletedIds.length !== currentDeleted.length;
  return { nextList, nextDeletedIds, changed };
}

export function getProductionFloorDb(): ProductionFloorDbPayload {
  const db = getDb();
  return {
    workstations: Array.isArray(db.productionWorkstations) ? db.productionWorkstations : [],
    deletedWorkstationIds: normalizeExactIds(db.deletedWorkstationIds),
    allocations: Array.isArray(db.productionJobAllocations) ? db.productionJobAllocations : [],
    deletedAllocationIds: normalizeExactIds(db.deletedAllocationIds),
    boronganRecords: Array.isArray(db.boronganWorkRecords) ? db.boronganWorkRecords : [],
    deletedBoronganIds: normalizeExactIds(db.deletedBoronganIds),
  };
}

export function mergeAndSaveProductionFloorDb(
  payload: Partial<ProductionFloorDbPayload>
): ProductionFloorDbPayload {
  const db = getDb();

  const wsMerge = mergeSyncedEntities(
    db.productionWorkstations || [],
    payload.workstations || [],
    db.deletedWorkstationIds || [],
    payload.deletedWorkstationIds || []
  );
  const allocMerge = mergeSyncedEntities(
    db.productionJobAllocations || [],
    payload.allocations || [],
    db.deletedAllocationIds || [],
    payload.deletedAllocationIds || []
  );
  const boronganMerge = mergeSyncedEntities(
    db.boronganWorkRecords || [],
    payload.boronganRecords || [],
    db.deletedBoronganIds || [],
    payload.deletedBoronganIds || []
  );

  const anyChanged = wsMerge.changed || allocMerge.changed || boronganMerge.changed;
  if (anyChanged) {
    db.productionWorkstations = wsMerge.merged;
    db.deletedWorkstationIds = wsMerge.mergedDeletedIds;
    db.productionJobAllocations = allocMerge.merged;
    db.deletedAllocationIds = allocMerge.mergedDeletedIds;
    db.boronganWorkRecords = boronganMerge.merged;
    db.deletedBoronganIds = boronganMerge.mergedDeletedIds;
    saveDb(db);
    broadcastRealtimeUpdate({
      type: 'PRODUCTION_FLOOR_UPDATE',
      entity: 'production_floor',
      action: 'SYNC_MERGE',
    });
  }

  return {
    workstations: wsMerge.merged,
    deletedWorkstationIds: wsMerge.mergedDeletedIds,
    allocations: allocMerge.merged,
    deletedAllocationIds: allocMerge.mergedDeletedIds,
    boronganRecords: boronganMerge.merged,
    deletedBoronganIds: boronganMerge.mergedDeletedIds,
  };
}

export function upsertProductionWorkstationDb(workstation: any): ProductionFloorDbPayload {
  const db = getDb();
  const { nextList, nextDeletedIds } = upsertItemInList(
    db.productionWorkstations || [],
    db.deletedWorkstationIds || [],
    workstation
  );
  db.productionWorkstations = nextList;
  db.deletedWorkstationIds = nextDeletedIds;
  saveDb(db);
  broadcastRealtimeUpdate({
    type: 'PRODUCTION_FLOOR_UPDATE',
    entity: 'workstation',
    action: 'UPSERT',
    id: workstation?.id,
  });
  return getProductionFloorDb();
}

export function deleteProductionWorkstationDb(id: string): ProductionFloorDbPayload {
  const db = getDb();
  const { nextList, nextDeletedIds, changed } = deleteItemFromList(
    db.productionWorkstations || [],
    db.deletedWorkstationIds || [],
    id
  );
  if (changed) {
    db.productionWorkstations = nextList;
    db.deletedWorkstationIds = nextDeletedIds;
    saveDb(db);
    broadcastRealtimeUpdate({
      type: 'PRODUCTION_FLOOR_UPDATE',
      entity: 'workstation',
      action: 'DELETE',
      id,
    });
  }
  return getProductionFloorDb();
}

export function upsertProductionAllocationsDb(allocations: any[]): ProductionFloorDbPayload {
  const db = getDb();
  let list = Array.isArray(db.productionJobAllocations) ? [...db.productionJobAllocations] : [];
  let deletedIds = normalizeExactIds(db.deletedAllocationIds);
  for (const alloc of Array.isArray(allocations) ? allocations : []) {
    const res = upsertItemInList(list, deletedIds, alloc);
    list = res.nextList;
    deletedIds = res.nextDeletedIds;
  }
  db.productionJobAllocations = list;
  db.deletedAllocationIds = deletedIds;
  saveDb(db);
  broadcastRealtimeUpdate({
    type: 'PRODUCTION_FLOOR_UPDATE',
    entity: 'allocation',
    action: 'UPSERT_BATCH',
  });
  return getProductionFloorDb();
}

export function deleteProductionAllocationDb(id: string): ProductionFloorDbPayload {
  const db = getDb();
  const cleanId = String(id || '').trim();
  const { nextList, nextDeletedIds, changed } = deleteItemFromList(
    db.productionJobAllocations || [],
    db.deletedAllocationIds || [],
    cleanId
  );
  let anyChanged = changed;
  db.productionJobAllocations = nextList;
  db.deletedAllocationIds = nextDeletedIds;

  // Hapus juga record borongan terkait
  const borKey = `bor-floor-${cleanId}`;
  const prevBorLen = (db.boronganWorkRecords || []).length;
  db.boronganWorkRecords = (db.boronganWorkRecords || []).filter((b: any) => b.id !== borKey && b.id !== cleanId);
  if (!Array.isArray(db.deletedBoronganIds)) db.deletedBoronganIds = [];
  if (!db.deletedBoronganIds.includes(borKey)) db.deletedBoronganIds.push(borKey);
  if (!db.deletedBoronganIds.includes(cleanId)) db.deletedBoronganIds.push(cleanId);
  if (db.boronganWorkRecords.length !== prevBorLen) anyChanged = true;

  // Cascade hapus transaksi kas terkait (tx-upah-sabtuan-...)
  if (!Array.isArray(db.deletedTransactionIds)) db.deletedTransactionIds = [];
  const deletedTxList = db.deletedTransactionIds;
  const prevTxLen = (db.transactions || []).length;
  db.transactions = (db.transactions || []).filter((t: any) => {
    const tId = String(t.id || '');
    const isMatch = (cleanId && cleanId.length > 5 && tId.includes(cleanId)) ||
                    tId.includes(borKey) ||
                    tId === `tx-upah-sabtuan-${cleanId}` ||
                    tId === `tx-slip-${cleanId}` ||
                    tId.startsWith(`tx-upah-sabtuan-${cleanId}`) ||
                    tId.startsWith(`tx-prod-auto-${cleanId}`);
    if (isMatch) {
      if (!deletedTxList.includes(tId)) {
        deletedTxList.push(tId);
      }
      return false;
    }
    return true;
  });
  if (db.transactions.length !== prevTxLen) anyChanged = true;

  if (anyChanged) {
    saveDb(db);
    broadcastRealtimeUpdate({
      type: 'PRODUCTION_FLOOR_UPDATE',
      entity: 'allocation',
      action: 'DELETE',
      id: cleanId,
    });
  }
  return getProductionFloorDb();
}

export function clearAllProductionAllocationsDb(): ProductionFloorDbPayload {
  const db = getDb();
  const existingIds = (db.productionJobAllocations || [])
    .map((a: any) => String(a?.id || '').trim())
    .filter(Boolean);
  const nextDeleted = normalizeExactIds([...(db.deletedAllocationIds || []), ...existingIds]);
  if ((db.productionJobAllocations || []).length > 0 || nextDeleted.length !== (db.deletedAllocationIds || []).length) {
    db.productionJobAllocations = [];
    db.deletedAllocationIds = nextDeleted;
    saveDb(db);
    broadcastRealtimeUpdate({
      type: 'PRODUCTION_FLOOR_UPDATE',
      entity: 'allocation',
      action: 'CLEAR_ALL',
    });
  }
  return getProductionFloorDb();
}

export function upsertBoronganRecordDb(record: any): ProductionFloorDbPayload {
  const db = getDb();
  const { nextList, nextDeletedIds } = upsertItemInList(
    db.boronganWorkRecords || [],
    db.deletedBoronganIds || [],
    record
  );
  db.boronganWorkRecords = nextList;
  db.deletedBoronganIds = nextDeletedIds;
  saveDb(db);
  broadcastRealtimeUpdate({
    type: 'PRODUCTION_FLOOR_UPDATE',
    entity: 'borongan',
    action: 'UPSERT',
    id: record?.id,
  });
  return getProductionFloorDb();
}

export function deleteBoronganRecordDb(id: string): ProductionFloorDbPayload {
  const db = getDb();
  const cleanId = String(id || '').trim();
  const allocId = cleanId.startsWith('bor-floor-') ? cleanId.replace('bor-floor-', '') : '';

  const { nextList, nextDeletedIds, changed } = deleteItemFromList(
    db.boronganWorkRecords || [],
    db.deletedBoronganIds || [],
    cleanId
  );
  let anyChanged = changed;
  db.boronganWorkRecords = nextList;
  db.deletedBoronganIds = nextDeletedIds;

  // Cascade hapus transaksi kas terkait dari db.transactions jika ada
  if (!Array.isArray(db.deletedTransactionIds)) db.deletedTransactionIds = [];
  const deletedTxList = db.deletedTransactionIds;
  const prevTxLen = (db.transactions || []).length;
  db.transactions = (db.transactions || []).filter((t: any) => {
    const tId = String(t.id || '');
    const isMatch = tId.includes(cleanId) ||
                    (allocId && allocId.length > 5 && tId.includes(allocId)) ||
                    tId === `tx-upah-sabtuan-${cleanId}` ||
                    tId === `tx-slip-${cleanId}` ||
                    (allocId && tId.startsWith(`tx-upah-sabtuan-${allocId}`)) ||
                    (allocId && tId.startsWith(`tx-prod-auto-${allocId}`));
    if (isMatch) {
      if (!deletedTxList.includes(tId)) {
        deletedTxList.push(tId);
      }
      return false;
    }
    return true;
  });
  if (db.transactions.length !== prevTxLen) anyChanged = true;

  if (anyChanged) {
    saveDb(db);
    broadcastRealtimeUpdate({
      type: 'PRODUCTION_FLOOR_UPDATE',
      entity: 'borongan',
      action: 'DELETE',
      id: cleanId,
    });
  }
  return getProductionFloorDb();
}

// ==========================================
// GARMENT FACTORY SOP & LINE BALANCING SUITE
// ==========================================
export function getGarmentSopDataDb(): GarmentSopStatePayload {
  const db = getDb();
  return db.garmentSopData || INITIAL_GARMENT_SOP_DATA;
}

export function saveGarmentSopDataDb(payload: GarmentSopStatePayload): GarmentSopStatePayload {
  const db = getDb();
  const nextData: GarmentSopStatePayload = {
    orders: Array.isArray(payload.orders) ? payload.orders : [],
    samples: Array.isArray(payload.samples) ? payload.samples : [],
    activities: Array.isArray(payload.activities) ? payload.activities : [],
    praCuttingChecks: Array.isArray(payload.praCuttingChecks) ? payload.praCuttingChecks : [],
    hourlyLogs: Array.isArray(payload.hourlyLogs) ? payload.hourlyLogs : [],
    qcPermaks: Array.isArray(payload.qcPermaks) ? payload.qcPermaks : [],
    finishingPackings: Array.isArray(payload.finishingPackings) ? payload.finishingPackings : [],
    massProductionDossiers:
      payload.massProductionDossiers && typeof payload.massProductionDossiers === 'object'
        ? payload.massProductionDossiers
        : (db.garmentSopData?.massProductionDossiers || {}),
    cmtPrepFlows:
      payload.cmtPrepFlows && typeof payload.cmtPrepFlows === 'object'
        ? payload.cmtPrepFlows
        : (db.garmentSopData?.cmtPrepFlows || {}),
    commercialFixOrders:
      payload.commercialFixOrders && typeof payload.commercialFixOrders === 'object'
        ? payload.commercialFixOrders
        : (db.garmentSopData?.commercialFixOrders || {}),
    buyerProfiles: Array.isArray(payload.buyerProfiles)
      ? payload.buyerProfiles
      : (db.garmentSopData?.buyerProfiles || []),
    brandMasters: Array.isArray(payload.brandMasters)
      ? payload.brandMasters
      : (db.garmentSopData?.brandMasters || []),
    supplierProfiles: Array.isArray(payload.supplierProfiles)
      ? payload.supplierProfiles
      : (db.garmentSopData?.supplierProfiles || []),
    arMonitoringItems: Array.isArray(payload.arMonitoringItems)
      ? payload.arMonitoringItems
      : (db.garmentSopData?.arMonitoringItems || []),
    quotationItems: Array.isArray(payload.quotationItems)
      ? payload.quotationItems
      : (db.garmentSopData?.quotationItems || []),
    styleMasters:
      payload.styleMasters && typeof payload.styleMasters === 'object'
        ? payload.styleMasters
        : (db.garmentSopData?.styleMasters || {}),
    technicalHppSheets: Array.isArray(payload.technicalHppSheets)
      ? payload.technicalHppSheets
      : (db.garmentSopData?.technicalHppSheets || []),
    updatedAt: new Date().toISOString(),
  };
  db.garmentSopData = nextData;
  saveDb(db);
  flushDbToDisk();
  broadcastRealtimeUpdate({ type: 'GARMENT_SOP_UPDATE', entity: 'garment_sop' });
  return nextData;
}

// ==========================================
// ORDER MANAGEMENT & MANAGE INVENTORY SYNC
// ==========================================
export function getOperationsDataDb(): OperationsSyncPayload {
  const db = getDb();
  return db.operationsData || INITIAL_OPERATIONS_DATA;
}

export function saveOperationsDataDb(payload: Partial<OperationsSyncPayload>): OperationsSyncPayload {
  const db = getDb();
  const current = db.operationsData || INITIAL_OPERATIONS_DATA;
  const nextData: OperationsSyncPayload = {
    bookings: Array.isArray(payload.bookings) ? payload.bookings : current.bookings,
    budgets: Array.isArray(payload.budgets) ? payload.budgets : current.budgets,
    units: Array.isArray(payload.units) ? payload.units : current.units,
    accessories: Array.isArray(payload.accessories) ? payload.accessories : current.accessories,
    accessoryOrders: Array.isArray(payload.accessoryOrders) ? payload.accessoryOrders : current.accessoryOrders,
    updatedAt: new Date().toISOString(),
  };
  db.operationsData = nextData;
  saveDb(db);
  flushDbToDisk();
  broadcastRealtimeUpdate({ type: 'OPERATIONS_SYNC_UPDATE', entity: 'operations' });
  return nextData;
}





