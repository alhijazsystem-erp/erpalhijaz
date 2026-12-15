'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Save,
  Trash2,
  Plus,
  Package,
  DollarSign,
  Calendar,
  Phone,
  User,
  Building,
  CheckCircle2,
  AlertTriangle,
  Scissors,
  Palette,
  Truck,
  FileText,
  Clock,
  Sparkles,
  Upload,
  Download,
  Image as ImageIcon,
  FileSpreadsheet,
  Layers,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Search
} from 'lucide-react';
import { MockOrder, getOrderItems } from '@/lib/mockData';
import { 
  OrderItem, 
  WorkflowStage, 
  PaymentStatus, 
  MemberSizeItem, 
  DesignPlacements, 
  DesignPlacementItem 
} from '@/lib/types';
import { formatRupiah, sortMemberRoster } from '@/lib/utils';
import { getJumboSizeSurcharge } from '@/lib/pricing';
import { compressImageClient } from '@/lib/imageCompression';
import { 
  downloadRosterTemplateExcel, 
  downloadRosterTemplateCsv, 
  parseRosterCsv, 
  parseRosterFromMatrix 
} from '@/lib/shippingCalculator';
import { getStoredMasterData } from '@/lib/masterDataService';
import { OFFICIAL_MASTER_MATERIAL_NAMES } from '@/lib/masterDataInitial';

interface OrderEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder | null;
  onSave: (updatedOrder: MockOrder) => void;
  onDelete?: (orderId: string, spkNumber?: string) => void;
}

const COMMON_PRODUCTS = [
  'Kaos Oblong',
  'Kaos Oversize',
  'Kaos Boxy',
  'Kemeja PDH/PDL',
  'Jas Almamater',
  'Rompi',
  'Jaket',
  'Hoodie',
  'Sweater',
  'Stelan Olahraga SD',
  'Stelan Olahraga SMP',
  'Stelan Olahraga SMA',
  'JASKET',
  'Jaket Varsity',
  'Jaket Bomber',
  'Jersey Atasan',
  'Jersey Stelan',
  'Jersey Basket',
  'Topi Custom',
  'Opsi Sendiri',
];

const COMMON_FABRICS = [
  'Cotton Combed 24s ( KNT )',
  'Cotton Combed 30s ( KNT )',
  'Cotton Combed 20s ( KNT )',
  'American dril Unione',
  'Japan dril sksk',
  'Fleace gr 280 ( KNT)',
  'Milano Dryfit Poliester',
  'Taslan Waterproof',
  'Dril TR',
  'CVC Hexagon (KNT)',
  'Bahan Custom',
  'Opsi Sendiri',
];

const COMMON_APPLICATIONS = [
  'Sablon DTF',
  'Sablon Plastisol',
  'Sablon Ruster',
  'Bordir Langsung Komputer',
  'Bordir Emblem',
  'Full Sublimasi High-Res',
  'Polos (Tanpa Grafis)',
  'Custom Grafis',
];

