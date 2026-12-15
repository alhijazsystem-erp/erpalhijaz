'use client';

import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  Send, 
  ShieldAlert, 
  UserCheck, 
  Building2, 
  Star, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Filter, 
  Plus, 
  Reply, 
  Sparkles,
  HeartHandshake,
  MessageCircle,
  EyeOff,
  User,
  ThumbsUp
} from 'lucide-react';
import { UserRole } from '@/lib/types';

export interface CompanyFeedbackItem {
  id: string;
  type: 'employee' | 'customer';
  category: 'fasilitas' | 'mesin_alat' | 'sop_alur' | 'lingkungan' | 'layanan_cs' | 'kualitas_produk' | 'kecepatan_deadline' | 'lainnya';
  senderName: string;
  isAnonymous?: boolean;
  senderRoleOrPhone?: string;
  rating?: number; // 1-5 for customer
  orderNumber?: string; // Optional for customer
  subject: string;
  content: string;
  status: 'baru' | 'ditinjau' | 'ditindaklanjuti' | 'selesai';
  managementReply?: string;
  repliedAt?: string;
  repliedBy?: string;
  createdAt: string;
}

const INITIAL_FEEDBACKS: CompanyFeedbackItem[] = [
  {
    id: 'FB-EMP-001',
    type: 'employee',
    category: 'mesin_alat',
    senderName: 'Anonim (Karyawan Produksi)',
    isAnonymous: true,
    senderRoleOrPhone: 'Divisi Sablon',
    subject: 'Mata Rakel Sablon Nomor 3 Perlu Diganti Karetnya',
    content: 'Mata rakel untuk meja nomor 3 karetnya sudah mulai gumpil/tidak rata, bikin tarikan pasta rubber di kain combed sering belang tipis. Mohon pengadaan karet rakel baru.',
    status: 'ditindaklanjuti',
    managementReply: 'Sudah disetujui Pak Bos. HR & Purchasing sudah order 3 set karet rakel polyurethane baru ke supplier, estimasi tiba besok lusa.',
    repliedAt: '2026-09-22 14:30',
    repliedBy: 'Owner / Hendra',
    createdAt: '2026-09-22 09:15'
  },
  {
    id: 'FB-CUST-002',
    type: 'customer',
    category: 'kualitas_produk',
    senderName: 'PT Nusantara Jaya Makmur (Pak Bram)',
    isAnonymous: false,
    senderRoleOrPhone: '081288992211',
    rating: 5,
    orderNumber: 'AL HIJAZ-2026-003',
    subject: 'Hasil Bordir Komputer Poloshield Sangat Rapi & Presisi!',
    content: 'Pesanan polo shirt 200 pcs untuk gathering kantor kami hasilnya memuaskan sekali. Bordir dada dan punggung timbul rapi, bahan lacoste pique adem. Terima kasih tim AL HIJAZ!',
    status: 'selesai',
    managementReply: 'Alhamdulillah terima kasih banyak Pak Bram dan tim PT Nusantara Jaya Makmur atas kepercayaannya. Kami siap melayani pesanan seragam berikutnya!',
    repliedAt: '2026-09-21 16:00',
    repliedBy: 'Marketing / Siti',
    createdAt: '2026-09-21 11:20'
  },
  {
    id: 'FB-EMP-003',
    type: 'employee',
    category: 'fasilitas',
    senderName: 'Karyawan Jahit',
    isAnonymous: true,
    senderRoleOrPhone: 'Divisi Sewing',
    subject: 'Lampu Penerangan di Meja Jahit Overdeck Kurang Terang',
    content: 'Lampu neon panjang di atas meja overdeck sering kedip-kedip dan agak redup kalau pas shift mendung/sore. Mata jadi cepat lelah pas pasang rib leher.',
    status: 'baru',
    createdAt: '2026-09-23 08:30'
  },
  {
    id: 'FB-CUST-004',
    type: 'customer',
    category: 'kecepatan_deadline',
    senderName: 'Komunitas Motor CB Bandung (Kang Asep)',
    isAnonymous: false,
    senderRoleOrPhone: '085722334455',
    rating: 4,
    orderNumber: 'AL HIJAZ-2026-004',
    subject: 'Kualitas Jaket Coach Mantap, Pengiriman Agak Mepet 1 Hari',
    content: 'Bahan taslan parasut dan sablon DTF nya oke banget. Cuma pengiriman ekspedisinya agak mepet H-1 acara. Untung pas hari H sudah sampai. Next time minta prioritas ya min.',
    status: 'ditinjau',
    managementReply: 'Mohon maaf Kang Asep atas kendala ekspedisi kargo yang overload. Untuk order berikutnya kami jadwalkan selesai H-3 sebelum acara touring.',
    repliedAt: '2026-09-22 17:45',
    repliedBy: 'Owner / Hendra',
    createdAt: '2026-09-22 10:10'
  }
];

