'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Calculator, 
  Sparkles, 
  CheckCircle, 
  AlertTriangle, 
  Scissors, 
  Palette, 
  Tag, 
  Percent, 
  Plus, 
  X, 
  Check, 
  Upload, 
  Image as ImageIcon, 
  Send, 
  ExternalLink,
  Phone,
  Clock,
  ShieldCheck,
  Building,
  CheckCircle2,
  Download,
  FileText,
  Truck,
  Package,
  FileSpreadsheet,
  Trash2,
  Scale
} from 'lucide-react';
import { calculateOrderPrice } from '@/lib/pricing';
import { formatRupiah, generateSpkNumber, generateQuotationNumber, formatDateIndo, sortMemberRoster } from '@/lib/utils';
import { MockOrder } from '@/lib/mockData';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { downloadBlankSpkWordDoc } from '@/lib/spkBlankDocGenerator';
import { 
  CourierOption, 
  ShippingPaymentMethod, 
  DesignPlacements, 
  DesignPlacementItem, 
  MemberSizeItem 
} from '@/lib/types';
import { 
  COURIER_OPTIONS, 
  INDONESIA_SHIPPING_REGIONS, 
  calculateEstimatedWeight, 
  calculateShippingCost, 
  downloadRosterTemplateCsv, 
  downloadRosterTemplateExcel,
  parseRosterCsv 
} from '@/lib/shippingCalculator';
import { 
  getStoredProductTypes, 
  getStoredFabricOptions, 
  syncCatalogFromServer,
  DEFAULT_PRODUCT_TYPES,
  DEFAULT_FABRIC_OPTIONS
} from '@/lib/catalogService';

// Pilihan Master Jenis Pakaian (Fallback)
const PRODUCT_TYPES = DEFAULT_PRODUCT_TYPES;

// Pilihan Master Bahan Kain (Fallback)
const FABRIC_OPTIONS = DEFAULT_FABRIC_OPTIONS;

// Pilihan Sumber Order
const ORDER_SOURCES = [
  'Instagram',
  'Tiktok',
  'FB ADS',
  'Walkin / Datang Langsung',
  'Repeat Order (Langganan)',
  'Relasi / Teman',
  'Website Resmi',
];

// Pilihan Cutingan
const CUTTING_OPTIONS = [
  'Standar',
  'Oversize',
  'Boxy',
  'Size Anak',
  'Opsi Sendiri',
];

// Pilihan Kancing
const BUTTON_OPTIONS = [
  'Tanpa Kancing',
  'Kancing PDH',
  'Kancing Jas Almamater',
  'Kancing Custom',
  'Kancing Snap / Jepret',
  'Opsi Sendiri',
];

// Pilihan Sablon / Bordir
const GRAPHIC_APPLICATIONS = [
  'Sablon DTF',
  'Sablon Plastisol',
  'Sablon Ruster',
  'Sablon GL',
  'Bordir Langsung',
  'Bordir Emblem',
  'Bordir Velcro',
  'Full Sublimasi High-Res',
  'Polos (Tanpa Grafis)',
  'Lainnya / Opsi Sendiri',
];

// Aksesoris Rekomendasi
const POPULAR_ACCESSORIES = [
  'Ring D',
  'Scoutlite',
  'Tali Kur & Stopper',
  'Velcro / Perekat',
  'Resleting YKK',
  'Furing Asahi',
  'Furing Peles',
  'Furing Jala Kecil',
  'Furing Jala Besar',
  'Furing Dormeuil',
  'Karet Rib Elastis',
];

