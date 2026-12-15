'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  Clock, 
  Receipt, 
  Wallet, 
  CheckCircle2, 
  AlertCircle, 
  Calendar, 
  User, 
  Check, 
  X, 
  ExternalLink, 
  Eye, 
  RefreshCw, 
  ArrowRight, 
  Sparkles,
  DollarSign,
  TrendingUp,
  ShieldCheck,
  ChevronRight,
  Maximize2
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { syncEngine } from '@/lib/syncEngine';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { OvertimeRequest, ReimburseRequest, KasbonRequest } from '@/components/hrd/EmployeeRequestsSuite';
import { ImageLightboxModal, LightboxPhoto } from '@/components/common/ImageLightboxModal';

interface PendingEmployeeRequestsWidgetProps {
  currentRole: UserRole;
  onNavigateTab?: (tab: string) => void;
  onRefreshFinance?: () => void;
}

type FilterType = 'ALL' | 'REIMBURSE' | 'KASBON' | 'OVERTIME';

export const PendingEmployeeRequestsWidget: React.FC<PendingEmployeeRequestsWidgetProps> = ({
  currentRole,
  onNavigateTab,
  onRefreshFinance,
}) => {
  const [overtimeList, setOvertimeList] = useState<OvertimeRequest[]>([]);
  const [reimburseList, setReimburseList] = useState<ReimburseRequest[]>([]);
  const [kasbonList, setKasbonList] = useState<KasbonRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('ALL');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Ref pelindung aksi lokal agar polling tidak me-revert status yang baru saja di-ACC
  const processedActionIdsRef = useRef<Map<string, { status: string; timestamp: number }>>(new Map());

  // Lightbox Modal Foto Nota
  const [lightboxPhoto, setLightboxPhoto] = useState<LightboxPhoto | null>(null);

  // Ambil data pengajuan dari Server & Sinkronkan
  const fetchRequests = useCallback(async () => {
    try {
      const res = await fetch(`/api/hr/requests?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          if (Array.isArray(json.overtimeRequests)) {
            const mergedOt = json.overtimeRequests.map((o: any) => {
              const act = processedActionIdsRef.current.get(o.id);
              if (act && o.status === 'PENDING') {
                return { ...o, status: act.status, approvedBy: 'Pak Owner (Direktur Utama)' };
              }
              return o;
            });
            setOvertimeList(mergedOt);
            if (typeof window !== 'undefined') {
              localStorage.setItem('armey_overtime_requests', JSON.stringify(mergedOt));
            }
          }
          if (Array.isArray(json.reimburseRequests)) {
            const mergedRmb = json.reimburseRequests.map((r: any) => {
              const act = processedActionIdsRef.current.get(r.id);
              if (act && r.status === 'SUBMITTED') {
                return { 
                  ...r, 
                  status: act.status, 
                  disbursedDate: act.status === 'DISBURSED' ? (r.disbursedDate || new Date().toISOString().split('T')[0]) : r.disbursedDate 
                };
              }
              return r;
            });
            setReimburseList(mergedRmb);
            if (typeof window !== 'undefined') {
              localStorage.setItem('armey_reimburse_requests', JSON.stringify(mergedRmb));
            }
          }
          if (Array.isArray(json.kasbonRequests)) {
            const mergedKsb = json.kasbonRequests.map((k: any) => {
              const act = processedActionIdsRef.current.get(k.id);
              if (act && k.status === 'PENDING_APPROVAL') {
                return { ...k, status: act.status };
              }
              return k;
            });
            setKasbonList(mergedKsb);
            if (typeof window !== 'undefined') {
              localStorage.setItem('armey_kasbon_requests', JSON.stringify(mergedKsb));
            }
          }
        }
      }
    } catch (e) {
      // Fallback ke localStorage
      if (typeof window !== 'undefined') {
        try {
          const localOt = localStorage.getItem('armey_overtime_requests');
          const localRmb = localStorage.getItem('armey_reimburse_requests');
          const localKsb = localStorage.getItem('armey_kasbon_requests');
          if (localOt) setOvertimeList(JSON.parse(localOt));
          if (localRmb) setReimburseList(JSON.parse(localRmb));
          if (localKsb) setKasbonList(JSON.parse(localKsb));
        } catch {}
      }
    }
  }, []);

  useEffect(() => {
    fetchRequests();
    const unregisterSync = syncEngine.registerTask('employee_requests_widget', fetchRequests, 2);

    const handleStorageUpdate = () => fetchRequests();
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorageUpdate);
      window.addEventListener('armey_hr_requests_updated', handleStorageUpdate);
    }

    return () => {
      unregisterSync();
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorageUpdate);
        window.removeEventListener('armey_hr_requests_updated', handleStorageUpdate);
      }
    };
  }, [fetchRequests]);

  // Filter Pengajuan PENDING
  const pendingOvertime = useMemo(() => {
    return overtimeList.filter((o) => o.status === 'PENDING');
  }, [overtimeList]);

  const pendingReimburse = useMemo(() => {
    return reimburseList.filter((r) => r.status === 'SUBMITTED');
  }, [reimburseList]);

  const pendingKasbon = useMemo(() => {
    return kasbonList.filter((k) => k.status === 'PENDING_APPROVAL');
  }, [kasbonList]);

  const totalPending = pendingOvertime.length + pendingReimburse.length + pendingKasbon.length;

  // Aksi Cepat: ACC Lembur
  const handleApproveOvertime = async (id: string) => {
    setIsLoading(true);
    processedActionIdsRef.current.set(id, { status: 'APPROVED', timestamp: Date.now() });
    try {
      const approverName = currentRole === 'owner' ? 'Pak Owner (Direktur Utama)' : 'Admin Keuangan';
      const updated = overtimeList.map((o) =>
        o.id === id ? { ...o, status: 'APPROVED' as const, approvedBy: approverName } : o
      );
      setOvertimeList(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_overtime_requests', JSON.stringify(updated));
      }

      await fetch('/api/hr/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'overtime',
          id,
          updates: { status: 'APPROVED', approvedBy: approverName },
        }),
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('armey_hr_requests_updated'));
      }

      setFeedbackMsg(`✅ Lembur (${id}) berhasil di-ACC & disetujui!`);
      setTimeout(() => setFeedbackMsg(null), 3500);
    } catch (e) {
      alert('Gagal menyetujui lembur. Silakan coba kembali.');
    } finally {
      setIsLoading(false);
    }
  };

  // Aksi Cepat: ACC Reimburse (Otomatis Cair & Catat ke Keuangan)
  const handleApproveReimburse = async (id: string) => {
    setIsLoading(true);
    const nowStr = new Date().toISOString().split('T')[0];
    processedActionIdsRef.current.set(id, { status: 'DISBURSED', timestamp: Date.now() });
    try {
      const updated = reimburseList.map((r) =>
        r.id === id ? { ...r, status: 'DISBURSED' as const, disbursedDate: nowStr } : r
      );
      setReimburseList(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_reimburse_requests', JSON.stringify(updated));
      }

      const res = await fetch('/api/hr/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'reimburse',
          id,
          updates: { status: 'DISBURSED', disbursedDate: nowStr },
          syncToFinance: true,
        }),
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('armey_hr_requests_updated'));
      }

      if (res.ok) {
        const resJson = await res.json().catch(() => null);
        if (resJson?.financialTx && typeof window !== 'undefined') {
          try {
            const rawTxs = localStorage.getItem('armey_finance_transactions');
            let currentTxs = rawTxs ? JSON.parse(rawTxs) : [];
            if (!Array.isArray(currentTxs)) currentTxs = [];
            const existingIdx = currentTxs.findIndex((t: any) => t.id === resJson.financialTx.id);
            if (existingIdx >= 0) {
              currentTxs[existingIdx] = resJson.financialTx;
            } else {
              currentTxs = [resJson.financialTx, ...currentTxs];
            }
            localStorage.setItem('armey_finance_transactions', JSON.stringify(currentTxs));
            window.dispatchEvent(new CustomEvent('armey_transactions_updated', { detail: currentTxs }));
            window.dispatchEvent(new Event('armey_finance_updated'));
            window.dispatchEvent(new Event('storage'));
          } catch (e) {}
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('armey_finance_updated'));
        }
        if (onRefreshFinance) onRefreshFinance();
      }

      setFeedbackMsg(`✅ Klaim Reimburse (${id}) disetujui & otomatis dicairkan ke Buku Kas Pengeluaran!`);
      setTimeout(() => setFeedbackMsg(null), 4000);
    } catch (e) {
      alert('Gagal menyetujui reimburse. Silakan coba kembali.');
    } finally {
      setIsLoading(false);
    }
  };

  // Aksi Cepat: ACC Kasbon (Otomatis Cair & Catat ke Keuangan)
  const handleApproveKasbon = async (id: string) => {
    setIsLoading(true);
    processedActionIdsRef.current.set(id, { status: 'APPROVED', timestamp: Date.now() });
    try {
      const updated = kasbonList.map((k) =>
        k.id === id ? { ...k, status: 'APPROVED' as const } : k
      );
      setKasbonList(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_kasbon_requests', JSON.stringify(updated));
      }

      const res = await fetch('/api/hr/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'kasbon',
          id,
          updates: { status: 'APPROVED' },
          syncToFinance: true,
        }),
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('armey_hr_requests_updated'));
      }

      if (res.ok) {
        const resJson = await res.json().catch(() => null);
        if (resJson?.financialTx && typeof window !== 'undefined') {
          try {
            const rawTxs = localStorage.getItem('armey_finance_transactions');
            let currentTxs = rawTxs ? JSON.parse(rawTxs) : [];
            if (!Array.isArray(currentTxs)) currentTxs = [];
            const existingIdx = currentTxs.findIndex((t: any) => t.id === resJson.financialTx.id);
            if (existingIdx >= 0) {
              currentTxs[existingIdx] = resJson.financialTx;
            } else {
              currentTxs = [resJson.financialTx, ...currentTxs];
            }
            localStorage.setItem('armey_finance_transactions', JSON.stringify(currentTxs));
            window.dispatchEvent(new CustomEvent('armey_transactions_updated', { detail: currentTxs }));
            window.dispatchEvent(new Event('armey_finance_updated'));
            window.dispatchEvent(new Event('storage'));
          } catch (e) {}
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('armey_finance_updated'));
        }
        if (onRefreshFinance) onRefreshFinance();
      }

      setFeedbackMsg(`✅ Pengajuan Kasbon (${id}) disetujui & otomatis dicatat ke Kas Keluar!`);
      setTimeout(() => setFeedbackMsg(null), 4000);
    } catch (e) {
      alert('Gagal menyetujui kasbon. Silakan coba kembali.');
    } finally {
      setIsLoading(false);
    }
  };

  // Aksi Cepat: Tolak Pengajuan
  const handleReject = async (type: 'overtime' | 'reimburse' | 'kasbon', id: string) => {
    const isConfirm = window.confirm('Apakah Anda yakin ingin menolak pengajuan ini?');
    if (!isConfirm) return;

    setIsLoading(true);
    processedActionIdsRef.current.set(id, { status: 'REJECTED', timestamp: Date.now() });
    try {
      if (type === 'overtime') {
        const updated = overtimeList.map((o) => (o.id === id ? { ...o, status: 'REJECTED' as const } : o));
        setOvertimeList(updated);
        if (typeof window !== 'undefined') localStorage.setItem('armey_overtime_requests', JSON.stringify(updated));
      } else if (type === 'reimburse') {
        const updated = reimburseList.map((r) => (r.id === id ? { ...r, status: 'REJECTED' as const } : r));
        setReimburseList(updated);
        if (typeof window !== 'undefined') localStorage.setItem('armey_reimburse_requests', JSON.stringify(updated));
      } else if (type === 'kasbon') {
        const updated = kasbonList.map((k) => (k.id === id ? { ...k, status: 'REJECTED' as const } : k));
        setKasbonList(updated);
        if (typeof window !== 'undefined') localStorage.setItem('armey_kasbon_requests', JSON.stringify(updated));
      }

      await fetch('/api/hr/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          id,
          updates: { status: 'REJECTED' },
        }),
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('armey_hr_requests_updated'));
      }

      setFeedbackMsg(`⚠️ Pengajuan (${id}) telah ditolak.`);
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (e) {
      alert('Gagal menolak pengajuan. Silakan coba kembali.');
    } finally {
      setIsLoading(false);
    }
  };

  // Kategori Reimburse Label
  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'BENSIN_TRANSPORT':
        return 'Bensin & Transportasi';
      case 'ALAT_JARUM_BENANG':
        return 'Alat Jahit, Jarum & Benang';
      case 'KONSUMSI_LEMBUR':
        return 'Konsumsi Lembur Workshop';
      case 'PACKING_LAKBAN':
        return 'Packing Lakban & Plastik';
      default:
        return 'Pengeluaran Operasional';
    }
  };

  if (totalPending === 0) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-600 transition-all">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-black text-slate-800">
                Pusat Pengajuan Karyawan (Lembur, Reimburse & Kasbon)
              </h4>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                Semua Bersih
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tidak ada pengajuan karyawan yang menunggu persetujuan saat ini. Semua data tersinkronisasi.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={fetchRequests}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            title="Segarkan data pengajuan dari server"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Cek Ulang</span>
          </button>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('hr_reimburse')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-indigo-600 transition-colors cursor-pointer"
            >
              <span>Riwayat Lengkap</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-3xl bg-gradient-to-r from-purple-500/10 via-indigo-500/10 to-rose-500/10 border-2 border-purple-400/50 p-4 sm:p-5 shadow-lg animate-in slide-in-from-top-3 duration-300 space-y-4">
        {/* Header Alert Notifikasi */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-purple-300/40">
          <div className="flex items-center gap-3">
            <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-black shadow-md shadow-purple-500/30">
              <Receipt className="h-6 w-6" />
              <span className="absolute -top-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500 text-white text-[9px] font-black items-center justify-center">
                  {totalPending}
                </span>
              </span>
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-black text-slate-900">
                  Notifikasi Pengajuan Karyawan Menunggu Persetujuan
                </h3>
                <span className="bg-rose-500 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-2xs animate-pulse">
                  {totalPending} Pengajuan Baru
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Ada staf/karyawan yang mengajukan klaim reimburse nota, kasbon, atau lembur. Anda dapat langsung meninjau & meng-ACC di sini.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fetchRequests}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-xs font-bold text-purple-700 hover:bg-purple-50 transition-colors cursor-pointer shadow-2xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Segarkan</span>
            </button>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('hr_reimburse')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
              >
                <span>Buka Menu HR</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Feedback Message Toast */}
        {feedbackMsg && (
          <div className="rounded-2xl bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 flex items-center gap-2 shadow-md animate-in fade-in">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Filter Tab Quick Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white/80 text-slate-600 hover:bg-white border border-slate-200'
            }`}
          >
            Semua ({totalPending})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('REIMBURSE')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeFilter === 'REIMBURSE'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-white/80 text-purple-700 hover:bg-white border border-purple-200'
            }`}
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Klaim Reimburse ({pendingReimburse.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('KASBON')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeFilter === 'KASBON'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white/80 text-emerald-700 hover:bg-white border border-emerald-200'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>Kasbon ({pendingKasbon.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('OVERTIME')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeFilter === 'OVERTIME'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white/80 text-blue-700 hover:bg-white border border-blue-200'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Lembur ({pendingOvertime.length})</span>
          </button>
        </div>

        {/* Daftar Kartu Pengajuan Menunggu Persetujuan */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {/* 1. REIMBURSEMENT ITEMS */}
          {(activeFilter === 'ALL' || activeFilter === 'REIMBURSE') &&
            pendingReimburse.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-purple-200 p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-3 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-indigo-500" />
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                      <Receipt className="h-3 w-3" />
                      <span>Reimburse Nota</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {item.id} &bull; {item.date}
                    </span>
                  </div>

                  <div className="mt-2.5">
                    <h5 className="text-sm font-black text-slate-900 leading-snug">
                      {item.employeeName}
                    </h5>
                    <p className="text-[11px] font-semibold text-slate-500">
                      Divisi: <span className="uppercase text-purple-700 font-bold">{item.division}</span>
                    </p>
                  </div>

                  <div className="mt-2 rounded-xl bg-purple-50/60 border border-purple-100 p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Kategori:</span>
                      <span className="font-bold text-slate-800">{getCategoryLabel(item.category)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Nominal Klaim:</span>
                      <span className="font-black font-mono text-rose-700 text-sm">
                        {formatRupiah(item.amount)}
                      </span>
                    </div>
                    {item.description && (
                      <p className="text-[11px] text-slate-600 italic border-t border-purple-100 pt-1 mt-1">
                        "{item.description}"
                      </p>
                    )}
                  </div>

                  {/* Thumbnail Bukti Foto Nota */}
                  {item.receiptPhotoUrl ? (
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxPhoto({
                            url: item.receiptPhotoUrl!,
                            stageLabel: 'Bukti Nota Pengeluaran Reimburse',
                            caption: `${item.employeeName} - ${getCategoryLabel(item.category)} (${formatRupiah(item.amount)})`,
                            operatorName: `ID: ${item.id}`,
                            timestamp: item.date,
                          })
                        }
                        className="relative group rounded-lg overflow-hidden border border-slate-200 w-12 h-12 shrink-0 shadow-2xs hover:border-purple-500 hover:ring-2 hover:ring-purple-300 transition-all cursor-pointer"
                        title="Klik untuk perbesar foto nota bukti"
                      >
                        <img
                          src={item.receiptPhotoUrl}
                          alt="Nota Bukti"
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200"
                        />
                        <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Eye className="h-3.5 w-3.5 text-white" />
                        </div>
                      </button>
                      <div className="text-[11px]">
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Ada Bukti Nota Fisik</span>
                        </span>
                        <p className="text-[10px] text-slate-400 mt-0.5">Klik foto untuk verifikasi nota</p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 text-[10px] text-amber-700 bg-amber-50 px-2 py-1 rounded border border-amber-200 font-semibold flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span>Tanpa Lampiran Foto Nota</span>
                    </div>
                  )}
                </div>

                {/* Tombol Aksi Langsung ACC / Tolak */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleApproveReimburse(item.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                    title="Setujui dan cairkan pengeluaran kas otomatis"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>ACC & Cairkan Kas</span>
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleReject('reimburse', item.id)}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                    title="Tolak pengajuan"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

          {/* 2. KASBON ITEMS */}
          {(activeFilter === 'ALL' || activeFilter === 'KASBON') &&
            pendingKasbon.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-emerald-200 p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-3 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <Wallet className="h-3 w-3" />
                      <span>Pengajuan Kasbon</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {item.id} &bull; {item.date}
                    </span>
                  </div>

                  <div className="mt-2.5">
                    <h5 className="text-sm font-black text-slate-900 leading-snug">
                      {item.employeeName}
                    </h5>
                    <p className="text-[11px] font-semibold text-slate-500">
                      Divisi: <span className="uppercase text-emerald-700 font-bold">{item.division}</span>
                    </p>
                  </div>

                  <div className="mt-2 rounded-xl bg-emerald-50/60 border border-emerald-100 p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Nominal Pinjaman:</span>
                      <span className="font-black font-mono text-emerald-800 text-sm">
                        {formatRupiah(item.amount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Skema Potong:</span>
                      <span className="font-bold text-slate-800">
                        {item.installmentType === '1X_POTONG_BULAN_INI' ? '1x Potong Gaji Bulan Ini' : '2x Cicilan Gaji'}
                      </span>
                    </div>
                    {item.reason && (
                      <p className="text-[11px] text-slate-600 italic border-t border-emerald-100 pt-1 mt-1">
                        Alasan: "{item.reason}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Tombol Aksi Langsung ACC / Tolak */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleApproveKasbon(item.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                    title="Setujui kasbon dan catat pengeluaran kas"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>ACC Kasbon</span>
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleReject('kasbon', item.id)}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                    title="Tolak kasbon"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

          {/* 3. OVERTIME ITEMS */}
          {(activeFilter === 'ALL' || activeFilter === 'OVERTIME') &&
            pendingOvertime.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-blue-200 p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-3 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                      <Clock className="h-3 w-3" />
                      <span>Pengajuan Lembur</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {item.id} &bull; {item.date}
                    </span>
                  </div>

                  <div className="mt-2.5">
                    <h5 className="text-sm font-black text-slate-900 leading-snug">
                      {item.employeeName}
                    </h5>
                    <p className="text-[11px] font-semibold text-slate-500">
                      Divisi: <span className="uppercase text-blue-700 font-bold">{item.division}</span>
                    </p>
                  </div>

                  <div className="mt-2 rounded-xl bg-blue-50/60 border border-blue-100 p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Waktu Lembur:</span>
                      <span className="font-bold text-slate-800">
                        {item.startTime} - {item.endTime} ({item.totalHours} Jam)
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Upah Lembur:</span>
                      <span className="font-black font-mono text-blue-800 text-sm">
                        {formatRupiah(item.totalEstimatedPay)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Target SPK:</span>
                      <span className="font-bold text-indigo-700 font-mono text-[11px]">
                        {item.spkNumber || 'Antrean Rutin'}
                      </span>
                    </div>
                    {item.reason && (
                      <p className="text-[11px] text-slate-600 italic border-t border-blue-100 pt-1 mt-1">
                        Alasan: "{item.reason}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Tombol Aksi Langsung ACC / Tolak */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleApproveOvertime(item.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                    title="Setujui lembur karyawan"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>ACC Lembur</span>
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleReject('overtime', item.id)}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                    title="Tolak lembur"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Modal Zoom Foto Nota */}
      <ImageLightboxModal
        isOpen={!!lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
        photo={lightboxPhoto}
      />
    </>
  );
};
