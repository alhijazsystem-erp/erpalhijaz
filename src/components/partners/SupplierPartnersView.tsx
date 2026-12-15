'use client';

import React, { useState, useMemo } from 'react';
import { 
  Building2, 
  Search, 
  Plus, 
  Star, 
  Phone, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  ExternalLink,
  MessageCircle,
  Truck,
  CreditCard,
  Package,
  Layers,
  Sparkles,
  ShoppingBag
} from 'lucide-react';
import { SupplierPartner, INITIAL_SUPPLIER_PARTNERS } from '@/lib/partnerData';

export const SupplierPartnersView: React.FC = () => {
  const [suppliers, setSuppliers] = useState<SupplierPartner[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_custom_suppliers');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            return parsed.filter((s: any) => !s.id?.startsWith('sup-0') && !s.id?.startsWith('sup-1'));
          }
        }
      } catch (e) {
        console.warn(e);
      }
    }
    return [];
  });
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form State Tambah Supplier
  const [newSupplier, setNewSupplier] = useState({
    name: '',
    category: 'KAIN' as SupplierPartner['category'],
    picName: '',
    phone: '',
    address: '',
    mainProductsText: '',
    paymentTerm: 'TEMPO_30_HARI' as SupplierPartner['paymentTerm'],
    leadTimeDays: 1,
    minimumOrder: '1 Roll',
  });

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      const matchCat = categoryFilter === 'ALL' || s.category === categoryFilter;
      const matchSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.picName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.mainProducts.some(p => p.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          s.address.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [suppliers, categoryFilter, searchQuery]);

  // Statistik Ringkasan
  const totalTempoPartners = suppliers.filter(s => s.paymentTerm.startsWith('TEMPO')).length;
  const avgLeadTime = suppliers.length > 0 
    ? (suppliers.reduce((acc, s) => acc + s.leadTimeDays, 0) / suppliers.length).toFixed(1)
    : '0.0';

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplier.name.trim() || !newSupplier.picName.trim()) return;

    const products = newSupplier.mainProductsText
      ? newSupplier.mainProductsText.split(',').map(p => p.trim()).filter(Boolean)
      : ['Bahan Standar Konveksi'];

    const created: SupplierPartner = {
      id: `sup-${Date.now()}`,
      name: newSupplier.name.trim(),
      category: newSupplier.category,
      picName: newSupplier.picName.trim(),
      phone: newSupplier.phone.trim(),
      address: newSupplier.address.trim(),
      mainProducts: products,
      paymentTerm: newSupplier.paymentTerm,
      leadTimeDays: Number(newSupplier.leadTimeDays) || 1,
      rating: 5.0,
      status: 'REKOMENDASI_UTAMA',
      minimumOrder: newSupplier.minimumOrder.trim() || '1 Roll / 1 Dus',
    };

    const updated = [created, ...suppliers];
    setSuppliers(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_custom_suppliers', JSON.stringify(updated));
      } catch (e) {
        console.warn(e);
      }
    }
    setIsAddModalOpen(false);
    setNewSupplier({
      name: '',
      category: 'KAIN',
      picName: '',
      phone: '',
      address: '',
      mainProductsText: '',
      paymentTerm: 'TEMPO_30_HARI',
      leadTimeDays: 1,
      minimumOrder: '1 Roll',
    });
  };

  const getCategoryBadge = (cat: SupplierPartner['category']) => {
    switch (cat) {
      case 'KAIN':
        return <span className="rounded-lg bg-indigo-100 text-indigo-800 px-2 py-0.5 text-[10px] font-bold border border-indigo-200">Pabrik & Toko Kain</span>;
      case 'TINTA_SABLON':
        return <span className="rounded-lg bg-cyan-100 text-cyan-800 px-2 py-0.5 text-[10px] font-bold border border-cyan-200">Tinta & Kimia Sablon</span>;
      case 'BENANG_ZIPPER':
        return <span className="rounded-lg bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold border border-emerald-200">Benang, Resleting & Kancing</span>;
      case 'LABEL_PACKAGING':
        return <span className="rounded-lg bg-purple-100 text-purple-800 px-2 py-0.5 text-[10px] font-bold border border-purple-200">Woven Label & Polybag</span>;
      case 'AKSESORIS':
        return <span className="rounded-lg bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-bold border border-amber-200">Aksesoris & Perlengkapan</span>;
    }
  };

  const getPaymentTermLabel = (term: SupplierPartner['paymentTerm']) => {
    switch (term) {
      case 'TEMPO_14_HARI': return 'Tempo 14 Hari';
      case 'TEMPO_30_HARI': return 'Tempo 30 Hari (Official)';
      case 'TEMPO_45_HARI': return 'Tempo 45 Hari (VIP)';
      case 'CASH_COD': return 'Cash on Delivery (COD)';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <Building2 className="h-5 w-5" />
            </span>
            <h2 className="text-xl font-black tracking-tight text-slate-900">
              Mitra Supplier Bahan Baku & Perlengkapan
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Daftar distributor resmi pabrik kain, suplier benang, tinta sablon, dan percetakan kemasan
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-800 to-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-700/20 hover:opacity-95 transition-transform active:scale-95 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Mitra Supplier</span>
        </button>
      </div>

      {/* KPI Cards Ringkasan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Supplier Resmi</p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-900">{suppliers.length}</span>
            <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">Pabrik/Vendor</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Pasokan bahan baku terjamin</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Fasilitas Termin Tempo</p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-indigo-700">{totalTempoPartners}</span>
            <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">Mitra Tempo</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Menjaga kelancaran arus kas workshop</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Rata-rata Lead Time Kirim</p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-emerald-600">{avgLeadTime}</span>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">Hari Sampai</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Pengiriman cepat wilayah Bandung Raya</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Status Kualitas Pasokan</p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-amber-500">4.9</span>
            <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">/ 5.0 Star</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Grade kain & sablon prima (QC Lolos)</span>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none">
          {[
            { id: 'ALL', label: 'Semua Kategori' },
            { id: 'KAIN', label: 'Pabrik Kain' },
            { id: 'TINTA_SABLON', label: 'Tinta & Sablon' },
            { id: 'BENANG_ZIPPER', label: 'Benang & Resleting' },
            { id: 'LABEL_PACKAGING', label: 'Woven & Polybag' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari bahan, supplier, atau PIC..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs bg-transparent focus:outline-none text-slate-800"
          />
        </div>
      </div>

      {/* Grid Kartu Mitra Supplier */}
      {filteredSuppliers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-4">
          <Building2 className="h-12 w-12 mx-auto text-slate-300" />
          <div>
            <h4 className="text-base font-bold text-slate-800">Belum Ada Data Mitra Supplier</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Belum ada mitra supplier kain, benang, tinta, atau packaging yang terdaftar. Tambahkan supplier resmi langganan workshop konveksi Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>+ Daftarkan Mitra Supplier Baru</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSuppliers.map((supplier) => (
          <div
            key={supplier.id}
            className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
          >
            <div>
              {/* Header Card */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-base font-black text-slate-900">{supplier.name}</h4>
                    {supplier.status === 'REKOMENDASI_UTAMA' && (
                      <span className="rounded-md bg-emerald-100 text-emerald-900 border border-emerald-300 text-[9px] font-black px-1.5 py-0.2">
                        Pilihan Utama
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    {getCategoryBadge(supplier.category)}
                    <div className="flex items-center text-amber-500 text-xs font-bold gap-0.5">
                      <Star className="h-3.5 w-3.5 fill-amber-400" />
                      <span>{supplier.rating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-indigo-50 text-indigo-800 border border-indigo-200 flex items-center gap-1">
                  <Truck className="h-3 w-3" />
                  <span>Lead Time: {supplier.leadTimeDays} Hari</span>
                </span>
              </div>

              {/* Produk Utama Yang Dipasok */}
              <div className="mt-3.5 space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Katalog Bahan Baku Pasokan:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {supplier.mainProducts.map((prod, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-800 font-semibold text-[11px] border border-slate-200"
                    >
                      {prod}
                    </span>
                  ))}
                </div>
              </div>

              {/* Info PIC, Kebijakan Pembayaran & Alamat */}
              <div className="mt-3.5 space-y-1.5 text-xs text-slate-600 bg-slate-50/70 p-3 rounded-xl border border-slate-150">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-500">Sales PIC:</span>
                  <span className="font-bold text-slate-800">{supplier.picName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-500">Termin Pembayaran:</span>
                  <span className="font-black text-indigo-700">{getPaymentTermLabel(supplier.paymentTerm)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-500">Minimal Order (MOQ):</span>
                  <span className="font-bold text-slate-800">{supplier.minimumOrder}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-500">Lokasi Gudang:</span>
                  <span className="font-medium text-slate-700 truncate max-w-[220px]" title={supplier.address}>
                    {supplier.address}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <a
                href={`https://wa.me/${supplier.phone.replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(`Halo ${supplier.picName} dari ${supplier.name}, kami dari Purchasing AL HIJAZ GARMENT ingin cek stok & pemesanan bahan...`)}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold transition-colors"
              >
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                <span>Pesan via WA</span>
              </a>

              <button
                type="button"
                onClick={() => alert(`Purchase Order (PO) Bahan Baku ke ${supplier.name} sedang disiapkan. Data stok otomatis terintegrasi dengan modul Gudang!`)}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer text-center"
              >
                Buat PO Bahan
              </button>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Modal Tambah Supplier Baru */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Pendaftaran Mitra Supplier Baru</h3>
                <p className="text-xs text-slate-500">Catat pabrik kain, toko sablon, atau distributor benang</p>
              </div>
              <button 
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSupplier} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Pabrik / Toko Supplier</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: PT Harapan Jaya Tekstil"
                  value={newSupplier.name}
                  onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Kategori Bahan</label>
                  <select
                    value={newSupplier.category}
                    onChange={(e) => setNewSupplier({ ...newSupplier, category: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none bg-white"
                  >
                    <option value="KAIN">Pabrik & Toko Kain</option>
                    <option value="TINTA_SABLON">Tinta & Kimia Sablon</option>
                    <option value="BENANG_ZIPPER">Benang, Resleting & Kancing</option>
                    <option value="LABEL_PACKAGING">Woven Label & Polybag</option>
                    <option value="AKSESORIS">Aksesoris & Perlengkapan</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Termin Pembayaran</label>
                  <select
                    value={newSupplier.paymentTerm}
                    onChange={(e) => setNewSupplier({ ...newSupplier, paymentTerm: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none bg-white"
                  >
                    <option value="TEMPO_30_HARI">Tempo 30 Hari</option>
                    <option value="TEMPO_14_HARI">Tempo 14 Hari</option>
                    <option value="TEMPO_45_HARI">Tempo 45 Hari</option>
                    <option value="CASH_COD">Cash on Delivery (COD)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nama Sales PIC</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ibu Rina (Sales)"
                    value={newSupplier.picName}
                    onChange={(e) => setNewSupplier({ ...newSupplier, picName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nomor WhatsApp Sales</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 08122334455"
                    value={newSupplier.phone}
                    onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Daftar Produk Utama (Pisahkan dengan koma)</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Combed 30s Reaktif, Combed 24s, Lacoste CVC"
                  value={newSupplier.mainProductsText}
                  onChange={(e) => setNewSupplier({ ...newSupplier, mainProductsText: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Lead Time Pengiriman (Hari)</label>
                  <input
                    type="number"
                    min="1"
                    value={newSupplier.leadTimeDays}
                    onChange={(e) => setNewSupplier({ ...newSupplier, leadTimeDays: parseInt(e.target.value, 10) || 1 })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Minimal Order (MOQ)</label>
                  <input
                    type="text"
                    placeholder="Contoh: 1 Roll / 25 Kg"
                    value={newSupplier.minimumOrder}
                    onChange={(e) => setNewSupplier({ ...newSupplier, minimumOrder: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Alamat Gudang / Kantor</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Jl. Holis No. 80, Caringin, Bandung"
                  value={newSupplier.address}
                  onChange={(e) => setNewSupplier({ ...newSupplier, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold"
                >
                  Simpan Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
