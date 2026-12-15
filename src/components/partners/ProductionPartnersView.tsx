'use client';

import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Layers, 
  Search, 
  Plus, 
  Star, 
  Phone, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  ExternalLink,
  MessageCircle,
  Scissors,
  Printer,
  Sparkles,
  TrendingUp,
  Briefcase,
  Trash2
} from 'lucide-react';
import { ProductionPartner, INITIAL_PRODUCTION_PARTNERS } from '@/lib/partnerData';

export const ProductionPartnersView: React.FC = () => {
  const [partners, setPartners] = useState<ProductionPartner[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('armey_production_partners');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error('Error loading partners:', e);
      }
    }
    return INITIAL_PRODUCTION_PARTNERS;
  });

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_production_partners', JSON.stringify(partners));
      } catch (e) {
        console.error('Error saving partners:', e);
      }
    }
  }, [partners]);

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form State Tambah Mitra
  const [newPartner, setNewPartner] = useState({
    name: '',
    category: 'CMT_JAHIT' as ProductionPartner['category'],
    picName: '',
    phone: '',
    address: '',
    capacityPerWeek: 1000,
    priceStandardNote: '',
  });

  const handleDeletePartner = (id: string, name: string) => {
    if (confirm(`Yakin ingin menghapus data mitra ${name}?`)) {
      setPartners(prev => prev.filter(p => p.id !== id));
    }
  };

  const filteredPartners = useMemo(() => {
    return partners.filter((p) => {
      const matchCat = categoryFilter === 'ALL' || p.category === categoryFilter;
      const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.picName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.address.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [partners, categoryFilter, searchQuery]);

  // Statistik Ringkasan
  const totalCapacity = partners.reduce((acc, p) => acc + p.capacityPerWeek, 0);
  const totalWorkload = partners.reduce((acc, p) => acc + p.currentWorkloadQty, 0);
  const totalActiveSpks = partners.reduce((acc, p) => acc + p.activeSpks.length, 0);

  const handleAddPartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartner.name.trim() || !newPartner.picName.trim()) return;

    const created: ProductionPartner = {
      id: `pr-${Date.now()}`,
      name: newPartner.name.trim(),
      category: newPartner.category,
      picName: newPartner.picName.trim(),
      phone: newPartner.phone.trim(),
      address: newPartner.address.trim(),
      capacityPerWeek: Number(newPartner.capacityPerWeek) || 1000,
      currentWorkloadQty: 0,
      rating: 5.0,
      status: 'AKTIF',
      activeSpks: [],
      priceStandardNote: newPartner.priceStandardNote.trim() || 'Harga maklon standar sesuai kesepakatan SPK',
    };

    setPartners([created, ...partners]);
    setIsAddModalOpen(false);
    setNewPartner({
      name: '',
      category: 'CMT_JAHIT',
      picName: '',
      phone: '',
      address: '',
      capacityPerWeek: 1000,
      priceStandardNote: '',
    });
  };

  const getCategoryBadge = (cat: ProductionPartner['category']) => {
    switch (cat) {
      case 'CMT_JAHIT':
        return <span className="rounded-lg bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-bold border border-blue-200">CMT Jahit Konveksi</span>;
      case 'SABLON_DTF':
        return <span className="rounded-lg bg-cyan-100 text-cyan-800 px-2 py-0.5 text-[10px] font-bold border border-cyan-200">Sablon & DTF</span>;
      case 'BORDIR_KOMPUTER':
        return <span className="rounded-lg bg-purple-100 text-purple-800 px-2 py-0.5 text-[10px] font-bold border border-purple-200">Bordir Komputer</span>;
      case 'SUBLIMASI':
        return <span className="rounded-lg bg-pink-100 text-pink-800 px-2 py-0.5 text-[10px] font-bold border border-pink-200">Sublimasi Jersey</span>;
      case 'FINISHING_PACKING':
        return <span className="rounded-lg bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold border border-emerald-200">Finishing & Packing</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-100 text-indigo-800">
              <Briefcase className="h-5 w-5" />
            </span>
            <h2 className="text-xl font-black tracking-tight text-slate-900">
              Mitra Produksi & Rekanan Maklon
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manajemen kemitraan workshop eksternal (CMT Jahit, Vendor Sablon, Bordir Komputer, Sublimasi)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-armey-800 to-indigo-700 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-700/20 hover:opacity-95 transition-transform active:scale-95 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Mitra Produksi</span>
        </button>
      </div>

      {/* KPI Cards Ringkasan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Rekanan</p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-900">{partners.length}</span>
            <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">Workshop</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Terverifikasi standar mutu</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Kapasitas Mingguan</p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-indigo-700">{totalCapacity.toLocaleString('id-ID')}</span>
            <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">Pcs / Pekan</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Output gabungan seluruh mitra</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Job Berjalan (Maklon)</p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-amber-600">{totalWorkload.toLocaleString('id-ID')}</span>
            <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">{totalActiveSpks} SPK</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Sedang dikerjakan di workshop mitra</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Utilisasi Kapasitas</p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-emerald-600">
              {totalCapacity > 0 ? Math.round((totalWorkload / totalCapacity) * 100) : 0}%
            </span>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">Optimal</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Sisa kuota siap tampung order kilat</span>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none">
          {[
            { id: 'ALL', label: 'Semua Kategori' },
            { id: 'CMT_JAHIT', label: 'CMT Jahit' },
            { id: 'SABLON_DTF', label: 'Sablon & DTF' },
            { id: 'BORDIR_KOMPUTER', label: 'Bordir Komputer' },
            { id: 'SUBLIMASI', label: 'Sublimasi' },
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

        {/* Search Bar */}
        <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari mitra, PIC, atau alamat..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs bg-transparent focus:outline-none text-slate-800"
          />
        </div>
      </div>

      {/* Grid Kartu Mitra Produksi */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredPartners.map((partner) => {
          const loadPercent = Math.min(100, Math.round((partner.currentWorkloadQty / partner.capacityPerWeek) * 100));

          return (
            <div
              key={partner.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                {/* Header Card */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-black text-slate-900">{partner.name}</h4>
                      {partner.status === 'PRIORITAS' && (
                        <span className="rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[9px] font-black px-1.5 py-0.2">
                          VIP Rekanan
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      {getCategoryBadge(partner.category)}
                      <div className="flex items-center text-amber-500 text-xs font-bold gap-0.5">
                        <Star className="h-3.5 w-3.5 fill-amber-400" />
                        <span>{partner.rating.toFixed(1)}</span>
                      </div>
                    </div>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                    partner.status === 'PENUH'
                      ? 'bg-rose-100 text-rose-800 border border-rose-200'
                      : partner.status === 'PRIORITAS'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                  }`}>
                    {partner.status === 'PENUH' ? 'Kapasitas Penuh' : partner.status === 'PRIORITAS' ? 'Siap Order' : 'Tersedia'}
                  </span>
                </div>

                {/* Info PIC & Lokasi */}
                <div className="mt-3.5 space-y-1.5 text-xs text-slate-600 bg-slate-50/70 p-3 rounded-xl border border-slate-150">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-500">PIC / Penanggung Jawab:</span>
                    <span className="font-bold text-slate-800">{partner.picName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-500">Alamat Workshop:</span>
                    <span className="font-medium text-slate-700 truncate max-w-[220px]" title={partner.address}>
                      {partner.address}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-500">Standar Ongkos Maklon:</span>
                    <span className="font-medium text-indigo-700 text-[11px] truncate max-w-[220px]" title={partner.priceStandardNote}>
                      {partner.priceStandardNote}
                    </span>
                  </div>
                </div>

                {/* Kapasitas & Progress Beban Kerja */}
                <div className="mt-3 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-600">Beban Kerja Saat Ini:</span>
                    <span className="font-bold text-slate-800">
                      {partner.currentWorkloadQty} / {partner.capacityPerWeek} Pcs ({loadPercent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all ${
                        loadPercent >= 90 ? 'bg-rose-500' : loadPercent >= 60 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${loadPercent}%` }}
                    />
                  </div>
                </div>

                {/* Job SPK Aktif */}
                {partner.activeSpks.length > 0 && (
                  <div className="mt-3.5 space-y-1.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Job SPK yang Sedang Ditangani ({partner.activeSpks.length}):
                    </p>
                    <div className="space-y-1">
                      {partner.activeSpks.map((spk, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-indigo-50/60 p-2 rounded-lg text-xs border border-indigo-100">
                          <div>
                            <span className="font-mono font-bold text-indigo-900 block">{spk.spkNumber}</span>
                            <span className="text-[11px] text-slate-600">{spk.product}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-black text-slate-800 block">{spk.qty} Pcs</span>
                            <span className="text-[10px] text-rose-600 font-semibold">Dl: {spk.deadline}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                <a
                  href={`https://wa.me/${partner.phone.replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(`Halo ${partner.picName} dari ${partner.name}, kami dari AL HIJAZ GARMENT ingin konfirmasi order maklon...`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  <span>Chat WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => alert(`Fitur Alokasi SPK Maklon ke ${partner.name}: Silakan pilih nomor SPK pada menu Overview Produksi.`)}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer text-center"
                >
                  Kirim Job SPK
                </button>

                <button
                  type="button"
                  onClick={() => handleDeletePartner(partner.id, partner.name)}
                  title="Hapus Mitra"
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredPartners.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 mb-3">
            <Briefcase className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Belum Ada Data Mitra Produksi</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
            Data bawaan telah dibersihkan. Anda dapat menambahkan data workshop rekanan maklon (CMT Jahit, Sablon, Bordir, dll) baru sesuai kebutuhan.
          </p>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Mitra Baru</span>
          </button>
        </div>
      )}

      {/* Modal Tambah Mitra Baru */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Pendaftaran Mitra Produksi Baru</h3>
                <p className="text-xs text-slate-500">Catat workshop rekanan CMT, vendor sablon, atau bordir</p>
              </div>
              <button 
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddPartner} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Mitra / Workshop Konveksi</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: CMT Barokah Jahit Kopo"
                  value={newPartner.name}
                  onChange={(e) => setNewPartner({ ...newPartner, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Kategori Layanan</label>
                  <select
                    value={newPartner.category}
                    onChange={(e) => setNewPartner({ ...newPartner, category: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none bg-white"
                  >
                    <option value="CMT_JAHIT">CMT Jahit Konveksi</option>
                    <option value="SABLON_DTF">Sablon Manual & DTF</option>
                    <option value="BORDIR_KOMPUTER">Bordir Komputer</option>
                    <option value="SUBLIMASI">Sublimasi Jersey</option>
                    <option value="FINISHING_PACKING">Finishing & Packing</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Kapasitas Produksi / Minggu</label>
                  <input
                    type="number"
                    required
                    placeholder="Contoh: 1500"
                    value={newPartner.capacityPerWeek}
                    onChange={(e) => setNewPartner({ ...newPartner, capacityPerWeek: parseInt(e.target.value, 10) || 0 })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nama PIC (Pemilik / Mandor)</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Kang Dadan"
                    value={newPartner.picName}
                    onChange={(e) => setNewPartner({ ...newPartner, picName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nomor WhatsApp PIC</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 08123456789"
                    value={newPartner.phone}
                    onChange={(e) => setNewPartner({ ...newPartner, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Alamat Workshop / Pabrik</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Jl. Cigondewah Hilir No. 24, Bandung"
                  value={newPartner.address}
                  onChange={(e) => setNewPartner({ ...newPartner, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Catatan Standar Ongkos Maklon</label>
                <input
                  type="text"
                  placeholder="Contoh: Kaos: Rp 3.500/pcs • Polo: Rp 6.000/pcs"
                  value={newPartner.priceStandardNote}
                  onChange={(e) => setNewPartner({ ...newPartner, priceStandardNote: e.target.value })}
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
                  Simpan Mitra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