interface CompanyFeedbackViewProps {
  currentRole: UserRole;
}

export const CompanyFeedbackView: React.FC<CompanyFeedbackViewProps> = ({ currentRole }) => {
  const [feedbacks, setFeedbacks] = useState<CompanyFeedbackItem[]>(INITIAL_FEEDBACKS);
  const [filterType, setFilterType] = useState<'all' | 'employee' | 'customer'>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [replyModalItem, setReplyModalItem] = useState<CompanyFeedbackItem | null>(null);
  const [replyText, setReplyText] = useState<string>('');

  // Form State
  const [formData, setFormData] = useState({
    type: 'employee' as 'employee' | 'customer',
    category: 'fasilitas' as CompanyFeedbackItem['category'],
    senderName: '',
    isAnonymous: true,
    senderRoleOrPhone: '',
    rating: 5,
    orderNumber: '',
    subject: '',
    content: '',
  });

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('armey_company_feedbacks');
      if (saved) {
        setFeedbacks(JSON.parse(saved));
      } else {
        localStorage.setItem('armey_company_feedbacks', JSON.stringify(INITIAL_FEEDBACKS));
      }
    } catch {
      // fallback
    }
  }, []);

  const saveFeedbacks = (updated: CompanyFeedbackItem[]) => {
    setFeedbacks(updated);
    try {
      localStorage.setItem('armey_company_feedbacks', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const handleCreateFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subject.trim() || !formData.content.trim()) return;

    const newItem: CompanyFeedbackItem = {
      id: `FB-${formData.type === 'employee' ? 'EMP' : 'CUST'}-${Date.now().toString().slice(-4)}`,
      type: formData.type,
      category: formData.category,
      senderName: formData.isAnonymous && formData.type === 'employee' 
        ? 'Anonim (Karyawan)' 
        : (formData.senderName.trim() || (formData.type === 'employee' ? 'Karyawan Internal' : 'Konsumen')),
      isAnonymous: formData.isAnonymous,
      senderRoleOrPhone: formData.senderRoleOrPhone.trim() || undefined,
      rating: formData.type === 'customer' ? formData.rating : undefined,
      orderNumber: formData.orderNumber.trim() || undefined,
      subject: formData.subject.trim(),
      content: formData.content.trim(),
      status: 'baru',
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16)
    };

    const updated = [newItem, ...feedbacks];
    saveFeedbacks(updated);
    setShowAddModal(false);
    setFormData({
      type: 'employee',
      category: 'fasilitas',
      senderName: '',
      isAnonymous: true,
      senderRoleOrPhone: '',
      rating: 5,
      orderNumber: '',
      subject: '',
      content: '',
    });
  };

  const handleSaveReply = () => {
    if (!replyModalItem || !replyText.trim()) return;
    const updated = feedbacks.map(item => {
      if (item.id === replyModalItem.id) {
        return {
          ...item,
          managementReply: replyText.trim(),
          repliedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
          repliedBy: currentRole === 'owner' ? 'Owner / Hendra' : `Manajemen (${currentRole.toUpperCase()})`,
          status: 'ditindaklanjuti' as const
        };
      }
      return item;
    });
    saveFeedbacks(updated);
    setReplyModalItem(null);
    setReplyText('');
  };

  const handleUpdateStatus = (id: string, newStatus: CompanyFeedbackItem['status']) => {
    const updated = feedbacks.map(item => item.id === id ? { ...item, status: newStatus } : item);
    saveFeedbacks(updated);
  };

  const filteredFeedbacks = feedbacks.filter(item => {
    if (filterType !== 'all' && item.type !== filterType) return false;
    if (filterStatus !== 'all' && item.status !== filterStatus) return false;
    return true;
  });

  const employeeCount = feedbacks.filter(f => f.type === 'employee').length;
  const customerCount = feedbacks.filter(f => f.type === 'customer').length;
  const pendingCount = feedbacks.filter(f => f.status === 'baru' || f.status === 'ditinjau').length;
  const customerAvgRating = customerCount > 0 
    ? (feedbacks.filter(f => f.type === 'customer').reduce((acc, curr) => acc + (curr.rating || 5), 0) / customerCount).toFixed(1)
    : '5.0';

  const isOwnerOrAdmin = ['owner', 'admin'].includes(currentRole);

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400 border border-amber-400/30">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
                  Kotak Aduan, Kritik & Saran Perusahaan
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs px-2.5 py-0.5 font-bold">
                    Dual-Channel Aktif
                  </span>
                </h1>
                <p className="text-xs text-slate-300">
                  Wadah aspirasi internal karyawan & evaluasi kepuasan konsumen AL HIJAZ GARMENT untuk continuous improvement
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setFormData(prev => ({ ...prev, type: 'employee' }));
                setShowAddModal(true);
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow-md transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tulis Aduan / Saran</span>
            </button>
          </div>
        </div>

        {/* Quick KPI Stat Bar */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800">
          <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/60">
            <div className="text-[11px] text-slate-400 font-semibold">Total Masukan</div>
            <div className="text-xl font-black text-white mt-0.5">{feedbacks.length} <span className="text-xs text-slate-400 font-normal">Aspirasi</span></div>
          </div>
          <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/60">
            <div className="text-[11px] text-indigo-300 font-semibold flex items-center gap-1">
              <Building2 className="h-3 w-3" /> Aspirasi Karyawan
            </div>
            <div className="text-xl font-black text-indigo-300 mt-0.5">{employeeCount} <span className="text-xs text-slate-400 font-normal">Laporan</span></div>
          </div>
          <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/60">
            <div className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1">
              <UserCheck className="h-3 w-3" /> Ulasan Konsumen
            </div>
            <div className="text-xl font-black text-emerald-300 mt-0.5">{customerCount} <span className="text-xs text-slate-400 font-normal">({customerAvgRating} ★)</span></div>
          </div>
          <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/60">
            <div className="text-[11px] text-amber-400 font-semibold flex items-center gap-1">
              <Clock className="h-3 w-3" /> Menunggu Solusi
            </div>
            <div className="text-xl font-black text-amber-400 mt-0.5">{pendingCount} <span className="text-xs text-slate-400 font-normal">Perlu Aksi</span></div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              filterType === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Semua ({feedbacks.length})
          </button>
          <button
            onClick={() => setFilterType('employee')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              filterType === 'employee'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Aduan Karyawan ({employeeCount})</span>
          </button>
          <button
            onClick={() => setFilterType('customer')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              filterType === 'customer'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>Ulasan Konsumen ({customerCount})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">Semua Status</option>
            <option value="baru">Baru</option>
            <option value="ditinjau">Ditinjau</option>
            <option value="ditindaklanjuti">Ditindaklanjuti</option>
            <option value="selesai">Selesai</option>
          </select>
        </div>
      </div>

      {/* Feedbacks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredFeedbacks.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
            <MessageSquare className="h-10 w-10 mx-auto text-slate-300 mb-2" />
            <p className="font-semibold text-slate-600">Belum ada aduan atau kritik dalam filter ini</p>
            <p className="text-xs text-slate-400 mt-1">Gunakan tombol &quot;Tulis Aduan / Saran&quot; untuk mengajukan masukan baru</p>
          </div>
        ) : (
          filteredFeedbacks.map((item) => {
            const isEmp = item.type === 'employee';
            return (
              <div 
                key={item.id} 
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 p-5 shadow-xs transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        isEmp 
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' 
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        {isEmp ? <Building2 className="h-3 w-3" /> : <UserCheck className="h-3 w-3" />}
                        {isEmp ? 'Karyawan Internal' : 'Konsumen'}
                      </span>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">
                        {item.category.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>

                    {/* Status Badge */}
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      item.status === 'baru' 
                        ? 'bg-amber-100 text-amber-800 border border-amber-300' 
                        : item.status === 'ditinjau'
                        ? 'bg-blue-100 text-blue-800 border border-blue-300'
                        : item.status === 'ditindaklanjuti'
                        ? 'bg-purple-100 text-purple-800 border border-purple-300'
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    }`}>
                      {item.status}
                    </span>
                  </div>

                  {/* Rating if customer */}
                  {item.rating && (
                    <div className="flex items-center gap-1 text-amber-400">
                      {[...Array(5)].map((_, i) => (
                        <Star 
                          key={i} 
                          className={`h-4 w-4 ${i < (item.rating || 0) ? 'fill-amber-400' : 'text-slate-200'}`} 
                        />
                      ))}
                      <span className="text-xs font-black text-slate-700 ml-1.5">
                        {item.rating}.0 / 5.0
                      </span>
                      {item.orderNumber && (
                        <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded ml-2">
                          SPK: {item.orderNumber}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Subject & Body */}
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {item.subject}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed bg-slate-50/80 p-3 rounded-xl border border-slate-100">
                      &quot;{item.content}&quot;
                    </p>
                  </div>

                  {/* Management Reply Section */}
                  {item.managementReply && (
                    <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-3 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-amber-900">
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 text-amber-600" />
                          Tanggapan Manajemen ({item.repliedBy})
                        </span>
                        <span className="text-[10px] text-amber-700/80 font-normal">
                          {item.repliedAt}
                        </span>
                      </div>
                      <p className="text-xs text-amber-950 font-medium">
                        {item.managementReply}
                      </p>
                    </div>
                  )}
                </div>

                {/* Footer Info & Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <div className="flex items-center gap-1.5">
                    {item.isAnonymous ? (
                      <span className="flex items-center gap-1 text-slate-500 font-semibold">
                        <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                        {item.senderName}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-slate-700 font-semibold">
                        <User className="h-3.5 w-3.5 text-indigo-500" />
                        {item.senderName}
                      </span>
                    )}
                    {item.senderRoleOrPhone && (
                      <span className="text-[10px] text-slate-400">
                        ({item.senderRoleOrPhone})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400">
                      {item.createdAt}
                    </span>

                    {/* Action button for Owner / Admin */}
                    {isOwnerOrAdmin && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setReplyModalItem(item);
                            setReplyText(item.managementReply || '');
                          }}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer transition-all"
                          title="Tanggapi & Selesaikan"
                        >
                          <Reply className="h-3 w-3" />
                          <span>{item.managementReply ? 'Ubah Balasan' : 'Balas'}</span>
                        </button>

                        <select
                          value={item.status}
                          onChange={(e) => handleUpdateStatus(item.id, e.target.value as CompanyFeedbackItem['status'])}
                          className="text-[10px] font-bold bg-white border border-slate-200 rounded px-1.5 py-0.5 text-slate-700 cursor-pointer"
                        >
                          <option value="baru">Baru</option>
                          <option value="ditinjau">Ditinjau</option>
                          <option value="ditindaklanjuti">Tindaklanjut</option>
                          <option value="selesai">Selesai</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* MODAL: Tambah Feedback Baru */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-indigo-600" />
                Sampaikan Aduan, Kritik & Saran
              </h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateFeedback} className="space-y-4">
              {/* Channel Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kanal / Jenis Pengirim
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'employee', isAnonymous: true })}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      formData.type === 'employee'
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Building2 className="h-4 w-4" />
                    <span>Karyawan Internal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'customer', isAnonymous: false })}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      formData.type === 'customer'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <UserCheck className="h-4 w-4" />
                    <span>Konsumen / Klien</span>
                  </button>
                </div>
              </div>

              {/* Kategori */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kategori Masukan
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as CompanyFeedbackItem['category'] })}
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {formData.type === 'employee' ? (
                    <>
                      <option value="fasilitas">Fasilitas (Ruang Istirahat, Toilet, Dapur)</option>
                      <option value="mesin_alat">Peralatan & Mesin Produksi (Jahit, Sablon, Cutting)</option>
                      <option value="sop_alur">SOP & Alur Koordinasi Antar Divisi</option>
                      <option value="lingkungan">Lingkungan Kerja & Keselamatan</option>
                      <option value="lainnya">Lainnya / Saran Pengembangan</option>
                    </>
                  ) : (
                    <>
                      <option value="kualitas_produk">Kualitas Produk (Jahitan, Sablon, Bordir, Kain)</option>
                      <option value="layanan_cs">Pelayanan Marketing & CS</option>
                      <option value="kecepatan_deadline">Kecepatan Pengerjaan & Ketepatan Deadline</option>
                      <option value="lainnya">Harga, Penawaran & Lainnya</option>
                    </>
                  )}
                </select>
              </div>

              {/* Customer Rating if customer */}
              {formData.type === 'customer' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Rating Kepuasan (1 - 5 Bintang)
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setFormData({ ...formData, rating: star })}
                        className="cursor-pointer p-1"
                      >
                        <Star className={`h-6 w-6 ${star <= formData.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                      </button>
                    ))}
                    <span className="text-xs font-black text-slate-700 ml-2">{formData.rating} / 5 Bintang</span>
                  </div>
                </div>
              )}

              {/* Anonymous Checkbox (Karyawan) */}
              {formData.type === 'employee' ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isAnonymous}
                      onChange={(e) => setFormData({ ...formData, isAnonymous: e.target.checked })}
                      className="rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                      Kirim Sebagai Anonim (Nama Dirahasiakan)
                    </span>
                  </label>
                  {!formData.isAnonymous && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Nama Anda"
                        value={formData.senderName}
                        onChange={(e) => setFormData({ ...formData, senderName: e.target.value })}
                        className="text-xs border border-slate-200 rounded-lg p-2"
                      />
                      <input
                        type="text"
                        placeholder="Divisi (cth: Sablon, Jahit)"
                        value={formData.senderRoleOrPhone}
                        onChange={(e) => setFormData({ ...formData, senderRoleOrPhone: e.target.value })}
                        className="text-xs border border-slate-200 rounded-lg p-2"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama / Instansi Konsumen</label>
                    <input
                      type="text"
                      required
                      placeholder="Cth: Bpk. Budi / CV Mandiri"
                      value={formData.senderName}
                      onChange={(e) => setFormData({ ...formData, senderName: e.target.value })}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">No. WhatsApp / HP</label>
                    <input
                      type="text"
                      placeholder="081234567890"
                      value={formData.senderRoleOrPhone}
                      onChange={(e) => setFormData({ ...formData, senderRoleOrPhone: e.target.value })}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2"
                    />
                  </div>
                </div>
              )}

              {/* Subject */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Judul Aspirasi / Pokok Masalah
                </label>
                <input
                  type="text"
                  required
                  placeholder="Cth: Perbaikan Meja Sablon / Pujian Hasil Sablon"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-medium"
                />
              </div>

              {/* Content */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Detail Isi Laporan / Masukan
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Jelaskan secara rinci agar manajemen dapat menindaklanjuti secara cepat..."
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-medium focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Kirim Masukan Sekarang</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Tanggapan Manajemen */}
      {replyModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Reply className="h-4 w-4 text-amber-600" />
                Tanggapan Resmi Manajemen
              </h2>
              <button
                onClick={() => setReplyModalItem(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-slate-800">{replyModalItem.subject}</p>
              <p className="text-slate-600 text-[11px]">&quot;{replyModalItem.content}&quot;</p>
              <p className="text-[10px] text-slate-400 pt-1">Dari: {replyModalItem.senderName}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tulis Solusi / Jawaban Resmi
              </label>
              <textarea
                rows={4}
                placeholder="Contoh: Kami telah menjadwalkan perbaikan dengan teknisi besok pagi..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-medium"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReplyModalItem(null)}
                className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveReply}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Simpan Tanggapan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
