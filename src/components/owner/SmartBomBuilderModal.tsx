'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Calculator,
  Shirt,
  Scissors,
  Layers,
  Sparkles,
  Check,
  Save,
  Info,
  DollarSign,
  TrendingUp,
  Percent,
  Factory,
  Package,
  Award,
  ArrowRight,
  FileSpreadsheet
} from 'lucide-react';
import { MasterProduct, MasterMaterial, ProductBomItem } from '@/lib/masterDataTypes';
import { formatRupiah } from '@/lib/utils';

interface SmartBomBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: MasterProduct | null;
  materials: MasterMaterial[];
  onSaveBom: (productId: string, updatedData: {
    baseCost: number;
    baseSellingPrice: number;
    defaultProfitMarginPct: number;
    bom: ProductBomItem[];
  }) => void;
}

// Preset Aksesoris Standar Industri Konveksi AL HIJAZ
const ACCESSORY_PRESETS = [
  {
    id: 'kemeja',
    label: 'Paket Kemeja Standar (Rp 5.000)',
    cost: 5000,
    desc: 'Kancing 8 pcs, Kain Keras Kerah Vislin M10, Benang Jahit, Hangtag, Plastik OPP per pcs',
  },
  {
    id: 'kaos',
    label: 'Paket Kaos Standar (Rp 2.500)',
    cost: 2500,
    desc: 'Rib Leher Katun Spandek, Benang Jahit Rantai Pundak, Hangtag, Plastik OPP per pcs',
  },
  {
    id: 'polo',
    label: 'Paket Polo Wangky (Rp 4.500)',
    cost: 4500,
    desc: 'Kerah Rajut Katun, Manset Lengan, Kancing 3 pcs, Plastik OPP per pcs',
  },
  {
    id: 'jaket',
    label: 'Paket Jaket Varsity / Hoodie (Rp 12.000)',
    cost: 12000,
    desc: 'Resleting YKK/Besi, Tali Serut Katun + Ujung Besi, Stopper, Furing Parasut, Rib Garis',
  },
  {
    id: 'almamater',
    label: 'Paket Jas Almamater (Rp 15.000)',
    cost: 15000,
    desc: 'Kancing Kuningan Timbul Berlogo, Furing Dormeuil Separuh, Busa Pundak, Saku Paspol',
  },
  {
    id: 'rompi',
    label: 'Paket Rompi Lapangan (Rp 8.000)',
    cost: 8000,
    desc: 'Resleting Depan, Furing Jala Hawa, Velcro Perekat, Stopper Pinggang, Plastik OPP',
  },
  {
    id: 'custom',
    label: 'Custom Aksesoris (Input Bebas)',
    cost: 5000,
    desc: 'Tentukan sendiri total rincian aksesoris dan trims khusus pesanan',
  },
];

