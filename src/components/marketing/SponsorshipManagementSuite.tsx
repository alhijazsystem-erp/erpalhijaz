'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Handshake, 
  Search, 
  ExternalLink, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  MessageSquare, 
  Building2, 
  Calendar, 
  Users, 
  Shirt, 
  FileText, 
  Send, 
  RefreshCw, 
  Code2, 
  Copy, 
  Check, 
  Trash2, 
  Sparkles,
  MapPin,
  Video,
  Eye,
  ArrowUpRight,
  ShieldCheck,
  Plus
} from 'lucide-react';
import { 
  SponsorshipProposal, 
  formatPhoneToWa, 
  generateAccWhatsAppUrl, 
  generateAccWhatsAppMessage,
  generateRejectWhatsAppUrl,
  generateRejectWhatsAppMessage
} from '@/lib/sponsorship';
import { formatDateIndo } from '@/lib/utils';

export function SponsorshipManagementSuite() {
  const [proposals, setProposals] = useState<SponsorshipProposal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'REVIEWING' | 'APPROVED' | 'REJECTED' | 'CONVERTED'>('ALL');
  
  // Modals
  const [selectedProposal, setSelectedProposal] = useState<SponsorshipProposal | null>(null);
  const [isAccModalOpen, setIsAccModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isEmbedCodeModalOpen, setIsEmbedCodeModalOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // ACC Form State
  const [accMeetingType, setAccMeetingType] = useState<'OFFLINE' | 'ONLINE' | 'TBD'>('ONLINE');
  const [accMeetingDate, setAccMeetingDate] = useState('');
  const [accCustomNotes, setAccCustomNotes] = useState('Diskon khusus produksi 15% untuk kaos panitia & penempatan logo official partner.');

  // Reject Form State
  const [rejectReason, setRejectReason] = useState('Kuota alokasi dana dan sponsorship periode ini telah terpenuhi');
  const [customRejectReason, setCustomRejectReason] = useState('');

  // Fetch Proposals from API
  const fetchProposals = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/sponsorship');
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setProposals(data.data);
      }
    } catch (err) {
      console.error('Gagal mengambil data sponsorship:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProposals();

    const handleRealtime = (e: any) => {
      if (e.detail?.type === 'SPONSORSHIP_UPDATE') {
        fetchProposals();
      }
    };
    window.addEventListener('armey_realtime_event' as any, handleRealtime);
    return () => window.removeEventListener('armey_realtime_event' as any, handleRealtime);
  }, []);

  // Update Status API Helper
  const handleUpdateStatus = async (
    id: string, 
    status: 'APPROVED' | 'REJECTED' | 'REVIEWING',
    details: {
      meetingType?: string;
      meetingDate?: string;
      approvalNotes?: string;
      rejectionReason?: string;
    }
  ) => {
    try {
      const res = await fetch('/api/sponsorship', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          status,
          ...details,
          handledBy: 'Tim Marketing & Kemitraan',
        })
      });
      const data = await res.json();
      if (data.success) {
        setProposals(prev => prev.map(p => p.id === id ? { ...p, ...data.data } : p));
      }
    } catch (err) {
      console.error('Gagal mengupdate status sponsorship:', err);
    }
  };

  // Delete Individual Proposal
  const handleDeleteProposal = async (id: string) => {
    if (!confirm('Hapus data pengajuan sponsorship ini?')) return;
    try {
      const res = await fetch(`/api/sponsorship?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setProposals(prev => prev.filter(p => p.id !== id));
      }
    } catch (err) {
      console.error('Gagal menghapus proposal:', err);
    }
  };

  // Clear All Proposals
  const handleClearAllProposals = async () => {
    if (!confirm('Apakah Anda yakin ingin MENGHAPUS SEMUA data bawaan sponsorship ini agar tabel benar-benar bersih?')) return;
    try {
      const res = await fetch('/api/sponsorship?all=true', { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setProposals([]);
      }
    } catch (err) {
      console.error('Gagal mengosongkan data:', err);
    }
  };

  // Filtered Proposals
  const filteredProposals = useMemo(() => {
    return proposals.filter(p => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = (p.eventName || '').toLowerCase().includes(q);
        const matchPic = (p.picName || '').toLowerCase().includes(q);
        const matchInst = (p.institution || '').toLowerCase().includes(q);
        const matchPhone = (p.picWhatsapp || '').includes(q);
        return matchName || matchPic || matchInst || matchPhone;
      }
      return true;
    });
  }, [proposals, statusFilter, searchQuery]);

  // Metrics
  const metrics = useMemo(() => {
    const total = proposals.length;
    const pending = proposals.filter(p => p.status === 'PENDING').length;
    const approved = proposals.filter(p => p.status === 'APPROVED').length;
    const rejected = proposals.filter(p => p.status === 'REJECTED').length;
    return { total, pending, approved, rejected };
  }, [proposals]);

  // Trigger ACC flow
  const onConfirmAcc = () => {
    if (!selectedProposal) return;
    const rawMessage = generateAccWhatsAppMessage(
      selectedProposal,
      accMeetingType,
      accMeetingDate,
      accCustomNotes
    );
    const waUrl = generateAccWhatsAppUrl(
      selectedProposal,
      accMeetingType,
      accMeetingDate,
      accCustomNotes
    );

    // Salin otomatis pesan ke clipboard sebagai cadangan aman
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(rawMessage).catch(() => {});
    }

    handleUpdateStatus(selectedProposal.id, 'APPROVED', {
      meetingType: accMeetingType,
      meetingDate: accMeetingDate,
      approvalNotes: accCustomNotes,
    });

    window.open(waUrl, '_blank');
    setIsAccModalOpen(false);
    setSelectedProposal(null);
  };

  // Trigger Reject flow
  const onConfirmReject = () => {
    if (!selectedProposal) return;
    const finalReason = customRejectReason.trim() || rejectReason;
    const rawMessage = generateRejectWhatsAppMessage(selectedProposal, finalReason);
    const waUrl = generateRejectWhatsAppUrl(selectedProposal, finalReason);

    // Salin otomatis pesan ke clipboard sebagai cadangan aman
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(rawMessage).catch(() => {});
    }

    handleUpdateStatus(selectedProposal.id, 'REJECTED', {
      rejectionReason: finalReason,
    });

    window.open(waUrl, '_blank');
    setIsRejectModalOpen(false);
    setSelectedProposal(null);
  };

  // Code snippet for website form
  const websiteIntegrationScript = `// Pasang script ini saat tombol form sponsorship di-submit di website:
async function submitSponsorshipForm(formData) {
  try {
    const response = await fetch('https://www.alhijaz-management-system.com/api/sponsorship', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        picName: formData.namaPic,
        picWhatsapp: formData.whatsappPic,
        institution: formData.lembaga,
        eventName: formData.namaEvent,
        eventDateLocation: formData.tanggalLokasi,
        estimatedAudience: formData.estimasiPeserta,
        sponsorshipType: formData.bentukSponsor,
        planPanitia: formData.rencanaPanitia,
        planMerchandise: formData.rencanaMerch,
        proposalLink: formData.linkDrive,
        benefitNotes: formData.catatanBenefit
      })
    });
    const result = await response.json();
    console.log("Proposal berhasil masuk ke ERP:", result);
  } catch (err) {
    console.error("Gagal sinkron ke ERP:", err);
  }
}`;

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* 1. EXECUTIVE HERO BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-slate-950 border border-slate-800 text-white p-7 shadow-xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 rounded-full bg-violet-600/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-80 h-80 rounded-full bg-indigo-600/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-400/20 text-violet-300 text-xs font-semibold tracking-wide">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-500"></span>
              </span>
              Divisi Marketing & Kemitraan • Realtime Sync
            </div>
            
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <Handshake className="h-7 w-7 text-violet-400" />
              Pengajuan Sponsorship & Kemitraan Event
            </h1>
            
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Pusat monitoring proposal sponsorship event masuk dari formulir website resmi AL HIJAZ. Tinjau berkas, setujui (ACC) otomatis dengan undangan meeting via WhatsApp, atau kirim penolakan sopan secara instan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {proposals.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllProposals}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold transition-all cursor-pointer"
                title="Hapus semua data proposal"
              >
                <Trash2 className="h-4 w-4" />
                Kosongkan Data
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsEmbedCodeModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-200 text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <Code2 className="h-4 w-4 text-violet-400" />
              Kode Integrasi Web
            </button>

            <button
              type="button"
              onClick={fetchProposals}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition-all shadow-lg shadow-violet-900/30 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* 2. EXECUTIVE METRIC KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* TOTAL PROPOSAL */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-slate-300 transition-all space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Pengajuan</span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-3xl font-black text-slate-900 tabular-nums">{metrics.total}</span>
            <span className="text-xs font-semibold text-slate-500">Proposal Masuk</span>
          </div>
        </div>

        {/* MENUNGGU REVIEW */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-amber-300 transition-all space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Menunggu Review
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-3xl font-black text-amber-700 tabular-nums">{metrics.pending}</span>
            <span className="text-xs font-semibold text-amber-600">Perlu Direspons</span>
          </div>
        </div>

        {/* DISETUJUI / DI-ACC */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 transition-all space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Di-ACC / Disetujui
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-3xl font-black text-emerald-700 tabular-nums">{metrics.approved}</span>
            <span className="text-xs font-semibold text-emerald-600">Siap Meeting</span>
          </div>
        </div>

        {/* DITOLAK */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:border-rose-300 transition-all space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Belum Di-ACC
            </span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-700">
              <XCircle className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-3xl font-black text-rose-700 tabular-nums">{metrics.rejected}</span>
            <span className="text-xs font-semibold text-rose-500">Permohonan Maaf</span>
          </div>
        </div>
      </div>

      {/* 3. FILTER & SEARCH CONTROL */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-88">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari event, PIC, kampus, no WhatsApp..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 transition-all"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === status
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {status === 'ALL' && 'Semua Proposal'}
              {status === 'PENDING' && 'Menunggu Review'}
              {status === 'APPROVED' && 'Di-ACC'}
              {status === 'REJECTED' && 'Ditolak'}
            </button>
          ))}
        </div>
      </div>

      {/* 4. TABEL UTAMA PENGURUSAN SPONSORSHIP */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {filteredProposals.length === 0 ? (
          /* EMPTY STATE BERSIH & PROFESIONAL */
          <div className="py-20 px-6 text-center max-w-lg mx-auto space-y-4">
            <div className="h-16 w-16 mx-auto rounded-3xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-600 shadow-inner">
              <Handshake className="h-8 w-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900">
                Tabel Bersih & Siap Menerima Pengajuan
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Saat panitia event mengisi formulir sponsorship di website resmi AL HIJAZ, data proposal akan otomatis masuk ke tabel ini secara realtime tanpa perlu refresh.
              </p>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setIsEmbedCodeModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Code2 className="h-4 w-4 text-violet-400" />
                Lihat Skrip Form Website
              </button>
              <button
                type="button"
                onClick={fetchProposals}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Cek Data Baru
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider text-[10px]">
                  <th className="py-4 px-5">Waktu Masuk</th>
                  <th className="py-4 px-5">PIC & Lembaga</th>
                  <th className="py-4 px-5">Event & Jadwal</th>
                  <th className="py-4 px-5">Bentuk Sponsor & Rencana Produksi</th>
                  <th className="py-4 px-5 text-center">Proposal</th>
                  <th className="py-4 px-5 text-center">Status</th>
                  <th className="py-4 px-5 text-center">Tindakan WA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProposals.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Waktu Masuk */}
                    <td className="py-4 px-5 text-slate-500 whitespace-nowrap align-top">
                      <div className="font-semibold text-slate-800">
                        {formatDateIndo(item.createdAt)}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {new Date(item.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                      </div>
                    </td>

                    {/* PIC & Lembaga */}
                    <td className="py-4 px-5 align-top">
                      <div className="font-bold text-slate-900 text-sm leading-tight">{item.picName}</div>
                      <div className="text-[11px] text-slate-600 font-medium flex items-center gap-1 mt-1">
                        <Building2 className="h-3 w-3 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[180px]">{item.institution}</span>
                      </div>
                      <div className="mt-1.5">
                        <a
                          href={`https://wa.me/${formatPhoneToWa(item.picWhatsapp)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200/80 transition-colors"
                        >
                          <MessageSquare className="h-3 w-3" />
                          {item.picWhatsapp}
                        </a>
                      </div>
                    </td>

                    {/* Event & Jadwal */}
                    <td className="py-4 px-5 align-top max-w-xs">
                      <div className="font-bold text-slate-900 leading-snug">{item.eventName}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-1">
                        <Calendar className="h-3 w-3 text-slate-400 shrink-0" />
                        <span>{item.eventDateLocation}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Users className="h-3 w-3 text-slate-400 shrink-0" />
                        <span>Est. {item.estimatedAudience}</span>
                      </div>
                    </td>

                    {/* Bentuk Sponsor & Rencana Order */}
                    <td className="py-4 px-5 align-top max-w-xs space-y-1.5">
                      <span className="inline-block px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-medium text-[11px] border border-indigo-200">
                        {item.sponsorshipType}
                      </span>
                      <div className="space-y-0.5 text-[11px] text-slate-600 font-sans">
                        <div>Panitia: <span className="font-semibold text-slate-800">{item.planPanitia}</span></div>
                        <div>Merchandise: <span className="font-semibold text-slate-800">{item.planMerchandise}</span></div>
                      </div>
                    </td>

                    {/* Proposal */}
                    <td className="py-4 px-5 align-top whitespace-nowrap text-center">
                      {item.proposalLink ? (
                        <a
                          href={item.proposalLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors border border-slate-200"
                        >
                          <FileText className="h-3.5 w-3.5 text-blue-600" />
                          Buka
                          <ArrowUpRight className="h-3 w-3 text-slate-400" />
                        </a>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">-</span>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td className="py-4 px-5 align-top text-center whitespace-nowrap">
                      {item.status === 'PENDING' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                          Menunggu Review
                        </span>
                      )}
                      {item.status === 'REVIEWING' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-300">
                          Sedang Ditinjau
                        </span>
                      )}
                      {item.status === 'APPROVED' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Di-ACC (Disetujui)
                        </span>
                      )}
                      {item.status === 'REJECTED' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-300">
                          <XCircle className="h-3.5 w-3.5 text-rose-600" />
                          Belum Di-ACC
                        </span>
                      )}
                      {item.status === 'CONVERTED' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-800 border border-purple-300">
                          <Shirt className="h-3.5 w-3.5 text-purple-600" />
                          Jadi SPK Order
                        </span>
                      )}
                    </td>

                    {/* Tindakan WA */}
                    <td className="py-4 px-5 align-top text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Tombol ACC */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProposal(item);
                            setIsAccModalOpen(true);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-xs hover:shadow-md cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          ACC & Jadwalkan WA
                        </button>

                        {/* Tombol Tolak */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProposal(item);
                            setIsRejectModalOpen(true);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs transition-all cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Tolak
                        </button>

                        {/* Detail Modal */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProposal(item);
                            setIsDetailModalOpen(true);
                          }}
                          title="Lihat Detail Lengkap"
                          className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>

                        {/* Hapus */}
                        <button
                          type="button"
                          onClick={() => handleDeleteProposal(item.id)}
                          title="Hapus"
                          className="p-1.5 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 5. MODAL ACC & UNDANG MEETING WA                         */}
      {/* ======================================================== */}
      {isAccModalOpen && selectedProposal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200 font-sans">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto border border-emerald-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-emerald-800">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">ACC Sponsorship & Jadwalkan Meeting</h3>
                  <p className="text-xs text-slate-500">Kirim konfirmasi persetujuan resmi langsung ke WhatsApp PIC panitia.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAccModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Event Summary */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-1 text-xs">
              <div className="font-bold text-emerald-950 text-sm">{selectedProposal.eventName}</div>
              <div className="text-slate-600">PIC: <b>{selectedProposal.picName}</b> ({selectedProposal.picWhatsapp})</div>
              <div className="text-slate-600">Lembaga: <b>{selectedProposal.institution}</b> • Jadwal: {selectedProposal.eventDateLocation}</div>
            </div>

            {/* Options */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700 block">Pilih Format Meeting Koordinasi Teknis:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAccMeetingType('ONLINE')}
                  className={`flex items-center gap-2 p-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                    accMeetingType === 'ONLINE'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-xs'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Video className="h-4 w-4 text-emerald-600" />
                  Online (Google Meet / Zoom)
                </button>
                <button
                  type="button"
                  onClick={() => setAccMeetingType('OFFLINE')}
                  className={`flex items-center gap-2 p-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                    accMeetingType === 'OFFLINE'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-xs'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  Offline di Workshop AL HIJAZ Bandung
                </button>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  Saran Waktu Meeting (Opsional):
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Besok sore pukul 15.30 WIB / Menyesuaikan jadwal panitia"
                  value={accMeetingDate}
                  onChange={(e) => setAccMeetingDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  Catatan Kesepakatan Dukungan (Opsional):
                </label>
                <textarea
                  rows={2}
                  value={accCustomNotes}
                  onChange={(e) => setAccCustomNotes(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            {/* Live WA Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Preview Pesan WhatsApp Resmi:
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const msg = generateAccWhatsAppMessage(
                      selectedProposal,
                      accMeetingType,
                      accMeetingDate,
                      accCustomNotes
                    );
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(msg);
                      alert('📋 Teks pesan WhatsApp ACC berhasil disalin!');
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md cursor-pointer transition-colors"
                >
                  <Copy className="h-3 w-3" />
                  <span>Salin Teks</span>
                </button>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 font-mono whitespace-pre-wrap max-h-40 overflow-y-auto leading-relaxed select-all">
                {generateAccWhatsAppMessage(
                  selectedProposal,
                  accMeetingType,
                  accMeetingDate,
                  accCustomNotes
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsAccModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={onConfirmAcc}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-md hover:shadow-lg cursor-pointer"
              >
                <Send className="h-4 w-4" />
                ACC & Buka WhatsApp Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 6. MODAL TOLAK PROPOSAL (PERMOHONAN MAAF WA)             */}
      {/* ======================================================== */}
      {isRejectModalOpen && selectedProposal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200 font-sans">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto border border-rose-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-rose-800">
                <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
                  <XCircle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Belum Dapat Menyetujui (Tolak Proposal)</h3>
                  <p className="text-xs text-slate-500">Kirim permohonan maaf santun dan penawaran diskon khusus vendor.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Event Summary */}
            <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200 space-y-1 text-xs">
              <div className="font-bold text-rose-950 text-sm">{selectedProposal.eventName}</div>
              <div className="text-slate-600">PIC: <b>{selectedProposal.picName}</b> ({selectedProposal.picWhatsapp}) • {selectedProposal.institution}</div>
            </div>

            {/* Reason Selection */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700 block">Pilih Alasan Penolakan:</label>
              <div className="space-y-2">
                {[
                  'Kuota alokasi dana dan sponsorship periode ini telah terpenuhi',
                  'Jadwal pelaksanaan acara terlalu mepet dengan kapasitas antrean workshop',
                  'Bentuk timbal balik sponsorship belum memenuhi kriteria program kemitraan saat ini',
                  'Lainnya (Tulis alasan sendiri)'
                ].map((reasonOption) => (
                  <label
                    key={reasonOption}
                    className={`flex items-start gap-2.5 p-3 rounded-2xl border text-xs cursor-pointer transition-all ${
                      rejectReason === reasonOption
                        ? 'border-rose-400 bg-rose-50 text-rose-900 font-bold shadow-xs'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="rejectReasonRadio"
                      checked={rejectReason === reasonOption}
                      onChange={() => setRejectReason(reasonOption)}
                      className="mt-0.5 text-rose-600 focus:ring-rose-500"
                    />
                    <span>{reasonOption}</span>
                  </label>
                ))}
              </div>

              {rejectReason === 'Lainnya (Tulis alasan sendiri)' && (
                <div>
                  <textarea
                    rows={2}
                    placeholder="Tulis alasan penolakan secara spesifik dan sopan..."
                    value={customRejectReason}
                    onChange={(e) => setCustomRejectReason(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>
              )}
            </div>

            {/* Preview WA Penolakan */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Preview Pesan WhatsApp Permohonan Maaf:
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const msg = generateRejectWhatsAppMessage(
                      selectedProposal,
                      customRejectReason.trim() || rejectReason
                    );
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(msg);
                      alert('📋 Teks pesan penolakan sopan berhasil disalin!');
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 px-2 py-0.5 rounded-md cursor-pointer transition-colors"
                >
                  <Copy className="h-3 w-3" />
                  <span>Salin Teks</span>
                </button>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 font-mono whitespace-pre-wrap max-h-40 overflow-y-auto leading-relaxed select-all">
                {generateRejectWhatsAppMessage(
                  selectedProposal,
                  customRejectReason.trim() || rejectReason
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={onConfirmReject}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-all shadow-md hover:shadow-lg cursor-pointer"
              >
                <Send className="h-4 w-4" />
                Kirim Permohonan Maaf via WA
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 7. MODAL DETAIL LENGKAP PROPOSAL                          */}
      {/* ======================================================== */}
      {isDetailModalOpen && selectedProposal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200 font-sans">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <FileText className="h-5 w-5 text-violet-600" />
                Rincian Lengkap Pengajuan Sponsorship
              </h3>
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">1. Data PIC Panitia</span>
                <div className="font-bold text-slate-900 text-sm">{selectedProposal.picName}</div>
                <div className="text-slate-600">No. WhatsApp: <span className="font-mono font-bold text-emerald-700">{selectedProposal.picWhatsapp}</span></div>
                <div className="text-slate-600">Lembaga / Kampus: <b>{selectedProposal.institution}</b></div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">2. Acara & Kegiatan</span>
                <div className="font-bold text-slate-900 text-sm">{selectedProposal.eventName}</div>
                <div className="text-slate-600">Jadwal & Lokasi: <b>{selectedProposal.eventDateLocation}</b></div>
                <div className="text-slate-600">Estimasi Peserta: <b>{selectedProposal.estimatedAudience}</b></div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">3. Kemitraan & Rencana Order</span>
                <div className="text-slate-800 font-semibold mb-1">{selectedProposal.sponsorshipType}</div>
                <div className="text-slate-600">Seragam Panitia: <b>{selectedProposal.planPanitia}</b></div>
                <div className="text-slate-600">Merchandise: <b>{selectedProposal.planMerchandise}</b></div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">4. Timbal Balik & Proposal</span>
                <div className="text-slate-600">
                  Catatan Benefit Logo: <br />
                  <span className="italic text-slate-800">{selectedProposal.benefitNotes || 'Tidak ada catatan tambahan'}</span>
                </div>
                {selectedProposal.proposalLink && (
                  <div className="pt-2">
                    <a
                      href={selectedProposal.proposalLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 text-violet-700 hover:bg-violet-100 border border-violet-200 font-bold"
                    >
                      <FileText className="h-4 w-4" /> Buka Google Drive Proposal
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 8. MODAL KODE INTEGRASI FORM WEBSITE                     */}
      {/* ======================================================== */}
      {isEmbedCodeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200 font-sans">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-violet-800">
                <Code2 className="h-5 w-5" />
                <h3 className="font-bold text-base text-slate-900">Kode Integrasi Form Website</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEmbedCodeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Pasang potongan kode JavaScript di bawah ini pada fungsi submit form sponsorship website AL HIJAZ agar otomatis mengirim data ke tabel ERP ini:
            </p>

            <div className="relative">
              <pre className="p-4 rounded-2xl bg-slate-950 text-emerald-400 font-mono text-[11px] overflow-x-auto leading-relaxed border border-slate-800">
                {websiteIntegrationScript}
              </pre>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(websiteIntegrationScript);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 2000);
                }}
                className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold transition-all border border-white/20 cursor-pointer"
              >
                {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copiedCode ? 'Tersalin!' : 'Salin Kode'}
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-violet-50 border border-violet-100 text-xs text-violet-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-violet-600" /> Endpoint Aktif & Terlindungi:
              </div>
              <div className="text-[11px] text-slate-600">
                Method: <b>POST</b> <code className="bg-white px-1.5 py-0.5 rounded border border-violet-200 font-mono text-violet-800">https://103.176.79.59/api/sponsorship</code> (atau domain resmi <code>AL HIJAZ.id / www.alhijaz-management-system.com</code>).
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsEmbedCodeModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
