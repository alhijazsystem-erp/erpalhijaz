'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  Package,
  Layers,
  Camera,
  Sparkles,
  Scan,
  Search,
  Filter,
  Plus,
  Edit3,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Scissors,
  Tag,
  Building2,
  Boxes,
  DollarSign,
  ArrowDownUp,
  FileText,
  Copy,
  Check,
  RefreshCw,
  ShoppingBag,
  X,
  Ruler,
  SlidersHorizontal,
  CircleDot,
  RotateCcw,
  ChevronDown,
  Upload
} from 'lucide-react';
import { InventoryMaterialItem } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import { MockOrder } from '@/lib/mockData';
import { addInventoryItem, updateInventoryItem, deleteInventoryItem, recordStockMutation, clearAllInventory } from '@/actions/inventory';
import { PurchasingMaterialModal } from './PurchasingMaterialModal';

interface InventoryWarehouseViewProps {
  inventory: InventoryMaterialItem[];
  orders: MockOrder[];
  onOpenCatalogManager: () => void;
  onOpenReceiptOcr: () => void;
  onOpenFabricCalc: () => void;
  onOpenBarcodeScanner: (orderId?: string) => void;
  onViewSpk?: (order: MockOrder) => void;
  onRefreshData?: () => void;
}

export const InventoryWarehouseView: React.FC<InventoryWarehouseViewProps> = ({
  inventory,
  orders,
  onOpenCatalogManager,
  onOpenReceiptOcr,
  onOpenFabricCalc,
  onOpenBarcodeScanner,
  onViewSpk,
  onRefreshData,
}) => {
  // Internal State Data Gudang yang selalu tersinkronisasi real-time dengan server & rantai estafet
  const [currentInventory, setCurrentInventory] = useState<InventoryMaterialItem[]>(inventory || []);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncText, setLastSyncText] = useState<string>('');

  useEffect(() => {
    if (inventory && Array.isArray(inventory)) {
      const deletedOrderSet = new Set<string>();
      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('armey_deleted_order_ids');
          if (raw) {
            JSON.parse(raw).forEach((x: string) => {
              const c = String(x).toLowerCase().trim();
              if (c) {
                deletedOrderSet.add(c);
                deletedOrderSet.add(c.replace(/[^a-z0-9]/g, ''));
              }
            });
          }
        } catch {}
      }

      const activeSpkSet = new Set<string>();
      if (Array.isArray(orders) && orders.length > 0) {
        orders.forEach((o) => {
          if (o.id) {
            activeSpkSet.add(o.id.toLowerCase().trim());
            activeSpkSet.add(o.id.toLowerCase().trim().replace(/[^a-z0-9]/g, ''));
          }
          if (o.spkNumber) {
            activeSpkSet.add(o.spkNumber.toLowerCase().trim());
            activeSpkSet.add(o.spkNumber.toLowerCase().trim().replace(/[^a-z0-9]/g, ''));
          }
        });
      }

      const filtered = inventory.filter((item) => {
        const s = (item.spkNumber || '').toLowerCase().trim();
        const sNorm = s.replace(/[^a-z0-9]/g, '');
        const o = (item.orderId || '').toLowerCase().trim();
        const oNorm = o.replace(/[^a-z0-9]/g, '');

        if (s && (deletedOrderSet.has(s) || deletedOrderSet.has(sNorm))) return false;
        if (o && (deletedOrderSet.has(o) || deletedOrderSet.has(oNorm))) return false;

        const hasSpecificSpk = Boolean(
          (s && s !== '-' && s !== 'umum' && s !== 'stok umum') ||
          (o && o !== '-' && o !== 'umum')
        );
        if (activeSpkSet.size > 0 && hasSpecificSpk) {
          const isSpkActive = Boolean(s && (activeSpkSet.has(s) || activeSpkSet.has(sNorm)));
          const isOrderActive = Boolean(o && (activeSpkSet.has(o) || activeSpkSet.has(oNorm)));
          if (!isSpkActive && !isOrderActive) return false;
        }

        return true;
      });

      setCurrentInventory(filtered);
    }
  }, [inventory, orders]);

  const fetchFreshInventory = useCallback(async (shouldReconcile = false) => {
    setIsSyncing(true);
    try {
      const url = shouldReconcile ? `/api/inventory?reconcile=true&t=${Date.now()}` : `/api/inventory?t=${Date.now()}`;
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      const items = Array.isArray(data?.data) ? data.data : (Array.isArray(data?.inventory) ? data.inventory : []);
      if (items.length > 0 || data?.success) {
        const deletedOrderSet = new Set<string>();
        if (typeof window !== 'undefined') {
          try {
            const raw = localStorage.getItem('armey_deleted_order_ids');
            if (raw) {
              JSON.parse(raw).forEach((x: string) => {
                const c = String(x).toLowerCase().trim();
                if (c) {
                  deletedOrderSet.add(c);
                  deletedOrderSet.add(c.replace(/[^a-z0-9]/g, ''));
                }
              });
            }
          } catch {}
        }

        const activeSpkSet = new Set<string>();
        if (Array.isArray(orders) && orders.length > 0) {
          orders.forEach((o) => {
            if (o.id) {
              activeSpkSet.add(o.id.toLowerCase().trim());
              activeSpkSet.add(o.id.toLowerCase().trim().replace(/[^a-z0-9]/g, ''));
            }
            if (o.spkNumber) {
              activeSpkSet.add(o.spkNumber.toLowerCase().trim());
              activeSpkSet.add(o.spkNumber.toLowerCase().trim().replace(/[^a-z0-9]/g, ''));
            }
          });
        }

        const filtered = items.filter((item: any) => {
          const s = (item.spkNumber || '').toLowerCase().trim();
          const sNorm = s.replace(/[^a-z0-9]/g, '');
          const o = (item.orderId || '').toLowerCase().trim();
          const oNorm = o.replace(/[^a-z0-9]/g, '');

          if (s && (deletedOrderSet.has(s) || deletedOrderSet.has(sNorm))) return false;
          if (o && (deletedOrderSet.has(o) || deletedOrderSet.has(oNorm))) return false;

          const hasSpecificSpk = Boolean(
            (s && s !== '-' && s !== 'umum' && s !== 'stok umum') ||
            (o && o !== '-' && o !== 'umum')
          );
          if (activeSpkSet.size > 0 && hasSpecificSpk) {
            const isSpkActive = Boolean(s && (activeSpkSet.has(s) || activeSpkSet.has(sNorm)));
            const isOrderActive = Boolean(o && (activeSpkSet.has(o) || activeSpkSet.has(oNorm)));
            if (!isSpkActive && !isOrderActive) return false;
          }

          return true;
        });

        setCurrentInventory(filtered);
        const now = new Date();
        setLastSyncText(`${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`);
      }
    } catch (err) {
      console.warn('[InventoryWarehouseView] Gagal refresh inventory:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [orders]);

  useEffect(() => {
    fetchFreshInventory(true); // Pertama kali buka tab gudang: langsung rekonsiliasi rantai estafet
    const handleUpdate = () => fetchFreshInventory(false);
    window.addEventListener('armey_inventory_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('armey_inventory_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [fetchFreshInventory]);

  // State Filter & Pencarian
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [unitFilter, setUnitFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AVAILABLE' | 'LOW' | 'EMPTY'>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'ROLAN' | 'ECERAN'>('ALL');
  const [selectedMaterialFilter, setSelectedMaterialFilter] = useState<string | null>(null);
  const [isMaterialDropdownOpen, setIsMaterialDropdownOpen] = useState<boolean>(false);
  const [materialDropdownSearch, setMaterialDropdownSearch] = useState<string>('');
  const materialDropdownRef = useRef<HTMLDivElement>(null);

  // Tutup dropdown saat klik di luar area
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (materialDropdownRef.current && !materialDropdownRef.current.contains(event.target as Node)) {
        setIsMaterialDropdownOpen(false);
      }
    };
    if (isMaterialDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMaterialDropdownOpen]);

  // Modal States
  const [isPurchasingModalOpen, setIsPurchasingModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryMaterialItem | null>(null);
  const [copiedBarcode, setCopiedBarcode] = useState<string | null>(null);

  // Form State untuk Tambah / Edit Manual
  const [formData, setFormData] = useState<Partial<InventoryMaterialItem> & {
    createExpenseTransaction?: boolean;
    bankAccount?: 'BCA' | 'MANDIRI' | 'PETTY_CASH';
    customPurchaseType?: string;
  }>({
    name: '',
    category: 'Kain',
    unit: 'Meter',
    colorName: '',
    colorCode: 'Navy 24B',
    purchaseType: 'ROLAN',
    customPurchaseType: '',
    totalPurchasedQty: 10,
    unitCost: 38000,
    minStock: 5,
    supplierName: '',
    spkNumber: '',
    notes: '',
    receiptPhotoUrl: '',
    createExpenseTransaction: true,
    bankAccount: 'BCA',
  });

  const renderPurchaseTypeBadge = (purchaseType?: string) => {
    const p = (purchaseType || 'ECERAN').toUpperCase();
    if (p === 'ROLAN') {
      return (
        <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase border bg-teal-50 text-teal-800 border-teal-200">
          Rolan
        </span>
      );
    }
    if (p === 'ECERAN') {
      return (
        <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase border bg-indigo-50 text-indigo-800 border-indigo-200">
          Eceran
        </span>
      );
    }
    if (p === 'PACK') {
      return (
        <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase border bg-amber-50 text-amber-800 border-amber-200">
          Pack
        </span>
      );
    }
    if (p === 'BUNGKUS') {
      return (
        <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase border bg-sky-50 text-sky-800 border-sky-200">
          Bungkus
        </span>
      );
    }
    if (p === 'DUS') {
      return (
        <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase border bg-orange-50 text-orange-800 border-orange-200">
          Dus / Karton
        </span>
      );
    }
    if (p === 'GROSS') {
      return (
        <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase border bg-purple-50 text-purple-800 border-purple-200">
          Gross
        </span>
      );
    }
    if (p === 'LUSIN') {
      return (
        <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase border bg-emerald-50 text-emerald-800 border-emerald-200">
          Lusin
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase border bg-slate-100 text-slate-800 border-slate-200">
        {purchaseType}
      </span>
    );
  };

  // 1. KPI Calculations (Multi-Satuan Riil untuk Kain: Meter, Kg, Rol, Yard)
  const kpiStats = useMemo(() => {
    let totalItems = currentInventory.length;
    let totalAssetValue = 0;
    let fabricCount = 0;
    let accessoriesCount = 0;

    const fabricUnits: Record<string, number> = {
      Meter: 0,
      Kg: 0,
      Rol: 0,
      Yard: 0,
    };
    const otherFabricUnits: Record<string, number> = {};

    const accessoryBreakdown: Record<string, number> = {
      Kancing: 0,
      Resleting: 0,
      Benang: 0,
      Lainnya: 0,
    };

    currentInventory.forEach((item) => {
      const remaining = Number(item.remainingQty !== undefined ? item.remainingQty : item.stockQty || 0);
      const cost = Number(item.unitCost || 0);
      totalAssetValue += remaining * cost;

      const catLower = (item.category || '').toLowerCase();
      if (catLower.includes('kain') || catLower.includes('bahan')) {
        fabricCount++;
        const rawUnit = (item.unit || '').trim();
        const u = rawUnit.toLowerCase();

        if (u.startsWith('met') || u === 'm') {
          fabricUnits.Meter += remaining;
        } else if (u.startsWith('kg') || u.includes('kilo')) {
          fabricUnits.Kg += remaining;
        } else if (u.startsWith('rol')) {
          fabricUnits.Rol += remaining;
        } else if (u.startsWith('yar') || u === 'yd') {
          fabricUnits.Yard += remaining;
        } else {
          const capUnit = rawUnit ? rawUnit.charAt(0).toUpperCase() + rawUnit.slice(1) : 'Lainnya';
          otherFabricUnits[capUnit] = (otherFabricUnits[capUnit] || 0) + remaining;
        }
      } else {
        accessoriesCount++;
        if (catLower.includes('kancing')) {
          accessoryBreakdown.Kancing += remaining;
        } else if (catLower.includes('resleting') || catLower.includes('zipper')) {
          accessoryBreakdown.Resleting += remaining;
        } else if (catLower.includes('benang')) {
          accessoryBreakdown.Benang += remaining;
        } else {
          accessoryBreakdown.Lainnya += remaining;
        }
      }
    });

    const totalAccessoriesUnits = Object.values(accessoryBreakdown).reduce((a, b) => a + b, 0);

    return {
      totalItems,
      fabricCount,
      accessoriesCount,
      fabricUnits,
      otherFabricUnits,
      totalAccessoriesUnits,
      accessoryBreakdown,
      totalAssetValue,
    };
  }, [currentInventory]);

  // Satuan kain yang sedang aktif memiliki stok di gudang
  const activeFabricUnits = useMemo(() => {
    const list: { unit: string; qty: number }[] = [];
    Object.entries(kpiStats.fabricUnits).forEach(([unit, qty]) => {
      if (qty > 0) list.push({ unit, qty });
    });
    Object.entries(kpiStats.otherFabricUnits).forEach(([unit, qty]) => {
      if (qty > 0) list.push({ unit, qty });
    });
    return list;
  }, [kpiStats]);

  // 2. Daftar Bahan yang Tersedia (Stok > 0) untuk Quick Filter Chip
  const availableMaterialsList = useMemo(() => {
    const map = new Map<string, {
      name: string;
      category: string;
      colorName?: string;
      colorCode?: string;
      unit: string;
      totalRemaining: number;
      itemCount: number;
    }>();

    currentInventory.forEach((item) => {
      const remaining = Number(item.remainingQty !== undefined ? item.remainingQty : item.stockQty || 0);
      if (remaining > 0) {
        const key = item.name.trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            name: item.name.trim(),
            category: item.category,
            colorName: item.colorName,
            colorCode: item.colorCode,
            unit: item.unit,
            totalRemaining: remaining,
            itemCount: 1,
          });
        } else {
          const prev = map.get(key)!;
          prev.totalRemaining += remaining;
          prev.itemCount += 1;
        }
      }
    });

    return Array.from(map.values()).sort((a, b) => b.totalRemaining - a.totalRemaining);
  }, [currentInventory]);

  // Filter bahan di dalam dropdown pencarian
  const filteredAvailableMaterials = useMemo(() => {
    if (!materialDropdownSearch.trim()) return availableMaterialsList;
    const q = materialDropdownSearch.toLowerCase().trim();
    return availableMaterialsList.filter((m) => {
      return (
        m.name.toLowerCase().includes(q) ||
        (m.colorName && m.colorName.toLowerCase().includes(q)) ||
        (m.colorCode && m.colorCode.toLowerCase().includes(q)) ||
        m.unit.toLowerCase().includes(q) ||
        (m.category && m.category.toLowerCase().includes(q))
      );
    });
  }, [availableMaterialsList, materialDropdownSearch]);

  // 3. Hitung Item per Kategori untuk Badge Tab
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: currentInventory.length,
      Kain: 0,
      Aksesoris: 0,
      Kancing: 0,
      Resleting: 0,
      Benang: 0,
      CUTTING_REMAINDER: 0,
    };

    currentInventory.forEach((item) => {
      if (item.category && counts[item.category] !== undefined) {
        counts[item.category] += 1;
      }
      const rem = Number(item.remainingQty !== undefined ? item.remainingQty : item.stockQty || 0);
      if (item.usedQty && item.usedQty > 0 && rem > 0) {
        counts.CUTTING_REMAINDER += 1;
      }
    });

    return counts;
  }, [currentInventory]);

  // 4. Hitung Item per Satuan
  const unitCounts = useMemo(() => {
    let meter = 0;
    let kg = 0;
    let rol = 0;
    let yard = 0;
    let aksesoris = 0;

    currentInventory.forEach((item) => {
      const u = (item.unit || '').trim().toLowerCase();
      if (u.startsWith('met') || u === 'm') meter++;
      else if (u.startsWith('kg') || u.includes('kilo')) kg++;
      else if (u.startsWith('rol')) rol++;
      else if (u.startsWith('yar') || u === 'yd') yard++;
      else aksesoris++;
    });

    return {
      ALL: currentInventory.length,
      Meter: meter,
      Kg: kg,
      Rol: rol,
      Yard: yard,
      Aksesoris: aksesoris,
    };
  }, [currentInventory]);

  // 5. Filtered Inventory Data
  const filteredInventory = useMemo(() => {
    return currentInventory.filter((item) => {
      const remaining = Number(item.remainingQty !== undefined ? item.remainingQty : item.stockQty || 0);

      // Filter Kategori
      if (categoryFilter === 'CUTTING_REMAINDER') {
        if (!item.usedQty || item.usedQty <= 0 || remaining <= 0) return false;
      } else if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
        return false;
      }

      // Filter Satuan (Unit)
      if (unitFilter !== 'ALL') {
        const u = (item.unit || '').trim().toLowerCase();
        if (unitFilter === 'Meter' && !u.startsWith('met') && u !== 'm') return false;
        if (unitFilter === 'Kg' && !u.startsWith('kg') && !u.includes('kilo')) return false;
        if (unitFilter === 'Rol' && !u.startsWith('rol')) return false;
        if (unitFilter === 'Yard' && !u.startsWith('yar') && u !== 'yd') return false;
        if (unitFilter === 'Aksesoris' && (u.startsWith('met') || u.startsWith('kg') || u.startsWith('rol') || u.startsWith('yar'))) return false;
      }

      // Filter Quick Chip Bahan Tertentu
      if (selectedMaterialFilter) {
        if (item.name.trim().toLowerCase() !== selectedMaterialFilter.trim().toLowerCase()) {
          return false;
        }
      }

      // Filter Tipe Beli (Rolan vs Ecer)
      if (typeFilter !== 'ALL' && item.purchaseType !== typeFilter) {
        return false;
      }

      // Filter Status Stok
      if (statusFilter === 'EMPTY' && remaining > 0) return false;
      if (statusFilter === 'LOW' && (remaining === 0 || remaining > (item.minStock || 5))) return false;
      if (statusFilter === 'AVAILABLE' && remaining <= (item.minStock || 5)) return false;

      // Filter Pencarian
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          item.name.toLowerCase().includes(q) ||
          (item.colorCode && item.colorCode.toLowerCase().includes(q)) ||
          item.sku.toLowerCase().includes(q) ||
          item.barcode.toLowerCase().includes(q) ||
          (item.spkNumber && item.spkNumber.toLowerCase().includes(q)) ||
          (item.supplierName && item.supplierName.toLowerCase().includes(q)) ||
          (item.category && item.category.toLowerCase().includes(q));
        if (!match) return false;
      }

      return true;
    });
  }, [currentInventory, categoryFilter, unitFilter, selectedMaterialFilter, typeFilter, statusFilter, searchQuery]);

  // Copy Barcode ke Clipboard
  const handleCopyBarcode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedBarcode(code);
    setTimeout(() => setCopiedBarcode(null), 2000);
  };

  // Simpan Tambah / Edit
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      alert('Nama bahan baku harus diisi.');
      return;
    }

    try {
      let finalPurchaseType = formData.purchaseType || 'ROLAN';
      if (finalPurchaseType === 'CUSTOM' && formData.customPurchaseType?.trim()) {
        finalPurchaseType = formData.customPurchaseType.trim();
      }

      const payload = {
        ...formData,
        purchaseType: finalPurchaseType,
      };

      if (editingItem) {
        await updateInventoryItem(editingItem.id, payload);
        alert('Data bahan berhasil diperbarui.');
      } else {
        await addInventoryItem(payload);
        alert('Stok bahan baku baru berhasil ditambahkan ke gudang.');
      }

      await fetchFreshInventory(false);
      setIsAddModalOpen(false);
      setEditingItem(null);
      if (onRefreshData) onRefreshData();
    } catch (err: any) {
      alert(`Gagal menyimpan: ${err.message}`);
    }
  };

  // Upload Foto Nota pada Modal Tambah/Edit
  const handleFormReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((prev) => ({ ...prev, receiptPhotoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Hapus Item
  const handleDeleteItem = async (item: InventoryMaterialItem) => {
    if (confirm(`Yakin ingin menghapus ${item.name} (${item.sku}) dari gudang?`)) {
      await deleteInventoryItem(item.id);
      await fetchFreshInventory(false);
      if (onRefreshData) onRefreshData();
    }
  };

  // Quick Seed Bahan Standar (Jika Gudang Kosong)
  const handleSeedStandardMaterials = async () => {
    const defaultSeeds = [
      {
        name: 'Kain Cotton Combed 30s Hitam Reaktif',
        category: 'Kain',
        unit: 'Rol',
        colorCode: 'Hitam Reaktif 01',
        purchaseType: 'ROLAN' as const,
        totalPurchasedQty: 2,
        stockQty: 2,
        unitCost: 2850000,
        supplierName: 'Toko Bahan Otista Bandung',
        notes: 'Kain kaos standar distro premium',
      },
      {
        name: 'Kain Cotton Combed 24s Putih Netral',
        category: 'Kain',
        unit: 'Kg',
        colorCode: 'Putih Bersih (Bleaching)',
        purchaseType: 'ECERAN' as const,
        totalPurchasedQty: 25,
        stockQty: 25,
        unitCost: 115000,
        supplierName: 'Duniatex',
        notes: 'Kain eceran siap pakai',
      },
      {
        name: 'Kain American Drill 1919 Navy Blue',
        category: 'Kain',
        unit: 'Meter',
        colorCode: 'Navy 24B',
        purchaseType: 'ECERAN' as const,
        totalPurchasedQty: 45,
        stockQty: 45,
        unitCost: 38000,
        supplierName: 'Surabaya Tekstil',
        notes: 'Bahan kemeja PDH / PDL lapangan',
      },
      {
        name: 'Kancing Kemeja 4 Lubang 18L',
        category: 'Kancing',
        unit: 'Gross',
        colorCode: 'Hitam Mengkilap',
        purchaseType: 'ECERAN' as const,
        totalPurchasedQty: 10,
        stockQty: 10,
        unitCost: 22000,
        supplierName: 'Toko Aksesoris Bandung',
        notes: '1 Gross = 144 pcs kancing',
      },
      {
        name: 'Resleting Besi YKK No. 5 Gigi Logam',
        category: 'Resleting',
        unit: 'Pcs',
        colorCode: 'Antique Brass',
        purchaseType: 'ECERAN' as const,
        totalPurchasedQty: 150,
        stockQty: 150,
        unitCost: 8500,
        supplierName: 'YKK Distributor',
        notes: 'Resleting jaket & rompi premium',
      },
      {
        name: 'Benang Jahit Astra 5000 Yard Hitam',
        category: 'Benang',
        unit: 'Cones',
        colorCode: 'Hitam #99',
        purchaseType: 'ECERAN' as const,
        totalPurchasedQty: 24,
        stockQty: 24,
        unitCost: 17500,
        supplierName: 'Astra Thread Supplier',
        notes: 'Benang obras & jahit utama',
      },
    ];

    for (const seed of defaultSeeds) {
      await addInventoryItem(seed);
    }
    await fetchFreshInventory(false);
    alert('Master bahan baku & aksesoris standar AL HIJAZ GARMENT berhasil dimasukkan ke gudang.');
    if (onRefreshData) onRefreshData();
  };

  return (
    <div className="space-y-6 animate-in fade-in select-none">
      {/* 1. HEADER & ACTION TOOLBAR (PROFESSIONAL SAAS DESIGN) */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-teal-700 text-white shadow-md shadow-teal-700/20">
              <Boxes className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                  Divisi Logistik & Pergudangan
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-500 font-semibold">
                  AL HIJAZ ERP Material Management
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 mt-0.5">
                Gudang & Manajemen Stok Bahan Baku
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Kontrol stok bahan meteran, kiloan & rolan, kode warna kain, aksesoris serta sisa potong cutting real-time.
              </p>
            </div>
          </div>
        </div>

        {/* Toolbar Tombol Aksi */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsPurchasingModalOpen(true)}
            className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-700 via-emerald-700 to-teal-800 hover:from-teal-800 hover:to-emerald-900 text-white px-4 py-2.5 text-xs font-black shadow-md shadow-teal-700/20 active:scale-95 transition-all cursor-pointer"
            title="Catat belanja bahan & aksesoris langsung ke gudang (1 Form Terpadu)"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>+ Catat Belanja & Tambah Stok Bahan</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFormData({
                name: '',
                category: 'Kain',
                unit: 'Meter',
                colorCode: 'Navy 24B',
                purchaseType: 'ECERAN',
                totalPurchasedQty: 10,
                unitCost: 38000,
                minStock: 5,
                supplierName: '',
                notes: '',
              });
              setEditingItem(null);
              setIsAddModalOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-3.5 py-2.5 text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95"
            title="Tambah stok bahan baku baru secara manual"
          >
            <Plus className="h-4 w-4 text-teal-700" />
            <span>+ Tambah Manual</span>
          </button>

          <button
            type="button"
            onClick={onOpenReceiptOcr}
            className="flex items-center gap-1.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 px-3.5 py-2.5 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-2xs"
            title="AI Scan otomatis nota belanja fisik"
          >
            <Camera className="h-4 w-4 text-emerald-700" />
            <span>AI Scan Nota</span>
          </button>

          <button
            type="button"
            onClick={onOpenFabricCalc}
            className="flex items-center gap-1.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 px-3 py-2.5 text-xs font-bold transition-all cursor-pointer shadow-2xs"
            title="Kalkulator Kebutuhan Kain (Yield Calculator)"
          >
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span>Hitung Kain</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenBarcodeScanner()}
            className="flex items-center gap-1.5 rounded-2xl bg-slate-900 hover:bg-slate-800 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm cursor-pointer active:scale-95 transition-all"
            title="Scan Barcode Bahan Masuk / Ambil Cutting"
          >
            <Scan className="h-4 w-4 text-cyan-300" />
            <span>Scan Barcode</span>
          </button>

          <button
            type="button"
            onClick={onOpenCatalogManager}
            className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2.5 text-xs font-bold transition-all cursor-pointer shadow-2xs"
            title="Master Jenis Pakaian dan Katalog Kain"
          >
            <Layers className="h-4 w-4 text-slate-600" />
            <span className="hidden sm:inline">Katalog Bahan</span>
          </button>

          <button
            type="button"
            disabled={isSyncing}
            onClick={async () => {
              await fetchFreshInventory(true);
              if (onRefreshData) onRefreshData();
            }}
            className={`flex items-center gap-1.5 rounded-2xl border px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95 ${
              isSyncing
                ? 'bg-teal-100 text-teal-800 border-teal-300'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
            }`}
            title="Sinkronkan data bahan dari Rantai Estafet Purchasing & Cutting"
          >
            <RefreshCw className={`h-4 w-4 text-emerald-700 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Estafet'}</span>
            {lastSyncText && <span className="text-[10px] text-emerald-700/80 font-normal">({lastSyncText})</span>}
          </button>

          {currentInventory.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                if (confirm('Yakin ingin MENGOSONGKAN SELURUH DATA STOK GUDANG?\n\nSeluruh data bahan kain & aksesoris akan direset ke 0 agar siap dimulai pencatatan baru.')) {
                  await clearAllInventory();
                  await fetchFreshInventory(false);
                  if (onRefreshData) onRefreshData();
                }
              }}
              className="p-2.5 rounded-2xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all cursor-pointer"
              title="Reset Data Gudang (Mulai dari 0)"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 2. EMPAT KARTU KPI EXECUTIVE GUDANG (MULTI-SATUAN RIIL & AKURAT) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Varian Item */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Total Varian Item
            </span>
            <div className="p-2.5 rounded-2xl bg-teal-50 text-teal-700 border border-teal-100">
              <Boxes className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-3xl font-black text-slate-900 tracking-tight">
              {kpiStats.totalItems}{' '}
              <span className="text-xs font-bold text-slate-400">Varian</span>
            </h3>
            <p className="text-[11px] text-teal-800 font-semibold mt-1">
              {kpiStats.fabricCount} Bahan Kain • {kpiStats.accessoriesCount} Aksesoris
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-medium">
            <span>Katalog Master Terdaftar</span>
            <span className="font-bold text-slate-800">{currentInventory.length} SKU</span>
          </div>
        </div>

        {/* Card 2: Stok Kain Siap Potong (Multi-Satuan Riil: Meter, Kg, Rol, Yard) */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Stok Kain Siap Potong
            </span>
            <div className="p-2.5 rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-100">
              <Layers className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-2">
            {activeFabricUnits.length === 0 ? (
              <h3 className="text-3xl font-black text-slate-400">
                0 <span className="text-xs font-normal">Bahan</span>
              </h3>
            ) : (
              <div className="flex flex-wrap items-baseline gap-2">
                {activeFabricUnits.map((item, idx) => (
                  <span key={item.unit} className="text-2xl sm:text-3xl font-black text-indigo-950 tracking-tight font-mono">
                    {idx > 0 && <span className="text-slate-300 font-sans mr-2">•</span>}
                    {Math.round(item.qty * 10) / 10}{' '}
                    <span className="text-xs font-black text-indigo-600 font-sans">{item.unit}</span>
                  </span>
                ))}
              </div>
            )}
            <p className="text-[11px] text-indigo-700 font-semibold mt-1">
              {activeFabricUnits.length > 0 ? 'Siap digunakan di meja potong' : 'Belum ada kain tersedia'}
            </p>
          </div>

          {/* Rincian Sub-Badge Satuan Kain */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 flex-wrap">
            {[
              { label: 'Meter', val: kpiStats.fabricUnits.Meter },
              { label: 'Kg', val: kpiStats.fabricUnits.Kg },
              { label: 'Rol', val: kpiStats.fabricUnits.Rol },
              { label: 'Yard', val: kpiStats.fabricUnits.Yard },
            ].map((u) => (
              <button
                key={u.label}
                type="button"
                onClick={() => setUnitFilter(unitFilter === u.label ? 'ALL' : u.label)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                  unitFilter === u.label
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : u.val > 0
                      ? 'bg-indigo-50/80 text-indigo-800 border-indigo-200 hover:bg-indigo-100 font-extrabold'
                      : 'bg-slate-50 text-slate-400 border-slate-100 hover:bg-slate-100'
                }`}
                title={`Filter bahan bersatuan ${u.label}`}
              >
                {u.label}: <span className="font-mono">{u.val > 0 ? Math.round(u.val * 10) / 10 : 0}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Card 3: Stok Aksesoris & Pendukung */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Stok Aksesoris & Pendukung
            </span>
            <div className="p-2.5 rounded-2xl bg-amber-50 text-amber-700 border border-amber-100">
              <Tag className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-3xl font-black text-slate-900 tracking-tight font-mono">
              {kpiStats.totalAccessoriesUnits.toLocaleString('id-ID')}{' '}
              <span className="text-xs font-bold text-slate-400 font-sans">Unit</span>
            </h3>
            <p className="text-[11px] text-amber-800 font-semibold mt-1">
              Kancing, Resleting, Benang, Hangtag & Label
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-medium">
            <span>Kancing: <strong className="text-slate-800">{kpiStats.accessoryBreakdown.Kancing}</strong></span>
            <span>Resleting: <strong className="text-slate-800">{kpiStats.accessoryBreakdown.Resleting}</strong></span>
            <span>Benang: <strong className="text-slate-800">{kpiStats.accessoryBreakdown.Benang}</strong></span>
          </div>
        </div>

        {/* Card 4: Nilai Aset Gudang */}
        <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-950 to-teal-950 border border-slate-800 text-white shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-teal-300">
              Total Nilai Aset Gudang
            </span>
            <div className="p-2.5 rounded-2xl bg-white/10 text-emerald-400 border border-white/10">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono tracking-tight">
              {formatRupiah(kpiStats.totalAssetValue)}
            </h3>
            <p className="text-[11px] text-slate-400 font-medium mt-1">
              Berdasarkan HPP harga beli nota terakhir
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[10px] text-teal-200/80 font-medium">
            <span>Status Aset</span>
            <span className="font-bold text-emerald-300">100% Tersinkron Kas</span>
          </div>
        </div>
      </div>

      {/* 3. KATALOG BAHAN TERSEDIA DI GUDANG (SEARCHABLE DROPDOWN FILTER) */}
      {availableMaterialsList.length > 0 && (
        <div className="bg-white p-3.5 sm:p-4 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-800 border border-teal-200/70 shrink-0">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Filter Bahan yang Tersedia di Gudang
                </span>
                <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-extrabold font-mono">
                  {availableMaterialsList.length} Bahan
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Pilih dari dropdown atau ketik nama bahan untuk memfilter stok secara instan
              </p>
            </div>
          </div>

          {/* Searchable Dropdown Combobox Container */}
          <div className="relative w-full md:w-[440px]" ref={materialDropdownRef}>
            <div className="flex items-center gap-1.5">
              {/* Trigger Input / Combobox */}
              <div
                onClick={() => setIsMaterialDropdownOpen((prev) => !prev)}
                className={`relative flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border-2 transition-all cursor-pointer bg-white shadow-2xs ${
                  isMaterialDropdownOpen
                    ? 'border-teal-600 ring-2 ring-teal-100'
                    : selectedMaterialFilter
                    ? 'border-teal-500 bg-teal-50/30'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Search className={`h-4 w-4 shrink-0 ${selectedMaterialFilter ? 'text-teal-700' : 'text-slate-400'}`} />
                
                {selectedMaterialFilter ? (
                  <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="text-xs font-black text-slate-900 truncate">
                        {selectedMaterialFilter}
                      </span>
                      {(() => {
                        const activeMat = availableMaterialsList.find(
                          (m) => m.name.toLowerCase() === selectedMaterialFilter.toLowerCase()
                        );
                        if (!activeMat) return null;
                        return (
                          <div className="flex items-center gap-1 shrink-0">
                            {activeMat.colorCode && (
                              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                                {activeMat.colorCode}
                              </span>
                            )}
                            <span className="px-1.5 py-0.5 rounded bg-teal-100 text-teal-900 font-mono text-[10px] font-extrabold">
                              {Math.round(activeMat.totalRemaining * 10) / 10} {activeMat.unit}
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                ) : (
                  <span className="flex-1 text-xs font-semibold text-slate-500 truncate">
                    Semua Bahan ({availableMaterialsList.length} jenis tersedia)
                  </span>
                )}

                <div className="flex items-center gap-1 shrink-0">
                  {selectedMaterialFilter && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMaterialFilter(null);
                        setMaterialDropdownSearch('');
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Reset filter bahan"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${isMaterialDropdownOpen ? 'rotate-180 text-teal-700' : ''}`} />
                </div>
              </div>
            </div>

            {/* Dropdown Menu Popover */}
            {isMaterialDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
                {/* Search Input Field di dalam Dropdown */}
                <div className="p-2.5 border-b border-slate-100 bg-slate-50/70">
                  <div className="relative flex items-center">
                    <Search className="absolute left-3 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      autoFocus
                      value={materialDropdownSearch}
                      onChange={(e) => setMaterialDropdownSearch(e.target.value)}
                      placeholder="Ketik cari nama bahan, warna, satuan..."
                      className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-7 py-2 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 shadow-2xs"
                    />
                    {materialDropdownSearch && (
                      <button
                        type="button"
                        onClick={() => setMaterialDropdownSearch('')}
                        className="absolute right-2.5 p-0.5 rounded text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Items List */}
                <div className="max-h-64 overflow-y-auto p-1.5 space-y-1">
                  {/* Pilihan: Semua Bahan */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMaterialFilter(null);
                      setIsMaterialDropdownOpen(false);
                      setMaterialDropdownSearch('');
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-bold transition-colors cursor-pointer ${
                      selectedMaterialFilter === null
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${selectedMaterialFilter === null ? 'bg-teal-300' : 'bg-slate-400'}`} />
                      <span>Semua Bahan (Tampilkan Semua Stok)</span>
                    </div>
                    <span className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-full ${
                      selectedMaterialFilter === null ? 'bg-slate-800 text-teal-300' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {availableMaterialsList.length} Bahan
                    </span>
                  </button>

                  {/* List Hasil Filter */}
                  {filteredAvailableMaterials.length > 0 ? (
                    filteredAvailableMaterials.map((mat) => {
                      const isSelected = selectedMaterialFilter?.toLowerCase() === mat.name.toLowerCase();
                      return (
                        <button
                          key={`${mat.name}-${mat.colorCode || 'none'}`}
                          type="button"
                          onClick={() => {
                            setSelectedMaterialFilter(mat.name);
                            setIsMaterialDropdownOpen(false);
                            setMaterialDropdownSearch('');
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-bold transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-teal-700 text-white shadow-2xs ring-1 ring-teal-400/50'
                              : 'hover:bg-teal-50/70 text-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 pr-2">
                            <div className={`h-2.5 w-2.5 rounded-full shrink-0 ${isSelected ? 'bg-teal-300' : 'bg-teal-600'}`} />
                            <span className="truncate font-extrabold">{mat.name}</span>
                            {mat.colorName && (
                              <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold shrink-0 ${
                                isSelected ? 'bg-white/30 text-white' : 'bg-slate-200 text-slate-800'
                              }`}>
                                {mat.colorName}
                              </span>
                            )}
                            {mat.colorCode && (
                              <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold shrink-0 ${
                                isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {mat.colorCode}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-black ${
                              isSelected ? 'bg-white text-teal-900' : 'bg-teal-50 text-teal-800 border border-teal-200'
                            }`}>
                              {Math.round(mat.totalRemaining * 10) / 10} {mat.unit}
                            </span>
                            {isSelected && <Check className="h-3.5 w-3.5 text-white" />}
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-400">
                      Tidak ada bahan yang cocok dengan kata kunci &quot;{materialDropdownSearch}&quot;
                    </div>
                  )}
                </div>

                {/* Footer dropdown */}
                <div className="p-2 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <span>Ditemukan {filteredAvailableMaterials.length} dari {availableMaterialsList.length} bahan</span>
                  {selectedMaterialFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMaterialFilter(null);
                        setIsMaterialDropdownOpen(false);
                        setMaterialDropdownSearch('');
                      }}
                      className="text-rose-600 font-bold hover:underline cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. TOOLBAR FILTER KATEGORI, SATUAN & PENCARIAN */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Tab Kategori */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            {[
              { id: 'ALL', label: 'Semua Kategori', icon: Boxes, count: categoryCounts.ALL },
              { id: 'Kain', label: 'Kain Bahan', icon: Layers, count: categoryCounts.Kain },
              { id: 'Aksesoris', label: 'Aksesoris', icon: Tag, count: categoryCounts.Aksesoris },
              { id: 'Kancing', label: 'Kancing', icon: CircleDot, count: categoryCounts.Kancing },
              { id: 'Resleting', label: 'Resleting', icon: SlidersHorizontal, count: categoryCounts.Resleting },
              { id: 'Benang', label: 'Benang', icon: Ruler, count: categoryCounts.Benang },
              { id: 'CUTTING_REMAINDER', label: 'Sisa Cutting', icon: Scissors, count: categoryCounts.CUTTING_REMAINDER },
            ].map((tab) => {
              const TabIcon = tab.icon;
              const isActive = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                  }`}
                >
                  <TabIcon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative min-w-[280px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama bahan, kode warna, SKU, supplier..."
              className="w-full pl-10 pr-9 py-2 text-xs rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Secondary Filter: Filter Satuan, Tipe Rol/Ecer & Status Stok */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
          {/* Filter Satuan Bahan */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Ruler className="h-3 w-3" />
              Satuan:
            </span>
            <div className="flex items-center gap-1">
              {[
                { id: 'ALL', label: 'Semua', count: unitCounts.ALL },
                { id: 'Meter', label: 'Meter', count: unitCounts.Meter },
                { id: 'Kg', label: 'Kg', count: unitCounts.Kg },
                { id: 'Rol', label: 'Rol', count: unitCounts.Rol },
                { id: 'Yard', label: 'Yard', count: unitCounts.Yard },
                { id: 'Aksesoris', label: 'Aksesoris/Pcs', count: unitCounts.Aksesoris },
              ].map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setUnitFilter(u.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    unitFilter === u.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span>{u.label}</span>
                  {u.count > 0 && (
                    <span className={`ml-1 text-[10px] font-mono ${unitFilter === u.id ? 'text-indigo-200' : 'text-slate-400'}`}>
                      ({u.count})
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            {/* Filter Tipe Rolan vs Ecer */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Tipe Beli:
              </span>
              <div className="flex items-center gap-1">
                {(['ALL', 'ROLAN', 'ECERAN'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                      typeFilter === t
                        ? 'bg-teal-700 text-white border-teal-700 shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {t === 'ALL' ? 'Semua Tipe' : t === 'ROLAN' ? 'Rolan' : 'Eceran'}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter Status Stok */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Status:
              </span>
              <div className="flex items-center gap-1">
                {[
                  { id: 'ALL', label: 'Semua' },
                  { id: 'AVAILABLE', label: 'Ada Stok', dot: 'bg-emerald-500' },
                  { id: 'LOW', label: 'Menipis', dot: 'bg-amber-500' },
                  { id: 'EMPTY', label: 'Habis', dot: 'bg-rose-500' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStatusFilter(s.id as any)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                      statusFilter === s.id
                        ? 'bg-slate-800 text-white border-slate-800 shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {s.dot && <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />}
                    <span>{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. TABEL DATA GUDANG BAHAN BAKU (HIGH-CONTRAST PROFESSIONAL TABLE) */}
      <div className="rounded-3xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-h-[620px] scrollbar-thin">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-20 shadow-sm">
              <tr className="sticky top-0 z-20 bg-slate-900 text-white font-extrabold border-b-2 border-teal-500 text-[10px] uppercase tracking-wider select-none">
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 w-36 border-r border-slate-800">
                  SKU & Barcode
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 min-w-[220px] border-r border-slate-800">
                  Nama Bahan Baku
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 w-28 border-r border-slate-800">
                  Warna
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 w-32 border-r border-slate-800">
                  Kode Warna
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 w-28 text-center border-r border-slate-800">
                  Tipe Beli
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 w-28 text-center border-r border-slate-800">
                  Total Masuk
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 w-32 text-right border-r border-slate-800">
                  Harga Beli / Satuan
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 w-28 text-center border-r border-slate-800">
                  Terpakai (Cut)
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 w-36 text-center border-r border-slate-800">
                  Sisa Bahan Gudang
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 w-36 border-r border-slate-800">
                  Alokasi SPK
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 w-28 text-center border-r border-slate-800">
                  Status Stok
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3.5 w-20 text-center">
                  Aksi
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center text-slate-400 bg-white">
                    <Package className="h-12 w-12 mx-auto mb-2 text-slate-300 opacity-60" />
                    <p className="font-black text-slate-700 text-sm">
                      {currentInventory.length === 0 ? 'Gudang Bahan Baku Masih Kosong' : 'Tidak Ada Bahan yang Cocok dengan Filter'}
                    </p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                      {currentInventory.length === 0
                        ? 'Setiap pembelian bahan oleh Tim Purchasing akan otomatis masuk ke tabel ini dan sisa potong di meja cutting akan terhitung secara real-time.'
                        : 'Coba ubah kata kunci pencarian atau ubah filter kategori, satuan, dan bahan.'}
                    </p>
                    {currentInventory.length === 0 && (
                      <div className="flex items-center justify-center gap-3 mt-4">
                        <button
                          type="button"
                          onClick={() => setIsPurchasingModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-md cursor-pointer"
                        >
                          <ShoppingBag className="h-4 w-4" />
                          <span>+ Catat Belanja & Tambah Stok Bahan</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSeedStandardMaterials}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-200 cursor-pointer"
                        >
                          <Sparkles className="h-4 w-4 text-amber-500" />
                          <span>Isi Master Bahan Baku Standar</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filteredInventory.map((item) => {
                  const purchased = Number(item.totalPurchasedQty || item.stockQty || 0);
                  const used = Number(item.usedQty || 0);
                  const remaining = Number(item.remainingQty !== undefined ? item.remainingQty : item.stockQty || 0);
                  const isLow = remaining > 0 && remaining <= (item.minStock || 5);
                  const isEmpty = remaining <= 0;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/90 transition-colors">
                      {/* 1. SKU & Barcode */}
                      <td className="p-3.5 font-mono border-r border-slate-100">
                        <span className="font-bold text-slate-900 block text-xs">{item.sku}</span>
                        <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1">
                          <Scan className="h-3 w-3 text-slate-400 shrink-0" />
                          <span>{item.barcode}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyBarcode(item.barcode)}
                            className="p-0.5 rounded hover:bg-slate-200 text-slate-500 cursor-pointer ml-0.5"
                            title="Salin Barcode"
                          >
                            {copiedBarcode === item.barcode ? (
                              <Check className="h-2.5 w-2.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-2.5 w-2.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* 2. Nama Bahan Baku + Kategori */}
                      <td className="p-3.5 border-r border-slate-100">
                        <div>
                          <span className="font-extrabold text-slate-900 block text-xs leading-snug">
                            {item.name}
                          </span>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-700 border border-slate-200 uppercase">
                              {item.category}
                            </span>
                            {item.supplierName && (
                              <span className="text-[10px] text-slate-400">
                                via <strong className="text-slate-600 font-semibold">{item.supplierName}</strong>
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 3. Warna (Nama Warna) */}
                      <td className="p-3.5 border-r border-slate-100 font-bold text-xs text-slate-800">
                        {item.colorName ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 text-slate-900 border border-slate-200 text-xs font-bold">
                            <span className="h-2 w-2 rounded-full bg-slate-700 shrink-0" />
                            <span>{item.colorName}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono text-xs">-</span>
                        )}
                      </td>

                      {/* 4. Kode Warna (Kode Toko) */}
                      <td className="p-3.5 border-r border-slate-100 font-semibold text-xs">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-teal-50/70 text-teal-900 border border-teal-200/80 text-[11px] font-bold">
                          <span className="h-2.5 w-2.5 rounded-full bg-teal-600 shrink-0 shadow-2xs" />
                          <span>{item.colorCode || '-'}</span>
                        </span>
                      </td>

                      {/* 5. Tipe Beli */}
                      <td className="p-3.5 text-center border-r border-slate-100">
                        {renderPurchaseTypeBadge(item.purchaseType)}
                      </td>

                      {/* 5. Total Masuk (Beli) */}
                      <td className="p-3.5 text-center font-bold border-r border-slate-100 text-xs">
                        <span className="text-slate-900 font-mono font-black text-sm">{purchased}</span>{' '}
                        <span className="text-[10px] text-slate-500 font-bold">{item.unit}</span>
                      </td>

                      {/* 6. Harga Beli / Satuan */}
                      <td className="p-3.5 text-right font-mono font-bold text-slate-700 border-r border-slate-100 text-xs">
                        <span className="text-slate-900 font-black">{formatRupiah(item.unitCost || 0)}</span>
                        <span className="block text-[10px] text-slate-400 font-sans">per {item.unit}</span>
                      </td>

                      {/* 7. Terpakai (Cutting) */}
                      <td className="p-3.5 text-center border-r border-slate-100">
                        {used > 0 ? (
                          <span className="inline-block px-2.5 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 font-mono font-black text-xs">
                            {used} {item.unit}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-mono text-xs">-</span>
                        )}
                      </td>

                      {/* 8. Sisa Bahan di Gudang */}
                      <td className="p-3.5 text-center border-r border-slate-100">
                        <div className="inline-flex flex-col items-center">
                          <span className={`px-3 py-1 rounded-xl text-xs font-black font-mono border ${
                            isEmpty
                              ? 'bg-slate-100 text-slate-400 border-slate-200'
                              : isLow
                                ? 'bg-amber-50 text-amber-900 border-amber-300 ring-2 ring-amber-400/20'
                                : 'bg-emerald-50 text-emerald-900 border-emerald-300 ring-2 ring-emerald-400/20'
                          }`}>
                            {remaining} <span className="font-sans text-[10px] font-bold">{item.unit}</span>
                          </span>
                          {item.notes && item.notes.includes('Sisa') && (
                            <span className="text-[9px] text-slate-500 font-medium truncate max-w-[130px] mt-1" title={item.notes}>
                              {(() => {
                                const match = item.notes.match(/Sisa\s+[^|]+/i);
                                return match ? match[0].trim() : item.notes;
                              })()}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 9. Alokasi SPK */}
                      <td className="p-3.5 border-r border-slate-100">
                        {item.spkNumber ? (
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-mono font-black text-[10px]">
                              {item.spkNumber}
                            </span>
                            {onViewSpk && (
                              <button
                                type="button"
                                onClick={() => {
                                  const ord = orders.find((o) => o.spkNumber === item.spkNumber || o.id === item.orderId);
                                  if (ord) onViewSpk(ord);
                                }}
                                className="text-[10px] text-indigo-600 hover:underline font-bold cursor-pointer"
                              >
                                SPK
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-100">
                            Stok Umum Gudang
                          </span>
                        )}
                      </td>

                      {/* 10. Status Stok */}
                      <td className="p-3.5 text-center border-r border-slate-100">
                        {isEmpty ? (
                          <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-600 font-bold text-[10px] border border-slate-200">
                            Habis Terpakai
                          </span>
                        ) : isLow ? (
                          <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 font-bold text-[10px] border border-amber-200 flex items-center justify-center gap-1">
                            <AlertTriangle className="h-3 w-3 text-amber-700" />
                            Menipis ({remaining})
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-900 font-bold text-[10px] border border-emerald-200">
                            ✓ Ada Stok
                          </span>
                        )}
                      </td>

                      {/* 11. Aksi */}
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItem(item);
                              setFormData({
                                name: item.name,
                                category: item.category,
                                unit: item.unit,
                                colorName: item.colorName || '',
                                colorCode: item.colorCode || '',
                                purchaseType: item.purchaseType || 'ROLAN',
                                customPurchaseType: !['ROLAN', 'ECERAN', 'PACK', 'BUNGKUS', 'DUS', 'GROSS', 'LUSIN'].includes((item.purchaseType || '').toUpperCase()) ? item.purchaseType : '',
                                totalPurchasedQty: item.totalPurchasedQty || item.stockQty,
                                unitCost: item.unitCost,
                                minStock: item.minStock || 5,
                                supplierName: item.supplierName || '',
                                spkNumber: item.spkNumber || '',
                                notes: item.notes || '',
                                receiptPhotoUrl: item.receiptPhotoUrl || '',
                                createExpenseTransaction: false,
                                bankAccount: 'BCA',
                              });
                              setIsAddModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            title="Edit Data Bahan"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Hapus Item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: PURCHASING BELANJA BAHAN MODAL (UNIFIED BATCH BELANJA GUDANG) */}
      {isPurchasingModalOpen && (
        <PurchasingMaterialModal
          isOpen={isPurchasingModalOpen}
          onClose={() => setIsPurchasingModalOpen(false)}
          order={orders.find((o) => ['WAITING_APPROVAL', 'WAITING_PURCHASING'].includes(o.productionStatus)) || orders[0] || null}
          orders={orders}
          onSuccess={() => {
            if (onRefreshData) onRefreshData();
          }}
        />
      )}

      {/* MODAL 2: TAMBAH / EDIT STOK MANUAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs animate-in fade-in select-none">
          <div className="relative w-full max-w-lg max-h-[92vh] rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 to-indigo-950 px-6 py-4 text-white shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-white/20">
                  <Package className="h-5 w-5 text-cyan-300" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    {editingItem ? 'Edit Data Bahan Baku' : 'Tambah Stok Bahan Manual'}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Input kain rolan, meteran, kiloan, benang atau aksesoris ke gudang
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingItem(null);
                }}
                className="p-1.5 rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="p-6 space-y-4 text-xs overflow-y-auto flex-1">
              {/* Alokasi SPK */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Alokasi SPK / Penggunaan</label>
                <select
                  value={formData.spkNumber || ''}
                  onChange={(e) => {
                    const spk = e.target.value;
                    const ord = orders.find((o) => o.spkNumber === spk || o.id === spk);
                    setFormData({
                      ...formData,
                      spkNumber: spk || undefined,
                      orderId: ord ? ord.id : undefined,
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 bg-white focus:outline-none cursor-pointer"
                >
                  <option value="">Stok Umum Gudang (Tanpa SPK / Bebas)</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.spkNumber || o.id}>
                      {o.spkNumber || o.id} - {o.customerName} ({o.productType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Bahan / Aksesoris *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Misal: Kain American Drill 1919 Navy Blue"
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold focus:outline-none cursor-pointer"
                  >
                    <option value="Kain">Kain (Bahan)</option>
                    <option value="Aksesoris">Aksesoris</option>
                    <option value="Benang">Benang</option>
                    <option value="Kancing">Kancing</option>
                    <option value="Resleting">Resleting</option>
                    <option value="Rib">Rib</option>
                    <option value="Packaging">Packaging</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Satuan</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold text-center focus:outline-none cursor-pointer"
                  >
                    <option value="Meter">Meter</option>
                    <option value="Kg">Kg</option>
                    <option value="Rol">Rol</option>
                    <option value="Yard">Yard</option>
                    <option value="Pcs">Pcs</option>
                    <option value="Lusin">Lusin</option>
                    <option value="Gross">Gross</option>
                    <option value="Cones">Cones</option>
                    <option value="Pack">Pack</option>
                    <option value="Bungkus">Bungkus</option>
                    <option value="Dus">Dus</option>
                  </select>
                </div>
              </div>

              {/* Warna dan Kode Warna */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Warna (Nama Warna)</label>
                  <input
                    type="text"
                    value={formData.colorName || ''}
                    onChange={(e) => setFormData({ ...formData, colorName: e.target.value })}
                    placeholder="Misal: Abu Tua / Hitam / Navy"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kode Warna (Kode Toko)</label>
                  <input
                    type="text"
                    value={formData.colorCode || ''}
                    onChange={(e) => setFormData({ ...formData, colorCode: e.target.value })}
                    placeholder="Misal: Navy 24B / Reaktif 01"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold focus:outline-none"
                  />
                </div>
              </div>

              {/* Tipe Beli dan Jumlah */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipe Beli</label>
                  <select
                    value={['ROLAN', 'ECERAN', 'PACK', 'BUNGKUS', 'DUS', 'GROSS', 'LUSIN'].includes((formData.purchaseType || '').toUpperCase()) ? formData.purchaseType?.toUpperCase() : 'CUSTOM'}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'CUSTOM') {
                        setFormData({ ...formData, purchaseType: 'CUSTOM' });
                      } else {
                        setFormData({ ...formData, purchaseType: val as any, customPurchaseType: '' });
                      }
                    }}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold focus:outline-none cursor-pointer"
                  >
                    <option value="ROLAN">Rolan Utuh</option>
                    <option value="ECERAN">Eceran (Meter/Kg)</option>
                    <option value="PACK">Pack</option>
                    <option value="BUNGKUS">Bungkus</option>
                    <option value="DUS">Dus / Karton</option>
                    <option value="GROSS">Gross</option>
                    <option value="LUSIN">Lusin</option>
                    <option value="CUSTOM">Opsi Sendiri...</option>
                  </select>
                  {(!['ROLAN', 'ECERAN', 'PACK', 'BUNGKUS', 'DUS', 'GROSS', 'LUSIN'].includes((formData.purchaseType || '').toUpperCase()) || formData.purchaseType === 'CUSTOM') && (
                    <input
                      type="text"
                      value={formData.customPurchaseType || (formData.purchaseType !== 'CUSTOM' ? formData.purchaseType : '')}
                      onChange={(e) => setFormData({ ...formData, purchaseType: 'CUSTOM', customPurchaseType: e.target.value })}
                      placeholder="Ketik tipe beli sendiri..."
                      className="w-full mt-1.5 p-2 rounded-xl border border-slate-300 font-semibold text-xs"
                    />
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jumlah</label>
                  <input
                    type="number"
                    min="0.1"
                    step="any"
                    required
                    value={formData.totalPurchasedQty}
                    onChange={(e) => setFormData({ ...formData, totalPurchasedQty: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-black text-center focus:outline-none"
                  />
                </div>
              </div>

              {/* Harga Beli Satuan & Nama Toko Supplier */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Harga Beli / Satuan (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.unitCost}
                    onChange={(e) => setFormData({ ...formData, unitCost: Number(e.target.value) })}
                    placeholder="0"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Toko Supplier</label>
                  <input
                    type="text"
                    value={formData.supplierName}
                    onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                    placeholder="Nama toko kain..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold focus:outline-none"
                  />
                </div>
              </div>

              {/* Total Belanja Info */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-600">Total Nilai Pembelian:</span>
                <span className="font-black text-slate-900 font-mono text-sm">
                  {formatRupiah((Number(formData.totalPurchasedQty) || 0) * (Number(formData.unitCost) || 0))}
                </span>
              </div>

              {/* Upload Bukti Nota Belanja */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-teal-700" />
                    <span>Upload Bukti Nota Belanja (Opsional)</span>
                  </label>
                  {formData.receiptPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, receiptPhotoUrl: '' })}
                      className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {formData.receiptPhotoUrl && (
                    <div className="w-14 h-14 rounded-lg overflow-hidden border border-teal-500 shrink-0">
                      <img src={formData.receiptPhotoUrl} alt="Nota" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <label className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer text-[11px] flex items-center gap-1">
                      <Upload className="h-3 w-3" />
                      <span>Pilih File</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleFormReceiptUpload}
                      />
                    </label>
                    <label className="px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-200 hover:bg-teal-100 font-bold text-teal-800 cursor-pointer text-[11px] flex items-center gap-1">
                      <Camera className="h-3 w-3" />
                      <span>Kamera</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={handleFormReceiptUpload}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Catat Pengeluaran ke Buku Kas Keuangan (Hanya jika tambah baru) */}
              {!editingItem && (
                <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.createExpenseTransaction}
                      onChange={(e) => setFormData({ ...formData, createExpenseTransaction: e.target.checked })}
                      className="h-4 w-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                    />
                    <span className="font-bold text-slate-800">
                      Catat Pengeluaran ke Buku Kas Keuangan (Cash Flow)
                    </span>
                  </label>

                  {formData.createExpenseTransaction && (
                    <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                      <span className="text-[10px] text-slate-500 font-bold">Rekening:</span>
                      {(['BCA', 'MANDIRI', 'PETTY_CASH'] as const).map((acc) => (
                        <button
                          key={acc}
                          type="button"
                          onClick={() => setFormData({ ...formData, bankAccount: acc })}
                          className={`px-2 py-0.5 rounded text-[10px] font-black border transition-all cursor-pointer ${
                            formData.bankAccount === acc
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {acc === 'PETTY_CASH' ? 'Petty Cash' : acc}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Catatan Tambahan</label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Lokasi rak penyimpanan atau detail bahan..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingItem(null);
                  }}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-black shadow-md cursor-pointer"
                >
                  {editingItem ? 'Simpan Perubahan' : 'Tambahkan ke Gudang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
