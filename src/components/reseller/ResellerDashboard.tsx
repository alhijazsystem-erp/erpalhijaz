'use client';

import React, { useState, useEffect } from 'react';
import { 
  Share2, 
  Star, 
  Sparkles, 
  CheckCircle2, 
  UserCheck, 
  Trophy, 
  MapPin, 
  Phone, 
  Users, 
  Crown, 
  Check, 
  X, 
  Mail, 
  Instagram, 
  Key, 
  Send, 
  FileText, 
  ExternalLink, 
  ShieldCheck, 
  AlertCircle, 
  Plus, 
  Trash2,
  Eye,
  CreditCard,
  BookOpen,
  GraduationCap,
  Target,
  ShieldAlert,
  Building,
  Compass,
  Radio,
  Camera,
  Sliders,
  Package
} from 'lucide-react';
import { initialResellers } from '@/lib/mockData';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { 
  getAllResellerApplications, 
  getAllMemberApplications, 
  approveResellerAction, 
  rejectResellerAction, 
  approveMemberAction, 
  rejectMemberAction,
  deleteResellerApplicationAction,
  deleteMemberApplicationAction,
  getResellerPriceProposalsAction,
  reviewResellerPriceProposalAction,
  deleteResellerPriceProposalAction
} from '@/actions/members_resellers';
import { 
  ResellerApplicationData,
  MemberApplicationData,
  ResellerPriceProposal,
  createWhatsAppDirectUrl,
  RESELLER_ADMIN_PHONE,
  MEMBER_ADMIN_PHONE
} from '@/lib/memberResellerHelpers';
import { ResellerDistributionRadarMap } from './ResellerDistributionRadarMap';

