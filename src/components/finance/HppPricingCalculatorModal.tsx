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
  Share2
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
  const [fabricCost, setFabricCost] = useState<number>(35000);
  const [accessoriesCost, setAccessoriesCost] = useState<number>(5000);
  const [wasteRejectCost, setWasteRejectCost] = useState<number>(2000); // +/- Rejeck toleransi susut & cacat

  // 2. VARIABLE COST (Ongkos Produksi Langsung & Maklon)
  const [cuttingCost, setCuttingCost] = useState<number>(2000);
  const [sewingCost, setSewingCost] = useState<number>(10000);
  const [accessoriesLaborCost, setAccessoriesLaborCost] = useState<number>(1000); // Pasang kancing / asesoris
  const [embroideryPoints, setEmbroideryPoints] = useState<number>(1);
  const [embroideryCostPerPoint, setEmbroideryCostPerPoint] = useState<number>(3500);
  const [screenPrintA4Count, setScreenPrintA4Count] = useState<number>(0);
  const [screenPrintCostPerA4, setScreenPrintCostPerA4] = useState<number>(4500);
  const [sublimPrintCost, setSublimPrintCost] = useState<number>(0); // Makloon print pres sublim / DTF
  const [qcFinishingCost, setQcFinishingCost] = useState<number>(2500);

  // 3. FIXED COST & OVERHEAD PABRIK
  const [managementCost, setManagementCost] = useState<number>(4000); // Manajemen (Fix Cost kantor)
  const [electricityCost, setElectricityCost] = useState<number>(1000); // Listrik & utilitas pabrik
  const [rentMaintenanceCost, setRentMaintenanceCost] = useState<number>(1000); // Sewa / perawatan mesin
  const [overheadMaklonCost, setOverheadMaklonCost] = useState<number>(3000); // Maklon operasional overhead

  // 4. STRUKTUR PEMBENTUKAN HARGA JUAL & MARGIN YANG KITA MAU
  const [targetProfitPercent, setTargetProfitPercent] = useState<number>(30); // Profit 30%
  const [includePpn, setIncludePpn] = useState<boolean>(true); // PPN 11%
  const [ppnPercent, setPpnPercent] = useState<number>(11);
  const [commissionPerPcs, setCommissionPerPcs] = useState<number>(800); // Komisi marketing jika ada
  const [distributionCost, setDistributionCost] = useState<number>(500); // Distribusi / ongkir / packing
  const [bankInstallmentOrReserve, setBankInstallmentOrReserve] = useState<number>(0); // Cicilan bank / cadangan modal

  // 5. TARGET HARGA JUAL KONSUMEN AKTUAL & KUANTITAS ORDER
  const [targetSellingPrice, setTargetSellingPrice] = useState<number>(100000);
  const [orderQuantity, setOrderQuantity] = useState<number>(24);
  const [copyFeedback, setCopyFeedback] = useState<boolean>(false);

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
    }
  }, [isOpen]);

  const applyConfigToState = (c: ProductHppConfig) => {
    setFabricCost(c.fabricCostPerPcs || 0);
    setAccessoriesCost(c.accessoriesCost || 0);
    setWasteRejectCost(c.wasteRejectCost ?? 2000);

    setCuttingCost(c.cuttingCostPerPcs || 0);
    setSewingCost(c.sewingCostPerPcs || 0);
    setAccessoriesLaborCost(c.accessoriesLaborCost ?? 1000);
    setEmbroideryCostPerPoint(c.embroideryCostPerPoint || 3500);
    setScreenPrintCostPerA4(c.screenPrintCostA4 || 4500);
    setSublimPrintCost(c.sublimPrintCost ?? 0);
    setQcFinishingCost(c.qcFinishingCost || 2500);

    setManagementCost(c.managementCostPerPcs ?? 4000);
    setElectricityCost(c.electricityCostPerPcs ?? 1000);
    setRentMaintenanceCost(c.rentMaintenanceCostPerPcs ?? 1000);
    setOverheadMaklonCost(c.overheadMaklonCost || 3000);

    setTargetProfitPercent(c.targetProfitPercent ?? 30);
    setIncludePpn(c.includePpn ?? true);
    setPpnPercent(c.ppnPercent ?? 11);
    setCommissionPerPcs(c.marketingCommissionPerPcs ?? 800);
    setDistributionCost(c.distributionCostPerPcs ?? 500);
    setBankInstallmentOrReserve(c.bankInstallmentOrReservePerPcs ?? 0);

    setTargetSellingPrice(c.defaultBaseSellingPrice || 100000);
  };

  const handleSelectProduct = (prodName: string) => {
    setSelectedProduct(prodName);
    const match = configs.find((c) => c.productType === prodName);
    if (match) {
      applyConfigToState(match);
    }
  };

  // Kalkulasi Lengkap Standar Konveksi (Bahan Baku + Variable + Overhead + Pricing Structure)
  const calcResult: KonveksiHppCalculationResult = useMemo(() => {
    return calculateKonveksiFullHppAndPricing({
      fabricCost,
      accessoriesCost,
      wasteRejectCost,

      cuttingCost,
      sewingCost,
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
      overheadMaklonCost,

      targetProfitPercent,
      includePpn,
      ppnPercent,
      commissionPerPcs,
      distributionCost,
      bankInstallmentOrReserve,

      actualSellingPrice: targetSellingPrice,
      orderQuantity,
    });
  }, [
    fabricCost,
    accessoriesCost,
    wasteRejectCost,
    cuttingCost,
    sewingCost,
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
    overheadMaklonCost,
    targetProfitPercent,
    includePpn,
    ppnPercent,
    commissionPerPcs,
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
      <div className="relative w-full max-w-6xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[96vh]">
        
        {/* Header Modal */}
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 px-5 py-3.5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-600 text-slate-950 shadow-md">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight text-white flex items-center gap-2">
                <span>Kalkulator HPP Konveksi, Harga Jual & Struktur Profit</span>
                <span className="rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold px-2 py-0.5">
                  Standar Konveksi & SOP 20%
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Perhitungan fleksibel & detail: Bahan Baku, Ongkos Produksi, Fix Cost, PPN, Margin %, Komisi & Harga Jual Standar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tabs Selector */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-1 flex items-center gap-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('CALCULATOR')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'CALCULATOR' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Calculator className="h-3.5 w-3.5" />
                <span>Kalkulator HPP & Jual</span>
              </button>

              {isOwnerOrAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('HPP_MASTER')}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'HPP_MASTER' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <DollarSign className="h-3.5 w-3.5" />
                  <span>Master Data HPP (Owner)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('COMMISSIONS')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'COMMISSIONS' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                <span>Rekap Komisi Sales</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: KALKULATOR HARGA JUAL OTOMATIS & FLEKSIBEL STANDAR KONVEKSI        */}
        {/* ========================================================================= */}
        {activeTab === 'CALCULATOR' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/50">
            {/* Top Bar: Selector Model & Preset */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100">
                  <Shirt className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Pilih Model Pakaian Acuan:</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <select
                      value={selectedProduct}
                      onChange={(e) => handleSelectProduct(e.target.value)}
                      className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-black text-slate-900 focus:outline-none focus:border-indigo-600 cursor-pointer shadow-2xs"
                    >
                      {configs.map((c) => (
                        <option key={c.id} value={c.productType}>{c.productType}</option>
                      ))}
                    </select>
                    <span className="text-xs text-slate-400">• Standar Otomatis Terisi</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyWhatsAppText}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                  title="Salin Rincian Kalkulasi HPP untuk WhatsApp"
                >
                  {copyFeedback ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 text-slate-600" />}
                  <span>{copyFeedback ? 'Tersalin!' : 'Salin Format WA'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                  title="Cetak Lembar Kerja HPP"
                >
                  <Printer className="h-4 w-4 text-slate-600" />
                  <span>Cetak PDF</span>
                </button>

                {isOwnerOrAdmin && (
                  <button
                    type="button"
                    onClick={handleSaveCurrentAsMaster}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black transition-all shadow-xs cursor-pointer"
                    title="Simpan angka rincian ini sebagai default preset model ini"
                  >
                    <Save className="h-4 w-4" />
                    <span>Simpan Preset ke Master HPP</span>
                  </button>
                )}
              </div>
            </div>

            {/* Alert Status SOP Margin AL HIJAZ */}
            {!calcResult.isMarginHealthy ? (
              <div className="rounded-2xl bg-rose-50 border-2 border-rose-300 p-4 text-xs text-rose-950 flex items-start gap-3 shadow-xs">
                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm text-rose-900">
                      PERINGATAN: MARGIN HPP DI BAWAH BATAS SOP ({calcResult.grossMarginPercent}%)
                    </span>
                    <span className="bg-rose-200 text-rose-900 text-[10px] font-black px-2 py-0.5 rounded">
                      SOP Minimal 20%
                    </span>
                  </div>
                  <p className="leading-relaxed text-slate-700">
                    SOP AL HIJAZ GARMENT mewajibkan <b>margin keuntungan minimal 20%</b> untuk menjaga stabilitas operasional dan beban tidak terduga. Margin saat ini berisiko defisit.
                  </p>
                  <p className="text-[11px] font-bold text-rose-800">
                    Saran: Naikkan target harga jual menjadi minimal <b>{formatRupiah(calcResult.recommendedMinPriceSop)}</b> / pcs agar mencapai margin aman 20%.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-3.5 text-xs text-emerald-950 flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-black text-emerald-900">Margin Sehat & Memenuhi SOP: {calcResult.grossMarginPercent}%</span>
                    <p className="text-[11px] text-emerald-700">
                      Struktur biaya aman dan tim marketing berhak atas komisi pesanan.
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-600 text-white font-black px-3 py-1 text-xs shadow-xs">
                  SOP Terpenuhi (Profit: {formatRupiah(calcResult.profitPerPcs)}/pcs)
                </span>
              </div>
            )}

            {/* Grid Utama 2 Kolom: Kiri (3 Kategori Biaya HPP) | Kanan (Struktur Harga Jual & Hasil) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              
              {/* ============================================================ */}
              {/* KOLOM KIRI: 3 KELOMPOK BIAYA HPP DETAIL                      */}
              {/* ============================================================ */}
              <div className="lg:col-span-7 space-y-4">
                
                {/* 1. KELOMPOK 1: BIAYA BAHAN BAKU (Direct Material) */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="h-4 w-4 text-blue-600" />
                      <span>1. Biaya Bahan Baku (Direct Material)</span>
                    </span>
                    <span className="text-xs font-black font-mono text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-200">
                      Subtotal: {formatRupiah(calcResult.subtotalDirectMaterial)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Bahan Kain Pokok / pcs</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={fabricCost}
                          onChange={(e) => setFabricCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Kain utama per potong</span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Aksesoris & Penolong</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={accessoriesCost}
                          onChange={(e) => setAccessoriesCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Kancing, resleting, label, benang</span>
                    </div>

                    <div className="p-2.5 bg-amber-50/60 rounded-xl border border-amber-200 space-y-1">
                      <span className="text-[10px] text-amber-900 font-bold block">+/- Toleransi Rejeck</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-amber-700 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={wasteRejectCost}
                          onChange={(e) => setWasteRejectCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-amber-300 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-amber-950"
                        />
                      </div>
                      <span className="text-[9px] text-amber-700 block">Susut potong & cacat kain</span>
                    </div>
                  </div>
                </div>

                {/* 2. KELOMPOK 2: ONGKOS PRODUKSI (Variable Cost) */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Scissors className="h-4 w-4 text-emerald-600" />
                      <span>2. Ongkos Produksi (Variable Cost)</span>
                    </span>
                    <span className="text-xs font-black font-mono text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                      Subtotal: {formatRupiah(calcResult.subtotalVariableCost)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    {/* Upah Jahit */}
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Upah Jahit / pcs</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={sewingCost}
                          onChange={(e) => setSewingCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Jahit rakit pola</span>
                    </div>

                    {/* Upah Potong */}
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Upah Potong (Cut)</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={cuttingCost}
                          onChange={(e) => setCuttingCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Meja potong kain</span>
                    </div>

                    {/* Upah Asesoris */}
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Upah Asesoris</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={accessoriesLaborCost}
                          onChange={(e) => setAccessoriesLaborCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Pasang kancing/lubang</span>
                    </div>

                    {/* Bordir Komputer */}
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Bordir ({embroideryPoints} Titik)</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="8"
                          value={embroideryPoints}
                          onChange={(e) => setEmbroideryPoints(Number(e.target.value) || 0)}
                          className="w-12 bg-white border border-slate-300 rounded-lg px-1 py-1 text-xs font-mono font-bold text-center"
                          title="Jumlah titik bordir"
                        />
                        <span className="text-[10px] text-slate-400">ttk x</span>
                        <input
                          type="number"
                          value={embroideryCostPerPoint}
                          onChange={(e) => setEmbroideryCostPerPoint(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg px-1.5 py-1 text-xs font-mono font-bold"
                          title="Biaya per titik"
                        />
                      </div>
                    </div>

                    {/* Sablon Manual/DTF */}
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Sablon ({screenPrintA4Count} Lbr A4)</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="8"
                          value={screenPrintA4Count}
                          onChange={(e) => setScreenPrintA4Count(Number(e.target.value) || 0)}
                          className="w-12 bg-white border border-slate-300 rounded-lg px-1 py-1 text-xs font-mono font-bold text-center"
                          title="Jumlah sisi/A4"
                        />
                        <span className="text-[10px] text-slate-400">sisi x</span>
                        <input
                          type="number"
                          value={screenPrintCostPerA4}
                          onChange={(e) => setScreenPrintCostPerA4(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg px-1.5 py-1 text-xs font-mono font-bold"
                          title="Biaya per bidang"
                        />
                      </div>
                    </div>

                    {/* Makloon Print Pres Sublim / DTF */}
                    <div className="p-2.5 bg-purple-50/60 rounded-xl border border-purple-200 space-y-1">
                      <span className="text-[10px] text-purple-900 font-bold block">Print Pres Sublim / DTF</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-purple-700 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={sublimPrintCost}
                          onChange={(e) => setSublimPrintCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-purple-300 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-purple-950"
                        />
                      </div>
                      <span className="text-[9px] text-purple-700 block">Jasa sublim / cetak DTF</span>
                    </div>

                    {/* QC & Packing */}
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1 sm:col-span-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-600 font-bold block">QC, Steam Uap, Polybag & Packing</span>
                        <span className="text-[10px] text-slate-400">Buang benang, steam, plastik & hangtag</span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={qcFinishingCost}
                          onChange={(e) => setQcFinishingCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-2 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. KELOMPOK 3: OVERHEAD & BIAYA TETAP (Fixed Cost) */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-amber-600" />
                      <span>3. Biaya Overhead & Tetap (Fixed Cost)</span>
                    </span>
                    <span className="text-xs font-black font-mono text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200">
                      Subtotal: {formatRupiah(calcResult.subtotalFixedOverhead)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Manajemen (Fix Cost)</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={managementCost}
                          onChange={(e) => setManagementCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-1 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Gaji staf & admin</span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Listrik & Utilitas</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={electricityCost}
                          onChange={(e) => setElectricityCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-1 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Listrik, air, wifi</span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Sewa / Mesin</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={rentMaintenanceCost}
                          onChange={(e) => setRentMaintenanceCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-1 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Sewa & servis</span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Overhead Maklon</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">Rp</span>
                        <input
                          type="number"
                          value={overheadMaklonCost}
                          onChange={(e) => setOverheadMaklonCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-1 py-1 text-xs font-mono font-bold text-slate-900"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Cadangan workshop</span>
                    </div>
                  </div>
                </div>

                {/* HIGHLIGHT BANNER: TOTAL JUMLAH HPP PRODUKSI */}
                <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-4 text-white shadow-md flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                      <Calculator className="h-4 w-4 text-amber-400" />
                      <span>JUMLAH BIAYA POKOK PRODUKSI (TOTAL HPP)</span>
                    </span>
                    <p className="text-xs text-slate-400">
                      Bahan Baku ({formatRupiah(calcResult.subtotalDirectMaterial)}) + Ongkos ({formatRupiah(calcResult.subtotalVariableCost)}) + Overhead ({formatRupiah(calcResult.subtotalFixedOverhead)})
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black font-mono text-amber-400 block">
                      {formatRupiah(calcResult.totalHpp)}
                    </span>
                    <span className="text-[10px] text-slate-400">per lembar pakaian</span>
                  </div>
                </div>
              </div>

              {/* ============================================================ */}
              {/* KOLOM KANAN: STRUKTUR HARGA JUAL, PPN, MARGIN % & PROYEKSI   */}
              {/* ============================================================ */}
              <div className="lg:col-span-5 space-y-4">
                
                {/* 4. STRUKTUR PEMBENTUKAN HARGA JUAL & MARGIN YANG KITA MAU */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <TrendingUp className="h-4 w-4 text-indigo-600" />
                      <span>4. Struktur Pembentukan Harga Jual</span>
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">Standar Konveksi</span>
                  </div>

                  {/* Profit % yang Kita Mau */}
                  <div className="space-y-2 bg-indigo-50/50 p-3 rounded-xl border border-indigo-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-950 flex items-center gap-1">
                        <Percent className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Persentase Profit yang Dimau:</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={targetProfitPercent}
                          onChange={(e) => setTargetProfitPercent(Number(e.target.value) || 0)}
                          className="w-14 bg-white border border-indigo-300 rounded px-1.5 py-0.5 text-xs font-mono font-black text-center text-indigo-900"
                        />
                        <span className="text-xs font-bold text-indigo-950">%</span>
                      </div>
                    </div>

                    {/* Tombol Preset Profit Cepat */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[20, 25, 30, 35, 40, 50].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setTargetProfitPercent(pct)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            targetProfitPercent === pct
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="text-slate-600">Nominal Profit ({targetProfitPercent}% x HPP):</span>
                      <span className="font-mono font-bold text-emerald-700">+{formatRupiah(calcResult.profitAmount)}</span>
                    </div>
                  </div>

                  {/* PPN 11% / 12% / Non-PPN */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">PPN (Pajak Pertambahan Nilai):</span>
                        <div className="inline-flex rounded-lg bg-white p-0.5 border border-slate-300">
                          <button
                            type="button"
                            onClick={() => setIncludePpn(false)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              !includePpn ? 'bg-slate-800 text-white' : 'text-slate-500'
                            }`}
                          >
                            Non-PPN
                          </button>
                          <button
                            type="button"
                            onClick={() => { setIncludePpn(true); setPpnPercent(11); }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              includePpn && ppnPercent === 11 ? 'bg-indigo-600 text-white' : 'text-slate-500'
                            }`}
                          >
                            PPN 11%
                          </button>
                          <button
                            type="button"
                            onClick={() => { setIncludePpn(true); setPpnPercent(12); }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              includePpn && ppnPercent === 12 ? 'bg-indigo-600 text-white' : 'text-slate-500'
                            }`}
                          >
                            PPN 12%
                          </button>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-slate-900">
                        {includePpn ? `+${formatRupiah(calcResult.ppnAmount)}` : 'Rp 0'}
                      </span>
                    </div>
                    {includePpn && (
                      <span className="text-[10px] text-slate-500 block">
                        *Dihitung dari DPP / HPP Dasar ({formatRupiah(calcResult.totalHpp)} x {ppnPercent}%)
                      </span>
                    )}
                  </div>

                  {/* Komisi Marketing, Distribusi, Cicilan Bank */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Komisi (Jika Ada)</span>
                      <div className="relative">
                        <span className="absolute left-2 top-1 text-slate-400 font-bold text-[10px]">Rp</span>
                        <input
                          type="number"
                          value={commissionPerPcs}
                          onChange={(e) => setCommissionPerPcs(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded px-1.5 pl-6 py-0.5 font-mono text-xs font-bold"
                        />
                      </div>
                    </div>

                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Distribusi / Ongkir</span>
                      <div className="relative">
                        <span className="absolute left-2 top-1 text-slate-400 font-bold text-[10px]">Rp</span>
                        <input
                          type="number"
                          value={distributionCost}
                          onChange={(e) => setDistributionCost(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded px-1.5 pl-6 py-0.5 font-mono text-xs font-bold"
                        />
                      </div>
                    </div>

                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-600 font-bold block">Cicilan / Cadangan</span>
                      <div className="relative">
                        <span className="absolute left-2 top-1 text-slate-400 font-bold text-[10px]">Rp</span>
                        <input
                          type="number"
                          value={bankInstallmentOrReserve}
                          onChange={(e) => setBankInstallmentOrReserve(Number(e.target.value) || 0)}
                          className="w-full bg-white border border-slate-300 rounded px-1.5 pl-6 py-0.5 font-mono text-xs font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* KARTU HARGA JUAL STANDAR REKOMENDASI (COST-PLUS) */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-md flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-200 block">
                        HARGA JUAL STANDAR REKOMENDASI:
                      </span>
                      <span className="text-2xl font-black font-mono block">
                        {formatRupiah(calcResult.standardSellingPrice)}
                      </span>
                      <span className="text-[10px] text-emerald-100">
                        Sebelum PPN: {formatRupiah(calcResult.standardSellingPriceBeforePpn)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyStandardPrice}
                      className="px-3 py-1.5 rounded-xl bg-white text-emerald-900 text-xs font-black shadow-xs hover:bg-emerald-50 transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                      title="Gunakan harga standar ini untuk target harga jual konsumen"
                    >
                      <span>Pakai Harga Ini</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* TARGET HARGA JUAL KONSUMEN & ANALISIS LABA REAL-TIME */}
                <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-4 text-white shadow-lg space-y-3.5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4" />
                      <span>Target Penawaran Konsumen & Analisis Laba</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">Dua Arah Fleksibel</span>
                  </div>

                  {/* Input Target Jual & Qty */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-300 block">Harga Jual Konsumen / Pcs:</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">Rp</span>
                        <input
                          type="number"
                          value={targetSellingPrice}
                          onChange={(e) => setTargetSellingPrice(Number(e.target.value) || 0)}
                          className="w-full pl-9 pr-3 py-1.5 bg-white text-slate-950 font-mono font-black text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-300 block">Jumlah Order (Qty Pcs):</label>
                      <div className="relative">
                        <input
                          type="number"
                          min="1"
                          value={orderQuantity}
                          onChange={(e) => setOrderQuantity(Number(e.target.value) || 1)}
                          className="w-full px-3 py-1.5 bg-white text-slate-950 font-mono font-black text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Kartu Metrik Analisis */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                    <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
                      <span className="text-[10px] text-slate-400 block font-bold">Margin Keuntungan:</span>
                      <p className={`text-lg font-black font-mono ${calcResult.grossMarginPercent >= 20 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {calcResult.grossMarginPercent}%
                      </p>
                      <span className="text-[9px] text-slate-400 block">SOP Min: 20%</span>
                    </div>

                    <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
                      <span className="text-[10px] text-slate-400 block font-bold">Profit Kotor / Pcs:</span>
                      <p className="text-base font-black font-mono text-white">
                        {formatRupiah(calcResult.profitPerPcs)}
                      </p>
                      <span className="text-[9px] text-slate-400 block">Sebelum PPN & komisi</span>
                    </div>

                    <div className="bg-white/10 rounded-xl p-2.5 border border-white/10 col-span-2 sm:col-span-1">
                      <span className="text-[10px] text-slate-400 block font-bold">Profit Bersih / Pcs:</span>
                      <p className="text-base font-black font-mono text-emerald-300">
                        {formatRupiah(calcResult.netProfitPerPcs)}
                      </p>
                      <span className="text-[9px] text-emerald-400 block">Setelah PPN & komisi</span>
                    </div>
                  </div>

                  {/* Ringkasan Total Nilai SPK */}
                  <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-slate-300">
                      <span>Total Nilai Omzet Pesanan ({orderQuantity} pcs):</span>
                      <span className="font-mono font-black text-white">{formatRupiah(calcResult.totalRevenue)}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span>Total Modal Produksi (HPP):</span>
                      <span className="font-mono font-bold text-slate-300">{formatRupiah(calcResult.totalHppOrder)}</span>
                    </div>
                    <div className="flex items-center justify-between text-emerald-400 font-bold border-t border-white/10 pt-1.5">
                      <span>Total Keuntungan Bersih Pesanan:</span>
                      <span className="font-mono font-black text-emerald-300 text-sm">
                        {formatRupiah(calcResult.totalNetProfit)}
                      </span>
                    </div>
                    {calcResult.totalCommissionOrder > 0 && (
                      <div className="flex items-center justify-between text-amber-300 text-[11px] pt-0.5">
                        <span>Total Komisi Marketing:</span>
                        <span className="font-mono font-bold">+{formatRupiah(calcResult.totalCommissionOrder)}</span>
                      </div>
                    )}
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
                        <td className="p-2 text-center font-mono text-purple-700">{formatRupiah(c.sublimPrintCost ?? 0)}</td>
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
              <div className="p-3 bg-purple-50/40 rounded-xl border border-purple-100 space-y-2">
                <span className="block text-[11px] font-black uppercase tracking-wider text-purple-900">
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
