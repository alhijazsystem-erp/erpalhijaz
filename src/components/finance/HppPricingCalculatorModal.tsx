'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Calculator,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Award,
  Calendar,
  Save,
  CheckCircle2,
  Percent,
  Layers,
  Shirt,
  Info,
  Clock,
  Printer,
  ChevronRight,
  Filter,
  UserCheck,
  Plus,
  Pencil,
  Trash2,
  Sparkles,
  Check,
  Copy,
  FileText,
  Scissors,
  Zap,
  Building2,
  Truck,
  ShieldCheck,
  ArrowRight,
  Share2,
  Search,
  Send,
  Lock,
  Unlock
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { MockOrder } from '@/lib/mockData';
import { formatRupiah } from '@/lib/utils';
import {
  ProductHppConfig,
  getStoredHppConfigs,
  saveStoredHppConfigs,
  fetchHppConfigsFromServer,
  saveHppConfigsToServer,
  calculateItemHpp,
  calculateMarginAndCommission,
  getMarketingCommissions,
  calculateKonveksiFullHppAndPricing,
  KonveksiHppInputParams,
  KonveksiHppCalculationResult
} from '@/lib/hppService';
import { getStoredProductTypes } from '@/lib/catalogService';
import { GarmentSopOrder } from '@/lib/garmentSopTypes';
import {
  CommercialFixOrderRecord,
  createInitialCommercialFixOrder,
} from '@/lib/commercialFixOrderTypes';
import {
  CustomerArMonitoringItem,
  QuotationApprovalStatus,
  QuotationWaitingListItem,
} from '@/lib/commercialMasterTypes';
import {
  PurchasingRabItem,
  upsertPurchasingRabOrder,
} from '@/lib/purchasingRabService';

interface HppPricingCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
  orders: MockOrder[];
  currentUserName?: string;
}

