'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Users,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  MapPin,
  ExternalLink,
  Phone,
  Camera,
  ShoppingBag,
  CreditCard,
  Search,
  Package,
  Tag,
  AlertTriangle,
  CheckCircle2,
  X,
  Star,
} from 'lucide-react';
import {
  BUYER_ORDER_CATEGORY_OPTIONS,
  BUYER_PAYMENT_SYSTEM_LABELS,
  BuyerOrderCategory,
  BuyerPaymentSystem,
  CommercialBrandMaster,
  CommercialBuyerProfile,
  CommercialSupplierProfile,
  computeArStatus,
  computeArSummary,
  createInitialArMonitoringItems,
  createInitialBrandMasters,
  createInitialBuyerProfiles,
  createInitialSupplierProfiles,
  CustomerArMonitoringItem,
} from '@/lib/commercialMasterTypes';
import { formatRupiah } from '@/lib/utils';

interface CommercialMasterDatabaseViewProps {
  buyerProfiles?: CommercialBuyerProfile[];
  brandMasters?: CommercialBrandMaster[];
  supplierProfiles?: CommercialSupplierProfile[];
  arMonitoringItems?: CustomerArMonitoringItem[];
  isSaving?: boolean;
  initialSubTab?: 'buyer' | 'brand' | 'supplier' | 'ar_monitoring';
  onSaveMaster: (
    nextBuyers: CommercialBuyerProfile[],
    nextSuppliers: CommercialSupplierProfile[],
    notice?: string,
    nextBrands?: CommercialBrandMaster[],
    nextAr?: CustomerArMonitoringItem[]
  ) => void;
}

async function compressImg(file: File, maxDim = 650, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const r = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * r);
          h = Math.round(h * r);
        }
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Gagal membaca gambar'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Gagal memuat file'));
    reader.readAsDataURL(file);
  });
}

