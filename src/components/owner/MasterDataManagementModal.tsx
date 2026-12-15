'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Database,
  Layers,
  Shirt,
  Printer,
  Palette,
  Scissors,
  CheckCircle2,
  Plus,
  Pencil,
  Trash2,
  Search,
  Save,
  RefreshCw,
  TrendingUp,
  Tag,
  DollarSign,
  Package,
  ShieldCheck,
  AlertCircle,
  Clock,
  Sparkles,
  Sliders,
  Percent,
  FileSpreadsheet,
  Users,
  Building2,
  Phone,
  MessageCircle,
  MapPin,
  Briefcase,
  ChevronRight,
  Eye,
  SlidersHorizontal,
  ExternalLink,
  Info
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import {
  BusinessCategory,
  MasterProduct,
  MasterMaterial,
  MasterSupplier,
  MasterServiceRate,
  MasterCustomer,
  MasterEmployeeLabor,
  MasterLaborRate,
  ProductBomItem,
  SizeChartItem,
  MasterDataArchitectureState
} from '@/lib/masterDataTypes';
import {
  getStoredMasterData,
  saveStoredMasterData,
  fetchMasterDataFromServer,
  saveMasterDataToServer,
  resetMasterDataToDefault
} from '@/lib/masterDataService';
import { SmartBomBuilderModal } from '@/components/owner/SmartBomBuilderModal';

interface MasterDataManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
}

