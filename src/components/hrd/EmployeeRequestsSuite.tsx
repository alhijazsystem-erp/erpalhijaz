'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Clock, 
  Receipt, 
  Wallet, 
  Plus, 
  CheckCircle2, 
  AlertCircle, 
  Calendar, 
  FileText, 
  Upload, 
  Filter, 
  Search, 
  User, 
  Check, 
  X, 
  ChevronRight,
  Sparkles,
  ArrowRight,
  Camera,
  Image as ImageIcon,
  ExternalLink,
  Loader2,
  Maximize2,
  Lock
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { ArmeyOfficialEmployee, getCurrentLoggedInEmployee, getOfficialEmployees } from '@/lib/officialEmployeesData';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { compressImageClient } from '@/lib/imageCompression';
import { uploadFileToServer, uploadDataUrlToServer } from '@/lib/uploadService';
import { DataTablePagination } from '@/components/common/DataTablePagination';

export interface OvertimeRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  division: UserRole;
  date: string;
  startTime: string;
  endTime: string;
  totalHours: number;
  ratePerHour: number;
  totalEstimatedPay: number;
  spkNumber: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
}

export interface ReimburseRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  division: UserRole;
  date: string;
  category: 'BENSIN_TRANSPORT' | 'ALAT_JARUM_BENANG' | 'KONSUMSI_LEMBUR' | 'PACKING_LAKBAN' | 'LAINNYA';
  amount: number;
  description: string;
  spkNumber?: string; // Nomor SPK Terkait Pengeluaran
  receiptPhotoUrl?: string;
  bankAccount: string;
  status: 'SUBMITTED' | 'VERIFIED' | 'DISBURSED' | 'REJECTED';
  disbursedDate?: string;
}

export interface KasbonRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  division: UserRole;
  date: string;
  amount: number;
  reason: string;
  installmentType: '1X_POTONG_BULAN_INI' | '2X_CICILAN';
  remainingBalance: number;
  bankAccount: string;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'PAID_OFF';
}

const INITIAL_OVERTIME: OvertimeRequest[] = [];
const INITIAL_REIMBURSE: ReimburseRequest[] = [];
const INITIAL_KASBON: KasbonRequest[] = [];

interface EmployeeRequestsSuiteProps {
  currentRole: UserRole;
  currentEmployee?: ArmeyOfficialEmployee;
  initialTab?: 'overtime' | 'reimburse' | 'kasbon';
  orders?: any[]; // Daftar pesanan / SPK untuk pilihan dropdown reimburse & lembur
}

