import { GarmentSopOrder } from './garmentSopTypes';

export type FabricTestStatus = 'PENDING' | 'PASS' | 'CONDITIONAL' | 'FAIL';

export interface StyleBomItem {
  id: string;
  materialName: string;
  category: 'Kain Utama' | 'Kain Kombinasi/Furing' | 'Aksesoris' | 'Packing';
  provider?: 'Buyer' | 'Garment';
  colorway: string; // e.g., 'All Color' or 'Black'
  sizeScope: string; // e.g., 'All Size' or 'S / M / L / XL / XXL'
  consumptionPerPcs: number;
  unit: string;
  unitCost: number;
  supplierHint: string;
  readyQty?: number;
  isReadyChecked?: boolean;
  notes?: string;
}

export interface PpicCapacityPlan {
  assignedLine: 'Line 1' | 'Line 2' | 'Line 3' | 'Multi-Line';
  operatorsAssigned: number;
  smvMinutes: number;
  targetEfficiencyPercent: number;
  workHoursPerDay: number;
  plannedStartDate: string;
  dueDate: string;
}

export interface StyleMasterRecord {
  orderId: string;
  styleNumber: string;
  styleName: string;
  gender: 'Women' | 'Men' | 'Kids' | 'Unisex';
  season: string;
  year: string;
  fabricCode: string; // e.g., B.1 / B.2 / B.3
  fabricSpec: string;
  colorways: string[];
  fabricTestStatus: FabricTestStatus;
  fabricTestNote: string;
  panelCheckDone: boolean;
  panelCheckNote: string;
  techPackUrl: string;
  sizeChartNote: string;
  bomItems: StyleBomItem[];
  ppicCapacity: PpicCapacityPlan;
  updatedAt: string;
}

export interface CapacityEvaluationResult {
  dailyOutputPcs: number;
  estimatedDaysNeeded: number;
  availableWorkDays: number;
  projectedFinishDate: string;
  isWithinDeadline: boolean;
  gapDays: number; // positive = spare days, negative = late days
  recommendedExtraOperators: number;
}

export function createInitialStyleMaster(order: GarmentSopOrder, smvMinutes = 13): StyleMasterRecord {
  const today = new Date().toISOString().slice(0, 10);
  return {
    orderId: order.id,
    styleNumber: `STY-${order.code.slice(-6)}`,
    styleName: order.productName,
    gender: 'Women',
    season: 'All Season',
    year: String(new Date().getFullYear()),
    fabricCode: 'B.1',
    fabricSpec: 'Twill / Toyobo Premium 150gsm',
    colorways: ['Black', 'Navy', 'Cream'],
    fabricTestStatus: 'PENDING',
    fabricTestNote: 'Cek susut, luntur, & lebar kain sebelum cutting',
    panelCheckDone: false,
    panelCheckNote: '',
    techPackUrl: '',
    sizeChartNote: 'Toleransi jahitan ±1 cm sesuai standard buyer',
    bomItems: [
      {
        id: 'bom-1',
        materialName: 'Kain Utama',
        category: 'Kain Utama',
        colorway: 'All Color',
        sizeScope: 'All Size',
        consumptionPerPcs: 2.2,
        unit: 'Meter',
        unitCost: 28000,
        supplierHint: 'Buyer / Toko Tekstil',
      },
      {
        id: 'bom-2',
        materialName: 'Resleting Jepang 50cm',
        category: 'Aksesoris',
        colorway: 'Sesuai Warna Kain',
        sizeScope: 'All Size',
        consumptionPerPcs: 1,
        unit: 'Pcs',
        unitCost: 4200,
        supplierHint: 'Toko Tekstil & Aksesoris Barokah',
      },
      {
        id: 'bom-3',
        materialName: 'Label Size & Hangtag',
        category: 'Aksesoris',
        colorway: 'All Color',
        sizeScope: 'S / M / L / XL / XXL',
        consumptionPerPcs: 1,
        unit: 'Set',
        unitCost: 900,
        supplierHint: 'Percetakan Label',
      },
    ],
    ppicCapacity: {
      assignedLine: 'Line 1',
      operatorsAssigned: 12,
      smvMinutes: smvMinutes || 13,
      targetEfficiencyPercent: 80,
      workHoursPerDay: 8,
      plannedStartDate: today,
      dueDate: order.dueDate || today,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function evaluatePpicCapacity(totalQty: number, plan: PpicCapacityPlan): CapacityEvaluationResult {
  const ops = Math.max(1, plan.operatorsAssigned || 1);
  const smv = Math.max(0.5, plan.smvMinutes || 1);
  const eff = Math.min(100, Math.max(10, plan.targetEfficiencyPercent || 75)) / 100;
  const hours = Math.max(1, plan.workHoursPerDay || 8);

  const dailyOutputPcs = Math.max(1, Math.floor((ops * hours * 60 * eff) / smv));
  const estimatedDaysNeeded = Math.max(1, Math.ceil(Math.max(1, totalQty) / dailyOutputPcs));

  const startMs = plan.plannedStartDate ? new Date(`${plan.plannedStartDate}T00:00:00`).getTime() : Date.now();
  const dueMs = plan.dueDate ? new Date(`${plan.dueDate}T00:00:00`).getTime() : startMs;

  const projectedFinishMs = startMs + (estimatedDaysNeeded - 1) * 86400000;
  const projectedFinishDate = new Date(projectedFinishMs).toISOString().slice(0, 10);

  const availableWorkDays = Math.max(1, Math.floor((dueMs - startMs) / 86400000) + 1);
  const gapDays = availableWorkDays - estimatedDaysNeeded;
  const isWithinDeadline = gapDays >= 0;

  let recommendedExtraOperators = 0;
  if (!isWithinDeadline && availableWorkDays > 0) {
    const neededDaily = Math.ceil(totalQty / availableWorkDays);
    const neededOps = Math.ceil((neededDaily * smv) / (hours * 60 * eff));
    recommendedExtraOperators = Math.max(1, neededOps - ops);
  }

  return {
    dailyOutputPcs,
    estimatedDaysNeeded,
    availableWorkDays,
    projectedFinishDate,
    isWithinDeadline,
    gapDays,
    recommendedExtraOperators,
  };
}
