'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Boxes,
  Ruler,
  Tag,
  ShoppingCart,
  Search,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Package,
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';

export type ManageInventoryTab = 'mi_units' | 'mi_accessories_list' | 'mi_accessories_order';

interface UnitItem {
  id: string;
  code: string;
  name: string;
  category: 'Kain & Bahan' | 'Aksesoris & Packing' | 'Produksi';
  conversionNote: string;
  isActive: boolean;
}

interface AccessoryItem {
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

interface AccessoryOrderItem {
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

interface ManageInventorySuiteViewProps {
  activeSection: ManageInventoryTab;
  onChangeSection: (tab: ManageInventoryTab) => void;
  orders: MockOrder[];
}

const UNITS_STORAGE_KEY = 'alhijaz_mi_units_v1';
const ACCESSORIES_STORAGE_KEY = 'alhijaz_mi_accessories_v1';
const ACCESSORY_ORDERS_STORAGE_KEY = 'alhijaz_mi_accessories_orders_v1';

const INITIAL_UNITS: UnitItem[] = [
  { id: 'u-1', code: 'YRD', name: 'Yard', category: 'Kain & Bahan', conversionNote: '1 Yard = 0.9144 Meter', isActive: true },
  { id: 'u-2', code: 'MTR', name: 'Meter', category: 'Kain & Bahan', conversionNote: 'Satuan panjang kain standar', isActive: true },
  { id: 'u-3', code: 'KG', name: 'Kilogram', category: 'Kain & Bahan', conversionNote: 'Satuan berat kain rajut/kaos', isActive: true },
  { id: 'u-4', code: 'ROLL', name: 'Roll / Gulung', category: 'Kain & Bahan', conversionNote: '1 Roll ± 50 - 100 Yard', isActive: true },
  { id: 'u-5', code: 'PCS', name: 'Pieces (Pcs)', category: 'Produksi', conversionNote: 'Satuan satuan baju/komponen', isActive: true },
  { id: 'u-6', code: 'GRS', name: 'Gross', category: 'Aksesoris & Packing', conversionNote: '1 Gross = 144 Pcs (Kancing)', isActive: true },
  { id: 'u-7', code: 'CONE', name: 'Cone', category: 'Aksesoris & Packing', conversionNote: 'Benang jahit 3000 - 5000 yard', isActive: true },
  { id: 'u-8', code: 'PACK', name: 'Pack / Bungkus', category: 'Aksesoris & Packing', conversionNote: '1 Pack = 100 Lbr Polybag/Hangtag', isActive: true },
];

const INITIAL_ACCESSORIES: AccessoryItem[] = [
  { id: 'acc-1', sku: 'ACC-KNC-01', name: 'Kancing Mutiara 12mm (Gamis)', category: 'Kancing', unit: 'GRS', stockQty: 42, minStock: 15, unitPrice: 35000, supplier: 'Toko Jaya Abadi Bandung' },
  { id: 'acc-2', sku: 'ACC-ZPR-01', name: 'Resleting Jepang YKK 50cm Hitam', category: 'Resleting', unit: 'PCS', stockQty: 320, minStock: 100, unitPrice: 4500, supplier: 'YKK Distributor Resmi' },
  { id: 'acc-3', sku: 'ACC-BNG-01', name: 'Benang Jahit Astra 5000Y Putih', category: 'Benang', unit: 'CONE', stockQty: 85, minStock: 30, unitPrice: 16500, supplier: 'CV Benang Prima' },
  { id: 'acc-4', sku: 'ACC-LBL-01', name: 'Label Woven Brand ALHIJAZ', category: 'Label & Hangtag', unit: 'PCS', stockQty: 1400, minStock: 500, unitPrice: 850, supplier: 'Percetakan Label Mandiri' },
  { id: 'acc-5', sku: 'ACC-PLB-01', name: 'Polybag OPP Seal 30x40cm', category: 'Packing', unit: 'PACK', stockQty: 12, minStock: 20, unitPrice: 28000, supplier: 'Plastik Makmur Jaya' },
];

const INITIAL_ACCESSORY_ORDERS: AccessoryOrderItem[] = [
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
];

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
    Number.isFinite(amount) ? amount : 0
  );

const SECTION_META: Record<
  ManageInventoryTab,
  {
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  mi_units: {
    title: 'Units (Satuan Gudang & Produksi)',
    subtitle: 'Master satuan ukur bahan baku, aksesoris, dan hasil produksi garment.',
    icon: Ruler,
  },
  mi_accessories_list: {
    title: 'Accessories List',
    subtitle: 'Daftar master stok aksesoris (kancing, resleting, benang, label, polybag) beserta batas minimum stok.',
    icon: Tag,
  },
  mi_accessories_order: {
    title: 'Accessories Order (PO Aksesoris)',
    subtitle: 'Pengajuan dan pemantauan order pembelian aksesoris ke supplier untuk kebutuhan SPK maupun restok.',
    icon: ShoppingCart,
  },
};

export const ManageInventorySuiteView: React.FC<ManageInventorySuiteViewProps> = ({
  activeSection,
  onChangeSection,
  orders,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [units, setUnits] = useState<UnitItem[]>(INITIAL_UNITS);
  const [accessories, setAccessories] = useState<AccessoryItem[]>(INITIAL_ACCESSORIES);
  const [accessoryOrders, setAccessoryOrders] = useState<AccessoryOrderItem[]>(INITIAL_ACCESSORY_ORDERS);

  const [showUnitForm, setShowUnitForm] = useState(false);
  const [unitForm, setUnitForm] = useState({
    code: '',
    name: '',
    category: 'Aksesoris & Packing' as UnitItem['category'],
    conversionNote: '',
  });

  const [showAccForm, setShowAccForm] = useState(false);
  const [accForm, setAccForm] = useState({
    sku: '',
    name: '',
    category: 'Kancing',
    unit: 'PCS',
    stockQty: 100,
    minStock: 25,
    unitPrice: 1500,
    supplier: '',
  });

  const [showOrderForm, setShowOrderForm] = useState(false);
  const [orderForm, setOrderForm] = useState({
    spkNumber: orders[0]?.spkNumber || 'RESTOK-GUDANG',
    accessoryName: INITIAL_ACCESSORIES[0].name,
    supplier: INITIAL_ACCESSORIES[0].supplier,
    qty: 10,
    unit: 'PCS',
    unitPrice: 5000,
    etaDate: '2026-12-20',
  });

  const lastMutationAtRef = React.useRef<number>(0);

  const syncOperationsPartial = (patch: Record<string, unknown>) => {
    lastMutationAtRef.current = Date.now();
    fetch('/api/operations-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }).catch(() => {});
  };

  useEffect(() => {
    let active = true;
    try {
      const u = localStorage.getItem(UNITS_STORAGE_KEY);
      if (u) {
        const parsed = JSON.parse(u);
        if (Array.isArray(parsed)) setUnits(parsed);
      }
      const a = localStorage.getItem(ACCESSORIES_STORAGE_KEY);
      if (a) {
        const parsed = JSON.parse(a);
        if (Array.isArray(parsed)) setAccessories(parsed);
      }
      const o = localStorage.getItem(ACCESSORY_ORDERS_STORAGE_KEY);
      if (o) {
        const parsed = JSON.parse(o);
        if (Array.isArray(parsed)) setAccessoryOrders(parsed);
      }
    } catch {}

    const refreshFromServer = () => {
      const startedAt = Date.now();
      fetch(`/api/operations-sync?t=${Date.now()}`, { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          const payload = json?.data ?? json;
          if (!active || !payload || lastMutationAtRef.current > startedAt) return;
          if (Array.isArray(payload.units)) {
            setUnits(payload.units);
            try {
              localStorage.setItem(UNITS_STORAGE_KEY, JSON.stringify(payload.units));
            } catch {}
          }
          if (Array.isArray(payload.accessories)) {
            setAccessories(payload.accessories);
            try {
              localStorage.setItem(ACCESSORIES_STORAGE_KEY, JSON.stringify(payload.accessories));
            } catch {}
          }
          if (Array.isArray(payload.accessoryOrders)) {
            setAccessoryOrders(payload.accessoryOrders);
            try {
              localStorage.setItem(ACCESSORY_ORDERS_STORAGE_KEY, JSON.stringify(payload.accessoryOrders));
            } catch {}
          }
        })
        .catch(() => {});
    };

    refreshFromServer();

    const handleRealtime = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail || detail.type === 'OPERATIONS_SYNC_UPDATE' || detail.type === 'DB_MUTATED') {
        refreshFromServer();
      }
    };
    const handleFocus = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        refreshFromServer();
      }
    };

    window.addEventListener('alhijaz-realtime-event', handleRealtime);
    window.addEventListener('focus', handleFocus);

    return () => {
      active = false;
      window.removeEventListener('alhijaz-realtime-event', handleRealtime);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const filteredUnits = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return units;
    return units.filter(
      (u) =>
        u.code.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.category.toLowerCase().includes(q)
    );
  }, [units, searchQuery]);

