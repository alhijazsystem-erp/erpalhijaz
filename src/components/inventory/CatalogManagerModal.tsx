'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  RotateCcw, 
  Shirt, 
  Layers, 
  Check, 
  Sparkles,
  PackageCheck,
  Lock,
  ShieldAlert
} from 'lucide-react';
import {
  getStoredProductTypes,
  saveStoredProductTypes,
  getStoredFabricOptions,
  saveStoredFabricOptions,
  DEFAULT_PRODUCT_TYPES,
  DEFAULT_FABRIC_OPTIONS
} from '@/lib/catalogService';

interface CatalogManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'products' | 'fabrics';
  userRole?: string;
}

export const CatalogManagerModal: React.FC<CatalogManagerModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'fabrics',
  userRole,
}) => {
  const [activeTab, setActiveTab] = useState<'products' | 'fabrics'>(initialTab);
  const [products, setProducts] = useState<string[]>([]);
  const [fabrics, setFabrics] = useState<string[]>([]);

  // Role verification (Only Owner can edit master catalog)
  const [role, setRole] = useState(userRole || '');
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const activeRole = userRole || localStorage.getItem('armey_active_role') || localStorage.getItem('armey_auth_division') || '';
      setRole(activeRole);
    }
  }, [userRole, isOpen]);
  const isOwner = role === 'owner';

  const checkOwnerAccess = (): boolean => {
    if (!isOwner) {
      alert('Akses Ditolak: Hanya akun dengan role Owner yang memiliki izin untuk menambah, mengedit, atau menghapus master data katalog.');
      return false;
    }
    return true;
  };

  // Add inputs
  const [newProductInput, setNewProductInput] = useState('');
  const [newFabricInput, setNewFabricInput] = useState('');

  // Editing state
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const loadData = () => {
    setProducts(getStoredProductTypes());
    setFabrics(getStoredFabricOptions());
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
      setActiveTab(initialTab);
      setEditingIndex(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  // Handler Produk
  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkOwnerAccess()) return;
    const trimmed = newProductInput.trim();
    if (!trimmed) return;
    if (products.includes(trimmed)) {
      alert(`Produk "${trimmed}" sudah ada di dalam katalog!`);
      return;
    }
    const updated = [...products, trimmed];
    setProducts(updated);
    saveStoredProductTypes(updated);
    setNewProductInput('');
  };

  const handleDeleteProduct = (index: number) => {
    if (!checkOwnerAccess()) return;
    const item = products[index];
    if (confirm(`Yakin ingin menghapus jenis pakaian "${item}" dari daftar pilihan Order Baru?`)) {
      const updated = products.filter((_, i) => i !== index);
      setProducts(updated);
      saveStoredProductTypes(updated);
    }
  };

  const handleSaveEditProduct = (index: number) => {
    if (!checkOwnerAccess()) return;
    const trimmed = editingValue.trim();
    if (!trimmed) return;
    const updated = [...products];
    updated[index] = trimmed;
    setProducts(updated);
    saveStoredProductTypes(updated);
    setEditingIndex(null);
    setEditingValue('');
  };

  // Handler Bahan
  const handleAddFabric = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkOwnerAccess()) return;
    const trimmed = newFabricInput.trim();
    if (!trimmed) return;
    if (fabrics.includes(trimmed)) {
      alert(`Bahan "${trimmed}" sudah ada di dalam daftar!`);
      return;
    }
    const updated = [...fabrics, trimmed];
    setFabrics(updated);
    saveStoredFabricOptions(updated);
    setNewFabricInput('');
  };

  const handleDeleteFabric = (index: number) => {
    if (!checkOwnerAccess()) return;
    const item = fabrics[index];
    if (confirm(`Yakin ingin menghapus bahan baku "${item}" dari daftar pilihan Order Baru?`)) {
      const updated = fabrics.filter((_, i) => i !== index);
      setFabrics(updated);
      saveStoredFabricOptions(updated);
    }
  };

  const handleSaveEditFabric = (index: number) => {
    if (!checkOwnerAccess()) return;
    const trimmed = editingValue.trim();
    if (!trimmed) return;
    const updated = [...fabrics];
    updated[index] = trimmed;
    setFabrics(updated);
    saveStoredFabricOptions(updated);
    setEditingIndex(null);
    setEditingValue('');
  };

  const handleResetDefaults = () => {
    if (!checkOwnerAccess()) return;
    if (activeTab === 'products') {
      if (confirm('Kembalikan daftar jenis pakaian ke standar pabrik (18 jenis)?')) {
        saveStoredProductTypes(DEFAULT_PRODUCT_TYPES);
        setProducts(DEFAULT_PRODUCT_TYPES);
      }
    } else {
      if (confirm('Kembalikan daftar bahan baku kain ke standar lengkap AL HIJAZ GARMENT?')) {
        saveStoredFabricOptions(DEFAULT_FABRIC_OPTIONS);
        setFabrics(DEFAULT_FABRIC_OPTIONS);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-black text-sm text-white">Konfigurasi Katalog Produk & Bahan Baku</h3>
              <p className="text-[11px] text-indigo-200">
                Otomatis tersinkronisasi 100% dengan form Order Baru, SPK, dan Gudang tanpa edit source code
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 px-6 pt-4 border-b border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={() => { setActiveTab('fabrics'); setEditingIndex(null); }}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all cursor-pointer border-b-2 ${
              activeTab === 'fabrics'
                ? 'border-indigo-600 text-indigo-700 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Katalog Bahan Baku / Kain ({fabrics.length})</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('products'); setEditingIndex(null); }}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all cursor-pointer border-b-2 ${
              activeTab === 'products'
                ? 'border-indigo-600 text-indigo-700 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Shirt className="h-4 w-4" />
            <span>Katalog Jenis Pakaian / Produk ({products.length})</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {!isOwner && (
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
              <Lock className="h-4 w-4 text-amber-600 shrink-0" />
              <span>
                <b>Mode Lihat (Read-Only):</b> Hanya akun dengan role <b>Owner</b> yang memiliki hak akses untuk menambah, mengubah, atau menghapus master data katalog.
              </span>
            </div>
          )}

          {activeTab === 'fabrics' ? (
            <>
              {/* Form Tambah Bahan Baru */}
              <form onSubmit={handleAddFabric} className="flex gap-2">
                <input
                  type="text"
                  value={newFabricInput}
                  onChange={(e) => setNewFabricInput(e.target.value)}
                  placeholder="Ketik nama bahan/kain baru (cth: Cotton Combed 24s Heavyweight)..."
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium focus:border-indigo-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-all"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Bahan</span>
                </button>
              </form>

              {/* List Bahan */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 bg-white">
                {fabrics.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 text-xs">
                    {editingIndex === idx ? (
                      <div className="flex-1 flex items-center gap-2 mr-2">
                        <input
                          type="text"
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          className="flex-1 rounded-lg border border-indigo-400 px-2 py-1 text-xs font-semibold focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEditFabric(idx)}
                          className="p-1 rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingIndex(null)}
                          className="p-1 rounded-md bg-slate-200 text-slate-700 hover:bg-slate-300"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="w-6 text-[10px] font-mono font-bold text-slate-400">{idx + 1}.</span>
                          <span className="font-semibold text-slate-800">{item}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => { setEditingIndex(idx); setEditingValue(item); }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                            title="Edit nama bahan"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFabric(idx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title="Hapus bahan"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              {/* Form Tambah Produk Baru */}
              <form onSubmit={handleAddProduct} className="flex gap-2">
                <input
                  type="text"
                  value={newProductInput}
                  onChange={(e) => setNewProductInput(e.target.value)}
                  placeholder="Ketik jenis pakaian/produk baru (cth: Jaket Cagoule Anorak)..."
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium focus:border-indigo-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-all"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Produk</span>
                </button>
              </form>

              {/* List Produk */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 bg-white">
                {products.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 text-xs">
                    {editingIndex === idx ? (
                      <div className="flex-1 flex items-center gap-2 mr-2">
                        <input
                          type="text"
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          className="flex-1 rounded-lg border border-indigo-400 px-2 py-1 text-xs font-semibold focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEditProduct(idx)}
                          className="p-1 rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingIndex(null)}
                          className="p-1 rounded-md bg-slate-200 text-slate-700 hover:bg-slate-300"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="w-6 text-[10px] font-mono font-bold text-slate-400">{idx + 1}.</span>
                          <span className="font-semibold text-slate-800">{item}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => { setEditingIndex(idx); setEditingValue(item); }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                            title="Edit nama produk"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(idx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title="Hapus produk"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer Modal */}
        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3.5 bg-slate-50">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-800 transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset ke Default Pabrik</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-2 text-xs font-bold shadow-xs cursor-pointer"
          >
            Selesai & Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