export const HppPricingCalculatorModal: React.FC<HppPricingCalculatorModalProps> = ({
  isOpen,
  onClose,
  currentRole,
  orders,
  currentUserName = 'Tim Marketing',
}) => {
  const [activeTab, setActiveTab] = useState<'CALCULATOR' | 'HPP_MASTER' | 'COMMISSIONS'>('CALCULATOR');
  const isOwnerOrAdmin = ['owner', 'admin'].includes(currentRole);

  // -------------------------------------------------------------
  // TAB 1: KALKULATOR HARGA JUAL, HPP DETAIL & STRUKTUR MARGIN
  // -------------------------------------------------------------
  const [configs, setConfigs] = useState<ProductHppConfig[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>('Kemeja PDH/PDL');

  // 1. DIRECT MATERIAL (Bahan Baku Pokok & Penolong)
  const [fabricUnit, setFabricUnit] = useState<'Meter' | 'Yard' | 'Kg'>('Meter');
  const [fabricName, setFabricName] = useState<string>('American Drill / Nagata Drill');
  const [fabricCodeColor, setFabricCodeColor] = useState<string>('');
  const [fabricVariation, setFabricVariation] = useState<string>('');
  const [fabricNeedPerPcs, setFabricNeedPerPcs] = useState<number>(1.6);
  const [fabricPricePerUnit, setFabricPricePerUnit] = useState<number>(27188);
  const [fabricCost, setFabricCost] = useState<number>(43500);
  const [showFuring, setShowFuring] = useState<boolean>(false);
  const [furingName, setFuringName] = useState<string>('Furing Asahi / Dormeuil');
  const [furingNeedPerPcs, setFuringNeedPerPcs] = useState<number>(1.2);
  const [furingPricePerUnit, setFuringPricePerUnit] = useState<number>(12000);
  const [interliningCost, setInterliningCost] = useState<number>(2500);
  const [showAccessoriesPanel, setShowAccessoriesPanel] = useState<boolean>(true);
  const [accessoryItems, setAccessoryItems] = useState<
    Array<{
      id: string;
      name: string;
      qtyPerPcs: number;
      unit: string;
      unitPrice: number;
      packType?: 'gross' | 'cones_jahit' | 'cones_obras' | 'lusin';
      lockedByBuyer?: boolean;
    }>
  >([
    { id: 'acc-kancing', name: 'Kancing Lubang 4 (Besar & Manset)', qtyPerPcs: 9, unit: 'pcs', unitPrice: 250, packType: 'gross' },
    { id: 'acc-benang', name: 'Benang Jahit, Obras & Bartack', qtyPerPcs: 1, unit: 'set', unitPrice: 1250, packType: 'cones_jahit' },
    { id: 'acc-label', name: 'Label Brand + Size + Hangtag', qtyPerPcs: 1, unit: 'set', unitPrice: 1000, packType: 'lusin' },
  ]);
  const [wasteRejectCost, setWasteRejectCost] = useState<number>(2000);

  // SPK & Quotation Lookup + Auto-Lock Tanggungan Buyer
  const [spkSearchQuery, setSpkSearchQuery] = useState<string>('');
  const [showSpkList, setShowSpkList] = useState<boolean>(false);
  const [sopOrdersList, setSopOrdersList] = useState<Array<{ code: string; buyerName: string; productName: string; qty: number; price: number }>>([]);
  const [quotationLookupList, setQuotationLookupList] = useState<any[]>([]);
  const [activeQuotationRef, setActiveQuotationRef] = useState<{
    id: string;
    quotationNo: string;
    buyerName: string;
    articleName: string;
    qty: number;
    businessModel: 'FOB' | 'CMT';
    convertedToPoCode?: string;
    garmentTasks: string[];
    buyerTasks: string[];
  } | null>(null);
  const [showOwnerRevisionBox, setShowOwnerRevisionBox] = useState<boolean>(false);
  const [ownerRevisionPrice, setOwnerRevisionPrice] = useState<number>(0);
  const [ownerRevisionNote, setOwnerRevisionNote] = useState<string>('');
  const [ownerActionBusy, setOwnerActionBusy] = useState<boolean>(false);
  const [ownerActionFeedback, setOwnerActionFeedback] = useState<string | null>(null);
  const [lockedFields, setLockedFields] = useState<{
    mainFabric: boolean;
    interlining: boolean;
    cutting: boolean;
    finishing: boolean;
    preProd: boolean;
    distribution: boolean;
  }>({
    mainFabric: false,
    interlining: false,
    cutting: false,
    finishing: false,
    preProd: false,
    distribution: false,
  });
  const [purchasingNotice, setPurchasingNotice] = useState<string | null>(null);

  // 2. VARIABLE COST (Ongkos Produksi Langsung & Maklon)
  const [cuttingCost, setCuttingCost] = useState<number>(2500);
  const [sewingCost, setSewingCost] = useState<number>(18000);
  const [accessoriesLaborCost, setAccessoriesLaborCost] = useState<number>(1000);
  const [embroideryPoints, setEmbroideryPoints] = useState<number>(1);
  const [embroideryCostPerPoint, setEmbroideryCostPerPoint] = useState<number>(5000);
  const [screenPrintA4Count, setScreenPrintA4Count] = useState<number>(0);
  const [screenPrintCostPerA4, setScreenPrintCostPerA4] = useState<number>(4500);
  const [sublimPrintCost, setSublimPrintCost] = useState<number>(0);
  const [qcFinishingCost, setQcFinishingCost] = useState<number>(3500);

  // 3. FIXED COST & OVERHEAD PABRIK (8 Item)
  const [managementCost, setManagementCost] = useState<number>(3000);
  const [electricityCost, setElectricityCost] = useState<number>(1000);
  const [rentMaintenanceCost, setRentMaintenanceCost] = useState<number>(1000);
  const [buildingRentCost, setBuildingRentCost] = useState<number>(0);
  const [installmentCost, setInstallmentCost] = useState<number>(0);
  const [consumptionCost, setConsumptionCost] = useState<number>(0);
  const [marketingOverheadCost, setMarketingOverheadCost] = useState<number>(0);
  const [overheadMaklonCost, setOverheadMaklonCost] = useState<number>(0);

  // 4. STRUKTUR PEMBENTUKAN HARGA JUAL & MARGIN YANG KITA MAU
  const [targetProfitPercent, setTargetProfitPercent] = useState<number>(50);
  const [includePpn, setIncludePpn] = useState<boolean>(true);
  const [ppnPercent, setPpnPercent] = useState<number>(11);
  const [autoCommission3Pct, setAutoCommission3Pct] = useState<boolean>(true);
  const [commissionPerPcs, setCommissionPerPcs] = useState<number>(4658);
  const [distributionCost, setDistributionCost] = useState<number>(500);
  const [bankInstallmentOrReserve, setBankInstallmentOrReserve] = useState<number>(0);

  // 5. TARGET HARGA JUAL KONSUMEN AKTUAL & KUANTITAS ORDER
  const [targetSellingPrice, setTargetSellingPrice] = useState<number>(155255);
  const [orderQuantity, setOrderQuantity] = useState<number>(24);
  const [copyFeedback, setCopyFeedback] = useState<boolean>(false);

  // 6. STANDAR COSTING GARMENT (FOB vs CMT, JAHIT LINE / PECAH POLA, PRE-PROD & FOH)
  const [orderScheme, setOrderScheme] = useState<'FOB' | 'CMT'>('FOB');
  const [sewingMode, setSewingMode] = useState<'MANUAL' | 'LINE'>('MANUAL');
  const [lineOperators, setLineOperators] = useState<number>(15);
  const [lineDailyWage, setLineDailyWage] = useState<number>(120000);
  const [lineTargetOutput, setLineTargetOutput] = useState<number>(300);
  const [preProdTotalCost, setPreProdTotalCost] = useState<number>(0);
  const [showFohHelper, setShowFohHelper] = useState<boolean>(false);
  const [fohDailyCost, setFohDailyCost] = useState<number>(1500000);
  const [fohWorkDays, setFohWorkDays] = useState<number>(1);

  const isCmtMode = orderScheme === 'CMT';
  const sopMinMarginPct = isCmtMode ? 25 : 20;
  const furingTotalCost = showFuring ? Math.round((Number(furingNeedPerPcs) || 0) * (Number(furingPricePerUnit) || 0)) : 0;
  const accessoriesCost = useMemo(
    () => accessoryItems.reduce((sum, item) => sum + Math.round((Number(item.qtyPerPcs) || 0) * (Number(item.unitPrice) || 0)), 0),
    [accessoryItems]
  );
  const effectiveMainFabricOnly = isCmtMode ? 0 : Number(fabricCost) || 0;
  const effectiveFabricCost = effectiveMainFabricOnly + furingTotalCost + (Number(interliningCost) || 0);
  const effectiveWasteRejectCost = isCmtMode ? 0 : Number(wasteRejectCost) || 0;
  const preProdPerPcs = Math.round((Number(preProdTotalCost) || 0) / Math.max(1, Number(orderQuantity) || 1));
  const effectiveSewingCost =
    sewingMode === 'LINE'
      ? Math.round(((Number(lineOperators) || 0) * (Number(lineDailyWage) || 0)) / Math.max(1, Number(lineTargetOutput) || 1))
      : Number(sewingCost) || 0;
  const effectiveOverheadOther =
    (Number(buildingRentCost) || 0) +
    (Number(installmentCost) || 0) +
    (Number(consumptionCost) || 0) +
    (Number(marketingOverheadCost) || 0) +
    (Number(overheadMaklonCost) || 0);
  const effectiveCommissionPerPcs = autoCommission3Pct
    ? Math.round((Number(targetSellingPrice) || 0) * 0.03)
    : Number(commissionPerPcs) || 0;

  // Inisialisasi & sinkronisasi data master HPP
  useEffect(() => {
    if (isOpen) {
      const loaded = getStoredHppConfigs();
      setConfigs(loaded);
      const match = loaded.find((c) => c.productType === selectedProduct) || loaded[0];
      if (match) {
        applyConfigToState(match);
      }

      fetchHppConfigsFromServer().then((serverData) => {
        if (Array.isArray(serverData) && serverData.length > 0) {
          setConfigs(serverData);
        }
      });

      fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const payload = json?.data ?? json;
          if (payload && Array.isArray(payload.quotationItems)) {
            setQuotationLookupList(payload.quotationItems);
          }
          if (payload && Array.isArray(payload.orders)) {
            setSopOrdersList(
              payload.orders.map((o: any) => {
                const fix = payload.commercialFixOrders?.[o.id];
                return {
                  code: o.code || o.id,
                  buyerName: o.buyerName || '-',
                  productName: o.productName || '-',
                  qty: Number(o.estimatedQty) || 24,
                  price: Number(fix?.priceCmtOrSample || o.negotiatedPricePerPcs || 0),
                };
              })
            );
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  const applyConfigToState = (c: ProductHppConfig) => {
    const fab = c.fabricCostPerPcs || 43500;
    setFabricCost(fab);
    setFabricPricePerUnit(Math.round(fab / (fabricNeedPerPcs || 1.6)));
    setWasteRejectCost(c.wasteRejectCost ?? 2000);

    setCuttingCost(c.cuttingCostPerPcs || 2500);
    setSewingCost(c.sewingCostPerPcs || 18000);
    setAccessoriesLaborCost(c.accessoriesLaborCost ?? 1000);
    setEmbroideryCostPerPoint(c.embroideryCostPerPoint || 5000);
    setScreenPrintCostPerA4(c.screenPrintCostA4 || 4500);
    setSublimPrintCost(c.sublimPrintCost ?? 0);
    setQcFinishingCost(c.qcFinishingCost || 3500);

    setManagementCost(c.managementCostPerPcs ?? 3000);
    setElectricityCost(c.electricityCostPerPcs ?? 1000);
    setRentMaintenanceCost(c.rentMaintenanceCostPerPcs ?? 1000);
    setOverheadMaklonCost(c.overheadMaklonCost || 0);

    setTargetProfitPercent(c.targetProfitPercent ?? 50);
    setIncludePpn(c.includePpn ?? true);
    setPpnPercent(c.ppnPercent ?? 11);
    setCommissionPerPcs(c.marketingCommissionPerPcs ?? 4658);
    setDistributionCost(c.distributionCostPerPcs ?? 500);
    setBankInstallmentOrReserve(c.bankInstallmentOrReservePerPcs ?? 0);

    setTargetSellingPrice(c.defaultBaseSellingPrice || 155255);
  };

  const handleSelectProduct = (prodName: string) => {
    setSelectedProduct(prodName);
    const match = configs.find((c) => c.productType === prodName);
    if (match) {
      applyConfigToState(match);
    }
  };

  const unlockQuotationLocks = () => {
    setActiveQuotationRef(null);
    setLockedFields({
      mainFabric: false,
      interlining: false,
      cutting: false,
      finishing: false,
      preProd: false,
      distribution: false,
    });
    setAccessoryItems((prev) => prev.map((item) => ({ ...item, lockedByBuyer: false })));
  };

  const applyQuotationToCalculator = (q: any) => {
    const qty = Number(q.estimatedQty) || 24;
    const price = Number(q.ownerRevisedPrice || q.unitPrice) || 0;
    const model: 'CMT' | 'FOB' = q.businessModel === 'FOB' ? 'FOB' : 'CMT';

    setOrderQuantity(qty);
    if (price > 0) setTargetSellingPrice(price);
    setOrderScheme(model);

    const agr = q.cmtAgreement;
    const findHandler = (group: 'persiapan' | 'bahanBaku' | 'proses' | 'delivery', id: string): 'Buyer' | 'Garment' => {
      const found = agr?.[group]?.items?.find((it: any) => it.id === id);
      return found?.handler === 'Garment' ? 'Garment' : found?.handler === 'Buyer' ? 'Buyer' : model === 'CMT' ? 'Buyer' : 'Garment';
    };

    const kainBuyer = findHandler('bahanBaku', 'mat-1') === 'Buyer';
    const benangBuyer = findHandler('bahanBaku', 'mat-2') === 'Buyer';
    const resletingBuyer = findHandler('bahanBaku', 'mat-3') === 'Buyer';
    const kainKerasBuyer = findHandler('bahanBaku', 'mat-4') === 'Buyer';
    const kancingBuyer = findHandler('bahanBaku', 'mat-5') === 'Buyer';
    const labelBuyer =
      findHandler('bahanBaku', 'mat-6') === 'Buyer' &&
      findHandler('bahanBaku', 'mat-7') === 'Buyer' &&
      findHandler('bahanBaku', 'mat-8') === 'Buyer';
    const polybagBuyer = findHandler('bahanBaku', 'mat-10') === 'Buyer';

    const cuttingBuyer = findHandler('proses', 'proc-1') === 'Buyer';
    const finishingBuyer = findHandler('proses', 'proc-3') === 'Buyer';
    const preProdBuyer = findHandler('persiapan', 'prep-1') === 'Buyer' && findHandler('persiapan', 'prep-2') === 'Buyer';
    const deliveryBuyer = findHandler('delivery', 'del-2') === 'Buyer';

    setLockedFields({
      mainFabric: kainBuyer,
      interlining: kainKerasBuyer,
      cutting: cuttingBuyer,
      finishing: finishingBuyer,
      preProd: preProdBuyer,
      distribution: deliveryBuyer,
    });

    if (kainKerasBuyer) setInterliningCost(0);
    if (cuttingBuyer) setCuttingCost(0);
    if (finishingBuyer) setQcFinishingCost(0);
    if (preProdBuyer) setPreProdTotalCost(0);
    if (deliveryBuyer) setDistributionCost(0);

    setAccessoryItems((prev) => {
      const updated = prev.map((item) => {
        const lower = item.name.toLowerCase();
        let isBuyer = false;
        if (lower.includes('benang')) isBuyer = benangBuyer;
        else if (lower.includes('resleting')) isBuyer = resletingBuyer;
        else if (lower.includes('kancing')) isBuyer = kancingBuyer;
        else if (lower.includes('label') || lower.includes('size') || lower.includes('hangtag') || lower.includes('handtag')) isBuyer = labelBuyer;
        else if (lower.includes('polybag') || lower.includes('plastik')) isBuyer = polybagBuyer;
        return {
          ...item,
          lockedByBuyer: isBuyer,
          unitPrice: isBuyer ? 0 : item.unitPrice,
        };
      });
      if (!polybagBuyer && !updated.some((x) => x.name.toLowerCase().includes('polybag'))) {
        updated.push({
          id: `acc-polybag-${Date.now()}`,
          name: 'Polybag OPP + Sticker Size',
          qtyPerPcs: 1,
          unit: 'pcs',
          unitPrice: 450,
          packType: 'lusin',
          lockedByBuyer: false,
        });
      }
      return updated;
    });

    const garmentTasks: string[] = [];
    const buyerTasks: string[] = [];
    (['persiapan', 'bahanBaku', 'proses', 'delivery'] as const).forEach((grp) => {
      (agr?.[grp]?.items || []).forEach((it: any) => {
        const shortLabel = String(it.label || '').replace(/ disediakan oleh| dilakukan oleh/gi, '').trim();
        if (it.handler === 'Garment') garmentTasks.push(shortLabel);
        else if (it.handler === 'Buyer') buyerTasks.push(shortLabel);
      });
    });

    setActiveQuotationRef({
      id: q.id,
      quotationNo: q.quotationNo || q.id,
      buyerName: q.buyerName || '-',
      articleName: `${q.brandName ? q.brandName + ' — ' : ''}${q.articleName || q.category || '-'}`,
      qty,
      businessModel: model,
      convertedToPoCode: q.convertedToPoCode,
      garmentTasks,
      buyerTasks,
    });
    setShowOwnerRevisionBox(false);
    setOwnerActionFeedback(null);
    setOwnerRevisionPrice(price > 0 ? price : 0);
    setOwnerRevisionNote('');
  };

  const handleOwnerDecisionFromHpp = async (action: 'APPROVE_TO_PO' | 'REVISE_PRICE') => {
    if (!activeQuotationRef || ownerActionBusy) return;
    setOwnerActionBusy(true);
    setOwnerActionFeedback(null);
    try {
      const getRes = await fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' });
      const getJson = await getRes.json();
      const sopData = getJson?.data ?? getJson;
      if (!sopData || !Array.isArray(sopData.quotationItems)) {
        throw new Error('Gagal memuat data Quotation terbaru dari server.');
      }
      const qList: QuotationWaitingListItem[] = sopData.quotationItems;
      const targetQ = qList.find((item) => item.id === activeQuotationRef.id || item.quotationNo === activeQuotationRef.quotationNo);
      if (!targetQ) {
        throw new Error(`Quotation ${activeQuotationRef.quotationNo} tidak ditemukan di database.`);
      }

      const nowIso = new Date().toISOString();
      let updatedPayload: any = { ...sopData };
      let feedbackMsg = '';

      if (action === 'APPROVE_TO_PO') {
        const existingOrders: GarmentSopOrder[] = Array.isArray(sopData.orders) ? sopData.orders : [];
        const existingAr: CustomerArMonitoringItem[] = Array.isArray(sopData.arMonitoringItems) ? sopData.arMonitoringItems : [];
        let finalPoCode = targetQ.convertedToPoCode || '';

        if (!finalPoCode) {
          const newId = `sop-ord-${Date.now()}`;
          finalPoCode = `PO-AHG-${new Date().getFullYear()}-${String(existingOrders.length + 1).padStart(3, '0')}`;
          const totalQty =
            (Number(targetQ.estimatedQty) || 0) +
            (targetQ.extraArticles || []).reduce((s, r) => s + (Number(r.qty) || 0), 0);
          const approvedUnitPrice = targetSellingPrice > 0 ? targetSellingPrice : Number(targetQ.unitPrice) || 0;
          const model = targetQ.businessModel === 'FOB' ? 'BRAND' : 'CMT';

          const newOrder: GarmentSopOrder = {
            id: newId,
            code: finalPoCode,
            buyerName: targetQ.buyerName,
            productName:
              (targetQ.extraArticles || []).length > 0
                ? `${targetQ.articleName} (+${targetQ.extraArticles?.length} artikel)`
                : targetQ.articleName,
            orderCategory: 'NEW',
            businessModel: model,
            estimatedQty: totalQty || 500,
            dueDate: targetQ.targetDeliveryDate || nowIso.slice(0, 10),
            estManPower: sewingMode === 'LINE' ? lineOperators : 12,
            estTargetPerDay: sewingMode === 'LINE' ? lineTargetOutput : 200,
            hppPerPcs: calcResult.totalHpp,
            minPricePerPcs: Math.ceil(calcResult.totalHpp / (1 - sopMinMarginPct / 100)),
            normalPricePerPcs: approvedUnitPrice,
            negotiatedPricePerPcs: approvedUnitPrice,
            status: 'APPROVED_TO_PPIC',
            cmtAgreementNo: `${targetQ.quotationNo} (Rev #${targetQ.revisionNo || 1})`,
            cmtNotes: `ACC Owner dari Kalkulator HPP (${targetQ.quotationNo}). Warna: ${targetQ.colorBreakdown}. ${targetQ.notes || ''}`,
            buyerFabricReceived: false,
            buyerAccessoriesReceived: false,
            ppicScheduledDate: targetQ.estTurunJob || nowIso.slice(0, 10),
            createdAt: nowIso,
          };

          const baseFix = createInitialCommercialFixOrder(newOrder);
          const cmtAgree = targetQ.cmtAgreement;
          const sb = targetQ.sizeBreakdown;
          const quoSizes = targetQ.customSizes || [];
          const getQuoSizeQty = (lbl: string, fallback = 0) => {
            const found = quoSizes.find((c) => c.label.trim().toLowerCase() === lbl.toLowerCase());
            return found ? Number(found.qty) || 0 : fallback;
          };
          const allSizeQty = getQuoSizeQty('All Size', 0);
          const activeFromQuo = quoSizes.filter((c) => (Number(c.qty) || 0) > 0 && c.label.trim()).map((c) => c.label.trim());
          const extraCustomLabels = quoSizes.map((c) => c.label.trim()).filter((lbl) => lbl && !['S', 'M', 'L', 'XL', 'XXL'].includes(lbl));
          const hasSizeBreakdown = (sb && sb.S + sb.M + sb.L + sb.XL + sb.XXL > 0) || allSizeQty > 0 || activeFromQuo.length > 0;

          const newFixRec: CommercialFixOrderRecord = {
            ...baseFix,
            buyerPhone: targetQ.buyerPhone || '',
            brandName: targetQ.brandName || targetQ.buyerName,
            category: targetQ.category === 'One set' ? 'One set' : (targetQ.category as CommercialFixOrderRecord['category']),
            incoterm: targetQ.businessModel === 'FOB' ? 'FOB' : 'CMT',
            offerStatus: 'DRAFT_PENAWARAN',
            offerRevisionNo: targetQ.revisionNo || 1,
            productDetailPhotos: targetQ.detailPhotos && targetQ.detailPhotos.length > 0 ? targetQ.detailPhotos : targetQ.photoUrl ? [targetQ.photoUrl] : [],
            quotationRefNo: targetQ.quotationNo,
            activeSizeColumns: activeFromQuo.length > 0 ? activeFromQuo : ['S', 'M', 'L', 'XL', 'XXL'],
            customSizeLabels: extraCustomLabels,
            colorSizeMatrix:
              targetQ.colorMatrix && targetQ.colorMatrix.length > 0
                ? targetQ.colorMatrix
                    .filter((r) => r.colorName.trim() || Object.values(r.sizes || {}).some((v) => Number(v) > 0))
                    .map((r, idx) => ({
                      id: `clr-${Date.now()}-${idx}`,
                      colorName: r.colorName.trim() || targetQ.colorBreakdown || 'Sesuai PO',
                      S: Number(r.sizes?.S) || 0,
                      M: Number(r.sizes?.M) || 0,
                      L: Number(r.sizes?.L) || 0,
                      XL: Number(r.sizes?.XL) || 0,
                      XXL: Number(r.sizes?.XXL) || 0,
                      customSizes: Object.fromEntries(Object.entries(r.sizes || {}).filter(([lbl]) => !['S', 'M', 'L', 'XL', 'XXL'].includes(lbl))),
                    }))
                : [
                    {
                      id: `clr-${Date.now()}`,
                      colorName: targetQ.colorBreakdown || 'Sesuai PO',
                      S: getQuoSizeQty('S', Number(sb?.S) || 0),
                      M: getQuoSizeQty('M', Number(sb?.M) || 0),
                      L: getQuoSizeQty('L', Number(sb?.L) || 0),
                      XL: getQuoSizeQty('XL', Number(sb?.XL) || 0),
                      XXL: getQuoSizeQty('XXL', Number(sb?.XXL) || 0),
                      customSizes: Object.fromEntries(quoSizes.filter((c) => c.label.trim() && !['S', 'M', 'L', 'XL', 'XXL'].includes(c.label.trim())).map((c) => [c.label.trim(), Number(c.qty) || 0])),
                    },
                  ],
            ...(hasSizeBreakdown
              ? {
                  targetQty: {
                    S: getQuoSizeQty('S', Number(sb?.S) || 0),
                    M: getQuoSizeQty('M', Number(sb?.M) || 0),
                    L: getQuoSizeQty('L', Number(sb?.L) || 0),
                    XL: getQuoSizeQty('XL', Number(sb?.XL) || 0),
                    XXL: getQuoSizeQty('XXL', Number(sb?.XXL) || 0),
                    allSize: allSizeQty,
                  },
                }
              : {}),
            ...(cmtAgree
              ? {
                  rejectJadiRule: `${cmtAgree.rejectJadiPrice} — ${cmtAgree.rejectJadiInstruction}`,
                  rejectTidakJadiRule: `${cmtAgree.rejectTidakJadiPrice} — ${cmtAgree.rejectTidakJadiInstruction}`,
                  deliveryRawHandler: cmtAgree.delivery.items[0]?.handler === 'Garment' ? 'Garment' : 'Buyer',
                  deliveryFinishedHandler: cmtAgree.delivery.items[1]?.handler === 'Buyer' ? 'Buyer' : 'Garment',
                  conditionalHandlingPoints: cmtAgree.bahanBaku.items.slice(0, 6).map((item, idx) => ({
                    id: `hp-quo-${idx}`,
                    label: item.label.replace(/\s*disediakan oleh/i, ''),
                    handler: item.handler === 'Buyer' ? 'Buyer' : 'Garment',
                    note: 'Sinkron dari Form CMT Quotation',
                  })),
                  generalNote: `Termin: ${cmtAgree.paymentSystem}. ${cmtAgree.paymentSpecialInstruction || ''}`.trim(),
                }
              : {}),
          };

          const totalContract =
            (Number(targetQ.estimatedQty) || 0) * approvedUnitPrice +
            (targetQ.extraArticles || []).reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0);

          const newAr: CustomerArMonitoringItem = {
            id: `ar-${Date.now()}`,
            codePo: finalPoCode,
            buyerName: targetQ.buyerName,
            brandName: targetQ.brandName || targetQ.buyerName,
            invoiceNumber: `INV/AHG/${new Date().getFullYear()}/${String(existingAr.length + 1).padStart(3, '0')}`,
            totalInvoice: totalContract,
            paidDp: 0,
            dueDate: targetQ.targetDeliveryDate || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
            collectionTargetDate: targetQ.targetDeliveryDate || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
            notes: `ACC Owner dari Kalkulator HPP (${targetQ.quotationNo})`,
            updatedAt: nowIso,
          };

          updatedPayload = {
            ...updatedPayload,
            orders: [newOrder, ...existingOrders],
            commercialFixOrders: { ...(sopData.commercialFixOrders || {}), [newId]: newFixRec },
            arMonitoringItems: [newAr, ...existingAr],
          };
        }

        const updatedQuotations = qList.map((item) =>
          item.id === targetQ.id
            ? {
                ...item,
                ownerApprovalStatus: 'APPROVED_OWNER',
                buyerApproval: 'APPROVED' as QuotationApprovalStatus,
                estHppPerPcs: calcResult.totalHpp,
                convertedToPoCode: finalPoCode,
                ownerReviewedAt: nowIso,
                updatedAt: nowIso,
              }
            : item
        );
        updatedPayload.quotationItems = updatedQuotations;
        setQuotationLookupList(updatedQuotations);
        setActiveQuotationRef((prev) => (prev ? { ...prev, convertedToPoCode: finalPoCode } : prev));
        feedbackMsg = `ACC Owner berhasil! ${targetQ.quotationNo} otomatis masuk Fix Order (${finalPoCode}) dengan Est. HPP ${formatRupiah(calcResult.totalHpp)}/pcs.`;
      } else {
        const revPrice = Number(ownerRevisionPrice) || calcResult.standardSellingPrice;
        const revNote = ownerRevisionNote.trim() || `Revisi dari Kalkulator HPP (HPP ${formatRupiah(calcResult.totalHpp)}/pcs, harga ajuan ${formatRupiah(revPrice)}/pcs)`;
        const updatedQuotations = qList.map((item) =>
          item.id === targetQ.id
            ? {
                ...item,
                ownerApprovalStatus: 'REVISE_PRICE_OWNER',
                ownerRevisedPrice: revPrice,
                ownerApprovalNote: revNote,
                estHppPerPcs: calcResult.totalHpp,
                ownerReviewedAt: nowIso,
                updatedAt: nowIso,
              }
            : item
        );
        updatedPayload.quotationItems = updatedQuotations;
        setQuotationLookupList(updatedQuotations);
        setShowOwnerRevisionBox(false);
        feedbackMsg = `Revisi harga ${formatRupiah(revPrice)}/pcs untuk ${targetQ.quotationNo} terkirim ke notifikasi Quotation Marketing!`;
      }

      const postRes = await fetch('/api/garment-sop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPayload),
      });
      if (!postRes.ok) {
        throw new Error('Gagal menyimpan keputusan Owner ke server.');
      }

      setOwnerActionFeedback(feedbackMsg);
      window.dispatchEvent(new CustomEvent('alhijaz-realtime-event', { detail: { type: 'GARMENT_SOP_UPDATE' } }));
    } catch (err: any) {
      alert(err?.message || 'Gagal memproses keputusan Owner.');
    } finally {
      setOwnerActionBusy(false);
    }
  };

  // Kalkulasi Lengkap Standar Garment (Bahan Baku + Variable + Overhead + Pricing Structure)
  const calcResult: KonveksiHppCalculationResult = useMemo(() => {
    return calculateKonveksiFullHppAndPricing({
      fabricCost: effectiveFabricCost,
      accessoriesCost,
      wasteRejectCost: effectiveWasteRejectCost,

      cuttingCost,
      sewingCost: effectiveSewingCost,
      accessoriesLaborCost,
      embroideryPoints,
      embroideryCostPerPoint,
      screenPrintA4Count,
      screenPrintCostPerA4,
      sublimPrintCost,
      qcFinishingCost: (Number(qcFinishingCost) || 0) + preProdPerPcs,

      managementCost,
      electricityCost,
      rentMaintenanceCost,
      overheadMaklonCost: effectiveOverheadOther,

      targetProfitPercent,
      includePpn,
      ppnPercent,
      commissionPerPcs: effectiveCommissionPerPcs,
      distributionCost,
      bankInstallmentOrReserve,

      actualSellingPrice: targetSellingPrice,
      orderQuantity,
    });
  }, [
    effectiveFabricCost,
    accessoriesCost,
    effectiveWasteRejectCost,
    cuttingCost,
    effectiveSewingCost,
    preProdPerPcs,
    accessoriesLaborCost,
    embroideryPoints,
    embroideryCostPerPoint,
    screenPrintA4Count,
    screenPrintCostPerA4,
    sublimPrintCost,
    qcFinishingCost,
    managementCost,
    electricityCost,
    rentMaintenanceCost,
    effectiveOverheadOther,
    targetProfitPercent,
    includePpn,
    ppnPercent,
    effectiveCommissionPerPcs,
    distributionCost,
    bankInstallmentOrReserve,
    targetSellingPrice,
    orderQuantity,
  ]);

  // Tombol Cepat: Terapkan Harga Jual Standar Terhitung ke Target Harga Jual Konsumen
  const handleApplyStandardPrice = () => {
    setTargetSellingPrice(calcResult.standardSellingPrice);
  };

  // Tombol Salin Ringkasan Penawaran ke WhatsApp
  const handleCopyWhatsAppText = () => {
    const marginLabel = calcResult.isMarginHealthy ? 'Sehat (Memenuhi SOP >= 20%)' : 'Waspada / Rendah (< 20%)';
    const text =
      `*RINCIAN KALKULASI HPP & STRUKTUR HARGA JUAL*\n` +
      `*AL HIJAZ GARMENT*\n` +
      `========================================\n` +
      `Model Pakaian: *${selectedProduct}*\n` +
      `Kuantitas Pesanan: *${orderQuantity} Pcs*\n` +
      `----------------------------------------\n` +
      `*1. BIAYA BAHAN BAKU (Direct Material)*\n` +
      `- Bahan Kain Pokok: ${formatRupiah(fabricCost)} / pcs\n` +
      `- Aksesoris & Pembantu: ${formatRupiah(accessoriesCost)} / pcs\n` +
      `- Toleransi Susut / Cacat (+/- Rejeck): ${formatRupiah(wasteRejectCost)} / pcs\n` +
      `-> Subtotal Bahan Baku: ${formatRupiah(calcResult.subtotalDirectMaterial)} / pcs\n\n` +
      `*2. ONGKOS PRODUKSI (Variable Cost)*\n` +
      `- Upah Potong (Cut): ${formatRupiah(cuttingCost)} / pcs\n` +
      `- Upah Jahit: ${formatRupiah(sewingCost)} / pcs\n` +
      `- Upah Pasang Aksesoris / Finishing: ${formatRupiah(accessoriesLaborCost)} / pcs\n` +
      (embroideryPoints > 0 ? `- Bordir Komputer (${embroideryPoints} Titik): ${formatRupiah(embroideryPoints * embroideryCostPerPoint)} / pcs\n` : '') +
      (screenPrintA4Count > 0 ? `- Sablon Manual/DTF (${screenPrintA4Count} Bidang A4): ${formatRupiah(screenPrintA4Count * screenPrintCostPerA4)} / pcs\n` : '') +
      (sublimPrintCost > 0 ? `- Makloon Print Pres Sublim / DTF: ${formatRupiah(sublimPrintCost)} / pcs\n` : '') +
      `- QC, Steam Uap, Polybag & Packing: ${formatRupiah(qcFinishingCost)} / pcs\n` +
      `-> Subtotal Ongkos Produksi: ${formatRupiah(calcResult.subtotalVariableCost)} / pcs\n\n` +
      `*3. BIAYA TETAP & OVERHEAD (Fixed Cost)*\n` +
      `- Manajemen (Fix Cost Kantor): ${formatRupiah(managementCost)} / pcs\n` +
      `- Listrik & Utilitas Pabrik: ${formatRupiah(electricityCost)} / pcs\n` +
      (rentMaintenanceCost > 0 ? `- Sewa Workshop & Pemeliharaan Mesin: ${formatRupiah(rentMaintenanceCost)} / pcs\n` : '') +
      (overheadMaklonCost > 0 ? `- Maklon / Cadangan Overhead: ${formatRupiah(overheadMaklonCost)} / pcs\n` : '') +
      `-> Subtotal Overhead & Biaya Tetap: ${formatRupiah(calcResult.subtotalFixedOverhead)} / pcs\n` +
      `----------------------------------------\n` +
      `*TOTAL HPP PRODUKSI (JUMLAH): ${formatRupiah(calcResult.totalHpp)} / pcs*\n` +
      `========================================\n\n` +
      `*4. STRUKTUR PEMBENTUKAN HARGA JUAL*\n` +
      `+ Target Profit (${calcResult.profitPercent}%): +${formatRupiah(calcResult.profitAmount)} / pcs\n` +
      (calcResult.includePpn ? `+ PPN (${calcResult.ppnPercent}%): +${formatRupiah(calcResult.ppnAmount)} / pcs\n` : `+ PPN: Non-PPN (Rp 0)\n`) +
      (calcResult.commissionPerPcs > 0 ? `+ Komisi Marketing: +${formatRupiah(calcResult.commissionPerPcs)} / pcs\n` : '') +
      (calcResult.distributionCost > 0 ? `+ Distribusi / Ekspedisi / Packing Kirim: +${formatRupiah(calcResult.distributionCost)} / pcs\n` : '') +
      (calcResult.bankInstallmentOrReserve > 0 ? `+ Cicilan Bank / Cadangan Modal: +${formatRupiah(calcResult.bankInstallmentOrReserve)} / pcs\n` : '') +
      `----------------------------------------\n` +
      `*HARGA JUAL STANDAR REKOMENDASI: ${formatRupiah(calcResult.standardSellingPrice)} / pcs*\n` +
      `(Harga Sebelum PPN: ${formatRupiah(calcResult.standardSellingPriceBeforePpn)})\n\n` +
      `*HARGA JUAL KONSUMEN AKTUAL: ${formatRupiah(targetSellingPrice)} / pcs*\n` +
      `Margin Keuntungan: ${calcResult.grossMarginPercent}% (${marginLabel})\n` +
      `Profit Bersih / Pcs: ${formatRupiah(calcResult.netProfitPerPcs)}\n` +
      `----------------------------------------\n` +
      `*PROYEKSI TOTAL PESANAN (${orderQuantity} PCS):*\n` +
      `- Total Nilai Omzet: ${formatRupiah(calcResult.totalRevenue)}\n` +
      `- Total Modal HPP: ${formatRupiah(calcResult.totalHppOrder)}\n` +
      `- Total Laba Kotor: ${formatRupiah(calcResult.totalGrossProfit)}\n` +
      `- Total Laba Bersih: ${formatRupiah(calcResult.totalNetProfit)}\n` +
      (calcResult.totalCommissionOrder > 0 ? `- Total Komisi Sales: ${formatRupiah(calcResult.totalCommissionOrder)}\n` : '') +
      `========================================\n` +
      `Dokumen resmi disusun melalui Sistem ERP AL HIJAZ GARMENT.`;

    navigator.clipboard.writeText(text);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 2500);
  };

  // Tombol Pemilik: Simpan Pengaturan Form Saat Ini ke Master Model Pakaian Ini
  const handleSaveCurrentAsMaster = async () => {
    if (!isOwnerOrAdmin) return;
    const matchIdx = configs.findIndex((c) => c.productType.toLowerCase() === selectedProduct.toLowerCase());
    const existing = matchIdx >= 0 ? configs[matchIdx] : null;

    const updatedConfig: ProductHppConfig = {
      id: existing?.id || `hpp-${Date.now()}`,
      productType: selectedProduct,
      fabricCostPerPcs: fabricCost,
      accessoriesCost: accessoriesCost,
      wasteRejectCost: wasteRejectCost,
      cuttingCostPerPcs: cuttingCost,
      sewingCostPerPcs: sewingCost,
      accessoriesLaborCost: accessoriesLaborCost,
      embroideryCostPerPoint: embroideryCostPerPoint,
      screenPrintCostA4: screenPrintCostPerA4,
      sublimPrintCost: sublimPrintCost,
      qcFinishingCost: qcFinishingCost,
      managementCostPerPcs: managementCost,
      electricityCostPerPcs: electricityCost,
      rentMaintenanceCostPerPcs: rentMaintenanceCost,
      overheadMaklonCost: overheadMaklonCost,
      targetProfitPercent: targetProfitPercent,
      includePpn: includePpn,
      ppnPercent: ppnPercent,
      marketingCommissionPerPcs: commissionPerPcs,
      distributionCostPerPcs: distributionCost,
      bankInstallmentOrReservePerPcs: bankInstallmentOrReserve,
      defaultBaseSellingPrice: targetSellingPrice,
    };

    let nextConfigs: ProductHppConfig[];
    if (matchIdx >= 0) {
      nextConfigs = [...configs];
      nextConfigs[matchIdx] = updatedConfig;
    } else {
      nextConfigs = [updatedConfig, ...configs];
    }

    setConfigs(nextConfigs);
    saveStoredHppConfigs(nextConfigs);
    const ok = await saveHppConfigsToServer(nextConfigs);
    alert(
      ok
        ? `✅ Acuan Master HPP untuk "${selectedProduct}" berhasil diperbarui dan disinkronkan ke server cloud DB!`
        : `✅ Acuan HPP untuk "${selectedProduct}" berhasil disimpan di memori lokal!`
    );
  };

  // -------------------------------------------------------------
  // TAB 2: STATE & LOGIKA CRUD MASTER HPP PRODUK
  // -------------------------------------------------------------
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [editingConfigId, setEditingConfigId] = useState<string | null>(null);
  const [formProductType, setFormProductType] = useState('');
  const [formFabricCost, setFormFabricCost] = useState(35000);
  const [formAccessoriesCost, setFormAccessoriesCost] = useState(5000);
  const [formWasteRejectCost, setFormWasteRejectCost] = useState(2000);
  const [formCuttingCost, setFormCuttingCost] = useState(2000);
  const [formSewingCost, setFormSewingCost] = useState(10000);
  const [formAccessoriesLaborCost, setFormAccessoriesLaborCost] = useState(1000);
  const [formEmbroideryCost, setFormEmbroideryCost] = useState(3500);
  const [formScreenPrintCost, setFormScreenPrintCost] = useState(4500);
  const [formSublimPrintCost, setFormSublimPrintCost] = useState(0);
  const [formQcFinishingCost, setFormQcFinishingCost] = useState(2500);
  const [formManagementCost, setFormManagementCost] = useState(4000);
  const [formElectricityCost, setFormElectricityCost] = useState(1000);
  const [formRentMaintenanceCost, setFormRentMaintenanceCost] = useState(1000);
  const [formOverheadCost, setFormOverheadCost] = useState(3000);
  const [formTargetMarginPercent, setFormTargetMarginPercent] = useState(30);
  const [formIncludePpn, setFormIncludePpn] = useState(true);
  const [formPpnPercent, setFormPpnPercent] = useState(11);
  const [formCommissionPerPcs, setFormCommissionPerPcs] = useState(800);
  const [formDistributionCost, setFormDistributionCost] = useState(500);
  const [formBankInstallmentCost, setFormBankInstallmentCost] = useState(0);
  const [formBaseSellingPrice, setFormBaseSellingPrice] = useState(100000);
  const [isSubmittingHpp, setIsSubmittingHpp] = useState(false);

  // Kalkulasi live Base HPP dan Rekomendasi Harga di modal form
  const modalBaseHpp = useMemo(() => {
    return (
      (Number(formFabricCost) || 0) +
      (Number(formAccessoriesCost) || 0) +
      (Number(formWasteRejectCost) || 0) +
      (Number(formCuttingCost) || 0) +
      (Number(formSewingCost) || 0) +
      (Number(formAccessoriesLaborCost) || 0) +
      (Number(formEmbroideryCost) || 0) +
      (Number(formScreenPrintCost) || 0) +
      (Number(formSublimPrintCost) || 0) +
      (Number(formQcFinishingCost) || 0) +
      (Number(formManagementCost) || 0) +
      (Number(formElectricityCost) || 0) +
      (Number(formRentMaintenanceCost) || 0) +
      (Number(formOverheadCost) || 0)
    );
  }, [
    formFabricCost,
    formAccessoriesCost,
    formWasteRejectCost,
    formCuttingCost,
    formSewingCost,
    formAccessoriesLaborCost,
    formEmbroideryCost,
    formScreenPrintCost,
    formSublimPrintCost,
    formQcFinishingCost,
    formManagementCost,
    formElectricityCost,
    formRentMaintenanceCost,
    formOverheadCost,
  ]);

  const modalRecommendedPrice = useMemo(() => {
    const profit = Math.round(modalBaseHpp * ((Number(formTargetMarginPercent) || 30) / 100));
    const ppn = formIncludePpn ? Math.round(modalBaseHpp * ((Number(formPpnPercent) || 11) / 100)) : 0;
    const comm = Number(formCommissionPerPcs) || 0;
    const dist = Number(formDistributionCost) || 0;
    const bank = Number(formBankInstallmentCost) || 0;
    return modalBaseHpp + profit + ppn + comm + dist + bank;
  }, [
    modalBaseHpp,
    formTargetMarginPercent,
    formIncludePpn,
    formPpnPercent,
    formCommissionPerPcs,
    formDistributionCost,
    formBankInstallmentCost,
  ]);

  const handleOpenAddProduct = () => {
    setEditingConfigId(null);
    setFormProductType('');
    setFormFabricCost(35000);
    setFormAccessoriesCost(5000);
    setFormWasteRejectCost(2000);
    setFormCuttingCost(2000);
    setFormSewingCost(10000);
    setFormAccessoriesLaborCost(1000);
    setFormEmbroideryCost(3500);
    setFormScreenPrintCost(4500);
    setFormSublimPrintCost(0);
    setFormQcFinishingCost(2500);
    setFormManagementCost(4000);
    setFormElectricityCost(1000);
    setFormRentMaintenanceCost(1000);
    setFormOverheadCost(3000);
    setFormTargetMarginPercent(30);
    setFormIncludePpn(true);
    setFormPpnPercent(11);
    setFormCommissionPerPcs(800);
    setFormDistributionCost(500);
    setFormBankInstallmentCost(0);
    setFormBaseSellingPrice(100000);
    setIsProductFormOpen(true);
  };

  const handleOpenEditProduct = (c: ProductHppConfig) => {
    setEditingConfigId(c.id);
    setFormProductType(c.productType);
    setFormFabricCost(c.fabricCostPerPcs || 0);
    setFormAccessoriesCost(c.accessoriesCost || 0);
    setFormWasteRejectCost(c.wasteRejectCost ?? 2000);
    setFormCuttingCost(c.cuttingCostPerPcs || 0);
    setFormSewingCost(c.sewingCostPerPcs || 0);
    setFormAccessoriesLaborCost(c.accessoriesLaborCost ?? 1000);
    setFormEmbroideryCost(c.embroideryCostPerPoint || 3500);
    setFormScreenPrintCost(c.screenPrintCostA4 || 4500);
    setFormSublimPrintCost(c.sublimPrintCost ?? 0);
    setFormQcFinishingCost(c.qcFinishingCost || 2500);
    setFormManagementCost(c.managementCostPerPcs ?? 4000);
    setFormElectricityCost(c.electricityCostPerPcs ?? 1000);
    setFormRentMaintenanceCost(c.rentMaintenanceCostPerPcs ?? 1000);
    setFormOverheadCost(c.overheadMaklonCost || 3000);
    setFormTargetMarginPercent(c.targetProfitPercent ?? 30);
    setFormIncludePpn(c.includePpn ?? true);
    setFormPpnPercent(c.ppnPercent ?? 11);
    setFormCommissionPerPcs(c.marketingCommissionPerPcs ?? 800);
    setFormDistributionCost(c.distributionCostPerPcs ?? 500);
    setFormBankInstallmentCost(c.bankInstallmentOrReservePerPcs ?? 0);
    setFormBaseSellingPrice(c.defaultBaseSellingPrice || 100000);
    setIsProductFormOpen(true);
  };

  const handleSaveProductForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formProductType.trim()) {
      alert('Nama / Model Pakaian wajib diisi');
      return;
    }

    setIsSubmittingHpp(true);
    const newConfig: ProductHppConfig = {
      id: editingConfigId || `hpp-${Date.now()}`,
      productType: formProductType.trim(),
      fabricCostPerPcs: Number(formFabricCost) || 0,
      accessoriesCost: Number(formAccessoriesCost) || 0,
      wasteRejectCost: Number(formWasteRejectCost) || 0,
      cuttingCostPerPcs: Number(formCuttingCost) || 0,
      sewingCostPerPcs: Number(formSewingCost) || 0,
      accessoriesLaborCost: Number(formAccessoriesLaborCost) || 0,
      embroideryCostPerPoint: Number(formEmbroideryCost) || 0,
      screenPrintCostA4: Number(formScreenPrintCost) || 0,
      sublimPrintCost: Number(formSublimPrintCost) || 0,
      qcFinishingCost: Number(formQcFinishingCost) || 0,
      managementCostPerPcs: Number(formManagementCost) || 0,
      electricityCostPerPcs: Number(formElectricityCost) || 0,
      rentMaintenanceCostPerPcs: Number(formRentMaintenanceCost) || 0,
      overheadMaklonCost: Number(formOverheadCost) || 0,
      targetProfitPercent: Number(formTargetMarginPercent) || 30,
      includePpn: formIncludePpn,
      ppnPercent: Number(formPpnPercent) || 11,
      marketingCommissionPerPcs: Number(formCommissionPerPcs) || 0,
      distributionCostPerPcs: Number(formDistributionCost) || 0,
      bankInstallmentOrReservePerPcs: Number(formBankInstallmentCost) || 0,
      defaultBaseSellingPrice: Number(formBaseSellingPrice) || modalRecommendedPrice,
    };

    try {
      const action = editingConfigId ? 'update' : 'create';
      const res = await fetch('/api/hpp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, config: newConfig }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menyimpan ke server');
      }

      const updatedList = data.data as ProductHppConfig[];
      setConfigs(updatedList);
      saveStoredHppConfigs(updatedList);
      setIsProductFormOpen(false);
      alert(data.message || 'Produk Master HPP berhasil disimpan!');
    } catch (err: any) {
      alert(`Gagal menyimpan: ${err.message}`);
    } finally {
      setIsSubmittingHpp(false);
    }
  };

  const handleDeleteProduct = async (configId: string, prodName: string) => {
    if (!confirm(`Yakin ingin menghapus acuan HPP untuk "${prodName}"? Tindakan ini akan menghapus acuan secara permanen dari database.`)) {
      return;
    }

    try {
      const res = await fetch('/api/hpp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: configId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menghapus');
      }

      const updatedList = data.data as ProductHppConfig[];
      setConfigs(updatedList);
      saveStoredHppConfigs(updatedList);
      alert(`Produk "${prodName}" berhasil dihapus dari Master HPP!`);
    } catch (err: any) {
      alert(`Gagal menghapus: ${err.message}`);
    }
  };

  // -------------------------------------------------------------
  // TAB 3: REKAP KOMISI MARKETING PERIODE
  // -------------------------------------------------------------
  const [commissionPeriod, setCommissionPeriod] = useState<'TODAY' | 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM'>('THIS_MONTH');
  const [customStart, setCustomStart] = useState<string>('');
  const [customEnd, setCustomEnd] = useState<string>('');
  const [salesFilter, setSalesFilter] = useState<string>('ALL');

  const commissionData = useMemo(() => {
    return getMarketingCommissions(
      orders,
      commissionPeriod,
      customStart,
      customEnd,
      salesFilter === 'ALL' ? undefined : salesFilter
    );
  }, [orders, commissionPeriod, customStart, customEnd, salesFilter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-2 sm:p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-[1220px] rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[96vh]">
        
        {/* Header Modal */}
        <div className="bg-white border-b border-slate-200 px-5 py-3.5 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2A1810] text-white shadow-xs">
              <Calculator className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black tracking-tight text-slate-900 flex items-center gap-2 flex-wrap">
                <span>Kalkulator HPP, Harga Jual &amp; Profit</span>
                <span className="rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold px-2.5 py-0.5">
                  SOP Min. Margin {sopMinMarginPct}% ({orderScheme})
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                Semua biaya di panel kiri dihitung per 1 pcs baju, lalu otomatis dikalikan Qty order di simulasi kanan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('CALCULATOR')}
              className="px-3.5 py-2 rounded-xl bg-[#2A1810] text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>Kalkulator HPP &amp; Jual</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: KALKULATOR HARGA JUAL OTOMATIS & FLEKSIBEL STANDAR KONVEKSI        */}
        {/* ========================================================================= */}
        {activeTab === 'CALCULATOR' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#FAF8F5]">
            {/* Top Bar: Tarik Rincian dari SPK Order + Model Acuan HPP + Action Buttons */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
                <div className="relative flex-1 min-w-[240px] max-w-md">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 mb-1">
                    <FileText className="h-3 w-3 text-[#C85A28]" />
                    TARIK RINCIAN DARI SPK ORDER
                  </span>
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={spkSearchQuery}
                      onFocus={() => setShowSpkList(true)}
                      onBlur={() => setTimeout(() => setShowSpkList(false), 180)}
                      onChange={(e) => {
                        setSpkSearchQuery(e.target.value);
                        setShowSpkList(true);
                      }}
                      placeholder="-- Tarik dari Quotation (QUO) / SPK Order --"
                      className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 bg-[#FAF8F5] text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#C85A28]"
                    />
                    {showSpkList && (
                      <div className="absolute left-0 right-0 top-10 z-30 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100">
                        {[
                          ...quotationLookupList.map((q) => ({
                            type: 'QUO' as const,
                            code: q.quotationNo || q.id,
                            buyerName: q.buyerName || '-',
                            productName: `${q.articleName || q.category || '-'} (${q.businessModel || 'CMT'})`,
                            qty: Number(q.estimatedQty) || 24,
                            price: Number(q.ownerRevisedPrice || q.unitPrice) || 0,
                            rawQuotation: q,
                          })),
                          ...sopOrdersList.map((o) => ({ ...o, type: 'SPK' as const, rawQuotation: null })),
                          ...orders.map((o) => ({
                            type: 'SPK' as const,
                            code: o.spkNumber,
                            buyerName: o.customerName,
                            productName: o.productType,
                            qty: o.totalQty || 24,
                            price: o.totalQty > 0 ? Math.round((o.totalPrice || 0) / o.totalQty) : 0,
                            rawQuotation: null,
                          })),
                        ]
                          .filter((x) => {
                            const q = spkSearchQuery.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              x.code.toLowerCase().includes(q) ||
                              x.buyerName.toLowerCase().includes(q) ||
                              x.productName.toLowerCase().includes(q)
                            );
                          })
                          .slice(0, 12)
                          .map((item, idx) => (
                            <button
                              key={`${item.type}-${item.code}-${idx}`}
                              type="button"
                              onMouseDown={() => {
                                setSpkSearchQuery(`${item.code} — ${item.buyerName} (${item.productName})`);
                                if (item.rawQuotation) {
                                  applyQuotationToCalculator(item.rawQuotation);
                                } else {
                                  unlockQuotationLocks();
                                  setOrderQuantity(item.qty || 24);
                                  if (item.price > 0) setTargetSellingPrice(item.price);
                                }
                                setShowSpkList(false);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-[#FDF6F0] text-xs flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                                      item.type === 'QUO' ? 'bg-[#FAE8DB] text-[#8C3914]' : 'bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    {item.type}
                                  </span>
                                  <span className="font-mono font-bold text-[#B44D1F]">{item.code}</span>
                                  <span className="text-slate-700 font-semibold truncate">{item.buyerName}</span>
                                </div>
                                <span className="text-slate-500 block text-[11px] truncate">{item.productName}</span>
                              </div>
                              <span className="font-mono font-bold text-slate-700 shrink-0">{item.qty} pcs</span>
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    SKEMA ORDER
                  </span>
                  <div className="inline-flex h-9 rounded-xl bg-slate-100 p-0.5 border border-slate-200">
                    {(['FOB', 'CMT'] as const).map((scheme) => (
                      <button
                        key={scheme}
                        type="button"
                        onClick={() => setOrderScheme(scheme)}
                        className={`px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          orderScheme === scheme ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {scheme === 'FOB' ? 'FOB (Full)' : 'CMT (Maklon)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    MODEL ACUAN HPP
                  </span>
                  <select
                    value={selectedProduct}
                    onChange={(e) => handleSelectProduct(e.target.value)}
                    className="h-9 bg-slate-50 border border-slate-200 rounded-xl px-3 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#C85A28] cursor-pointer"
                  >
                    {configs.map((c) => (
                      <option key={c.id} value={c.productType}>{c.productType}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-3 sm:pt-0">
                <button
                  type="button"
                  onClick={handleCopyWhatsAppText}
                  className="h-9 flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                  title="Salin Rincian Kalkulasi HPP untuk WhatsApp"
                >
                  {copyFeedback ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-500" />}
                  <span>{copyFeedback ? 'Tersalin!' : 'Salin Format WA'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-9 flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                  title="Cetak Lembar Kerja HPP"
                >
                  <Printer className="h-3.5 w-3.5 text-slate-500" />
                  <span>Cetak PDF</span>
                </button>

                {isOwnerOrAdmin && (
                  <button
                    type="button"
                    onClick={handleSaveCurrentAsMaster}
                    className="h-9 flex items-center gap-1.5 px-3.5 rounded-xl bg-[#C85A28] hover:bg-[#B44D1F] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                    title="Simpan angka rincian ini sebagai default preset model ini"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Simpan Preset ke Master</span>
                  </button>
                )}
              </div>
            </div>

            {purchasingNotice && (
              <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{purchasingNotice}</span>
              </div>
            )}

            {activeQuotationRef && (
              <div className="rounded-2xl bg-[#FDF6F0] border border-[#EED2C0] px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1 font-black text-[#5C240C]">
                    <Lock className="h-3.5 w-3.5 text-[#B44D1F]" />
                    Rujukan Quotation: {activeQuotationRef.quotationNo}
                  </span>
                  <span className="text-[#B44D1F] font-semibold truncate">
                    &bull; {activeQuotationRef.buyerName} ({activeQuotationRef.qty} pcs)
                  </span>
                  <span className="rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                    Hanya tampilkan tanggungan Garment ({activeQuotationRef.buyerTasks.length} item Buyer disembunyikan)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={unlockQuotationLocks}
                  className="h-7 px-3 rounded-lg border border-[#E3B89E] bg-white hover:bg-[#FAE8DB] text-[#5C240C] font-bold text-[11px] flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Unlock className="h-3 w-3" />
                  <span>Lepas Kunci</span>
                </button>
              </div>
            )}

            {/* Alert Status SOP Margin */}
            {calcResult.grossMarginPercent < sopMinMarginPct ? (
              <div className="rounded-2xl bg-rose-50 border border-rose-300 px-4 py-3 text-xs text-rose-950 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-rose-900">
                      Margin Di Bawah Batas SOP {orderScheme} ({calcResult.grossMarginPercent}%)
                    </span>
                    <span className="text-rose-700 ml-1.5">
                      — Naikkan harga jual ke minimal <b>{formatRupiah(Math.ceil(calcResult.totalHpp / (1 - sopMinMarginPct / 100)))}/pcs</b> agar memenuhi SOP {sopMinMarginPct}%.
                    </span>
                  </div>
                </div>
                <span className="rounded-full bg-rose-600 text-white font-bold px-3 py-1 text-xs">
                  Profit Bersih: {formatRupiah(calcResult.netProfitPerPcs)} / pcs
                </span>
              </div>
            ) : (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-300 px-4 py-2.5 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    <b className="text-emerald-900">Margin Sehat &amp; Memenuhi SOP {orderScheme} ({calcResult.grossMarginPercent}%)</b>
                    <span className="text-emerald-700"> — Struktur biaya aman dan tim marketing berhak atas komisi pesanan.</span>
                  </span>
                </div>
                <span className="rounded-full bg-emerald-600 text-white font-bold px-3 py-1 text-xs">
                  Profit Bersih: {formatRupiah(calcResult.profitPerPcs)} / pcs
                </span>
              </div>
            )}

            {/* Grid Utama 2 Kolom: Kiri (3 Kategori Biaya HPP) | Kanan (Struktur Harga Jual & Hasil) */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.14fr_1fr] gap-5 items-start">
              {/* ============================================================ */}
              {/* KOLOM KIRI: 3 KELOMPOK BIAYA HPP DETAIL                      */}
              {/* ============================================================ */}
              <div className="space-y-4 min-w-0">
                {/* 1. BIAYA BAHAN BAKU & KAIN (PER 1 PCS) */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="h-4 w-4 text-slate-600" />
                      <span>1. BIAYA BAHAN BAKU &amp; KAIN (PER 1 PCS)</span>
                    </span>
                    <span className="text-xs font-bold font-mono text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                      Subtotal/pcs: {formatRupiah(calcResult.subtotalDirectMaterial)}
                    </span>
                  </div>

                  {(isCmtMode || lockedFields.mainFabric) ? (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 flex items-center justify-between gap-2">
                      <span>
                        <b>{isCmtMode ? 'Mode CMT (Maklon)' : 'Kain Tanggungan Buyer'}:</b> Kain utama disediakan Buyer (<b>Rp 0</b>) &amp; form kain disembunyikan. Fokus hitung tanggungan Garment.
                      </span>
                    </div>
                  ) : (
                    /* Spesifikasi Kain Utama */
                    <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Spesifikasi Kain Utama</span>
                      <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[11px] font-bold">
                        {(['Meter', 'Yard', 'Kg'] as const).map((u) => (
                          <button
                            key={u}
                            type="button"
                            onClick={() => setFabricUnit(u)}
                            className={`px-2.5 py-0.5 rounded-md cursor-pointer transition-colors ${
                              fabricUnit === u ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {u}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div>
                        <span className="text-[10px] font-semibold text-slate-500 block mb-1">Nama Kain Utama</span>
                        <input
                          type="text"
                          value={fabricName}
                          onChange={(e) => setFabricName(e.target.value)}
                          className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-900"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold text-slate-500 block mb-1">Kode / Warna Kain</span>
                        <input
                          type="text"
                          placeholder="Misal: Kode 05 / Hitam Navy"
                          value={fabricCodeColor}
                          onChange={(e) => setFabricCodeColor(e.target.value)}
                          className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold text-slate-500 block mb-1">Variasi / Kombinasi</span>
                        <input
                          type="text"
                          placeholder="Opsional (Abu, Merah...)"
                          value={fabricVariation}
                          onChange={(e) => setFabricVariation(e.target.value)}
                          className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div>
                        <span className="text-[10px] font-semibold text-slate-500 block mb-1">
                          Kebutuhan / Baju ({fabricUnit})
                        </span>
                        <div className="relative">
                          <input
                            type="number"
                            step="0.05"
                            min="0"
                            value={fabricNeedPerPcs}
                            onChange={(e) => {
                              const need = Number(e.target.value) || 0;
                              setFabricNeedPerPcs(need);
                              setFabricCost(Math.round(need * (Number(fabricPricePerUnit) || 0)));
                            }}
                            className="w-full h-8 px-2.5 pr-8 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold text-slate-900"
                          />
                          <span className="absolute right-2.5 top-1.5 text-[11px] text-slate-400">
                            {fabricUnit === 'Meter' ? 'm' : fabricUnit === 'Yard' ? 'yd' : 'kg'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {fabricUnit === 'Meter'
                            ? `${fabricNeedPerPcs} m ≈ ${(fabricNeedPerPcs * 1.0936).toFixed(2)} yard`
                            : fabricUnit === 'Yard'
                              ? `${fabricNeedPerPcs} yd ≈ ${(fabricNeedPerPcs * 0.9144).toFixed(2)} m`
                              : `${fabricNeedPerPcs} kg / baju`}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] font-semibold text-slate-500 block mb-1">
                          Harga Kain / {fabricUnit}
                        </span>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1.5 text-slate-400 text-xs">Rp</span>
                          <input
                            type="number"
                            min="0"
                            value={fabricPricePerUnit}
                            onChange={(e) => {
                              const price = Number(e.target.value) || 0;
                              setFabricPricePerUnit(price);
                              setFabricCost(Math.round((Number(fabricNeedPerPcs) || 0) * price));
                            }}
                            className="w-full h-8 pl-7 pr-2 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold text-slate-900"
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Sesuai satuan Meter / Yard / Kg</span>
                      </div>

                      <div>
                        <span className="text-[10px] font-semibold text-slate-500 block mb-1">Biaya Kain Pokok / pcs</span>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1.5 text-slate-400 text-xs">Rp</span>
                          <input
                            type="number"
                            min="0"
                            value={fabricCost}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0;
                              setFabricCost(val);
                              if (fabricNeedPerPcs > 0) {
                                setFabricPricePerUnit(Math.round(val / fabricNeedPerPcs));
                              }
                            }}
                            className="w-full h-8 pl-7 pr-2 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold text-slate-900"
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Otomatis = Kebutuhan &times; Harga</span>
                      </div>
                    </div>
                    </div>
                  )}

                  {/* Furing + Kain Keras / Trikot */}
                  {(!activeQuotationRef || !lockedFields.interlining) && (
                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setShowFuring((v) => !v)}
                          className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          {showFuring ? '- Tutup Furing (Lining)' : '+ Tambah Furing (Lining)'}
                        </button>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold text-slate-600">Kain Keras / Trikot:</span>
                          <div className="relative w-28">
                            <span className="absolute left-2 top-1.5 text-slate-400 text-xs">Rp</span>
                            <input
                              type="number"
                              min="0"
                              value={interliningCost}
                              onChange={(e) => setInterliningCost(Number(e.target.value) || 0)}
                              className="w-full h-8 pl-7 pr-2 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold text-slate-900"
                            />
                          </div>
                        </div>
                      </div>

                    {showFuring && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-500 block mb-0.5">Nama Kain Furing</span>
                          <input
                            type="text"
                            value={furingName}
                            onChange={(e) => setFuringName(e.target.value)}
                            className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block mb-0.5">Kebutuhan (m/pcs)</span>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={furingNeedPerPcs}
                            onChange={(e) => setFuringNeedPerPcs(Number(e.target.value) || 0)}
                            className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block mb-0.5">Harga/m (= {formatRupiah(furingTotalCost)}/pcs)</span>
                          <input
                            type="number"
                            min="0"
                            value={furingPricePerUnit}
                            onChange={(e) => setFuringPricePerUnit(Number(e.target.value) || 0)}
                            className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold"
                          />
                        </div>
                      </div>
                    )}
                    </div>
                  )}

                  {/* Aksesoris per 1 Baju */}
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-800">
                          {activeQuotationRef
                            ? `Aksesoris Tanggungan Garment (${accessoryItems.filter((x) => !x.lockedByBuyer).length} Item)`
                            : `Aksesoris per 1 Baju (${accessoryItems.length} Item)`}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-xs font-bold text-slate-800">
                          {formatRupiah(accessoriesCost)}/pcs
                        </span>
                        <span className="text-[11px] text-slate-500">
                          (= {formatRupiah(accessoriesCost * orderQuantity)} utk {orderQuantity} pcs)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAccessoriesPanel((v) => !v)}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                      >
                        {showAccessoriesPanel ? 'Sembunyikan' : 'Tampilkan'}
                      </button>
                    </div>

                    {showAccessoriesPanel && (
                      <>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setAccessoryItems((prev) => [
                                ...prev,
                                { id: `acc-${Date.now()}`, name: 'Aksesoris Tambahan', qtyPerPcs: 1, unit: 'pcs', unitPrice: 500, packType: 'lusin' },
                              ])
                            }
                            className="h-7 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
                          >
                            + Tambah Aksesoris
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { name: 'Kancing Lubang 4 (Besar & Manset)', qty: 9, unit: 'pcs', price: 250, packType: 'gross' as const, label: '+ Kancing Lubang 4' },
                            { name: 'Resleting Utama YKK', qty: 1, unit: 'pcs', price: 4500, packType: 'lusin' as const, label: '+ Resleting Utama YKK' },
                            { name: 'Resleting Saku', qty: 2, unit: 'pcs', price: 1500, packType: 'lusin' as const, label: '+ Resleting Saku' },
                            { name: 'Benang Jahit (5000 yd)', qty: 1, unit: 'set', price: 600, packType: 'cones_jahit' as const, label: '+ Benang Jahit (5000 yd)' },
                            { name: 'Benang Obras (3-4 Jalur)', qty: 1, unit: 'set', price: 700, packType: 'cones_obras' as const, label: '+ Benang Obras (3-4 Jalur)' },
                            { name: 'Rib Leher / Tangan', qty: 1, unit: 'set', price: 2500, packType: 'lusin' as const, label: '+ Rib Leher / Tangan' },
                            { name: 'Tali Kur + Stopper', qty: 1, unit: 'set', price: 1200, packType: 'lusin' as const, label: '+ Tali Kur + Stopper' },
                            { name: 'Busa Pundak / Padding', qty: 1, unit: 'set', price: 2000, packType: 'lusin' as const, label: '+ Busa Pundak / Padding' },
                            { name: 'Velcro / Perekat', qty: 1, unit: 'set', price: 800, packType: 'lusin' as const, label: '+ Velcro / Perekat' },
                            { name: 'List Scotchlite', qty: 1, unit: 'm', price: 2500, packType: 'lusin' as const, label: '+ List Scotchlite' },
                            { name: 'Label Brand + Hangtag', qty: 1, unit: 'set', price: 1000, packType: 'lusin' as const, label: '+ Label Brand + Hangtag' },
                            { name: 'Polybag OPP + Sticker Size', qty: 1, unit: 'pcs', price: 450, packType: 'lusin' as const, label: '+ Polybag OPP' },
                            { name: 'Master Carton Box (Packing)', qty: 1, unit: 'set', price: 1000, packType: 'lusin' as const, label: '+ Master Carton' },
                            { name: 'Care Label + Size Label', qty: 1, unit: 'set', price: 350, packType: 'lusin' as const, label: '+ Care & Size Label' },
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() =>
                                setAccessoryItems((prev) => [
                                  ...prev,
                                  {
                                    id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                    name: preset.name,
                                    qtyPerPcs: preset.qty,
                                    unit: preset.unit,
                                    unitPrice: preset.price,
                                    packType: preset.packType,
                                  },
                                ])
                              }
                              className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-[#FDF6F0] hover:border-[#EED2C0] text-[11px] font-medium text-slate-700 cursor-pointer transition-colors"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>

                        <div className="space-y-2 pt-1">
                          {accessoryItems
                            .filter((item) => !activeQuotationRef || !item.lockedByBuyer)
                            .map((item) => {
                            const totalNeeded = Math.round((Number(item.qtyPerPcs) || 0) * orderQuantity);
                            const rowCost = Math.round((Number(item.qtyPerPcs) || 0) * (Number(item.unitPrice) || 0));
                            const grossCount = (totalNeeded / 144).toFixed(2);
                            const packLabel =
                              item.packType === 'gross'
                                ? `Butuh ${totalNeeded} ${item.unit} → ${grossCount} Gross (1 Gross = 144 pcs)`
                                : item.packType === 'cones_jahit'
                                  ? `Std ${orderQuantity} baju ≈ ${Math.max(1, Math.ceil(orderQuantity / 20))} Cones Jahit + ${Math.max(1, Math.ceil(orderQuantity / 8))} Cones Obras`
                                  : `Butuh ${totalNeeded} ${item.unit}/pcs (1 Lusin = 12 pcs)`;
                            const packBadge =
                              item.packType === 'gross'
                                ? `Pack Toko (${orderQuantity} pcs): ${(Math.ceil((totalNeeded / 144) * 2) / 2).toFixed(1)} Gross`
                                : item.packType === 'cones_jahit' || item.packType === 'cones_obras'
                                  ? `Pack Toko (${orderQuantity} pcs): ${Math.max(1, Math.ceil(orderQuantity / 24))} Pack Cones`
                                  : `Pack Toko (${orderQuantity} pcs): ${Math.ceil(totalNeeded / 12)} Lusin (${Math.ceil(totalNeeded / 12) * 12} pcs)`;
                            return (
                              <div
                                key={item.id}
                                className={`p-2.5 rounded-xl border space-y-1 ${
                                  item.lockedByBuyer
                                    ? 'border-slate-200 bg-slate-100/80 opacity-80'
                                    : activeQuotationRef
                                      ? 'border-emerald-200 bg-emerald-50/30'
                                      : 'border-slate-200 bg-slate-50/50'
                                }`}
                              >
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <input
                                    type="text"
                                    disabled={item.lockedByBuyer}
                                    value={item.name}
                                    onChange={(e) =>
                                      setAccessoryItems((prev) =>
                                        prev.map((x) => (x.id === item.id ? { ...x, name: e.target.value } : x))
                                      )
                                    }
                                    className={`flex-1 min-w-[140px] h-7 px-2 rounded-md border border-slate-200 font-semibold ${
                                      item.lockedByBuyer ? 'bg-slate-100 text-slate-500' : 'bg-white text-slate-800'
                                    }`}
                                  />
                                  {item.lockedByBuyer && (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-slate-200 text-slate-700 px-1.5 py-0.5 text-[9px] font-bold">
                                      <Lock className="h-2.5 w-2.5" /> Buyer (Rp 0)
                                    </span>
                                  )}
                                  {!item.lockedByBuyer && activeQuotationRef && (
                                    <span className="rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.5 text-[9px] font-bold">
                                      Garment
                                    </span>
                                  )}
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.5"
                                    disabled={item.lockedByBuyer}
                                    value={item.qtyPerPcs}
                                    onChange={(e) =>
                                      setAccessoryItems((prev) =>
                                        prev.map((x) => (x.id === item.id ? { ...x, qtyPerPcs: Number(e.target.value) || 0 } : x))
                                      )
                                    }
                                    className={`w-14 h-7 px-1.5 rounded-md border border-slate-200 text-center font-mono font-bold ${
                                      item.lockedByBuyer ? 'bg-slate-100 text-slate-400' : 'bg-white'
                                    }`}
                                  />
                                  <span className="text-[11px] text-slate-500 w-7">{item.unit}</span>
                                  <div className="relative w-20">
                                    <span className="absolute left-1.5 top-1 text-[10px] text-slate-400">Rp</span>
                                    <input
                                      type="number"
                                      min="0"
                                      disabled={item.lockedByBuyer}
                                      value={item.unitPrice}
                                      onChange={(e) =>
                                        setAccessoryItems((prev) =>
                                          prev.map((x) => (x.id === item.id ? { ...x, unitPrice: Number(e.target.value) || 0 } : x))
                                        )
                                      }
                                      className={`w-full h-7 pl-6 pr-1 rounded-md border border-slate-200 text-right font-mono font-bold ${
                                        item.lockedByBuyer ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white'
                                      }`}
                                    />
                                  </div>
                                  <span className="font-mono font-bold text-slate-900 w-20 text-right">
                                    {formatRupiah(rowCost)}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={item.lockedByBuyer}
                                    onClick={() => setAccessoryItems((prev) => prev.filter((x) => x.id !== item.id))}
                                    className={`p-1 ${item.lockedByBuyer ? 'text-slate-300 cursor-not-allowed' : 'text-slate-400 hover:text-rose-600 cursor-pointer'}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                                  <span className="text-slate-500">{packLabel}</span>
                                  <span className="font-semibold text-[#B44D1F]">{packBadge}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Toleransi Susut & Reject Kain (hanya jika kain dari Garment) */}
                  {!isCmtMode && !lockedFields.mainFabric && (
                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-slate-800">+/- Toleransi Susut &amp; Reject Kain</span>
                      <span className="text-[11px] text-slate-500 ml-1">(Standar 3% - 5% dari kain)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setWasteRejectCost(Math.round(effectiveFabricCost * 0.03))}
                        className="h-7 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        3%
                      </button>
                      <button
                        type="button"
                        onClick={() => setWasteRejectCost(Math.round(effectiveFabricCost * 0.05))}
                        className="h-7 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        5%
                      </button>
                      <div className="relative w-28">
                        <span className="absolute left-2 top-1.5 text-slate-400 text-xs">Rp</span>
                        <input
                          type="number"
                          min="0"
                          value={wasteRejectCost}
                          onChange={(e) => setWasteRejectCost(Number(e.target.value) || 0)}
                          className="w-full h-7 pl-7 pr-2 rounded-lg border border-slate-200 bg-white font-mono font-bold text-slate-900"
                        />
                      </div>
                    </div>
                    </div>
                  )}
                </div>

                {/* 2. ONGKOS PRODUKSI (PER 1 PCS) */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Scissors className="h-4 w-4 text-slate-600" />
                      <span>2. ONGKOS PRODUKSI (PER 1 PCS)</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-[10px] font-bold">
                        <button
                          type="button"
                          onClick={() => setSewingMode('MANUAL')}
                          className={`px-2 py-0.5 rounded-md cursor-pointer ${
                            sewingMode === 'MANUAL' ? 'bg-slate-900 text-white' : 'text-slate-600'
                          }`}
                        >
                          Pecah Pola / Manual
                        </button>
                        <button
                          type="button"
                          onClick={() => setSewingMode('LINE')}
                          className={`px-2 py-0.5 rounded-md cursor-pointer ${
                            sewingMode === 'LINE' ? 'bg-slate-900 text-white' : 'text-slate-600'
                          }`}
                        >
                          Hitung Line (SMV)
                        </button>
                      </div>
                      <span className="text-xs font-bold font-mono text-slate-800 bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200">
                        Subtotal/pcs: {formatRupiah(calcResult.subtotalVariableCost)}
                      </span>
                    </div>
                  </div>

                  {sewingMode === 'LINE' && (
                    <div className="p-3 rounded-xl border border-[#EED2C0] bg-[#FDF6F0] space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#3B1808]">
                          Kalkulator Ongkos Jahit Line Garment (Operator &times; Upah Harian &divide; Target Output)
                        </span>
                        <span className="font-mono font-black text-[#8C3914]">
                          = {formatRupiah(effectiveSewingCost)} / pcs
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <span className="text-[10px] text-[#8C3914] font-semibold block mb-0.5">Jml Operator Line</span>
                          <input
                            type="number"
                            min="1"
                            value={lineOperators}
                            onChange={(e) => setLineOperators(Number(e.target.value) || 1)}
                            className="w-full h-7 px-2 rounded-lg border border-[#EED2C0] bg-white font-mono font-bold text-slate-900"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-[#8C3914] font-semibold block mb-0.5">Upah Harian / Org</span>
                          <input
                            type="number"
                            min="0"
                            value={lineDailyWage}
                            onChange={(e) => setLineDailyWage(Number(e.target.value) || 0)}
                            className="w-full h-7 px-2 rounded-lg border border-[#EED2C0] bg-white font-mono font-bold text-slate-900"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-[#8C3914] font-semibold block mb-0.5">Target Output / Hari</span>
                          <input
                            type="number"
                            min="1"
                            value={lineTargetOutput}
                            onChange={(e) => setLineTargetOutput(Number(e.target.value) || 1)}
                            className="w-full h-7 px-2 rounded-lg border border-[#EED2C0] bg-white font-mono font-bold text-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Upah Jahit Line / pcs</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          disabled={sewingMode === 'LINE'}
                          value={effectiveSewingCost}
                          onChange={(e) => setSewingCost(Number(e.target.value) || 0)}
                          className={`w-full border border-slate-200 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900 ${
                            sewingMode === 'LINE' ? 'bg-slate-100 text-slate-700' : 'bg-white'
                          }`}
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">
                        {sewingMode === 'LINE' ? 'Otomatis dari Hitung Line' : 'Jahit pecah pola / line'}
                      </span>
                    </div>

                    {(!activeQuotationRef || !lockedFields.cutting) && (
                      <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1">
                        <span className="text-[10px] text-slate-600 font-bold block">Spreading &amp; Cutting</span>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                          <input
                            type="number"
                            value={cuttingCost}
                            onChange={(e) => setCuttingCost(Number(e.target.value) || 0)}
                            className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                          />
                        </div>
                        <span className="text-[9px] text-slate-400 block">Gelar kain, potong &amp; bundling</span>
                      </div>
                    )}

                    <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Lubang Kancing &amp; Bartack</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={accessoriesLaborCost}
                          onChange={(e) => setAccessoriesLaborCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Pasang kancing &amp; aksesoris</span>
                    </div>

                    <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Bordir ({embroideryPoints} Titik)</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="12"
                          value={embroideryPoints}
                          onChange={(e) => setEmbroideryPoints(Number(e.target.value) || 0)}
                          className="w-11 bg-white border border-slate-200 rounded-lg px-1 py-1 text-xs font-mono font-bold text-center"
                        />
                        <span className="text-[10px] text-slate-400">ttk &times;</span>
                        <input
                          type="number"
                          value={embroideryCostPerPoint}
                          onChange={(e) => setEmbroideryCostPerPoint(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-200 rounded-lg px-1.5 py-1 text-xs font-mono font-bold"
                        />
                      </div>
                    </div>

                    <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Sablon ({screenPrintA4Count} Lbr A4)</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="12"
                          value={screenPrintA4Count}
                          onChange={(e) => setScreenPrintA4Count(Number(e.target.value) || 0)}
                          className="w-11 bg-white border border-slate-200 rounded-lg px-1 py-1 text-xs font-mono font-bold text-center"
                        />
                        <span className="text-[10px] text-slate-400">sisi &times;</span>
                        <input
                          type="number"
                          value={screenPrintCostPerA4}
                          onChange={(e) => setScreenPrintCostPerA4(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-200 rounded-lg px-1.5 py-1 text-xs font-mono font-bold"
                        />
                      </div>
                    </div>

                    <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Print Pres Sublim / DTF</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={sublimPrintCost}
                          onChange={(e) => setSublimPrintCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Jasa sublim / cetak DTF</span>
                    </div>

                    {(!activeQuotationRef || !lockedFields.finishing) && (
                      <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1 sm:col-span-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-600 font-bold block">QC In-Line, Steam Uap &amp; Packing Karton</span>
                          <span className="text-[10px] text-slate-400">QC line, ironing, polybag &amp; master carton</span>
                        </div>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                          <input
                            type="number"
                            value={qcFinishingCost}
                            onChange={(e) => setQcFinishingCost(Number(e.target.value) || 0)}
                            className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                          />
                        </div>
                      </div>
                    )}

                    {(!activeQuotationRef || !lockedFields.preProd) && (
                      <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1 sm:col-span-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-600 font-bold block">
                            Biaya Pola, Grading Size &amp; Sample (Pre-Prod)
                          </span>
                          <span className="text-[10px] font-mono font-bold text-[#B44D1F]">
                            &divide; {orderQuantity} pcs = {formatRupiah(preProdPerPcs)} / pcs
                          </span>
                        </div>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                          <input
                            type="number"
                            min="0"
                            value={preProdTotalCost}
                            onChange={(e) => setPreProdTotalCost(Number(e.target.value) || 0)}
                            placeholder="Total biaya pola, marker & sample (dibagi Qty)"
                            className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. OVERHEAD & FIX COST (PER 1 PCS) */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div>
                      <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                        <Building2 className="h-4 w-4 text-slate-600" />
                        <span>3. OVERHEAD &amp; FIX COST (PER 1 PCS)</span>
                      </span>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Alokasi beban tetap per 1 baju — saat Qty order {orderQuantity} pcs, total alokasi menjadi {formatRupiah(calcResult.subtotalFixedOverhead * orderQuantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowFohHelper((v) => !v)}
                        className="px-2.5 py-1 rounded-lg border border-[#EED2C0] bg-[#FDF6F0] hover:bg-[#FAE8DB] text-[10px] font-bold text-[#8C3914] cursor-pointer"
                      >
                        {showFohHelper ? 'Tutup Hitung FOH' : 'Hitung FOH Garment'}
                      </button>
                      <span className="text-xs font-bold font-mono text-slate-800 bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200">
                        Subtotal/pcs: {formatRupiah(calcResult.subtotalFixedOverhead)}
                      </span>
                    </div>
                  </div>

                  {showFohHelper && (
                    <div className="p-3 rounded-xl border border-[#EED2C0] bg-[#FDF6F0] space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#3B1808]">
                          Alokasi Factory Overhead (FOH Harian &times; Hari Kerja &divide; {orderQuantity} pcs)
                        </span>
                        <span className="font-mono font-black text-[#8C3914]">
                          = {formatRupiah(Math.round((fohDailyCost * fohWorkDays) / Math.max(1, orderQuantity)))} / pcs
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                        <div>
                          <span className="text-[10px] text-[#8C3914] font-semibold block mb-0.5">FOH Pabrik / Hari</span>
                          <input
                            type="number"
                            min="0"
                            value={fohDailyCost}
                            onChange={(e) => setFohDailyCost(Number(e.target.value) || 0)}
                            className="w-full h-7 px-2 rounded-lg border border-[#EED2C0] bg-white font-mono font-bold text-slate-900"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-[#8C3914] font-semibold block mb-0.5">Lama Pengerjaan (Hari)</span>
                          <input
                            type="number"
                            min="1"
                            value={fohWorkDays}
                            onChange={(e) => setFohWorkDays(Number(e.target.value) || 1)}
                            className="w-full h-7 px-2 rounded-lg border border-[#EED2C0] bg-white font-mono font-bold text-slate-900"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const fohPerPcs = Math.round((fohDailyCost * fohWorkDays) / Math.max(1, orderQuantity));
                            setManagementCost(Math.round(fohPerPcs * 0.5));
                            setElectricityCost(Math.round(fohPerPcs * 0.25));
                            setRentMaintenanceCost(fohPerPcs - Math.round(fohPerPcs * 0.5) - Math.round(fohPerPcs * 0.25));
                            setBuildingRentCost(0);
                            setInstallmentCost(0);
                            setConsumptionCost(0);
                            setMarketingOverheadCost(0);
                            setOverheadMaklonCost(0);
                          }}
                          className="h-7 px-3 rounded-lg bg-[#C85A28] hover:bg-[#B44D1F] text-white font-bold text-[11px] cursor-pointer"
                        >
                          Terapkan ke Overhead
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {[
                      { label: 'Manajemen / pcs', val: managementCost, set: setManagementCost, sub: `Staf/admin (${orderQuantity} pcs = ${(managementCost * orderQuantity).toLocaleString('id-ID')})` },
                      { label: 'Listrik & Air / pcs', val: electricityCost, set: setElectricityCost, sub: `Utilitas (${orderQuantity} pcs = ${(electricityCost * orderQuantity).toLocaleString('id-ID')})` },
                      { label: 'Maintenance / Beli Mesin', val: rentMaintenanceCost, set: setRentMaintenanceCost, sub: `Servis & pengadaan mesin` },
                      { label: 'Beban Sewa Gedung / pcs', val: buildingRentCost, set: setBuildingRentCost, sub: `Sewa gedung (${orderQuantity} pcs = ${(buildingRentCost * orderQuantity).toLocaleString('id-ID')})` },
                      { label: 'Biaya Cicilan / pcs', val: installmentCost, set: setInstallmentCost, sub: `Cicilan (${orderQuantity} pcs = ${(installmentCost * orderQuantity).toLocaleString('id-ID')})` },
                      { label: 'Biaya Konsumsi / pcs', val: consumptionCost, set: setConsumptionCost, sub: `Makan tim (${orderQuantity} pcs = ${(consumptionCost * orderQuantity).toLocaleString('id-ID')})` },
                      { label: 'Biaya Marketing / pcs', val: marketingOverheadCost, set: setMarketingOverheadCost, sub: `Iklan & promosi (${orderQuantity} pcs = ${(marketingOverheadCost * orderQuantity).toLocaleString('id-ID')})` },
                      { label: 'Overhead Lain / pcs', val: overheadMaklonCost, set: setOverheadMaklonCost, sub: `Cadangan operasional workshop`, span2: true },
                    ].map((ov) => (
                      <div key={ov.label} className={`p-2.5 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1 ${ov.span2 ? 'sm:col-span-2' : ''}`}>
                        <span className="text-[10px] text-slate-600 font-bold block">{ov.label}</span>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                          <input
                            type="number"
                            min="0"
                            value={ov.val}
                            onChange={(e) => ov.set(Number(e.target.value) || 0)}
                            className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                          />
                        </div>
                        <span className="text-[9px] text-slate-400 block truncate">{ov.sub}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* TOTAL MODAL HPP PER 1 PCS BAJU */}
                <div className="bg-gradient-to-r from-[#2A1810] via-[#3B2316] to-[#2A1810] rounded-2xl p-4 text-white shadow-md flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-100 flex items-center gap-1.5">
                      <Calculator className="h-4 w-4 text-amber-300" />
                      <span>TOTAL MODAL HPP PER 1 PCS BAJU</span>
                    </span>
                    <p className="text-xs text-amber-200/80">
                      Bahan ({formatRupiah(calcResult.subtotalDirectMaterial)}) + Ongkos ({formatRupiah(calcResult.subtotalVariableCost)}) + Overhead ({formatRupiah(calcResult.subtotalFixedOverhead)})
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black font-mono text-white block">
                      {formatRupiah(calcResult.totalHpp)}
                    </span>
                    <span className="text-[10px] text-amber-200">per 1 lembar pakaian</span>
                  </div>
                </div>
              </div>

              {/* ============================================================ */}
              {/* KOLOM KANAN: STRUKTUR HARGA JUAL, SIMULASI & RINCIAN MODAL   */}
              {/* ============================================================ */}
              <div className="space-y-4 min-w-0">
                {/* 4. STRUKTUR HARGA JUAL */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <TrendingUp className="h-4 w-4 text-slate-600" />
                      <span>4. STRUKTUR HARGA JUAL</span>
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">Standar Garment ({orderScheme})</span>
                  </div>

                  {/* % Target Profit */}
                  <div className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">% Target Profit (% HPP):</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={targetProfitPercent}
                          onChange={(e) => setTargetProfitPercent(Number(e.target.value) || 0)}
                          className="w-14 bg-white border border-slate-300 rounded-lg px-1.5 py-0.5 text-xs font-mono font-black text-center text-slate-900"
                        />
                        <span className="text-xs font-bold text-slate-700">%</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[20, 25, 30, 35, 40, 50].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setTargetProfitPercent(pct)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            targetProfitPercent === pct
                              ? 'bg-slate-900 text-white shadow-2xs'
                              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="text-slate-600">Nominal Profit ({targetProfitPercent}% &times; HPP):</span>
                      <span className="font-mono font-bold text-emerald-700">+{formatRupiah(calcResult.profitAmount)}</span>
                    </div>
                  </div>

                  {/* PPN (Pajak): Non-PPN / 0,5% / 11% / 12% */}
                  <div className="p-3 bg-slate-50/50 rounded-xl border border-slate-200 space-y-2 text-xs">
                    <span className="font-bold text-slate-800 block">PPN (Pajak):</span>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="inline-flex rounded-lg bg-white p-0.5 border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setIncludePpn(false)}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                            !includePpn ? 'bg-slate-900 text-white' : 'text-slate-600'
                          }`}
                        >
                          Non-PPN
                        </button>
                        {[0.5, 11, 12].map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => {
                              setIncludePpn(true);
                              setPpnPercent(rate);
                            }}
                            className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                              includePpn && ppnPercent === rate ? 'bg-slate-900 text-white' : 'text-slate-600'
                            }`}
                          >
                            PPN {String(rate).replace('.', ',')}%
                          </button>
                        ))}
                      </div>
                      <span className="font-mono font-bold text-slate-900">
                        {includePpn ? `+${formatRupiah(calcResult.ppnAmount)}` : 'Rp 0'}
                      </span>
                    </div>
                    {includePpn && (
                      <span className="text-[10px] text-slate-500 block">
                        *Dihitung dari DPP / HPP Dasar ({formatRupiah(calcResult.totalHpp)} &times; {String(ppnPercent).replace('.', ',')}%)
                      </span>
                    )}
                  </div>

                  {/* Komisi Sales (Auto 3%), Distribusi, Cadangan */}
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] text-slate-600 font-bold leading-tight">Komisi Sales</span>
                        <button
                          type="button"
                          onClick={() => setAutoCommission3Pct((v) => !v)}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-black cursor-pointer ${
                            autoCommission3Pct ? 'bg-[#C85A28] text-white' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          Auto 3%
                        </button>
                      </div>
                      <div className="relative">
                        <span className="absolute left-2 top-1 text-slate-400 font-bold text-[10px]">Rp</span>
                        <input
                          type="number"
                          disabled={autoCommission3Pct}
                          value={effectiveCommissionPerPcs}
                          onChange={(e) => setCommissionPerPcs(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-200 rounded px-1.5 pl-6 py-0.5 font-mono text-xs font-bold disabled:bg-slate-100"
                        />
                      </div>
                    </div>

                    <div className="p-2 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Distribusi / Ongkir</span>
                      <div className="relative">
                        <span className="absolute left-2 top-1 text-slate-400 font-bold text-[10px]">Rp</span>
                        <input
                          type="number"
                          value={distributionCost}
                          onChange={(e) => setDistributionCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-200 rounded px-1.5 pl-6 py-0.5 font-mono text-xs font-bold"
                        />
                      </div>
                    </div>

                    <div className="p-2 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Cadangan / Lain</span>
                      <div className="relative">
                        <span className="absolute left-2 top-1 text-slate-400 font-bold text-[10px]">Rp</span>
                        <input
                          type="number"
                          value={bankInstallmentOrReserve}
                          onChange={(e) => setBankInstallmentOrReserve(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-200 rounded px-1.5 pl-6 py-0.5 font-mono text-xs font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* REKOMENDASI HARGA JUAL STANDAR */}
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 block">
                        REKOMENDASI HARGA JUAL STANDAR
                      </span>
                      <span className="text-xl font-black font-mono text-emerald-950 block">
                        {formatRupiah(calcResult.standardSellingPrice)}
                      </span>
                      <span className="text-[10px] text-emerald-700">
                        Sebelum PPN: {formatRupiah(calcResult.standardSellingPriceBeforePpn)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyStandardPrice}
                      className="px-3.5 py-2 rounded-xl bg-[#C85A28] hover:bg-[#B44D1F] text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 shadow-xs"
                    >
                      <span>Pakai Harga Ini</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* SIMULASI PENAWARAN & LABA */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      SIMULASI PENAWARAN &amp; LABA
                    </span>
                    <span className="text-[10px] text-slate-500">Dua Arah Fleksibel</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">Harga Jual Konsumen / Pcs</label>
                      <div className="relative">
                        <span className="absolute left-2.5 top-2 text-xs font-bold text-slate-400">Rp</span>
                        <input
                          type="number"
                          value={targetSellingPrice}
                          onChange={(e) => setTargetSellingPrice(Number(e.target.value) || 0)}
                          className="w-full h-9 pl-8 pr-2 rounded-xl border border-slate-200 bg-slate-50/60 font-mono font-bold text-sm text-slate-900"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">Jumlah Order (Qty Pcs)</label>
                      <input
                        type="number"
                        min="1"
                        value={orderQuantity}
                        onChange={(e) => setOrderQuantity(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50/60 font-mono font-bold text-sm text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60">
                      <span className="text-[10px] text-slate-500 block font-semibold">Margin Laba</span>
                      <p className={`text-base font-black font-mono ${calcResult.grossMarginPercent >= 20 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {calcResult.grossMarginPercent}%
                      </p>
                      <span className="text-[9px] text-slate-400">SOP Min: {sopMinMarginPct}%</span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60">
                      <span className="text-[10px] text-slate-500 block font-semibold">Profit Kotor / Pcs</span>
                      <p className="text-sm font-black font-mono text-slate-900">{formatRupiah(calcResult.profitPerPcs)}</p>
                      <span className="text-[9px] text-slate-400">Sblm PPN &amp; komisi</span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70">
                      <span className="text-[10px] text-emerald-800 block font-semibold">Profit Bersih / Pcs</span>
                      <p className="text-sm font-black font-mono text-emerald-700">{formatRupiah(calcResult.netProfitPerPcs)}</p>
                      <span className="text-[9px] text-emerald-600">Setelah PPN &amp; komisi</span>
                    </div>
                  </div>
                </div>

                {/* KEPUTUSAN OWNER DARI KALKULATOR HPP (ACC KE FIX ORDER / REVISI HARGA) */}
                {isOwnerOrAdmin && activeQuotationRef && (
                  <div className="bg-white rounded-2xl border border-[#E3B89E] p-4 shadow-2xs space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div>
                        <span className="text-xs font-black text-[#2A1810] uppercase tracking-wider block">
                          KEPUTUSAN OWNER ({activeQuotationRef.quotationNo})
                        </span>
                        <span className="text-[10px] text-slate-500">
                          Est. HPP: <b className="text-[#2A1810]">{formatRupiah(calcResult.totalHpp)}/pcs</b> &bull; Penawaran: <b className="text-[#2A1810]">{formatRupiah(targetSellingPrice)}/pcs</b>
                        </span>
                      </div>
                      {activeQuotationRef.convertedToPoCode && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                          PO: {activeQuotationRef.convertedToPoCode}
                        </span>
                      )}
                    </div>

                    {ownerActionFeedback && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-[11px] flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{ownerActionFeedback}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={ownerActionBusy || Boolean(activeQuotationRef.convertedToPoCode)}
                        onClick={() => handleOwnerDecisionFromHpp('APPROVE_TO_PO')}
                        className={`h-9 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          activeQuotationRef.convertedToPoCode
                            ? 'bg-emerald-100 text-emerald-800 cursor-not-allowed'
                            : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>
                          {activeQuotationRef.convertedToPoCode
                            ? `Sudah Fix Order (${activeQuotationRef.convertedToPoCode})`
                            : ownerActionBusy
                              ? 'Memproses...'
                              : 'ACC Harga & Masuk Fix Order'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={ownerActionBusy}
                        onClick={() => {
                          setOwnerRevisionPrice(
                            calcResult.standardSellingPrice > targetSellingPrice
                              ? calcResult.standardSellingPrice
                              : targetSellingPrice
                          );
                          setShowOwnerRevisionBox((v) => !v);
                        }}
                        className="h-9 px-3 rounded-xl bg-[#C85A28] hover:bg-[#B44D1F] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Ajukan Revisi Harga</span>
                      </button>
                    </div>

                    {showOwnerRevisionBox && (
                      <div className="p-3 rounded-xl bg-[#FDF6F0] border border-[#EED2C0] space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <span className="text-[10px] font-bold text-[#5C240C] block mb-1">Harga Ajuan Owner / Pcs</span>
                            <div className="relative">
                              <span className="absolute left-2.5 top-1.5 text-slate-400 text-xs font-bold">Rp</span>
                              <input
                                type="number"
                                min="0"
                                value={ownerRevisionPrice}
                                onChange={(e) => setOwnerRevisionPrice(Number(e.target.value) || 0)}
                                className="w-full h-8 pl-8 pr-2 rounded-lg border border-[#E3B89E] bg-white font-mono font-bold text-slate-900"
                              />
                            </div>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-[#5C240C] block mb-1">Catatan ke Marketing</span>
                            <input
                              type="text"
                              value={ownerRevisionNote}
                              onChange={(e) => setOwnerRevisionNote(e.target.value)}
                              placeholder={`Misal: HPP ${formatRupiah(calcResult.totalHpp)}, min masuk ${formatRupiah(ownerRevisionPrice)}`}
                              className="w-full h-8 px-2.5 rounded-lg border border-[#E3B89E] bg-white text-xs text-slate-800"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowOwnerRevisionBox(false)}
                            className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-slate-600 font-bold text-[11px] cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={ownerActionBusy}
                            onClick={() => handleOwnerDecisionFromHpp('REVISE_PRICE')}
                            className="h-8 px-3.5 rounded-lg bg-[#2A1810] hover:bg-[#3B2316] text-white font-bold text-[11px] cursor-pointer"
                          >
                            {ownerActionBusy ? 'Mengirim...' : 'Kirim Revisi ke Quotation'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* RINCIAN LENGKAP MODAL ORDER */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <span className="text-xs font-black text-slate-900 uppercase tracking-wider block">
                        RINCIAN LENGKAP MODAL ORDER
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Rekap belanja material, jasa produksi &amp; overhead untuk {orderQuantity} pcs
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold text-[11px]">
                      {orderQuantity} Pcs
                    </span>
                  </div>

                  {/* A. BAHAN BAKU */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-slate-900 bg-slate-100 px-2.5 py-1.5 rounded-lg">
                      <span>A. BAHAN BAKU, KAIN &amp; AKSESORIS</span>
                      <span className="font-mono">{formatRupiah(calcResult.subtotalDirectMaterial * orderQuantity)}</span>
                    </div>
                    <div className="px-1 space-y-2 text-[11px]">
                      {!isCmtMode && !lockedFields.mainFabric && (
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-800 block truncate">Kain Utama: {fabricName}</span>
                            <span className="text-slate-400 block text-[10px]">
                              Total {(fabricNeedPerPcs * orderQuantity).toFixed(1)} {fabricUnit} &bull; {orderQuantity} pcs &times; {formatRupiah(effectiveMainFabricOnly)}
                            </span>
                          </div>
                          <span className="font-mono font-bold text-slate-900 whitespace-nowrap shrink-0">
                            {formatRupiah(effectiveMainFabricOnly * orderQuantity)}
                          </span>
                        </div>
                      )}
                      {showFuring && furingTotalCost > 0 && (
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-slate-800 truncate">Furing: {furingName}</span>
                          <span className="font-mono font-bold text-slate-900 whitespace-nowrap shrink-0">{formatRupiah(furingTotalCost * orderQuantity)}</span>
                        </div>
                      )}
                      {interliningCost > 0 && (
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-800 block truncate">Kain Keras / Trikot (Kerah &amp; Manset)</span>
                            <span className="text-slate-400 block text-[10px]">
                              Est. &plusmn;{(orderQuantity * 0.15).toFixed(1)} m &bull; {orderQuantity} pcs &times; {formatRupiah(interliningCost)}
                            </span>
                          </div>
                          <span className="font-mono font-bold text-slate-900 whitespace-nowrap shrink-0">{formatRupiah(interliningCost * orderQuantity)}</span>
                        </div>
                      )}
                      {accessoryItems
                        .filter((item) => (!activeQuotationRef || !item.lockedByBuyer) && Math.round((Number(item.qtyPerPcs) || 0) * (Number(item.unitPrice) || 0)) > 0)
                        .map((item) => {
                        const totalNeeded = Math.round((Number(item.qtyPerPcs) || 0) * orderQuantity);
                        const rowOrderTotal = Math.round((Number(item.qtyPerPcs) || 0) * (Number(item.unitPrice) || 0)) * orderQuantity;
                        const packChip =
                          item.packType === 'gross'
                            ? `${(totalNeeded / 144).toFixed(1).replace('.', ',')} Gross (${Math.ceil(totalNeeded / 144) * 144} pcs)`
                            : item.packType === 'cones_jahit' || item.packType === 'cones_obras'
                              ? `${Math.max(1, Math.ceil(orderQuantity / 24))} Pack Cones`
                              : `${Math.ceil(totalNeeded / 12)} Lusin (${Math.ceil(totalNeeded / 12) * 12} pcs)`;
                        const subNote =
                          item.packType === 'gross'
                            ? `Butuh ${totalNeeded} pcs -> ${(totalNeeded / 144).toFixed(2).replace('.', ',')} Gross (1 Gross = 144 pcs)`
                            : `${totalNeeded} ${item.unit} × ${formatRupiah(item.unitPrice)}`;
                        return (
                          <div key={`recap-${item.id}`} className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-slate-800">{item.name}</span>
                                <span className="rounded-md bg-[#FAE8DB] text-[#B44D1F] font-bold text-[9px] px-1.5 py-0.5 whitespace-nowrap">
                                  {packChip}
                                </span>
                              </div>
                              <span className="text-slate-400 block text-[10px]">
                                {subNote}
                              </span>
                            </div>
                            <span className="font-mono font-bold text-slate-900 whitespace-nowrap shrink-0">{formatRupiah(rowOrderTotal)}</span>
                          </div>
                        );
                      })}
                      {effectiveWasteRejectCost > 0 && (
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-800 block truncate">Toleransi Susut / Reject Kain</span>
                            <span className="text-slate-400 block text-[10px]">{orderQuantity} pcs &times; {formatRupiah(effectiveWasteRejectCost)}</span>
                          </div>
                          <span className="font-mono font-bold text-slate-900 whitespace-nowrap shrink-0">{formatRupiah(effectiveWasteRejectCost * orderQuantity)}</span>
                        </div>
                      )}
                    </div>

                    {/* Tombol Aksi Belanja Bahan */}
                    <div className="grid grid-cols-2 gap-2 pt-1.5">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" /> Cetak A4
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" /> Cetak Thermal
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const rabItems: PurchasingRabItem[] = [];
                          if (!isCmtMode && !lockedFields.mainFabric && effectiveMainFabricOnly > 0) {
                            rabItems.push({
                              id: `rab-kain-${Date.now()}`,
                              name: `Kain Utama: ${fabricName}`,
                              spec: `${fabricNeedPerPcs} ${fabricUnit}/baju × ${orderQuantity} pcs`,
                              colorCode: fabricCodeColor || fabricVariation || 'Sesuai PO',
                              packLabel: `${(fabricNeedPerPcs * orderQuantity).toFixed(1)} ${fabricUnit}`,
                              qtyNeeded: Number((fabricNeedPerPcs * orderQuantity).toFixed(1)),
                              unit: fabricUnit,
                              rabAmount: effectiveMainFabricOnly * orderQuantity,
                              purchased: false,
                              actualSpent: 0,
                            });
                          }
                          if (showFuring && furingTotalCost > 0) {
                            rabItems.push({
                              id: `rab-furing-${Date.now()}`,
                              name: `Furing: ${furingName}`,
                              spec: `${furingNeedPerPcs} m/baju × ${orderQuantity} pcs`,
                              colorCode: 'Senada Kain Utama',
                              packLabel: `${(furingNeedPerPcs * orderQuantity).toFixed(1)} Meter`,
                              qtyNeeded: Number((furingNeedPerPcs * orderQuantity).toFixed(1)),
                              unit: 'Meter',
                              rabAmount: furingTotalCost * orderQuantity,
                              purchased: false,
                              actualSpent: 0,
                            });
                          }
                          if (interliningCost > 0 && (!activeQuotationRef || !lockedFields.interlining)) {
                            rabItems.push({
                              id: `rab-trikot-${Date.now()}`,
                              name: 'Kain Keras / Trikot (Kerah & Manset)',
                              spec: `Pengaku kerah, plaket & manset untuk ${orderQuantity} pcs`,
                              colorCode: 'Putih / Hitam',
                              packLabel: `±${(orderQuantity * 0.15).toFixed(1)} Meter`,
                              qtyNeeded: Number((orderQuantity * 0.15).toFixed(1)),
                              unit: 'Meter',
                              rabAmount: interliningCost * orderQuantity,
                              purchased: false,
                              actualSpent: 0,
                            });
                          }
                          accessoryItems
                            .filter(
                              (item) =>
                                (!activeQuotationRef || !item.lockedByBuyer) &&
                                Math.round((Number(item.qtyPerPcs) || 0) * (Number(item.unitPrice) || 0)) > 0
                            )
                            .forEach((item, idx) => {
                              const totalNeeded = Math.round((Number(item.qtyPerPcs) || 0) * orderQuantity);
                              const rowOrderTotal =
                                Math.round((Number(item.qtyPerPcs) || 0) * (Number(item.unitPrice) || 0)) * orderQuantity;
                              const packLabel =
                                item.packType === 'gross'
                                  ? `${(totalNeeded / 144).toFixed(1).replace('.', ',')} Gross (${Math.ceil(totalNeeded / 144) * 144} pcs)`
                                  : item.packType === 'cones_jahit' || item.packType === 'cones_obras'
                                    ? `${Math.max(1, Math.ceil(orderQuantity / 24))} Pack Cones`
                                    : `${Math.ceil(totalNeeded / 12)} Lusin (${Math.ceil(totalNeeded / 12) * 12} pcs)`;
                              rabItems.push({
                                id: `rab-acc-${idx}-${Date.now()}`,
                                name: item.name,
                                spec: `${item.qtyPerPcs} ${item.unit}/pcs × ${orderQuantity} pcs`,
                                colorCode: fabricCodeColor || 'Sesuai Design',
                                packLabel,
                                qtyNeeded: totalNeeded,
                                unit: item.unit,
                                rabAmount: rowOrderTotal,
                                purchased: false,
                                actualSpent: 0,
                              });
                            });
                          if (effectiveWasteRejectCost > 0) {
                            rabItems.push({
                              id: `rab-waste-${Date.now()}`,
                              name: 'Cadangan Susut / Reject Kain',
                              spec: `${orderQuantity} pcs × ${formatRupiah(effectiveWasteRejectCost)}`,
                              colorCode: '-',
                              packLabel: `${orderQuantity} Pcs`,
                              qtyNeeded: orderQuantity,
                              unit: 'Pcs',
                              rabAmount: effectiveWasteRejectCost * orderQuantity,
                              purchased: false,
                              actualSpent: 0,
                            });
                          }

                          const spkMatch = spkSearchQuery.match(/^([A-Z0-9/-]+)/i);
                          const spkCode = activeQuotationRef?.quotationNo || (spkMatch ? spkMatch[1] : 'SIMULASI HPP');
                          await upsertPurchasingRabOrder({
                            id: `rab-${Date.now()}`,
                            spkCode,
                            orderDate: new Date().toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            }),
                            productName: activeQuotationRef?.articleName || selectedProduct,
                            customerName: activeQuotationRef?.buyerName || 'Simulasi / Order Umum',
                            colorInfo: fabricCodeColor || fabricVariation || 'Sesuai Design',
                            qty: orderQuantity,
                            totalRab: calcResult.subtotalDirectMaterial * orderQuantity,
                            items: rabItems,
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString(),
                          });

                          setPurchasingNotice(
                            `RAB Bahan (${orderQuantity} pcs • ${formatRupiah(calcResult.subtotalDirectMaterial * orderQuantity)}) tersimpan ke Logistik → Data Belanja!`
                          );
                          setTimeout(() => setPurchasingNotice(null), 5000);
                        }}
                        className="col-span-2 h-9 rounded-lg bg-[#2A1810] hover:bg-[#3B2316] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" /> Kirim ke Tim Purchasing
                      </button>
                    </div>
                  </div>

                  {/* B. ONGKOS PRODUKSI */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 font-bold text-slate-900 bg-slate-100 px-2.5 py-1.5 rounded-lg">
                      <span className="truncate">B. ONGKOS PRODUKSI &amp; JASA WORKSHOP</span>
                      <span className="font-mono whitespace-nowrap shrink-0">{formatRupiah(calcResult.subtotalVariableCost * orderQuantity)}</span>
                    </div>
                    <div className="px-1 space-y-1.5 text-[11px]">
                      {[
                        { label: 'Spreading, Cutting & Numbering', unit: cuttingCost },
                        { label: sewingMode === 'LINE' ? 'Upah Jahit Line (Hitung SMV)' : 'Upah Jahit Line (Pecah Pola)', unit: effectiveSewingCost },
                        { label: 'Lubang Kancing & Bartack', unit: accessoriesLaborCost },
                        { label: `Jasa Bordir Komputer (${embroideryPoints} Titik/pcs)`, unit: embroideryPoints * embroideryCostPerPoint },
                        { label: `Sablon Manual / DTF (${screenPrintA4Count} Lbr/pcs)`, unit: screenPrintA4Count * screenPrintCostPerA4 },
                        { label: 'Print Pres Sublim / DTF', unit: sublimPrintCost },
                        { label: 'QC In-Line, Steam Uap & Packing Karton', unit: qcFinishingCost },
                        { label: 'Pola, Grading & Sample (Pre-Prod)', unit: preProdPerPcs },
                      ]
                        .filter((r) => r.unit > 0)
                        .map((r) => (
                          <div key={r.label} className="flex items-center justify-between gap-2 text-slate-700">
                            <span className="truncate">{r.label}</span>
                            <span className="font-mono whitespace-nowrap shrink-0">
                              <span className="text-slate-400 mr-1">{orderQuantity} &times; {formatRupiah(r.unit)} =</span>
                              <b className="text-slate-900">{formatRupiah(r.unit * orderQuantity)}</b>
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* C. ALOKASI OVERHEAD */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 font-bold text-slate-900 bg-slate-100 px-2.5 py-1.5 rounded-lg">
                      <span className="truncate">C. ALOKASI OVERHEAD &amp; FIX COST</span>
                      <span className="font-mono whitespace-nowrap shrink-0">{formatRupiah(calcResult.subtotalFixedOverhead * orderQuantity)}</span>
                    </div>
                    <div className="px-1 space-y-1.5 text-[11px]">
                      {[
                        { label: 'Manajemen & Admin Kantor', unit: managementCost },
                        { label: 'Listrik, Air & Utilitas Workshop', unit: electricityCost },
                        { label: 'Maintenance / Beli Mesin', unit: rentMaintenanceCost },
                        { label: 'Overhead & Beban Tetap Lainnya', unit: effectiveOverheadOther },
                      ]
                        .filter((r) => r.unit > 0)
                        .map((r) => (
                          <div key={r.label} className="flex items-center justify-between gap-2 text-slate-700">
                            <span className="truncate">{r.label}</span>
                            <span className="font-mono whitespace-nowrap shrink-0">
                              <span className="text-slate-400 mr-1">{orderQuantity} &times; {formatRupiah(r.unit)} =</span>
                              <b className="text-slate-900">{formatRupiah(r.unit * orderQuantity)}</b>
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* FINAL SUMMARY BOX */}
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-slate-700">
                      <span>Total Omzet Pesanan ({orderQuantity} &times; {formatRupiah(targetSellingPrice)})</span>
                      <span className="font-mono font-bold text-slate-900">{formatRupiah(calcResult.totalRevenue)}</span>
                    </div>
                    <div className="flex items-center justify-between text-rose-700">
                      <span>Total Modal Produksi HPP ({orderQuantity} &times; {formatRupiah(calcResult.totalHpp)})</span>
                      <span className="font-mono font-semibold">-{formatRupiah(calcResult.totalHppOrder)}</span>
                    </div>
                    {includePpn && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Alokasi PPN {String(ppnPercent).replace('.', ',')}% ({orderQuantity} &times; {formatRupiah(calcResult.ppnAmount)})</span>
                        <span className="font-mono">-{formatRupiah(calcResult.ppnAmount * orderQuantity)}</span>
                      </div>
                    )}
                    {distributionCost > 0 && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Distribusi / Ongkir ({orderQuantity} &times; {formatRupiah(distributionCost)})</span>
                        <span className="font-mono">-{formatRupiah(distributionCost * orderQuantity)}</span>
                      </div>
                    )}
                    {effectiveCommissionPerPcs > 0 && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Komisi Marketing ({orderQuantity} &times; {formatRupiah(effectiveCommissionPerPcs)})</span>
                        <span className="font-mono">-{formatRupiah(effectiveCommissionPerPcs * orderQuantity)}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between border-t border-slate-300 pt-2">
                      <div>
                        <span className="font-black text-slate-900 block">Total Keuntungan Bersih Pesanan</span>
                        <span className="text-[10px] text-slate-500">
                          Laba kotor sblm beban jual: {formatRupiah(calcResult.totalGrossProfit)}
                        </span>
                      </div>
                      <span className={`font-mono font-black text-base ${calcResult.totalNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {formatRupiah(calcResult.totalNetProfit)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: MASTER DATA HPP (KHUSUS OWNER & ADMIN)                             */}
        {/* ========================================================================= */}
        {activeTab === 'HPP_MASTER' && isOwnerOrAdmin && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Master Acuan HPP Bahan Baku, Ongkos Produksi & Harga Jual per Model
                </h3>
                <p className="text-xs text-slate-500">
                  Konfigurasikan standar konveksi resmi untuk Direct Material, Variable Cost, Fix Cost dan Target Profit
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenAddProduct}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer active:scale-95 transition-all"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Model Pakaian</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    saveStoredHppConfigs(configs);
                    const ok = await saveHppConfigsToServer(configs);
                    if (ok) {
                      alert('✅ Data Master HPP berhasil disimpan dan disinkronkan ke seluruh sistem & database server!');
                    } else {
                      alert('✅ Data Master HPP berhasil disimpan ke memori lokal.');
                    }
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer active:scale-95 transition-all"
                >
                  <Save className="h-4 w-4" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white font-bold uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Model Pakaian</th>
                      <th className="p-3 text-center">Bahan Kain</th>
                      <th className="p-3 text-center">Rejeck</th>
                      <th className="p-3 text-center">Jahit</th>
                      <th className="p-3 text-center">Potong</th>
                      <th className="p-3 text-center">Asesoris</th>
                      <th className="p-3 text-center">Sublim/Cetak</th>
                      <th className="p-3 text-center">Fix Cost</th>
                      <th className="p-3 text-center">Listrik</th>
                      <th className="p-3 text-right">Harga Jual Acuan</th>
                      <th className="p-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {configs.map((c, idx) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-900">{c.productType}</td>
                        <td className="p-2 text-center font-mono">{formatRupiah(c.fabricCostPerPcs)}</td>
                        <td className="p-2 text-center font-mono text-amber-700">{formatRupiah(c.wasteRejectCost ?? 2000)}</td>
                        <td className="p-2 text-center font-mono">{formatRupiah(c.sewingCostPerPcs)}</td>
                        <td className="p-2 text-center font-mono">{formatRupiah(c.cuttingCostPerPcs)}</td>
                        <td className="p-2 text-center font-mono">{formatRupiah(c.accessoriesCost)}</td>
                        <td className="p-2 text-center font-mono text-[#B44D1F]">{formatRupiah(c.sublimPrintCost ?? 0)}</td>
                        <td className="p-2 text-center font-mono text-slate-600">{formatRupiah(c.managementCostPerPcs ?? 4000)}</td>
                        <td className="p-2 text-center font-mono text-slate-600">{formatRupiah(c.electricityCostPerPcs ?? 1000)}</td>
                        <td className="p-2 text-right font-mono font-bold text-indigo-950">
                          {formatRupiah(c.defaultBaseSellingPrice)}
                        </td>
                        <td className="p-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditProduct(c)}
                              className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                              title="Edit Produk & Komponen Biaya Lengkap"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(c.id, c.productType)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Hapus Produk dari Master HPP"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: REKAP KOMISI MARKETING SAYA / TIM (HARI INI, BULAN INI, CUSTOM)   */}
        {/* ========================================================================= */}
        {activeTab === 'COMMISSIONS' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/50">
            {/* Filter Toolbar Periode & Sales Person */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <Calendar className="h-4 w-4 text-indigo-600" />
                  <span>Periode Komisi:</span>
                </span>
                
                <div className="bg-slate-100 rounded-xl p-1 flex items-center gap-1 font-bold">
                  <button
                    type="button"
                    onClick={() => setCommissionPeriod('TODAY')}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                      commissionPeriod === 'TODAY' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Hari Ini
                  </button>
                  <button
                    type="button"
                    onClick={() => setCommissionPeriod('THIS_MONTH')}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                      commissionPeriod === 'THIS_MONTH' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Bulan Ini
                  </button>
                  <button
                    type="button"
                    onClick={() => setCommissionPeriod('LAST_MONTH')}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                      commissionPeriod === 'LAST_MONTH' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Bulan Lalu
                  </button>
                  <button
                    type="button"
                    onClick={() => setCommissionPeriod('CUSTOM')}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                      commissionPeriod === 'CUSTOM' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Custom Tanggal
                  </button>
                </div>
              </div>

              {/* Input Custom Date */}
              {commissionPeriod === 'CUSTOM' && (
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs text-slate-800"
                  />
                  <span className="text-slate-400">s/d</span>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs text-slate-800"
                  />
                </div>
              )}
            </div>

            {/* Statistik Ringkasan Kartu */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <span className="text-[10px] text-slate-500 font-bold uppercase block">Pesanan Closing</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{commissionData.totalOrders} Order</p>
                <span className="text-[10px] text-emerald-600 font-semibold">Tercatat di sistem</span>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <span className="text-[10px] text-slate-500 font-bold uppercase block">Total Nilai Omzet</span>
                <p className="text-xl font-black text-indigo-950 mt-1">{formatRupiah(commissionData.totalRevenue)}</p>
                <span className="text-[10px] text-slate-400 font-semibold">Rata-rata Margin: {commissionData.averageMargin}%</span>
              </div>

              <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 to-amber-100/60 p-4 shadow-2xs sm:col-span-2">
                <span className="text-[10px] text-amber-800 font-black uppercase tracking-wider block">
                  Total Bonus Komisi Marketing yang Diraih:
                </span>
                <p className="text-3xl font-black font-mono text-amber-950 mt-1">
                  {formatRupiah(commissionData.totalCommission)}
                </p>
                <span className="text-[10px] text-amber-900 font-medium">
                  🎉 Otomatis tersinkronisasi ke slip gaji karyawan marketing setiap bulannya.
                </span>
              </div>
            </div>

            {/* Tabel Rincian Komisi per SPK */}
            <div className="border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-white font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Tanggal & SPK</th>
                    <th className="p-3">Konsumen & Produk</th>
                    <th className="p-3">Marketing Sales</th>
                    <th className="p-3 text-right">Nilai Omzet</th>
                    <th className="p-3 text-center">Margin %</th>
                    <th className="p-3 text-center">Rate Komisi</th>
                    <th className="p-3 text-right">Bonus Komisi (Rp)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {commissionData.reports.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        Belum ada pesanan pada rentang periode yang dipilih.
                      </td>
                    </tr>
                  ) : (
                    commissionData.reports.map((r) => (
                      <tr key={r.orderId} className="hover:bg-slate-50">
                        <td className="p-3">
                          <span className="font-mono font-bold text-slate-900 block">{r.spkNumber}</span>
                          <span className="text-[10px] text-slate-400">{r.orderDate}</span>
                        </td>
                        <td className="p-3">
                          <span className="font-bold text-slate-900 block">{r.customerName}</span>
                          <span className="text-[10px] text-slate-500">{r.productType} ({r.totalQty} pcs)</span>
                        </td>
                        <td className="p-3 text-slate-700 font-medium">{r.salesPerson}</td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900">
                          {formatRupiah(r.totalRevenue)}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            r.marginPercent >= 20 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {r.marginPercent}%
                          </span>
                        </td>
                        <td className="p-3 text-center font-bold text-indigo-700">
                          {r.commissionPercent > 0 ? `${r.commissionPercent}%` : '0%'}
                        </td>
                        <td className="p-3 text-right font-mono font-black text-amber-700 text-sm">
                          {formatRupiah(r.commissionAmount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL FORM TAMBAH / EDIT PRODUK MASTER HPP LENGKAP STANDAR KONVEKSI       */}
      {/* ========================================================================= */}
      {isProductFormOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs animate-in fade-in select-none">
          <div className="relative w-full max-w-3xl rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl text-slate-900 max-h-[94vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsProductFormOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <Shirt className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {editingConfigId ? 'Edit Acuan HPP & Harga Jual Model Pakaian' : 'Tambah Model Baru ke Master HPP'}
                </h3>
                <p className="text-xs text-slate-500">
                  Konfigurasikan rincian Direct Material, Variable Cost, Fix Cost, PPN, dan Acuan Harga Jual Standar
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProductForm} className="space-y-4">
              {/* Nama Produk */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama / Model Pakaian <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formProductType}
                  onChange={(e) => setFormProductType(e.target.value)}
                  placeholder="Contoh: Kemeja PDH/PDL, Kaos Oblong, Jaket Bomber, Jersey Fullprint, dsb."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              {/* 1. Direct Material */}
              <div className="p-3 bg-blue-50/40 rounded-xl border border-blue-100 space-y-2">
                <span className="block text-[11px] font-black uppercase tracking-wider text-blue-900">
                  1. Biaya Bahan Baku (Direct Material):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Kain Pokok (Rp)</label>
                    <input
                      type="number"
                      value={formFabricCost}
                      onChange={(e) => setFormFabricCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Aksesoris / Kancing (Rp)</label>
                    <input
                      type="number"
                      value={formAccessoriesCost}
                      onChange={(e) => setFormAccessoriesCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">+/- Rejeck / Susut (Rp)</label>
                    <input
                      type="number"
                      value={formWasteRejectCost}
                      onChange={(e) => setFormWasteRejectCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Variable Cost */}
              <div className="p-3 bg-emerald-50/40 rounded-xl border border-emerald-100 space-y-2">
                <span className="block text-[11px] font-black uppercase tracking-wider text-emerald-900">
                  2. Ongkos Produksi (Variable Cost):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Upah Jahit (Rp)</label>
                    <input
                      type="number"
                      value={formSewingCost}
                      onChange={(e) => setFormSewingCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Upah Potong (Cut) (Rp)</label>
                    <input
                      type="number"
                      value={formCuttingCost}
                      onChange={(e) => setFormCuttingCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Upah Asesoris (Rp)</label>
                    <input
                      type="number"
                      value={formAccessoriesLaborCost}
                      onChange={(e) => setFormAccessoriesLaborCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">QC & Packing (Rp)</label>
                    <input
                      type="number"
                      value={formQcFinishingCost}
                      onChange={(e) => setFormQcFinishingCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Bordir / Titik (Rp)</label>
                    <input
                      type="number"
                      value={formEmbroideryCost}
                      onChange={(e) => setFormEmbroideryCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Sablon / A4 (Rp)</label>
                    <input
                      type="number"
                      value={formScreenPrintCost}
                      onChange={(e) => setFormScreenPrintCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Makloon Print Pres Sublim / DTF (Rp)</label>
                    <input
                      type="number"
                      value={formSublimPrintCost}
                      onChange={(e) => setFormSublimPrintCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Fixed Cost & Overhead */}
              <div className="p-3 bg-amber-50/40 rounded-xl border border-amber-100 space-y-2">
                <span className="block text-[11px] font-black uppercase tracking-wider text-amber-900">
                  3. Biaya Overhead & Tetap (Fixed Cost):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Manajemen (Fix Cost) (Rp)</label>
                    <input
                      type="number"
                      value={formManagementCost}
                      onChange={(e) => setFormManagementCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Listrik & Utilitas (Rp)</label>
                    <input
                      type="number"
                      value={formElectricityCost}
                      onChange={(e) => setFormElectricityCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Sewa / Mesin (Rp)</label>
                    <input
                      type="number"
                      value={formRentMaintenanceCost}
                      onChange={(e) => setFormRentMaintenanceCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Overhead Maklon (Rp)</label>
                    <input
                      type="number"
                      value={formOverheadCost}
                      onChange={(e) => setFormOverheadCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Struktur Harga Jual & PPN */}
              <div className="p-3 bg-[#FDF6F0] rounded-xl border border-[#F3DFD2] space-y-2">
                <span className="block text-[11px] font-black uppercase tracking-wider text-[#5C240C]">
                  4. Struktur Harga Jual & Pajak:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Target Profit (%)</label>
                    <input
                      type="number"
                      value={formTargetMarginPercent}
                      onChange={(e) => setFormTargetMarginPercent(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Termasuk PPN</label>
                    <select
                      value={formIncludePpn ? 'YES' : 'NO'}
                      onChange={(e) => setFormIncludePpn(e.target.value === 'YES')}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 text-xs font-bold"
                    >
                      <option value="YES">Ya (PPN 11%)</option>
                      <option value="NO">Tidak (Non-PPN)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Komisi Sales (Rp)</label>
                    <input
                      type="number"
                      value={formCommissionPerPcs}
                      onChange={(e) => setFormCommissionPerPcs(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Distribusi (Rp)</label>
                    <input
                      type="number"
                      value={formDistributionCost}
                      onChange={(e) => setFormDistributionCost(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Live Calculator Summary Card */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50 via-purple-50 to-slate-50 border border-indigo-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Total Base HPP Terhitung:</span>
                  <span className="font-mono font-black text-lg text-slate-900">{formatRupiah(modalBaseHpp)}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase text-indigo-700 block">Rekomendasi Jual Standar:</span>
                  <span className="font-mono font-black text-xl text-indigo-950 block">{formatRupiah(modalRecommendedPrice)}</span>
                  <button
                    type="button"
                    onClick={() => setFormBaseSellingPrice(modalRecommendedPrice)}
                    className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Terapkan ke Harga Acuan Default &darr;
                  </button>
                </div>
              </div>

              {/* Harga Jual Acuan Akhir */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Harga Jual Acuan Standar Konsumen (Rp) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    value={formBaseSellingPrice}
                    onChange={(e) => setFormBaseSellingPrice(Number(e.target.value) || 0)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-indigo-50/50 border border-indigo-300 font-mono text-sm font-black text-indigo-950 focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
              </div>

              {/* Aksi Tombol Form */}
              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsProductFormOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingHpp}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-black shadow-md shadow-indigo-600/30 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  {isSubmittingHpp ? (
                    <>
                      <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Simpan ke Master Database</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