export const SmartBomBuilderModal: React.FC<SmartBomBuilderModalProps> = ({
  isOpen,
  onClose,
  product,
  materials,
  onSaveBom,
}) => {
  const [activeTab, setActiveTab] = useState<'WIZARD' | 'TABLE'>('WIZARD');

  // Filter kain dari daftar bahan
  const fabricMaterials = useMemo(() => {
    return materials.filter((m) => m.materialType === 'FABRIC' || !m.materialType);
  }, [materials]);

  // State Form Wizard BOM
  const [fabricName, setFabricName] = useState<string>('Japan Drill Original (Verlando / Taipan)');
  const [fabricBuyUnit, setFabricBuyUnit] = useState<'yard' | 'meter' | 'kg'>('yard');
  const [fabricPrice, setFabricPrice] = useState<number>(36000); // Rp 36.000 / yard
  const [consumptionQty, setConsumptionQty] = useState<number>(1.35); // 1.35 m
  const [includeWaste, setIncludeWaste] = useState<boolean>(true); // 5% waste kain

  // Aksesoris & Trims
  const [selectedAccPreset, setSelectedAccPreset] = useState<string>('kemeja');
  const [accessoryCost, setAccessoryCost] = useState<number>(5000);
  const [accessoryDesc, setAccessoryDesc] = useState<string>(
    'Kancing 8 pcs, Kain Keras Kerah Vislin M10, Benang Jahit, Hangtag, Plastik OPP per pcs'
  );

  // CMT (Cutting & Sewing)
  const [cuttingCost, setCuttingCost] = useState<number>(1500);
  const [sewingMode, setSewingMode] = useState<'INTERNAL' | 'MAKLON'>('INTERNAL');
  const [internalSewingCost, setInternalSewingCost] = useState<number>(15000);
  const [maklonSewingCost, setMaklonSewingCost] = useState<number>(22000);

  // Aplikasi (Bordir / Sablon)
  const [decorationMode, setDecorationMode] = useState<'BORDIR' | 'SABLON' | 'NONE'>('BORDIR');
  const [embroideryPoints, setEmbroideryPoints] = useState<number>(4); // Default 4 titik kemeja
  const [hasLargeBackEmbroidery, setHasLargeBackEmbroidery] = useState<boolean>(false);
  const [screenPrintCost, setScreenPrintCost] = useState<number>(10000);

  // Overhead Workshop
  const [overheadCost, setOverheadCost] = useState<number>(3500);

  // Target Margin & Penentuan Harga Jual
  const [targetMarginPct, setTargetMarginPct] = useState<number>(38); // Default 38%

  // Inisialisasi data saat produk berganti
  useEffect(() => {
    if (!product) return;

    const pName = product.name.toLowerCase();
    if (pName.includes('kaos')) {
      setFabricName('Cotton Combed 24s Reaktif OEKO-TEX');
      setFabricBuyUnit('kg');
      setFabricPrice(115000);
      setConsumptionQty(0.33);
      setSelectedAccPreset('kaos');
      setAccessoryCost(2500);
      setAccessoryDesc('Rib Leher Katun Spandek, Benang Jahit Rantai, Hangtag, Plastik OPP per pcs');
      setCuttingCost(800);
      setInternalSewingCost(4500);
      setMaklonSewingCost(6500);
      setDecorationMode('SABLON');
      setScreenPrintCost(10000);
      setTargetMarginPct(35);
    } else if (pName.includes('jaket') || pName.includes('varsity') || pName.includes('hoodie')) {
      setFabricName('Cotton Fleece 280-330 GSM + Lengan Oscar');
      setFabricBuyUnit('kg');
      setFabricPrice(105000);
      setConsumptionQty(0.58);
      setSelectedAccPreset('jaket');
      setAccessoryCost(12000);
      setAccessoryDesc('Resleting YKK/Besi, Tali Serut Katun, Stopper, Furing Parasut, Rib Garis');
      setCuttingCost(2500);
      setInternalSewingCost(22000);
      setMaklonSewingCost(28000);
      setDecorationMode('BORDIR');
      setEmbroideryPoints(3);
      setHasLargeBackEmbroidery(true);
      setTargetMarginPct(40);
    } else if (pName.includes('almamater') || pName.includes('blazer')) {
      setFabricName('High Twist Elegan + Furing Dormeuil');
      setFabricBuyUnit('meter');
      setFabricPrice(35000);
      setConsumptionQty(1.70);
      setSelectedAccPreset('almamater');
      setAccessoryCost(15000);
      setAccessoryDesc('Kancing Kuningan Timbul Berlogo, Furing Dormeuil Separuh, Busa Pundak');
      setCuttingCost(2500);
      setInternalSewingCost(25000);
      setMaklonSewingCost(32000);
      setDecorationMode('BORDIR');
      setEmbroideryPoints(2);
      setTargetMarginPct(38);
    } else if (pName.includes('polo')) {
      setFabricName('Lacoste CVC 24s Pique Premium');
      setFabricBuyUnit('kg');
      setFabricPrice(125000);
      setConsumptionQty(0.38);
      setSelectedAccPreset('polo');
      setAccessoryCost(4500);
      setAccessoryDesc('Kerah Rajut Katun, Manset Lengan, Kancing 3 pcs, Plastik OPP per pcs');
      setCuttingCost(1000);
      setInternalSewingCost(8000);
      setMaklonSewingCost(12000);
      setDecorationMode('BORDIR');
      setEmbroideryPoints(2);
      setTargetMarginPct(36);
    } else if (pName.includes('rompi')) {
      setFabricName('Ripstop Tornado + Furing Jaring');
      setFabricBuyUnit('yard');
      setFabricPrice(32000);
      setConsumptionQty(1.25);
      setSelectedAccPreset('rompi');
      setAccessoryCost(8000);
      setAccessoryDesc('Resleting Depan, Furing Jala Hawa, Velcro Perekat, Stopper Pinggang');
      setCuttingCost(1500);
      setInternalSewingCost(12000);
      setMaklonSewingCost(18000);
      setDecorationMode('BORDIR');
      setEmbroideryPoints(3);
      setTargetMarginPct(38);
    } else {
      // Default Kemeja PDH
      setFabricName('Japan Drill Original (Verlando / Taipan)');
      setFabricBuyUnit('yard');
      setFabricPrice(36000);
      setConsumptionQty(1.35);
      setSelectedAccPreset('kemeja');
      setAccessoryCost(5000);
      setAccessoryDesc('Kancing 8 pcs, Kain Keras Kerah Vislin M10, Benang Jahit, Hangtag, Plastik OPP per pcs');
      setCuttingCost(1500);
      setInternalSewingCost(15000);
      setMaklonSewingCost(22000);
      setDecorationMode('BORDIR');
      setEmbroideryPoints(4);
      setTargetMarginPct(product.defaultProfitMarginPct || 38);
    }
  }, [product]);

  // Handle Preset Aksesoris
  const handleSelectAccPreset = (presetId: string) => {
    setSelectedAccPreset(presetId);
    const p = ACCESSORY_PRESETS.find((item) => item.id === presetId);
    if (p) {
      setAccessoryCost(p.cost);
      setAccessoryDesc(p.desc);
    }
  };

  // Kalkulasi Biaya Live
  const calculations = useMemo(() => {
    // 1. Konversi Harga Satuan Beli Kain (Yard -> Meter)
    // 1 Yard = 0.9144 Meter -> 1 Meter = 1.0936 Yard
    // Biaya per Meter = Harga Yard / 0.9144
    let pricePerStandardUnit = fabricPrice;
    let conversionNote = '';
    if (fabricBuyUnit === 'yard') {
      pricePerStandardUnit = Math.round(fabricPrice / 0.9144);
      conversionNote = `1 Yard = 0.9144m → Rp ${pricePerStandardUnit.toLocaleString('id-ID')}/meter`;
    }

    // Biaya Bahan Baku = (Harga Per Meter/Kg x Konsumsi) + (5% waste perca jika dicentang)
    const baseFabricCost = pricePerStandardUnit * consumptionQty;
    const fabricWasteCost = includeWaste ? baseFabricCost * 0.05 : 0;
    const totalFabricCost = Math.round(baseFabricCost + fabricWasteCost);

    // 2. Biaya Jahit (Internal vs Maklon)
    const activeSewingCost = sewingMode === 'INTERNAL' ? internalSewingCost : maklonSewingCost;

    // 3. Biaya Aplikasi (Bordir / Sablon)
    let totalDecorationCost = 0;
    if (decorationMode === 'BORDIR') {
      totalDecorationCost = (embroideryPoints * 4000) + (hasLargeBackEmbroidery ? 12000 : 0);
    } else if (decorationMode === 'SABLON') {
      totalDecorationCost = screenPrintCost;
    }

    // 4. TOTAL HPP DASAR (BOM)
    const totalHpp = totalFabricCost + accessoryCost + cuttingCost + activeSewingCost + totalDecorationCost + overheadCost;

    // 5. PENENTUAN HARGA JUAL ACUAN BERDASARKAN TARGET MARGIN
    // Formula: Harga Jual = HPP / (1 - Margin%)
    const marginRatio = Math.min(0.8, Math.max(0.1, targetMarginPct / 100));
    const rawSellingPrice = totalHpp / (1 - marginRatio);
    // Dibulatkan ke kelipatan Rp 1.000 terdekat
    const recommendedSellingPrice = Math.ceil(rawSellingPrice / 1000) * 1000;
    const profitPerPcs = recommendedSellingPrice - totalHpp;
    const effectiveMarginPct = Math.round((profitPerPcs / recommendedSellingPrice) * 100);

    return {
      pricePerStandardUnit,
      conversionNote,
      totalFabricCost,
      fabricWasteCost,
      activeSewingCost,
      totalDecorationCost,
      totalHpp,
      recommendedSellingPrice,
      profitPerPcs,
      effectiveMarginPct,
    };
  }, [
    fabricPrice,
    fabricBuyUnit,
    consumptionQty,
    includeWaste,
    accessoryCost,
    cuttingCost,
    sewingMode,
    internalSewingCost,
    maklonSewingCost,
    decorationMode,
    embroideryPoints,
    hasLargeBackEmbroidery,
    screenPrintCost,
    overheadCost,
    targetMarginPct,
  ]);

  if (!isOpen || !product) return null;

  // Handle Simpan BOM
  const handleSave = () => {
    // Generate array ProductBomItem
    const newBomList: ProductBomItem[] = [
      {
        id: `bom-${Date.now()}-fab`,
        componentType: 'FABRIC',
        componentName: fabricName,
        quantityPerPcs: consumptionQty,
        unit: fabricBuyUnit === 'yard' ? 'meter' : fabricBuyUnit,
        unitCost: calculations.pricePerStandardUnit,
        subtotalPerPcs: calculations.totalFabricCost,
        notes: includeWaste
          ? `Beli ${fabricBuyUnit} (Rp ${fabricPrice.toLocaleString('id-ID')}) + 5% waste perca pola`
          : `Beli ${fabricBuyUnit} (Rp ${fabricPrice.toLocaleString('id-ID')}) pola pas`,
      },
      {
        id: `bom-${Date.now()}-acc`,
        componentType: 'ACCESSORY',
        componentName: `Paket Aksesoris: ${accessoryDesc}`,
        quantityPerPcs: 1,
        unit: 'paket',
        unitCost: accessoryCost,
        subtotalPerPcs: accessoryCost,
        notes: 'Kancing, benang, kain keras & packing OPP',
      },
      {
        id: `bom-${Date.now()}-cut`,
        componentType: 'LABOR',
        componentName: 'Upah Potong Kain (Cutting Pola)',
        quantityPerPcs: 1,
        unit: 'pcs',
        unitCost: cuttingCost,
        subtotalPerPcs: cuttingCost,
        notes: 'Potong bahan utama & pola lapisan',
      },
      {
        id: `bom-${Date.now()}-sew`,
        componentType: 'LABOR',
        componentName: `Upah Jahit (${sewingMode === 'INTERNAL' ? 'Workshop In-House' : 'Maklon CMT Mitra'})`,
        quantityPerPcs: 1,
        unit: 'pcs',
        unitCost: calculations.activeSewingCost,
        subtotalPerPcs: calculations.activeSewingCost,
        notes: `Jahit rapi standar ekspor (${sewingMode})`,
      },
    ];

    if (calculations.totalDecorationCost > 0) {
      newBomList.push({
        id: `bom-${Date.now()}-dec`,
        componentType: 'SERVICE',
        componentName:
          decorationMode === 'BORDIR'
            ? `Bordir Komputer Tajima (${embroideryPoints} Titik${hasLargeBackEmbroidery ? ' + Punggung Besar' : ''})`
            : 'Aplikasi Sablon Digital DTF / Plastisol',
        quantityPerPcs: 1,
        unit: 'pcs',
        unitCost: calculations.totalDecorationCost,
        subtotalPerPcs: calculations.totalDecorationCost,
        notes: 'Aplikasi logo identitas',
      });
    }

    newBomList.push({
      id: `bom-${Date.now()}-ovh`,
      componentType: 'SERVICE',
      componentName: 'Overhead Workshop, QC & Steam Uap',
      quantityPerPcs: 1,
      unit: 'pcs',
      unitCost: overheadCost,
      subtotalPerPcs: overheadCost,
      notes: 'Listrik, sewa atelier, jarum & packing karung',
    });

    onSaveBom(product.id, {
      baseCost: calculations.totalHpp,
      baseSellingPrice: calculations.recommendedSellingPrice,
      defaultProfitMarginPct: calculations.effectiveMarginPct,
      bom: newBomList,
    });
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 p-3 sm:p-5 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl rounded-3xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* HEADER MODAL */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-slate-950 font-black shadow-lg shadow-amber-500/20">
              <Calculator className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                  Smart BOM & HPP Costing Wizard
                </h3>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  {product.sku}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Penyusunan Arsitektur Biaya Riil 1 Pcs: <b className="text-white">{product.name}</b>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700">
              <button
                type="button"
                onClick={() => setActiveTab('WIZARD')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  activeTab === 'WIZARD'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ⚡ Wizard Kalkulator
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('TABLE')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  activeTab === 'TABLE'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                📋 Tabel BOM ({product.bom?.length || 0})
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* BODY MODAL */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-slate-200">
          {activeTab === 'WIZARD' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* KOLOM KIRI (7/12): INPUT MODULAR BIAYA LEGO */}
              <div className="lg:col-span-7 space-y-4">
                {/* 1. BAHAN BAKU UTAMA (KAIN) */}
                <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
                    <span className="text-xs font-black uppercase text-amber-400 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex items-center justify-center">1</span>
                      Bahan Baku Utama (Kain)
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      Subtotal: <b className="text-white font-mono">{formatRupiah(calculations.totalFabricCost)}</b>
                    </span>
                  </div>

                  {/* Pilih Bahan */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-400">Nama Bahan Baku Kain:</label>
                    <select
                      value={fabricName}
                      onChange={(e) => {
                        setFabricName(e.target.value);
                        const matched = fabricMaterials.find((m) => m.name === e.target.value);
                        if (matched) {
                          setFabricBuyUnit(matched.unit as any);
                          setFabricPrice(matched.purchasePricePerUnit);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                    >
                      {fabricMaterials.map((m) => (
                        <option key={m.id} value={m.name}>
                          {m.name} ({m.unit.toUpperCase()} - {formatRupiah(m.purchasePricePerUnit)})
                        </option>
                      ))}
                      <option value="Custom Fabric">Bahan Lainnya (Input Manual)</option>
                    </select>
                  </div>

                  {/* Satuan Beli & Harga Beli + Converter */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-400">Satuan Beli Supplier:</label>
                      <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-700 text-center">
                        {(['yard', 'meter', 'kg'] as const).map((unit) => (
                          <button
                            key={unit}
                            type="button"
                            onClick={() => setFabricBuyUnit(unit)}
                            className={`py-1 rounded-lg text-xs font-bold uppercase transition-all ${
                              fabricBuyUnit === unit
                                ? 'bg-amber-500 text-slate-950 font-black'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {unit}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-400">Harga Beli / {fabricBuyUnit.toUpperCase()}:</label>
                      </div>
                      <input
                        type="number"
                        step="500"
                        value={fabricPrice}
                        onChange={(e) => setFabricPrice(Number(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  {/* Catatan Konversi Yard ke Meter */}
                  {fabricBuyUnit === 'yard' && (
                    <div className="p-2 rounded-xl bg-teal-500/10 border border-teal-500/30 text-[11px] text-teal-300 flex items-center justify-between">
                      <span>⚡ Auto-Converter Yard → Meter:</span>
                      <span className="font-mono font-black">{calculations.conversionNote}</span>
                    </div>
                  )}

                  {/* Konsumsi Kain per Pcs & Preset */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-slate-400">
                        Kebutuhan Pola 1 Pcs ({fabricBuyUnit === 'kg' ? 'Kg' : 'Meter'}):
                      </label>
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeWaste}
                          onChange={(e) => setIncludeWaste(e.target.checked)}
                          className="rounded accent-amber-500"
                        />
                        <span>+ 5% Buffer Waste Perca</span>
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.05"
                        value={consumptionQty}
                        onChange={(e) => setConsumptionQty(Number(e.target.value) || 0)}
                        className="w-24 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white text-center focus:outline-none focus:border-amber-500"
                      />
                      {/* Quick Chips */}
                      <div className="flex items-center gap-1 flex-wrap flex-1 text-[10px]">
                        {[
                          { label: 'Kemeja 1.35m', val: 1.35 },
                          { label: 'Kemeja PJ 1.55m', val: 1.55 },
                          { label: 'Kaos 0.33kg', val: 0.33 },
                          { label: 'Fleece 0.58kg', val: 0.58 },
                          { label: 'Jas 1.70m', val: 1.70 },
                          { label: 'Rompi 1.25m', val: 1.25 },
                        ].map((chip) => (
                          <button
                            key={chip.label}
                            type="button"
                            onClick={() => setConsumptionQty(chip.val)}
                            className={`px-2 py-1 rounded-lg border transition-all ${
                              consumptionQty === chip.val
                                ? 'bg-amber-500 text-slate-950 font-black border-amber-400'
                                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                            }`}
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. PAKET AKSESORIS & TRIMS */}
                <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
                    <span className="text-xs font-black uppercase text-amber-400 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex items-center justify-center">2</span>
                      Paket Aksesoris & Trims
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      Subtotal: <b className="text-white font-mono">{formatRupiah(accessoryCost)}</b>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-400">Pilih Template Paket Aksesoris:</label>
                      <select
                        value={selectedAccPreset}
                        onChange={(e) => handleSelectAccPreset(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                      >
                        {ACCESSORY_PRESETS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-400">Nominal Aksesoris (Rp):</label>
                      <input
                        type="number"
                        step="500"
                        value={accessoryCost}
                        onChange={(e) => setAccessoryCost(Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                    💡 <b>Rincian Paket:</b> {accessoryDesc}
                  </p>
                </div>

                {/* 3. BIAYA CMT (POTONG + JAHIT) */}
                <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
                    <span className="text-xs font-black uppercase text-amber-400 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex items-center justify-center">3</span>
                      Upah Potong (Cutting) & Jahit (Sewing)
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      Subtotal: <b className="text-white font-mono">{formatRupiah(cuttingCost + calculations.activeSewingCost)}</b>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-400">Ongkos Potong (Cutting / Pcs):</label>
                      <input
                        type="number"
                        step="100"
                        value={cuttingCost}
                        onChange={(e) => setCuttingCost(Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-400">Metode Kapasitas Jahit:</label>
                      <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-700">
                        <button
                          type="button"
                          onClick={() => setSewingMode('INTERNAL')}
                          className={`py-1 rounded-lg text-xs font-bold transition-all ${
                            sewingMode === 'INTERNAL'
                              ? 'bg-indigo-600 text-white font-black'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Internal
                        </button>
                        <button
                          type="button"
                          onClick={() => setSewingMode('MAKLON')}
                          className={`py-1 rounded-lg text-xs font-bold transition-all ${
                            sewingMode === 'MAKLON'
                              ? 'bg-amber-500 text-slate-950 font-black'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Maklon CMT
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400">Upah Jahit Internal Workshop:</label>
                      <input
                        type="number"
                        step="500"
                        value={internalSewingCost}
                        onChange={(e) => setInternalSewingCost(Number(e.target.value) || 0)}
                        className={`w-full px-3 py-1.5 rounded-xl bg-slate-950 border text-xs font-mono font-bold text-white ${
                          sewingMode === 'INTERNAL' ? 'border-indigo-500' : 'border-slate-800 text-slate-500'
                        }`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400">Tarif Maklon Mitra Luar:</label>
                      <input
                        type="number"
                        step="500"
                        value={maklonSewingCost}
                        onChange={(e) => setMaklonSewingCost(Number(e.target.value) || 0)}
                        className={`w-full px-3 py-1.5 rounded-xl bg-slate-950 border text-xs font-mono font-bold text-white ${
                          sewingMode === 'MAKLON' ? 'border-amber-500' : 'border-slate-800 text-slate-500'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* 4. APLIKASI BORDIR / SABLON & OVERHEAD */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Aplikasi */}
                  <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
                      <span className="text-xs font-black uppercase text-amber-400 flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-amber-500 text-slate-950 text-[9px] font-black flex items-center justify-center">4</span>
                        Bordir / Sablon
                      </span>
                      <span className="text-[11px] font-mono font-bold text-white">
                        {formatRupiah(calculations.totalDecorationCost)}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-700 text-center">
                      {(['BORDIR', 'SABLON', 'NONE'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDecorationMode(m)}
                          className={`py-1 rounded-lg text-[10px] font-bold transition-all ${
                            decorationMode === m
                              ? 'bg-amber-500 text-slate-950 font-black'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {m === 'BORDIR' ? 'Bordir' : m === 'SABLON' ? 'Sablon' : 'Polos'}
                        </button>
                      ))}
                    </div>

                    {decorationMode === 'BORDIR' ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Titik Bordir Tajima:</span>
                          <span className="font-bold text-white">{embroideryPoints} Titik</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {[0, 1, 2, 3, 4, 5, 6].map((pts) => (
                            <button
                              key={pts}
                              type="button"
                              onClick={() => setEmbroideryPoints(pts)}
                              className={`flex-1 py-1 rounded text-[10px] font-bold ${
                                embroideryPoints === pts
                                  ? 'bg-amber-500 text-slate-950 font-black'
                                  : 'bg-slate-700 text-slate-300'
                              }`}
                            >
                              {pts}
                            </button>
                          ))}
                        </div>
                        <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer pt-1">
                          <input
                            type="checkbox"
                            checked={hasLargeBackEmbroidery}
                            onChange={(e) => setHasLargeBackEmbroidery(e.target.checked)}
                            className="rounded accent-amber-500"
                          />
                          <span>+ Bordir Punggung (+12rb)</span>
                        </label>
                      </div>
                    ) : decorationMode === 'SABLON' ? (
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400">Biaya Sablon (DTF / Plastisol):</label>
                        <input
                          type="number"
                          step="1000"
                          value={screenPrintCost}
                          onChange={(e) => setScreenPrintCost(Number(e.target.value) || 0)}
                          className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white"
                        />
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 italic">Baju polos tanpa sablon / bordir.</p>
                    )}
                  </div>

                  {/* Overhead Workshop */}
                  <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
                      <span className="text-xs font-black uppercase text-amber-400 flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-amber-500 text-slate-950 text-[9px] font-black flex items-center justify-center">5</span>
                        Overhead & QC
                      </span>
                      <span className="text-[11px] font-mono font-bold text-white">
                        {formatRupiah(overheadCost)}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400">Biaya Overhead per Pcs (Listrik, Sewa, QC, Packing):</label>
                      <input
                        type="number"
                        step="500"
                        value={overheadCost}
                        onChange={(e) => setOverheadCost(Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Standar industri: Rp 3.000 - Rp 5.000 per pcs untuk biaya operasional workshop tetap.
                    </p>
                  </div>
                </div>
              </div>

              {/* KOLOM KANAN (5/12): KOTAK HASIL PERHITUNGAN HPP DASAR & HARGA JUAL */}
              <div className="lg:col-span-5 space-y-4">
                <div className="p-5 rounded-3xl bg-gradient-to-br from-indigo-950/80 via-slate-950 to-slate-900 border-2 border-amber-500/50 shadow-2xl space-y-4">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 inline-block mb-1.5">
                      ✓ Hasil Rekapitulasi HPP Dasar (BOM)
                    </span>
                    <div className="text-xs text-slate-400">Estimasi Total Modal Pabrik / Pcs:</div>
                    <div className="text-3xl font-black text-white tracking-tight font-mono mt-0.5">
                      {formatRupiah(calculations.totalHpp)}
                    </div>
                  </div>

                  {/* Porsi Biaya */}
                  <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>• Bahan Kain:</span>
                      <span className="font-mono font-bold text-white">{formatRupiah(calculations.totalFabricCost)}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>• Aksesoris & Trims:</span>
                      <span className="font-mono font-bold text-white">{formatRupiah(accessoryCost)}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>• Potong & Jahit ({sewingMode}):</span>
                      <span className="font-mono font-bold text-white">{formatRupiah(cuttingCost + calculations.activeSewingCost)}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>• Aplikasi (Bordir/Sablon):</span>
                      <span className="font-mono font-bold text-white">{formatRupiah(calculations.totalDecorationCost)}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>• Overhead Operasional:</span>
                      <span className="font-mono font-bold text-white">{formatRupiah(overheadCost)}</span>
                    </div>
                  </div>

                  {/* SLIDER TARGET PERSENTASE LABA */}
                  <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300">Target Margin Laba Bersih:</span>
                      <span className="text-base font-black text-amber-400 font-mono">{targetMarginPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={55}
                      step={1}
                      value={targetMarginPct}
                      onChange={(e) => setTargetMarginPct(Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 font-bold">
                      <span>15% (Batas Kritis)</span>
                      <span>35% - 40% (Standar Sehat)</span>
                      <span>50%+ (Premium)</span>
                    </div>
                  </div>

                  {/* HASIL REKOMENDASI HARGA JUAL */}
                  <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-400/40 space-y-2">
                    <span className="text-[11px] font-bold text-amber-300 block">
                      Rekomendasi Harga Jual Acuan Pabrik:
                    </span>
                    <div className="text-2xl sm:text-3xl font-black text-amber-400 font-mono tracking-tight">
                      {formatRupiah(calculations.recommendedSellingPrice)} <span className="text-xs text-slate-400 font-sans">/ pcs</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-emerald-300 font-medium pt-1 border-t border-amber-500/20">
                      <span>Laba Bersih Pabrik:</span>
                      <span className="font-black font-mono">
                        +{formatRupiah(calculations.profitPerPcs)} / pcs ({calculations.effectiveMarginPct}%)
                      </span>
                    </div>
                  </div>

                  {/* Tombol Simpan */}
                  <button
                    type="button"
                    onClick={handleSave}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-orange-400 hover:opacity-95 text-slate-950 font-black text-xs shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
                  >
                    <Save className="h-4 w-4" />
                    <span>Terapkan & Simpan ke Master Data Produk</span>
                  </button>
                  <p className="text-[10px] text-slate-400 text-center">
                    Perubahan akan langsung menjadi acuan HPP single source of truth bagi seluruh kalkulator marketing.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* TABEL BOM STANDAR */
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-700 overflow-hidden bg-slate-950">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-800 font-bold uppercase text-[10px] text-slate-300 border-b border-slate-700">
                    <tr>
                      <th className="p-3">Tipe</th>
                      <th className="p-3">Nama Komponen</th>
                      <th className="p-3 text-center">Kuantitas</th>
                      <th className="p-3 text-right">Biaya Satuan</th>
                      <th className="p-3 text-right">Subtotal per Pcs</th>
                      <th className="p-3">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {(product.bom || []).length > 0 ? (
                      product.bom.map((b, idx) => (
                        <tr key={b.id || idx} className="hover:bg-slate-900">
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-800 text-amber-300 border border-slate-700">
                              {b.componentType}
                            </span>
                          </td>
                          <td className="p-3 font-bold text-white">{b.componentName}</td>
                          <td className="p-3 text-center font-bold text-slate-300">
                            {b.quantityPerPcs} {b.unit}
                          </td>
                          <td className="p-3 text-right font-mono text-slate-300">{formatRupiah(b.unitCost)}</td>
                          <td className="p-3 text-right font-mono font-bold text-amber-400">
                            {formatRupiah(b.subtotalPerPcs || b.quantityPerPcs * b.unitCost)}
                          </td>
                          <td className="p-3 text-slate-400 text-[11px]">{b.notes || '-'}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-slate-500">
                          Belum ada item BOM tersimpan. Silakan susun di tab <b>"⚡ Wizard Kalkulator"</b>.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot className="bg-slate-900/90 font-bold text-xs border-t border-slate-700">
                    <tr>
                      <td colSpan={4} className="p-3 text-right text-slate-300">
                        Total Dasar HPP (BOM):
                      </td>
                      <td className="p-3 text-right font-mono font-black text-amber-400 text-sm">
                        {formatRupiah(
                          (product.bom || []).reduce((acc, b) => acc + (b.subtotalPerPcs || b.quantityPerPcs * b.unitCost), 0) || product.baseCost
                        )}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER MODAL */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Formula BOM Otomatis AL HIJAZ GARMENT &bull; Standar Yield Garment
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