export const EmployeeRequestsSuite: React.FC<EmployeeRequestsSuiteProps> = ({
  currentRole,
  currentEmployee,
  initialTab = 'overtime',
  orders = [],
}) => {
  const [activeTab, setActiveTab] = useState<'overtime' | 'reimburse' | 'kasbon'>(initialTab);

  // Sync tab if initialTab changes
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const activeEmployee = currentEmployee || getCurrentLoggedInEmployee(currentRole);
  const isAdminOrOwner = ['owner', 'admin'].includes(currentRole);

  // States with LocalStorage
  const [overtimeList, setOvertimeList] = useState<OvertimeRequest[]>(() => {
    if (typeof window === 'undefined') return INITIAL_OVERTIME;
    try {
      const saved = localStorage.getItem('armey_overtime_requests');
      return saved ? JSON.parse(saved) : INITIAL_OVERTIME;
    } catch {
      return INITIAL_OVERTIME;
    }
  });

  const [reimburseList, setReimburseList] = useState<ReimburseRequest[]>(() => {
    if (typeof window === 'undefined') return INITIAL_REIMBURSE;
    try {
      const saved = localStorage.getItem('armey_reimburse_requests');
      return saved ? JSON.parse(saved) : INITIAL_REIMBURSE;
    } catch {
      return INITIAL_REIMBURSE;
    }
  });

  const [kasbonList, setKasbonList] = useState<KasbonRequest[]>(() => {
    if (typeof window === 'undefined') return INITIAL_KASBON;
    try {
      const saved = localStorage.getItem('armey_kasbon_requests');
      return saved ? JSON.parse(saved) : INITIAL_KASBON;
    } catch {
      return INITIAL_KASBON;
    }
  });

  // Modal Form States
  const [isOvertimeModalOpen, setIsOvertimeModalOpen] = useState(false);
  const [isReimburseModalOpen, setIsReimburseModalOpen] = useState(false);
  const [isKasbonModalOpen, setIsKasbonModalOpen] = useState(false);

  // Lightbox Modal for Receipt Photo
  const [lightboxPhoto, setLightboxPhoto] = useState<{ url: string; title: string; subtitle?: string } | null>(null);

  // Pagination States (Max 10 baris per halaman)
  const [otPage, setOtPage] = useState<number>(1);
  const [otPageSize, setOtPageSize] = useState<number>(10);
  const [rmbPage, setRmbPage] = useState<number>(1);
  const [rmbPageSize, setRmbPageSize] = useState<number>(10);
  const [ksbPage, setKsbPage] = useState<number>(1);
  const [ksbPageSize, setKsbPageSize] = useState<number>(10);

  const paginatedOvertime = React.useMemo(() => {
    if (otPageSize >= 999999) return overtimeList;
    const start = (otPage - 1) * otPageSize;
    return overtimeList.slice(start, start + otPageSize);
  }, [overtimeList, otPage, otPageSize]);

  // Master Data Seluruh Karyawan Resmi AL HIJAZ
  const [allEmployees, setAllEmployees] = useState<ArmeyOfficialEmployee[]>([]);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setAllEmployees(getOfficialEmployees());
    }
  }, []);

  const paginatedReimburse = React.useMemo(() => {
    if (rmbPageSize >= 999999) return reimburseList;
    const start = (rmbPage - 1) * rmbPageSize;
    return reimburseList.slice(start, start + rmbPageSize);
  }, [reimburseList, rmbPage, rmbPageSize]);

  // KHUSUS KASBON: Data pengajuan & riwayat kasbon HANYA bisa dilihat oleh OWNER dan ADMIN
  const filteredKasbonList = React.useMemo(() => {
    if (isAdminOrOwner) {
      return kasbonList;
    }
    // Jika BUKAN Owner dan BUKAN Admin: hanya bisa melihat pengajuan kasbon miliknya sendiri
    return kasbonList.filter((k) => k.employeeId === activeEmployee.id);
  }, [isAdminOrOwner, kasbonList, activeEmployee.id]);

  const paginatedKasbon = React.useMemo(() => {
    if (ksbPageSize >= 999999) return filteredKasbonList;
    const start = (ksbPage - 1) * ksbPageSize;
    return filteredKasbonList.slice(start, start + ksbPageSize);
  }, [filteredKasbonList, ksbPage, ksbPageSize]);

  // Loading state
  const [isSyncing, setIsSyncing] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const receiptFileInputRef = useRef<HTMLInputElement>(null);

  // New Overtime Form
  const [overtimeForm, setOvertimeForm] = useState({
    date: new Date().toISOString().split('T')[0],
    startTime: '17:00',
    endTime: '20:00',
    spkNumber: '',
    reason: '',
  });

  // New Reimburse Form
  const [reimburseForm, setReimburseForm] = useState({
    date: new Date().toISOString().split('T')[0],
    category: 'BENSIN_TRANSPORT' as ReimburseRequest['category'],
    amount: 50000,
    spkNumber: '',
    description: '',
    receiptPhotoUrl: '',
  });

  // New Kasbon Form
  const [kasbonForm, setKasbonForm] = useState({
    targetEmployeeId: '',
    amount: 300000,
    reason: '',
    installmentType: '1X_POTONG_BULAN_INI' as KasbonRequest['installmentType'],
  });

  // Fetch all requests from Server Database on mount & sync with localStorage
  const fetchServerRequests = async () => {
    try {
      setIsSyncing(true);
      const res = await fetch('/api/hr/requests?t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          if (Array.isArray(json.overtimeRequests)) {
            setOvertimeList(json.overtimeRequests);
            if (typeof window !== 'undefined') localStorage.setItem('armey_overtime_requests', JSON.stringify(json.overtimeRequests));
          }
          if (Array.isArray(json.reimburseRequests)) {
            setReimburseList(json.reimburseRequests);
            if (typeof window !== 'undefined') localStorage.setItem('armey_reimburse_requests', JSON.stringify(json.reimburseRequests));
          }
          if (Array.isArray(json.kasbonRequests)) {
            setKasbonList(json.kasbonRequests);
            if (typeof window !== 'undefined') localStorage.setItem('armey_kasbon_requests', JSON.stringify(json.kasbonRequests));
          }
        }
      }
    } catch (err) {
      console.warn('[EmployeeRequestsSuite] Gagal fetch dari server, memakai cache lokal:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  const lastHrMutationAtRef = useRef<number>(0);

  useEffect(() => {
    let active = true;
    const fetchAndSyncHr = async () => {
      const startedAt = Date.now();
      try {
        setIsSyncing(true);
        const res = await fetch('/api/hr/requests?t=' + Date.now(), { cache: 'no-store' });
        if (!active || !res.ok || lastHrMutationAtRef.current > startedAt) return;
        const json = await res.json();
        if (active && json.success && lastHrMutationAtRef.current <= startedAt) {
          const serverOt = Array.isArray(json.overtimeRequests) ? json.overtimeRequests : [];
          const serverRmb = Array.isArray(json.reimburseRequests) ? json.reimburseRequests : [];
          const serverKsb = Array.isArray(json.kasbonRequests) ? json.kasbonRequests : [];

          // Server adalah Single Source of Truth!
          setOvertimeList(serverOt);
          setReimburseList(serverRmb);
          setKasbonList(serverKsb);

          if (typeof window !== 'undefined') {
            localStorage.setItem('armey_overtime_requests', JSON.stringify(serverOt));
            localStorage.setItem('armey_reimburse_requests', JSON.stringify(serverRmb));
            localStorage.setItem('armey_kasbon_requests', JSON.stringify(serverKsb));
          }
        }
      } catch (err) {
        console.warn('[EmployeeRequestsSuite] Gagal fetch dari server, memakai cache lokal:', err);
      } finally {
        if (active) setIsSyncing(false);
      }
    };

    void fetchAndSyncHr();
    const handleHrUpdated = () => {
      if (Date.now() - lastHrMutationAtRef.current > 1200) {
        void fetchAndSyncHr();
      }
    };
    const handleFocus = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        void fetchAndSyncHr();
      }
    };
    window.addEventListener('armey_hr_requests_updated', handleHrUpdated);
    window.addEventListener('alhijaz-realtime-event', handleHrUpdated);
    window.addEventListener('focus', handleFocus);
    return () => {
      active = false;
      window.removeEventListener('armey_hr_requests_updated', handleHrUpdated);
      window.removeEventListener('alhijaz-realtime-event', handleHrUpdated);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const saveOvertime = async (data: OvertimeRequest[], newSingleItem?: OvertimeRequest) => {
    lastHrMutationAtRef.current = Date.now();
    setOvertimeList(data);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_overtime_requests', JSON.stringify(data));
      window.dispatchEvent(new Event('armey_hr_requests_updated'));
      window.dispatchEvent(new Event('storage'));
    }
    if (newSingleItem) {
      try {
        await fetch('/api/hr/requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'overtime', data: newSingleItem }),
        });
      } catch (err) {
        console.warn('Gagal simpan overtime ke server:', err);
      }
    }
  };

  const saveReimburse = async (data: ReimburseRequest[], newSingleItem?: ReimburseRequest) => {
    lastHrMutationAtRef.current = Date.now();
    setReimburseList(data);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_reimburse_requests', JSON.stringify(data));
      window.dispatchEvent(new Event('armey_hr_requests_updated'));
      window.dispatchEvent(new Event('storage'));
    }
    if (newSingleItem) {
      try {
        await fetch('/api/hr/requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'reimburse', data: newSingleItem }),
        });
      } catch (err) {
        console.warn('Gagal simpan reimburse ke server:', err);
      }
    }
  };

  const saveKasbon = async (data: KasbonRequest[], newSingleItem?: KasbonRequest) => {
    lastHrMutationAtRef.current = Date.now();
    setKasbonList(data);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_kasbon_requests', JSON.stringify(data));
      window.dispatchEvent(new Event('armey_hr_requests_updated'));
      window.dispatchEvent(new Event('storage'));
    }
    if (newSingleItem) {
      try {
        await fetch('/api/hr/requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'kasbon', data: newSingleItem }),
        });
      } catch (err) {
        console.warn('Gagal simpan kasbon ke server:', err);
      }
    }
  };

  // Upload Handler untuk Foto Nota Reimburse
  const handleReceiptPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingPhoto(true);
      // 1. Kompresi gambar client-side kilat (<150ms)
      const compressedDataUrl = await compressImageClient(file, 1200, 1200, 0.78);
      
      // Langsung pasang preview nota & matikan status loading seketika!
      setReimburseForm((prev) => ({
        ...prev,
        receiptPhotoUrl: compressedDataUrl,
      }));
      setIsUploadingPhoto(false);

      // 2. Upload permanen ke server storage di latar belakang
      uploadDataUrlToServer(
        compressedDataUrl,
        `nota_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`,
        'proofs'
      ).then((uploadRes) => {
        if (uploadRes && uploadRes.success && uploadRes.url) {
          setReimburseForm((prev) => ({
            ...prev,
            receiptPhotoUrl: uploadRes.url,
          }));
        }
      }).catch((uploadErr: any) => {
        console.warn('Background upload nota gagal, memakai dataUrl:', uploadErr);
      });
    } catch (uploadErr: any) {
      console.error('Gagal upload nota reimburse:', uploadErr);
      alert('Gagal mengunggah foto nota: ' + (uploadErr.message || 'Error'));
      setIsUploadingPhoto(false);
    }
  };

  // Submit Overtime
  const handleSubmitOvertime = async (e: React.FormEvent) => {
    e.preventDefault();
    const startHour = parseFloat(overtimeForm.startTime.split(':')[0]) + parseFloat(overtimeForm.startTime.split(':')[1]) / 60;
    const endHour = parseFloat(overtimeForm.endTime.split(':')[0]) + parseFloat(overtimeForm.endTime.split(':')[1]) / 60;
    const totalHours = Math.max(0.5, Math.round((endHour - startHour) * 10) / 10);
    const estimatedPay = totalHours * 15000;

    const newReq: OvertimeRequest = {
      id: `LBR-${Date.now().toString().slice(-6)}`,
      employeeId: activeEmployee.id,
      employeeName: activeEmployee.fullName,
      division: activeEmployee.division,
      date: overtimeForm.date,
      startTime: overtimeForm.startTime,
      endTime: overtimeForm.endTime,
      totalHours,
      ratePerHour: 15000,
      totalEstimatedPay: estimatedPay,
      spkNumber: overtimeForm.spkNumber || 'Antrean Rutin',
      reason: overtimeForm.reason,
      status: 'PENDING',
    };

    await saveOvertime([newReq, ...overtimeList], newReq);
    setIsOvertimeModalOpen(false);
    alert('Pengajuan lembur berhasil dikirim ke server pusat! Menunggu persetujuan Supervisor/Owner.');
  };

  // Submit Reimburse
  const handleSubmitReimburse = async (e: React.FormEvent) => {
    e.preventDefault();
    const newReq: ReimburseRequest = {
      id: `RMB-${Date.now().toString().slice(-6)}`,
      employeeId: activeEmployee.id,
      employeeName: activeEmployee.fullName,
      division: activeEmployee.division,
      date: reimburseForm.date,
      category: reimburseForm.category,
      amount: Number(reimburseForm.amount),
      description: reimburseForm.description,
      spkNumber: reimburseForm.spkNumber.trim() || undefined,
      receiptPhotoUrl: reimburseForm.receiptPhotoUrl || undefined,
      bankAccount: `${activeEmployee.bankName} ${activeEmployee.bankAccount} a.n. ${activeEmployee.bankHolder}`,
      status: 'SUBMITTED',
    };

    await saveReimburse([newReq, ...reimburseList], newReq);
    setIsReimburseModalOpen(false);
    setReimburseForm({
      date: new Date().toISOString().split('T')[0],
      category: 'BENSIN_TRANSPORT',
      amount: 50000,
      spkNumber: '',
      description: '',
      receiptPhotoUrl: '',
    });
    alert('Pengajuan klaim reimburse berhasil dikirim ke server pusat beserta bukti nota! Admin / Owner sekarang dapat melihat dan memverifikasinya.');
  };

  // Submit Kasbon
  const handleSubmitKasbon = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(kasbonForm.amount);
    if (amt > 1500000) {
      alert('Batas maksimal kasbon adalah Rp 1.500.000 per pengajuan.');
      return;
    }

    const targetEmp = allEmployees.find(e => e.id === (kasbonForm.targetEmployeeId || activeEmployee.id)) || activeEmployee;

    const newReq: KasbonRequest = {
      id: `KSB-${Date.now().toString().slice(-6)}`,
      employeeId: targetEmp.id,
      employeeName: targetEmp.fullName,
      division: targetEmp.division,
      date: new Date().toISOString().split('T')[0],
      amount: amt,
      reason: kasbonForm.reason,
      installmentType: kasbonForm.installmentType,
      remainingBalance: amt,
      bankAccount: `${targetEmp.bankName || 'Bank'} ${targetEmp.bankAccount || '-'} a.n. ${targetEmp.bankHolder || targetEmp.fullName}`,
      status: 'PENDING_APPROVAL',
    };

    await saveKasbon([newReq, ...kasbonList], newReq);
    setIsKasbonModalOpen(false);
    setKasbonForm({
      targetEmployeeId: '',
      amount: 300000,
      reason: '',
      installmentType: '1X_POTONG_BULAN_INI',
    });
    alert(`Pengajuan kasbon untuk ${targetEmp.fullName} berhasil dikirim ke server pusat! Menunggu persetujuan Admin/Owner.`);
  };

  // Action handlers for Admin/Owner
  const handleApproveOvertime = async (id: string) => {
    const updated = overtimeList.map((o) =>
      o.id === id ? { ...o, status: 'APPROVED' as const, approvedBy: 'Pak CEO' } : o
    );
    setOvertimeList(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_overtime_requests', JSON.stringify(updated));
      window.dispatchEvent(new Event('armey_hr_requests_updated'));
      window.dispatchEvent(new Event('storage'));
    }

    try {
      await fetch('/api/hr/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'overtime',
          id,
          updates: { status: 'APPROVED', approvedBy: 'Pak CEO' },
        }),
      });
      alert('Pengajuan lembur disetujui dan telah disinkronkan ke database server pusat!');
    } catch (err) {
      console.warn('Gagal update status lembur di server:', err);
    }
  };

  const handleApproveKasbon = async (id: string) => {
    const target = kasbonList.find((k) => k.id === id);
    const updated = kasbonList.map((k) =>
      k.id === id ? { ...k, status: 'APPROVED' as const } : k
    );
    setKasbonList(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_kasbon_requests', JSON.stringify(updated));
      window.dispatchEvent(new Event('armey_hr_requests_updated'));
      window.dispatchEvent(new Event('storage'));
    }

    try {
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
      const resJson = await res.json();
      if (resJson.success) {
        if (resJson.financialTx && typeof window !== 'undefined') {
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
        alert('Kasbon disetujui! Dana kas keluar otomatis dicatat ke Laporan Keuangan & Pengeluaran.');
      } else {
        alert('Kasbon disetujui!');
      }
    } catch (err) {
      console.warn('Gagal update status kasbon di server:', err);
    }
  };

  const handleDisburseReimburse = async (id: string) => {
    const target = reimburseList.find((r) => r.id === id);
    const nowStr = new Date().toISOString().split('T')[0];
    const updated = reimburseList.map((r) =>
      r.id === id ? { ...r, status: 'DISBURSED' as const, disbursedDate: nowStr } : r
    );
    setReimburseList(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_reimburse_requests', JSON.stringify(updated));
      window.dispatchEvent(new Event('armey_hr_requests_updated'));
      window.dispatchEvent(new Event('storage'));
    }

    try {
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
      const resJson = await res.json();
      if (resJson.success) {
        if (resJson.financialTx && typeof window !== 'undefined') {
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
        alert('Reimburse berhasil dicairkan! Pengeluaran kas sebesar ' + (target ? formatRupiah(target.amount) : '') + ' otomatis tersinkron ke Laporan Keuangan dan Pengeluaran beserta bukti notanya.');
      } else {
        alert('Reimburse berhasil dicairkan!');
      }
    } catch (err) {
      console.warn('Gagal update status reimburse di server:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Layanan Karyawan Mandiri: Lembur, Reimburse & Kasbon
            </h2>
            <span className="rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold px-2.5 py-0.5 border border-indigo-200">
              Universal Seluruh Divisi
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Portal pengajuan hak kerja karyawan resmi AL HIJAZ GARMENT. Setiap pengajuan tercatat transparan dan diverifikasi oleh manajemen.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('overtime')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'overtime'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ⏰ Pengajuan Lembur
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reimburse')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'reimburse'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🧾 Klaim Reimburse
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kasbon')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'kasbon'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            💵 Kasbon Karyawan
          </button>
        </div>
      </div>

      {/* Info Logged In Employee */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3">
          <img
            src={activeEmployee.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'}
            alt={activeEmployee.fullName}
            className="h-10 w-10 rounded-full object-cover border border-amber-400"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-sm text-white">{activeEmployee.fullName}</span>
              <span className="text-[10px] bg-amber-400 text-slate-950 font-bold px-1.5 py-0.2 rounded">
                Divisi {activeEmployee.division.toUpperCase()}
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              Rekening Payroll: <b>{activeEmployee.bankName} - {activeEmployee.bankAccount}</b> (a.n. {activeEmployee.bankHolder})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'overtime' && (
            <button
              type="button"
              onClick={() => setIsOvertimeModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs shadow-xs cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>+ Ajukan Lembur Baru</span>
            </button>
          )}

          {activeTab === 'reimburse' && (
            <button
              type="button"
              onClick={() => setIsReimburseModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs shadow-xs cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>+ Ajukan Klaim Reimburse</span>
            </button>
          )}

          {activeTab === 'kasbon' && (
            <button
              type="button"
              onClick={() => setIsKasbonModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs shadow-xs cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>+ Ajukan Kasbon Darurat</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: OVERTIME / PENGAJUAN LEMBUR */}
      {activeTab === 'overtime' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Standar Upah Lembur</span>
              <p className="text-xl font-black text-slate-900 mt-1">Rp 15.000 / Jam</p>
              <span className="text-[10px] text-slate-500 block mt-0.5">Maksimal 3 Jam / Hari Kerja</span>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Pengajuan Lembur</span>
              <p className="text-xl font-black text-purple-700 mt-1">{overtimeList.length} Pengajuan</p>
              <span className="text-[10px] text-slate-500 block mt-0.5">Seluruh Divisi Produksi & Estafet</span>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Lembur Disetujui</span>
              <p className="text-xl font-black text-emerald-700 mt-1">
                {overtimeList.filter((o) => o.status === 'APPROVED').length} Pengajuan
              </p>
              <span className="text-[10px] text-emerald-700 block mt-0.5">Masuk Otomatis ke Slip Gaji</span>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">
                Daftar Riwayat Pengajuan Lembur Karyawan
              </h3>
              <span className="text-xs text-slate-500">
                Persetujuan langsung oleh SPV & Pak CEO
              </span>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200 relative scrollbar-thin">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 z-20 shadow-xs">
                  <tr className="sticky top-0 z-20 bg-slate-100 text-slate-800 uppercase tracking-wider font-bold text-[10px] border-b border-slate-200 shadow-xs">
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Karyawan & Divisi</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Tanggal Lembur</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Jam & Durasi</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Target SPK & Keperluan</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-right">Estimasi Upah</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-center">Status</th>
                    {isAdminOrOwner && <th className="sticky top-0 z-20 bg-slate-100 p-3 text-right">Aksi Manajemen</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedOvertime.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <span className="font-bold text-slate-900 block">{item.employeeName}</span>
                        <span className="text-[10px] text-purple-700 font-bold uppercase">
                          Divisi {item.division}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-slate-700">{item.date}</td>
                      <td className="p-3">
                        <span className="font-mono font-bold text-slate-900">{item.startTime} - {item.endTime}</span>
                        <span className="text-[10px] text-slate-500 block">({item.totalHours} Jam)</span>
                      </td>
                      <td className="p-3 max-w-xs">
                        <span className="font-bold text-indigo-700 block">{item.spkNumber}</span>
                        <span className="text-[11px] text-slate-600">{item.reason}</span>
                      </td>
                      <td className="p-3 text-right font-mono font-black text-slate-900">
                        {formatRupiah(item.totalEstimatedPay)}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                          item.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800 animate-pulse'
                        }`}>
                          {item.status === 'APPROVED' ? '✓ Disetujui' : item.status === 'REJECTED' ? '✕ Ditolak' : '⏳ Menunggu ACC'}
                        </span>
                      </td>
                      {isAdminOrOwner && (
                        <td className="p-3 text-right">
                          {item.status === 'PENDING' ? (
                            <button
                              type="button"
                              onClick={() => handleApproveOvertime(item.id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] cursor-pointer"
                            >
                              Setujui
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-semibold">Telah Diverifikasi</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginasi Lembur */}
            <DataTablePagination
              currentPage={otPage}
              pageSize={otPageSize}
              totalItems={overtimeList.length}
              onPageChange={setOtPage}
              onPageSizeChange={setOtPageSize}
              pageSizeOptions={[10, 25, 50, 100]}
              itemName="Pengajuan Lembur"
            />
          </div>
        </div>
      )}

      {/* TAB 2: REIMBURSE / REMBRES BIAYA OPERASIONAL */}
      {activeTab === 'reimburse' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kategori Klaim Diizinkan</span>
              <p className="text-sm font-bold text-slate-800 mt-1">Bensin, Jarum/Benang, Lakban & Konsumsi</p>
              <span className="text-[10px] text-slate-500 block mt-0.5">Wajib foto nota asli fisik</span>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Klaim Diajukan</span>
              <p className="text-xl font-black text-purple-700 mt-1">{reimburseList.length} Pengajuan</p>
              <span className="text-[10px] text-slate-500 block mt-0.5">Cair langsung ke Rekening Payroll</span>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Sudah Dicairkan</span>
              <p className="text-xl font-black text-emerald-700 mt-1">
                {formatRupiah(reimburseList.filter((r) => r.status === 'DISBURSED').reduce((acc, r) => acc + r.amount, 0))}
              </p>
              <span className="text-[10px] text-emerald-700 block mt-0.5">Transfer Kas Masuk Rekening</span>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">
                Riwayat Klaim Reimburse Operasional Karyawan
              </h3>
              <span className="text-xs text-slate-500">Pencairan via Rekening Payroll BCA / BRI</span>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200 relative scrollbar-thin">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 z-20 shadow-xs">
                  <tr className="sticky top-0 z-20 bg-slate-100 text-slate-800 uppercase tracking-wider font-bold text-[10px] border-b border-slate-200 shadow-xs">
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">No. Klaim & Karyawan</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Tanggal Nota</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Kategori & Keterangan</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Rekening Pencairan</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-center">Bukti Nota</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-right">Nominal Klaim</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-center">Status</th>
                    {isAdminOrOwner && <th className="sticky top-0 z-20 bg-slate-100 p-3 text-right">Aksi Finance</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedReimburse.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <span className="font-mono font-bold text-purple-700 block">{item.id}</span>
                        <span className="font-bold text-slate-900">{item.employeeName}</span>
                      </td>
                      <td className="p-3 font-semibold text-slate-700">{item.date}</td>
                      <td className="p-3 max-w-xs">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          <span className="rounded bg-indigo-50 text-indigo-700 font-bold px-1.5 py-0.5 text-[10px] inline-block">
                            {item.category.replace(/_/g, ' ')}
                          </span>
                          {item.spkNumber ? (
                            <span className="rounded bg-amber-100 text-amber-800 font-mono font-bold px-1.5 py-0.5 text-[10px] inline-flex items-center gap-1 border border-amber-200">
                              📋 {item.spkNumber}
                            </span>
                          ) : (
                            <span className="rounded bg-slate-100 text-slate-500 font-medium px-1.5 py-0.5 text-[9px]">
                              Operasional Umum
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 font-medium">{item.description}</p>
                      </td>
                      <td className="p-3 font-mono text-[11px] text-slate-700">{item.bankAccount}</td>
                      <td className="p-3 text-center">
                        {item.receiptPhotoUrl ? (
                          <button
                            type="button"
                            onClick={() => setLightboxPhoto({
                              url: item.receiptPhotoUrl!,
                              title: `Bukti Nota - ${item.id}`,
                              subtitle: `${item.employeeName} - ${item.category.replace(/_/g, ' ')} (${formatRupiah(item.amount)})`,
                            })}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[10px] border border-purple-200 cursor-pointer transition-all shadow-2xs"
                            title="Klik untuk melihat foto nota fisik"
                          >
                            <img
                              src={item.receiptPhotoUrl}
                              alt="Nota"
                              className="w-5 h-5 object-cover rounded shrink-0 border border-purple-200"
                            />
                            <span>Lihat Nota</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">Tanpa Foto</span>
                        )}
                      </td>
                      <td className="p-3 text-right font-mono font-black text-slate-900">
                        {formatRupiah(item.amount)}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                          item.status === 'DISBURSED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'VERIFIED'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {item.status === 'DISBURSED' ? '✓ Telah Ditransfer' : item.status === 'VERIFIED' ? 'Siap Cair' : 'Diajukan'}
                        </span>
                      </td>
                      {isAdminOrOwner && (
                        <td className="p-3 text-right">
                          {item.status !== 'DISBURSED' ? (
                            <button
                              type="button"
                              onClick={() => handleDisburseReimburse(item.id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] cursor-pointer shadow-xs"
                            >
                              Transfer & Cairkan
                            </button>
                          ) : (
                            <span className="text-[10px] text-emerald-700 font-bold">Lunas Terbit Kas</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginasi Reimburse */}
            <DataTablePagination
              currentPage={rmbPage}
              pageSize={rmbPageSize}
              totalItems={reimburseList.length}
              onPageChange={setRmbPage}
              onPageSizeChange={setRmbPageSize}
              pageSizeOptions={[10, 25, 50, 100]}
              itemName="Pengajuan Reimburse"
            />
          </div>
        </div>
      )}

      {/* TAB 3: KASBON KARYAWAN */}
      {activeTab === 'kasbon' && (
        <div className="space-y-4">
          {!isAdminOrOwner && (
            <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50 p-4 text-xs text-indigo-950 flex items-start gap-3 shadow-xs">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shrink-0 mt-0.5 shadow-2xs">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h4 className="font-black text-indigo-950 text-sm">Akses Terbatas: Privasi Finansial Karyawan Terlindungi</h4>
                <p className="text-slate-600 mt-0.5 leading-relaxed">
                  Sesuai kebijakan privasi AL HIJAZ GARMENT, seluruh data dan riwayat kasbon karyawan bersifat rahasia dan <b>hanya dapat dilihat oleh Owner dan Admin Keuangan</b>. Pada portal ini Anda hanya dapat melihat riwayat pengajuan kasbon milik Anda sendiri.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Batas Maksimal Kasbon</span>
              <p className="text-xl font-black text-slate-900 mt-1">Rp 1.500.000</p>
              <span className="text-[10px] text-slate-500 block mt-0.5">Potong langsung dari slip gaji bulan berjalan</span>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Opsi Pengembalian</span>
              <p className="text-sm font-black text-indigo-700 mt-1">1x Potong Gaji atau 2x Cicilan</p>
              <span className="text-[10px] text-slate-500 block mt-0.5">Tanpa bunga / 0% murni bantuan darurat</span>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-xs">
              <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block">
                {isAdminOrOwner ? 'Sisa Saldo Kasbon Berjalan (Semua Karyawan)' : 'Sisa Kasbon Aktif Anda'}
              </span>
              <p className="text-xl font-black text-rose-700 mt-1">
                {formatRupiah(filteredKasbonList.filter((k) => k.status === 'APPROVED').reduce((acc, k) => acc + k.remainingBalance, 0))}
              </p>
              <span className="text-[10px] text-rose-700 block mt-0.5">
                {isAdminOrOwner ? 'Total Piutang Karyawan CV AL HIJAZ GARMENT INDONESIA' : 'Dipotong dari slip gaji bulan berjalan'}
              </span>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">
                {isAdminOrOwner ? 'Daftar Buku Kasbon & Pinjaman Darurat Seluruh Karyawan' : 'Riwayat Pengajuan Kasbon Pribadi Anda'}
              </h3>
              <span className="text-xs text-slate-500">
                {isAdminOrOwner ? 'Persetujuan Khusus Owner & Admin Finance' : 'Hanya menampilkan data pribadi Anda'}
              </span>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200 relative scrollbar-thin">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 z-20 bg-slate-100 text-slate-800 uppercase tracking-wider font-bold border-b border-slate-200 shadow-xs">
                  <tr className="sticky top-0 z-20 bg-slate-100">
                    <th className="p-3 sticky top-0 z-20 bg-slate-100">No. Kasbon & Nama</th>
                    <th className="p-3 sticky top-0 z-20 bg-slate-100">Tanggal Pinjam</th>
                    <th className="p-3 sticky top-0 z-20 bg-slate-100">Keperluan Mendesak</th>
                    <th className="p-3 sticky top-0 z-20 bg-slate-100">Skema Potong Gaji</th>
                    <th className="p-3 text-right sticky top-0 z-20 bg-slate-100">Nominal Pinjaman</th>
                    <th className="p-3 text-right sticky top-0 z-20 bg-slate-100">Sisa Kasbon</th>
                    <th className="p-3 text-center sticky top-0 z-20 bg-slate-100">Status</th>
                    {isAdminOrOwner && <th className="p-3 text-right sticky top-0 z-20 bg-slate-100">Aksi Owner</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedKasbon.length === 0 ? (
                    <tr>
                      <td colSpan={isAdminOrOwner ? 8 : 7} className="p-8 text-center text-slate-400 font-semibold italic">
                        {isAdminOrOwner ? 'Belum ada data pengajuan kasbon dari karyawan.' : 'Anda belum memiliki riwayat pengajuan kasbon aktif.'}
                      </td>
                    </tr>
                  ) : (
                    paginatedKasbon.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <span className="font-mono font-bold text-purple-700 block">{item.id}</span>
                          <span className="font-bold text-slate-900">{item.employeeName}</span>
                        </td>
                        <td className="p-3 font-semibold text-slate-700">{item.date}</td>
                        <td className="p-3 text-slate-700 max-w-xs">{item.reason}</td>
                        <td className="p-3">
                          <span className="rounded bg-slate-100 text-slate-700 font-bold px-2 py-0.5 text-[10px]">
                            {item.installmentType === '1X_POTONG_BULAN_INI' ? '1x Potong Bulan Ini' : '2x Cicilan (2 Bulan)'}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono font-black text-slate-900">
                          {formatRupiah(item.amount)}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-rose-600">
                          {formatRupiah(item.remainingBalance)}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                            item.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.status === 'PAID_OFF'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {item.status === 'APPROVED' ? '✓ Disetujui' : item.status === 'PAID_OFF' ? 'Lunas' : 'Menunggu ACC'}
                          </span>
                        </td>
                        {isAdminOrOwner && (
                          <td className="p-3 text-right">
                            {item.status === 'PENDING_APPROVAL' ? (
                              <button
                                type="button"
                                onClick={() => handleApproveKasbon(item.id)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] cursor-pointer"
                              >
                                Setujui Kasbon
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-semibold">Telah Disetujui</span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <DataTablePagination
              currentPage={ksbPage}
              pageSize={ksbPageSize}
              totalItems={filteredKasbonList.length}
              onPageChange={setKsbPage}
              onPageSizeChange={setKsbPageSize}
              itemName="kasbon"
            />
          </div>
        </div>
      )}

      {/* MODAL: FORM PENGAJUAN LEMBUR */}
      {isOvertimeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl text-xs text-slate-800 my-auto flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50/80 shrink-0">
              <h3 className="text-base font-black text-slate-900">Form Pengajuan Lembur Karyawan</h3>
              <button 
                type="button"
                onClick={() => setIsOvertimeModalOpen(false)} 
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer text-sm font-bold"
                title="Tutup"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitOvertime} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="p-6 space-y-3.5 overflow-y-auto flex-1 overscroll-contain">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Lembur</label>
                  <input
                    type="date"
                    required
                    value={overtimeForm.date}
                    onChange={(e) => setOvertimeForm({ ...overtimeForm, date: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Jam Mulai</label>
                    <input
                      type="time"
                      required
                      value={overtimeForm.startTime}
                      onChange={(e) => setOvertimeForm({ ...overtimeForm, startTime: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Jam Selesai</label>
                    <input
                      type="time"
                      required
                      value={overtimeForm.endTime}
                      onChange={(e) => setOvertimeForm({ ...overtimeForm, endTime: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Target No. SPK</label>
                  <input
                    type="text"
                    placeholder="Contoh: SPK-202609-105 (Opsional)"
                    value={overtimeForm.spkNumber}
                    onChange={(e) => setOvertimeForm({ ...overtimeForm, spkNumber: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Alasan / Pekerjaan Lembur</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Jelaskan pekerjaan yang harus diselesaikan lembur..."
                    value={overtimeForm.reason}
                    onChange={(e) => setOvertimeForm({ ...overtimeForm, reason: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="p-3 bg-purple-50 rounded-xl text-purple-900 text-[11px] font-semibold border border-purple-200">
                  Tarif Lembur Resmi AL HIJAZ: <b>Rp 15.000 / Jam</b>. Upah lembur akan dicairkan saat tanggal gajian bulanan.
                </div>
              </div>

              <div className="flex justify-end items-center gap-2 px-6 py-3.5 bg-slate-50 border-t border-slate-200 shrink-0">
                <button 
                  type="button" 
                  onClick={() => setIsOvertimeModalOpen(false)} 
                  className="px-4 py-2 font-bold text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white font-black shadow-md transition-all cursor-pointer"
                >
                  Kirim Pengajuan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FORM KLAIM REIMBURSE */}
      {isReimburseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl text-xs text-slate-800 my-auto flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50/80 shrink-0">
              <h3 className="text-base font-black text-slate-900">Form Klaim Reimburse Biaya Operasional</h3>
              <button 
                type="button"
                onClick={() => setIsReimburseModalOpen(false)} 
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer text-sm font-bold"
                title="Tutup"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitReimburse} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="p-6 space-y-3.5 overflow-y-auto flex-1 overscroll-contain">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Transaksi Nota</label>
                  <input
                    type="date"
                    required
                    value={reimburseForm.date}
                    onChange={(e) => setReimburseForm({ ...reimburseForm, date: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Untuk Pesanan / Nomor SPK (Opsional)
                  </label>
                  <div className="space-y-1.5">
                    {orders && orders.length > 0 ? (
                      <select
                        value={reimburseForm.spkNumber}
                        onChange={(e) => setReimburseForm({ ...reimburseForm, spkNumber: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold bg-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                      >
                        <option value="">-- Pengeluaran Operasional Umum (Tanpa SPK) --</option>
                        {orders.map((ord: any) => (
                          <option key={ord.id || ord.spkNumber} value={ord.spkNumber}>
                            {ord.spkNumber} - {ord.customerName} ({ord.productType || 'Custom'})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="Ketik Nomor SPK (cth: SPK-2026-001) atau kosongkan jika umum"
                        value={reimburseForm.spkNumber}
                        onChange={(e) => setReimburseForm({ ...reimburseForm, spkNumber: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                      />
                    )}
                    <span className="text-[10px] text-slate-400 block">
                      Pilih nomor SPK jika biaya reimburse ini khusus untuk keperluan pengerjaan pesanan klien tertentu.
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Kategori Pengeluaran</label>
                  <select
                    value={reimburseForm.category}
                    onChange={(e) => setReimburseForm({ ...reimburseForm, category: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold bg-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="BENSIN_TRANSPORT">Bensin / Transportasi Luar Kantor</option>
                    <option value="ALAT_JARUM_BENANG">Beli Jarum / Benang / Sparepart Mesin Darurat</option>
                    <option value="PACKING_LAKBAN">Lakban / Plastik Packing & Karung</option>
                    <option value="KONSUMSI_LEMBUR">Konsumsi Lembur Malam Tim</option>
                    <option value="LAINNYA">Lain-lain Operasional</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Jumlah Nominal Nota (Rp)</label>
                  <input
                    type="number"
                    required
                    min={5000}
                    value={reimburseForm.amount}
                    onChange={(e) => setReimburseForm({ ...reimburseForm, amount: Number(e.target.value) })}
                    className="w-full font-mono rounded-xl border border-slate-300 p-2.5 text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Deskripsi Keperluan Pengeluaran</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Contoh: Bensin motor ke pabrik kain Majalaya ambil sample..."
                    value={reimburseForm.description}
                    onChange={(e) => setReimburseForm({ ...reimburseForm, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Foto Bukti Nota Asli / Struk Transaksi <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    ref={receiptFileInputRef}
                    onChange={handleReceiptPhotoUpload}
                    className="hidden"
                  />

                  {reimburseForm.receiptPhotoUrl ? (
                    <div className="relative group rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-2 text-center">
                      <img
                        src={reimburseForm.receiptPhotoUrl}
                        alt="Preview Nota"
                        className="max-h-48 mx-auto rounded-xl object-contain shadow-xs bg-white"
                      />
                      <div className="mt-2 flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => receiptFileInputRef.current?.click()}
                          disabled={isUploadingPhoto}
                          className="px-3 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-[11px] font-bold text-slate-700 shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <Camera className="h-3.5 w-3.5 text-slate-500" />
                          <span>Ganti Foto</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setReimburseForm({ ...reimburseForm, receiptPhotoUrl: '' })}
                          className="px-3 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[11px] font-bold text-rose-700 shadow-2xs cursor-pointer inline-flex items-center gap-1"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => receiptFileInputRef.current?.click()}
                      className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-purple-300 hover:border-purple-500 bg-purple-50/30 hover:bg-purple-50/60 rounded-2xl cursor-pointer transition-all group text-center"
                    >
                      {isUploadingPhoto ? (
                        <div className="py-2 flex flex-col items-center justify-center gap-1 text-purple-700">
                          <Loader2 className="h-6 w-6 animate-spin" />
                          <span className="text-[11px] font-bold">Mengompresi & Mengunggah Nota...</span>
                        </div>
                      ) : (
                        <>
                          <div className="w-10 h-10 rounded-full bg-purple-100 group-hover:bg-purple-200 text-purple-700 flex items-center justify-center mb-1.5 transition-colors">
                            <Camera className="h-5 w-5" />
                          </div>
                          <p className="text-xs font-bold text-purple-900">
                            Ambil Foto Struk Nota / Unggah dari Galeri
                          </p>
                          <span className="text-[10px] text-slate-500 mt-0.5">
                            Format JPG / PNG (Otomatis dikompresi & disinkronkan ke Keuangan)
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="p-3 bg-emerald-50 rounded-xl text-emerald-900 text-[11px] font-semibold border border-emerald-200">
                  Pencairan dana langsung ditransfer ke rekening: <b>{activeEmployee.bankName} - {activeEmployee.bankAccount}</b> (a.n. {activeEmployee.bankHolder}).
                </div>
              </div>

              <div className="flex justify-end items-center gap-2 px-6 py-3.5 bg-slate-50 border-t border-slate-200 shrink-0">
                <button 
                  type="button" 
                  onClick={() => setIsReimburseModalOpen(false)} 
                  className="px-4 py-2 font-bold text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  disabled={isUploadingPhoto}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white font-black shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  <span>Kirim Klaim</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FORM PENGAJUAN KASBON */}
      {isKasbonModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl text-xs text-slate-800 my-auto flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50/80 shrink-0">
              <h3 className="text-base font-black text-slate-900">Form Pengajuan Kasbon Darurat Karyawan</h3>
              <button 
                type="button"
                onClick={() => setIsKasbonModalOpen(false)} 
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer text-sm font-bold"
                title="Tutup"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitKasbon} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="p-6 space-y-3.5 overflow-y-auto flex-1 overscroll-contain">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Kasbon Diajukan Untuk Karyawan Siapa? <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={kasbonForm.targetEmployeeId || activeEmployee.id}
                    onChange={(e) => setKasbonForm({ ...kasbonForm, targetEmployeeId: e.target.value })}
                    className="w-full rounded-xl border border-indigo-300 bg-indigo-50/40 p-2.5 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-purple-500 cursor-pointer shadow-2xs"
                    required
                  >
                    {allEmployees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.fullName} &bull; {emp.position || emp.division} (ID: {emp.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Nominal Pinjaman Kasbon (Max Rp 1.500.000)</label>
                  <input
                    type="number"
                    required
                    step={50000}
                    max={1500000}
                    value={kasbonForm.amount}
                    onChange={(e) => setKasbonForm({ ...kasbonForm, amount: Number(e.target.value) })}
                    className="w-full font-mono rounded-xl border border-slate-300 p-2.5 text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Pilihan Skema Potong Gaji</label>
                  <select
                    value={kasbonForm.installmentType}
                    onChange={(e) => setKasbonForm({ ...kasbonForm, installmentType: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold bg-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="1X_POTONG_BULAN_INI">1x Potong Lunas di Gaji Bulan Ini</option>
                    <option value="2X_CICILAN">2x Cicilan (Dipotong dalam 2 Bulan Berturut-turut)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Alasan Keperluan Mendesak</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Contoh: Bantuan biaya rumah sakit keluarga / perbaikan motor harian..."
                    value={kasbonForm.reason}
                    onChange={(e) => setKasbonForm({ ...kasbonForm, reason: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                {(() => {
                  const targetEmp = allEmployees.find(e => e.id === (kasbonForm.targetEmployeeId || activeEmployee.id)) || activeEmployee;
                  return (
                    <div className="p-3 bg-amber-50 rounded-xl text-amber-900 text-[11px] font-semibold border border-amber-200">
                      Kasbon tanpa bunga (0%). Setelah disetujui Pak CEO / Owner, dana ditransfer ke rekening: <b>{targetEmp.bankName || 'Bank Karyawan'} - {targetEmp.bankAccount || 'No Rekening'} {targetEmp.bankHolder ? `(a.n. ${targetEmp.bankHolder})` : ''}</b>.
                    </div>
                  );
                })()}
              </div>

              <div className="flex justify-end items-center gap-2 px-6 py-3.5 bg-slate-50 border-t border-slate-200 shrink-0">
                <button 
                  type="button" 
                  onClick={() => setIsKasbonModalOpen(false)} 
                  className="px-4 py-2 font-bold text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white font-black shadow-md transition-all cursor-pointer"
                >
                  Ajukan Kasbon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LIGHTBOX MODAL: PREVIEW FOTO NOTA FISIK */}
      {lightboxPhoto && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div 
            className="relative max-w-2xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-sm font-black text-slate-900">{lightboxPhoto.title}</h4>
                {lightboxPhoto.subtitle && (
                  <p className="text-xs text-slate-500">{lightboxPhoto.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="max-h-[75vh] overflow-auto flex items-center justify-center rounded-2xl bg-slate-950 p-2">
              <img
                src={lightboxPhoto.url}
                alt="Bukti Nota Asli"
                className="max-h-[70vh] w-auto object-contain rounded-xl shadow-lg"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500 font-medium">
                Bukti sah klaim biaya operasional resmi AL HIJAZ GARMENT
              </span>
              <a
                href={lightboxPhoto.url}
                target="_blank"
                rel="noreferrer"
                download
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs border border-purple-200 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Buka Ukuran Asli</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

