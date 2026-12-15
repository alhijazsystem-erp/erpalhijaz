'use client';

import React, { useState } from 'react';
import { 
  Building2, 
  MapPin, 
  TrendingUp, 
  Boxes, 
  ArrowRightLeft, 
  Plus, 
  CheckCircle2, 
  Users, 
  Layers, 
  DollarSign, 
  ShieldCheck, 
  Sparkles, 
  Truck,
  ExternalLink,
  ChevronRight,
  Phone,
  Trash2
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';

export interface BranchInfo {
  id: string;
  code: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  manager: string;
  roleType: 'PUSAT_HQ' | 'SHOWROOM_SALES' | 'WORKSHOP_SATELLITE' | 'DISTRIBUTION_HUB';
  capacityPcs: number;
  activeOrdersCount: number;
  monthlyRevenue: number;
  activeWorkers: number;
  status: 'ACTIVE' | 'PREPARING_2027';
  coordinates: string;
}

export interface InterBranchTransfer {
  id: string;
  fromBranch: string;
  toBranch: string;
  itemName: string;
  qty: number;
  unit: string;
  status: 'PENDING' | 'IN_TRANSIT' | 'RECEIVED';
  transferDate: string;
  courierNotes: string;
}

const INITIAL_BRANCHES: BranchInfo[] = [];

const INITIAL_TRANSFERS: InterBranchTransfer[] = [];

interface ArmeyBranchManagementViewProps {
  currentRole: UserRole;
  selectedBranchId: string;
  onSelectBranch: (branchId: string) => void;
}

export const ArmeyBranchManagementView: React.FC<ArmeyBranchManagementViewProps> = ({
  currentRole,
  selectedBranchId,
  onSelectBranch,
}) => {
  const [branches, setBranches] = useState<BranchInfo[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_branches');
        if (stored) {
          const parsed = JSON.parse(stored);
          const cleaned = Array.isArray(parsed) ? parsed.filter((b: BranchInfo) => !b.id.startsWith('br-')) : [];
          return cleaned;
        }
      } catch (e) {
        console.error('Error loading branches:', e);
      }
    }
    return INITIAL_BRANCHES;
  });

  const [transfers, setTransfers] = useState<InterBranchTransfer[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_branch_transfers');
        if (stored) {
          const parsed = JSON.parse(stored);
          const cleaned = Array.isArray(parsed) ? parsed.filter((t: InterBranchTransfer) => !t.id.startsWith('trf-10')) : [];
          return cleaned;
        }
      } catch (e) {
        console.error('Error loading branch transfers:', e);
      }
    }
    return INITIAL_TRANSFERS;
  });

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_branches', JSON.stringify(branches));
      } catch (e) {
        console.error('Error saving branches:', e);
      }
    }
  }, [branches]);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_branch_transfers', JSON.stringify(transfers));
      } catch (e) {
        console.error('Error saving transfers:', e);
      }
    }
  }, [transfers]);

  // Modal Tambah Cabang
  const [isAddBranchOpen, setIsAddBranchOpen] = useState(false);
  const [branchCode, setBranchCode] = useState('');
  const [branchName, setBranchName] = useState('');
  const [branchCity, setBranchCity] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchPhone, setBranchPhone] = useState('');
  const [branchManager, setBranchManager] = useState('');
  const [branchRoleType, setBranchRoleType] = useState<BranchInfo['roleType']>('WORKSHOP_SATELLITE');
  const [branchCapacity, setBranchCapacity] = useState('5000');

  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [trfFrom, setTrfFrom] = useState('');
  const [trfTo, setTrfTo] = useState('');
  const [trfItem, setTrfItem] = useState('');
  const [trfQty, setTrfQty] = useState('');
  const [trfUnit, setTrfUnit] = useState('Roll / Pcs');
  const [trfNotes, setTrfNotes] = useState('');

  const isOwnerOrAdmin = ['owner', 'admin'].includes(currentRole);

  const totalCapacity = branches.reduce((acc, b) => acc + b.capacityPcs, 0);
  const totalRevenue = branches.reduce((acc, b) => acc + b.monthlyRevenue, 0);
  const totalWorkers = branches.reduce((acc, b) => acc + b.activeWorkers, 0);
  const totalActiveOrders = branches.reduce((acc, b) => acc + b.activeOrdersCount, 0);

  const handleCreateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim() || !branchCode.trim()) return;

    const newBranch: BranchInfo = {
      id: `branch-${Date.now()}`,
      code: branchCode.trim().toUpperCase(),
      name: branchName.trim(),
      city: branchCity.trim() || 'Indonesia',
      address: branchAddress.trim() || '-',
      phone: branchPhone.trim() || '-',
      manager: branchManager.trim() || 'Kepala Cabang',
      roleType: branchRoleType,
      capacityPcs: Number(branchCapacity) || 5000,
      activeOrdersCount: 0,
      monthlyRevenue: 0,
      activeWorkers: 1,
      status: 'ACTIVE',
      coordinates: '0, 0',
    };

    setBranches([newBranch, ...branches]);
    setIsAddBranchOpen(false);
    setBranchCode('');
    setBranchName('');
    setBranchCity('');
    setBranchAddress('');
    setBranchPhone('');
    setBranchManager('');
    setBranchCapacity('5000');
  };

  const handleDeleteBranch = (id: string, name: string) => {
    if (confirm(`Yakin ingin menghapus data cabang "${name}"?`)) {
      setBranches(prev => prev.filter(b => b.id !== id));
      if (selectedBranchId === id && branches.length > 1) {
        const remaining = branches.filter(b => b.id !== id);
        onSelectBranch(remaining[0].id);
      }
    }
  };

  const handleDeleteTransfer = (id: string) => {
    if (confirm('Hapus riwayat mutasi ini?')) {
      setTransfers(prev => prev.filter(t => t.id !== id));
    }
  };

  const handleCreateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trfItem.trim() || !trfQty || !trfFrom || !trfTo) {
      alert('Mohon lengkapi cabang asal, cabang tujuan, item dan jumlah mutasi!');
      return;
    }

    const newTrf: InterBranchTransfer = {
      id: `trf-${Date.now()}`,
      fromBranch: trfFrom,
      toBranch: trfTo,
      itemName: trfItem.trim(),
      qty: Number(trfQty) || 1,
      unit: trfUnit,
      status: 'IN_TRANSIT',
      transferDate: new Date().toISOString().split('T')[0],
      courierNotes: trfNotes || 'Pengiriman reguler antar cabang',
    };

    setTransfers([newTrf, ...transfers]);
    setIsTransferModalOpen(false);
    setTrfItem('');
    setTrfQty('');
    setTrfNotes('');
    alert(`✅ Berhasil membuat surat jalan mutasi bahan dari ${trfFrom} ke ${trfTo}!`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner Hub Terintegrasi */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-armey-950 to-indigo-950 p-6 md:p-8 text-white shadow-xl border border-armey-800">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 border border-amber-400/30 px-3.5 py-1 text-amber-300 text-xs font-black tracking-wider uppercase">
              <Building2 className="h-3.5 w-3.5 text-amber-400" />
              <span>Sistem Manajemen Multi-Cabang & Workshop Terpadu</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white">
              Pusat Kendali Cabang AL HIJAZ Nasional
            </h1>
            <p className="text-xs md:text-sm text-slate-300 font-medium leading-relaxed">
              Seluruh cabang AL HIJAZ (Bandung HQ, Jakarta Selatan, Surabaya, dan Yogyakarta) beroperasi secara terintegrasi satu pintu ke pusat: standar kualitas jahitan identik, inventaris terhubung realtime, dan konsolidasi keuangan otomatis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isOwnerOrAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setIsAddBranchOpen(true)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-black text-xs border border-white/20 transition-all cursor-pointer active:scale-95"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Cabang Baru</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (branches.length < 2) {
                      alert('Silakan tambahkan minimal 2 cabang terlebih dahulu untuk melakukan mutasi bahan!');
                      return;
                    }
                    setTrfFrom(branches[0]?.name || '');
                    setTrfTo(branches[1]?.name || '');
                    setIsTransferModalOpen(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/25 transition-all cursor-pointer active:scale-95"
                >
                  <ArrowRightLeft className="h-4 w-4" />
                  <span>Mutasi Bahan Antar Cabang</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* KPI Konsolidasi Nasional */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Omzet Konsolidasi Nasional
          </span>
          <p className="text-xl font-black text-emerald-600 mt-1">
            {formatRupiah(totalRevenue)}
          </p>
          <span className="text-[10px] text-slate-500 font-medium">Akumulasi 4 Titik Cabang</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Kapasitas Total Produksi
          </span>
          <p className="text-xl font-black text-indigo-950 mt-1">
            {totalCapacity.toLocaleString('id-ID')} Pcs/Bln
          </p>
          <span className="text-[10px] text-indigo-600 font-medium">Bahan Baku & CMT Terpadu</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Pesanan Berjalan Antar Cabang
          </span>
          <p className="text-xl font-black text-slate-900 mt-1">
            {totalActiveOrders} SPK Aktif
          </p>
          <span className="text-[10px] text-amber-600 font-medium">Monitoring Realtime Alur Estafet</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Insan Pekerja Nasional
          </span>
          <p className="text-xl font-black text-slate-900 mt-1">
            {totalWorkers} Karyawan
          </p>
          <span className="text-[10px] text-slate-500 font-medium">SDM Kantor, Toko & Penjahit</span>
        </div>
      </div>

      {/* Skema 1 Pintu / Blueprint Cabang AL HIJAZ */}
      <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/50 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-600" />
          <h3 className="text-base font-black text-slate-900">
            Skema Standar Terintegrasi Satu Arah dari Pusat (AL HIJAZ Unified Operating System)
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-2xl bg-white p-4 border border-indigo-100 shadow-2xs space-y-1.5">
            <div className="flex items-center gap-2 font-black text-indigo-950">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-white text-[11px]">1</span>
              <span>Standar Desain & Pola Terpusat</span>
            </div>
            <p className="text-slate-600 leading-relaxed font-medium">
              Semua pola cutting, file sablon vector, dan file bordir EMB dibuat & divalidasi oleh Studio Desain Pusat Bandung. Cabang hanya mengeksekusi file yang telah disetujui.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-4 border border-indigo-100 shadow-2xs space-y-1.5">
            <div className="flex items-center gap-2 font-black text-indigo-950">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-white text-[11px]">2</span>
              <span>Pembelian Bahan Skala Besar (Bulk Purchasing)</span>
            </div>
            <p className="text-slate-600 leading-relaxed font-medium">
              Pembelian kain pabrik, benang, dan aksesoris dilakukan terpusat di Bandung untuk mendapatkan harga termurah, lalu didistribusikan ke gudang satelit cabang.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-4 border border-indigo-100 shadow-2xs space-y-1.5">
            <div className="flex items-center gap-2 font-black text-indigo-950">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-white text-[11px]">3</span>
              <span>Rekening & Keuangan Konsolidasi</span>
            </div>
            <p className="text-slate-600 leading-relaxed font-medium">
              Seluruh pembayaran invoice DP dan pelunasan konsumen masuk ke rekening korporasi induk AL HIJAZ GARMENT, mencegah kebocoran kas daerah.
            </p>
          </div>
        </div>
      </div>

      {/* Daftar Kartu Cabang AL HIJAZ */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-indigo-600" />
            <span>Titik Operasional Cabang AL HIJAZ ({branches.length} Lokasi)</span>
          </h3>
          <div className="flex items-center gap-3">
            {isOwnerOrAdmin && (
              <button
                type="button"
                onClick={() => setIsAddBranchOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Cabang</span>
              </button>
            )}
            <span className="text-xs text-slate-400">
              Klik kartu untuk memilih cabang
            </span>
          </div>
        </div>

        {branches.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center space-y-2">
            <Building2 className="h-10 w-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Belum Ada Titik Cabang AL HIJAZ</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Data cabang bawaan telah dibersihkan. Daftarkan kantor cabang induk, showroom VIP, atau workshop satelit Anda.
            </p>
            {isOwnerOrAdmin && (
              <button
                type="button"
                onClick={() => setIsAddBranchOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs mt-2 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Cabang Baru</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {branches.map((b) => {
              const isSelected = selectedBranchId === b.id;

              return (
                <div
                  key={b.id}
                  onClick={() => onSelectBranch(b.id)}
                  className={`rounded-3xl border p-5 transition-all cursor-pointer shadow-xs ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500 shadow-md'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-slate-900 text-white font-mono text-[10px] font-black px-2 py-0.5">
                          {b.code}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          b.roleType === 'PUSAT_HQ' 
                            ? 'bg-amber-100 text-amber-800' 
                            : 'bg-indigo-100 text-indigo-800'
                        }`}>
                          {b.roleType === 'PUSAT_HQ' ? 'Kantor Induk & Pabrik Pusat' : b.roleType.replace('_', ' ')}
                        </span>
                      </div>

                      <h4 className="text-base font-black text-slate-900 mt-1">
                        {b.name}
                      </h4>

                      <p className="text-xs text-slate-500 flex items-start gap-1 pt-0.5">
                        <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
                        <span>{b.address}</span>
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Omzet Cabang
                      </span>
                      <span className="text-sm font-black text-emerald-600">
                        {formatRupiah(b.monthlyRevenue)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-slate-50 p-2">
                      <span className="text-[10px] text-slate-400 block font-semibold">Kapasitas</span>
                      <span className="font-bold text-slate-800">{b.capacityPcs.toLocaleString()} pcs</span>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2">
                      <span className="text-[10px] text-slate-400 block font-semibold">Pesanan Aktif</span>
                      <span className="font-bold text-indigo-700">{b.activeOrdersCount} SPK</span>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2">
                      <span className="text-[10px] text-slate-400 block font-semibold">SDM Tim</span>
                      <span className="font-bold text-slate-800">{b.activeWorkers} Orang</span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3 text-slate-400" />
                      <span>PIC: <b>{b.manager}</b></span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 font-mono text-[10px]">
                        <Phone className="h-3 w-3 text-slate-400" />
                        <span>{b.phone}</span>
                      </span>
                      {isOwnerOrAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteBranch(b.id, b.name);
                          }}
                          title="Hapus Cabang"
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Riwayat Mutasi Bahan Baku Antar Cabang */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-indigo-600" />
            <h3 className="text-sm font-black text-slate-900">
              Riwayat Mutasi Stok & Bahan Antar Cabang
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            Terhubung dengan Barcode Gudang Pusat
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
              <tr>
                <th className="p-3">No. Mutasi</th>
                <th className="p-3">Dari Cabang</th>
                <th className="p-3">Ke Cabang</th>
                <th className="p-3">Item Bahan</th>
                <th className="p-3 text-center">Jumlah</th>
                <th className="p-3">Status Pengiriman</th>
                <th className="p-3">Keterangan Ekspedisi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transfers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    Belum ada riwayat mutasi bahan antar cabang.
                  </td>
                </tr>
              ) : (
                transfers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono font-bold text-indigo-700">{t.id}</td>
                    <td className="p-3 font-semibold text-slate-800">{t.fromBranch}</td>
                    <td className="p-3 font-semibold text-indigo-900">{t.toBranch}</td>
                    <td className="p-3 text-slate-800">{t.itemName}</td>
                    <td className="p-3 text-center font-bold text-slate-900">{t.qty} {t.unit}</td>
                    <td className="p-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        t.status === 'RECEIVED' 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : 'bg-amber-100 text-amber-800 animate-pulse'
                      }`}>
                        {t.status === 'RECEIVED' ? '✓ Diterima' : '🚚 Dalam Pengiriman'}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span>{t.courierNotes}</span>
                        {isOwnerOrAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteTransfer(t.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors ml-2"
                            title="Hapus Catatan Mutasi"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Mutasi Bahan */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <ArrowRightLeft className="h-5 w-5 text-indigo-600" />
                <span>Formulir Mutasi Bahan Antar Cabang</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTransfer} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Dari Cabang Asal:</label>
                  <select
                    value={trfFrom}
                    onChange={(e) => setTrfFrom(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 font-medium"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ke Cabang Tujuan:</label>
                  <select
                    value={trfTo}
                    onChange={(e) => setTrfTo(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 font-medium"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Item Bahan / Kain:</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Kain Cotton Fleece Hitam Reaktif"
                  value={trfItem}
                  onChange={(e) => setTrfItem(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jumlah:</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Contoh: 10"
                    value={trfQty}
                    onChange={(e) => setTrfQty(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Satuan:</label>
                  <input
                    type="text"
                    value={trfUnit}
                    onChange={(e) => setTrfUnit(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Keterangan Ekspedisi / Nomor Truk:</label>
                <input
                  type="text"
                  placeholder="Contoh: Truk Logistik AL HIJAZ D 8829 AB / Sopir Kang Yayan"
                  value={trfNotes}
                  onChange={(e) => setTrfNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="px-4 py-2 text-slate-500 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black shadow-md cursor-pointer"
                >
                  Kirim Mutasi Bahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Cabang Baru */}
      {isAddBranchOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Building2 className="h-5 w-5 text-indigo-600" />
                <span>Tambah Titik Cabang AL HIJAZ Baru</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddBranchOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateBranch} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kode Cabang *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: SBY-01"
                    value={branchCode}
                    onChange={(e) => setBranchCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-bold uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipe Peran Cabang</label>
                  <select
                    value={branchRoleType}
                    onChange={(e) => setBranchRoleType(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  >
                    <option value="PUSAT_HQ">Kantor & Workshop Induk Pusat</option>
                    <option value="SHOWROOM_SALES">Showroom & Storefront Sales</option>
                    <option value="WORKSHOP_SATELLITE">Workshop Produksi Satelit</option>
                    <option value="DISTRIBUTION_HUB">Hub Distribusi Logistik</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Cabang Resmi *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Cabang Surabaya Rungkut"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kota & Provinsi</label>
                  <input
                    type="text"
                    placeholder="Contoh: Surabaya, Jawa Timur"
                    value={branchCity}
                    onChange={(e) => setBranchCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor WhatsApp Cabang</label>
                  <input
                    type="text"
                    placeholder="Contoh: 0812-3456-7890"
                    value={branchPhone}
                    onChange={(e) => setBranchPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Alamat Lengkap</label>
                <textarea
                  rows={2}
                  placeholder="Alamat jalan, gedung, kawasan workshop..."
                  value={branchAddress}
                  onChange={(e) => setBranchAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">PIC / Kepala Cabang</label>
                  <input
                    type="text"
                    placeholder="Nama PIC Cabang"
                    value={branchManager}
                    onChange={(e) => setBranchManager(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kapasitas Produksi (Pcs/Bln)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="5000"
                    value={branchCapacity}
                    onChange={(e) => setBranchCapacity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddBranchOpen(false)}
                  className="px-4 py-2 text-slate-500 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                >
                  Simpan Cabang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