export const MasterDataManagementModal: React.FC<MasterDataManagementModalProps> = ({
  isOpen,
  onClose,
  currentRole,
}) => {
  const isOwner = currentRole === 'owner';

  // 5 Menu Utama sesuai spesifikasi sistem konveksi
  const [activeTab, setActiveTab] = useState<'PRODUCTS' | 'MATERIALS_SUPPLIERS' | 'SERVICES' | 'CUSTOMERS' | 'LABOR'>('PRODUCTS');
  
  // Sub-tabs
  const [productCategoryFilter, setProductCategoryFilter] = useState<'ALL' | BusinessCategory>('ALL');
  const [materialSubTab, setMaterialSubTab] = useState<'FABRIC' | 'ACCESSORY' | 'SUPPLIER'>('FABRIC');
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState<'ALL' | 'SABLON' | 'BORDIR' | 'FINISHING_MAKLON'>('ALL');
  const [laborSubTab, setLaborSubTab] = useState<'RATES' | 'OPERATORS'>('RATES');

  // State Master Data Terpusat
  const [masterState, setMasterState] = useState<MasterDataArchitectureState>(() => getStoredMasterData());
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal Detail BOM & Size Chart
  const [selectedProductBom, setSelectedProductBom] = useState<MasterProduct | null>(null);
  const [selectedProductSizeChart, setSelectedProductSizeChart] = useState<MasterProduct | null>(null);

  // Edit / Add Modal Inner States
  const [editingProduct, setEditingProduct] = useState<Partial<MasterProduct> | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<Partial<MasterMaterial> | null>(null);
  const [editingSupplier, setEditingSupplier] = useState<Partial<MasterSupplier> | null>(null);
  const [editingService, setEditingService] = useState<Partial<MasterServiceRate> | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Partial<MasterCustomer> | null>(null);
  const [editingLaborRate, setEditingLaborRate] = useState<Partial<MasterLaborRate> | null>(null);
  const [editingOperator, setEditingOperator] = useState<Partial<MasterEmployeeLabor> | null>(null);

  // Fetch data segar dari server saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;
    setIsLoading(true);
    fetchMasterDataFromServer()
      .then((data) => {
        if (data) setMasterState(data);
      })
      .finally(() => setIsLoading(false));
  }, [isOpen]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Simpan perubahan ke State Lokal dan Server VPS
  const handlePersistState = async (updated: MasterDataArchitectureState) => {
    setMasterState({ ...updated });
    saveStoredMasterData(updated);
    if (isOwner) {
      await saveMasterDataToServer(updated);
    }
  };

  // Quick Inline Edit Harga / Nilai
  const handleInlineUpdate = (section: keyof MasterDataArchitectureState, id: string, field: string, val: any) => {
    if (!isOwner) return;
    const list = masterState[section];
    if (Array.isArray(list)) {
      const nextList = list.map((item: any) => {
        if (item.id === id) {
          return { ...item, [field]: val, updatedAt: new Date().toISOString() };
        }
        return item;
      });
      const nextState = { ...masterState, [section]: nextList };
      handlePersistState(nextState);
      showToast('Perubahan tarif berhasil disimpan otomatis.');
    }
  };

  // Delete Item
  const handleDeleteItem = (section: keyof MasterDataArchitectureState, id: string, label: string) => {
    if (!isOwner) return;
    if (!confirm(`Hapus data ${label}? Data yang terhapus tidak dapat dikembalikan.`)) return;
    const list = masterState[section];
    if (Array.isArray(list)) {
      const nextList = list.filter((item: any) => item.id !== id);
      const nextState = { ...masterState, [section]: nextList };
      handlePersistState(nextState);
      showToast(`${label} berhasil dihapus.`);
    }
  };

  // Reset Default
  const handleResetDefault = () => {
    if (!isOwner) return;
    if (confirm('⚠️ PERINGATAN OWNER:\n\nApakah Anda yakin ingin me-reset seluruh konfigurasi Master Data, BOM, dan Tarif ke nilai bawaan standar workshop konveksi?')) {
      const reset = resetMasterDataToDefault();
      setMasterState(reset);
      showToast('Master data berhasil di-reset ke standar bawaan konveksi.');
    }
  };

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return (masterState.products || []).filter((p) => {
      const matchCat = productCategoryFilter === 'ALL' || p.categoryId === productCategoryFilter;
      const q = searchQuery.toLowerCase();
      const matchSearch =
        p.name.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [masterState.products, productCategoryFilter, searchQuery]);

  // Filtered Materials
  const filteredMaterials = useMemo(() => {
    return (masterState.materials || []).filter((m) => {
      const matchType = m.materialType === materialSubTab;
      const q = searchQuery.toLowerCase();
      const matchSearch =
        m.name.toLowerCase().includes(q) ||
        (m.code && m.code.toLowerCase().includes(q)) ||
        (m.colorVariant && m.colorVariant.toLowerCase().includes(q));
      return matchType && matchSearch;
    });
  }, [masterState.materials, materialSubTab, searchQuery]);

  // Filtered Suppliers
  const filteredSuppliers = useMemo(() => {
    return (masterState.suppliers || []).filter((s) => {
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.picName.toLowerCase().includes(q) ||
        s.picWhatsapp.includes(q) ||
        s.address.toLowerCase().includes(q)
      );
    });
  }, [masterState.suppliers, searchQuery]);

  // Filtered Services
  const filteredServices = useMemo(() => {
    return (masterState.serviceRates || []).filter((s) => {
      const matchCat = serviceCategoryFilter === 'ALL' || s.category === serviceCategoryFilter;
      const q = searchQuery.toLowerCase();
      return matchCat && (s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q));
    });
  }, [masterState.serviceRates, serviceCategoryFilter, searchQuery]);

  // Filtered Customers
  const filteredCustomers = useMemo(() => {
    return (masterState.customers || []).filter((c) => {
      const q = searchQuery.toLowerCase();
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.organization && c.organization.toLowerCase().includes(q)) ||
        c.whatsapp.includes(q) ||
        c.shippingAddress.toLowerCase().includes(q)
      );
    });
  }, [masterState.customers, searchQuery]);

  // Filtered Labor Rates & Operators
  const filteredLaborRates = useMemo(() => {
    return (masterState.laborRates || []).filter((r) => {
      const q = searchQuery.toLowerCase();
      return (
        r.productType.toLowerCase().includes(q) ||
        r.processType.toLowerCase().includes(q) ||
        (r.notes && r.notes.toLowerCase().includes(q))
      );
    });
  }, [masterState.laborRates, searchQuery]);

  const filteredOperators = useMemo(() => {
    return (masterState.laborEmployees || []).filter((e) => {
      const q = searchQuery.toLowerCase();
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q) ||
        e.division.toLowerCase().includes(q)
      );
    });
  }, [masterState.laborEmployees, searchQuery]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-2 sm:p-4 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-7xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh]">
        
        {/* HEADER MODAL */}
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 px-6 py-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-md shrink-0">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black tracking-tight text-white">
                  Master Data Terpusat & Arsitektur Biaya Konveksi
                </h2>
                <span className="text-[10px] font-black bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" />
                  {isOwner ? 'Owner Access' : 'Read Only'}
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                Single Source of Truth: Katalog Model, BOM, Size Chart, Bahan & Supplier, Jasa, Pelanggan CRM, dan Upah Borongan SDM.
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {isOwner && (
              <button
                type="button"
                onClick={handleResetDefault}
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-300 transition-colors flex items-center gap-1 cursor-pointer"
                title="Reset seluruh master data ke nilai standar bawaan pabrik"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Reset Standar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 5 CORE NAVIGATION TABS */}
        <div className="bg-slate-100/90 border-b border-slate-200 px-6 pt-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => { setActiveTab('PRODUCTS'); setSearchQuery(''); }}
              className={`px-4 py-2.5 text-xs font-black rounded-t-xl transition-all flex items-center gap-2 border-t-2 ${
                activeTab === 'PRODUCTS'
                  ? 'bg-white text-indigo-900 border-indigo-600 shadow-2xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-200/60'
              }`}
            >
              <Shirt className="h-4 w-4 text-indigo-600" />
              <span>1. Produk & BOM (Size Chart)</span>
              <span className="text-[10px] bg-indigo-100 text-indigo-800 px-1.5 py-0.2 rounded-md font-bold">
                {masterState.products?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('MATERIALS_SUPPLIERS'); setSearchQuery(''); }}
              className={`px-4 py-2.5 text-xs font-black rounded-t-xl transition-all flex items-center gap-2 border-t-2 ${
                activeTab === 'MATERIALS_SUPPLIERS'
                  ? 'bg-white text-teal-900 border-teal-600 shadow-2xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-200/60'
              }`}
            >
              <Package className="h-4 w-4 text-teal-600" />
              <span>2. Bahan, Aksesoris & Supplier</span>
              <span className="text-[10px] bg-teal-100 text-teal-800 px-1.5 py-0.2 rounded-md font-bold">
                {masterState.materials?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('SERVICES'); setSearchQuery(''); }}
              className={`px-4 py-2.5 text-xs font-black rounded-t-xl transition-all flex items-center gap-2 border-t-2 ${
                activeTab === 'SERVICES'
                  ? 'bg-white text-purple-900 border-purple-600 shadow-2xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-200/60'
              }`}
            >
              <Palette className="h-4 w-4 text-purple-600" />
              <span>3. Jasa Sablon, Bordir & Maklon</span>
              <span className="text-[10px] bg-purple-100 text-purple-800 px-1.5 py-0.2 rounded-md font-bold">
                {masterState.serviceRates?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('CUSTOMERS'); setSearchQuery(''); }}
              className={`px-4 py-2.5 text-xs font-black rounded-t-xl transition-all flex items-center gap-2 border-t-2 ${
                activeTab === 'CUSTOMERS'
                  ? 'bg-white text-blue-900 border-blue-600 shadow-2xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-200/60'
              }`}
            >
              <Users className="h-4 w-4 text-blue-600" />
              <span>4. Pelanggan CRM & Piutang</span>
              <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.2 rounded-md font-bold">
                {masterState.customers?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('LABOR'); setSearchQuery(''); }}
              className={`px-4 py-2.5 text-xs font-black rounded-t-xl transition-all flex items-center gap-2 border-t-2 ${
                activeTab === 'LABOR'
                  ? 'bg-white text-amber-900 border-amber-600 shadow-2xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-200/60'
              }`}
            >
              <Scissors className="h-4 w-4 text-amber-600" />
              <span>5. SDM & Upah Borongan</span>
              <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded-md font-bold">
                {masterState.laborRates?.length || 0}
              </span>
            </button>
          </div>

          {/* SEARCH BAR */}
          <div className="relative pb-2 sm:pb-0">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari data master..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 w-52 sm:w-64"
            />
          </div>
        </div>

        {/* TOAST NOTIFIKASI */}
        {toastMessage && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-150">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* BODY CONTENT BERDASARKAN TAB */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">

          {/* ======================================================== */}
          {/* TAB 1: MASTER PRODUK / KATALOG MODEL (with BOM & SIZE CHART) */}
          {/* ======================================================== */}
          {activeTab === 'PRODUCTS' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">Filter Kategori:</span>
                  <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                    {(['ALL', 'KONVEKSI', 'SUBLIME', 'PERCETAKAN'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setProductCategoryFilter(cat)}
                        className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                          productCategoryFilter === cat
                            ? 'bg-white text-indigo-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {cat === 'ALL' ? 'Semua Kategori' : cat}
                      </button>
                    ))}
                  </div>
                </div>

                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct({
                        id: `prod-${Date.now()}`,
                        sku: `KNV-0${(masterState.products?.length || 0) + 1}`,
                        name: '',
                        categoryId: 'KONVEKSI',
                        unit: 'pcs',
                        minOrderQty: 12,
                        baseCost: 0,
                        baseSellingPrice: 0,
                        defaultProfitMarginPct: 38,
                        isActive: true,
                        bom: [],
                        sizeChart: [],
                      });
                    }}
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tambah Model Produk Baru</span>
                  </button>
                )}
              </div>

              {/* TABEL MASTER PRODUK */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead className="bg-slate-100/90 text-slate-700 font-black uppercase tracking-wider text-[11px] border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Kode SKU</th>
                      <th className="py-3 px-4">Nama Produk & Model</th>
                      <th className="py-3 px-4">Kategori</th>
                      <th className="py-3 px-4 text-center">BOM Bahan (1 pcs)</th>
                      <th className="py-3 px-4 text-center">Size Chart</th>
                      <th className="py-3 px-4 text-right">Dasar HPP (BOM)</th>
                      <th className="py-3 px-4 text-right">Harga Jual Acuan</th>
                      <th className="py-3 px-4 text-center">Margin</th>
                      <th className="py-3 px-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredProducts.map((p) => {
                      const bomItemsCount = p.bom?.length || 0;
                      const hasSizeChart = p.sizeChart && p.sizeChart.length > 0;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-indigo-700">
                            {p.sku || p.code || 'SKU-00'}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 block">{p.name}</span>
                            <span className="text-[11px] text-slate-500 line-clamp-1">{p.description}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-200">
                              {p.categoryId}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedProductBom(p)}
                              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 mx-auto"
                            >
                              <FileSpreadsheet className="h-3.5 w-3.5 text-amber-600" />
                              <span>{bomItemsCount > 0 ? `${bomItemsCount} Komponen` : '+ Set BOM'}</span>
                            </button>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedProductSizeChart(p)}
                              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 mx-auto"
                            >
                              <Shirt className="h-3.5 w-3.5 text-indigo-600" />
                              <span>{hasSizeChart ? 'Lihat Matriks' : '+ Set Ukuran'}</span>
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                            {formatRupiah(p.baseCost)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {isOwner ? (
                              <input
                                type="number"
                                defaultValue={p.baseSellingPrice}
                                onBlur={(e) => handleInlineUpdate('products', p.id, 'baseSellingPrice', Number(e.target.value))}
                                className="w-28 text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-slate-900 focus:bg-white focus:ring-1 focus:ring-indigo-500 text-xs"
                              />
                            ) : (
                              <span className="font-mono font-bold text-slate-900">{formatRupiah(p.baseSellingPrice)}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-emerald-700">
                            {p.defaultProfitMarginPct}%
                          </td>
                          <td className="py-3 px-4 text-center">
                            {isOwner && (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingProduct(p)}
                                  className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                  title="Edit Produk"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem('products', p.id, p.name)}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                  title="Hapus Produk"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: MASTER BAHAN BAKU, AKSESORIS & SUPPLIER */}
          {/* ======================================================== */}
          {activeTab === 'MATERIALS_SUPPLIERS' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">Pilih Data:</span>
                  <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setMaterialSubTab('FABRIC')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                        materialSubTab === 'FABRIC'
                          ? 'bg-white text-teal-900 shadow-2xs font-extrabold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Kain & Bahan Baku ({masterState.materials?.filter(m => m.materialType === 'FABRIC').length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setMaterialSubTab('ACCESSORY')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                        materialSubTab === 'ACCESSORY'
                          ? 'bg-white text-teal-900 shadow-2xs font-extrabold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Aksesoris & Penolong ({masterState.materials?.filter(m => m.materialType === 'ACCESSORY').length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setMaterialSubTab('SUPPLIER')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                        materialSubTab === 'SUPPLIER'
                          ? 'bg-white text-teal-900 shadow-2xs font-extrabold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Daftar Toko / Supplier ({masterState.suppliers?.length || 0})
                    </button>
                  </div>
                </div>

                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      if (materialSubTab === 'SUPPLIER') {
                        setEditingSupplier({
                          id: `sup-${Date.now()}`,
                          code: `SUP-0${(masterState.suppliers?.length || 0) + 1}`,
                          name: '',
                          picName: '',
                          picWhatsapp: '',
                          address: '',
                          paymentTerms: 'TEMPO_30_HARI',
                          isActive: true,
                        });
                      } else {
                        setEditingMaterial({
                          id: `mat-${Date.now()}`,
                          code: materialSubTab === 'FABRIC' ? 'KAN-NEW' : 'ACC-NEW',
                          name: '',
                          materialType: materialSubTab,
                          unit: materialSubTab === 'FABRIC' ? 'meter' : 'pcs',
                          purchasePricePerUnit: 0,
                          conversionRatioToPcs: 1,
                          isActive: true,
                        });
                      }
                    }}
                    className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      {materialSubTab === 'SUPPLIER' ? 'Tambah Supplier Baru' : `Tambah ${materialSubTab === 'FABRIC' ? 'Kain' : 'Aksesoris'} Baru`}
                    </span>
                  </button>
                )}
              </div>

              {/* SUB TAB KAIN & AKSESORIS */}
              {materialSubTab !== 'SUPPLIER' && (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs text-slate-700 border-collapse">
                    <thead className="bg-slate-100/90 text-slate-700 font-black uppercase tracking-wider text-[11px] border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Kode</th>
                        <th className="py-3 px-4">Nama Bahan / Aksesoris</th>
                        <th className="py-3 px-4">Varian Warna / Spesifikasi</th>
                        <th className="py-3 px-4">Satuan</th>
                        <th className="py-3 px-4 text-right">Harga Beli Dasar</th>
                        <th className="py-3 px-4 text-center">Konsumsi per Pcs</th>
                        <th className="py-3 px-4">Toko / Supplier</th>
                        <th className="py-3 px-4 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {filteredMaterials.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-teal-700">{m.code}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">{m.name}</td>
                          <td className="py-3 px-4 text-slate-600">{m.colorVariant || m.notes || '-'}</td>
                          <td className="py-3 px-4 uppercase font-bold text-slate-500">{m.unit}</td>
                          <td className="py-3 px-4 text-right">
                            {isOwner ? (
                              <div className="flex flex-col items-end">
                                <input
                                  type="number"
                                  defaultValue={m.purchasePricePerUnit}
                                  onBlur={(e) => handleInlineUpdate('materials', m.id, 'purchasePricePerUnit', Number(e.target.value))}
                                  className="w-28 text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-slate-900 focus:bg-white focus:ring-1 focus:ring-teal-500 text-xs"
                                />
                                {m.unit === 'yard' && (
                                  <span className="text-[10px] text-teal-700 font-bold mt-0.5">
                                    ≈ {formatRupiah(Math.round(m.purchasePricePerUnit / 0.9144))} / m
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-col items-end">
                                <span className="font-mono font-bold text-slate-900">{formatRupiah(m.purchasePricePerUnit)}</span>
                                {m.unit === 'yard' && (
                                  <span className="text-[10px] text-teal-700 font-bold">
                                    ≈ {formatRupiah(Math.round(m.purchasePricePerUnit / 0.9144))} / m
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-slate-700">
                            {m.conversionRatioToPcs || 1} {m.unit}
                          </td>
                          <td className="py-3 px-4 text-slate-600">{m.supplierName || '-'}</td>
                          <td className="py-3 px-4 text-center">
                            {isOwner && (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingMaterial(m)}
                                  className="p-1 text-slate-500 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem('materials', m.id, m.name)}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* SUB TAB SUPPLIER */}
              {materialSubTab === 'SUPPLIER' && (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs text-slate-700 border-collapse">
                    <thead className="bg-slate-100/90 text-slate-700 font-black uppercase tracking-wider text-[11px] border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Kode</th>
                        <th className="py-3 px-4">Nama Toko / Supplier</th>
                        <th className="py-3 px-4">PIC / Kontak WhatsApp</th>
                        <th className="py-3 px-4">Alamat Gudang / Toko</th>
                        <th className="py-3 px-4">Syarat Pembayaran</th>
                        <th className="py-3 px-4">Catatan</th>
                        <th className="py-3 px-4 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {filteredSuppliers.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-teal-700">{s.code}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">{s.name}</td>
                          <td className="py-3 px-4">
                            <span className="block font-bold text-slate-800">{s.picName}</span>
                            <a
                              href={`https://wa.me/${s.picWhatsapp.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-emerald-600 hover:underline flex items-center gap-1 font-mono"
                            >
                              <MessageCircle className="h-3 w-3" />
                              {s.picWhatsapp}
                            </a>
                          </td>
                          <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{s.address}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-teal-50 text-teal-800 border border-teal-200">
                              {s.paymentTerms}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">{s.notes || '-'}</td>
                          <td className="py-3 px-4 text-center">
                            {isOwner && (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingSupplier(s)}
                                  className="p-1 text-slate-500 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem('suppliers', s.id, s.name)}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: MASTER JASA SABLON, BORDIR & MAKLON */}
          {/* ======================================================== */}
          {activeTab === 'SERVICES' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">Filter Jasa:</span>
                  <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                    {(['ALL', 'SABLON', 'BORDIR', 'FINISHING_MAKLON'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setServiceCategoryFilter(cat)}
                        className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                          serviceCategoryFilter === cat
                            ? 'bg-white text-purple-900 shadow-2xs font-extrabold'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {cat === 'ALL' ? 'Semua Jasa' : cat.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingService({
                        id: `srv-${Date.now()}`,
                        code: 'SRV-NEW',
                        name: '',
                        category: 'SABLON',
                        billingBasis: 'PER_TITIK',
                        ratePerUnit: 0,
                        isActive: true,
                      });
                    }}
                    className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tambah Tarif Jasa Baru</span>
                  </button>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead className="bg-slate-100/90 text-slate-700 font-black uppercase tracking-wider text-[11px] border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Kode Jasa</th>
                      <th className="py-3 px-4">Kategori</th>
                      <th className="py-3 px-4">Nama Layanan Jasa</th>
                      <th className="py-3 px-4">Basis Penghitungan Tarif</th>
                      <th className="py-3 px-4 text-right">Tarif Satuan (Rp)</th>
                      <th className="py-3 px-4">Keterangan Teknis</th>
                      <th className="py-3 px-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredServices.map((srv) => (
                      <tr key={srv.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-purple-700">{srv.code}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-50 text-purple-800 border border-purple-200">
                            {srv.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">{srv.name}</td>
                        <td className="py-3 px-4 font-bold text-slate-600">{srv.billingBasis.replace('_', ' ')}</td>
                        <td className="py-3 px-4 text-right">
                          {isOwner ? (
                            <input
                              type="number"
                              defaultValue={srv.ratePerUnit}
                              onBlur={(e) => handleInlineUpdate('serviceRates', srv.id, 'ratePerUnit', Number(e.target.value))}
                              className="w-28 text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-slate-900 focus:bg-white focus:ring-1 focus:ring-purple-500 text-xs"
                            />
                          ) : (
                            <span className="font-mono font-bold text-slate-900">{formatRupiah(srv.ratePerUnit)}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">{srv.description || '-'}</td>
                        <td className="py-3 px-4 text-center">
                          {isOwner && (
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingService(srv)}
                                className="p-1 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem('serviceRates', srv.id, srv.name)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 4: MASTER PELANGGAN (CUSTOMER CRM & PIUTANG) */}
          {/* ======================================================== */}
          {activeTab === 'CUSTOMERS' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">Database Pelanggan CRM:</span>
                  <span className="text-xs font-black text-blue-900 bg-blue-100 px-2 py-0.5 rounded-lg">
                    {filteredCustomers.length} Klien Terdaftar
                  </span>
                </div>

                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCustomer({
                        id: `cust-${Date.now()}`,
                        code: `CUST-00${(masterState.customers?.length || 0) + 1}`,
                        fullName: '',
                        customerType: 'KOMUNITAS',
                        whatsapp: '',
                        shippingAddress: '',
                        expeditionPreference: 'J&T Cargo',
                        totalOrdersCount: 0,
                        outstandingReceivable: 0,
                        isActive: true,
                      });
                    }}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tambah Pelanggan Baru</span>
                  </button>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead className="bg-slate-100/90 text-slate-700 font-black uppercase tracking-wider text-[11px] border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">ID Klien</th>
                      <th className="py-3 px-4">Nama Lengkap & Organisasi</th>
                      <th className="py-3 px-4">Tipe Klien</th>
                      <th className="py-3 px-4">Kontak WhatsApp</th>
                      <th className="py-3 px-4">Alamat Pengiriman & Ekspedisi</th>
                      <th className="py-3 px-4 text-center">Riwayat Order</th>
                      <th className="py-3 px-4 text-right">Status Piutang (Rp)</th>
                      <th className="py-3 px-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredCustomers.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-blue-700">{c.code}</td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 block">{c.fullName}</span>
                          <span className="text-[11px] text-slate-500">{c.organization || 'Pribadi'}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-50 text-blue-800 border border-blue-200">
                            {c.customerType}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <a
                            href={`https://wa.me/${c.whatsapp.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-emerald-600 hover:underline flex items-center gap-1 font-mono font-bold"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            {c.whatsapp}
                          </a>
                        </td>
                        <td className="py-3 px-4 max-w-xs truncate text-slate-600">
                          {c.shippingAddress} ({c.expeditionPreference || 'J&T'})
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-700">
                          {c.totalOrdersCount} SPK
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold">
                          {c.outstandingReceivable > 0 ? (
                            <span className="text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                              {formatRupiah(c.outstandingReceivable)}
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-normal">Lunas (Rp 0)</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isOwner && (
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingCustomer(c)}
                                className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem('customers', c.id, c.fullName)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 5: MASTER SDM & TARIF UPAH BORONGAN (LABOR COSTING) */}
          {/* ======================================================== */}
          {activeTab === 'LABOR' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">Pilihan Sub-Menu:</span>
                  <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setLaborSubTab('RATES')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                        laborSubTab === 'RATES'
                          ? 'bg-white text-amber-900 shadow-2xs font-extrabold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Tarif Upah Borongan per Proses ({masterState.laborRates?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLaborSubTab('OPERATORS')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                        laborSubTab === 'OPERATORS'
                          ? 'bg-white text-amber-900 shadow-2xs font-extrabold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Daftar Operator & Skema Gaji ({masterState.laborEmployees?.length || 0})
                    </button>
                  </div>
                </div>

                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      if (laborSubTab === 'RATES') {
                        setEditingLaborRate({
                          id: `lbr-${Date.now()}`,
                          processType: 'SEWING',
                          productType: '',
                          complexityLevel: 'STANDARD',
                          ratePerPcs: 0,
                          isActive: true,
                        });
                      } else {
                        setEditingOperator({
                          id: `emp-${Date.now()}`,
                          employeeCode: `EMP-0${(masterState.laborEmployees?.length || 0) + 1}`,
                          fullName: '',
                          division: 'JAHIT',
                          wageType: 'BORONGAN',
                          monthlyBaseSalary: 0,
                          isActive: true,
                        });
                      }
                    }}
                    className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{laborSubTab === 'RATES' ? 'Tambah Tarif Borongan' : 'Tambah Operator'}</span>
                  </button>
                )}
              </div>

              {/* SUB TAB TARIF BORONGAN */}
              {laborSubTab === 'RATES' && (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs text-slate-700 border-collapse">
                    <thead className="bg-slate-100/90 text-slate-700 font-black uppercase tracking-wider text-[11px] border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Proses Kerja</th>
                        <th className="py-3 px-4">Jenis Produk Pakaian</th>
                        <th className="py-3 px-4">Tingkat Kesulitan</th>
                        <th className="py-3 px-4 text-right">Tarif Upah Borongan (/pcs)</th>
                        <th className="py-3 px-4">Deskripsi / SOP Jahit</th>
                        <th className="py-3 px-4 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {filteredLaborRates.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-900 border border-amber-200">
                              {r.processType}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900">{r.productType}</td>
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-600">{r.complexityLevel}</span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {isOwner ? (
                              <input
                                type="number"
                                defaultValue={r.ratePerPcs}
                                onBlur={(e) => handleInlineUpdate('laborRates', r.id, 'ratePerPcs', Number(e.target.value))}
                                className="w-28 text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-slate-900 focus:bg-white focus:ring-1 focus:ring-amber-500 text-xs"
                              />
                            ) : (
                              <span className="font-mono font-bold text-slate-900">{formatRupiah(r.ratePerPcs)}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">{r.notes || '-'}</td>
                          <td className="py-3 px-4 text-center">
                            {isOwner && (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingLaborRate(r)}
                                  className="p-1 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem('laborRates', r.id, `${r.processType} ${r.productType}`)}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* SUB TAB DAFTAR OPERATOR & GAJI */}
              {laborSubTab === 'OPERATORS' && (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs text-slate-700 border-collapse">
                    <thead className="bg-slate-100/90 text-slate-700 font-black uppercase tracking-wider text-[11px] border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">NIK</th>
                        <th className="py-3 px-4">Nama Operator</th>
                        <th className="py-3 px-4">Divisi Kerja</th>
                        <th className="py-3 px-4">Skema Penggajian</th>
                        <th className="py-3 px-4 text-right">Gaji Pokok (Jika Bulanan)</th>
                        <th className="py-3 px-4 text-center">Status</th>
                        <th className="py-3 px-4 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {filteredOperators.map((op) => (
                        <tr key={op.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-amber-700">{op.employeeCode}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">{op.fullName}</td>
                          <td className="py-3 px-4 font-bold text-slate-600">{op.division}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              op.wageType === 'BORONGAN'
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-blue-100 text-blue-900 border border-blue-300'
                            }`}>
                              {op.wageType === 'BORONGAN' ? 'Borongan per Potong' : 'Gaji Pokok Bulanan'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                            {op.monthlyBaseSalary ? formatRupiah(op.monthlyBaseSalary) : '-'}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                              Aktif
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {isOwner && (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingOperator(op)}
                                  className="p-1 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem('laborEmployees', op.id, op.fullName)}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        </div>

        {/* FOOTER MODAL */}
        <div className="bg-white border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Info className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>
              Perubahan Master Data otomatis tersinkronisasi sebagai <strong>Single Source of Truth</strong> ke seluruh modul kalkulator HPP dan formulir pembuatan order/SPK.
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
          >
            Tutup Master Data
          </button>
        </div>

      </div>

      {/* ======================================================== */}
      {/* SMART BOM & HPP COSTING WIZARD */}
      {/* ======================================================== */}
      {selectedProductBom && (
        <SmartBomBuilderModal
          isOpen={!!selectedProductBom}
          onClose={() => setSelectedProductBom(null)}
          product={selectedProductBom}
          materials={masterState.materials || []}
          onSaveBom={(productId, updatedData) => {
            const nextProducts = (masterState.products || []).map((p) => {
              if (p.id === productId) {
                return {
                  ...p,
                  baseCost: updatedData.baseCost,
                  baseSellingPrice: updatedData.baseSellingPrice,
                  defaultProfitMarginPct: updatedData.defaultProfitMarginPct,
                  bom: updatedData.bom,
                  updatedAt: new Date().toISOString(),
                };
              }
              return p;
            });
            const nextState = { ...masterState, products: nextProducts };
            handlePersistState(nextState);
            setSelectedProductBom(null);
            showToast(`✓ Berhasil memperbarui BOM & HPP Dasar ${selectedProductBom.name}!`);
          }}
        />
      )}

      {/* ======================================================== */}
      {/* INNER MODAL: LIHAT SIZE CHART STANDAR MODEL */}
      {/* ======================================================== */}
      {selectedProductSizeChart && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-md">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shirt className="h-5 w-5 text-indigo-400" />
                <h3 className="font-bold text-sm">
                  Matriks Size Chart Standar: {selectedProductSizeChart.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProductSizeChart(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto space-y-4">
              <p className="text-xs text-slate-600">
                Ukuran standar workshop konveksi AL HIJAZ GARMENT dalam satuan centimeter (cm):
              </p>

              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 font-bold uppercase text-[10px] text-slate-700">
                    <tr>
                      <th className="p-3 text-center">Ukuran (Size)</th>
                      <th className="p-3 text-center">Lebar Dada (LD cm)</th>
                      <th className="p-3 text-center">Panjang Badan (PB cm)</th>
                      <th className="p-3 text-center">Lengan Pendek (cm)</th>
                      <th className="p-3 text-center">Lengan Panjang (cm)</th>
                      <th className="p-3 text-center">Lebar Bahu (cm)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-center">
                    {(selectedProductSizeChart.sizeChart || []).map((sc, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-3 font-bold font-sans text-indigo-900 bg-indigo-50/50">{sc.size}</td>
                        <td className="p-3">{sc.chestWidthCm ? `${sc.chestWidthCm} cm` : '-'}</td>
                        <td className="p-3">{sc.bodyLengthCm ? `${sc.bodyLengthCm} cm` : '-'}</td>
                        <td className="p-3">{sc.sleeveShortCm ? `${sc.sleeveShortCm} cm` : '-'}</td>
                        <td className="p-3">{sc.sleeveLongCm ? `${sc.sleeveLongCm} cm` : '-'}</td>
                        <td className="p-3">{sc.shoulderWidthCm ? `${sc.shoulderWidthCm} cm` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedProductSizeChart(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                Tutup Size Chart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* INNER MODAL: TAMBAH / EDIT PRODUK MODEL */}
      {/* ======================================================== */}
      {editingProduct && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingProduct.id?.startsWith('prod-') ? 'Tambah Model Produk Baru' : 'Edit Model Produk'}
              </h3>
              <button type="button" onClick={() => setEditingProduct(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const updatedProd = editingProduct as MasterProduct;
                const existing = masterState.products || [];
                const idx = existing.findIndex((p) => p.id === updatedProd.id);
                let nextProducts = [...existing];
                if (idx >= 0) {
                  nextProducts[idx] = { ...updatedProd, updatedAt: new Date().toISOString() };
                } else {
                  nextProducts.unshift({ ...updatedProd, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
                }
                handlePersistState({ ...masterState, products: nextProducts });
                setEditingProduct(null);
                showToast('Model produk berhasil disimpan.');
              }}
              className="p-5 space-y-3 overflow-y-auto flex-1 text-xs"
            >
              <div>
                <label className="font-bold text-slate-700 block mb-1">Kode SKU Produk</label>
                <input
                  type="text"
                  required
                  value={editingProduct.sku || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value, code: e.target.value })}
                  placeholder="Misal: KMS-01, KAS-02"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Model Pakaian</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  placeholder="Misal: Kemeja PDH/PDL, Kaos Distro"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Kategori</label>
                  <select
                    value={editingProduct.categoryId || 'KONVEKSI'}
                    onChange={(e) => setEditingProduct({ ...editingProduct, categoryId: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="KONVEKSI">Konveksi</option>
                    <option value="SUBLIME">Sublime</option>
                    <option value="PERCETAKAN">Percetakan</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Satuan</label>
                  <input
                    type="text"
                    value={editingProduct.unit || 'pcs'}
                    onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Estimasi HPP Dasar (Rp)</label>
                  <input
                    type="number"
                    value={editingProduct.baseCost || 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, baseCost: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Harga Jual Acuan (Rp)</label>
                  <input
                    type="number"
                    value={editingProduct.baseSellingPrice || 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, baseSellingPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Deskripsi Singkat</label>
                <textarea
                  rows={2}
                  value={editingProduct.description || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  placeholder="Keterangan pola, kerah, saku..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* INNER MODAL: TAMBAH / EDIT BAHAN BAKU ATAU AKSESORIS */}
      {/* ======================================================== */}
      {editingMaterial && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingMaterial.id?.startsWith('mat-') ? 'Tambah Bahan/Aksesoris Baru' : 'Edit Bahan/Aksesoris'}
              </h3>
              <button type="button" onClick={() => setEditingMaterial(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const updatedMat = editingMaterial as MasterMaterial;
                const existing = masterState.materials || [];
                const idx = existing.findIndex((m) => m.id === updatedMat.id);
                let nextMaterials = [...existing];
                if (idx >= 0) {
                  nextMaterials[idx] = { ...updatedMat, updatedAt: new Date().toISOString() };
                } else {
                  nextMaterials.unshift({ ...updatedMat, updatedAt: new Date().toISOString() });
                }
                handlePersistState({ ...masterState, materials: nextMaterials });
                setEditingMaterial(null);
                showToast('Bahan/Aksesoris berhasil disimpan.');
              }}
              className="p-5 space-y-3 overflow-y-auto flex-1 text-xs"
            >
              <div>
                <label className="font-bold text-slate-700 block mb-1">Kode Bahan</label>
                <input
                  type="text"
                  required
                  value={editingMaterial.code || ''}
                  onChange={(e) => setEditingMaterial({ ...editingMaterial, code: e.target.value })}
                  placeholder="Misal: KAN-CMB-24S, ACC-KNC-18L"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Bahan / Aksesoris</label>
                <input
                  type="text"
                  required
                  value={editingMaterial.name || ''}
                  onChange={(e) => setEditingMaterial({ ...editingMaterial, name: e.target.value })}
                  placeholder="Misal: Cotton Combed 24s, Resleting YKK Metal"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipe</label>
                  <select
                    value={editingMaterial.materialType || 'FABRIC'}
                    onChange={(e) => setEditingMaterial({ ...editingMaterial, materialType: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="FABRIC">Kain / Bahan Baku</option>
                    <option value="ACCESSORY">Aksesoris / Penolong</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Satuan Beli</label>
                  <select
                    value={editingMaterial.unit || 'meter'}
                    onChange={(e) => setEditingMaterial({ ...editingMaterial, unit: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="meter">Meter</option>
                    <option value="yard">Yard</option>
                    <option value="kg">Kg</option>
                    <option value="gross">Gross (144 pcs)</option>
                    <option value="lusin">Lusin (12 pcs)</option>
                    <option value="roll">Roll</option>
                    <option value="pcs">Pcs</option>
                    <option value="pasang">Pasang</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Harga Beli Dasar (Rp)</label>
                  <input
                    type="number"
                    required
                    value={editingMaterial.purchasePricePerUnit || 0}
                    onChange={(e) => setEditingMaterial({ ...editingMaterial, purchasePricePerUnit: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Konsumsi per Pcs</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingMaterial.conversionRatioToPcs || 1}
                    onChange={(e) => setEditingMaterial({ ...editingMaterial, conversionRatioToPcs: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Toko / Supplier</label>
                <input
                  type="text"
                  value={editingMaterial.supplierName || ''}
                  onChange={(e) => setEditingMaterial({ ...editingMaterial, supplierName: e.target.value })}
                  placeholder="Misal: Toko Kain Sahabat Textile"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingMaterial(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold"
                >
                  Simpan Bahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* INNER MODAL: TAMBAH / EDIT SUPPLIER */}
      {/* ======================================================== */}
      {editingSupplier && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingSupplier.id?.startsWith('sup-') ? 'Tambah Supplier Baru' : 'Edit Data Supplier'}
              </h3>
              <button type="button" onClick={() => setEditingSupplier(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const updatedSup = editingSupplier as MasterSupplier;
                const existing = masterState.suppliers || [];
                const idx = existing.findIndex((s) => s.id === updatedSup.id);
                let nextSuppliers = [...existing];
                if (idx >= 0) {
                  nextSuppliers[idx] = { ...updatedSup, updatedAt: new Date().toISOString() };
                } else {
                  nextSuppliers.unshift({ ...updatedSup, updatedAt: new Date().toISOString() });
                }
                handlePersistState({ ...masterState, suppliers: nextSuppliers });
                setEditingSupplier(null);
                showToast('Data supplier berhasil disimpan.');
              }}
              className="p-5 space-y-3 overflow-y-auto flex-1 text-xs"
            >
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Toko / Vendor</label>
                <input
                  type="text"
                  required
                  value={editingSupplier.name || ''}
                  onChange={(e) => setEditingSupplier({ ...editingSupplier, name: e.target.value })}
                  placeholder="Misal: Toko Kain Sahabat Textile"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nama PIC</label>
                  <input
                    type="text"
                    required
                    value={editingSupplier.picName || ''}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, picName: e.target.value })}
                    placeholder="Nama kontak PIC"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">WhatsApp PIC</label>
                  <input
                    type="text"
                    required
                    value={editingSupplier.picWhatsapp || ''}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, picWhatsapp: e.target.value })}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Alamat Toko / Gudang</label>
                <input
                  type="text"
                  value={editingSupplier.address || ''}
                  onChange={(e) => setEditingSupplier({ ...editingSupplier, address: e.target.value })}
                  placeholder="Alamat lengkap supplier"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Syarat Pembayaran</label>
                <select
                  value={editingSupplier.paymentTerms || 'TEMPO_30_HARI'}
                  onChange={(e) => setEditingSupplier({ ...editingSupplier, paymentTerms: e.target.value as any })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="CASH">Cash / Lunas di Muka</option>
                  <option value="DP_50_PELUNASAN">DP 50% & Pelunasan Saat Kirim</option>
                  <option value="TEMPO_14_HARI">Tempo 14 Hari</option>
                  <option value="TEMPO_30_HARI">Tempo 30 Hari</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingSupplier(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold"
                >
                  Simpan Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* INNER MODAL: TAMBAH / EDIT TARIF JASA */}
      {/* ======================================================== */}
      {editingService && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingService.id?.startsWith('srv-') ? 'Tambah Tarif Jasa Baru' : 'Edit Tarif Jasa'}
              </h3>
              <button type="button" onClick={() => setEditingService(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const updatedSrv = editingService as MasterServiceRate;
                const existing = masterState.serviceRates || [];
                const idx = existing.findIndex((s) => s.id === updatedSrv.id);
                let nextServices = [...existing];
                if (idx >= 0) {
                  nextServices[idx] = { ...updatedSrv, updatedAt: new Date().toISOString() };
                } else {
                  nextServices.unshift({ ...updatedSrv, updatedAt: new Date().toISOString() });
                }
                handlePersistState({ ...masterState, serviceRates: nextServices });
                setEditingService(null);
                showToast('Tarif jasa berhasil disimpan.');
              }}
              className="p-5 space-y-3 overflow-y-auto flex-1 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Kategori Jasa</label>
                  <select
                    value={editingService.category || 'SABLON'}
                    onChange={(e) => setEditingService({ ...editingService, category: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="SABLON">Sablon</option>
                    <option value="BORDIR">Bordir</option>
                    <option value="FINISHING_MAKLON">Finishing / Maklon</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Kode Jasa</label>
                  <input
                    type="text"
                    required
                    value={editingService.code || ''}
                    onChange={(e) => setEditingService({ ...editingService, code: e.target.value })}
                    placeholder="SBL-DTF-01"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Layanan Jasa</label>
                <input
                  type="text"
                  required
                  value={editingService.name || ''}
                  onChange={(e) => setEditingService({ ...editingService, name: e.target.value })}
                  placeholder="Misal: Sablon DTF High-Res, Bordir Logo Dada"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Basis Penghitungan</label>
                  <select
                    value={editingService.billingBasis || 'PER_TITIK'}
                    onChange={(e) => setEditingService({ ...editingService, billingBasis: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="PER_TITIK">Per Titik Penempatan</option>
                    <option value="PER_METER">Per Meter Panjang</option>
                    <option value="PER_WARNA">Per Warna / Titik</option>
                    <option value="PER_STITCH_COUNT">Per Stitch Count (100 tusukan)</option>
                    <option value="PER_PCS">Per Pcs Pakaian</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tarif Satuan (Rp)</label>
                  <input
                    type="number"
                    required
                    value={editingService.ratePerUnit || 0}
                    onChange={(e) => setEditingService({ ...editingService, ratePerUnit: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Keterangan Teknis</label>
                <input
                  type="text"
                  value={editingService.description || ''}
                  onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                  placeholder="Detail mesin, batasan ukuran..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold"
                >
                  Simpan Tarif Jasa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* INNER MODAL: TAMBAH / EDIT PELANGGAN CRM */}
      {/* ======================================================== */}
      {editingCustomer && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingCustomer.id?.startsWith('cust-') ? 'Tambah Pelanggan Baru' : 'Edit Data Pelanggan'}
              </h3>
              <button type="button" onClick={() => setEditingCustomer(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const updatedCust = editingCustomer as MasterCustomer;
                const existing = masterState.customers || [];
                const idx = existing.findIndex((c) => c.id === updatedCust.id);
                let nextCustomers = [...existing];
                if (idx >= 0) {
                  nextCustomers[idx] = { ...updatedCust, updatedAt: new Date().toISOString() };
                } else {
                  nextCustomers.unshift({ ...updatedCust, updatedAt: new Date().toISOString() });
                }
                handlePersistState({ ...masterState, customers: nextCustomers });
                setEditingCustomer(null);
                showToast('Data pelanggan berhasil disimpan.');
              }}
              className="p-5 space-y-3 overflow-y-auto flex-1 text-xs"
            >
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Lengkap Klien</label>
                <input
                  type="text"
                  required
                  value={editingCustomer.fullName || ''}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, fullName: e.target.value })}
                  placeholder="Nama klien / penanggung jawab"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipe Pelanggan</label>
                  <select
                    value={editingCustomer.customerType || 'KOMUNITAS'}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, customerType: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="BRAND_OWNER">Brand Owner / Distro</option>
                    <option value="INSTANSI">Instansi / Korporat</option>
                    <option value="KOMUNITAS">Komunitas / Ormas</option>
                    <option value="RESELLER">Reseller VIP</option>
                    <option value="PERORANGAN">Perorangan</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={editingCustomer.whatsapp || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, whatsapp: e.target.value })}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Organisasi / Komunitas</label>
                <input
                  type="text"
                  value={editingCustomer.organization || ''}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, organization: e.target.value })}
                  placeholder="Misal: PT Sinergi Karya, Himpunan Mahasiswa..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Alamat Pengiriman Lengkap</label>
                <textarea
                  rows={2}
                  value={editingCustomer.shippingAddress || ''}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, shippingAddress: e.target.value })}
                  placeholder="Alamat tujuan ekspedisi..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Preferensi Ekspedisi</label>
                  <input
                    type="text"
                    value={editingCustomer.expeditionPreference || 'J&T Cargo'}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, expeditionPreference: e.target.value })}
                    placeholder="J&T Cargo, Dakota, Indah..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Piutang Berjalan (Rp)</label>
                  <input
                    type="number"
                    value={editingCustomer.outstandingReceivable || 0}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, outstandingReceivable: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold"
                >
                  Simpan Pelanggan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* INNER MODAL: TAMBAH / EDIT TARIF BORONGAN ATAU OPERATOR */}
      {/* ======================================================== */}
      {editingLaborRate && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingLaborRate.id?.startsWith('lbr-') ? 'Tambah Tarif Borongan Baru' : 'Edit Tarif Borongan'}
              </h3>
              <button type="button" onClick={() => setEditingLaborRate(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const updatedRate = editingLaborRate as MasterLaborRate;
                const existing = masterState.laborRates || [];
                const idx = existing.findIndex((r) => r.id === updatedRate.id);
                let nextRates = [...existing];
                if (idx >= 0) {
                  nextRates[idx] = { ...updatedRate, updatedAt: new Date().toISOString() };
                } else {
                  nextRates.unshift({ ...updatedRate, updatedAt: new Date().toISOString() });
                }
                handlePersistState({ ...masterState, laborRates: nextRates });
                setEditingLaborRate(null);
                showToast('Tarif upah borongan berhasil disimpan.');
              }}
              className="p-5 space-y-3 overflow-y-auto flex-1 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Proses Kerja</label>
                  <select
                    value={editingLaborRate.processType || 'SEWING'}
                    onChange={(e) => setEditingLaborRate({ ...editingLaborRate, processType: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="CUTTING">Meja Potong (Cutting)</option>
                    <option value="SEWING">Penjahitan (Sewing)</option>
                    <option value="BUTTONING">Pasang Kancing</option>
                    <option value="FINISHING_QC">Finishing & QC</option>
                    <option value="OBRAS">Obras</option>
                    <option value="STEAM_PACKING">Steam & Packing</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tingkat Kesulitan</label>
                  <select
                    value={editingLaborRate.complexityLevel || 'STANDARD'}
                    onChange={(e) => setEditingLaborRate({ ...editingLaborRate, complexityLevel: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="SIMPLE">Sederhana (Kaos/Obras)</option>
                    <option value="STANDARD">Standar (Kemeja/Polo)</option>
                    <option value="COMPLEX">Kompleks (Jaket/Jas)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Jenis Produk Pakaian</label>
                <input
                  type="text"
                  required
                  value={editingLaborRate.productType || ''}
                  onChange={(e) => setEditingLaborRate({ ...editingLaborRate, productType: e.target.value })}
                  placeholder="Misal: Kemeja PDH, Kaos Oblong, Jaket Bomber"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Tarif Upah Borongan (/pcs)</label>
                <input
                  type="number"
                  required
                  value={editingLaborRate.ratePerPcs || 0}
                  onChange={(e) => setEditingLaborRate({ ...editingLaborRate, ratePerPcs: Number(e.target.value) })}
                  placeholder="Misal: 12000 untuk jahit kemeja, 1500 untuk potong"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Catatan / SOP Jahit</label>
                <input
                  type="text"
                  value={editingLaborRate.notes || ''}
                  onChange={(e) => setEditingLaborRate({ ...editingLaborRate, notes: e.target.value })}
                  placeholder="Kerapian stik rantai, obras..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingLaborRate(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl"
                >
                  Simpan Tarif Borongan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INNER MODAL: TAMBAH / EDIT OPERATOR SDM */}
      {editingOperator && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingOperator.id?.startsWith('emp-') ? 'Tambah Operator Baru' : 'Edit Operator SDM'}
              </h3>
              <button type="button" onClick={() => setEditingOperator(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const updatedOp = editingOperator as MasterEmployeeLabor;
                const existing = masterState.laborEmployees || [];
                const idx = existing.findIndex((o) => o.id === updatedOp.id);
                let nextOps = [...existing];
                if (idx >= 0) {
                  nextOps[idx] = { ...updatedOp, updatedAt: new Date().toISOString() };
                } else {
                  nextOps.unshift({ ...updatedOp, updatedAt: new Date().toISOString() });
                }
                handlePersistState({ ...masterState, laborEmployees: nextOps });
                setEditingOperator(null);
                showToast('Data operator berhasil disimpan.');
              }}
              className="p-5 space-y-3 overflow-y-auto flex-1 text-xs"
            >
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Lengkap Operator</label>
                <input
                  type="text"
                  required
                  value={editingOperator.fullName || ''}
                  onChange={(e) => setEditingOperator({ ...editingOperator, fullName: e.target.value })}
                  placeholder="Misal: Asep Saepudin"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Divisi Kerja</label>
                  <select
                    value={editingOperator.division || 'JAHIT'}
                    onChange={(e) => setEditingOperator({ ...editingOperator, division: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="JAHIT">Operator Jahit</option>
                    <option value="CUTTING">Meja Potong / Cutting</option>
                    <option value="SABLON">Operator Sablon</option>
                    <option value="BORDIR">Operator Bordir</option>
                    <option value="QC_FINISHING">Finishing & QC</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Skema Penggajian</label>
                  <select
                    value={editingOperator.wageType || 'BORONGAN'}
                    onChange={(e) => setEditingOperator({ ...editingOperator, wageType: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="BORONGAN">Upah Borongan (per potong)</option>
                    <option value="BULANAN">Gaji Pokok Bulanan</option>
                  </select>
                </div>
              </div>

              {editingOperator.wageType === 'BULANAN' && (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Gaji Pokok Bulanan (Rp)</label>
                  <input
                    type="number"
                    value={editingOperator.monthlyBaseSalary || 0}
                    onChange={(e) => setEditingOperator({ ...editingOperator, monthlyBaseSalary: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nomor Telepon / WhatsApp</label>
                <input
                  type="text"
                  value={editingOperator.phone || ''}
                  onChange={(e) => setEditingOperator({ ...editingOperator, phone: e.target.value })}
                  placeholder="0812xxxxxxxx"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingOperator(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl"
                >
                  Simpan Operator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