export const OrderEditModal: React.FC<OrderEditModalProps> = ({
  isOpen,
  onClose,
  order,
  onSave,
  onDelete,
}) => {
  // Customer & General Info State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');

  // Status State
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('UNPAID');
  const [productionStatus, setProductionStatus] = useState<WorkflowStage>('WAITING_DP');

  // Multi-Product Items State
  const [items, setItems] = useState<OrderItem[]>([]);
  const [activeItemIndex, setActiveItemIndex] = useState<number>(0);

  // Financial Overrides
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [shippingCost, setShippingCost] = useState<number>(0);
  const [customDpAmount, setCustomDpAmount] = useState<number>(0);
  const [useCustomDp, setUseCustomDp] = useState<boolean>(false);

  // Sizes State (XS s/d 7XL & Custom)
  const defaultSizes = useMemo(() => ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL', '7XL'], []);
  const [customSizes, setCustomSizes] = useState<string[]>([]);
  const [newCustomSizeInput, setNewCustomSizeInput] = useState<string>('');
  const [showAddCustomSize, setShowAddCustomSize] = useState<boolean>(false);

  const standardSizes = useMemo(() => {
    return [...defaultSizes, ...customSizes.filter((cs) => !defaultSizes.includes(cs))];
  }, [defaultSizes, customSizes]);

  // Master Data Architecture State
  const [masterDataState, setMasterDataState] = useState(() => {
    return typeof window !== 'undefined' ? getStoredMasterData() : { products: [], materials: [], rawMaterials: [] } as any;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sync = () => setMasterDataState(getStoredMasterData());
      window.addEventListener('armey_master_data_updated', sync);
      window.addEventListener('storage', sync);
      return () => {
        window.removeEventListener('armey_master_data_updated', sync);
        window.removeEventListener('storage', sync);
      };
    }
  }, []);

  // Daftar Produk Resmi dari Master Data
  const masterProductsList = useMemo<string[]>(() => {
    const list = (masterDataState.products || []).filter((p: any) => p.isActive);
    if (list.length > 0) {
      return Array.from(new Set(list.map((p: any) => String(p.name))));
    }
    return COMMON_PRODUCTS.filter((p) => p !== 'Opsi Sendiri');
  }, [masterDataState.products]);

  // Daftar Bahan Kain Resmi dari Master Data
  const masterFabricsList = useMemo<string[]>(() => {
    const raw = (masterDataState.rawMaterials || []).filter((m: any) => m.isActive);
    const mats = (masterDataState.materials || []).filter((m: any) => m.materialType === 'FABRIC' && m.isActive);
    const combined = Array.from(new Set([
      ...mats.map((m: any) => String(m.name)),
      ...raw.map((m: any) => String(m.name))
    ]));
    const filtered = combined.filter((name) => OFFICIAL_MASTER_MATERIAL_NAMES.has(name.toLowerCase().trim()));
    if (filtered.length > 0) return filtered;
    return Array.from(new Set(mats.map((m: any) => String(m.name))));
  }, [masterDataState.rawMaterials, masterDataState.materials]);

  // Daftar Aksesoris Resmi dari Master Data
  const masterAccessoriesList = useMemo<string[]>(() => {
    const accs = (masterDataState.materials || []).filter((m: any) => m.materialType === 'ACCESSORY' && m.isActive);
    return Array.from(new Set(accs.map((m: any) => String(m.name))));
  }, [masterDataState.materials]);

  // State pencarian combobox untuk Produk & Bahan di modal edit
  const [productSearchQueries, setProductSearchQueries] = useState<Record<number, string>>({});
  const [isProductDropdownOpens, setIsProductDropdownOpens] = useState<Record<number, boolean>>({});
  const [fabricSearchQueries, setFabricSearchQueries] = useState<Record<number, string>>({});
  const [isFabricDropdownOpens, setIsFabricDropdownOpens] = useState<Record<number, boolean>>({});
  const [accessorySearchQueries, setAccessorySearchQueries] = useState<Record<number, string>>({});
  const [isAccessoryDropdownOpens, setIsAccessoryDropdownOpens] = useState<Record<number, boolean>>({});

  // Mode Opsi Sendiri untuk Jenis Produk & Jenis Bahan (per item index)
  const [customProductModes, setCustomProductModes] = useState<Record<number, boolean>>({});
  const [customFabricModes, setCustomFabricModes] = useState<Record<number, boolean>>({});
  const [compressingLogoKey, setCompressingLogoKey] = useState<string | null>(null);

  // Mockup & Design Placements State
  const [mockupUrl, setMockupUrl] = useState<string>('');
  const [isCompressingMockup, setIsCompressingMockup] = useState<boolean>(false);
  const [designPlacements, setDesignPlacements] = useState<DesignPlacements>({
    chestLeft: { enabled: false, type: 'Bordir Komputer', size: 'Standar 8-10 cm' },
    chestRight: { enabled: false, type: 'Bordir Komputer', size: 'Standar 8-10 cm' },
    back: { enabled: false, type: 'Sablon DTF', size: 'Besar A3 / A4' },
    sleeveLeft: { enabled: false, type: 'Bordir Komputer', size: 'Logo Kecil' },
    sleeveRight: { enabled: false, type: 'Bordir Komputer', size: 'Logo Kecil' },
  });

  // Member Size Roster State (9 Kolom Format Excel)
  const [memberRoster, setMemberRoster] = useState<MemberSizeItem[]>([]);
  const [isRosterExpanded, setIsRosterExpanded] = useState<boolean>(true);
  const [pasteModalOpen, setPasteModalOpen] = useState<boolean>(false);
  const [pasteInputText, setPasteInputText] = useState<string>('');

  // Ref to track if current order has been initialized, preventing storage events from wiping user inputs
  const loadedOrderKeyRef = React.useRef<string | null>(null);

  // Initialize data when order changes or modal opens
  useEffect(() => {
    if (!isOpen || !order) {
      loadedOrderKeyRef.current = null;
      return;
    }

    const orderKey = `${order.id || ''}_${order.spkNumber || ''}`;
    // Only re-initialize if this order has not been loaded yet in this open session
    if (loadedOrderKeyRef.current === orderKey) {
      return;
    }
    loadedOrderKeyRef.current = orderKey;

    setCustomerName(order.customerName || '');
    setCustomerPhone(order.customerPhone || '');
    setOrganization(order.organization || '');
    setDeadline(order.deadline || '');
    setNotes(order.notes || '');
    setPaymentStatus(order.paymentStatus || 'UNPAID');
    setProductionStatus(order.productionStatus || 'WAITING_DP');
    setDiscountAmount(order.discountAmount || 0);
    setShippingCost(order.shippingCost || 0);
    setCustomDpAmount(order.dpAmount || 0);
    setUseCustomDp(true);

    const loadedItems = getOrderItems(order);
    setItems(loadedItems);
    setActiveItemIndex(0);

    // Load Mockup
    setMockupUrl(order.mockupUrl || loadedItems[0]?.mockupUrl || '');

    // Load Design Placements
    if (order.designPlacements) {
      setDesignPlacements(order.designPlacements);
    } else if (loadedItems[0]?.designPlacements) {
      setDesignPlacements(loadedItems[0].designPlacements);
    } else {
      setDesignPlacements({
        chestLeft: { enabled: false, type: 'Bordir Komputer', size: 'Standar 8-10 cm' },
        chestRight: { enabled: false, type: 'Bordir Komputer', size: 'Standar 8-10 cm' },
        back: { enabled: false, type: 'Sablon DTF', size: 'Besar A3 / A4' },
        sleeveLeft: { enabled: false, type: 'Bordir Komputer', size: 'Logo Kecil' },
        sleeveRight: { enabled: false, type: 'Bordir Komputer', size: 'Logo Kecil' },
      });
    }

    // Load Member Roster Khusus Item Pertama atau Top-Level (Otomatis urut berurutan S -> M -> L -> XL dst.)
    const loadedRoster = sortMemberRoster(loadedItems[0]?.memberRoster || order.memberRoster || []);
    setMemberRoster(loadedRoster);

    // Detect any custom sizes from loaded items, order, or roster
    const nonStandardSizes: string[] = [];
    loadedItems.forEach((it) => {
      (it.sizes || []).forEach((s) => {
        if (!defaultSizes.includes(s.size) && !nonStandardSizes.includes(s.size)) {
          nonStandardSizes.push(s.size);
        }
      });
    });
    (order.sizes || []).forEach((s) => {
      if (!defaultSizes.includes(s.size) && !nonStandardSizes.includes(s.size)) {
        nonStandardSizes.push(s.size);
      }
    });
    loadedRoster.forEach((r: MemberSizeItem) => {
      const sz = (r.ukuran || '').trim().toUpperCase();
      if (sz && !defaultSizes.includes(sz) && !nonStandardSizes.includes(sz)) {
        nonStandardSizes.push(sz);
      }
    });
    setCustomSizes(nonStandardSizes);

    // Inisialisasi Mode Opsi Sendiri untuk Jenis Produk & Jenis Bahan
    const initCustomProd: Record<number, boolean> = {};
    const initCustomFab: Record<number, boolean> = {};
    loadedItems.forEach((it, idx) => {
      if (it.productType && !masterProductsList.includes(it.productType)) {
        initCustomProd[idx] = true;
      }
      if (it.fabricType && !masterFabricsList.includes(it.fabricType)) {
        initCustomFab[idx] = true;
      }
    });
    setCustomProductModes(initCustomProd);
    setCustomFabricModes(initCustomFab);
  }, [order?.id, order?.spkNumber, isOpen]);

  const handleDelete = () => {
    if (!order) return;
    const confirmText = `Yakin ingin MENGHAPUS PERMANEN SPK & Pesanan "${order.spkNumber || order.id}" atas nama "${order.customerName}"?\n\nPerhatian: Seluruh data SPK, Invoice, dan Laporan Keuangan (DP & Pelunasan Kas) terkait pesanan ini akan ikut terhapus permanen dan tidak dapat dipulihkan.`;
    if (window.confirm(confirmText)) {
      if (onDelete) {
        onDelete(order.id, order.spkNumber);
      }
      onClose();
    }
  };

  // Kalkulasi Total Kuantiti & Subtotal dari Seluruh Items
  const itemsSummary = useMemo(() => {
    let totalQty = 0;
    let itemsSubtotal = 0;

    items.forEach((item) => {
      totalQty += item.totalQty || 0;
      itemsSubtotal += item.subtotal || 0;
    });

    const netProductTotal = Math.max(0, itemsSubtotal - (discountAmount || 0));
    const grandTotal = netProductTotal + (shippingCost || 0);

    const recommendedDp = Math.round(grandTotal * 0.5);
    const finalDp = useCustomDp ? customDpAmount : recommendedDp;
    const remaining = Math.max(0, grandTotal - finalDp);

    return {
      totalQty,
      itemsSubtotal,
      netProductTotal,
      grandTotal,
      recommendedDp,
      finalDp,
      remaining,
    };
  }, [items, discountAmount, shippingCost, customDpAmount, useCustomDp]);

  if (!isOpen || !order) return null;

  // Handler: Update Item Spesifik
  const handleUpdateCurrentItem = (field: keyof OrderItem, value: any) => {
    setItems((prev) => {
      const updated = [...prev];
      if (!updated[activeItemIndex]) return prev;
      const current = { ...updated[activeItemIndex], [field]: value };

      // Re-calculate subtotal for current item if sizes, base price, or sleeve changes
      if (['sizes', 'basePricePerPcs', 'sleeveType', 'moqSurchargePerPcs'].includes(field as string)) {
        let itemQty = 0;
        let itemSubtotal = 0;
        const basePrice = Number(current.basePricePerPcs) || 0;
        const sleeveSurcharge = current.sleeveType === 'LONG' ? 10000 : 0;
        const moqSurcharge = Number(current.moqSurchargePerPcs) || 0;

        (current.sizes || []).forEach((s) => {
          const qty = Number(s?.qty) || 0;
          const surcharge = Number(getJumboSizeSurcharge(s?.size)) || 0;
          const unitPrice = basePrice + sleeveSurcharge + moqSurcharge + surcharge;
          itemQty += qty;
          itemSubtotal += unitPrice * qty;
        });

        current.totalQty = itemQty;
        current.subtotal = itemSubtotal;
      }

      updated[activeItemIndex] = current;
      return updated;
    });
  };

  // Handler: Ubah kuantiti ukuran pada item yang aktif
  const handleSizeQtyChange = (sizeName: string, qty: number) => {
    const currentItem = items[activeItemIndex];
    if (!currentItem) return;

    const safeQty = Math.max(0, Number(qty) || 0);
    let updatedSizes = [...(currentItem.sizes || [])];
    const existingIndex = updatedSizes.findIndex((s) => (s?.size || '').toUpperCase() === sizeName.toUpperCase());

    const surcharge = getJumboSizeSurcharge(sizeName);
    if (safeQty > 0) {
      if (existingIndex >= 0) {
        updatedSizes[existingIndex] = { ...updatedSizes[existingIndex], size: sizeName, qty: safeQty, surcharge };
      } else {
        updatedSizes.push({ size: sizeName, qty: safeQty, surcharge });
      }
    } else {
      if (existingIndex >= 0) {
        updatedSizes.splice(existingIndex, 1);
      }
    }

    handleUpdateCurrentItem('sizes', updatedSizes);
  };

  // Handler: Tambah Produk Baru ke Invoice
  const handleAddNewItem = () => {
    const newItem: OrderItem = {
      id: `item-${Date.now()}-${items.length + 1}`,
      productType: 'Kaos Oblong',
      fabricType: 'Cotton Combed 30s ( KNT )',
      fabricColor: 'Hitam Reaktif',
      sleeveType: 'SHORT',
      applicationType: 'Sablon DTF',
      sizes: [
        { size: 'M', qty: 12, surcharge: 0 },
        { size: 'L', qty: 12, surcharge: 0 },
      ],
      totalQty: 24,
      basePricePerPcs: 65000,
      moqSurchargePerPcs: 0,
      subtotal: 1560000,
    };

    const nextItems = [...items, newItem];
    setItems(nextItems);
    setActiveItemIndex(nextItems.length - 1);
  };

  // Handler: Hapus Item Produk
  const handleRemoveItem = (indexToRemove: number) => {
    if (items.length <= 1) {
      alert('Invoice harus memiliki minimal 1 produk.');
      return;
    }
    const filtered = items.filter((_, idx) => idx !== indexToRemove);
    setItems(filtered);
    setActiveItemIndex(Math.max(0, indexToRemove - 1));
  };

  // Handler: Upload Foto Mockup dengan Kompresi Ringan
  const handleMockupFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressingMockup(true);
    try {
      const compressedDataUrl = await compressImageClient(file, 1400, 1400, 0.82);
      setMockupUrl(compressedDataUrl);
      handleUpdateCurrentItem('mockupUrl', compressedDataUrl);
    } catch (err) {
      console.error('Gagal kompresi mockup:', err);
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) {
          const res = evt.target.result as string;
          setMockupUrl(res);
          handleUpdateCurrentItem('mockupUrl', res);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsCompressingMockup(false);
    }
  };

  // Handler: Update Posisi Logo Desain
  const updatePlacement = (key: keyof DesignPlacements, patch: Partial<DesignPlacementItem>) => {
    setDesignPlacements((prev) => {
      const current = prev[key] || { enabled: false, type: 'Bordir Komputer', size: 'Standar' };
      const nextPlacements = {
        ...prev,
        [key]: { ...current, ...patch },
      };
      handleUpdateCurrentItem('designPlacements', nextPlacements);
      return nextPlacements;
    });
  };

  // Handler: Upload File / Gambar Logo Revisi untuk Posisi Tertentu
  const handleLogoFileUpload = async (key: keyof DesignPlacements, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCompressingLogoKey(String(key));
    try {
      let dataUrl = '';
      if (file.type.startsWith('image/')) {
        try {
          dataUrl = await compressImageClient(file, 1200, 1200, 0.85);
        } catch {
          dataUrl = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (evt) => resolve((evt.target?.result as string) || '');
            reader.readAsDataURL(file);
          });
        }
      } else {
        // Dokumen vektor / PDF / CDR / PSD
        dataUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (evt) => resolve((evt.target?.result as string) || '');
          reader.readAsDataURL(file);
        });
      }

      updatePlacement(key, {
        enabled: true,
        fileUrl: dataUrl,
        fileName: file.name,
        productionFileUrl: dataUrl,
        productionFileName: file.name,
      });
    } catch (err) {
      console.error('Gagal upload gambar revisi logo:', err);
      alert('Gagal mengunggah file gambar: ' + (err as any)?.message);
    } finally {
      setCompressingLogoKey(null);
      e.target.value = '';
    }
  };

  // Handler: Hapus Gambar Logo Tertentu
  const handleRemoveLogoFile = (key: keyof DesignPlacements) => {
    updatePlacement(key, {
      fileUrl: undefined,
      fileName: undefined,
      productionFileUrl: undefined,
      productionFileName: undefined,
    });
  };

  // Helper: Simpan Roster Khusus Item yang Sedang Aktif
  const updateActiveItemRoster = (newRoster: MemberSizeItem[]) => {
    setMemberRoster(newRoster);
    setItems((prev) => {
      const next = [...prev];
      if (next[activeItemIndex]) {
        next[activeItemIndex] = {
          ...next[activeItemIndex],
          memberRoster: newRoster.length > 0 ? newRoster : undefined,
        };
      }
      return next;
    });
  };

  // Handler: Upload File Excel / CSV untuk Roster Anggota
  const handleRosterFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
      try {
        const XLSX = await import('xlsx');
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer, { type: 'array' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });

        const parsedItems = parseRosterFromMatrix(rows);
        if (parsedItems.length > 0) {
          updateActiveItemRoster(parsedItems);
          setIsRosterExpanded(true);
          syncRosterToActiveItemMatrix(parsedItems);
          return;
        }
      } catch (err) {
        console.warn('Gagal parse via XLSX, beralih ke teks CSV:', err);
      }
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        const parsed = parseRosterCsv(text);
        if (parsed.length > 0) {
          updateActiveItemRoster(parsed);
          setIsRosterExpanded(true);
          syncRosterToActiveItemMatrix(parsed);
        } else {
          alert('Format CSV/Excel tidak terbaca. Pastikan ada kolom NAMA dan UKURAN.');
        }
      }
    };
    reader.readAsText(file);
  };

  // Handler: Paste Teks dari Spreadsheet / Excel Clipboard
  const handleProcessPasteData = () => {
    if (!pasteInputText.trim()) return;
    const parsed = parseRosterCsv(pasteInputText);
    if (parsed.length > 0) {
      updateActiveItemRoster(parsed);
      setIsRosterExpanded(true);
      syncRosterToActiveItemMatrix(parsed);
      setPasteModalOpen(false);
      setPasteInputText('');
    } else {
      alert('Data tidak terbaca. Pastikan tabel yang disalin memiliki kolom NAMA dan UKURAN.');
    }
  };

  // Handler: Tambah Baris Anggota Baru secara Manual
  const handleAddRosterRow = () => {
    const defaultSize = standardSizes[0] || 'L';
    const nextRoster: MemberSizeItem[] = [
      ...memberRoster,
      {
        no: memberRoster.length + 1,
        nama: '',
        ukuran: defaultSize,
        jabatan: '',
        nim: '',
        gender: 'L',
        sleeveLength: 'Pendek',
        catatan: '',
      },
    ];
    updateActiveItemRoster(nextRoster);
    setIsRosterExpanded(true);
  };

  // Handler: Update Kolom Spesifik pada Baris Anggota Tertentu
  const handleUpdateRosterItem = (idx: number, field: keyof MemberSizeItem, value: any) => {
    const nextRoster = memberRoster.map((item, i) => (i === idx ? { ...item, [field]: value } : item));
    updateActiveItemRoster(nextRoster);
  };

  // Handler: Hapus Baris Anggota
  const handleDeleteRosterRow = (index: number) => {
    const nextRoster = memberRoster
      .filter((_, i) => i !== index)
      .map((it, i) => ({ ...it, no: i + 1 }));
    updateActiveItemRoster(nextRoster);
  };

  // Handler: Sinkronkan Data Nama Ukuran ke Matriks Item Aktif
  const syncRosterToActiveItemMatrix = (rosterItems: MemberSizeItem[]) => {
    const counts: Record<string, number> = {};
    standardSizes.forEach((s) => {
      counts[s] = 0;
    });

    const newDiscovered: string[] = [];

    rosterItems.forEach((it) => {
      let u = (it.ukuran || '').trim().toUpperCase();
      if (!u) return;

      if (u === '2XL' || u === 'XXL') u = 'XXL';
      else if (u === '3XL' || u === 'XXXL') u = '3XL';
      else if (u === '4XL' || u === 'XXXXL') u = '4XL';
      else if (u === '5XL' || u === 'XXXXXL') u = '5XL';
      else if (u === '6XL' || u === 'XXXXXXL') u = '6XL';
      else if (u === '7XL' || u === 'XXXXXXXL') u = '7XL';

      counts[u] = (counts[u] || 0) + 1;
      if (!defaultSizes.includes(u) && !customSizes.includes(u) && !newDiscovered.includes(u)) {
        newDiscovered.push(u);
      }
    });

    if (newDiscovered.length > 0) {
      setCustomSizes((prev) => [...prev, ...newDiscovered]);
    }

    const newSizes: { size: string; qty: number; surcharge: number }[] = [];
    Object.entries(counts).forEach(([sz, qty]) => {
      if (qty > 0) {
        newSizes.push({
          size: sz,
          qty,
          surcharge: getJumboSizeSurcharge(sz),
        });
      }
    });

    handleUpdateCurrentItem('sizes', newSizes);
  };

  // Handler: Simpan Perubahan ke Dashboard & Server
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (itemsSummary.totalQty <= 0) {
      alert('Total kuantiti pesanan tidak boleh 0 pcs.');
      return;
    }

    // Nama produk gabungan untuk representasi cepat
    const combinedProductType = items.length === 1 
      ? items[0].productType 
      : `${items.map((i) => i.productType).join(' + ')} (${items.length} Produk)`;

    // Sizes gabungan level-atas untuk backward compatibility
    const combinedSizesMap: Record<string, { qty: number; surcharge: number }> = {};
    items.forEach((it) => {
      (it.sizes || []).forEach((s) => {
        if (!combinedSizesMap[s.size]) {
          combinedSizesMap[s.size] = { qty: 0, surcharge: s.surcharge || 0 };
        }
        combinedSizesMap[s.size].qty += s.qty;
      });
    });

    const combinedSizes = Object.entries(combinedSizesMap).map(([size, data]) => ({
      size,
      qty: data.qty,
      surcharge: data.surcharge,
    }));

    // Sinkronisasi dan normalisasi posisi logo desain
    const normalizedPlacements: DesignPlacements = {};
    (Object.keys(designPlacements) as (keyof DesignPlacements)[]).forEach((k) => {
      const pl = designPlacements[k];
      if (pl) {
        normalizedPlacements[k] = {
          ...pl,
          size: pl.size || pl.dimensions || '',
          dimensions: pl.dimensions || pl.size || '',
          productionFileUrl: pl.productionFileUrl || pl.fileUrl || '',
          productionFileName: pl.productionFileName || pl.fileName || '',
          fileUrl: pl.fileUrl || pl.productionFileUrl || '',
          fileName: pl.fileName || pl.productionFileName || '',
        };
      }
    });

    // Agregasi seluruh data nama & ukuran anggota (dari seluruh item yang diedit)
    const allItemsRoster: MemberSizeItem[] = [];
    items.forEach((it, idx) => {
      const itRoster = idx === activeItemIndex ? memberRoster : (it.memberRoster || []);
      if (itRoster && itRoster.length > 0) {
        allItemsRoster.push(...itRoster);
      }
    });

    const updatedOrder: MockOrder = {
      ...order,
      customerName: customerName.trim() || order.customerName,
      customerPhone: customerPhone.trim() || order.customerPhone,
      organization: organization.trim(),
      deadline: deadline || order.deadline,
      notes: notes.trim(),
      paymentStatus,
      productionStatus,
      mockupUrl: mockupUrl || order.mockupUrl,
      designPlacements: normalizedPlacements,
      memberRoster: allItemsRoster.length > 0 ? allItemsRoster : undefined,
      // Multi-Item list preserving each item's individual mockupUrl, designPlacements, sizes, and memberRoster
      items: items.map((it, idx) => ({
        ...it,
        mockupUrl: (idx === activeItemIndex && mockupUrl) ? mockupUrl : (it.mockupUrl || undefined),
        designPlacements: (idx === activeItemIndex && Object.keys(normalizedPlacements).length > 0)
          ? normalizedPlacements 
          : (it.designPlacements || undefined),
        memberRoster: idx === activeItemIndex 
          ? (memberRoster.length > 0 ? memberRoster : undefined) 
          : (it.memberRoster && it.memberRoster.length > 0 ? it.memberRoster : undefined),
      })),
      // Backward-compatible top level properties
      productType: combinedProductType,
      fabricType: items[0]?.fabricType || order.fabricType,
      fabricColor: items[0]?.fabricColor || order.fabricColor,
      sleeveType: items[0]?.sleeveType || order.sleeveType,
      applicationType: items[0]?.applicationType || order.applicationType,
      sizes: combinedSizes,
      totalQty: itemsSummary.totalQty,
      basePricePerPcs: items[0]?.basePricePerPcs || order.basePricePerPcs,
      totalPrice: itemsSummary.grandTotal,
      dpAmount: itemsSummary.finalDp,
      remainingAmount: itemsSummary.remaining,
      discountAmount: discountAmount > 0 ? discountAmount : undefined,
      shippingCost: shippingCost > 0 ? shippingCost : undefined,
    };

    onSave(updatedOrder);
    onClose();
  };

  const currentItem = items[activeItemIndex] || items[0];

  const isCustomProduct = customProductModes[activeItemIndex] || (
    Boolean(currentItem?.productType) && !masterProductsList.includes(currentItem?.productType)
  );

  const isCustomFabric = customFabricModes[activeItemIndex] || (
    Boolean(currentItem?.fabricType) && !masterFabricsList.includes(currentItem?.fabricType)
  );

  // Helper: Render Kartu Pengaturan Posisi Logo & Upload File Revisi Master
  const renderPlacementBox = (
    key: keyof DesignPlacements,
    label: string,
    placeholderType: string,
    placeholderSize: string,
    colSpanClass = ''
  ) => {
    const pl = designPlacements[key] || { enabled: false };
    const hasFile = Boolean(pl.productionFileUrl || pl.fileUrl);
    const fileUrl = pl.productionFileUrl || pl.fileUrl || '';
    const fileName = pl.productionFileName || pl.fileName || 'File Desain';
    const isUploading = compressingLogoKey === key;
    const isImage = fileUrl.startsWith('data:image/') || /\.(jpe?g|png|webp|gif|svg)($|\?)/i.test(fileUrl);

    return (
      <div className={`rounded-xl border border-slate-200 p-2.5 bg-slate-50/70 space-y-2 transition-all ${colSpanClass}`}>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800 text-xs">
            <input
              type="checkbox"
              checked={pl.enabled || false}
              onChange={(e) => updatePlacement(key, { enabled: e.target.checked })}
              className="rounded text-indigo-600 focus:ring-indigo-500"
            />
            <span>{label}</span>
          </label>
          {pl.enabled && hasFile && (
            <span className="inline-flex items-center gap-1 text-[9px] font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
              ✓ File Terlampir
            </span>
          )}
        </div>

        {pl.enabled && (
          <div className="space-y-2 pt-1 border-t border-slate-200/60">
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="block text-[9px] font-semibold text-slate-500 mb-0.5">Jenis Aplikasi</label>
                <input
                  type="text"
                  value={pl.type || ''}
                  onChange={(e) => updatePlacement(key, { type: e.target.value })}
                  placeholder={placeholderType}
                  className="w-full px-2 py-1 text-[11px] rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[9px] font-semibold text-slate-500 mb-0.5">Ukuran / Dimensi</label>
                <input
                  type="text"
                  value={pl.size || pl.dimensions || ''}
                  onChange={(e) => updatePlacement(key, { size: e.target.value, dimensions: e.target.value })}
                  placeholder={placeholderSize}
                  className="w-full px-2 py-1 text-[11px] rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Area File Gambar Revisi / File Master */}
            <div className="bg-white rounded-lg p-2 border border-slate-200">
              {hasFile ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {isImage ? (
                      <img
                        src={fileUrl}
                        alt={label}
                        className="w-9 h-9 object-contain rounded-md border border-slate-200 bg-slate-50 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-md bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0 text-indigo-700 font-extrabold text-[10px]">
                        FILE
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-slate-800 truncate" title={fileName}>
                        {fileName}
                      </p>
                      <p className="text-[9px] text-emerald-600 font-medium">Otomatis sinkron ke SPK & Invoice</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {fileUrl && (
                      <a
                        href={fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 rounded-md text-slate-600 hover:text-indigo-600 hover:bg-slate-100"
                        title="Lihat File Asli"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <label
                      className="p-1 rounded-md text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                      title="Ganti Gambar / File Revisi"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <input
                        type="file"
                        accept="image/*,.pdf,.cdr,.psd,.ai"
                        onChange={(e) => handleLogoFileUpload(key, e)}
                        className="hidden"
                        disabled={isUploading}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveLogoFile(key)}
                      className="p-1 rounded-md text-rose-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                      title="Hapus File"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-400 italic">Belum ada file revisi</span>
                  <label className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] rounded-lg cursor-pointer transition-colors border border-indigo-200">
                    <Upload className="h-3 w-3" />
                    <span>{isUploading ? 'Mengunggah...' : 'Upload Revisi'}</span>
                    <input
                      type="file"
                      accept="image/*,.pdf,.cdr,.psd,.ai"
                      onChange={(e) => handleLogoFileUpload(key, e)}
                      className="hidden"
                      disabled={isUploading}
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/80 p-2 sm:p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-3xl bg-white shadow-2xl border border-slate-200 my-4 sm:my-6 overflow-hidden text-slate-800">
        {/* Header Modal */}
        <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-6 py-4 text-white border-b border-indigo-900/40">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
                  Edit Invoice & Pesanan
                </h2>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/25 text-indigo-200 border border-indigo-400/30 font-mono">
                  {order.spkNumber}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Ubah data pemesan, spesifikasi baju, kuantiti (s/d 7XL), logo, mockup, serta Data Nama & Ukuran Anggota.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer border border-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-5 sm:p-6 space-y-6 max-h-[85vh] overflow-y-auto">
          {/* SECTION 1: DATA PEMESAN & DEADLINE */}
          <div className="rounded-2xl bg-slate-50/70 border border-slate-200/80 p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
              <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <User className="h-4 w-4 text-indigo-600" />
                1. Data Pelanggan & Target Pengerjaan
              </span>
              <span className="text-[11px] text-slate-500">Invoice Ref: {order.quotationNumber}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Pemesan</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">No. WhatsApp / HP</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Instansi / Komunitas</label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Target Deadline</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: SISTEM MULTI-PRODUK (DAFTAR PRODUK DALAM 1 INVOICE) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Package className="h-4 w-4 text-indigo-600" />
                  2. Keranjang Produk dalam Invoice ({items.length} Item)
                </span>
                <p className="text-[11px] text-slate-500">
                  Konsumen dapat memesan Kaos, Jaket, Kemeja, atau Topi sekaligus dalam 1 invoice resmi yang sama.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddNewItem}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>+ Tambah Produk Lain</span>
              </button>
            </div>

            {/* TAB SELECTOR UNTUK SETIAP ITEM PRODUK */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {items.map((it, idx) => {
                const isActive = idx === activeItemIndex;
                return (
                  <button
                    key={it.id || idx}
                    type="button"
                    onClick={() => {
                      setActiveItemIndex(idx);
                      const targetItem = items[idx];
                      if (targetItem) {
                        setMockupUrl(targetItem.mockupUrl || '');
                        if (targetItem.designPlacements) {
                          setDesignPlacements(targetItem.designPlacements);
                        }
                        setMemberRoster(targetItem.memberRoster && targetItem.memberRoster.length > 0 ? sortMemberRoster([...targetItem.memberRoster]) : []);
                      }
                    }}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap border ${
                      isActive
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200/80'
                    }`}
                  >
                    <span>Item #{idx + 1}: {it.productType}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                      isActive ? 'bg-indigo-700 text-indigo-100' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {it.totalQty || 0} pcs
                    </span>
                  </button>
                );
              })}
            </div>

            {/* DETAIL PRODUK YANG SEDANG AKTIF */}
            {currentItem && (
              <div className="rounded-2xl bg-slate-50/70 border border-slate-200/70 p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <span className="text-xs font-black text-indigo-950 uppercase tracking-wide">
                    Pengaturan Spesifikasi: Item #{activeItemIndex + 1} ({currentItem.productType})
                  </span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(activeItemIndex)}
                      className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus Produk Ini</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  {/* Jenis Produk (Searchable Combobox Murni Master Data) */}
                  <div className="relative">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-bold text-slate-700">Jenis Produk *</label>
                      <button
                        type="button"
                        onClick={() => {
                          const nextMode = !isCustomProduct;
                          setCustomProductModes((prev) => ({ ...prev, [activeItemIndex]: nextMode }));
                          if (!nextMode && !masterProductsList.includes(currentItem?.productType)) {
                            handleUpdateCurrentItem('productType', masterProductsList[0] || 'Kaos Oblong');
                          }
                        }}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                      >
                        {isCustomProduct ? '📋 Pilih Master' : '+ Opsi Sendiri'}
                      </button>
                    </div>

                    {isCustomProduct ? (
                      <input
                        type="text"
                        value={currentItem.productType || ''}
                        onChange={(e) => handleUpdateCurrentItem('productType', e.target.value)}
                        placeholder="Ketik jenis produk kustom..."
                        className="w-full rounded-xl border border-indigo-300 bg-indigo-50/20 px-3 py-2 text-xs font-bold text-indigo-950 focus:border-indigo-500 focus:outline-none"
                        autoFocus
                      />
                    ) : (
                      <div className="relative">
                        <input
                          type="text"
                          value={isProductDropdownOpens[activeItemIndex] 
                            ? (productSearchQueries[activeItemIndex] ?? '') 
                            : (() => {
                                const p = (masterDataState.products || []).find((prod: any) => prod.name === currentItem.productType);
                                return p?.sku ? `[${p.sku}] ${currentItem.productType}` : (currentItem.productType || '');
                              })()
                          }
                          onFocus={() => {
                            setProductSearchQueries((prev) => ({ ...prev, [activeItemIndex]: '' }));
                            setIsProductDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: true }));
                          }}
                          onChange={(e) => {
                            const val = e.target.value;
                            setProductSearchQueries((prev) => ({ ...prev, [activeItemIndex]: val }));
                            setIsProductDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: true }));
                          }}
                          placeholder="Ketik cari produk / SKU..."
                          className="w-full rounded-xl border border-slate-200 bg-white pr-8 pl-3 py-2 text-xs font-bold text-slate-800 focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setIsProductDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: !prev[activeItemIndex] }))}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>

                        {/* Dropdown List Produk */}
                        {isProductDropdownOpens[activeItemIndex] && (
                          <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-indigo-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
                            <div className="p-2 bg-indigo-50/70 flex items-center justify-between text-[10px] font-bold text-indigo-900 sticky top-0 backdrop-blur-md">
                              <span className="flex items-center gap-1">
                                <Search className="h-3 w-3 text-indigo-600" />
                                <span>Pencarian Produk Master</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setIsProductDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: false }))}
                                className="text-slate-500 hover:text-slate-800 underline cursor-pointer"
                              >
                                Tutup
                              </button>
                            </div>
                            {(() => {
                              const q = (productSearchQueries[activeItemIndex] || '').toLowerCase().trim();
                              const filtered = masterProductsList.filter((name) => {
                                if (!q) return true;
                                const p = (masterDataState.products || []).find((prod: any) => prod.name === name);
                                const sku = p?.sku?.toLowerCase() || '';
                                return name.toLowerCase().includes(q) || sku.includes(q);
                              });
                              if (filtered.length === 0) {
                                return (
                                  <div className="p-2.5 text-center text-xs text-slate-400">
                                    Tidak ada produk cocok
                                  </div>
                                );
                              }
                              return filtered.map((prodName) => {
                                const prodObj = (masterDataState.products || []).find((prod: any) => prod.name === prodName);
                                const isSelected = currentItem.productType === prodName;
                                return (
                                  <div
                                    key={prodName}
                                    onClick={() => {
                                      handleUpdateCurrentItem('productType', prodName);
                                      if (prodObj?.baseSellingPrice && (!currentItem.basePricePerPcs || currentItem.basePricePerPcs === 65000)) {
                                        handleUpdateCurrentItem('basePricePerPcs', prodObj.baseSellingPrice);
                                      }
                                      setIsProductDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: false }));
                                    }}
                                    className={`p-2 text-xs cursor-pointer flex items-center justify-between transition-colors ${
                                      isSelected ? 'bg-indigo-100 font-bold text-indigo-950' : 'hover:bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      {prodObj?.sku && (
                                        <span className="font-mono text-[9px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-1 py-0.2 rounded shrink-0">
                                          {prodObj.sku}
                                        </span>
                                      )}
                                      <span className="truncate">{prodName}</span>
                                    </div>
                                    {isSelected && <span className="text-indigo-600 font-bold text-xs ml-1">✓</span>}
                                  </div>
                                );
                              });
                            })()}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Jenis Bahan Kain (Searchable Combobox Murni Master Data) */}
                  <div className="relative">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-bold text-slate-700">Jenis Bahan Kain *</label>
                      <button
                        type="button"
                        onClick={() => {
                          const nextMode = !isCustomFabric;
                          setCustomFabricModes((prev) => ({ ...prev, [activeItemIndex]: nextMode }));
                          if (!nextMode && !masterFabricsList.includes(currentItem?.fabricType)) {
                            handleUpdateCurrentItem('fabricType', masterFabricsList[0] || 'Bahan Cotton Commbed Knitto 24s');
                          }
                        }}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                      >
                        {isCustomFabric ? '📋 Pilih Master' : '+ Opsi Sendiri'}
                      </button>
                    </div>

                    {isCustomFabric ? (
                      <input
                        type="text"
                        value={currentItem.fabricType || ''}
                        onChange={(e) => handleUpdateCurrentItem('fabricType', e.target.value)}
                        placeholder="Ketik jenis bahan kain kustom..."
                        className="w-full rounded-xl border border-indigo-300 bg-indigo-50/20 px-3 py-2 text-xs font-bold text-indigo-950 focus:border-indigo-500 focus:outline-none"
                        autoFocus
                      />
                    ) : (
                      <div className="relative">
                        <input
                          type="text"
                          value={isFabricDropdownOpens[activeItemIndex] 
                            ? (fabricSearchQueries[activeItemIndex] ?? '') 
                            : (currentItem.fabricType || '')
                          }
                          onFocus={() => {
                            setFabricSearchQueries((prev) => ({ ...prev, [activeItemIndex]: '' }));
                            setIsFabricDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: true }));
                          }}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFabricSearchQueries((prev) => ({ ...prev, [activeItemIndex]: val }));
                            setIsFabricDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: true }));
                          }}
                          placeholder="Ketik cari bahan (Knitto, Fleece, Drill)..."
                          className="w-full rounded-xl border border-slate-200 bg-white pr-8 pl-3 py-2 text-xs font-bold text-slate-800 focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setIsFabricDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: !prev[activeItemIndex] }))}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>

                        {/* Dropdown List Bahan */}
                        {isFabricDropdownOpens[activeItemIndex] && (
                          <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-emerald-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
                            <div className="p-2 bg-emerald-50/70 flex items-center justify-between text-[10px] font-bold text-emerald-950 sticky top-0 backdrop-blur-md">
                              <span className="flex items-center gap-1">
                                <Search className="h-3 w-3 text-emerald-600" />
                                <span>Pencarian Bahan Master</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setIsFabricDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: false }))}
                                className="text-slate-500 hover:text-slate-800 underline cursor-pointer"
                              >
                                Tutup
                              </button>
                            </div>
                            {(() => {
                              const q = (fabricSearchQueries[activeItemIndex] || '').toLowerCase().trim();
                              const filtered = masterFabricsList.filter((name) => {
                                if (!q) return true;
                                const m = (masterDataState.materials || []).find((mat: any) => mat.name === name);
                                const code = m?.code?.toLowerCase() || '';
                                return name.toLowerCase().includes(q) || code.includes(q);
                              });
                              if (filtered.length === 0) {
                                return (
                                  <div className="p-2.5 text-center text-xs text-slate-400">
                                    Tidak ada bahan cocok
                                  </div>
                                );
                              }
                              return filtered.map((fabName) => {
                                const matObj = (masterDataState.materials || []).find((mat: any) => mat.name === fabName);
                                const isSelected = currentItem.fabricType === fabName;
                                return (
                                  <div
                                    key={fabName}
                                    onClick={() => {
                                      handleUpdateCurrentItem('fabricType', fabName);
                                      setIsFabricDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: false }));
                                    }}
                                    className={`p-2 text-xs cursor-pointer flex items-center justify-between transition-colors ${
                                      isSelected ? 'bg-emerald-100 font-bold text-emerald-950' : 'hover:bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      {matObj?.code && (
                                        <span className="font-mono text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-1 py-0.2 rounded shrink-0">
                                          {matObj.code}
                                        </span>
                                      )}
                                      <span className="truncate">{fabName}</span>
                                    </div>
                                    {isSelected && <span className="text-emerald-600 font-bold text-xs ml-1">✓</span>}
                                  </div>
                                );
                              });
                            })()}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Warna Bahan */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Warna Bahan</label>
                    <input
                      type="text"
                      value={currentItem.fabricColor || ''}
                      onChange={(e) => handleUpdateCurrentItem('fabricColor', e.target.value)}
                      placeholder="Contoh: Hitam Reaktif"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {/* Model Lengan */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Model Lengan</label>
                    <select
                      value={currentItem.sleeveType || 'SHORT'}
                      onChange={(e) => handleUpdateCurrentItem('sleeveType', e.target.value as 'SHORT' | 'LONG')}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="SHORT">Lengan Pendek (Normal)</option>
                      <option value="LONG">Lengan Panjang (+Rp 10.000)</option>
                    </select>
                  </div>

                  {/* Jenis Aplikasi / Grafis */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Aplikasi Grafis</label>
                    <select
                      value={currentItem.applicationType || 'Sablon DTF'}
                      onChange={(e) => handleUpdateCurrentItem('applicationType', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                    >
                      {COMMON_APPLICATIONS.map((app) => (
                        <option key={app} value={app}>{app}</option>
                      ))}
                    </select>
                  </div>

                  {/* Pola Cutting */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Pola Cutting</label>
                    <input
                      type="text"
                      value={currentItem.cuttingType || 'Standar'}
                      onChange={(e) => handleUpdateCurrentItem('cuttingType', e.target.value)}
                      placeholder="Standar / Reguler / Slim"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {/* Aksesori Bukaan (Tersinkron dengan Master Aksesoris) */}
                  <div className="relative">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Aksesori Bukaan / Tambahan</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={isAccessoryDropdownOpens[activeItemIndex]
                          ? (accessorySearchQueries[activeItemIndex] ?? '')
                          : (currentItem.buttonType || 'Tanpa Kancing')
                        }
                        onFocus={() => {
                          setAccessorySearchQueries((prev) => ({ ...prev, [activeItemIndex]: '' }));
                          setIsAccessoryDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: true }));
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAccessorySearchQueries((prev) => ({ ...prev, [activeItemIndex]: val }));
                          setIsAccessoryDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: true }));
                          handleUpdateCurrentItem('buttonType', val);
                        }}
                        placeholder="Pilih atau ketik aksesoris..."
                        className="w-full rounded-xl border border-slate-200 bg-white pr-8 pl-3 py-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setIsAccessoryDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: !prev[activeItemIndex] }))}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>

                      {/* Dropdown Aksesoris Master */}
                      {isAccessoryDropdownOpens[activeItemIndex] && (
                        <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-amber-200 rounded-xl shadow-xl max-h-52 overflow-y-auto divide-y divide-slate-100">
                          <div className="p-2 bg-amber-50/70 flex items-center justify-between text-[10px] font-bold text-amber-950 sticky top-0 backdrop-blur-md">
                            <span>Aksesoris Master Data</span>
                            <button
                              type="button"
                              onClick={() => setIsAccessoryDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: false }))}
                              className="text-slate-500 hover:text-slate-800 underline cursor-pointer"
                            >
                              Tutup
                            </button>
                          </div>
                          {['Tanpa Kancing', ...masterAccessoriesList].map((accName) => {
                            const isSelected = currentItem.buttonType === accName;
                            return (
                              <div
                                key={accName}
                                onClick={() => {
                                  handleUpdateCurrentItem('buttonType', accName);
                                  setIsAccessoryDropdownOpens((prev) => ({ ...prev, [activeItemIndex]: false }));
                                }}
                                className={`p-2 text-xs cursor-pointer flex items-center justify-between transition-colors ${
                                  isSelected ? 'bg-amber-100 font-bold text-amber-950' : 'hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <span className="truncate">{accName}</span>
                                {isSelected && <span className="text-amber-700 font-bold text-xs">✓</span>}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Harga Dasar Satuan (Per Pcs) */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Harga Dasar Pcs (Rp)
                    </label>
                    <input
                      type="number"
                      value={currentItem?.basePricePerPcs !== undefined && currentItem?.basePricePerPcs !== null ? (currentItem.basePricePerPcs === 0 ? '' : currentItem.basePricePerPcs) : ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const num = raw === '' ? 0 : Math.max(0, parseInt(raw, 10) || 0);
                        handleUpdateCurrentItem('basePricePerPcs', num);
                      }}
                      placeholder="0"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-indigo-700 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>


                {/* Subtotal Item Produk */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-50/70 border border-indigo-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      Subtotal Produk #{activeItemIndex + 1}:
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {currentItem.totalQty} pcs × {formatRupiah((currentItem.basePricePerPcs || 0) + (currentItem.sleeveType === 'LONG' ? 10000 : 0))} (+ Jumbo Surcharge)
                    </span>
                  </div>
                  <span className="text-sm font-black text-indigo-700 font-mono">
                    {formatRupiah(currentItem.subtotal || 0)}
                  </span>
                </div>

                {/* MATRIX UKURAN PRODUK AKTIF (XS s/d 7XL & Opsi Sendiri) */}
                <div className="pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                        Rincian Kuantiti Ukuran (Pcs):
                      </label>
                      <span className="text-[10px] text-slate-500 font-medium">
                        (XS s/d 7XL & Custom)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {!showAddCustomSize ? (
                        <button
                          type="button"
                          onClick={() => setShowAddCustomSize(true)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg border border-indigo-200 transition-all cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Ukuran Opsi Sendiri</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 bg-indigo-50/90 p-1 rounded-xl border border-indigo-200">
                          <input
                            type="text"
                            placeholder="Contoh: 8XL / SLIM-M"
                            value={newCustomSizeInput}
                            onChange={(e) => setNewCustomSizeInput(e.target.value.toUpperCase())}
                            className="text-xs px-2 py-0.5 rounded bg-white border border-indigo-300 font-bold uppercase w-28 focus:outline-none"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const val = newCustomSizeInput.trim().toUpperCase();
                                if (val && !standardSizes.includes(val)) {
                                  setCustomSizes((prev) => [...prev, val]);
                                  handleSizeQtyChange(val, 1);
                                  setNewCustomSizeInput('');
                                  setShowAddCustomSize(false);
                                }
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const val = newCustomSizeInput.trim().toUpperCase();
                              if (val && !standardSizes.includes(val)) {
                                setCustomSizes((prev) => [...prev, val]);
                                handleSizeQtyChange(val, 1);
                                setNewCustomSizeInput('');
                                setShowAddCustomSize(false);
                              }
                            }}
                            className="px-2 py-0.5 bg-indigo-600 text-white rounded text-xs font-bold cursor-pointer hover:bg-indigo-700"
                          >
                            Tambah
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowAddCustomSize(false)}
                            className="p-0.5 text-slate-400 hover:text-slate-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-2">
                    {standardSizes.map((sz) => {
                      const found = (currentItem.sizes || []).find((s) => s.size === sz);
                      const qty = found ? found.qty : 0;
                      const surcharge = getJumboSizeSurcharge(sz);
                      const hasSurcharge = surcharge > 0;
                      const isCustom = !defaultSizes.includes(sz);

                      return (
                        <div 
                          key={sz} 
                          className={`relative rounded-xl border p-2 text-center shadow-2xs transition-all ${
                            hasSurcharge ? 'bg-amber-50/70 border-amber-200' : 'bg-white border-slate-200'
                          }`}
                        >
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => {
                                setCustomSizes((prev) => prev.filter((s) => s !== sz));
                                handleSizeQtyChange(sz, 0);
                              }}
                              className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white rounded-full p-0.5 hover:bg-rose-600 cursor-pointer shadow-xs"
                              title="Hapus ukuran custom"
                            >
                              <X className="h-2.5 w-2.5" />
                            </button>
                          )}
                          <span className="text-xs font-bold text-slate-800 block">{sz}</span>
                          <span className="text-[9px] font-semibold text-amber-600 block">
                            {hasSurcharge ? `+${(surcharge / 1000)}rb` : 'Normal'}
                          </span>
                          <input
                            type="number"
                            min="0"
                            value={qty === 0 ? '' : qty}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const num = raw === '' ? 0 : Math.max(0, parseInt(raw, 10) || 0);
                              handleSizeQtyChange(sz, num);
                            }}
                            placeholder="0"
                            className="w-full rounded-lg border border-slate-200 mt-1 py-1 text-center text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 3: MOCKUP DESAIN & POSISI LOGO */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <Palette className="h-4 w-4 text-purple-600" />
                3. Mockup Desain & Posisi Logo {items.length > 1 ? `(Item #${activeItemIndex + 1}: ${currentItem?.productType})` : ''}
              </span>
              <span className="text-[11px] text-slate-500">Visual acuan produksi workshop per produk</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Kolom 1: Upload Mockup Visual */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-700">
                  Foto Mockup Pakaian
                </label>
                
                {mockupUrl ? (
                  <div className="relative rounded-2xl border border-slate-200 bg-slate-50 p-2 overflow-hidden group">
                    <img
                      src={mockupUrl}
                      alt="Mockup Desain"
                      className="w-full h-40 object-contain rounded-xl bg-white"
                    />
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      <a
                        href={mockupUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-900 text-white shadow-xs cursor-pointer"
                        title="Buka Gambar Penuh"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <label
                        className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer flex items-center justify-center"
                        title="Ganti / Upload Revisi Mockup"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleMockupFileUpload}
                          className="hidden"
                          disabled={isCompressingMockup}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setMockupUrl('')}
                        className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer"
                        title="Hapus Mockup"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="block text-center text-[10px] text-slate-500 mt-1 font-medium">
                      Mockup aktif terlampir
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-2xl p-6 bg-slate-50/50 hover:bg-indigo-50/30 transition-all text-center">
                    <ImageIcon className="h-8 w-8 text-slate-400 mb-2" />
                    <p className="text-xs font-bold text-slate-700">Unggah Gambar Mockup</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Mendukung format PNG / JPG</p>
                    <label className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs transition-all">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{isCompressingMockup ? 'Mengompres...' : 'Pilih File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleMockupFileUpload}
                        className="hidden"
                        disabled={isCompressingMockup}
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Kolom 2 & 3: Pengaturan Penempatan Logo */}
              <div className="md:col-span-2 space-y-2.5">
                <label className="block text-[11px] font-bold text-slate-700">
                  Posisi Logo & Detail Aplikasi
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {renderPlacementBox('chestLeft', 'Logo Dada Kiri', 'Bordir / DTF', '8-10 cm')}
                  {renderPlacementBox('chestRight', 'Logo Dada Kanan', 'Bordir / DTF', '8-10 cm')}
                  {renderPlacementBox('back', 'Grafis / Logo Punggung', 'Sablon DTF / Bordir', 'A3 / A4')}
                  {renderPlacementBox('sleeveLeft', 'Logo Lengan Kiri', 'Bordir / DTF', '6-8 cm')}
                  {renderPlacementBox('sleeveRight', 'Logo Lengan Kanan', 'Bordir / DTF', '6-8 cm', 'sm:col-span-2')}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 4: DATA NAMA & UKURAN ANGGOTA (FORMAT STANDAR EXCEL 9 KOLOM) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                      4. Data Nama & Ukuran Anggota (Format Standar Excel)
                    </span>
                    <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5">
                      {memberRoster.length} Anggota
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Standar 9 Kolom: No, Nama Lengkap, Ukuran, Jabatan, NIM, L/P, Lengan, Bordir Nama.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {/* Download Template Excel */}
                <button
                  type="button"
                  onClick={downloadRosterTemplateExcel}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                  title="Unduh Template Excel 9 Kolom Resmi"
                >
                  <Download className="h-3 w-3" />
                  <span>Template .XLS</span>
                </button>

                {/* Download Template CSV */}
                <button
                  type="button"
                  onClick={downloadRosterTemplateCsv}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                  title="Unduh Template CSV"
                >
                  <Download className="h-3 w-3" />
                  <span>.CSV</span>
                </button>

                {/* Upload File Excel / CSV */}
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition-all cursor-pointer shadow-2xs">
                  <Upload className="h-3 w-3" />
                  <span>Import File</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleRosterFileUpload}
                    className="hidden"
                  />
                </label>

                {/* Paste dari Excel */}
                <button
                  type="button"
                  onClick={() => setPasteModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  <Layers className="h-3 w-3" />
                  <span>Paste Excel</span>
                </button>

                {/* Tambah Baris Manual */}
                <button
                  type="button"
                  onClick={handleAddRosterRow}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  <Plus className="h-3 w-3" />
                  <span>Tambah Baris</span>
                </button>
              </div>
            </div>

            {/* Content Table Roster */}
            {memberRoster.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between pb-1">
                  <button
                    type="button"
                    onClick={() => setIsRosterExpanded(!isRosterExpanded)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-indigo-600 cursor-pointer"
                  >
                    {isRosterExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    <span>{isRosterExpanded ? 'Sembunyikan Tabel' : 'Tampilkan Tabel'} ({memberRoster.length} Baris Data)</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const sorted = sortMemberRoster(memberRoster);
                        updateActiveItemRoster(sorted);
                        alert(`⚡ Roster berhasil diurutkan otomatis dari ukuran S - M - L - XL dst!`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-xs font-bold shadow-xs cursor-pointer transition-all"
                      title="Urutkan data dari ukuran terkecil ke terbesar"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Urutkan Ukuran (S-M-L-XL)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        syncRosterToActiveItemMatrix(memberRoster);
                        alert(`✅ Matriks ukuran Produk #${activeItemIndex + 1} berhasil disinkronkan otomatis dari ${memberRoster.length} data anggota!`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 text-xs font-bold shadow-xs cursor-pointer transition-all"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Sinkronkan ke Matriks Produk Aktif</span>
                    </button>
                  </div>
                </div>

                {isRosterExpanded && (
                  <div className="overflow-x-auto max-h-60 rounded-xl border border-slate-200 bg-white">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider font-bold border-b border-slate-200 sticky top-0 z-10">
                        <tr>
                          <th className="p-2 w-10 text-center">No</th>
                          <th className="p-2 min-w-[140px]">Nama Lengkap</th>
                          <th className="p-2 w-20 text-center">Ukuran</th>
                          <th className="p-2 min-w-[110px]">Jabatan / Divisi</th>
                          <th className="p-2 min-w-[90px]">NIM / NIP</th>
                          <th className="p-2 min-w-[90px]">Lengan</th>
                          <th className="p-2 min-w-[140px]">Catatan / Bordir Nama</th>
                          <th className="p-2 w-10 text-center">Hapus</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {memberRoster.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/80">
                            <td className="p-2 text-center text-slate-400 font-mono">{item.no || idx + 1}</td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.nama || ''}
                                onChange={(e) => handleUpdateRosterItem(idx, 'nama', e.target.value)}
                                placeholder="Nama Anggota"
                                className="w-full bg-transparent font-bold text-slate-800 focus:outline-none border-b border-transparent focus:border-indigo-400"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <select
                                value={item.ukuran || 'L'}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === '__ADD_NEW_CUSTOM_SIZE__') {
                                    const prompted = window.prompt('Masukkan nama ukuran custom baru (contoh: 8XL, SLIM-M, JUMBO):');
                                    if (prompted && prompted.trim()) {
                                      const clean = prompted.trim().toUpperCase();
                                      if (!customSizes.includes(clean) && !defaultSizes.includes(clean)) {
                                        setCustomSizes((prev) => [...prev, clean]);
                                      }
                                      handleUpdateRosterItem(idx, 'ukuran', clean);
                                    }
                                    return;
                                  }
                                  handleUpdateRosterItem(idx, 'ukuran', val);
                                }}
                                className="bg-white border border-slate-300 rounded px-1.5 py-0.5 font-bold text-indigo-700 text-center text-[11px]"
                              >
                                {Array.from(new Set([...standardSizes, item.ukuran].filter(Boolean))).map((sz) => (
                                  <option key={sz} value={sz}>{sz}</option>
                                ))}
                                <option value="__ADD_NEW_CUSTOM_SIZE__" className="text-indigo-600 font-bold">+ Tambah Ukuran Baru...</option>
                              </select>
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.jabatan || ''}
                                onChange={(e) => handleUpdateRosterItem(idx, 'jabatan', e.target.value)}
                                placeholder="Jabatan / Divisi"
                                className="w-full bg-transparent text-slate-600 focus:outline-none"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.nim || ''}
                                onChange={(e) => handleUpdateRosterItem(idx, 'nim', e.target.value)}
                                placeholder="NIM / NIP"
                                className="w-full bg-transparent text-slate-600 focus:outline-none"
                              />
                            </td>
                            <td className="p-2">
                              <select
                                value={item.sleeveLength || 'Pendek'}
                                onChange={(e) => handleUpdateRosterItem(idx, 'sleeveLength', e.target.value)}
                                className="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-[10px]"
                              >
                                <option value="Pendek">Pendek</option>
                                <option value="Panjang">Panjang</option>
                              </select>
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.catatan || ''}
                                onChange={(e) => handleUpdateRosterItem(idx, 'catatan', e.target.value)}
                                placeholder="Bordir nama khusus..."
                                className="w-full bg-transparent text-slate-600 focus:outline-none text-[11px]"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleDeleteRosterRow(idx)}
                                className="text-slate-400 hover:text-rose-600 p-0.5 rounded cursor-pointer"
                                title="Hapus Baris"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center bg-slate-50/50">
                <FileSpreadsheet className="h-7 w-7 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700">Belum ada Data Nama & Ukuran Anggota</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Import file Excel/CSV atau klik "Tambah Baris" untuk mendaftarkan nama anggota & bordir nama pada SPK ini.
                </p>
                <div className="mt-3 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddRosterRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>+ Tambah Baris Pertama</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPasteModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Paste dari Excel</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 5: KALKULASI FINANSIAL & STATUS PEMBAYARAN */}
          <div className="rounded-2xl bg-slate-900 text-white p-5 space-y-4 shadow-md">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <DollarSign className="h-4 w-4" />
                5. Rekap Tagihan Invoice, Diskon, & Pembayaran
              </span>
              <span className="text-[11px] text-slate-400">Total {items.length} Model Produk</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              {/* Diskon Khusus */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Potongan Diskon / Kupon (Rp)
                </label>
                <input
                  type="number"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-bold text-white focus:border-amber-400 focus:outline-none tabular-nums"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Diskon khusus dari owner</span>
              </div>

              {/* Ongkos Kirim */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Ongkos Kirim Ekspedisi (Rp)
                </label>
                <input
                  type="number"
                  value={shippingCost}
                  onChange={(e) => setShippingCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-bold text-white focus:border-amber-400 focus:outline-none tabular-nums"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Masukkan jika ditagih di invoice</span>
              </div>

              {/* Status Pembayaran */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Status Pembayaran Konsumen
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="UNPAID">Belum Bayar (UNPAID)</option>
                  <option value="DP_PAID">Sudah Bayar DP (DP_PAID)</option>
                  <option value="PAID_FULL">Lunas 100% (PAID_FULL)</option>
                </select>
                <span className="text-[10px] text-slate-400 mt-0.5 block">Update status kas masuk</span>
              </div>

              {/* Down Payment (DP) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Nominal DP Masuk (Rp)
                </label>
                <input
                  type="number"
                  value={customDpAmount}
                  onChange={(e) => {
                    setUseCustomDp(true);
                    setCustomDpAmount(Math.max(0, parseInt(e.target.value, 10) || 0));
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-bold text-emerald-400 focus:border-emerald-400 focus:outline-none tabular-nums"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Standar DP 50%: {formatRupiah(itemsSummary.recommendedDp)}
                </span>
              </div>

              {/* Tahapan Alur Kerja Divisi */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Tahapan Alur Kerja Divisi
                </label>
                <select
                  value={productionStatus}
                  onChange={(e) => setProductionStatus(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="WAITING_DP">Marketing (Tunggu DP)</option>
                  <option value="WAITING_DESIGN">Desain (Pola & Mockup)</option>
                  <option value="WAITING_APPROVAL">Desain (Menunggu Approval)</option>
                  <option value="WAITING_PURCHASING">Purchasing (Belanja Bahan)</option>
                  <option value="CUTTING">Produksi (Meja Potong)</option>
                  <option value="APPLICATION">Produksi (Sablon/Bordir)</option>
                  <option value="SEWING">Produksi (Penjahitan)</option>
                  <option value="QC_PACKING">Produksi (QC & Packing)</option>
                  <option value="WAITING_FINAL_PAYMENT">Keuangan (Pelunasan)</option>
                  <option value="WAITING_SHIPPING">Shipping (Ekspedisi)</option>
                  <option value="COMPLETED">Selesai 100% (COMPLETED)</option>
                </select>
              </div>

              {/* Catatan Khusus */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Catatan Tambahan
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan pengerjaan..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            {/* TOTALS SUMMARY BAR */}
            <div className="pt-3 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Total Quantity</span>
                <span className="text-base font-extrabold text-white tabular-nums">{itemsSummary.totalQty} Pcs</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Grand Total Tagihan</span>
                <span className="text-base font-extrabold text-amber-400 font-mono">{formatRupiah(itemsSummary.grandTotal)}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Uang Muka (DP)</span>
                <span className="text-base font-extrabold text-emerald-400 font-mono">{formatRupiah(itemsSummary.finalDp)}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Sisa Pelunasan</span>
                <span className="text-base font-extrabold text-rose-400 font-mono">{formatRupiah(itemsSummary.remaining)}</span>
              </div>
            </div>
          </div>

          {/* FOOTER ACTIONS */}
          <div className="flex items-center justify-between gap-3 pt-2">
            {onDelete && (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95"
              >
                <Trash2 className="h-4 w-4 text-rose-600" />
                <span>Hapus SPK / Pesanan Ini</span>
              </button>
            )}
            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-6 py-2.5 text-xs font-black transition-all shadow-md shadow-indigo-600/30 active:scale-95 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Simpan Perubahan Invoice & SPK</span>
              </button>
            </div>
          </div>
        </form>

        {/* MODAL OVERLAY: PASTE DATA EXCEL CLIPBOARD */}
        {pasteModalOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
            <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Layers className="h-5 w-5 text-purple-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Paste Tabel dari Microsoft Excel / Spreadsheet
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPasteModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-xs text-slate-500">
                Salin (Ctrl+C) data dari Excel Anda lalu tempel (Ctrl+V) di kolom berikut. Kolom yang wajib ada minimal <b>NAMA</b> dan <b>UKURAN</b>.
              </p>

              <textarea
                rows={8}
                value={pasteInputText}
                onChange={(e) => setPasteInputText(e.target.value)}
                placeholder={`Contoh data yang di-paste:\nNo\tNama Lengkap\tUkuran\tJabatan\n1\tBudi Santoso\tXL\tKetua\n2\tSiti Aminah\tM\tSekretaris`}
                className="w-full rounded-xl border border-slate-300 p-3 text-xs font-mono focus:border-indigo-500 focus:outline-none"
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasteModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleProcessPasteData}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  Proses & Masukkan Data
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