export const CommercialMasterDatabaseView: React.FC<CommercialMasterDatabaseViewProps> = ({
  buyerProfiles,
  brandMasters,
  supplierProfiles,
  arMonitoringItems,
  isSaving = false,
  initialSubTab = 'buyer',
  onSaveMaster,
}) => {
  const [subTab, setSubTab] = useState<'buyer' | 'brand' | 'supplier' | 'ar_monitoring'>(initialSubTab);
  const [buyers, setBuyers] = useState<CommercialBuyerProfile[]>(() =>
    buyerProfiles && buyerProfiles.length > 0 ? buyerProfiles : createInitialBuyerProfiles()
  );
  const [brands, setBrands] = useState<CommercialBrandMaster[]>(() =>
    brandMasters && brandMasters.length > 0 ? brandMasters : createInitialBrandMasters()
  );
  const [suppliers, setSuppliers] = useState<CommercialSupplierProfile[]>(() =>
    supplierProfiles && supplierProfiles.length > 0 ? supplierProfiles : createInitialSupplierProfiles()
  );
  const [arItems, setArItems] = useState<CustomerArMonitoringItem[]>(() =>
    arMonitoringItems && arMonitoringItems.length > 0 ? arMonitoringItems : createInitialArMonitoringItems()
  );
  const [selectedBuyerId, setSelectedBuyerId] = useState<string>(buyers[0]?.id || '');
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(suppliers[0]?.id || '');
  const [search, setSearch] = useState('');
  const [buyerPriorityFilter, setBuyerPriorityFilter] = useState<'ALL' | 'PRIORITY' | 'REGULAR'>('ALL');
  const [arStatusFilter, setArStatusFilter] = useState<'ALL' | 'PAID' | 'OVERDUE' | 'PARTIAL' | 'NOT_YET_DUE'>('ALL');
  const [isBuyerModalOpen, setIsBuyerModalOpen] = useState(false);
  const [newBrandInput, setNewBrandInput] = useState('');
  const [dirty, setDirty] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  useEffect(() => {
    if (buyerProfiles && buyerProfiles.length > 0) {
      setBuyers(buyerProfiles);
    }
    if (brandMasters && brandMasters.length > 0) {
      setBrands(brandMasters);
    }
    if (supplierProfiles && supplierProfiles.length > 0) {
      setSuppliers(supplierProfiles);
    }
    if (arMonitoringItems && arMonitoringItems.length > 0) {
      setArItems(arMonitoringItems);
    }
    setDirty(false);
  }, [buyerProfiles, brandMasters, supplierProfiles, arMonitoringItems]);

  const activeBuyer = useMemo(
    () => buyers.find((b) => b.id === selectedBuyerId) || buyers[0] || null,
    [buyers, selectedBuyerId]
  );

  const activeSupplier = useMemo(
    () => suppliers.find((s) => s.id === selectedSupplierId) || suppliers[0] || null,
    [suppliers, selectedSupplierId]
  );

  const handleSaveAll = (notice?: string) => {
    onSaveMaster(
      buyers,
      suppliers,
      notice || 'Master Data Buyer, Brand, Supplier & AR tersimpan ke database',
      brands,
      arItems
    );
    setDirty(false);
  };

  const arSummary = useMemo(() => computeArSummary(arItems), [arItems]);

  const handleAddBrandMaster = () => {
    const seq = String(brands.length + 1).padStart(2, '0');
    const created: CommercialBrandMaster = {
      id: `brd-${Date.now()}`,
      brandCode: `BRD-NEW-${seq}`,
      brandName: `Brand Baru ${seq}`,
      buyerId: buyers[0]?.id || '',
      buyerName: buyers[0]?.ownerName || '',
      category: 'Gamis',
      country: 'Indonesia',
      socialMedia: '',
      status: 'ACTIVE',
      startDate: new Date().toISOString().slice(0, 10),
      notes: '',
      updatedAt: new Date().toISOString(),
    };
    setBrands((prev) => [created, ...prev]);
    setDirty(true);
  };

  const handleAddArItem = () => {
    const seq = String(arItems.length + 1).padStart(3, '0');
    const created: CustomerArMonitoringItem = {
      id: `ar-${Date.now()}`,
      codePo: `PO-AHG-${seq}`,
      buyerName: buyers[0]?.ownerName || 'Buyer',
      brandName: brands[0]?.brandName || '',
      invoiceNumber: `INV/AHG/${new Date().getFullYear()}/${seq}`,
      totalInvoice: 0,
      paidDp: 0,
      dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      collectionTargetDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
      notes: '',
      updatedAt: new Date().toISOString(),
    };
    setArItems((prev) => [created, ...prev]);
    setDirty(true);
  };

  const updateBuyer = (id: string, updater: (b: CommercialBuyerProfile) => CommercialBuyerProfile) => {
    setBuyers((prev) =>
      prev.map((b) => (b.id === id ? { ...updater(b), updatedAt: new Date().toISOString() } : b))
    );
    setDirty(true);
  };

  const updateSupplier = (id: string, updater: (s: CommercialSupplierProfile) => CommercialSupplierProfile) => {
    setSuppliers((prev) =>
      prev.map((s) => (s.id === id ? { ...updater(s), updatedAt: new Date().toISOString() } : s))
    );
    setDirty(true);
  };

  const handleAddBuyer = () => {
    const seq = String(buyers.length + 1).padStart(3, '0');
    const created: CommercialBuyerProfile = {
      id: `byr-${Date.now()}`,
      uniqueCode: `BYR-AHG-${seq}`,
      ownerName: `Buyer Baru ${seq}`,
      ownerPhone: '',
      picProduksiName: '',
      picProduksiPhone: '',
      brands: [],
      paymentSystem: 'COD',
      paymentNote: '',
      address: '',
      mapLat: '',
      mapLng: '',
      mapLink: '',
      orderCategories: ['Gamis'],
      orderHistory: [],
      updatedAt: new Date().toISOString(),
    };
    setBuyers((prev) => [created, ...prev]);
    setSelectedBuyerId(created.id);
    setIsBuyerModalOpen(true);
    setDirty(true);
  };

  const handleAddSupplier = () => {
    const seq = String(suppliers.length + 1).padStart(3, '0');
    const created: CommercialSupplierProfile = {
      id: `sup-ahg-${Date.now()}`,
      uniqueCode: `SUP-AHG-${seq}`,
      storeName: `Toko Supplier Baru ${seq}`,
      ownerName: '',
      phone: '',
      address: '',
      suppliedProducts: [],
      updatedAt: new Date().toISOString(),
    };
    setSuppliers((prev) => [created, ...prev]);
    setSelectedSupplierId(created.id);
    setDirty(true);
  };

  const filteredBuyers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return buyers.filter((b) => {
      if (buyerPriorityFilter === 'PRIORITY' && !b.isPriority) return false;
      if (buyerPriorityFilter === 'REGULAR' && b.isPriority) return false;
      if (!q) return true;
      return (
        b.uniqueCode.toLowerCase().includes(q) ||
        b.ownerName.toLowerCase().includes(q) ||
        b.brands.some((br) => br.toLowerCase().includes(q)) ||
        b.orderHistory.some((h) => (h.articleName || '').toLowerCase().includes(q))
      );
    });
  }, [buyers, search, buyerPriorityFilter]);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.uniqueCode.toLowerCase().includes(q) ||
        s.storeName.toLowerCase().includes(q) ||
        s.ownerName.toLowerCase().includes(q)
    );
  }, [suppliers, search]);

  const buyerTotalPo = useMemo(
    () => (activeBuyer ? activeBuyer.orderHistory.reduce((s, o) => s + (Number(o.qty) || 0), 0) : 0),
    [activeBuyer]
  );

  const buyerTotalInvoice = useMemo(
    () => (activeBuyer ? activeBuyer.orderHistory.reduce((s, o) => s + (Number(o.totalInvoice) || 0), 0) : 0),
    [activeBuyer]
  );

  const validLat = activeBuyer && !Number.isNaN(parseFloat(activeBuyer.mapLat)) ? parseFloat(activeBuyer.mapLat) : null;
  const validLng = activeBuyer && !Number.isNaN(parseFloat(activeBuyer.mapLng)) ? parseFloat(activeBuyer.mapLng) : null;

  return (
    <div className="space-y-3 text-[13px]">
      {/* Clean Slim Sub-Tab & Save Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs">
          <button
            type="button"
            onClick={() => setSubTab('buyer')}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'buyer' ? 'bg-[#2A1810] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Buyer ({buyers.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('brand')}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'brand' ? 'bg-[#2A1810] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Master Brand ({brands.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('supplier')}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'supplier' ? 'bg-[#2A1810] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Supplier ({suppliers.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('ar_monitoring')}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'ar_monitoring' ? 'bg-[#2A1810] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Monitoring AR ({arItems.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {dirty && (
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold">
              Belum Disimpan
            </span>
          )}
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveAll()}
            className="h-9 px-4 rounded-lg bg-[#C45D27] hover:bg-[#a94d1e] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{dirty ? 'Simpan Database' : 'Tersimpan'}</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB A: DATABASE BUYER (Gaya Tabel Accurate + Pop-up Rincian)      */}
      {/* ================================================================= */}
      {subTab === 'buyer' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAddBuyer}
                className="h-9 px-3.5 rounded-lg bg-[#C45D27] hover:bg-[#a94d1e] text-white text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Buyer</span>
              </button>
              <select
                value={buyerPriorityFilter}
                onChange={(e) =>
                  setBuyerPriorityFilter(e.target.value as 'ALL' | 'PRIORITY' | 'REGULAR')
                }
                className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-[13px] font-medium focus:outline-none focus:border-[#2A1810]"
              >
                <option value="ALL">Status: Semua Buyer</option>
                <option value="PRIORITY">★ Konsumen Prioritas</option>
                <option value="REGULAR">Konsumen Reguler</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari code, nama buyer, brand, artikel..."
                  className="h-9 w-60 sm:w-72 pl-3 pr-9 rounded-lg border border-slate-300 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#2A1810]"
                />
                <Search className="h-4 w-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <div
                className="h-9 min-w-[42px] px-3 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold text-[13px] flex items-center justify-center"
                title="Total buyer ditampilkan"
              >
                {filteredBuyers.length}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold select-none">
                  <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Code #</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Nama Buyer / Owner</th>
                  <th className="py-3 px-3.5 border-r border-slate-200">Brand</th>
                  <th className="py-3 px-3.5 border-r border-slate-200">Order &amp; Artikel</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Terakhir Order</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-right whitespace-nowrap">Total Nilai</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Status</th>
                  <th className="py-3 px-3.5 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredBuyers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      Tidak ada data buyer yang sesuai filter. Klik <b>+ Tambah Buyer</b> untuk menambah data.
                    </td>
                  </tr>
                ) : (
                  filteredBuyers.map((b) => {
                    const orderCount = b.orderHistory.length;
                    const totalPcs = b.orderHistory.reduce((s, o) => s + (Number(o.qty) || 0), 0);
                    const totalNilai = b.orderHistory.reduce(
                      (s, o) => s + (Number(o.totalInvoice) || 0),
                      0
                    );
                    const latestDate =
                      b.lastOrderDate ||
                      b.orderHistory
                        .map((h) => h.date)
                        .filter(Boolean)
                        .sort()
                        .slice(-1)[0] ||
                      '-';
                    const uniqueArticles = Array.from(
                      new Set(b.orderHistory.map((h) => h.articleName).filter(Boolean))
                    );

                    return (
                      <tr
                        key={b.id}
                        onClick={() => {
                          setSelectedBuyerId(b.id);
                          setIsBuyerModalOpen(true);
                        }}
                        className="even:bg-slate-50/80 hover:bg-amber-50/50 transition-colors divide-x divide-slate-200/80 cursor-pointer"
                      >
                        <td className="py-2.5 px-3.5 whitespace-nowrap font-mono font-semibold text-[#2A1810]">
                          {b.uniqueCode}
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <div className="font-semibold text-slate-900">{b.ownerName}</div>
                          {b.ownerPhone && (
                            <div className="text-xs text-slate-500">{b.ownerPhone}</div>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-700">
                          {b.brands.length > 0 ? b.brands.join(', ') : '-'}
                        </td>
                        <td className="py-2.5 px-3.5 max-w-[260px] truncate text-slate-700" title={uniqueArticles.join(', ')}>
                          <span className="font-semibold text-slate-900">{orderCount}x Order</span>
                          {uniqueArticles.length > 0 && (
                            <span className="text-slate-500"> &bull; {uniqueArticles.join(', ')}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-700">
                          {latestDate}
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap font-mono">
                          <div className="font-semibold text-emerald-700">{formatRupiah(totalNilai)}</div>
                          <div className="text-xs text-slate-500">{totalPcs.toLocaleString('id-ID')} Pcs</div>
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          {b.isPriority ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                              <Star className="h-3 w-3 fill-amber-500 text-amber-600" />
                              Prioritas
                            </span>
                          ) : (
                            <span className="text-xs text-slate-600 font-medium">Reguler</span>
                          )}
                        </td>
                        <td
                          className="py-2.5 px-3.5 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBuyerId(b.id);
                                setIsBuyerModalOpen(true);
                              }}
                              className="h-7 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
                            >
                              Rincian
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (buyers.length <= 1) return;
                                setDeleteConfirm({
                                  title: 'Hapus Data Buyer?',
                                  description: `Apakah Anda yakin ingin menghapus data buyer "${b.ownerName || b.uniqueCode}" (${b.uniqueCode})?`,
                                  onConfirm: () => {
                                    setBuyers((p) => p.filter((x) => x.id !== b.id));
                                    setDirty(true);
                                  },
                                });
                              }}
                              className="h-7 w-7 rounded-md text-rose-500 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                              title="Hapus Buyer"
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
      )}

      {/* POP-UP MODAL RINCIAN BUYER LENGKAP */}
      {subTab === 'buyer' && isBuyerModalOpen && activeBuyer && (() => {
        const orderCount = activeBuyer.orderHistory.length;
        const latestDate =
          activeBuyer.lastOrderDate ||
          activeBuyer.orderHistory
            .map((h) => h.date)
            .filter(Boolean)
            .sort()
            .slice(-1)[0] ||
          '-';
        const uniqueArticles = Array.from(
          new Set(activeBuyer.orderHistory.map((h) => h.articleName).filter(Boolean))
        );
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4">
            <div className="bg-white w-full max-w-5xl max-h-[92vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-bold text-[#C45D27]">{activeBuyer.uniqueCode}</span>
                    <span>&bull;</span>
                    <span>Rincian Profil &amp; Riwayat Order Buyer</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                    {activeBuyer.ownerName}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateBuyer(activeBuyer.id, (b) => ({ ...b, isPriority: !b.isPriority }))
                    }
                    className={`h-8 px-3 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      activeBuyer.isPriority
                        ? 'bg-amber-100 border-amber-300 text-amber-900'
                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${
                        activeBuyer.isPriority ? 'fill-amber-500 text-amber-600' : 'text-slate-400'
                      }`}
                    />
                    <span>{activeBuyer.isPriority ? 'Konsumen Prioritas' : 'Tandai Prioritas'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsBuyerModalOpen(false)}
                    className="h-8 w-8 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#FAF9F7] space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                    <div className="text-xs text-slate-500">Frekuensi Order</div>
                    <div className="text-base font-extrabold text-slate-900 mt-0.5">
                      {orderCount}x Order
                    </div>
                    <div className="text-xs text-slate-500">{buyerTotalPo.toLocaleString('id-ID')} Pcs</div>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                    <div className="text-xs text-slate-500">Terakhir Order</div>
                    <div className="text-base font-extrabold text-slate-900 mt-0.5">{latestDate}</div>
                    <div className="text-xs text-slate-500">Tanggal PO terbaru</div>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                    <div className="text-xs text-slate-500">Akumulasi Nilai</div>
                    <div className="text-base font-extrabold text-emerald-700 mt-0.5">
                      {formatRupiah(buyerTotalInvoice)}
                    </div>
                    <div className="text-xs text-slate-500">Total transaksi buyer</div>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                    <div className="text-xs text-slate-500">Brand &amp; Artikel</div>
                    <div className="text-base font-extrabold text-[#2A1810] mt-0.5">
                      {activeBuyer.brands.length} Brand &bull; {uniqueArticles.length} Artikel
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {uniqueArticles.length > 0 ? uniqueArticles.join(', ') : 'Belum ada artikel'}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Code Unik Buyer</label>
                      <input
                        type="text"
                        value={activeBuyer.uniqueCode}
                        onChange={(e) =>
                          updateBuyer(activeBuyer.id, (b) => ({ ...b, uniqueCode: e.target.value }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Owner / PT</label>
                      <input
                        type="text"
                        value={activeBuyer.ownerName}
                        onChange={(e) =>
                          updateBuyer(activeBuyer.id, (b) => ({ ...b, ownerName: e.target.value }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">No. HP Owner</label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        value={activeBuyer.ownerPhone}
                        onChange={(e) =>
                          updateBuyer(activeBuyer.id, (b) => ({
                            ...b,
                            ownerPhone: e.target.value.replace(/\D/g, ''),
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">PIC Produksi</label>
                      <input
                        type="text"
                        value={activeBuyer.picProduksiName}
                        onChange={(e) =>
                          updateBuyer(activeBuyer.id, (b) => ({ ...b, picProduksiName: e.target.value }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">No. HP PIC Produksi</label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        value={activeBuyer.picProduksiPhone}
                        onChange={(e) =>
                          updateBuyer(activeBuyer.id, (b) => ({
                            ...b,
                            picProduksiPhone: e.target.value.replace(/\D/g, ''),
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Sistem Pembayaran</label>
                      <select
                        value={activeBuyer.paymentSystem}
                        onChange={(e) =>
                          updateBuyer(activeBuyer.id, (b) => ({
                            ...b,
                            paymentSystem: e.target.value as BuyerPaymentSystem,
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-semibold"
                      >
                        {(Object.keys(BUYER_PAYMENT_SYSTEM_LABELS) as BuyerPaymentSystem[]).map((k) => (
                          <option key={k} value={k}>
                            {BUYER_PAYMENT_SYSTEM_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-600">
                        Brand Milik Buyer (Bisa Lebih Dari Satu)
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {activeBuyer.brands.map((br, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2A1810] text-white text-xs font-semibold"
                          >
                            {br}
                            <button
                              type="button"
                              onClick={() =>
                                updateBuyer(activeBuyer.id, (b) => ({
                                  ...b,
                                  brands: b.brands.filter((_, i) => i !== idx),
                                }))
                              }
                              className="text-orange-300 hover:text-white cursor-pointer"
                            >
                              &times;
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Tambah nama brand..."
                          value={newBrandInput}
                          onChange={(e) => setNewBrandInput(e.target.value)}
                          className="flex-1 h-8 px-2.5 rounded-lg border border-slate-300 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = newBrandInput.trim();
                            if (!val) return;
                            updateBuyer(activeBuyer.id, (b) => ({
                              ...b,
                              brands: b.brands.includes(val) ? b.brands : [...b.brands, val],
                            }));
                            setNewBrandInput('');
                          }}
                          className="h-8 px-3 rounded-lg bg-[#C45D27] text-white text-xs font-semibold cursor-pointer"
                        >
                          + Brand
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-600">
                        Jenis Order &amp; Artikel Pernah Dipesan
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {BUYER_ORDER_CATEGORY_OPTIONS.map((cat) => {
                          const checked = activeBuyer.orderCategories.includes(cat);
                          return (
                            <label
                              key={cat}
                              className={`px-2.5 py-1 rounded-lg border cursor-pointer flex items-center gap-1 text-xs font-semibold ${
                                checked
                                  ? 'bg-orange-50 border-orange-400 text-orange-900'
                                  : 'bg-white border-slate-200 text-slate-600'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  updateBuyer(activeBuyer.id, (b) => ({
                                    ...b,
                                    orderCategories: checked
                                      ? b.orderCategories.filter((x) => x !== cat)
                                      : [...b.orderCategories, cat],
                                  }))
                                }
                              />
                              {cat}
                            </label>
                          );
                        })}
                      </div>
                      {uniqueArticles.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {uniqueArticles.map((art, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium"
                            >
                              {art}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-600">
                        Alamat Rumah / Pengiriman
                      </label>
                      <textarea
                        rows={2}
                        value={activeBuyer.address}
                        onChange={(e) =>
                          updateBuyer(activeBuyer.id, (b) => ({ ...b, address: e.target.value }))
                        }
                        className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Latitude"
                          value={activeBuyer.mapLat}
                          onChange={(e) =>
                            updateBuyer(activeBuyer.id, (b) => ({ ...b, mapLat: e.target.value }))
                          }
                          className="h-8 px-2.5 rounded-lg border border-slate-300 font-mono text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Longitude"
                          value={activeBuyer.mapLng}
                          onChange={(e) =>
                            updateBuyer(activeBuyer.id, (b) => ({ ...b, mapLng: e.target.value }))
                          }
                          className="h-8 px-2.5 rounded-lg border border-slate-300 font-mono text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-orange-600" /> Visual Maps Lokasi Buyer
                      </label>
                      {validLat !== null && validLng !== null ? (
                        <div className="rounded-xl overflow-hidden border border-slate-200 h-28 bg-slate-100">
                          <iframe
                            title="Buyer Map"
                            className="w-full h-full border-0"
                            loading="lazy"
                            src={`https://www.openstreetmap.org/export/embed.html?bbox=${validLng - 0.012}%2C${validLat - 0.008}%2C${validLng + 0.012}%2C${validLat + 0.008}&layer=mapnik&marker=${validLat}%2C${validLng}`}
                          />
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-slate-300 h-28 flex items-center justify-center text-xs text-slate-400">
                          Isi Latitude &amp; Longitude untuk menampilkan peta.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 text-sm">
                      Riwayat Order Buyer ({activeBuyer.orderHistory.length} PO)
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        updateBuyer(activeBuyer.id, (b) => ({
                          ...b,
                          orderHistory: [
                            ...b.orderHistory,
                            {
                              id: `hist-${Date.now()}`,
                              codePo: `PO-${Date.now().toString().slice(-4)}`,
                              articleName: '',
                              photoUrl: '',
                              pricePerPcs: 0,
                              qty: 0,
                              totalInvoice: 0,
                              date: new Date().toISOString().slice(0, 10),
                            },
                          ],
                        }))
                      }
                      className="h-8 px-3 rounded-lg bg-[#2A1810] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Tambah Riwayat PO
                    </button>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-300">
                          <th className="py-2 px-2.5 text-left">Code PO</th>
                          <th className="py-2 px-2.5 text-left">Tanggal</th>
                          <th className="py-2 px-2.5 text-left">Nama Artikel</th>
                          <th className="py-2 px-2.5 w-20 text-center">Foto</th>
                          <th className="py-2 px-2.5 text-right w-24">Harga / Pcs</th>
                          <th className="py-2 px-2.5 text-right w-20">Qty</th>
                          <th className="py-2 px-2.5 text-right w-28">Total</th>
                          <th className="py-2 px-2 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {activeBuyer.orderHistory.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-6 text-center text-slate-400">
                              Belum ada riwayat order tercatat.
                            </td>
                          </tr>
                        ) : (
                          activeBuyer.orderHistory.map((h) => (
                            <tr key={h.id} className="even:bg-slate-50/70">
                              <td className="p-1.5">
                                <input
                                  type="text"
                                  value={h.codePo}
                                  onChange={(e) =>
                                    updateBuyer(activeBuyer.id, (b) => ({
                                      ...b,
                                      orderHistory: b.orderHistory.map((x) =>
                                        x.id === h.id ? { ...x, codePo: e.target.value } : x
                                      ),
                                    }))
                                  }
                                  className="w-full h-7 px-2 rounded border border-slate-200 font-mono font-semibold"
                                />
                              </td>
                              <td className="p-1.5">
                                <input
                                  type="date"
                                  value={h.date || ''}
                                  onChange={(e) =>
                                    updateBuyer(activeBuyer.id, (b) => ({
                                      ...b,
                                      orderHistory: b.orderHistory.map((x) =>
                                        x.id === h.id ? { ...x, date: e.target.value } : x
                                      ),
                                    }))
                                  }
                                  className="h-7 px-1.5 rounded border border-slate-200"
                                />
                              </td>
                              <td className="p-1.5">
                                <input
                                  type="text"
                                  value={h.articleName}
                                  onChange={(e) =>
                                    updateBuyer(activeBuyer.id, (b) => ({
                                      ...b,
                                      orderHistory: b.orderHistory.map((x) =>
                                        x.id === h.id ? { ...x, articleName: e.target.value } : x
                                      ),
                                    }))
                                  }
                                  placeholder="Nama artikel..."
                                  className="w-full h-7 px-2 rounded border border-slate-200"
                                />
                              </td>
                              <td className="p-1.5 text-center">
                                <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 cursor-pointer">
                                  {h.photoUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={h.photoUrl} alt="PO" className="h-6 w-6 object-cover rounded" />
                                  ) : (
                                    <Camera className="h-3.5 w-3.5 text-slate-500" />
                                  )}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const f = e.target.files?.[0];
                                      if (!f) return;
                                      const url = await compressImg(f, 500, 0.7);
                                      updateBuyer(activeBuyer.id, (b) => ({
                                        ...b,
                                        orderHistory: b.orderHistory.map((x) =>
                                          x.id === h.id ? { ...x, photoUrl: url } : x
                                        ),
                                      }));
                                    }}
                                  />
                                </label>
                              </td>
                              <td className="p-1.5">
                                <input
                                  type="number"
                                  value={h.pricePerPcs}
                                  onChange={(e) => {
                                    const price = Number(e.target.value) || 0;
                                    updateBuyer(activeBuyer.id, (b) => ({
                                      ...b,
                                      orderHistory: b.orderHistory.map((x) =>
                                        x.id === h.id
                                          ? { ...x, pricePerPcs: price, totalInvoice: price * x.qty }
                                          : x
                                      ),
                                    }));
                                  }}
                                  className="w-full h-7 px-2 rounded border border-slate-200 text-right font-mono"
                                />
                              </td>
                              <td className="p-1.5">
                                <input
                                  type="number"
                                  value={h.qty}
                                  onChange={(e) => {
                                    const qty = Number(e.target.value) || 0;
                                    updateBuyer(activeBuyer.id, (b) => ({
                                      ...b,
                                      orderHistory: b.orderHistory.map((x) =>
                                        x.id === h.id
                                          ? { ...x, qty, totalInvoice: x.pricePerPcs * qty }
                                          : x
                                      ),
                                    }));
                                  }}
                                  className="w-full h-7 px-2 rounded border border-slate-200 text-right font-mono font-bold"
                                />
                              </td>
                              <td className="p-1.5 text-right font-bold text-emerald-700 font-mono">
                                {formatRupiah(h.totalInvoice)}
                              </td>
                              <td className="p-1.5 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteConfirm({
                                      title: 'Hapus Riwayat Order?',
                                      description: `Apakah Anda yakin ingin menghapus riwayat order "${h.articleName || h.codePo || 'item ini'}"?`,
                                      onConfirm: () => {
                                        updateBuyer(activeBuyer.id, (b) => ({
                                          ...b,
                                          orderHistory: b.orderHistory.filter((x) => x.id !== h.id),
                                        }));
                                      },
                                    })
                                  }
                                  className="text-rose-500 p-1 cursor-pointer"
                                  title="Hapus Riwayat Order"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="px-5 sm:px-6 py-3 border-t border-slate-200 bg-white flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setIsBuyerModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    handleSaveAll();
                    setIsBuyerModalOpen(false);
                  }}
                  className="h-9 px-4 rounded-lg bg-[#C45D27] hover:bg-[#a94d1e] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Simpan &amp; Tutup</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* TAB B: DATABASE SUPPLIER & KATALOG PRODUK SUPPLY                  */}
      {/* ================================================================= */}
      {subTab === 'supplier' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-4 space-y-3 shadow-2xs">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari code, toko, owner..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-9 pl-8 pr-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <button
                type="button"
                onClick={handleAddSupplier}
                className="h-9 px-3 rounded-xl bg-[#2A1810] hover:bg-[#3B2014] text-white font-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="h-3.5 w-3.5" /> Supplier
              </button>
            </div>

            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {filteredSuppliers.map((s) => {
                const isSel = activeSupplier?.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSupplierId(s.id)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                      isSel
                        ? 'bg-orange-50 border-orange-400 ring-1 ring-orange-200'
                        : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[11px] text-orange-700">{s.uniqueCode}</span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {s.suppliedProducts.length} Produk
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 mt-0.5 truncate">{s.storeName}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Owner: {s.ownerName || '-'} • {s.phone || '-'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {!activeSupplier ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-slate-500">
                Klik <b>+ Supplier</b> untuk menambahkan data supplier baru.
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-slate-900">Profil Supplier: {activeSupplier.storeName}</h3>
                  {suppliers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteConfirm({
                          title: 'Hapus Data Supplier?',
                          description: `Apakah Anda yakin ingin menghapus data supplier "${activeSupplier.storeName || activeSupplier.uniqueCode}"?`,
                          onConfirm: () => {
                            setSuppliers((prev) => prev.filter((x) => x.id !== activeSupplier.id));
                            setDirty(true);
                          },
                        });
                      }}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                      title="Hapus Supplier"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Code Unik Supplier</label>
                    <input
                      type="text"
                      value={activeSupplier.uniqueCode}
                      onChange={(e) => updateSupplier(activeSupplier.id, (s) => ({ ...s, uniqueCode: e.target.value }))}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Nama Toko</label>
                    <input
                      type="text"
                      value={activeSupplier.storeName}
                      onChange={(e) => updateSupplier(activeSupplier.id, (s) => ({ ...s, storeName: e.target.value }))}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Nama Owner</label>
                    <input
                      type="text"
                      value={activeSupplier.ownerName}
                      onChange={(e) => updateSupplier(activeSupplier.id, (s) => ({ ...s, ownerName: e.target.value }))}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">No. HP / WhatsApp</label>
                    <input
                      type="text"
                      value={activeSupplier.phone}
                      onChange={(e) => updateSupplier(activeSupplier.id, (s) => ({ ...s, phone: e.target.value }))}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">Alamat Toko / Gudang</label>
                    <input
                      type="text"
                      value={activeSupplier.address}
                      onChange={(e) => updateSupplier(activeSupplier.id, (s) => ({ ...s, address: e.target.value }))}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>

                {/* Produk Supply */}
                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Package className="h-4 w-4 text-orange-600" />
                      <span>Katalog Produk Supply ({activeSupplier.suppliedProducts.length})</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        updateSupplier(activeSupplier.id, (s) => ({
                          ...s,
                          suppliedProducts: [
                            ...s.suppliedProducts,
                            {
                              id: `sprod-${Date.now()}`,
                              productName: '',
                              photoUrl: '',
                              pricePerPcs: 0,
                              unit: 'Pcs',
                            },
                          ],
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Tambah Produk
                    </button>
                  </div>

                  <table className="w-full border-collapse border border-slate-300">
                    <thead>
                      <tr className="bg-[#2A1810] text-white">
                        <th className="border border-slate-400 px-2 py-1.5 text-left">Nama Produk</th>
                        <th className="border border-slate-400 px-2 py-1.5 text-center w-24">Foto</th>
                        <th className="border border-slate-400 px-2 py-1.5 w-24">Satuan</th>
                        <th className="border border-slate-400 px-2 py-1.5 text-right w-32">Harga / Pcs</th>
                        <th className="border border-slate-400 w-8"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeSupplier.suppliedProducts.map((prod) => (
                        <tr key={prod.id}>
                          <td className="border border-slate-300 p-1">
                            <input
                              type="text"
                              value={prod.productName}
                              onChange={(e) =>
                                updateSupplier(activeSupplier.id, (s) => ({
                                  ...s,
                                  suppliedProducts: s.suppliedProducts.map((x) =>
                                    x.id === prod.id ? { ...x, productName: e.target.value } : x
                                  ),
                                }))
                              }
                              className="w-full px-1.5 py-1 font-semibold"
                            />
                          </td>
                          <td className="border border-slate-300 p-1 text-center">
                            {prod.photoUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={prod.photoUrl} alt={prod.productName} className="w-9 h-9 object-cover rounded mx-auto border" />
                            ) : (
                              <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer">
                                <Camera className="h-3 w-3" />
                                <span>Foto</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    const url = await compressImg(f);
                                    updateSupplier(activeSupplier.id, (s) => ({
                                      ...s,
                                      suppliedProducts: s.suppliedProducts.map((x) =>
                                        x.id === prod.id ? { ...x, photoUrl: url } : x
                                      ),
                                    }));
                                  }}
                                />
                              </label>
                            )}
                          </td>
                          <td className="border border-slate-300 p-1">
                            <input
                              type="text"
                              value={prod.unit}
                              onChange={(e) =>
                                updateSupplier(activeSupplier.id, (s) => ({
                                  ...s,
                                  suppliedProducts: s.suppliedProducts.map((x) =>
                                    x.id === prod.id ? { ...x, unit: e.target.value } : x
                                  ),
                                }))
                              }
                              className="w-full px-1.5 py-1 text-center"
                            />
                          </td>
                          <td className="border border-slate-300 p-1">
                            <input
                              type="number"
                              value={prod.pricePerPcs}
                              onChange={(e) =>
                                updateSupplier(activeSupplier.id, (s) => ({
                                  ...s,
                                  suppliedProducts: s.suppliedProducts.map((x) =>
                                    x.id === prod.id ? { ...x, pricePerPcs: Number(e.target.value) || 0 } : x
                                  ),
                                }))
                              }
                              className="w-full px-1.5 py-1 text-right font-mono font-bold"
                            />
                          </td>
                          <td className="border border-slate-300 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteConfirm({
                                  title: 'Hapus Produk Supplier?',
                                  description: `Apakah Anda yakin ingin menghapus item produk "${prod.productName || 'ini'}" dari supplier?`,
                                  onConfirm: () => {
                                    updateSupplier(activeSupplier.id, (s) => ({
                                      ...s,
                                      suppliedProducts: s.suppliedProducts.filter((x) => x.id !== prod.id),
                                    }));
                                  },
                                })
                              }
                              className="text-rose-500 p-1 cursor-pointer"
                              title="Hapus Produk"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: DATA MASTER BRAND */}
      {subTab === 'brand' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Data Master Brand (Marketing &amp; Sales)</h3>
              <p className="text-[11px] text-slate-500">
                Kode Brand, Kategori, Negara, Social Media, Status Aktif, &amp; Start Date sesuai XMind/PDF Klien.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddBrandMaster}
              className="h-9 px-3.5 rounded-xl bg-[#2A1810] text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Brand
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <th className="p-2 text-left">Brand Code</th>
                  <th className="p-2 text-left">Nama Brand</th>
                  <th className="p-2 text-left">Buyer / Owner</th>
                  <th className="p-2 text-left">Kategori</th>
                  <th className="p-2 text-left">Negara</th>
                  <th className="p-2 text-left">Social Media</th>
                  <th className="p-2 text-left">Start Date</th>
                  <th className="p-2 text-center">Status</th>
                  <th className="p-2 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {brands.map((br) => (
                  <tr key={br.id} className="hover:bg-slate-50">
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={br.brandCode}
                        onChange={(e) => {
                          setBrands((p) => p.map((x) => (x.id === br.id ? { ...x, brandCode: e.target.value } : x)));
                          setDirty(true);
                        }}
                        className="w-28 h-8 px-2 rounded-lg border border-slate-200 font-mono font-bold"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={br.brandName}
                        onChange={(e) => {
                          setBrands((p) => p.map((x) => (x.id === br.id ? { ...x, brandName: e.target.value } : x)));
                          setDirty(true);
                        }}
                        className="w-36 h-8 px-2 rounded-lg border border-slate-200 font-semibold"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={br.buyerName}
                        onChange={(e) => {
                          setBrands((p) => p.map((x) => (x.id === br.id ? { ...x, buyerName: e.target.value } : x)));
                          setDirty(true);
                        }}
                        className="w-40 h-8 px-2 rounded-lg border border-slate-200"
                      />
                    </td>
                    <td className="p-1.5">
                      <select
                        value={br.category}
                        onChange={(e) => {
                          setBrands((p) =>
                            p.map((x) =>
                              x.id === br.id
                                ? { ...x, category: e.target.value as CommercialBrandMaster['category'] }
                                : x
                            )
                          );
                          setDirty(true);
                        }}
                        className="h-8 px-2 rounded-lg border border-slate-200 bg-white"
                      >
                        <option value="Multi-Kategori">Multi-Kategori</option>
                        {BUYER_ORDER_CATEGORY_OPTIONS.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={br.country}
                        onChange={(e) => {
                          setBrands((p) => p.map((x) => (x.id === br.id ? { ...x, country: e.target.value } : x)));
                          setDirty(true);
                        }}
                        className="w-28 h-8 px-2 rounded-lg border border-slate-200"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={br.socialMedia}
                        onChange={(e) => {
                          setBrands((p) => p.map((x) => (x.id === br.id ? { ...x, socialMedia: e.target.value } : x)));
                          setDirty(true);
                        }}
                        className="w-32 h-8 px-2 rounded-lg border border-slate-200"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="date"
                        value={br.startDate}
                        onChange={(e) => {
                          setBrands((p) => p.map((x) => (x.id === br.id ? { ...x, startDate: e.target.value } : x)));
                          setDirty(true);
                        }}
                        className="h-8 px-2 rounded-lg border border-slate-200"
                      />
                    </td>
                    <td className="p-1.5 text-center">
                      <select
                        value={br.status}
                        onChange={(e) => {
                          setBrands((p) =>
                            p.map((x) =>
                              x.id === br.id ? { ...x, status: e.target.value as 'ACTIVE' | 'INACTIVE' } : x
                            )
                          );
                          setDirty(true);
                        }}
                        className={`h-8 px-2 rounded-lg border font-bold ${
                          br.status === 'ACTIVE'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-slate-100 border-slate-200 text-slate-600'
                        }`}
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">INACTIVE</option>
                      </select>
                    </td>
                    <td className="p-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteConfirm({
                            title: 'Hapus Data Brand?',
                            description: `Apakah Anda yakin ingin menghapus brand "${br.brandName || br.brandCode}"?`,
                            onConfirm: () => {
                              setBrands((p) => p.filter((x) => x.id !== br.id));
                              setDirty(true);
                            },
                          });
                        }}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                        title="Hapus Brand"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: MONITORING PEMBAYARAN CUSTOMER (AR) */}
      {subTab === 'ar_monitoring' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
              <div className="text-[11px] text-slate-500 font-semibold">Total Invoice</div>
              <div className="text-sm font-bold text-slate-900 mt-1">{formatRupiah(arSummary.totalInvoice)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-emerald-200 p-3.5">
              <div className="text-[11px] text-emerald-700 font-semibold">Sudah Dibayar (Paid / DP)</div>
              <div className="text-sm font-bold text-emerald-700 mt-1">{formatRupiah(arSummary.totalPaid)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-amber-200 p-3.5">
              <div className="text-[11px] text-amber-700 font-semibold">Piutang (Not Yet Due)</div>
              <div className="text-sm font-bold text-amber-700 mt-1">{formatRupiah(arSummary.notYetDue)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-rose-200 p-3.5">
              <div className="text-[11px] text-rose-700 font-semibold">Overdue ({arSummary.overdueCount} Inv)</div>
              <div className="text-sm font-bold text-rose-700 mt-1">{formatRupiah(arSummary.overdue)}</div>
            </div>
            <div className="bg-[#2A1810] text-white rounded-2xl p-3.5">
              <div className="text-[11px] text-orange-200 font-semibold">Collection Achievement</div>
              <div className="text-lg font-extrabold mt-1">{arSummary.collectionAchievementPct}%</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs text-[13px]">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddArItem}
                  className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="h-4 w-4" /> Tambah Invoice AR
                </button>
                <select
                  value={arStatusFilter}
                  onChange={(e) => setArStatusFilter(e.target.value as 'ALL' | 'PAID' | 'OVERDUE' | 'PARTIAL' | 'NOT_YET_DUE')}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-700 font-medium focus:outline-none focus:border-orange-500 cursor-pointer"
                >
                  <option value="ALL">Status: Semua</option>
                  <option value="PAID">Status: PAID</option>
                  <option value="PARTIAL">Status: PARTIAL</option>
                  <option value="OVERDUE">Status: OVERDUE</option>
                  <option value="NOT_YET_DUE">Status: NOT YET DUE</option>
                </select>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari Invoice / PO / Buyer..."
                    className="h-9 pl-8 pr-3 w-full sm:w-64 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div className="h-9 min-w-[42px] px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] font-bold text-slate-800 flex items-center justify-center">
                  {arItems.filter((ar) => {
                    const st = computeArStatus(ar);
                    if (arStatusFilter === 'PAID' && st !== 'PAID') return false;
                    if (arStatusFilter === 'OVERDUE' && st !== 'OVERDUE') return false;
                    if (arStatusFilter === 'PARTIAL' && st !== 'PARTIAL') return false;
                    if (arStatusFilter === 'NOT_YET_DUE' && st !== 'NOT_YET_DUE') return false;
                    const q = search.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (ar.invoiceNumber || '').toLowerCase().includes(q) ||
                      (ar.codePo || '').toLowerCase().includes(q) ||
                      (ar.buyerName || '').toLowerCase().includes(q)
                    );
                  }).length}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[13px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                    <th className="py-3 px-3 text-left border-r border-slate-200">No. Invoice</th>
                    <th className="py-3 px-3 text-left border-r border-slate-200">Code PO</th>
                    <th className="py-3 px-3 text-left border-r border-slate-200">Buyer / Brand</th>
                    <th className="py-3 px-3 text-right border-r border-slate-200">Total Invoice (Rp)</th>
                    <th className="py-3 px-3 text-right border-r border-slate-200">Paid / DP (Rp)</th>
                    <th className="py-3 px-3 text-right border-r border-slate-200">Outstanding</th>
                    <th className="py-3 px-3 text-left border-r border-slate-200">Jatuh Tempo</th>
                    <th className="py-3 px-3 text-center border-r border-slate-200">Status</th>
                    <th className="py-3 px-3 text-center">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 text-[13px]">
                  {arItems
                    .filter((ar) => {
                      const st = computeArStatus(ar);
                      if (arStatusFilter === 'PAID' && st !== 'PAID') return false;
                      if (arStatusFilter === 'OVERDUE' && st !== 'OVERDUE') return false;
                      if (arStatusFilter === 'PARTIAL' && st !== 'PARTIAL') return false;
                      if (arStatusFilter === 'NOT_YET_DUE' && st !== 'NOT_YET_DUE') return false;
                      const q = search.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (ar.invoiceNumber || '').toLowerCase().includes(q) ||
                        (ar.codePo || '').toLowerCase().includes(q) ||
                        (ar.buyerName || '').toLowerCase().includes(q)
                      );
                    })
                    .map((ar) => {
                    const status = computeArStatus(ar);
                    const outstanding = Math.max(0, (ar.totalInvoice || 0) - (ar.paidDp || 0));
                    return (
                      <tr key={ar.id} className="even:bg-slate-50/80 hover:bg-amber-50/40 divide-x divide-slate-200/80 transition-colors">
                        <td className="p-1.5">
                          <input
                            type="text"
                            value={ar.invoiceNumber}
                            onChange={(e) => {
                              setArItems((p) =>
                                p.map((x) => (x.id === ar.id ? { ...x, invoiceNumber: e.target.value } : x))
                              );
                              setDirty(true);
                            }}
                            className="w-36 h-8 px-2 rounded-lg border border-slate-200 font-mono font-semibold"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            value={ar.codePo}
                            onChange={(e) => {
                              setArItems((p) => p.map((x) => (x.id === ar.id ? { ...x, codePo: e.target.value } : x)));
                              setDirty(true);
                            }}
                            className="w-32 h-8 px-2 rounded-lg border border-slate-200 font-mono"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            value={ar.buyerName}
                            onChange={(e) => {
                              setArItems((p) => p.map((x) => (x.id === ar.id ? { ...x, buyerName: e.target.value } : x)));
                              setDirty(true);
                            }}
                            className="w-40 h-8 px-2 rounded-lg border border-slate-200"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            value={ar.totalInvoice}
                            onChange={(e) => {
                              setArItems((p) =>
                                p.map((x) =>
                                  x.id === ar.id ? { ...x, totalInvoice: Number(e.target.value) || 0 } : x
                                )
                              );
                              setDirty(true);
                            }}
                            className="w-32 h-8 px-2 rounded-lg border border-slate-200 text-right font-mono font-bold"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            value={ar.paidDp}
                            onChange={(e) => {
                              setArItems((p) =>
                                p.map((x) => (x.id === ar.id ? { ...x, paidDp: Number(e.target.value) || 0 } : x))
                              );
                              setDirty(true);
                            }}
                            className="w-32 h-8 px-2 rounded-lg border border-emerald-200 bg-emerald-50/40 text-right font-mono font-bold"
                          />
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-slate-900">
                          {formatRupiah(outstanding)}
                        </td>
                        <td className="p-1.5">
                          <input
                            type="date"
                            value={ar.dueDate}
                            onChange={(e) => {
                              setArItems((p) => p.map((x) => (x.id === ar.id ? { ...x, dueDate: e.target.value } : x)));
                              setDirty(true);
                            }}
                            className="h-8 px-2 rounded-lg border border-slate-200"
                          />
                        </td>
                        <td className="p-1.5 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold ${
                              status === 'PAID'
                                ? 'bg-emerald-100 text-emerald-700'
                                : status === 'OVERDUE'
                                  ? 'bg-rose-100 text-rose-700'
                                  : status === 'PARTIAL'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-sky-100 text-sky-700'
                            }`}
                          >
                            {status === 'OVERDUE' && <AlertTriangle className="h-3 w-3" />}
                            {status === 'PAID' && <CheckCircle2 className="h-3 w-3" />}
                            {status === 'PAID'
                              ? 'PAID'
                              : status === 'OVERDUE'
                                ? 'OVERDUE'
                                : status === 'PARTIAL'
                                  ? 'PARTIAL'
                                  : 'NOT YET DUE'}
                          </span>
                        </td>
                        <td className="p-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteConfirm({
                                title: 'Hapus Data Monitoring AR?',
                                description: `Apakah Anda yakin ingin menghapus data tagihan AR "${ar.buyerName || ar.codePo || ar.invoiceNumber || 'item ini'}"?`,
                                onConfirm: () => {
                                  setArItems((p) => p.filter((x) => x.id !== ar.id));
                                  setDirty(true);
                                },
                              });
                            }}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                            title="Hapus Data AR"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 z-[999] bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-slate-900">{deleteConfirm.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{deleteConfirm.description}</p>
                <p className="text-[11px] text-rose-600 mt-1.5 font-medium">
                  Jangan lupa klik &quot;Simpan Database&quot; setelah menghapus agar perubahan tersimpan permanen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteConfirm.onConfirm();
                  setDeleteConfirm(null);
                }}
                className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Ya, Yakin Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