export default function ClientSelfOrderPage() {
  // 1. Identitas Pelanggan
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [orderSource, setOrderSource] = useState('Instagram');

  // Master Produk & Bahan Kain (Tersinkronisasi Real-Time dengan Database Server)
  const [productTypesList, setProductTypesList] = useState<string[]>(() => {
    return typeof window !== 'undefined' ? getStoredProductTypes() : DEFAULT_PRODUCT_TYPES;
  });
  const [fabricOptionsList, setFabricOptionsList] = useState<string[]>(() => {
    return typeof window !== 'undefined' ? getStoredFabricOptions() : DEFAULT_FABRIC_OPTIONS;
  });

  useEffect(() => {
    syncCatalogFromServer().then((data) => {
      if (Array.isArray(data.products) && data.products.length > 0) setProductTypesList(data.products);
      if (Array.isArray(data.fabrics) && data.fabrics.length > 0) setFabricOptionsList(data.fabrics);
    });

    const handleCatalogUpdate = () => {
      setProductTypesList(getStoredProductTypes());
      setFabricOptionsList(getStoredFabricOptions());
    };

    window.addEventListener('armey_catalog_updated', handleCatalogUpdate);
    window.addEventListener('storage', handleCatalogUpdate);
    return () => {
      window.removeEventListener('armey_catalog_updated', handleCatalogUpdate);
      window.removeEventListener('storage', handleCatalogUpdate);
    };
  }, []);

  // 2. Spesifikasi Pakaian
  const [productType, setProductType] = useState('Kaos Oblong');
  const [customProductType, setCustomProductType] = useState('');
  const [selectedFabric, setSelectedFabric] = useState('Cotton Combed 24s ( KNT )');
  const [customFabric, setCustomFabric] = useState('');
  const [fabricColor, setFabricColor] = useState('');
  const [sleeveType, setSleeveType] = useState<'SHORT' | 'LONG'>('SHORT');

  // Cutingan & Kancing
  const [cuttingType, setCuttingType] = useState('Standar');
  const [customCutting, setCustomCutting] = useState('');
  const [buttonType, setButtonType] = useState('Tanpa Kancing');
  const [customButton, setCustomButton] = useState('');

  // Sablon & Bordir
  const [applicationType, setApplicationType] = useState('Sablon DTF');
  const [customApplication, setCustomApplication] = useState('');

  // Aksesoris
  const [accessories, setAccessories] = useState<string[]>([]);
  const [customAccessoryInput, setCustomAccessoryInput] = useState('');

  // Detail Kode Warna
  const [primaryColorCode, setPrimaryColorCode] = useState('');
  const [comboColorCode1, setComboColorCode1] = useState('');
  const [comboColorCode2, setComboColorCode2] = useState('');
  const [comboColorCode3, setComboColorCode3] = useState('');
  const [liningColor, setLiningColor] = useState('');

  // Referensi Desain
  const [mockupUrl, setMockupUrl] = useState('');
  const [designReferenceType, setDesignReferenceType] = useState<'PRICE_ESTIMATE' | 'FIXED_DESIGN'>('PRICE_ESTIMATE');
  const [designPreviewName, setDesignPreviewName] = useState('');

  // Voucher
  const [voucherCodeInput, setVoucherCodeInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; percent: number } | null>(null);
  const [voucherMsg, setVoucherMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Estimasi Harga Dasar Satuan
  const [basePricePerPcs, setBasePricePerPcs] = useState<number>(65000);
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');

  // Matrix Size
  const [sizeQuantities, setSizeQuantities] = useState<Record<string, number>>({
    S: 0,
    M: 10,
    L: 10,
    XL: 5,
    XXL: 0,
    '3XL': 0,
    '4XL': 0,
  });

  const availableSizes = ['S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'];

  // Submission State
  const [submittedOrder, setSubmittedOrder] = useState<MockOrder | null>(null);

  const handleSizeChange = (size: string, val: string) => {
    const num = parseInt(val, 10) || 0;
    setSizeQuantities((prev) => ({
      ...prev,
      [size]: Math.max(0, num),
    }));
  };

  const toggleAccessory = (item: string) => {
    setAccessories((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleAddCustomAccessory = () => {
    const trimmed = customAccessoryInput.trim();
    if (!trimmed) return;
    if (!accessories.includes(trimmed)) {
      setAccessories((prev) => [...prev, trimmed]);
    }
    setCustomAccessoryInput('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setDesignPreviewName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setMockupUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplyVoucher = () => {
    const code = voucherCodeInput.trim().toUpperCase();
    if (!code) {
      setVoucherMsg({ type: 'error', text: 'Masukkan kode voucher / referral terlebih dahulu.' });
      return;
    }
    setAppliedVoucher({ code, percent: 5 });
    setVoucherMsg({ type: 'success', text: `Voucher Referral "${code}" berhasil digunakan! Diskon 5% diterapkan.` });
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherCodeInput('');
    setVoucherMsg(null);
  };

  // Live Pricing Calculation
  const calculationResult = useMemo(() => {
    const sizesArray = availableSizes.map((size) => ({
      size,
      qty: sizeQuantities[size] || 0,
    }));

    return calculateOrderPrice({
      basePricePerPcs,
      sizes: sizesArray,
      sleeveType,
    });
  }, [basePricePerPcs, sizeQuantities, sleeveType]);

  // 1. Shipping & Ekspedisi State
  const [shippingPaymentMethod, setShippingPaymentMethod] = useState<ShippingPaymentMethod>('NON_COD');
  const [shippingCourier, setShippingCourier] = useState<CourierOption>('J&T Express');
  const [destinationRegion, setDestinationRegion] = useState<string>('BANDUNG_RAYA');
  const [destinationAddress, setDestinationAddress] = useState<string>('');

  // 2. Kebutuhan 5 Posisi Desain Grafis (Sablon / Bordir)
  const [designPlacements, setDesignPlacements] = useState<DesignPlacements>({
    chestLeft: { enabled: true, type: 'Bordir Komputer', description: 'Logo dada kiri (~8 cm)', fileUrl: '', fileName: '' },
    chestRight: { enabled: false, type: 'Bordir Komputer', description: '', fileUrl: '', fileName: '' },
    sleeveLeft: { enabled: false, type: 'Sablon DTF', description: '', fileUrl: '', fileName: '' },
    sleeveRight: { enabled: false, type: 'Sablon DTF', description: '', fileUrl: '', fileName: '' },
    back: { enabled: true, type: 'Sablon DTF', description: 'Desain punggung belakang (~A3/A4)', fileUrl: '', fileName: '' },
  });

  const updatePlacement = (key: keyof DesignPlacements, updates: Partial<DesignPlacementItem>) => {
    setDesignPlacements((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || { enabled: false, type: 'Sablon DTF' }),
        ...updates,
      }
    }));
  };

  const handlePlacementFileUpload = (key: keyof DesignPlacements, file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        updatePlacement(key, { fileUrl: e.target.result as string, fileName: file.name, enabled: true });
      }
    };
    reader.readAsDataURL(file);
  };

  // 3. Member Size Roster State (9 Kolom Format Excel)
  const [memberRoster, setMemberRoster] = useState<MemberSizeItem[]>([]);
  const [pasteModalOpen, setPasteModalOpen] = useState<boolean>(false);
  const [pasteInputText, setPasteInputText] = useState<string>('');

  const handleRosterFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        const parsed = parseRosterCsv(text);
        if (parsed.length > 0) {
          setMemberRoster(parsed);
          syncRosterToMatrix(parsed);
        } else {
          alert('Format data CSV tidak terbaca. Pastikan sesuai template 9 kolom.');
        }
      }
    };
    reader.readAsText(file);
  };

  const syncRosterToMatrix = (items: MemberSizeItem[]) => {
    const counts: Record<string, number> = { S: 0, M: 0, L: 0, XL: 0, XXL: 0, '3XL': 0, '4XL': 0 };
    items.forEach((it) => {
      const u = (it.ukuran || '').trim().toUpperCase();
      if (counts[u] !== undefined) {
        counts[u]++;
      } else if (u.includes('3XL') || u.includes('XXXL')) {
        counts['3XL']++;
      } else if (u.includes('4XL') || u.includes('XXXXL')) {
        counts['4XL']++;
      } else if (u.includes('XXL')) {
        counts['XXL']++;
      } else if (u.includes('XL')) {
        counts['XL']++;
      } else if (u.includes('L')) {
        counts['L']++;
      } else if (u.includes('M')) {
        counts['M']++;
      } else if (u.includes('S')) {
        counts['S']++;
      }
    });
    setSizeQuantities((prev) => ({
      ...prev,
      ...counts,
    }));
  };

  const handleProcessPasteData = () => {
    if (!pasteInputText.trim()) return;
    const parsed = parseRosterCsv(pasteInputText);
    if (parsed.length > 0) {
      setMemberRoster(parsed);
      syncRosterToMatrix(parsed);
      setPasteModalOpen(false);
      setPasteInputText('');
    } else {
      alert('Data tidak terbaca. Pastikan format tabel memiliki kolom NAMA dan UKURAN.');
    }
  };

  // Estimasi Berat Barang Otomatis (Kaos/Jersey/Rompi 4 pcs = 1 kg, Jaket/Kemeja/Jas 3 pcs = 1 kg)
  const estimatedWeight = useMemo(() => {
    const activeProd = productType === 'Opsi Sendiri' ? customProductType : productType;
    return calculateEstimatedWeight(activeProd, calculationResult.totalQty);
  }, [productType, customProductType, calculationResult.totalQty]);

  // Estimasi Ongkos Kirim Seluruh Indonesia
  const shippingCalculation = useMemo(() => {
    return calculateShippingCost(shippingCourier, destinationRegion, estimatedWeight.weightKg);
  }, [shippingCourier, destinationRegion, estimatedWeight.weightKg]);

  const pricingWithDiscount = useMemo(() => {
    const rawTotal = calculationResult.totalOrderPrice;
    const discountAmount = appliedVoucher ? Math.round(rawTotal * 0.05) : 0;
    const productPriceAfterDiscount = Math.max(0, rawTotal - discountAmount);

    // NON_COD = Ongkir include tagihan
    // FREE_SHIPPING = Subsidi Ongkir Promo (Rp 0)
    // COD = Dibayar langsung ke kurir saat barang tiba
    const effectiveShippingCost = shippingPaymentMethod === 'NON_COD'
      ? shippingCalculation.totalCost
      : 0;

    const finalTotalPrice = productPriceAfterDiscount + effectiveShippingCost;
    const recommendedDpAmount = Math.round(finalTotalPrice * 0.5);
    const remainingAmount = finalTotalPrice - recommendedDpAmount;

    return {
      rawTotal,
      discountAmount,
      productPriceAfterDiscount,
      finalTotalPrice,
      recommendedDpAmount,
      remainingAmount,
      shippingCost: shippingPaymentMethod === 'FREE_SHIPPING' ? 0 : shippingCalculation.totalCost,
      effectiveShippingCost,
    };
  }, [calculationResult.totalOrderPrice, appliedVoucher, shippingPaymentMethod, shippingCalculation.totalCost]);

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();

    if (calculationResult.totalQty === 0) {
      alert('Mohon masukkan jumlah ukuran baju minimal 1 pcs.');
      return;
    }

    const orderId = `ord-${Date.now()}`;
    const spkNumber = `SPK-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(100 + Math.random() * 900)}`;
    const quotationNumber = `QTO-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(100 + Math.random() * 900)}`;

    const finalProductType = productType === 'Opsi Sendiri' ? (customProductType.trim() || 'Pakaian Custom') : productType;
    const finalFabric = selectedFabric === 'Opsi Sendiri / Bahan Lainnya' ? (customFabric.trim() || 'Bahan Custom') : selectedFabric;
    const finalCutting = cuttingType === 'Opsi Sendiri' ? (customCutting.trim() || 'Custom') : cuttingType;
    const finalButton = buttonType === 'Opsi Sendiri' ? (customButton.trim() || 'Custom') : buttonType;
    const finalApplication = applicationType === 'Lainnya / Opsi Sendiri' ? (customApplication.trim() || 'Custom') : applicationType;

    const sizesFormatted = availableSizes
      .filter((s) => (sizeQuantities[s] || 0) > 0)
      .map((size) => ({
        size,
        qty: sizeQuantities[size],
        surcharge: calculationResult.sizeSurcharges.find((item) => item.size === size)?.unitSurcharge || 0,
      }));

    const newOrder: MockOrder = {
      id: orderId,
      spkNumber,
      quotationNumber,
      customerName,
      customerPhone,
      organization,
      productType: finalProductType,
      fabricType: finalFabric,
      fabricColor: fabricColor || 'Sesuai Konfirmasi',
      sleeveType,
      applicationType: finalApplication,
      cuttingType: finalCutting,
      buttonType: finalButton,
      accessories: accessories.length > 0 ? accessories : undefined,
      orderSource: `Portal Konsumen (${orderSource})`,
      voucherCode: appliedVoucher ? appliedVoucher.code : undefined,
      discountAmount: pricingWithDiscount.discountAmount > 0 ? pricingWithDiscount.discountAmount : undefined,
      primaryColorCode: primaryColorCode.trim() || undefined,
      comboColorCode1: comboColorCode1.trim() || undefined,
      comboColorCode2: comboColorCode2.trim() || undefined,
      comboColorCode3: comboColorCode3.trim() || undefined,
      liningColor: liningColor.trim() || undefined,
      sizes: sizesFormatted,
      totalQty: calculationResult.totalQty,
      basePricePerPcs,
      moqSurchargePerPcs: calculationResult.moqSurchargePerPcs,
      totalPrice: pricingWithDiscount.finalTotalPrice,
      dpAmount: pricingWithDiscount.recommendedDpAmount,
      remainingAmount: pricingWithDiscount.remainingAmount,
      paymentStatus: 'UNPAID',
      productionStatus: 'WAITING_DP',
      designStatus: 'DRAFT',
      mockupUrl: mockupUrl || undefined,
      designReferenceType,
      deadline: deadline || new Date(Date.now() + 12 * 86400000).toISOString().split('T')[0],
      notes,
      orderDate: new Date().toISOString().split('T')[0],
      currentDepartmentNotice: 'Pesanan baru masuk dari Portal Konsumen Online. Menunggu konfirmasi pembayaran DP 50%.',
      stageTimestamps: {
        WAITING_DP: `${new Date().toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`,
      },
      lastUpdatedAt: `${new Date().toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`,
      shippingPaymentMethod,
      shippingCourier,
      destinationRegion,
      destinationAddress: destinationAddress.trim() || undefined,
      estimatedWeightKg: estimatedWeight.weightKg,
      shippingCost: shippingPaymentMethod === 'FREE_SHIPPING' ? 0 : shippingCalculation.totalCost,
      designPlacements,
      memberRoster: memberRoster.length > 0 ? memberRoster : undefined,
    };

    // 1. Simpan ke localStorage agar otomatis tersinkronisasi dengan dashboard internal
    try {
      const existing = localStorage.getItem('armey_client_submitted_orders');
      const list: MockOrder[] = existing ? JSON.parse(existing) : [];
      list.unshift(newOrder);
      localStorage.setItem('armey_client_submitted_orders', JSON.stringify(list));
    } catch (err) {
      console.warn('LocalStorage error:', err);
    }

    // 2. Kirim pesanan ke database server via API agar tersimpan di cloud
    fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newOrder),
    }).catch((e) => console.warn('Gagal sync pesanan ke server:', e));

    setSubmittedOrder(newOrder);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // WhatsApp confirmation builder
  const buildWhatsAppMessage = (ord: MockOrder) => {
    let shippingInfo = `Ekspedisi: ${ord.shippingCourier || 'J&T Express'} (Ongkir Include ${formatRupiah(ord.shippingCost || 0)}, Est. Berat: ${ord.estimatedWeightKg || 1} Kg)`;
    if (ord.shippingPaymentMethod === 'FREE_SHIPPING') {
      shippingInfo = `Ekspedisi: ${ord.shippingCourier || 'J&T Express'} (GRATIS ONGKIR - Promo Subsidi Rp 0, Est. Berat: ${ord.estimatedWeightKg || 1} Kg)`;
    } else if (ord.shippingPaymentMethod === 'COD') {
      shippingInfo = `Ekspedisi: ${ord.shippingCourier || 'J&T Express'} (Ongkir COD / Bayar Saat Tiba, Est. Berat: ${ord.estimatedWeightKg || 1} Kg)`;
    }

    const text = `Halo Admin AL HIJAZ GARMENT, saya telah mengisi formulir pesanan custom di website:\n\n` +
      `*Nama Pemesan:* ${ord.customerName}\n` +
      `*Brand/Instansi:* ${ord.organization || '-'}\n` +
      `*No. SPK/Ref:* ${ord.spkNumber}\n` +
      `*Produk:* ${ord.productType} (${ord.fabricType})\n` +
      `*Jumlah (Qty):* ${ord.totalQty} Pcs\n` +
      `*Pengiriman:* ${shippingInfo}\n` +
      (ord.memberRoster && ord.memberRoster.length > 0 ? `*Data Ukuran Anggota:* ${ord.memberRoster.length} nama terlampir\n` : '') +
      `*Total Estimasi:* ${formatRupiah(ord.totalPrice)}\n` +
      `*Kewajiban DP 50%:* ${formatRupiah(ord.dpAmount)}\n\n` +
      `Mohon info validasi & konfirmasi rekening pembayaran ya min. Terima kasih!`;
  };

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 font-sans antialiased pb-16 selection:bg-indigo-500 selection:text-white">
      {/* Ambient Gradient Glows in Background */}
      <div className="fixed top-0 inset-x-0 h-96 bg-gradient-to-b from-indigo-900/20 via-purple-900/10 to-transparent pointer-events-none blur-3xl -z-10" />
      <div className="fixed top-20 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-tr from-indigo-600/15 via-purple-600/15 to-pink-600/10 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Top Brand Banner */}
      <header className="border-b border-slate-800/80 bg-slate-900/85 backdrop-blur-md sticky top-0 z-40 shadow-lg shadow-slate-950/40">
        <div className="max-w-4xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 font-black text-white text-base shadow-lg shadow-indigo-600/30 ring-2 ring-indigo-400/20">
              A
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black tracking-tight text-white">
                  AL <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">HIJAZ</span>
                </h1>
                <span className="hidden sm:inline-block rounded-full bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-black px-2 py-0.5">
                  Portal Mandiri Konsumen
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold">
                AL HIJAZ GARMENT &bull; Konveksi & Manufaktur Pakaian
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">

            <a
              href="https://wa.me/6282125633154"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600/20 to-teal-600/20 hover:from-emerald-600/30 hover:to-teal-600/30 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 text-xs font-bold transition-all shadow-sm"
            >
              <Phone className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">WhatsApp CS:</span>
              <span>0821-2563-3154</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-4 pt-6">
        {/* JIKA PESANAN TELAH TERKIRIM */}
        {submittedOrder ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 sm:p-10 text-center space-y-6 shadow-2xl animate-fade-in">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 mx-auto ring-8 ring-emerald-500/10">
              <CheckCircle className="h-10 w-10" />
            </div>

            <div>
              <span className="rounded-full bg-emerald-500/20 text-emerald-400 px-3 py-1 text-xs font-bold border border-emerald-500/30 inline-block mb-2">
                Pesanan Berhasil Masuk ke Antrean
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Terima Kasih, {submittedOrder.customerName}!
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-lg mx-auto">
                Formulir pesanan Anda telah tersimpan dengan nomor referensi resmi <b className="text-white font-mono">{submittedOrder.spkNumber}</b>.
              </p>
            </div>

            {/* Rincian Ringkas & Rekening Pembayaran */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left max-w-xl mx-auto pt-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Ringkasan Pesanan
                </span>
                <p className="text-sm font-bold text-white">{submittedOrder.productType}</p>
                <p className="text-xs text-slate-400">Bahan: {submittedOrder.fabricType}</p>
                <p className="text-xs text-slate-400">Volume: <b className="text-indigo-400">{submittedOrder.totalQty} Pcs</b> (Est. {submittedOrder.estimatedWeightKg || 1} Kg)</p>
                <p className="text-xs text-slate-400">
                  Pengiriman: <b className="text-white">{submittedOrder.shippingCourier || 'J&T Express'}</b> ({
                    submittedOrder.shippingPaymentMethod === 'FREE_SHIPPING'
                      ? 'GRATIS ONGKIR (PROMO Rp 0)'
                      : submittedOrder.shippingPaymentMethod === 'COD'
                      ? 'COD / Bayar Saat Tiba'
                      : `Include di Tagihan (+${formatRupiah(submittedOrder.shippingCost || 0)})`
                  })
                </p>
                {submittedOrder.memberRoster && submittedOrder.memberRoster.length > 0 && (
                  <p className="text-xs text-emerald-400 font-semibold">
                    Data Roster: {submittedOrder.memberRoster.length} nama anggota terlampir
                  </p>
                )}
                <div className="pt-2 border-t border-slate-800">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Total Biaya:</span>
                    <span className="font-bold text-white font-mono">{formatRupiah(submittedOrder.totalPrice)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-emerald-400 font-bold mt-1">
                    <span>DP Minimal (50%):</span>
                    <span className="font-mono">{formatRupiah(submittedOrder.dpAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Box Rekening BCA */}
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2">
                <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider block">
                  Rekening Resmi Pembayaran DP 50%:
                </span>
                <div className="rounded-xl bg-slate-950/80 border border-amber-500/30 p-2.5">
                  <p className="text-xs text-slate-400">BANK BCA:</p>
                  <p className="text-base font-mono font-black text-amber-300">2833-303-856</p>
                  <p className="text-[11px] font-bold text-slate-200 mt-0.5">
                    A.N: AL HIJAZ GARMENT
                  </p>
                </div>
                <p className="text-[10px] text-amber-200/80 italic">
                  * Harap konfirmasi bukti transfer via WhatsApp agar tim desain kami dapat langsung memproses visual pola.
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <a
                href={`https://wa.me/6282125633154?text=${buildWhatsAppMessage(submittedOrder)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-6 py-3 text-xs font-bold text-white transition-all shadow-lg shadow-emerald-600/30"
              >
                <Send className="h-4 w-4" />
                <span>Kirim Konfirmasi ke WhatsApp AL HIJAZ GARMENT</span>
              </a>

              <a
                href={`/track/${submittedOrder.id}`}
                className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-5 py-3 text-xs font-bold text-slate-200 transition-all"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Lacak Status Pengerjaan (Tracking Live)</span>
              </a>
            </div>

            <div className="pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSubmittedOrder(null)}
                className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
              >
                + Buat Pesanan Baru Lainnya
              </button>
            </div>
          </div>
        ) : (
          /* FORMULIR PEMESANAN CUSTOM LENGKAP */
          <div className="space-y-6">
            {/* Intro Hero Card */}
            <div className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-slate-900/90 via-indigo-950/40 to-slate-900/90 p-6 sm:p-8 text-center space-y-3 backdrop-blur-md shadow-2xl">
              {/* Top vibrant gradient highlight bar */}
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
              
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-pink-500/20 text-indigo-300 border border-indigo-500/40 px-3.5 py-1 text-xs font-bold shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                Formulir Pemesanan Resmi Online & Otomatisasi SPK
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Pesan Pakaian Custom <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">Standar Distro & Konveksi Modern</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-300/80 max-w-xl mx-auto leading-relaxed">
                Silakan tentukan model pakaian, pilihan bahan premium, matriks ukuran, rincian bordir/sablon, serta metode pengiriman. Harga dan estimasi ongkir terhitung otomatis & transparan.
              </p>
            </div>

            <form onSubmit={handleSubmitOrder} className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5 sm:p-8 space-y-7 shadow-xl">
              {/* 1. IDENTITAS PEMESAN */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-3 flex items-center gap-1.5">
                  <Building className="h-4 w-4" />
                  1. Data Pelanggan & Komunitas
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Pemesan *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nama lengkap Anda"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">No. WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="08123456789"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Brand / Instansi / Komunitas</label>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Contoh: BEM UI / Distro X"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Mengetahui AL HIJAZ Dari *</label>
                    <select
                      value={orderSource}
                      onChange={(e) => setOrderSource(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    >
                      {ORDER_SOURCES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 2. SPESIFIKASI PRODUK & BAHAN KAIN */}
              <div className="pt-4 border-t border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-3 flex items-center gap-1.5">
                  <Scissors className="h-4 w-4" />
                  2. Spesifikasi Pakaian, Bahan Kain & Sablon/Bordir
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                  {/* Jenis Pakaian */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Jenis Pakaian *</label>
                    <select
                      value={productType}
                      onChange={(e) => setProductType(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-white focus:border-indigo-500 focus:outline-none"
                    >
                      {productTypesList.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    {productType === 'Opsi Sendiri' && (
                      <input
                        type="text"
                        value={customProductType}
                        onChange={(e) => setCustomProductType(e.target.value)}
                        placeholder="Ketik jenis pakaian Anda..."
                        className="mt-2 w-full rounded-xl border border-indigo-500/60 bg-indigo-950/40 px-3 py-1.5 text-xs text-white placeholder:text-indigo-300/50 focus:outline-none"
                      />
                    )}
                  </div>

                  {/* Bahan Kain */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Pilihan Bahan Kain *</label>
                    <select
                      value={selectedFabric}
                      onChange={(e) => setSelectedFabric(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-white focus:border-indigo-500 focus:outline-none"
                    >
                      {fabricOptionsList.map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                    {selectedFabric === 'Opsi Sendiri / Bahan Lainnya' && (
                      <input
                        type="text"
                        value={customFabric}
                        onChange={(e) => setCustomFabric(e.target.value)}
                        placeholder="Ketik nama bahan kain kustom..."
                        className="mt-2 w-full rounded-xl border border-indigo-500/60 bg-indigo-950/40 px-3 py-1.5 text-xs text-white placeholder:text-indigo-300/50 focus:outline-none"
                      />
                    )}
                  </div>

                  {/* Warna Bahan */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Warna Bahan / Kombinasi *</label>
                    <input
                      type="text"
                      required
                      value={fabricColor}
                      onChange={(e) => setFabricColor(e.target.value)}
                      placeholder="Contoh: Hitam Solid / Sage Green"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {/* Model Lengan */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Model Lengan</label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSleeveType('SHORT')}
                        className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                          sleeveType === 'SHORT'
                            ? 'border-indigo-500 bg-indigo-600/30 text-white ring-1 ring-indigo-500'
                            : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        Pendek (Standar)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSleeveType('LONG')}
                        className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                          sleeveType === 'LONG'
                            ? 'border-indigo-500 bg-indigo-600/30 text-white ring-1 ring-indigo-500'
                            : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        Panjang (+10rb)
                      </button>
                    </div>
                  </div>

                  {/* Aplikasi Grafis */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Aplikasi Grafis (Sablon / Bordir)</label>
                    <select
                      value={applicationType}
                      onChange={(e) => setApplicationType(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-indigo-500 focus:outline-none"
                    >
                      {GRAPHIC_APPLICATIONS.map((app) => (
                        <option key={app} value={app}>{app}</option>
                      ))}
                    </select>
                    {applicationType === 'Lainnya / Opsi Sendiri' && (
                      <input
                        type="text"
                        value={customApplication}
                        onChange={(e) => setCustomApplication(e.target.value)}
                        placeholder="Ketik teknik grafis khusus..."
                        className="mt-2 w-full rounded-xl border border-indigo-500/60 bg-indigo-950/40 px-3 py-1.5 text-xs text-white placeholder:text-indigo-300/50 focus:outline-none"
                      />
                    )}
                  </div>

                  {/* Pilihan Cutingan */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Pola Cutingan (Jahit)</label>
                    <select
                      value={cuttingType}
                      onChange={(e) => setCuttingType(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-indigo-500 focus:outline-none"
                    >
                      {CUTTING_OPTIONS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    {cuttingType === 'Opsi Sendiri' && (
                      <input
                        type="text"
                        value={customCutting}
                        onChange={(e) => setCustomCutting(e.target.value)}
                        placeholder="Ketik pola cutingan kustom..."
                        className="mt-2 w-full rounded-xl border border-indigo-500/60 bg-indigo-950/40 px-3 py-1.5 text-xs text-white placeholder:text-indigo-300/50 focus:outline-none"
                      />
                    )}
                  </div>

                  {/* Pilihan Kancing */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Model Kancing</label>
                    <select
                      value={buttonType}
                      onChange={(e) => setButtonType(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-indigo-500 focus:outline-none"
                    >
                      {BUTTON_OPTIONS.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                    {buttonType === 'Opsi Sendiri' && (
                      <input
                        type="text"
                        value={customButton}
                        onChange={(e) => setCustomButton(e.target.value)}
                        placeholder="Ketik model kancing khusus..."
                        className="mt-2 w-full rounded-xl border border-indigo-500/60 bg-indigo-950/40 px-3 py-1.5 text-xs text-white placeholder:text-indigo-300/50 focus:outline-none"
                      />
                    )}
                  </div>
                </div>

                {/* Detail Kode Warna Bahan & Furing */}
                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-2">
                    <Palette className="h-3.5 w-3.5 text-indigo-400" />
                    Detail Kode Warna & Furing (Opsional / Sesuai Katalog Desain)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Kode Warna Utama</label>
                      <input
                        type="text"
                        value={primaryColorCode}
                        onChange={(e) => setPrimaryColorCode(e.target.value)}
                        placeholder="Hitam 01"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Kombinasi 1</label>
                      <input
                        type="text"
                        value={comboColorCode1}
                        onChange={(e) => setComboColorCode1(e.target.value)}
                        placeholder="Putih 02"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Kombinasi 2</label>
                      <input
                        type="text"
                        value={comboColorCode2}
                        onChange={(e) => setComboColorCode2(e.target.value)}
                        placeholder="Merah 05"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Kombinasi 3</label>
                      <input
                        type="text"
                        value={comboColorCode3}
                        onChange={(e) => setComboColorCode3(e.target.value)}
                        placeholder="Abu 71"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Warna Furing</label>
                      <input
                        type="text"
                        value={liningColor}
                        onChange={(e) => setLiningColor(e.target.value)}
                        placeholder="Hitam Asahi"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Aksesoris Pendukung */}
                <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-300">
                      Aksesoris Pendukung (Opsional):
                    </label>
                    <span className="text-[11px] text-indigo-400">
                      Terpilih: {accessories.length} aksesoris
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {POPULAR_ACCESSORIES.map((item) => {
                      const isSelected = accessories.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleAccessory(item)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                              : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          {isSelected ? <Check className="h-3 w-3 text-emerald-400" /> : <Plus className="h-3 w-3 text-slate-500" />}
                          <span>{item}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={customAccessoryInput}
                      onChange={(e) => setCustomAccessoryInput(e.target.value)}
                      placeholder="Tambah aksesoris lainnya..."
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomAccessory}
                      className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 transition-all cursor-pointer"
                    >
                      + Tambah
                    </button>
                  </div>
                </div>
              </div>

              {/* 3. MATRIX UKURAN */}
              <div className="pt-4 border-t border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                    3. Rincian Ukuran & Jumlah (Pcs)
                  </h3>
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-0.5">
                    Total Volume: {calculationResult.totalQty} Pcs
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2">
                  {availableSizes.map((size) => {
                    const isJumbo = ['XXL', '3XL', '4XL'].includes(size);
                    return (
                      <div
                        key={size}
                        className={`rounded-xl border p-2 text-center ${
                          isJumbo ? 'border-amber-500/40 bg-amber-500/10' : 'border-slate-800 bg-slate-950'
                        }`}
                      >
                        <span className="block text-xs font-bold text-white">{size}</span>
                        <span className="block text-[9px] text-slate-400 mb-1">
                          {size === 'XXL' && '+Rp 5.000'}
                          {size === '3XL' && '+Rp 10.000'}
                          {size === '4XL' && '+Rp 15.000'}
                          {!isJumbo && 'Normal'}
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={sizeQuantities[size] || ''}
                          onChange={(e) => handleSizeChange(size, e.target.value)}
                          placeholder="0"
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 py-1 text-center text-xs font-bold text-white focus:border-indigo-500 focus:outline-none font-mono"
                        />
                      </div>
                    );
                  })}
                </div>

                {calculationResult.isMoqApplies && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-300">
                    <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Order di bawah 20 pcs ({calculationResult.totalQty} pcs) dikenakan surcharge produksi standar konveksi <b>+Rp 15.000 / pcs</b>.
                    </span>
                  </div>
                )}
              </div>

              {/* Seksi Data Nama, Jabatan & Ukuran Anggota (Format Standar Excel 9 Kolom) */}
              <div className="pt-4 border-t border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                      <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
                      Data Nama & Ukuran Anggota (Format Excel 9 Kolom)
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      NO, NAMA, UKURAN, JABATAN, NIM, CATATAN, TANGAN PENDEK/PANJANG, KETERANGAN
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Download Template Excel 9 Kolom */}
                    <button
                      type="button"
                      onClick={downloadRosterTemplateExcel}
                      className="flex items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-gradient-to-r from-emerald-600/25 to-teal-600/25 hover:from-emerald-600/35 hover:to-teal-600/35 px-3 py-1.5 text-xs font-black text-emerald-200 transition-all cursor-pointer shadow-sm"
                      title="Unduh file template Excel resmi 9 kolom terpisah (A s/d I) untuk diisi pemesan"
                    >
                      <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
                      <span>Template Excel (.XLS 9 Kolom)</span>
                    </button>

                    {/* Upload CSV */}
                    <label className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-200 transition-colors cursor-pointer">
                      <Upload className="h-3.5 w-3.5 text-slate-400" />
                      <span>Import Excel/CSV</span>
                      <input
                        type="file"
                        accept=".csv, .txt, .tsv"
                        className="hidden"
                        onChange={handleRosterFileUpload}
                      />
                    </label>

                    {/* Paste dari Spreadsheet */}
                    <button
                      type="button"
                      onClick={() => setPasteModalOpen(true)}
                      className="flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 px-2.5 py-1 text-[11px] font-bold text-indigo-300 transition-colors cursor-pointer"
                    >
                      <span>Paste dari Excel</span>
                    </button>

                    {/* Tambah Baris Manual */}
                    <button
                      type="button"
                      onClick={() => {
                        setMemberRoster((prev) => [
                          ...prev,
                          {
                            no: prev.length + 1,
                            nama: '',
                            ukuran: 'L',
                            jabatan: '',
                            nim: '',
                            catatan: '',
                            gender: 'L',
                            sleeveLength: 'Pendek',
                            keterangan: '',
                          },
                        ]);
                      }}
                      className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tambah Baris</span>
                    </button>
                  </div>
                </div>

                {/* Roster Data Table Card */}
                {memberRoster.length > 0 ? (
                  <div className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-sm space-y-2 p-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-black px-2 py-0.5">
                          {memberRoster.length} Baris Data Terisi
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Data otomatis dicantumkan pada SPK Workshop & bordir nama
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const sorted = sortMemberRoster(memberRoster);
                            setMemberRoster(sorted);
                            alert(`⚡ Roster berhasil diurutkan otomatis dari ukuran S - M - L - XL dst!`);
                          }}
                          className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 text-[11px] font-bold shadow-sm cursor-pointer transition-all"
                          title="Urutkan data dari ukuran terkecil ke terbesar"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>Urutkan Ukuran (S-M-L-XL)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            syncRosterToMatrix(memberRoster);
                            alert(`✅ Matriks ukuran berhasil disinkronkan otomatis dari ${memberRoster.length} data anggota!`);
                          }}
                          className="flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 text-[11px] font-bold shadow-sm cursor-pointer transition-all"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>Sinkronkan ke Matriks Ukuran</span>
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto max-h-56">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
                          <tr>
                            <th className="p-2 w-10 text-center">No</th>
                            <th className="p-2 min-w-[140px]">Nama Lengkap</th>
                            <th className="p-2 w-20 text-center">Ukuran</th>
                            <th className="p-2 min-w-[100px]">Jabatan</th>
                            <th className="p-2 min-w-[90px]">NIM / NIK</th>
                            <th className="p-2 min-w-[90px]">Lengan</th>
                            <th className="p-2 min-w-[140px]">Catatan / Keterangan</th>
                            <th className="p-2 w-10 text-center">Hapus</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                          {memberRoster.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-900/50">
                              <td className="p-2 text-center text-slate-500 font-mono">{item.no || idx + 1}</td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={item.nama}
                                  onChange={(e) => {
                                    const updated = [...memberRoster];
                                    updated[idx].nama = e.target.value;
                                    setMemberRoster(updated);
                                  }}
                                  placeholder="Nama Anggota"
                                  className="w-full bg-transparent font-bold text-white focus:outline-none border-b border-transparent focus:border-indigo-400"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <select
                                  value={item.ukuran}
                                  onChange={(e) => {
                                    const updated = [...memberRoster];
                                    updated[idx].ukuran = e.target.value;
                                    setMemberRoster(updated);
                                  }}
                                  className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 font-bold text-indigo-300 text-center text-[11px] focus:outline-none"
                                >
                                  {availableSizes.map((sz) => (
                                    <option key={sz} value={sz}>{sz}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={item.jabatan || ''}
                                  onChange={(e) => {
                                    const updated = [...memberRoster];
                                    updated[idx].jabatan = e.target.value;
                                    setMemberRoster(updated);
                                  }}
                                  placeholder="Jabatan"
                                  className="w-full bg-transparent text-slate-300 focus:outline-none"
                                />
                              </td>
                              <td className="p-2 font-mono">
                                <input
                                  type="text"
                                  value={item.nim || ''}
                                  onChange={(e) => {
                                    const updated = [...memberRoster];
                                    updated[idx].nim = e.target.value;
                                    setMemberRoster(updated);
                                  }}
                                  placeholder="NIM/ID"
                                  className="w-full bg-transparent text-slate-300 focus:outline-none"
                                />
                              </td>
                              <td className="p-2">
                                <select
                                  value={item.sleeveLength || 'Pendek'}
                                  onChange={(e) => {
                                    const updated = [...memberRoster];
                                    updated[idx].sleeveLength = e.target.value;
                                    setMemberRoster(updated);
                                  }}
                                  className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-white focus:outline-none"
                                >
                                  <option value="Pendek">Pendek</option>
                                  <option value="Panjang">Panjang</option>
                                </select>
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={item.catatan || ''}
                                  onChange={(e) => {
                                    const updated = [...memberRoster];
                                    updated[idx].catatan = e.target.value;
                                    setMemberRoster(updated);
                                  }}
                                  placeholder="Keterangan khusus..."
                                  className="w-full bg-transparent text-slate-400 focus:outline-none text-[10px]"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = memberRoster.filter((_, i) => i !== idx);
                                    setMemberRoster(updated);
                                  }}
                                  className="text-slate-500 hover:text-rose-400 p-0.5 rounded cursor-pointer"
                                  title="Hapus Baris"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/60 p-4 text-center">
                    <p className="text-xs text-slate-400">
                      Belum ada data nama/ukuran perorangan yang dimasukkan. Anda dapat mengunggah file CSV atau klik <b>Tambah Baris</b> jika pesanan menggunakan bordir nama atau pembagian per orang.
                    </p>
                  </div>
                )}
              </div>

              {/* 4. POSISI DESAIN & UPLOAD LOGO */}
              <div className="pt-4 border-t border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                    <ImageIcon className="h-4 w-4" />
                    4. Kebutuhan 5 Posisi Desain Grafis & Upload Logo Spesifik
                  </h3>
                  <span className="text-[11px] text-indigo-300 bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 rounded-full font-semibold">
                    Data Khusus Tim Desain AL HIJAZ
                  </span>
                </div>

                {/* 5 Posisi Desain Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { key: 'chestLeft' as const, label: 'Logo Dada Kiri', defaultDesc: 'Logo dada kiri (~8 cm)' },
                    { key: 'chestRight' as const, label: 'Logo Dada Kanan', defaultDesc: 'Logo dada kanan (~8 cm)' },
                    { key: 'sleeveLeft' as const, label: 'Logo Lengan Kiri', defaultDesc: 'Logo / tulisan lengan kiri' },
                    { key: 'sleeveRight' as const, label: 'Logo Lengan Kanan', defaultDesc: 'Logo / tulisan lengan kanan' },
                    { key: 'back' as const, label: 'Logo / Desain Punggung Belakang', defaultDesc: 'Desain punggung (~A3/A4)' },
                  ].map(({ key, label, defaultDesc }) => {
                    const item = designPlacements[key] || { enabled: false, type: 'Sablon DTF' };
                    return (
                      <div
                        key={key}
                        className={`rounded-2xl border p-3.5 transition-all space-y-2.5 ${
                          item.enabled
                            ? 'border-indigo-500/50 bg-indigo-950/20'
                            : 'border-slate-800 bg-slate-950'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={!!item.enabled}
                              onChange={(e) => updatePlacement(key, { enabled: e.target.checked, description: item.description || defaultDesc })}
                              className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className={`text-xs font-bold ${item.enabled ? 'text-white' : 'text-slate-400'}`}>
                              {label}
                            </span>
                          </label>
                          {item.enabled && (
                            <span className="text-[10px] font-bold text-indigo-400 bg-indigo-500/20 border border-indigo-500/30 px-1.5 py-0.5 rounded">
                              Aktif
                            </span>
                          )}
                        </div>

                        {item.enabled && (
                          <div className="space-y-2 pt-1">
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">Teknik Aplikasi</label>
                              <select
                                value={item.type}
                                onChange={(e) => updatePlacement(key, { type: e.target.value })}
                                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                              >
                                <option value="Bordir Komputer">Bordir Komputer</option>
                                <option value="Sablon DTF">Sablon DTF</option>
                                <option value="Sablon Plastisol">Sablon Plastisol</option>
                                <option value="Bordir Emblem">Bordir Emblem</option>
                                <option value="Bordir Velcro">Bordir Velcro</option>
                                <option value="Sablon GL">Sablon GL</option>
                                <option value="Lainnya">Lainnya</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">Keterangan / Ukuran</label>
                              <input
                                type="text"
                                value={item.description || ''}
                                onChange={(e) => updatePlacement(key, { description: e.target.value })}
                                placeholder={defaultDesc}
                                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                              />
                            </div>

                            {/* File Logo Upload */}
                            {item.fileUrl ? (
                              <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 p-1.5">
                                <img
                                  src={item.fileUrl}
                                  alt={label}
                                  className="h-9 w-9 rounded-lg object-contain bg-slate-950 border border-slate-800"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-[10px] font-bold text-white truncate" title={item.fileName}>
                                    {item.fileName || 'Logo Terupload'}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => updatePlacement(key, { fileUrl: '', fileName: '' })}
                                  className="text-slate-400 hover:text-rose-400 p-1 cursor-pointer"
                                  title="Hapus Logo"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <label className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 px-2 py-1.5 text-[11px] font-bold text-indigo-300 cursor-pointer transition-colors text-center">
                                <Upload className="h-3.5 w-3.5" />
                                <span>Upload Logo {label}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => handlePlacementFileUpload(key, e.target.files?.[0])}
                                />
                              </label>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Upload Acuan Gambar Desain Keseluruhan (Full Mockup) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-slate-800 bg-slate-950 p-4 mt-2">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Tujuan Upload Mockup Utama:
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setDesignReferenceType('PRICE_ESTIMATE')}
                          className={`flex-1 rounded-xl border p-2 text-left transition-all ${
                            designReferenceType === 'PRICE_ESTIMATE'
                              ? 'border-indigo-500 bg-indigo-600/20 text-white'
                              : 'border-slate-800 text-slate-400'
                          }`}
                        >
                          <span className="block text-xs font-bold">Referensi Harga</span>
                          <span className="block text-[10px] text-slate-500">Sketsa / contoh awal</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDesignReferenceType('FIXED_DESIGN')}
                          className={`flex-1 rounded-xl border p-2 text-left transition-all ${
                            designReferenceType === 'FIXED_DESIGN'
                              ? 'border-emerald-500 bg-emerald-600/20 text-white'
                              : 'border-slate-800 text-slate-400'
                          }`}
                        >
                          <span className="block text-xs font-bold">Desain Fix (ACC)</span>
                          <span className="block text-[10px] text-slate-500">Siap cetak pola</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-indigo-500/40 bg-indigo-500/5 p-4 hover:bg-indigo-500/10 cursor-pointer transition-colors text-center">
                        <Upload className="h-6 w-6 text-indigo-400 mb-1.5" />
                        <span className="text-xs font-bold text-white">
                          {designPreviewName ? designPreviewName : 'Upload Mockup Keseluruhan Baju'}
                        </span>
                        <span className="text-[10px] text-slate-400 mt-0.5">
                          Format JPG, PNG, WEBP
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Thumbnail */}
                  <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900 p-3 text-center">
                    <div className="relative h-36 w-full rounded-lg overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center">
                      {mockupUrl ? (
                        <img
                          src={mockupUrl}
                          alt="Referensi Desain"
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <span className="text-xs text-slate-500">Belum ada foto yang dipilih</span>
                      )}
                    </div>
                    {mockupUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setMockupUrl('');
                          setDesignPreviewName('');
                        }}
                        className="mt-2 text-[11px] text-rose-400 hover:underline cursor-pointer"
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 5. METODE PENGIRIMAN & ESTIMASI ONGKIR SELURUH INDONESIA */}
              <div className="pt-4 border-t border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                    <Truck className="h-4 w-4" />
                    5. Metode Pengiriman & Estimasi Ongkos Kirim Seluruh Indonesia
                  </h3>
                  <span className="text-[11px] font-semibold text-indigo-300 bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 rounded-full">
                    8 Pilihan Ekspedisi
                  </span>
                </div>

                {/* Pilihan Sistem Ongkir: NON COD vs FREE ONGKIR vs COD */}
                <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-2.5">
                  <label className="block text-xs font-bold text-slate-300">
                    Sistem Pembayaran Ongkos Kirim:
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* NON COD (Include di Invoice) */}
                    <button
                      type="button"
                      onClick={() => setShippingPaymentMethod('NON_COD')}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        shippingPaymentMethod === 'NON_COD'
                          ? 'border-indigo-500 bg-indigo-950/40 ring-1 ring-indigo-500 shadow-md shadow-indigo-950/50'
                          : 'border-slate-800 bg-slate-900/60 hover:bg-slate-900'
                      }`}
                    >
                      <input
                        type="radio"
                        name="shippingMethodPesan"
                        checked={shippingPaymentMethod === 'NON_COD'}
                        onChange={() => setShippingPaymentMethod('NON_COD')}
                        className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-white">Include di Invoice</span>
                          <span className="rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[9px] font-black px-1.5 py-0.5">
                            NON-COD
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                          Ongkos kirim digabungkan langsung ke dalam total tagihan invoice pesanan konveksi.
                        </p>
                      </div>
                    </button>

                    {/* GRATIS ONGKIR PROMO */}
                    <button
                      type="button"
                      onClick={() => setShippingPaymentMethod('FREE_SHIPPING')}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        shippingPaymentMethod === 'FREE_SHIPPING'
                          ? 'border-emerald-500 bg-emerald-950/40 ring-1 ring-emerald-500 shadow-md shadow-emerald-950/50'
                          : 'border-slate-800 bg-slate-900/60 hover:bg-slate-900'
                      }`}
                    >
                      <input
                        type="radio"
                        name="shippingMethodPesan"
                        checked={shippingPaymentMethod === 'FREE_SHIPPING'}
                        onChange={() => setShippingPaymentMethod('FREE_SHIPPING')}
                        className="mt-0.5 text-emerald-500 focus:ring-emerald-500"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-white">Gratis Ongkir</span>
                          <span className="rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-black px-1.5 py-0.5">
                            PROMO Rp 0
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                          Subsidi ongkos kirim Rp 0 khusus event promo / voucher kupon free ongkir.
                        </p>
                      </div>
                    </button>

                    {/* COD / DFOD */}
                    <button
                      type="button"
                      onClick={() => setShippingPaymentMethod('COD')}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        shippingPaymentMethod === 'COD'
                          ? 'border-amber-500 bg-amber-950/40 ring-1 ring-amber-500 shadow-md shadow-amber-950/50'
                          : 'border-slate-800 bg-slate-900/60 hover:bg-slate-900'
                      }`}
                    >
                      <input
                        type="radio"
                        name="shippingMethodPesan"
                        checked={shippingPaymentMethod === 'COD'}
                        onChange={() => setShippingPaymentMethod('COD')}
                        className="mt-0.5 text-amber-600 focus:ring-amber-500"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-white">COD / DFOD</span>
                          <span className="rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black px-1.5 py-0.5">
                            Bayar di Tempat
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                          Ongkos kirim tidak dibebankan di invoice awal, dibayar langsung ke kurir saat paket tiba.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 8 Pilihan Ekspedisi & Wilayah Tujuan */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Pilihan Ekspedisi Pengiriman *
                    </label>
                    <select
                      value={shippingCourier}
                      onChange={(e) => setShippingCourier(e.target.value as CourierOption)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-white focus:border-indigo-500 focus:outline-none"
                    >
                      {COURIER_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Reguler, kargo hemat partai besar, instant kurir, travel, dan ambil mandiri ke workshop.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Wilayah / Provinsi Tujuan *
                    </label>
                    <select
                      value={destinationRegion}
                      onChange={(e) => setDestinationRegion(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-indigo-500 focus:outline-none"
                    >
                      {INDONESIA_SHIPPING_REGIONS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-1 md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Alamat Lengkap Pengiriman (Kota, Kecamatan, Kode Pos)
                    </label>
                    <input
                      type="text"
                      value={destinationAddress}
                      onChange={(e) => setDestinationAddress(e.target.value)}
                      placeholder="Contoh: Jl. Diponegoro No. 12, RT 02/04, Kel. Citarum, Kec. Bandung Wetan, Kota Bandung"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Card Ringkasan Estimasi Berat & Ongkos Kirim */}
                <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-500/20 pb-2">
                    <div className="flex items-center gap-2">
                      <Scale className="h-4 w-4 text-indigo-400" />
                      <span className="text-xs font-black text-white">
                        Kalkulasi Berat: <b className="text-indigo-300">{estimatedWeight.weightKg} Kg</b>
                      </span>
                      <span className="rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 text-[10px] font-bold">
                        {estimatedWeight.categoryLabel}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-slate-400">Estimasi Tiba (ETD): </span>
                      <b className="text-xs text-indigo-300">{shippingCalculation.etd}</b>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                    <div>
                      <span className="text-slate-400">Tarif Ekspedisi ({shippingCourier}): </span>
                      <b className="text-white font-mono">
                        {shippingCalculation.ratePerKg > 0 ? `${formatRupiah(shippingCalculation.ratePerKg)} / kg` : 'Tarif Khusus'}
                      </b>
                      {shippingCalculation.chargeableKg > 0 && (
                        <span className="text-[11px] text-slate-400"> (Dihitung {shippingCalculation.chargeableKg} kg)</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-400">Total Ongkir:</span>
                      <span className="text-base font-black text-indigo-400 font-mono">
                        {shippingPaymentMethod === 'FREE_SHIPPING' ? 'Rp 0' : formatRupiah(shippingCalculation.totalCost)}
                      </span>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded ${
                        shippingPaymentMethod === 'FREE_SHIPPING'
                          ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                          : shippingPaymentMethod === 'COD' 
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' 
                          : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                      }`}>
                        {shippingPaymentMethod === 'FREE_SHIPPING' ? 'GRATIS ONGKIR (PROMO)' : shippingPaymentMethod === 'COD' ? 'COD / Bayar di Tempat' : 'Masuk Tagihan Invoice'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 6. VOUCHER REFERRAL & LIVE KALKULASI HARGA */}
              <div className="pt-4 border-t border-slate-800 space-y-4">
                {/* Referral Voucher Input */}
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5" />
                      Punya Kode Voucher Referral? (Diskon 5%)
                    </span>
                  </div>

                  {!appliedVoucher ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={voucherCodeInput}
                        onChange={(e) => {
                          setVoucherCodeInput(e.target.value.toUpperCase());
                          if (voucherMsg) setVoucherMsg(null);
                        }}
                        placeholder="KODE REFERRAL (Contoh: ARMEY5)"
                        className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono font-bold text-white uppercase focus:border-emerald-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyVoucher}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition-all cursor-pointer"
                      >
                        Gunakan
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between rounded-xl bg-emerald-950/60 border border-emerald-500/40 p-2.5">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-slate-950 font-mono">
                          {appliedVoucher.code}
                        </span>
                        <span className="text-xs text-emerald-300 font-semibold">
                          Diskon 5% Aktif (-{formatRupiah(pricingWithDiscount.discountAmount)})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveVoucher}
                        className="text-xs text-rose-400 hover:underline cursor-pointer"
                      >
                        Batalkan
                      </button>
                    </div>
                  )}

                  {voucherMsg && (
                    <p className={`text-[11px] mt-1.5 ${voucherMsg.type === 'success' ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {voucherMsg.text}
                    </p>
                  )}
                </div>

                {/* Total Summary Box */}
                <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4" />
                      Estimasi Rincian Pembayaran
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Harga Dasar Satuan: {formatRupiah(basePricePerPcs)}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs pt-1 border-t border-slate-800">
                    <div className="flex justify-between py-1 border-b border-dashed border-slate-800">
                      <span className="text-slate-400">Total Produksi ({calculationResult.totalQty} Pcs):</span>
                      <span className="font-mono text-slate-200">{formatRupiah(pricingWithDiscount.rawTotal)}</span>
                    </div>

                    {appliedVoucher && pricingWithDiscount.discountAmount > 0 && (
                      <div className="flex justify-between py-1 border-b border-dashed border-slate-800 text-emerald-400">
                        <span>Potongan Voucher 5% ({appliedVoucher.code}):</span>
                        <span className="font-mono font-bold">-{formatRupiah(pricingWithDiscount.discountAmount)}</span>
                      </div>
                    )}

                    <div className="flex justify-between py-1 border-b border-dashed border-slate-800">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400">Ongkir ({shippingCourier} - {estimatedWeight.weightKg} Kg):</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          shippingPaymentMethod === 'FREE_SHIPPING'
                            ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                            : shippingPaymentMethod === 'COD'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                        }`}>
                          {shippingPaymentMethod === 'FREE_SHIPPING' ? 'GRATIS ONGKIR (PROMO)' : shippingPaymentMethod === 'COD' ? 'COD (Bayar Saat Tiba)' : 'Masuk Tagihan'}
                        </span>
                      </div>
                      <span className="font-mono text-slate-200">
                        {shippingPaymentMethod === 'FREE_SHIPPING' ? 'Rp 0' : shippingPaymentMethod === 'COD' ? 'Bayar ke Kurir' : formatRupiah(pricingWithDiscount.shippingCost)}
                      </span>
                    </div>

                    <div className="flex justify-between py-1.5 border-b border-slate-800">
                      <span className="text-sm font-bold text-white">Total Tagihan Awal:</span>
                      <span className="text-base font-black text-indigo-400 font-mono">
                        {formatRupiah(pricingWithDiscount.finalTotalPrice)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className="rounded-xl bg-slate-950/80 p-3 border border-emerald-500/30">
                        <span className="text-[10px] text-slate-400 block">Kewajiban Uang Muka (DP 50%):</span>
                        <span className="text-base font-black text-emerald-400 font-mono">
                          {formatRupiah(pricingWithDiscount.recommendedDpAmount)}
                        </span>
                      </div>

                      <div className="rounded-xl bg-slate-950/80 p-3 border border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Sisa Pelunasan Sebelum Kirim:</span>
                        <span className="text-base font-black text-slate-300 font-mono">
                          {formatRupiah(pricingWithDiscount.remainingAmount)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Target Deadline & Catatan */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Target Pengerjaan Selesai (Deadline)
                    </label>
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Catatan Tambahan untuk Workshop
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Misal: Mohon jahitan leher jarum dua..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-3">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-600 py-3.5 text-sm font-black text-white shadow-xl shadow-indigo-600/30 transition-all cursor-pointer active:scale-[0.99]"
                >
                  <Send className="h-4 w-4" />
                  <span>Kirim Formulir Pesanan & Dapatkan Rekening DP</span>
                </button>
                <p className="text-[11px] text-slate-400 text-center mt-2">
                  Setelah menekan tombol ini, data Anda akan tersimpan dan Anda dapat langsung mengonfirmasi via WhatsApp.
                </p>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-4xl mx-auto px-4 mt-12 pt-6 border-t border-slate-800 text-center text-xs text-slate-400">
        <p className="font-bold text-slate-300">
          AL HIJAZ GARMENT
        </p>
        <p className="text-[11px] mt-0.5">
          Jl. Kp. Baru No. 38, RT/RW 003/005, Kel. Cigending, Kec. Ujungberung, Kota Bandung &bull; 0821-2563-3154
        </p>
        <p className="text-[11px] text-slate-500 mt-2">
          &copy; {new Date().getFullYear()} <span className="font-semibold text-slate-300">PT AKSELARASI LANGKAH DIGITAL</span>. Seluruh Hak Cipta Dilindungi.
        </p>
      </footer>

      {/* Modal Quick Paste dari Excel */}
      {pasteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl space-y-3 text-left">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
                Paste Data dari Microsoft Excel / Google Sheets
              </h3>
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Salin (Copy) tabel nama dan ukuran dari lembar Excel Anda, lalu tempelkan (Paste) langsung ke kotak di bawah:
            </p>

            <textarea
              rows={6}
              value={pasteInputText}
              onChange={(e) => setPasteInputText(e.target.value)}
              placeholder={"NO\tNAMA\tUKURAN\tJABATAN\tNIM\tCATATAN\tTANGAN\tKETERANGAN\n1\tAhmad Fauzi\tL\tKetua\t12345\tBordir Dada\tPanjang\tOK"}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs font-mono text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleProcessPasteData}
                className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 shadow-sm cursor-pointer"
              >
                Impor & Masukkan ke Tabel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