export const ResellerDashboard: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'leaderboard' | 'peta_mitra' | 'reseller_apps' | 'member_apps' | 'nego_proposals'>('leaderboard');
  const [resellers, setResellers] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('armey_resellers_list');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error('Error loading resellers:', e);
      }
    }
    return initialResellers;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_resellers_list', JSON.stringify(resellers));
      } catch (e) {
        console.error('Error saving resellers:', e);
      }
    }
  }, [resellers]);

  // Modal Tambah Reseller
  const [isAddResellerOpen, setIsAddResellerOpen] = useState(false);
  const [newResellerName, setNewResellerName] = useState('');
  const [newResellerCity, setNewResellerCity] = useState('');
  const [newResellerPhone, setNewResellerPhone] = useState('');

  // Applications state
  const [resellerApps, setResellerApps] = useState<ResellerApplicationData[]>([]);
  const [memberApps, setMemberApps] = useState<MemberApplicationData[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);

  // Modal Approve Reseller State
  const [approveResellerTarget, setApproveResellerTarget] = useState<ResellerApplicationData | null>(null);
  const [previewResellerTarget, setPreviewResellerTarget] = useState<ResellerApplicationData | null>(null);
  const [resellerUsername, setResellerUsername] = useState('');
  const [resellerPassword, setResellerPassword] = useState('');
  const [resellerInterviewNotes, setResellerInterviewNotes] = useState('');
  const [resellerSuccessWaUrl, setResellerSuccessWaUrl] = useState<string | null>(null);

  // Modal Approve Member State
  const [approveMemberTarget, setApproveMemberTarget] = useState<MemberApplicationData | null>(null);
  const [memberUsername, setMemberUsername] = useState('');
  const [memberPassword, setMemberPassword] = useState('');
  const [memberCardNo, setMemberCardNo] = useState('');
  const [memberSuccessWaUrl, setMemberSuccessWaUrl] = useState<string | null>(null);

  // Price Proposals (Nego Harga Khusus) State
  const [proposals, setProposals] = useState<ResellerPriceProposal[]>([]);
  const [proposalFilter, setProposalFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'COUNTER_OFFER' | 'REJECTED'>('ALL');
  const [reviewProposalTarget, setReviewProposalTarget] = useState<ResellerPriceProposal | null>(null);
  const [reviewStatus, setReviewStatus] = useState<'APPROVED' | 'COUNTER_OFFER' | 'REJECTED'>('APPROVED');
  const [reviewOfferPrice, setReviewOfferPrice] = useState<number>(0);
  const [reviewAdminNotes, setReviewAdminNotes] = useState<string>('');
  const [reviewSuccessWaUrl, setReviewSuccessWaUrl] = useState<string | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Load applications
  const fetchApplications = async () => {
    setLoadingApps(true);
    try {
      const [rApps, mApps, propList] = await Promise.all([
        getAllResellerApplications(),
        getAllMemberApplications(),
        getResellerPriceProposalsAction()
      ]);
      setResellerApps(rApps);
      setMemberApps(mApps);
      setProposals(propList);
    } catch (err) {
      console.warn('Error fetching apps:', err);
    } finally {
      setLoadingApps(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const activeCount = resellers.filter((r) => r.activeStatus).length;
  const inactiveCount = resellers.length - activeCount;
  const totalVolume = resellers.reduce((acc, r) => acc + r.totalSalesVolume, 0);

  const pendingResellerCount = resellerApps.filter((a) => a.status === 'PENDING').length;
  const pendingMemberCount = memberApps.filter((a) => a.status === 'PENDING').length;
  const pendingProposalCount = proposals.filter((p) => p.status === 'PENDING').length;

  const handleToggleCoreTeam = (index: number) => {
    const updated = [...resellers];
    updated[index].isCoreTeamCandidate = !updated[index].isCoreTeamCandidate;
    setResellers(updated);

    if (updated[index].isCoreTeamCandidate) {
      alert(`Selamat! ${updated[index].name} berhasil ditandai sebagai Kandidat Tim Inti Marketing AL HIJAZ GARMENT.`);
    }
  };

  // Buka dialog approve Reseller
  const handleOpenApproveReseller = (app: ResellerApplicationData) => {
    // Utamakan email/username yang telah didaftarkan oleh pemohon, serta password yang mereka buat
    const cleanUser = app.username || app.email || (app.fullName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) + Math.floor(10 + Math.random() * 90));
    const cleanPass = app.password || ('AL HIJAZ' + Math.floor(1000 + Math.random() * 9000));
    setApproveResellerTarget(app);
    setResellerUsername(cleanUser);
    setResellerPassword(cleanPass);
    setResellerInterviewNotes('Pendaftaran mandiri reseller telah diverifikasi identitas dan disetujui.');
    setResellerSuccessWaUrl(null);
  };

  // Submit approve Reseller
  const handleSubmitApproveReseller = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveResellerTarget) return;

    const res = await approveResellerAction({
      applicationId: approveResellerTarget.id,
      username: resellerUsername,
      password: resellerPassword,
      interviewNotes: resellerInterviewNotes,
    });

    if (res.success) {
      setResellerSuccessWaUrl(res.waNotifUrl || null);
      fetchApplications();
    } else {
      alert('Gagal menyetujui pendaftaran.');
    }
  };

  // Tolak Reseller
  const handleRejectReseller = async (id: string) => {
    if (!confirm('Yakin ingin menolak pendaftaran reseller ini?')) return;
    await rejectResellerAction(id);
    fetchApplications();
  };

  // Buka dialog approve Member
  const handleOpenApproveMember = (app: MemberApplicationData) => {
    const cleanUser = app.fullName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) + Math.floor(10 + Math.random() * 90);
    const cleanPass = 'vip' + Math.floor(1000 + Math.random() * 9000);
    const cardId = `AL HIJAZ-VIP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    setApproveMemberTarget(app);
    setMemberUsername(cleanUser);
    setMemberPassword(cleanPass);
    setMemberCardNo(cardId);
    setMemberSuccessWaUrl(null);
  };

  // Submit approve Member
  const handleSubmitApproveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveMemberTarget) return;

    const res = await approveMemberAction({
      applicationId: approveMemberTarget.id,
      username: memberUsername,
      password: memberPassword,
      memberCardNumber: memberCardNo,
    });

    if (res.success) {
      setMemberSuccessWaUrl(res.waNotifUrl || null);
      fetchApplications();
    } else {
      alert('Gagal menyetujui pendaftaran member.');
    }
  };

  // Tolak Member
  const handleRejectMember = async (id: string) => {
    if (!confirm('Yakin ingin menolak pendaftaran member ini?')) return;
    await rejectMemberAction(id);
    fetchApplications();
  };

  // Hapus Reseller Application
  const handleDeleteResellerApp = async (id: string, name: string) => {
    if (!confirm(`Hapus permanen data pendaftar reseller "${name}"?`)) return;
    await deleteResellerApplicationAction(id);
    fetchApplications();
  };

  // Hapus Member Application
  const handleDeleteMemberApp = async (id: string, name: string) => {
    if (!confirm(`Hapus permanen data pendaftar member "${name}"?`)) return;
    await deleteMemberApplicationAction(id);
    fetchApplications();
  };

  // Buka dialog review Proposal Nego
  const handleOpenReviewProposal = (prop: ResellerPriceProposal) => {
    setReviewProposalTarget(prop);
    setReviewStatus(prop.status === 'PENDING' ? 'APPROVED' : prop.status);
    setReviewOfferPrice(prop.adminOfferPricePerPcs || prop.clientTargetBudgetPerPcs);
    setReviewAdminNotes(prop.adminNotes || '');
    setReviewSuccessWaUrl(null);
  };

  const handleSubmitReviewProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewProposalTarget) return;

    setIsSubmittingReview(true);
    try {
      const res = await reviewResellerPriceProposalAction({
        id: reviewProposalTarget.id,
        status: reviewStatus,
        adminOfferPricePerPcs: reviewOfferPrice,
        adminNotes: reviewAdminNotes.trim()
      });

      if (res.success && res.data) {
        const statusLabel = reviewStatus === 'APPROVED' 
          ? 'DISETUJUI / ACC HARGA' 
          : reviewStatus === 'COUNTER_OFFER' 
          ? 'SOLUSI REKAYASA SPESIFIKASI DITAWARKAN' 
          : 'BELUM MEMENUHI SYARAT HPP PABRIK';

        const waText = [
          `*RESPONS RESMI TIM PRODUKSI AL HIJAZ GARMENT - NEGO HARGA KHUSUS*`,
          `Halo Kak *${reviewProposalTarget.resellerName}*,`,
          `Terkait permohonan review harga khusus proyek Anda:`,
          `• ID Pengajuan: *#${reviewProposalTarget.id}*`,
          `• Produk: *${reviewProposalTarget.productName}* (${reviewProposalTarget.qty} Pcs)`,
          `• Klien / Kategori: *${reviewProposalTarget.clientName || '-'}* (${reviewProposalTarget.projectCategory})`,
          ``,
          `*Hasil Review Manajemen Produksi AL HIJAZ:*`,
          `• Status: *${statusLabel}*`,
          `• Harga Satuan Pabrik: *${formatRupiah(reviewOfferPrice)} / pcs*`,
          reviewAdminNotes ? `• Catatan / Solusi Teknis: "${reviewAdminNotes}"` : '',
          ``,
          `Silakan akses kembali Portal Reseller Anda di https://www.alhijaz-management-system.com/reseller untuk memproses SPK atau cetak Surat Penawaran Resmi ke klien. Terima kasih.`,
          ``,
          `Salam hangat,`,
          `*Divisi Produksi & Estimasi HPP AL HIJAZ GARMENT*`
        ].filter(Boolean).join('\n');

        const waUrl = createWhatsAppDirectUrl(reviewProposalTarget.resellerPhone, waText);
        setReviewSuccessWaUrl(waUrl);
        fetchApplications();
      } else {
        alert(res.error || 'Gagal menyimpan review proposal.');
      }
    } catch (err: any) {
      alert(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteProposal = async (id: string) => {
    if (!confirm('Hapus permanen data pengajuan nego ini?')) return;
    await deleteResellerPriceProposalAction(id);
    fetchApplications();
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black tracking-tight text-slate-900">
            Pusat Kemitraan Reseller & Member AL HIJAZ GARMENT
          </h2>
          <p className="text-xs text-slate-500">
            Kelola mitra tim sales, tinjau berkas pendaftaran calon reseller & member baru, dan terbitkan kredensial login akun.
          </p>
          <div className="mt-2">
            <a
              href="https://www.alhijaz-management-system.com/reseller"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 border border-amber-300/80 text-amber-950 font-black text-[11px] hover:bg-amber-100 transition-all shadow-2xs"
            >
              <ExternalLink className="h-3 w-3 text-amber-600" />
              <span>Buka Portal Reseller Publik (https://www.alhijaz-management-system.com/reseller)</span>
            </a>
          </div>
        </div>

        {/* Sub-Tabs Navigasi */}
        <div className="flex items-center gap-1.5 rounded-2xl bg-slate-100 p-1.5 border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveSubTab('leaderboard')}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'leaderboard'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            <span>Papan Peringkat Reseller</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('peta_mitra')}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'peta_mitra'
                ? 'bg-slate-900 text-amber-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="h-3.5 w-3.5 text-amber-400" />
            <span>Radar Peta Mitra</span>
            <span className="rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black px-1.5 py-0.2">
              GPS
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('reseller_apps')}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'reseller_apps'
                ? 'bg-white text-amber-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-3.5 w-3.5 text-amber-600" />
            <span>Pendaftar Reseller</span>
            {pendingResellerCount > 0 && (
              <span className="rounded-full bg-amber-500 text-slate-950 text-[10px] font-black px-1.5 py-0.2">
                {pendingResellerCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('member_apps')}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'member_apps'
                ? 'bg-white text-purple-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Crown className="h-3.5 w-3.5 text-purple-600" />
            <span>Pendaftar Member VIP</span>
            {pendingMemberCount > 0 && (
              <span className="rounded-full bg-purple-600 text-white text-[10px] font-black px-1.5 py-0.2">
                {pendingMemberCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('nego_proposals')}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'nego_proposals'
                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-xs font-black'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>Nego Harga Khusus</span>
            {pendingProposalCount > 0 && (
              <span className="rounded-full bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.2 animate-pulse">
                {pendingProposalCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TAB: RADAR PETA SEBARAN MITRA RESELLER RESMI (TERPANTAU ERP) */}
      {/* ------------------------------------------------------------- */}
      {activeSubTab === 'peta_mitra' && (
        <div className="space-y-6 animate-fade-in">
          <ResellerDistributionRadarMap
            resellerApps={resellerApps}
            onApproveReseller={handleOpenApproveReseller}
          />
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 1: LEADERBOARD PERFORMA RESELLER (EXISTING) */}
      {/* ------------------------------------------------------------- */}
      {activeSubTab === 'leaderboard' && (
        <div className="space-y-6 animate-fade-in">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Total Reseller Terdaftar
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <h3 className="text-2xl font-black text-slate-900">{resellers.length}</h3>
                <span className="text-xs text-emerald-600 font-semibold">Mitra Konveksi</span>
              </div>
              <div className="mt-2 flex gap-2 text-[11px]">
                <span className="rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 font-bold border border-emerald-200">
                  {activeCount} Aktif Berjualan
                </span>
                <span className="rounded-full bg-slate-100 text-slate-500 px-2 py-0.5 font-medium">
                  {inactiveCount} Pasif
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 to-white p-5 shadow-xs">
              <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">
                Total Omset Penjualan Reseller
              </span>
              <h3 className="text-2xl font-black text-indigo-950 mt-1">
                {formatRupiah(totalVolume)}
              </h3>
              <p className="text-[11px] text-slate-500 mt-1">
                Kontribusi signifikan pada volume produksi workshop
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/80 to-white p-5 shadow-xs">
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Kandidat Tim Inti Terpilih
              </span>
              <h3 className="text-2xl font-black text-amber-900 mt-1">
                {resellers.filter((r) => r.isCoreTeamCandidate).length} Reseller
              </h3>
              <p className="text-[11px] text-amber-700 mt-1">
                Siap untuk ditawari kontrak eksklusif / bonus agen utama
              </p>
            </div>
          </div>

          {/* Leaderboard Table */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                <span>Papan Peringkat Penjualan Reseller</span>
              </h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddResellerOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Reseller</span>
                </button>
                <span className="text-xs text-slate-400">Diperbarui Berdasarkan Realisasi Order</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <tr>
                    <th className="p-3">Rank</th>
                    <th className="p-3">Nama Mitra Reseller</th>
                    <th className="p-3">Tier Mitra</th>
                    <th className="p-3">Kota / Wilayah</th>
                    <th className="p-3 text-center">Total Pesanan</th>
                    <th className="p-3 text-right">Volume Omset</th>
                    <th className="p-3 text-right">Saldo Komisi (5%)</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Aksi & Rekrut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resellers.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-10 text-center">
                        <div className="max-w-md mx-auto space-y-2">
                          <Trophy className="h-8 w-8 text-slate-300 mx-auto" />
                          <p className="text-xs font-bold text-slate-700">Belum Ada Data Mitra Reseller</p>
                          <p className="text-[11px] text-slate-400">Data bawaan telah dibersihkan. Klik tombol di bawah untuk mendaftarkan mitra reseller baru.</p>
                          <button
                            type="button"
                            onClick={() => setIsAddResellerOpen(true)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs cursor-pointer mt-1"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Tambah Reseller Baru</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    resellers
                      .sort((a, b) => (b.totalSalesVolume || 0) - (a.totalSalesVolume || 0))
                      .map((reseller, idx) => {
                        const volume = reseller.totalSalesVolume || 0;
                        const tier = volume >= 30000000 
                          ? { name: 'Platinum Sultan', badge: 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black', icon: '' }
                          : volume >= 15000000
                          ? { name: 'Gold Champion', badge: 'bg-amber-100 text-amber-900 border border-amber-300 font-bold', icon: '' }
                          : volume >= 5000000
                          ? { name: 'Silver Star', badge: 'bg-slate-100 text-slate-800 border border-slate-300 font-bold', icon: '' }
                          : { name: 'Bronze Partner', badge: 'bg-orange-50 text-orange-900 border border-orange-200', icon: '' };

                        const commission = Math.round(volume * 0.05);

                        return (
                        <tr key={reseller.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="p-3 font-bold">
                            {idx === 0 && <span className="text-amber-500 font-black">Rank #1</span>}
                            {idx === 1 && <span className="text-slate-500 font-black">Rank #2</span>}
                            {idx === 2 && <span className="text-amber-700 font-black">Rank #3</span>}
                            {idx > 2 && <span className="text-slate-400">#{idx + 1}</span>}
                          </td>
                          <td className="p-3">
                            <span className="font-bold text-slate-900 block">{reseller.name}</span>
                            <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {reseller.phone}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] ${tier.badge}`}>
                              <span>{tier.icon}</span>
                              <span>{tier.name}</span>
                            </span>
                          </td>
                          <td className="p-3 font-medium text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              {reseller.city}
                            </span>
                          </td>
                          <td className="p-3 text-center font-bold text-indigo-700">
                            {(reseller as any).totalSalesCount ?? reseller.totalOrders ?? 0} SPK
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900">
                            {formatRupiah(volume)}
                          </td>
                          <td className="p-3 text-right">
                            <span className="font-mono font-black text-emerald-700 block text-xs">
                              {formatRupiah(commission)}
                            </span>
                            <button
                              type="button"
                              onClick={() => alert(`Permintaan pencairan komisi ${formatRupiah(commission)} untuk ${reseller.name} diproses ke antrean transfer finance.`)}
                              className="text-[9px] font-bold text-indigo-600 hover:text-indigo-900 underline cursor-pointer mt-0.5"
                            >
                              Cairkan Komisi
                            </button>
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                reseller.activeStatus
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {reseller.activeStatus ? 'Aktif' : 'Pasif'}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleToggleCoreTeam(idx)}
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                                  reseller.isCoreTeamCandidate
                                    ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-xs'
                                    : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                <Star className={`h-3 w-3 ${reseller.isCoreTeamCandidate ? 'text-amber-600 fill-amber-500' : 'text-slate-400'}`} />
                                <span>{reseller.isCoreTeamCandidate ? 'Kandidat Tim Inti' : 'Ajukan Rekrut'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Yakin ingin menghapus mitra reseller ${reseller.name}?`)) {
                                    setResellers(prev => prev.filter(r => r.id !== reseller.id));
                                  }
                                }}
                                title="Hapus Reseller"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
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
        </div>
      )}

      {/* Modal Tambah Reseller Baru */}
      {isAddResellerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-sm text-slate-900">Tambah Mitra Reseller Baru</h3>
              <button 
                type="button" 
                onClick={() => setIsAddResellerOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (!newResellerName.trim()) return;
              const created = {
                id: `res-${Date.now()}`,
                name: newResellerName.trim(),
                city: newResellerCity.trim() || 'Indonesia',
                phone: newResellerPhone.trim() || '-',
                totalSalesVolume: 0,
                totalOrders: 0,
                activeStatus: true,
                isCoreTeamCandidate: false,
              };
              setResellers([created, ...resellers]);
              setIsAddResellerOpen(false);
              setNewResellerName('');
              setNewResellerCity('');
              setNewResellerPhone('');
            }} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Distro / Reseller *</label>
                <input 
                  required 
                  type="text" 
                  value={newResellerName} 
                  onChange={e => setNewResellerName(e.target.value)} 
                  className="w-full p-2 border border-slate-200 rounded-xl focus:outline-indigo-500" 
                  placeholder="Contoh: Distro Apparel Mandiri" 
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Kota / Domisili</label>
                <input 
                  type="text" 
                  value={newResellerCity} 
                  onChange={e => setNewResellerCity(e.target.value)} 
                  className="w-full p-2 border border-slate-200 rounded-xl focus:outline-indigo-500" 
                  placeholder="Contoh: Surabaya" 
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nomor WhatsApp</label>
                <input 
                  type="text" 
                  value={newResellerPhone} 
                  onChange={e => setNewResellerPhone(e.target.value)} 
                  className="w-full p-2 border border-slate-200 rounded-xl focus:outline-indigo-500" 
                  placeholder="Contoh: 08123456789" 
                />
              </div>
              <div className="flex gap-2 justify-end pt-2 border-t">
                <button 
                  type="button" 
                  onClick={() => setIsAddResellerOpen(false)} 
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer"
                >
                  Simpan Reseller
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 2: PENDAFTAR CALON RESELLER BARU */}
      {/* ------------------------------------------------------------- */}
      {activeSubTab === 'reseller_apps' && (
        <div className="space-y-4 animate-fade-in">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                <Users className="h-4 w-4 text-amber-700" />
                Alur Persetujuan & Aktivasi Reseller AL HIJAZ
              </span>
              <p className="text-xs text-amber-800 mt-0.5">
                Admin khusus reseller ({RESELLER_ADMIN_PHONE}) meninjau data KTP & pengalaman sales calon reseller, lalu klik <b>Setujui & Buat Akun</b> untuk mengirimkan kredensial via WhatsApp.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchApplications}
              className="rounded-xl bg-white border border-amber-300 text-amber-900 px-3 py-1.5 text-xs font-bold hover:bg-amber-100 transition-all shrink-0"
            >
              Segarkan Data
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-3">Tanggal</th>
                    <th className="p-3">Calon Reseller & Usaha</th>
                    <th className="p-3">Kontak & Sosmed</th>
                    <th className="p-3">Verifikasi Dokumen (KYC)</th>
                    <th className="p-3">Target Pasar & Skrining</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Aksi Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resellerApps.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        Belum ada data pendaftar reseller baru.
                      </td>
                    </tr>
                  ) : (
                    resellerApps.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3 text-slate-500 whitespace-nowrap">
                          {formatDateIndo(app.appliedAt)}
                        </td>
                        <td className="p-3">
                          <b className="text-slate-900 block">{app.fullName}</b>
                          {app.storeName && (
                            <span className="text-[11px] text-amber-800 font-bold block">
                              {app.storeName}
                            </span>
                          )}
                          <div className="flex items-center gap-1 mt-1">
                            <span className="text-[10px] text-slate-500 font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                              ID: {app.id}
                            </span>
                            {app.applicantCategory && (
                              <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded">
                                {app.applicantCategory === 'MAHASISWA' ? 'Mahasiswa' : app.applicantCategory === 'PELAJAR' ? 'Pelajar' : app.applicantCategory === 'KOMUNITAS' ? 'Komunitas' : app.applicantCategory === 'BISNIS' ? 'Brand/Distro' : 'Umum'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 space-y-0.5">
                          <span className="text-emerald-700 font-mono font-bold flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {app.phone}
                          </span>
                          <span className="text-slate-500 text-[11px] block">{app.email}</span>
                          {app.instagram && (
                            <span className="text-indigo-600 text-[11px] block font-medium">
                              @{app.instagram.replace(/^@/, '')}
                            </span>
                          )}
                        </td>
                        <td className="p-3 max-w-xs space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-slate-100 text-slate-800 border border-slate-200">
                              {app.identityType === 'KTM' ? (
                                <>KTM Mahasiswa</>
                              ) : app.identityType === 'KARTU_PELAJAR' ? (
                                <>Kartu Pelajar</>
                              ) : (
                                <>KTP Resmi</>
                              )}
                            </span>
                            <span className="text-[11px] font-mono font-bold text-slate-700">
                              {app.identityNumber || app.ktpNumber || '-'}
                            </span>
                          </div>

                          {app.institutionName && (
                            <p className="text-[11px] text-slate-600 font-semibold truncate">
                              {app.institutionName}
                            </p>
                          )}

                          <div className="flex items-center gap-2 pt-0.5">
                            {(app.identityPhotoUrl || app.ktpPhotoUrl) ? (
                              <button
                                type="button"
                                onClick={() => setPreviewResellerTarget(app)}
                                className="inline-flex items-center gap-1 text-[11px] text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded border border-indigo-200 font-bold cursor-pointer transition-colors"
                              >
                                <Eye className="h-3 w-3" />
                                <span>Preview Kartu</span>
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">Foto tidak disertakan</span>
                            )}
                            <span className="text-[11px] text-slate-500 truncate">
                              {app.address || 'Domisili -'}
                            </span>
                          </div>
                        </td>
                        <td className="p-3 max-w-xs space-y-1">
                          {app.targetMarket ? (
                            <p className="text-slate-700 text-[11px] line-clamp-2">
                              <b>Target:</b> {app.targetMarket}
                            </p>
                          ) : (
                            <p className="text-slate-500 italic text-[10px] line-clamp-2">
                              &ldquo;{app.reason}&rdquo;
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1 mt-0.5">
                            {app.estimatedVolume && (
                              <span className="rounded bg-slate-100 text-slate-700 text-[10px] font-bold px-1.5 py-0.2">
                                {app.estimatedVolume}
                              </span>
                            )}
                            <span className="text-[10px] text-amber-800 font-bold bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded">
                              {app.salesOption === 'HARGA_LEPAS'
                                ? 'Markup Mandiri'
                                : app.salesOption === 'KOMISI'
                                ? 'Komisi Omset'
                                : 'Fleksibel'}
                            </span>
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-black ${
                              app.status === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : app.status === 'REJECTED'
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                            }`}
                          >
                            {app.status === 'APPROVED' ? 'SUDAH DI-ACC' : app.status === 'REJECTED' ? 'DITOLAK' : 'MENUNGGU VERIFIKASI'}
                          </span>
                          {app.username && (
                            <span className="text-[10px] font-mono text-slate-500 block mt-1">
                              User: {app.username}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewResellerTarget(app)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 px-2 py-1 text-[11px] font-bold transition-all cursor-pointer"
                              title="Lihat Detail Identitas & Jawaban Skrining"
                            >
                              <Eye className="h-3 w-3 text-slate-500" />
                              <span>Lihat</span>
                            </button>

                            {app.status === 'PENDING' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenApproveReseller(app)}
                                  className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 text-[11px] font-bold shadow-xs cursor-pointer transition-all"
                                >
                                  <Check className="h-3 w-3" />
                                  <span>ACC & Akun</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectReseller(app.id)}
                                  className="rounded-lg border border-slate-300 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 text-slate-600 px-2 py-1 text-[11px] font-bold transition-all cursor-pointer"
                                >
                                  Tolak
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleOpenApproveReseller(app)}
                                className="text-[11px] text-indigo-600 hover:underline font-bold px-1"
                              >
                                Edit Akun
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteResellerApp(app.id, app.fullName)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Hapus Data Pendaftar"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 3: PENDAFTAR CALON MEMBER VIP BARU */}
      {/* ------------------------------------------------------------- */}
      {activeSubTab === 'member_apps' && (
        <div className="space-y-4 animate-fade-in">
          <div className="rounded-2xl border border-purple-200 bg-purple-50/60 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-black text-purple-950 flex items-center gap-1.5">
                <Crown className="h-4 w-4 text-purple-700" />
                Persetujuan & Penerbitan Kartu Member VIP
              </span>
              <p className="text-xs text-purple-800 mt-0.5">
                Admin khusus member ({MEMBER_ADMIN_PHONE}) meninjau riwayat order pelanggan, menerbitkan nomor kartu digital VIP, dan membagikan akses dashboard.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchApplications}
              className="rounded-xl bg-white border border-purple-300 text-purple-900 px-3 py-1.5 text-xs font-bold hover:bg-purple-100 transition-all shrink-0"
            >
              Segarkan Data
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-3">Tanggal</th>
                    <th className="p-3">Calon Member</th>
                    <th className="p-3">WhatsApp & Email</th>
                    <th className="p-3">Brand / Instansi</th>
                    <th className="p-3">Riwayat Order</th>
                    <th className="p-3">Alasan Menjadi Member</th>
                    <th className="p-3 text-center">Status / Kartu</th>
                    <th className="p-3 text-right">Aksi Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {memberApps.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        Belum ada data pendaftar member baru.
                      </td>
                    </tr>
                  ) : (
                    memberApps.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3 text-slate-500 whitespace-nowrap">
                          {formatDateIndo(app.appliedAt)}
                        </td>
                        <td className="p-3">
                          <b className="text-slate-900 block">{app.fullName}</b>
                          <span className="text-[10px] text-slate-400 font-mono">ID: {app.id}</span>
                        </td>
                        <td className="p-3 space-y-0.5">
                          <span className="text-emerald-700 font-mono font-bold flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {app.phone}
                          </span>
                          <span className="text-slate-500 text-[11px] block">{app.email}</span>
                        </td>
                        <td className="p-3 font-semibold text-slate-800">
                          {app.organization || '-'}
                        </td>
                        <td className="p-3">
                          <span className="rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold px-2 py-0.5 block w-max">
                            {app.hasOrderedBefore}
                          </span>
                          <span className="text-[11px] text-slate-600 block mt-1">
                            {app.orderValueHistory || '-'}
                          </span>
                        </td>
                        <td className="p-3 max-w-xs">
                          <p className="text-slate-600 line-clamp-2 italic text-[11px]">
                            &ldquo;{app.reason}&rdquo;
                          </p>
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              app.status === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : app.status === 'REJECTED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-purple-100 text-purple-800'
                            }`}
                          >
                            {app.status}
                          </span>
                          {app.memberCardNumber && (
                            <span className="text-[10px] font-mono font-bold text-amber-700 block mt-1">
                              {app.memberCardNumber}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {app.status === 'PENDING' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenApproveMember(app)}
                                  className="flex items-center gap-1 rounded-lg bg-purple-700 hover:bg-purple-600 text-white px-2.5 py-1 text-[11px] font-bold shadow-xs cursor-pointer"
                                >
                                  <Check className="h-3 w-3" />
                                  <span>Setujui (ACC)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectMember(app.id)}
                                  className="rounded-lg border border-slate-300 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 text-slate-600 px-2 py-1 text-[11px] font-bold transition-all cursor-pointer"
                                >
                                  Tolak
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleOpenApproveMember(app)}
                                className="text-[11px] text-purple-700 hover:underline font-bold"
                              >
                                Edit Kredensial
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteMemberApp(app.id, app.fullName)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Hapus Data Pendaftar"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 4: PENGAJUAN NEGO HARGA KHUSUS DARI MITRA RESELLER         */}
      {/* ------------------------------------------------------------- */}
      {activeSubTab === 'nego_proposals' && (
        <div className="space-y-4 animate-fade-in">
          {/* Header Banner */}
          <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-white p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow-xs">
                <Sliders className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <span>Pusat Review Nego Harga Khusus & Tender Reseller</span>
                  {pendingProposalCount > 0 && (
                    <span className="rounded-full bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 animate-pulse">
                      {pendingProposalCount} Menunggu Review
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-600">
                  Tinjau permintaan harga khusus proyek/tender dari mitra reseller se-Indonesia, setujui penawaran, atau berikan alternatif rekayasa bahan kain agar closing tanpa boncos.
                </p>
              </div>
            </div>

            {/* Quick Stats Badges */}
            <div className="flex items-center gap-2 text-xs flex-wrap">
              <span className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-slate-800 font-bold">
                Total: <b className="font-mono text-slate-950">{proposals.length}</b>
              </span>
              <span className="px-3 py-1 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 font-bold">
                Pending: <b className="font-mono">{pendingProposalCount}</b>
              </span>
              <span className="px-3 py-1 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 font-bold">
                Disetujui: <b className="font-mono">{proposals.filter(p => p.status === 'APPROVED').length}</b>
              </span>
              <span className="px-3 py-1 rounded-xl bg-purple-100 border border-purple-300 text-purple-900 font-bold">
                Counter Offer: <b className="font-mono">{proposals.filter(p => p.status === 'COUNTER_OFFER').length}</b>
              </span>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="font-bold text-slate-500">Filter Status:</span>
            {(['ALL', 'PENDING', 'APPROVED', 'COUNTER_OFFER', 'REJECTED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setProposalFilter(st)}
                className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer transition-all ${
                  proposalFilter === st
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {st === 'ALL' ? 'Semua' : st === 'PENDING' ? 'Menunggu Review' : st === 'APPROVED' ? 'Disetujui (ACC)' : st === 'COUNTER_OFFER' ? 'Solusi Rekayasa' : 'Ditolak'}
              </button>
            ))}
          </div>

          {/* Table Container */}
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold">
                    <th className="py-3 px-3.5">ID & Tanggal</th>
                    <th className="py-3 px-3.5">Mitra Reseller</th>
                    <th className="py-3 px-3.5">Item & Spesifikasi Pakaian</th>
                    <th className="py-3 px-3.5 text-center">Jumlah</th>
                    <th className="py-3 px-3.5">Target Klien</th>
                    <th className="py-3 px-3.5">Modal Pabrik</th>
                    <th className="py-3 px-3.5">Catatan Reseller</th>
                    <th className="py-3 px-3.5">Status & Review AL HIJAZ</th>
                    <th className="py-3 px-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {proposals.filter(p => proposalFilter === 'ALL' || p.status === proposalFilter).length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        Belum ada data pengajuan nego harga khusus dengan filter ini.
                      </td>
                    </tr>
                  ) : (
                    proposals
                      .filter(p => proposalFilter === 'ALL' || p.status === proposalFilter)
                      .map((prop) => {
                        const diff = prop.clientTargetBudgetPerPcs - prop.currentResellerCostPerPcs;
                        return (
                          <tr key={prop.id} className="hover:bg-amber-50/30 transition-colors">
                            <td className="py-3 px-3.5 align-top font-mono font-bold text-slate-900">
                              #{prop.id}
                              <span className="block text-[10px] text-slate-400 font-normal">
                                {formatDateIndo(prop.createdAt)}
                              </span>
                            </td>

                            <td className="py-3 px-3.5 align-top space-y-0.5">
                              <span className="font-bold text-slate-900 block">{prop.resellerStoreName || prop.resellerName}</span>
                              <span className="text-[11px] text-slate-500 block">PIC: {prop.resellerName}</span>
                              <a
                                href={`https://wa.me/${prop.resellerPhone.replace(/[^0-9]/g, '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1"
                              >
                                <Phone className="h-3 w-3" />
                                <span>{prop.resellerPhone}</span>
                              </a>
                            </td>

                            <td className="py-3 px-3.5 align-top space-y-1">
                              <div className="flex items-start gap-2">
                                {prop.photoUrl && (
                                  <a
                                    href={prop.photoUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Klik untuk lihat foto mockup"
                                    className="shrink-0 group relative block"
                                  >
                                    <img
                                      src={prop.photoUrl}
                                      alt="Thumbnail Foto"
                                      className="h-11 w-11 rounded-lg object-cover border border-indigo-300 shadow-2xs group-hover:scale-105 transition-transform"
                                    />
                                    <span className="absolute -bottom-1 -right-1 bg-indigo-600 text-white rounded p-0.5 text-[8px]">
                                      <Camera className="h-2.5 w-2.5" />
                                    </span>
                                  </a>
                                )}
                                <div className="min-w-0">
                                  <span className="font-bold text-slate-900 block truncate">{prop.productName}</span>
                                  <span className="text-[11px] text-slate-600 block">
                                    Bahan: <b>{prop.fabricName}</b> ({prop.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'})
                                  </span>
                                  <span className="text-[10px] text-slate-500 block">
                                    Aplikasi: {prop.applicationName}
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td className="py-3 px-3.5 align-top text-center font-mono font-bold text-slate-900">
                              <span className="text-sm">{prop.qty}</span> Pcs
                            </td>

                            <td className="py-3 px-3.5 align-top font-mono">
                              <span className="font-black text-amber-700 block text-xs">
                                {formatRupiah(prop.clientTargetBudgetPerPcs)}
                              </span>
                              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded inline-block mt-0.5 ${
                                diff < 0 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                              }`}>
                                {diff < 0 ? `- ${formatRupiah(Math.abs(diff))}` : `+ ${formatRupiah(diff)}`}
                              </span>
                            </td>

                            <td className="py-3 px-3.5 align-top font-mono text-slate-600 text-xs">
                              {formatRupiah(prop.currentResellerCostPerPcs)}
                            </td>

                            <td className="py-3 px-3.5 align-top max-w-xs space-y-1">
                              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                {prop.projectCategory} {prop.clientName ? `• ${prop.clientName}` : ''}
                              </span>
                              <p className="text-[11px] text-slate-600 italic line-clamp-3">
                                &ldquo;{prop.notes}&rdquo;
                              </p>
                            </td>

                            <td className="py-3 px-3.5 align-top space-y-1">
                              <span className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full ${
                                prop.status === 'APPROVED'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : prop.status === 'COUNTER_OFFER'
                                  ? 'bg-purple-100 text-purple-800 border border-purple-300'
                                  : prop.status === 'REJECTED'
                                  ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                  : 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse'
                              }`}>
                                {prop.status === 'APPROVED' ? 'Disetujui (ACC)' : prop.status === 'COUNTER_OFFER' ? 'Solusi Rekayasa Biaya' : prop.status === 'REJECTED' ? 'Belum Masuk' : 'Menunggu Review'}
                              </span>

                              {prop.adminOfferPricePerPcs ? (
                                <p className="text-[11px] font-mono font-bold text-slate-900">
                                  ACC: {formatRupiah(prop.adminOfferPricePerPcs)}
                                </p>
                              ) : null}

                              {prop.adminNotes && (
                                <p className="text-[10px] text-slate-600 italic max-w-[180px]">
                                  Catatan: &ldquo;{prop.adminNotes}&rdquo;
                                </p>
                              )}
                            </td>

                            <td className="py-3 px-3.5 align-top text-right space-y-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenReviewProposal(prop)}
                                className="w-full py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] transition-colors shadow-2xs flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <span>Tinjau & Tanggapi</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const waMsg = `Halo Kak ${prop.resellerName}, menanggapi pengajuan nego #${prop.id} untuk ${prop.productName} (${prop.qty} pcs). Boleh kita diskusikan detailnya? Terima kasih!`;
                                  const waUrl = createWhatsAppDirectUrl(prop.resellerPhone, waMsg);
                                  window.open(waUrl, '_blank');
                                }}
                                className="w-full py-1 px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[10px] border border-emerald-200 flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Phone className="h-3 w-3" />
                                <span>WA Mitra</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteProposal(prop.id)}
                                className="text-slate-400 hover:text-rose-600 text-[10px] underline block text-center w-full cursor-pointer pt-0.5"
                              >
                                Hapus
                              </button>
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {previewResellerTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-100 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Verifikasi Dokumen Identitas & Kualifikasi Reseller
                  </h3>
                  <p className="text-xs text-slate-500">
                    {previewResellerTarget.fullName} {previewResellerTarget.storeName ? `(${previewResellerTarget.storeName})` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewResellerTarget(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Document Photo Viewer */}
            <div className="rounded-xl border border-slate-200 bg-slate-900 overflow-hidden text-center relative group">
              {(previewResellerTarget.identityPhotoUrl || previewResellerTarget.ktpPhotoUrl) ? (
                <div className="relative">
                  <img
                    src={previewResellerTarget.identityPhotoUrl || previewResellerTarget.ktpPhotoUrl}
                    alt="Foto Dokumen Identitas"
                    className="max-h-80 w-auto mx-auto object-contain rounded-lg py-2"
                  />
                  <a
                    href={previewResellerTarget.identityPhotoUrl || previewResellerTarget.ktpPhotoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute bottom-3 right-3 bg-white/90 hover:bg-white text-slate-900 text-xs font-bold px-3 py-1.5 rounded-lg shadow-md flex items-center gap-1.5 transition-all"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Buka Resolusi Penuh</span>
                  </a>
                </div>
              ) : (
                <div className="p-8 text-slate-400 text-xs">
                  Foto dokumen identitas tidak disertakan saat pendaftaran.
                </div>
              )}
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px] block">
                  Identitas & Legalitas
                </span>
                <div className="space-y-1 text-slate-700">
                  <p><b>Jenis Dokumen:</b> {previewResellerTarget.identityType === 'KTM' ? 'Kartu Tanda Mahasiswa (KTM)' : previewResellerTarget.identityType === 'KARTU_PELAJAR' ? 'Kartu Pelajar' : 'KTP Resmi'}</p>
                  <p><b>Nomor Dokumen:</b> <span className="font-mono font-bold text-amber-900">{previewResellerTarget.identityNumber || previewResellerTarget.ktpNumber || '-'}</span></p>
                  {previewResellerTarget.institutionName && (
                    <p><b>Instansi / Kampus:</b> {previewResellerTarget.institutionName}</p>
                  )}
                  <p><b>Domisili / Alamat:</b> {previewResellerTarget.address || '-'}</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px] block">
                  Kontak & Akun Dibuat
                </span>
                <div className="space-y-1 text-slate-700">
                  <p><b>WhatsApp:</b> <a href={`https://wa.me/${previewResellerTarget.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-emerald-700 font-bold underline">{previewResellerTarget.phone}</a></p>
                  <p><b>Email:</b> {previewResellerTarget.email || '-'}</p>
                  <p><b>Instagram:</b> {previewResellerTarget.instagram || '-'}</p>
                  {previewResellerTarget.password && (
                    <p><b>Password Dibuat:</b> <span className="font-mono font-bold text-slate-900 bg-amber-100 px-1.5 py-0.5 rounded">{previewResellerTarget.password}</span></p>
                  )}
                </div>
              </div>
            </div>

            {/* Screening Answers */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-2 text-xs">
              <span className="font-bold text-amber-950 uppercase tracking-wider text-[10px] block">
                Hasil Skrining Kualifikasi & Penjualan
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-slate-800">
                <div className="bg-white p-2.5 rounded-lg border border-amber-200/80">
                  <span className="text-[10px] text-slate-500 block">Kategori Mitra</span>
                  <span className="font-bold text-slate-900">{previewResellerTarget.applicantCategory || 'Umum'}</span>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-amber-200/80">
                  <span className="text-[10px] text-slate-500 block">Estimasi Volume / Bln</span>
                  <span className="font-bold text-slate-900">{previewResellerTarget.estimatedVolume || '-'}</span>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-amber-200/80">
                  <span className="text-[10px] text-slate-500 block">Skema Pilihan</span>
                  <span className="font-bold text-slate-900">{previewResellerTarget.salesOption || 'Keduanya'}</span>
                </div>
              </div>

              {previewResellerTarget.targetMarket && (
                <div className="bg-white p-2.5 rounded-lg border border-amber-200/80 mt-2">
                  <span className="text-[10px] text-slate-500 block font-semibold">Target Pasar & Rencana Pemasaran:</span>
                  <p className="text-slate-800 font-medium mt-0.5">{previewResellerTarget.targetMarket}</p>
                </div>
              )}
              {previewResellerTarget.reason && (
                <div className="bg-white p-2.5 rounded-lg border border-amber-200/80 mt-1">
                  <span className="text-[10px] text-slate-500 block font-semibold">Alasan Bermitra:</span>
                  <p className="text-slate-700 italic mt-0.5">&ldquo;{previewResellerTarget.reason}&rdquo;</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPreviewResellerTarget(null)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Tutup Preview
              </button>
              {previewResellerTarget.status === 'PENDING' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const id = previewResellerTarget.id;
                      setPreviewResellerTarget(null);
                      handleRejectReseller(id);
                    }}
                    className="w-full sm:w-auto px-4 py-2 rounded-xl border border-rose-300 text-rose-700 font-bold text-xs hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    Tolak Pengajuan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = previewResellerTarget;
                      setPreviewResellerTarget(null);
                      handleOpenApproveReseller(target);
                    }}
                    className="w-full sm:w-auto px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-black text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Check className="h-4 w-4" />
                    <span>ACC & Buat Akun Reseller</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* DIALOG APPROVE RESELLER (ACC & BUAT AKUN) */}
      {/* ------------------------------------------------------------- */}
      {approveResellerTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-100 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
                  <Key className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Persetujuan Reseller AL HIJAZ
                  </h3>
                  <p className="text-[11px] text-slate-500">{approveResellerTarget.fullName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setApproveResellerTarget(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {resellerSuccessWaUrl ? (
              <div className="p-4 text-center space-y-4 bg-emerald-50 rounded-xl border border-emerald-200">
                <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                <div>
                  <h4 className="text-sm font-bold text-emerald-950">Reseller Berhasil Diaktifkan!</h4>
                  <p className="text-xs text-emerald-700 mt-1">
                    Username: <b>{resellerUsername}</b> &bull; Password: <b>{resellerPassword}</b>
                  </p>
                </div>
                <a
                  href={resellerSuccessWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 shadow-md shadow-emerald-600/20"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Kirim Kredensial via WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setApproveResellerTarget(null)}
                  className="text-xs text-slate-500 hover:underline block mx-auto"
                >
                  Tutup Dialog
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitApproveReseller} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Username Reseller *
                  </label>
                  <input
                    type="text"
                    required
                    value={resellerUsername}
                    onChange={(e) => setResellerUsername(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-amber-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata Sandi (Password) *
                  </label>
                  <input
                    type="text"
                    required
                    value={resellerPassword}
                    onChange={(e) => setResellerPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-amber-500 focus:outline-none font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Catatan Wawancara / Penandatanganan
                  </label>
                  <textarea
                    rows={2}
                    value={resellerInterviewNotes}
                    onChange={(e) => setResellerInterviewNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs py-2.5 shadow-md shadow-amber-500/20"
                  >
                    Setujui & Buat Link Notifikasi WA
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* DIALOG APPROVE MEMBER VIP (ACC & TERBITKAN KARTU) */}
      {/* ------------------------------------------------------------- */}
      {approveMemberTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-100 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-purple-100 text-purple-800">
                  <Crown className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Persetujuan Member VIP AL HIJAZ
                  </h3>
                  <p className="text-[11px] text-slate-500">{approveMemberTarget.fullName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setApproveMemberTarget(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {memberSuccessWaUrl ? (
              <div className="p-4 text-center space-y-4 bg-purple-50 rounded-xl border border-purple-200">
                <CheckCircle2 className="h-10 w-10 text-purple-600 mx-auto" />
                <div>
                  <h4 className="text-sm font-bold text-purple-950">Member VIP Berhasil Disetujui!</h4>
                  <p className="text-xs text-purple-700 mt-1">
                    ID Kartu: <b>{memberCardNo}</b> &bull; User: <b>{memberUsername}</b>
                  </p>
                </div>
                <a
                  href={memberSuccessWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs py-2.5 shadow-md shadow-purple-700/20"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Kirim Kredensial via WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setApproveMemberTarget(null)}
                  className="text-xs text-slate-500 hover:underline block mx-auto"
                >
                  Tutup Dialog
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitApproveMember} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor ID Kartu Member Digital *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberCardNo}
                    onChange={(e) => setMemberCardNo(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-purple-500 focus:outline-none font-mono font-bold text-amber-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Username Member *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberUsername}
                    onChange={(e) => setMemberUsername(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-purple-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata Sandi (Password) *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberPassword}
                    onChange={(e) => setMemberPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-purple-500 focus:outline-none font-mono font-bold"
                  />
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-black text-xs py-2.5 shadow-md shadow-purple-700/20"
                  >
                    Setujui & Buat Link Notifikasi WA
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL REVIEW TANGGAPAN NEGO HARGA KHUSUS RESELLER             */}
      {/* ------------------------------------------------------------- */}
      {reviewProposalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-100 p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-purple-100 text-purple-900 font-bold">
                  <Sliders className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Tinjau Nego Proyek #{reviewProposalTarget.id}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Mitra: {reviewProposalTarget.resellerStoreName || reviewProposalTarget.resellerName} ({reviewProposalTarget.resellerPhone})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewProposalTarget(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {reviewSuccessWaUrl ? (
              <div className="space-y-4 py-3 text-center">
                <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">Keputusan Nego Berhasil Disimpan!</h4>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto mt-1 leading-relaxed">
                    Status pengajuan telah diperbarui. Silakan kirimkan format respons resmi ke nomor WhatsApp mitra reseller:
                  </p>
                </div>
                <div className="flex flex-col gap-2 pt-2">
                  <a
                    href={reviewSuccessWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md"
                  >
                    <Send className="h-4 w-4" />
                    <span>Kirim Respons ke WA Mitra Reseller</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setReviewProposalTarget(null)}
                    className="w-full py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitReviewProposal} className="space-y-4 text-xs">
                {/* Rincian Permintaan Reseller */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 leading-relaxed">
                  <p className="flex justify-between">
                    <span className="text-slate-500">Pesanan:</span>
                    <b className="text-slate-900">{reviewProposalTarget.productName} ({reviewProposalTarget.qty} Pcs)</b>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-slate-500">Spek Bahan:</span>
                    <b className="text-slate-800">{reviewProposalTarget.fabricName} &bull; {reviewProposalTarget.applicationName}</b>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-slate-500">Target Budget Klien:</span>
                    <b className="text-amber-700 font-mono font-black">{formatRupiah(reviewProposalTarget.clientTargetBudgetPerPcs)} / pcs</b>
                  </p>
                  <p className="flex justify-between border-t border-slate-200 pt-1 text-[11px]">
                    <span className="text-slate-500">Modal Pabrik Normal:</span>
                    <span className="font-mono text-slate-700">{formatRupiah(reviewProposalTarget.currentResellerCostPerPcs)} / pcs</span>
                  </p>
                  <div className="pt-1 text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-200">
                    <b className="text-slate-800">Catatan Reseller:</b> &ldquo;{reviewProposalTarget.notes}&rdquo;
                  </div>

                  {/* Foto Mockup / Referensi Desain dari Reseller */}
                  {reviewProposalTarget.photoUrl ? (
                    <div className="pt-2 border-t border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5 text-[11px]">
                          <Camera className="h-3.5 w-3.5 text-indigo-600" />
                          <span>Foto Referensi / Mockup Desain dari Mitra:</span>
                        </span>
                        <a
                          href={reviewProposalTarget.photoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] text-indigo-600 hover:text-indigo-800 underline font-semibold flex items-center gap-0.5"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Lihat Resolusi Penuh</span>
                        </a>
                      </div>
                      <div className="relative rounded-xl overflow-hidden border border-slate-300 bg-slate-900/5 group text-center p-1">
                        <img
                          src={reviewProposalTarget.photoUrl}
                          alt="Foto Referensi Desain"
                          className="max-h-56 mx-auto rounded-lg object-contain shadow-xs"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="pt-1 text-[10px] text-slate-400 italic">
                      Foto referensi desain: Tidak disertakan oleh reseller.
                    </div>
                  )}
                </div>

                {/* Pilih Keputusan */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Keputusan Tim Produksi AL HIJAZ *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setReviewStatus('APPROVED')}
                      className={`p-2.5 rounded-xl border text-center font-bold text-xs cursor-pointer transition-all ${
                        reviewStatus === 'APPROVED'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      Setujui (ACC)
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewStatus('COUNTER_OFFER')}
                      className={`p-2.5 rounded-xl border text-center font-bold text-xs cursor-pointer transition-all ${
                        reviewStatus === 'COUNTER_OFFER'
                          ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      Rekayasa Spek
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewStatus('REJECTED')}
                      className={`p-2.5 rounded-xl border text-center font-bold text-xs cursor-pointer transition-all ${
                        reviewStatus === 'REJECTED'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      Tolak (Boncos)
                    </button>
                  </div>
                </div>

                {/* Harga Final Pabrik */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Harga Satuan Final yang Disetujui Pabrik (Per Pcs) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 font-bold text-slate-400">Rp</span>
                    <input
                      type="number"
                      required
                      min="15000"
                      step="500"
                      value={reviewOfferPrice}
                      onChange={(e) => setReviewOfferPrice(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-slate-900 font-mono focus:outline-none focus:border-indigo-600 focus:bg-white"
                    />
                  </div>
                </div>

                {/* Catatan / Solusi Rekayasa */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Catatan Tim Teknis / Alternatif Bahan untuk Reseller *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={reviewAdminNotes}
                    onChange={(e) => setReviewAdminNotes(e.target.value)}
                    placeholder="Contoh: Disetujui di harga Rp 54.000 dengan bahan Katun Combed 30s Soft Touch atau sablon dipangkas menjadi 2 titik. Estimasi produksi tetap 10 hari kerja."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 focus:bg-white leading-relaxed"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setReviewProposalTarget(null)}
                    className="py-2 px-3 rounded-xl text-slate-500 hover:bg-slate-100 font-bold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingReview}
                    className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black shadow-md cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{isSubmittingReview ? 'Menyimpan...' : 'Simpan & Terbitkan Respons'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