  const filteredAccessories = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return accessories;
    return accessories.filter(
      (a) =>
        a.sku.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.supplier.toLowerCase().includes(q)
    );
  }, [accessories, searchQuery]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return accessoryOrders;
    return accessoryOrders.filter(
      (o) =>
        o.poNumber.toLowerCase().includes(q) ||
        o.spkNumber.toLowerCase().includes(q) ||
        o.accessoryName.toLowerCase().includes(q) ||
        o.supplier.toLowerCase().includes(q)
    );
  }, [accessoryOrders, searchQuery]);

  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitForm.code.trim() || !unitForm.name.trim()) return;
    const next: UnitItem = {
      id: `u-${Date.now()}`,
      code: unitForm.code.trim().toUpperCase(),
      name: unitForm.name.trim(),
      category: unitForm.category,
      conversionNote: unitForm.conversionNote.trim() || '-',
      isActive: true,
    };
    const updated = [next, ...units];
    setUnits(updated);
    try {
      localStorage.setItem(UNITS_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    syncOperationsPartial({ units: updated });
    setUnitForm({ code: '', name: '', category: 'Aksesoris & Packing', conversionNote: '' });
    setShowUnitForm(false);
  };

  const handleAddAccessory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accForm.name.trim()) return;
    const next: AccessoryItem = {
      id: `acc-${Date.now()}`,
      sku: accForm.sku.trim().toUpperCase() || `ACC-${String(accessories.length + 1).padStart(3, '0')}`,
      name: accForm.name.trim(),
      category: accForm.category.trim() || 'Aksesoris',
      unit: accForm.unit,
      stockQty: Number(accForm.stockQty) || 0,
      minStock: Number(accForm.minStock) || 0,
      unitPrice: Number(accForm.unitPrice) || 0,
      supplier: accForm.supplier.trim() || '-',
    };
    const updated = [next, ...accessories];
    setAccessories(updated);
    try {
      localStorage.setItem(ACCESSORIES_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    syncOperationsPartial({ accessories: updated });
    setAccForm({ sku: '', name: '', category: 'Kancing', unit: 'PCS', stockQty: 100, minStock: 25, unitPrice: 1500, supplier: '' });
    setShowAccForm(false);
  };

  const handleAddAccessoryOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderForm.accessoryName.trim()) return;
    const next: AccessoryOrderItem = {
      id: `apo-${Date.now()}`,
      poNumber: `PO-ACC-${new Date().toISOString().slice(0, 7).replace('-', '')}-${String(accessoryOrders.length + 1).padStart(2, '0')}`,
      spkNumber: orderForm.spkNumber.trim() || 'RESTOK-GUDANG',
      accessoryName: orderForm.accessoryName.trim(),
      supplier: orderForm.supplier.trim() || '-',
      qty: Number(orderForm.qty) || 1,
      unit: orderForm.unit,
      unitPrice: Number(orderForm.unitPrice) || 0,
      orderDate: new Date().toISOString().slice(0, 10),
      etaDate: orderForm.etaDate,
      status: 'Ordered',
    };
    const updated = [next, ...accessoryOrders];
    setAccessoryOrders(updated);
    try {
      localStorage.setItem(ACCESSORY_ORDERS_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    syncOperationsPartial({ accessoryOrders: updated });
    setShowOrderForm(false);
  };

  const handleMarkOrderReceived = (orderId: string) => {
    const updated = accessoryOrders.map((o) =>
      o.id === orderId ? { ...o, status: 'Received' as const } : o
    );
    setAccessoryOrders(updated);
    try {
      localStorage.setItem(ACCESSORY_ORDERS_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    syncOperationsPartial({ accessoryOrders: updated });
  };

  const meta = SECTION_META[activeSection];
  const HeaderIcon = meta.icon;

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
              <HeaderIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
                  Manage Inventory
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-[11px] font-semibold text-slate-500">ALHIJAZ GARMENT ERP</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">{meta.title}</h1>
              <p className="text-sm text-slate-500 mt-0.5">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari satuan, SKU, PO..."
                className="pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 w-56"
              />
            </div>

            {activeSection === 'mi_units' && (
              <button
                type="button"
                onClick={() => setShowUnitForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Tambah Unit
              </button>
            )}

            {activeSection === 'mi_accessories_list' && (
              <button
                type="button"
                onClick={() => setShowAccForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Tambah Aksesoris
              </button>
            )}

            {activeSection === 'mi_accessories_order' && (
              <button
                type="button"
                onClick={() => setShowOrderForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Buat PO Aksesoris
              </button>
            )}
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 mt-5 pt-4 border-t border-slate-100">
          {(Object.keys(SECTION_META) as ManageInventoryTab[]).map((tabKey) => {
            const item = SECTION_META[tabKey];
            const Icon = item.icon;
            const active = activeSection === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => onChangeSection(tabKey)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tabKey === 'mi_units'
                  ? 'Units'
                  : tabKey === 'mi_accessories_list'
                    ? 'Accessories List'
                    : 'Accessories Order'}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. UNITS */}
      {activeSection === 'mi_units' && (
        <div className="space-y-4">
          {showUnitForm && (
            <form
              onSubmit={handleAddUnit}
              className="bg-white rounded-2xl border border-orange-200 p-5 grid grid-cols-1 md:grid-cols-4 gap-4 shadow-xs"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Unit</label>
                <input
                  type="text"
                  required
                  value={unitForm.code}
                  onChange={(e) => setUnitForm({ ...unitForm, code: e.target.value })}
                  placeholder="Contoh: DZN"
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Satuan</label>
                <input
                  type="text"
                  required
                  value={unitForm.name}
                  onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
                  placeholder="Contoh: Lusin (Dozen)"
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                <select
                  value={unitForm.category}
                  onChange={(e) => setUnitForm({ ...unitForm, category: e.target.value as UnitItem['category'] })}
                  className="erp-input"
                >
                  <option value="Kain & Bahan">Kain &amp; Bahan</option>
                  <option value="Aksesoris & Packing">Aksesoris &amp; Packing</option>
                  <option value="Produksi">Produksi</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Keterangan Konversi</label>
                <input
                  type="text"
                  value={unitForm.conversionNote}
                  onChange={(e) => setUnitForm({ ...unitForm, conversionNote: e.target.value })}
                  placeholder="1 Lusin = 12 Pcs"
                  className="erp-input"
                />
              </div>
              <div className="md:col-span-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowUnitForm(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Unit
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="px-4 py-3">Kode</th>
                    <th className="px-4 py-3">Nama Satuan</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Konversi / Catatan</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredUnits.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-bold text-orange-700">{u.code}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{u.name}</td>
                      <td className="px-4 py-3 text-slate-700">{u.category}</td>
                      <td className="px-4 py-3 text-slate-600">{u.conversionNote}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Aktif
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. ACCESSORIES LIST */}
      {activeSection === 'mi_accessories_list' && (
        <div className="space-y-4">
          {showAccForm && (
            <form
              onSubmit={handleAddAccessory}
              className="bg-white rounded-2xl border border-orange-200 p-5 grid grid-cols-1 md:grid-cols-4 gap-4 shadow-xs"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">SKU / Kode</label>
                <input
                  type="text"
                  value={accForm.sku}
                  onChange={(e) => setAccForm({ ...accForm, sku: e.target.value })}
                  placeholder="ACC-KNC-02"
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Aksesoris</label>
                <input
                  type="text"
                  required
                  value={accForm.name}
                  onChange={(e) => setAccForm({ ...accForm, name: e.target.value })}
                  placeholder="Contoh: Karet Elastis 2cm"
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                <input
                  type="text"
                  value={accForm.category}
                  onChange={(e) => setAccForm({ ...accForm, category: e.target.value })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Satuan (Unit)</label>
                <select
                  value={accForm.unit}
                  onChange={(e) => setAccForm({ ...accForm, unit: e.target.value })}
                  className="erp-input"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.code}>
                      {u.code} - {u.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Stok Awal</label>
                <input
                  type="number"
                  value={accForm.stockQty}
                  onChange={(e) => setAccForm({ ...accForm, stockQty: Number(e.target.value) })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Min. Stok Alert</label>
                <input
                  type="number"
                  value={accForm.minStock}
                  onChange={(e) => setAccForm({ ...accForm, minStock: Number(e.target.value) })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Satuan (Rp)</label>
                <input
                  type="number"
                  value={accForm.unitPrice}
                  onChange={(e) => setAccForm({ ...accForm, unitPrice: Number(e.target.value) })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier Utama</label>
                <input
                  type="text"
                  value={accForm.supplier}
                  onChange={(e) => setAccForm({ ...accForm, supplier: e.target.value })}
                  placeholder="Nama toko / supplier"
                  className="erp-input"
                />
              </div>
              <div className="md:col-span-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAccForm(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Aksesoris
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Nama Aksesoris</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3 text-right">Stok</th>
                    <th className="px-4 py-3 text-right">Min. Stok</th>
                    <th className="px-4 py-3 text-right">Harga / Unit</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredAccessories.map((a) => {
                    const isLow = a.stockQty <= a.minStock;
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 font-bold text-orange-700">{a.sku}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{a.name}</td>
                        <td className="px-4 py-3 text-slate-700">{a.category}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900">
                          {a.stockQty} {a.unit}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {a.minStock} {a.unit}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-800">
                          {formatRupiah(a.unitPrice)}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{a.supplier}</td>
                        <td className="px-4 py-3">
                          {isLow ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                              <AlertTriangle className="h-3.5 w-3.5" /> Stok Menipis
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Package className="h-3.5 w-3.5" /> Aman
                            </span>
                          )}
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

      {/* 3. ACCESSORIES ORDER */}
      {activeSection === 'mi_accessories_order' && (
        <div className="space-y-4">
          {showOrderForm && (
            <form
              onSubmit={handleAddAccessoryOrder}
              className="bg-white rounded-2xl border border-orange-200 p-5 grid grid-cols-1 md:grid-cols-4 gap-4 shadow-xs"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Untuk SPK / Restok</label>
                <input
                  type="text"
                  value={orderForm.spkNumber}
                  onChange={(e) => setOrderForm({ ...orderForm, spkNumber: e.target.value })}
                  placeholder="SPK-AHG-... atau RESTOK-GUDANG"
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Aksesoris</label>
                <input
                  type="text"
                  required
                  value={orderForm.accessoryName}
                  onChange={(e) => setOrderForm({ ...orderForm, accessoryName: e.target.value })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier</label>
                <input
                  type="text"
                  value={orderForm.supplier}
                  onChange={(e) => setOrderForm({ ...orderForm, supplier: e.target.value })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Qty &amp; Unit</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    value={orderForm.qty}
                    onChange={(e) => setOrderForm({ ...orderForm, qty: Number(e.target.value) })}
                    className="erp-input"
                  />
                  <select
                    value={orderForm.unit}
                    onChange={(e) => setOrderForm({ ...orderForm, unit: e.target.value })}
                    className="erp-input w-28"
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.code}>
                        {u.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Harga / Unit (Rp)</label>
                <input
                  type="number"
                  value={orderForm.unitPrice}
                  onChange={(e) => setOrderForm({ ...orderForm, unitPrice: Number(e.target.value) })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Estimasi Tiba (ETA)</label>
                <input
                  type="date"
                  value={orderForm.etaDate}
                  onChange={(e) => setOrderForm({ ...orderForm, etaDate: e.target.value })}
                  className="erp-input"
                />
              </div>
              <div className="md:col-span-2 flex items-end justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowOrderForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Kirim PO Aksesoris
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="px-4 py-3">No. PO</th>
                    <th className="px-4 py-3">SPK / Tujuan</th>
                    <th className="px-4 py-3">Aksesoris</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3 text-right">Qty</th>
                    <th className="px-4 py-3 text-right">Total Nilai</th>
                    <th className="px-4 py-3">ETA</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-bold text-orange-700">{o.poNumber}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{o.spkNumber}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{o.accessoryName}</td>
                      <td className="px-4 py-3 text-slate-600">{o.supplier}</td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {o.qty} {o.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">
                        {formatRupiah(o.qty * o.unitPrice)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{o.etaDate}</td>
                      <td className="px-4 py-3">
                        {o.status === 'Received' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Diterima
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            <Clock className="h-3.5 w-3.5" /> {o.status}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {o.status !== 'Received' && (
                          <button
                            type="button"
                            onClick={() => handleMarkOrderReceived(o.id)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer"
                          >
                            Terima Barang
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
