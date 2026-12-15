'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Users, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  DollarSign, 
  Search, 
  Filter, 
  Calendar, 
  MapPin, 
  Download, 
  Printer, 
  ShieldCheck, 
  UserCheck, 
  Camera, 
  Info, 
  AlertCircle,
  TrendingDown,
  FileSpreadsheet,
  ChevronDown,
  RefreshCw,
  Edit3,
  Volume2,
  Sparkles,
  Megaphone,
  FileText
} from 'lucide-react';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { INITIAL_OFFICIAL_EMPLOYEES, ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';
import { evaluateAttendance, speakAttendanceVoice } from '@/lib/attendanceAudio';
import { calculateOfficialLatePenalty } from '@/lib/attendancePenaltyHelper';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { OFFICIAL_SIGNERS } from '@/lib/officialSignatures';
import { DataTablePagination } from '@/components/common/DataTablePagination';

export const INDO_MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export const getTodayDateJakarta = (): string => {
  const now = new Date();
  const offset = 7 * 60; // UTC+7
  const local = new Date(now.getTime() + (offset + now.getTimezoneOffset()) * 60000);
  return local.toISOString().slice(0, 10);
};

export const getCurrentYearMonthJakarta = (): string => {
  return getTodayDateJakarta().slice(0, 7);
};

export const formatMonthYearIndo = (yearMonth: string): string => {
  if (!yearMonth || !yearMonth.includes('-')) return yearMonth || '';
  const [y, m] = yearMonth.split('-');
  const mIdx = parseInt(m, 10) - 1;
  return `${INDO_MONTH_NAMES[mIdx] || m} ${y}`;
};

export interface AttendanceRecord {
  id: string;
  employeeId?: string;
  employeeName: string;
  role: string;
  division?: string;
  type: 'IN' | 'OUT';
  time: string; // "07:54"
  date: string; // "2026-10-03"
  coords?: { lat: number; lng: number };
  distanceMeters?: number;
  isLate?: boolean;
  lateMinutes?: number;
  latePenalty?: number; // Rupiah
  method?: 'VERMUK_FACE_ID' | 'QR_SCAN' | 'MANUAL_HRD';
  status?: 'HADIR' | 'TERLAMBAT' | 'IZIN' | 'SAKIT' | 'ALPA';
  photo?: string;
  notes?: string;
}

// Data Awal Presensi Bersih - Murni Tersinkronisasi dengan Absensi Vermuk Real
export const INITIAL_ATTENDANCE_HISTORY: AttendanceRecord[] = [];

interface EmployeeAttendanceHistoryViewProps {
  onOpenAttendanceModal?: () => void;
  externalAttendances?: AttendanceRecord[];
  onLaunchPayslip?: (empData: any) => void;
  initialSelectedMonth?: string;
}

export const EmployeeAttendanceHistoryView: React.FC<EmployeeAttendanceHistoryViewProps> = ({
  onOpenAttendanceModal,
  externalAttendances = [],
  onLaunchPayslip,
  initialSelectedMonth,
}) => {
  const [attendances, setAttendances] = useState<AttendanceRecord[]>(() => {
    const today = getTodayDateJakarta();
    // Pastikan seluruh data dari props memiliki fallback atribut yang aman
    const safeExternal: AttendanceRecord[] = (externalAttendances || []).map((item: any, idx: number) => ({
      id: item.id || `att-ext-${idx}`,
      employeeId: item.employeeId,
      employeeName: item.employeeName || 'Karyawan',
      role: item.role || item.position || 'Staff Workshop',
      division: item.division || 'Umum',
      type: item.type || 'IN',
      time: item.time || '08:00',
      date: item.date || today,
      isLate: item.type === 'IN' ? (item.isLate ?? false) : false,
      lateMinutes: item.type === 'IN' ? (item.lateMinutes ?? 0) : 0,
      latePenalty: item.type === 'IN' ? (item.latePenalty ?? 0) : 0,
      status: item.status || (item.type === 'OUT' ? 'HADIR' : (item.isLate ? 'TERLAMBAT' : 'HADIR')),
      method: item.method || 'VERMUK_FACE_ID',
      coords: item.coords,
      distanceMeters: item.distanceMeters || 15,
      notes: item.notes,
      photo: item.photo,
    }));

    // Gabungkan riwayat default dengan presensi baru dari modal
    const merged = [...safeExternal, ...INITIAL_ATTENDANCE_HISTORY];
    // Filter ID unik
    const map = new Map<string, AttendanceRecord>();
    merged.forEach(item => {
      const key = item.id || `${item.employeeName}-${item.date || today}-${item.time}-${item.type || 'IN'}`;
      if (!map.has(key)) map.set(key, item);
    });
    return Array.from(map.values());
  });

  const [isLoadingApi, setIsLoadingApi] = useState(false);

  // Ambil data absensi terbaru dari API Database
  const fetchLatestAttendances = useCallback(async () => {
    setIsLoadingApi(true);
    try {
      const res = await fetch('/api/attendances');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const today = getTodayDateJakarta();
          const apiRecords: AttendanceRecord[] = json.data.map((item: any, idx: number) => ({
            id: item.id || `att-api-${idx}`,
            employeeId: item.employeeId,
            employeeName: item.employeeName || 'Karyawan',
            role: item.role || item.position || 'Staff Workshop',
            division: item.division || 'Umum',
            type: item.type || 'IN',
            time: item.time || '08:00',
            date: item.date || today,
            isLate: item.type === 'IN' ? (item.isLate ?? false) : false,
            lateMinutes: item.type === 'IN' ? (item.lateMinutes ?? 0) : 0,
            latePenalty: item.type === 'IN' ? (item.latePenalty ?? 0) : 0,
            status: item.status || (item.type === 'OUT' ? 'HADIR' : (item.isLate ? 'TERLAMBAT' : 'HADIR')),
            method: item.method || 'VERMUK_FACE_ID',
            coords: item.coords,
            distanceMeters: item.distanceMeters || 15,
            notes: item.notes,
            photo: item.photo,
          }));

          setAttendances((prev) => {
            const combined = [...apiRecords, ...prev, ...INITIAL_ATTENDANCE_HISTORY];
            const map = new Map<string, AttendanceRecord>();
            combined.forEach((item) => {
              const key = item.id || `${item.employeeName}-${item.date}-${item.time}-${item.type}`;
              if (!map.has(key)) map.set(key, item);
            });
            return Array.from(map.values());
          });
        }
      }
    } catch (err) {
      console.warn('Gagal fetch data presensi:', err);
    } finally {
      setIsLoadingApi(false);
    }
  }, []);

  // Listen event presensi baru dari modal atau storage
  useEffect(() => {
    fetchLatestAttendances();

    const handleUpdate = () => {
      fetchLatestAttendances();
    };

    window.addEventListener('armey_attendance_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('armey_attendance_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [fetchLatestAttendances]);

  // Sync saat props externalAttendances diperbarui
  useEffect(() => {
    if (externalAttendances && externalAttendances.length > 0) {
      const today = getTodayDateJakarta();
      const safe: AttendanceRecord[] = externalAttendances.map((item: any, idx: number) => ({
        id: item.id || `att-ext-${idx}`,
        employeeId: item.employeeId,
        employeeName: item.employeeName || 'Karyawan',
        role: item.role || item.position || 'Staff Workshop',
        division: item.division || 'Umum',
        type: item.type || 'IN',
        time: item.time || '08:00',
        date: item.date || today,
        isLate: item.type === 'IN' ? (item.isLate ?? false) : false,
        lateMinutes: item.type === 'IN' ? (item.lateMinutes ?? 0) : 0,
        latePenalty: item.type === 'IN' ? (item.latePenalty ?? 0) : 0,
        status: item.status || (item.type === 'OUT' ? 'HADIR' : (item.isLate ? 'TERLAMBAT' : 'HADIR')),
        method: item.method || 'VERMUK_FACE_ID',
        coords: item.coords,
        distanceMeters: item.distanceMeters || 15,
        notes: item.notes,
        photo: item.photo,
      }));

      setAttendances((prev) => {
        const combined = [...safe, ...prev];
        const map = new Map<string, AttendanceRecord>();
        combined.forEach((item) => {
          const key = item.id || `${item.employeeName}-${item.date}-${item.time}-${item.type}`;
          if (!map.has(key)) map.set(key, item);
        });
        return Array.from(map.values());
      });
    }
  }, [externalAttendances]);

  // Tanggal & Periode Realtime
  const todayStr = useMemo(() => getTodayDateJakarta(), []);
  const currentYm = useMemo(() => getCurrentYearMonthJakarta(), []);

  // Filter & Pencarian
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>(() => initialSelectedMonth || currentYm);
  const [customMonthInput, setCustomMonthInput] = useState<string>(() => initialSelectedMonth || currentYm);
  const [selectedDivisionFilter, setSelectedDivisionFilter] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'ALL' | 'LATE' | 'ON_TIME'>('ALL');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL');
  const [activeTab, setActiveTab] = useState<'LOG' | 'SUMMARY_PENALTY' | 'RULES'>('LOG');

  // Modal Koreksi Denda
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [customPenalty, setCustomPenalty] = useState<number>(0);
  const [waiveReason, setWaiveReason] = useState<string>('');

  // Pagination States (Default max 10 baris)
  const [attPage, setAttPage] = useState<number>(1);
  const [attPageSize, setAttPageSize] = useState<number>(10);
  const [sumPage, setSumPage] = useState<number>(1);
  const [sumPageSize, setSumPageSize] = useState<number>(10);

  // Kumpulan Bulan Unik dari Seluruh Data Presensi yang Ada + 6 Bulan Terakhir
  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    attendances.forEach(a => {
      const d = a.date || '';
      if (d && d.length >= 7 && d.includes('-')) {
        monthSet.add(d.slice(0, 7));
      }
    });
    monthSet.add(currentYm);
    const [curY, curM] = currentYm.split('-').map(Number);
    for (let i = 0; i < 6; i++) {
      const dt = new Date(curY, curM - 1 - i, 1);
      const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      monthSet.add(ym);
    }
    return Array.from(monthSet).sort().reverse();
  }, [attendances, currentYm]);

  // Hitung jumlah record presensi per bulan
  const monthRecordCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    attendances.forEach(a => {
      const ym = (a.date || '').slice(0, 7);
      if (ym) {
        counts[ym] = (counts[ym] || 0) + 1;
      }
    });
    return counts;
  }, [attendances]);

  // Auto-switch ke bulan terbaru yang memiliki data riil jika bulan berjalan masih kosong
  useEffect(() => {
    if (!initialSelectedMonth && selectedDateFilter === currentYm && (monthRecordCounts[currentYm] || 0) === 0) {
      const monthsWithData = availableMonths.filter(m => (monthRecordCounts[m] || 0) > 0);
      if (monthsWithData.length > 0) {
        setSelectedDateFilter(monthsWithData[0]);
        setCustomMonthInput(monthsWithData[0]);
      }
    }
  }, [availableMonths, monthRecordCounts, currentYm, initialSelectedMonth, selectedDateFilter]);

  // Reset page when filter changes
  useEffect(() => {
    setAttPage(1);
  }, [searchQuery, selectedDateFilter, selectedDivisionFilter, selectedStatusFilter, selectedTypeFilter]);

  // Perhitungan Data Filtered
  const filteredRecords = useMemo(() => {
    return attendances.filter((att) => {
      const itemDate = att.date || todayStr;

      // 0. Filter Tipe (Masuk / Pulang)
      if (selectedTypeFilter !== 'ALL' && att.type !== selectedTypeFilter) return false;

      // 1. Filter Tanggal & Periode Bulan
      if (selectedDateFilter === 'today') {
        if (itemDate !== todayStr) return false;
      } else if (selectedDateFilter === 'all') {
        // Tampilkan semua riwayat
      } else if (selectedDateFilter.includes('-')) {
        if (!itemDate.startsWith(selectedDateFilter)) return false;
      }

      // 2. Filter Divisi
      if (selectedDivisionFilter !== 'ALL') {
        if (selectedDivisionFilter === 'purchasing') {
          if (!att.division || !['purchasing', 'shipping'].includes(att.division)) return false;
        } else if (att.division !== selectedDivisionFilter) {
          return false;
        }
      }

      // 3. Filter Status Telat
      if (selectedStatusFilter === 'LATE' && !att.isLate) return false;
      if (selectedStatusFilter === 'ON_TIME' && att.isLate) return false;

      // 4. Pencarian Teks
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = (att.employeeName || '').toLowerCase().includes(q);
        const matchRole = (att.role || '').toLowerCase().includes(q);
        const matchNotes = (att.notes || '').toLowerCase().includes(q);
        if (!matchName && !matchRole && !matchNotes) return false;
      }

      return true;
    });
  }, [attendances, selectedDateFilter, todayStr, selectedDivisionFilter, selectedStatusFilter, selectedTypeFilter, searchQuery]);

  const paginatedRecords = useMemo(() => {
    if (attPageSize >= 999999) return filteredRecords;
    const start = (attPage - 1) * attPageSize;
    return filteredRecords.slice(start, start + attPageSize);
  }, [filteredRecords, attPage, attPageSize]);

  // Target bulan aktif untuk akumulasi statistik
  const activeStatsMonth = useMemo(() => {
    if (selectedDateFilter.includes('-')) return selectedDateFilter;
    return currentYm;
  }, [selectedDateFilter, currentYm]);

  // Statistik Utama (Hari Ini & Akumulasi Bulan Terpilih)
  const statsToday = useMemo(() => {
    const todayRecords = attendances.filter(a => (a.date || todayStr) === todayStr && a.type === 'IN');
    const totalHadir = todayRecords.length;
    const totalTelat = todayRecords.filter(a => a.isLate).length;
    const totalTepatWaktu = totalHadir - totalTelat;
    const totalDendaHariIni = todayRecords.reduce((acc, a) => acc + (a.latePenalty || 0), 0);
    const persentaseOnTime = totalHadir > 0 ? Math.round((totalTepatWaktu / totalHadir) * 100) : 100;

    // Total Denda Akumulasi Bulan Terpilih
    const monthRecords = attendances.filter(a => (a.date || '').startsWith(activeStatsMonth) && a.type === 'IN');
    const totalDendaBulanIni = monthRecords.reduce((acc, a) => acc + (a.latePenalty || 0), 0);
    const totalTelatBulanIni = monthRecords.filter(a => a.isLate).length;

    return {
      totalHadir,
      totalTelat,
      totalTepatWaktu,
      totalDendaHariIni,
      totalDendaBulanIni,
      totalTelatBulanIni,
      persentaseOnTime,
      activeStatsMonth,
    };
  }, [attendances, todayStr, activeStatsMonth]);

  // Rekap Akumulasi Keterlambatan & Potongan Gaji per Karyawan (Sesuai Periode Bulan Terpilih atau Semua)
  const employeePenaltySummary = useMemo(() => {
    const summaryMap: Record<string, {
      name: string;
      role: string;
      division: string;
      totalHadir: number;
      totalTelat: number;
      totalMenitTelat: number;
      totalDenda: number;
      employeeId?: string;
    }> = {};

    const targetRecords = attendances.filter(a => {
      if (a.type !== 'IN') return false;
      const d = a.date || '';
      if (selectedDateFilter === 'all') return true;
      if (selectedDateFilter === 'today') return d === todayStr;
      if (selectedDateFilter.includes('-')) return d.startsWith(selectedDateFilter);
      return d.startsWith(activeStatsMonth);
    });

    targetRecords.forEach(record => {
      const name = record.employeeName || 'Karyawan';
      if (!summaryMap[name]) {
        summaryMap[name] = {
          name,
          employeeId: record.employeeId,
          role: record.role || 'Staff',
          division: record.division || 'Umum',
          totalHadir: 0,
          totalTelat: 0,
          totalMenitTelat: 0,
          totalDenda: 0,
        };
      }
      summaryMap[name].totalHadir += 1;
      if (record.isLate) {
        summaryMap[name].totalTelat += 1;
        summaryMap[name].totalMenitTelat += (record.lateMinutes || 0);
        summaryMap[name].totalDenda += (record.latePenalty || 0);
      }
    });

    return Object.values(summaryMap).sort((a, b) => b.totalDenda - a.totalDenda);
  }, [attendances, selectedDateFilter, todayStr, activeStatsMonth]);

  const paginatedSummary = useMemo(() => {
    if (sumPageSize >= 999999) return employeePenaltySummary;
    const start = (sumPage - 1) * sumPageSize;
    return employeePenaltySummary.slice(start, start + sumPageSize);
  }, [employeePenaltySummary, sumPage, sumPageSize]);

  // Handler: Koreksi Denda oleh HRD (Bebaskan denda atau sesuaikan nominal)
  const handleSaveCorrection = async () => {
    if (!editingRecord) return;
    
    const updatedLatePenalty = customPenalty;
    const updatedIsLate = customPenalty > 0;
    const updatedNotes = waiveReason ? `[Koreksi HRD: ${waiveReason}]` : editingRecord.notes;

    const updatedRecord: AttendanceRecord = {
      ...editingRecord,
      latePenalty: updatedLatePenalty,
      isLate: updatedIsLate,
      notes: updatedNotes,
    };

    let updatedList: AttendanceRecord[] = [];
    setAttendances(prev => {
      updatedList = prev.map(item => item.id === editingRecord.id ? updatedRecord : item);
      return updatedList;
    });

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_recent_attendances', JSON.stringify(updatedList));
        window.dispatchEvent(new CustomEvent('armey_attendance_updated', { detail: updatedList }));
      } catch (e) {
        console.warn('Gagal simpan ke localStorage:', e);
      }
    }

    try {
      await fetch('/api/attendances', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingRecord.id,
          latePenalty: updatedLatePenalty,
          isLate: updatedIsLate,
          notes: updatedNotes,
        }),
      });
    } catch (err) {
      console.warn('Gagal update absensi ke DB server:', err);
    }

    setEditingRecord(null);
  };

  // Handler: Cetak Laporan
  const handlePrint = () => {
    triggerPrintDocument('printable-attendance', 'Rekap_Presensi_Karyawan_ARMEY_CUSTOM');
  };

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-100 text-purple-700">
              <UserCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Riwayat Presensi & Denda Keterlambatan
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Pencatatan jam masuk vermuk Face ID, hitungan menit terlambat & otomatisasi potongan denda slip gaji
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => fetchLatestAttendances()}
            disabled={isLoadingApi}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-bold shadow-xs transition-colors cursor-pointer"
            title="Segarkan Data dari Server Database"
          >
            <RefreshCw className={`h-4 w-4 text-purple-600 ${isLoadingApi ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Segarkan Data</span>
          </button>

          {onOpenAttendanceModal && (
            <button
              onClick={onOpenAttendanceModal}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-3.5 py-2 text-xs font-bold shadow-md shadow-purple-600/20 hover:opacity-95 transition-all cursor-pointer"
            >
              <Camera className="h-4 w-4" />
              <span>Absen Vermuk Baru</span>
            </button>
          )}

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-bold shadow-xs transition-colors cursor-pointer"
            title="Cetak Rekap Presensi A4"
          >
            <Printer className="h-4 w-4" />
            <span className="hidden sm:inline">Cetak Rekap</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Hadir Hari Ini */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Presensi Hari Ini
            </span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900">{statsToday.totalHadir}</h3>
            <span className="text-xs font-semibold text-slate-500">Karyawan</span>
          </div>
          <p className="text-[11px] text-emerald-600 font-bold mt-1 flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {statsToday.persentaseOnTime}% Tepat Waktu
          </p>
        </div>

        {/* Card 2: Tepat Waktu (On Time) */}
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              Tepat Waktu (08:00)
            </span>
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <h3 className="text-2xl sm:text-3xl font-black text-emerald-950">{statsToday.totalTepatWaktu}</h3>
            <span className="text-xs font-semibold text-emerald-700">Orang</span>
          </div>
          <p className="text-[11px] text-emerald-700 mt-1">
            Datang sebelum batas toleransi (08:05 WIB)
          </p>
        </div>

        {/* Card 3: Terlambat & Kena Denda */}
        <div className="rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50/80 to-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-800">
              Terlambat Hari Ini
            </span>
            <span className="p-1.5 rounded-lg bg-rose-100 text-rose-700">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <h3 className="text-2xl sm:text-3xl font-black text-rose-950">{statsToday.totalTelat}</h3>
            <span className="text-xs font-semibold text-rose-700">Karyawan</span>
          </div>
          <p className="text-[11px] text-rose-700 font-bold mt-1">
            Denda: {formatRupiah(statsToday.totalDendaHariIni)}
          </p>
        </div>

        {/* Card 4: Total Denda Akumulasi Bulan Ini */}
        <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/80 to-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Total Denda ({formatMonthYearIndo(statsToday.activeStatsMonth)})
            </span>
            <span className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <h3 className="text-xl sm:text-2xl font-black text-amber-950">{formatRupiah(statsToday.totalDendaBulanIni)}</h3>
          </div>
          <p className="text-[11px] text-amber-800 font-medium mt-1">
            {statsToday.totalTelatBulanIni} Keterlambatan &bull; Terhubung ke Slip Gaji
          </p>
        </div>
      </div>

      {/* Ketentuan Denda & Jam Kerja Banner (SOP AL HIJAZ) */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/90 via-purple-50/60 to-white p-4 sm:p-5 text-slate-800 shadow-2xs">
        <div className="flex items-start gap-3">
          <span className="p-2 rounded-xl bg-indigo-600 text-white shrink-0 mt-0.5">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="space-y-1.5 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h4 className="text-xs sm:text-sm font-black text-indigo-950 uppercase tracking-tight">
                Ketentuan Jam Kerja & Denda Keterlambatan Resmi AL HIJAZ GARMENT
              </h4>
              <span className="text-[10px] font-bold bg-indigo-200/80 text-indigo-900 px-2 py-0.5 rounded-full w-fit">
                SOP HRD No. 04/ARM-HR/2026 (Skema 1: Blok 15 Menit)
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Jam Masuk Standar: <b>08:00 WIB</b> (Toleransi kedatangan s/d <b>08:15 WIB</b> Bebas Denda). Jam Pulang: <b>17:00 WIB</b>. Presensi wajib menggunakan pemindaian biometrik wajah (Vermuk Face ID).
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 text-[11px]">
              <div className="p-2 rounded-xl bg-white border border-emerald-100 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="font-bold text-emerald-900 block">Toleransi</span>
                  <span className="text-[10px] text-slate-400">08:00 – 08:15 WIB</span>
                </div>
                <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 mt-1 w-fit">
                  Rp 0 (Aman)
                </span>
              </div>

              <div className="p-2 rounded-xl bg-white border border-amber-100 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="font-bold text-amber-900 block">Blok 1 (1–15 Mnt)</span>
                  <span className="text-[10px] text-slate-400">08:16 – 08:30 WIB</span>
                </div>
                <span className="font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 mt-1 w-fit">
                  Rp 5.000
                </span>
              </div>

              <div className="p-2 rounded-xl bg-white border border-orange-100 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="font-bold text-orange-900 block">Blok 2 (16–30 Mnt)</span>
                  <span className="text-[10px] text-slate-400">08:31 – 08:45 WIB</span>
                </div>
                <span className="font-black text-orange-700 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200 mt-1 w-fit">
                  Rp 10.000
                </span>
              </div>

              <div className="p-2 rounded-xl bg-white border border-rose-100 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="font-bold text-rose-900 block">Blok 3 (31–45 Mnt)</span>
                  <span className="text-[10px] text-slate-400">08:46 – 09:00 WIB</span>
                </div>
                <span className="font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 mt-1 w-fit">
                  Rp 20.000
                </span>
              </div>

              <div className="p-2 rounded-xl bg-white border border-purple-100 shadow-2xs flex flex-col justify-between col-span-2 sm:col-span-1">
                <div>
                  <span className="font-bold text-purple-900 block">Blok 4 (&gt;45 Mnt)</span>
                  <span className="text-[10px] text-slate-400">&gt; 09:00 WIB</span>
                </div>
                <span className="font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200 mt-1 w-fit">
                  Rp 35.000 (50% Upah)
                </span>
              </div>
            </div>

            {/* Banner Reward Disiplin & Hadir Sempurna */}
            <div className="mt-2.5 p-2.5 rounded-xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 border border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-600 text-white font-black text-xs shadow-xs">
                  ★
                </span>
                <div>
                  <span className="font-black text-emerald-950 block">Reward Disiplin & Kehadiran Sempurna</span>
                  <span className="text-[11px] text-slate-600">
                    Bagi karyawan yang tidak pernah terlambat (0 menit denda) dan selalu masuk bekerja penuh sebulan (tanpa alpa/izin).
                  </span>
                </div>
              </div>
              <span className="font-mono font-black text-emerald-800 bg-white px-3 py-1 rounded-lg border border-emerald-300 shadow-2xs text-xs whitespace-nowrap self-start sm:self-center">
                +Rp 100.000 / Bulan
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('LOG')}
          className={`pb-2.5 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'LOG'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Riwayat Presensi Masuk & Pulang ({filteredRecords.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('SUMMARY_PENALTY')}
          className={`pb-2.5 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'SUMMARY_PENALTY'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Rekap Akumulasi Denda Slip Gaji ({employeePenaltySummary.length} Karyawan)
        </button>
      </div>

      {/* TAB 1: LOG RIWAYAT HARIAN */}
      {activeTab === 'LOG' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search Box */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama karyawan, jabatan, atau catatan..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-purple-500"
              />
            </div>

            {/* Quick Filters */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Filter Periode Bulan & Tanggal Dinamis */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1 shadow-2xs">
                <Calendar className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                <select
                  value={selectedDateFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedDateFilter(val);
                    if (val.includes('-')) setCustomMonthInput(val);
                  }}
                  className="text-xs bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer pr-1"
                >
                  <option value="today">Hari Ini ({formatDateIndo(todayStr)})</option>
                  <optgroup label="Pilih Periode Bulan">
                    {availableMonths.map((ym) => (
                      <option key={ym} value={ym}>
                        Bulan {formatMonthYearIndo(ym)} ({monthRecordCounts[ym] || 0} data)
                      </option>
                    ))}
                  </optgroup>
                  <option value="all">Semua Riwayat Presensi ({attendances.length} data)</option>
                </select>

                <input
                  type="month"
                  value={customMonthInput}
                  onChange={(e) => {
                    if (e.target.value) {
                      setCustomMonthInput(e.target.value);
                      setSelectedDateFilter(e.target.value);
                    }
                  }}
                  title="Pilih Bulan & Tahun Bebas"
                  className="text-xs border border-purple-200 bg-white rounded-lg px-2 py-0.5 font-bold text-purple-900 focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer"
                />
              </div>

              {/* Filter Tipe Presensi */}
              <select
                value={selectedTypeFilter}
                onChange={(e: any) => setSelectedTypeFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="ALL">Semua Presensi (Masuk & Pulang)</option>
                <option value="IN">🟢 Masuk Kerja Saja</option>
                <option value="OUT">🔴 Pulang Saja</option>
              </select>

              {/* Filter Divisi */}
              <select
                value={selectedDivisionFilter}
                onChange={(e) => setSelectedDivisionFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="ALL">Semua Divisi / Role</option>
                <option value="potong">Potong / Cutting</option>
                <option value="sablon">Sablon DTF</option>
                <option value="bordir">Bordir Komputer</option>
                <option value="jahit">Sewing / Jahit</option>
                <option value="finishing">QC & Finishing</option>
                <option value="purchasing">Purchasing & Shipping</option>
                <option value="desain">Desain Grafis</option>
                <option value="marketing">Marketing & Sales</option>
                <option value="admin">Admin & Finance</option>
                <option value="produksi">Kepala Produksi</option>
                <option value="owner">Direksi / Owner</option>
              </select>

              {/* Filter Status Telat */}
              <select
                value={selectedStatusFilter}
                onChange={(e: any) => setSelectedStatusFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="ALL">Semua Status</option>
                <option value="LATE">Hanya yang Terlambat (Kena Denda)</option>
                <option value="ON_TIME">Hanya Tepat Waktu</option>
              </select>
            </div>
          </div>

          {/* Tabel Riwayat Presensi dengan Sticky Header */}
          <div id="printable-attendance" className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
            <div className="overflow-x-auto overflow-y-auto max-h-[580px] relative scrollbar-thin">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-20 shadow-xs">
                  <tr className="sticky top-0 z-20 border-b border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-700 uppercase tracking-wider shadow-xs">
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Waktu & Tanggal</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Nama Karyawan</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Divisi & Jabatan</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-center">Tipe & Jam</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-center">Status & Keterlambatan</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-right">Denda (Rp)</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Metode & Bukti Foto</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-center">Aksi HRD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        Tidak ada data presensi yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedRecords.map((att) => {
                      const empInfo = INITIAL_OFFICIAL_EMPLOYEES.find(e => e.fullName === att.employeeName || e.id === att.employeeId);
                      return (
                        <tr key={att.id} className="hover:bg-slate-50/80 transition-colors">
                          {/* Tanggal & Waktu */}
                          <td className="p-3 font-semibold text-slate-700 whitespace-nowrap">
                            <span className="block font-bold text-slate-900">{att.time} WIB</span>
                            <span className="text-[10px] text-slate-400">{att.date}</span>
                          </td>

                          {/* Profil Karyawan */}
                          <td className="p-3">
                            <div className="flex items-center gap-2.5">
                              <div className="h-8 w-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden ring-1 ring-slate-200">
                                {empInfo?.avatar ? (
                                  <img src={empInfo.avatar} alt={att.employeeName} className="h-full w-full object-cover" />
                                ) : (
                                  att.employeeName.charAt(0)
                                )}
                              </div>
                              <div>
                                <span className="font-bold text-slate-900 block leading-tight">
                                  {att.employeeName}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {empInfo?.nik || att.employeeId || 'ID: ' + att.id}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Divisi & Jabatan */}
                          <td className="p-3 whitespace-nowrap">
                            <span className="font-semibold text-slate-800 block">{att.role}</span>
                            <span className="inline-block text-[10px] font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 uppercase">
                              {att.division || 'Workshop'}
                            </span>
                          </td>

                          {/* Tipe & Jam Presensi Realtime */}
                          <td className="p-3 text-center whitespace-nowrap">
                            <span className={`inline-block text-[9px] font-black uppercase px-2 py-0.5 rounded-full mb-0.5 ${
                              att.type === 'OUT' 
                                ? 'bg-rose-100 text-rose-800 border border-rose-300' 
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            }`}>
                              {att.type === 'OUT' ? '🔴 PULANG' : '🟢 MASUK'}
                            </span>
                            <span className="font-black text-slate-900 text-sm font-mono block">{att.time} WIB</span>
                            <span className="text-[9px] text-slate-400 block">
                              Jadwal: {att.type === 'OUT' ? '17:00' : '08:00'}
                            </span>
                          </td>

                          {/* Status & Keterlambatan */}
                          <td className="p-3 text-center whitespace-nowrap">
                            {att.type === 'OUT' ? (
                              <div className="inline-flex flex-col items-center">
                                <span className="rounded-full bg-slate-100 text-slate-800 font-bold px-2 py-0.5 text-[10px] border border-slate-300 inline-flex items-center gap-1">
                                  <CheckCircle2 className="h-3 w-3 text-slate-600" />
                                  Selesai Kerja
                                </span>
                                <button
                                  type="button"
                                  onClick={() => speakAttendanceVoice('TERIMA KASIH ATAS KERJA KERASNYA HARI INI! HATI-HATI DI JALAN, SAMPAI JUMPA BESOK!', 'ON_TIME')}
                                  className="mt-1 flex items-center gap-1 text-[9px] font-bold text-slate-600 hover:text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded cursor-pointer"
                                  title="Putar Suara Presensi Pulang"
                                >
                                  <Volume2 className="h-2.5 w-2.5" />
                                  <span>Suara Pulang</span>
                                </button>
                              </div>
                            ) : att.isLate ? (() => {
                              const penalty = calculateOfficialLatePenalty(att.time, 'IN');
                              return (
                                <div className="inline-flex flex-col items-center">
                                  <span className="rounded-full bg-rose-100 text-rose-800 font-bold px-2 py-0.5 text-[10px] border border-rose-300 flex items-center gap-1">
                                    <Clock className="h-3 w-3 text-rose-600" />
                                    {penalty.statusLabel}
                                  </span>
                                  <span className="text-[9px] text-slate-400 mt-0.5 font-medium">
                                    {penalty.description}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const evalRes = evaluateAttendance(att.time, 'IN');
                                      speakAttendanceVoice(evalRes.voiceText, evalRes.category);
                                    }}
                                    className="mt-1 flex items-center gap-1 text-[9px] font-bold text-rose-600 hover:text-rose-800 bg-rose-50 px-1.5 py-0.5 rounded cursor-pointer border border-rose-200"
                                    title="Putar Suara Teguran Keterlambatan"
                                  >
                                    <Volume2 className="h-2.5 w-2.5 text-rose-600" />
                                    <span>Suara Teguran</span>
                                  </button>
                                </div>
                              );
                            })() : (
                              <div className="inline-flex flex-col items-center">
                                <span className="rounded-full bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 text-[10px] border border-emerald-300 inline-flex items-center gap-1">
                                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                  Tepat Waktu (Bebas Denda)
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const evalRes = evaluateAttendance(att.time, 'IN');
                                    speakAttendanceVoice(evalRes.voiceText, evalRes.category);
                                  }}
                                  className="mt-1 flex items-center gap-1 text-[9px] font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 px-1.5 py-0.5 rounded cursor-pointer border border-emerald-200"
                                  title="Putar Suara Pengumuman Kehadiran"
                                >
                                  <Volume2 className="h-2.5 w-2.5 text-emerald-600" />
                                  <span>Putar Suara</span>
                                </button>
                              </div>
                            )}
                          </td>

                          {/* Nominal Denda */}
                          <td className="p-3 text-right whitespace-nowrap">
                            {att.type === 'OUT' ? (
                              <span className="font-bold text-slate-400 text-xs">
                                Rp 0 (Pulang)
                              </span>
                            ) : (() => {
                              const penalty = calculateOfficialLatePenalty(att.time, 'IN');
                              const appliedPenalty = (att.latePenalty !== undefined && att.latePenalty > 0) ? att.latePenalty : penalty.fineAmount;
                              if (appliedPenalty > 0) {
                                return (
                                  <div>
                                    <span className="font-black text-rose-600 text-sm">
                                      {formatRupiah(appliedPenalty)}
                                    </span>
                                    <span className="block text-[9px] text-slate-400 font-medium">Potong Gaji</span>
                                  </div>
                                );
                              }
                              return (
                                <span className="font-bold text-emerald-600 text-xs">
                                  Rp 0 (Bebas)
                                </span>
                              );
                            })()}
                          </td>

                          {/* Metode & Lokasi Presensi */}
                          <td className="p-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              {att.photo && (
                                <a 
                                  href={att.photo} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="h-9 w-9 rounded-lg overflow-hidden border border-slate-300 shrink-0 hover:ring-2 hover:ring-purple-500 transition-all cursor-pointer"
                                  title="Klik untuk perbesar foto vermuk"
                                >
                                  <img src={att.photo} alt="Foto Absen" className="h-full w-full object-cover" />
                                </a>
                              )}
                              <div className="space-y-0.5">
                                <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                  Vermuk Face ID
                                </span>
                                <span className="flex items-center gap-1 text-[10px] text-slate-400">
                                  <MapPin className="h-3 w-3 text-slate-400" />
                                  Workshop Ujungberung (~{att.distanceMeters || 15}m)
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Aksi HRD (Koreksi Denda) */}
                          <td className="p-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRecord(att);
                                setCustomPenalty(att.latePenalty || 0);
                                setWaiveReason('');
                              }}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors shadow-2xs"
                              title="Koreksi Denda / Bebaskan Keterlambatan"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <DataTablePagination
              currentPage={attPage}
              pageSize={attPageSize}
              totalItems={filteredRecords.length}
              onPageChange={setAttPage}
              onPageSizeChange={setAttPageSize}
              itemName="presensi"
            />

            {/* Tanda Tangan Resmi Otentikasi Laporan Presensi & Disiplin Kerja */}
            <div className="pt-6 mt-4 border-t border-slate-200 grid grid-cols-2 text-center text-xs p-4 bg-slate-50/50 rounded-b-2xl">
              <div className="space-y-12">
                <span className="text-slate-500 font-semibold block">Dibuat & Diverifikasi Oleh:</span>
                <div>
                  <p className="font-black text-slate-900 underline">{OFFICIAL_SIGNERS.HRD.name}</p>
                  <span className="text-[11px] text-slate-500 font-medium">{OFFICIAL_SIGNERS.HRD.position}</span>
                  <span className="text-[10px] text-slate-400 block">{OFFICIAL_SIGNERS.HRD.division}</span>
                </div>
              </div>

              <div className="space-y-12">
                <span className="text-slate-500 font-semibold block">Diketahui & Disetujui Oleh:</span>
                <div>
                  <p className="font-black text-slate-900 underline">{OFFICIAL_SIGNERS.CEO.name}</p>
                  <span className="text-[11px] text-slate-500 font-medium">{OFFICIAL_SIGNERS.CEO.position}</span>
                  <span className="text-[10px] text-slate-400 block">{OFFICIAL_SIGNERS.CEO.company}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REKAP AKUMULASI DENDA PER KARYAWAN (SLIP GAJI) */}
      {activeTab === 'SUMMARY_PENALTY' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-sm sm:text-base">
                  Rangkuman Akumulasi Keterlambatan Bulan {formatMonthYearIndo(statsToday.activeStatsMonth)}
                </h3>
                <p className="text-xs text-slate-500">
                  Total denda ini akan otomatis menjadi potongan resmi pada saat cetak Slip Gaji bulanan
                </p>
              </div>
              <span className="rounded-xl bg-purple-50 text-purple-700 font-bold text-xs px-3 py-1 border border-purple-200">
                Total Denda: {formatRupiah(statsToday.totalDendaBulanIni)}
              </span>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200 relative scrollbar-thin">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-20 shadow-xs">
                  <tr className="sticky top-0 z-20 border-b border-slate-200 bg-slate-100 text-slate-700 font-bold text-[11px] uppercase tracking-wider shadow-xs">
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Nama Karyawan</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3">Divisi</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-center">Total Kehadiran</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-center">Jumlah Terlambat</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-center">Total Menit Telat</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-right">Total Potongan Denda (Rp)</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-center">Status Disiplin</th>
                    <th className="sticky top-0 z-20 bg-slate-100 p-3 text-center">Aksi Slip Gaji</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedSummary.map((emp, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-bold text-slate-900">{emp.name}</td>
                      <td className="p-3 text-slate-600 capitalize">{emp.division}</td>
                      <td className="p-3 text-center font-semibold text-slate-700">{emp.totalHadir} Hari</td>
                      <td className="p-3 text-center">
                        {emp.totalTelat > 0 ? (
                          <span className="font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                            {emp.totalTelat} Kali
                          </span>
                        ) : (
                          <span className="font-semibold text-emerald-600">0 Kali</span>
                        )}
                      </td>
                      <td className="p-3 text-center font-mono font-bold text-slate-700">
                        {emp.totalMenitTelat} Menit
                      </td>
                      <td className="p-3 text-right font-black text-sm">
                        {emp.totalDenda > 0 ? (
                          <span className="text-rose-600">{formatRupiah(emp.totalDenda)}</span>
                        ) : (
                          <span className="text-emerald-600">Rp 0</span>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        {emp.totalTelat === 0 ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            Teladan (100% On-Time)
                          </span>
                        ) : emp.totalTelat <= 2 ? (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            Cukup Disiplin
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                            Perlu Pembinaan HRD
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center whitespace-nowrap">
                        {onLaunchPayslip ? (
                          <button
                            type="button"
                            onClick={() => {
                              onLaunchPayslip({
                                id: emp.employeeId || emp.name,
                                fullName: emp.name,
                                name: emp.name,
                                role: emp.role,
                                position: emp.role,
                                division: emp.division,
                                lateDeduction: emp.totalDenda,
                                lateMinutes: emp.totalMenitTelat,
                                workDays: emp.totalHadir,
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[11px] border border-purple-200 transition-colors shadow-2xs cursor-pointer"
                            title="Buka Slip Gaji Karyawan"
                          >
                            <FileText className="h-3 w-3" />
                            <span>Lihat Slip</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <DataTablePagination
              currentPage={sumPage}
              pageSize={sumPageSize}
              totalItems={employeePenaltySummary.length}
              onPageChange={setSumPage}
              onPageSizeChange={setSumPageSize}
              itemName="karyawan"
            />
          </div>
        </div>
      )}

      {/* TAB 3: ATURAN SOP, BATAS TOLERANSI 08:15 & SUARA PENGUMUMAN */}
      {activeTab === 'RULES' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
                <Megaphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-base">
                  SOP Presensi Masuk, Batas Toleransi Jam 08:15 & Sistem Denda
                </h3>
                <p className="text-xs text-slate-500">
                  Kebijakan resmi kedisiplinan workshop & otomatisasi pengumuman suara kecerdasan buatan
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Aturan 1: Toleransi 08:15 */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-900 uppercase">Tepat Waktu</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                    Bebas Denda (Rp 0)
                  </span>
                </div>
                <p className="text-xl font-black text-emerald-900 font-mono">07:45 - 08:15 WIB</p>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Karyawan yang melakukan presensi masuk dalam rentang ini dianggap hadir tepat waktu dengan batas toleransi maksimal jam <b>08:15 WIB</b>.
                </p>
                <button
                  type="button"
                  onClick={() => speakAttendanceVoice('HOREE KAMU MASUK TEPAT WAKTU, TERIMAKASIH', 'ON_TIME')}
                  className="w-full mt-2 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Uji Suara Tepat Waktu</span>
                </button>
              </div>

              {/* Aturan 2: Skema Resmi Blok 15 Menit */}
              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-rose-900 uppercase">Skema Blok 15 Menit</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300">
                    Standar Resmi
                  </span>
                </div>
                <p className="text-xl font-black text-rose-900 font-mono">&gt; 08:15 WIB</p>
                <p className="text-xs text-rose-800 leading-relaxed">
                  08:16–08:30 (<b>Rp 15rb</b>) &bull; 08:31–08:45 (<b>Rp 30rb</b>) &bull; 08:46–09:00 (<b>Rp 50rb</b>) &bull; &gt;09:00 (<b>Potong Harian Rp 70rb</b>).
                </p>
                <button
                  type="button"
                  onClick={() => speakAttendanceVoice('HAYO KAMU TERLAMBAT! JANGAN SERING SERING TERLAMBAT NANTI BOS MARAH!', 'LATE')}
                  className="w-full mt-2 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Uji Suara Teguran Bos</span>
                </button>
              </div>

              {/* Aturan 3: Datang Lebih Awal */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-900 uppercase">Sangat Rajin</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                    Apresiasi Tim
                  </span>
                </div>
                <p className="text-xl font-black text-amber-900 font-mono">&lt; 07:45 WIB</p>
                <p className="text-xs text-amber-800 leading-relaxed">
                  Karyawan teladan yang datang lebih awal sebelum jam 07:45 WIB akan mendapatkan motivasi suara apresiasi khusus.
                </p>
                <button
                  type="button"
                  onClick={() => speakAttendanceVoice('WIH KAMU RAJIN SEKALI PAGI PAGI SUDAH MASUK, MEMANG TEAM TER THEBEST, GASSKEUN!', 'EARLY')}
                  className="w-full mt-2 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-xs cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Uji Suara Tim Ter-The Best</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KOREKSI DENDA OLEH HRD */}
      {editingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-sm">Koreksi Denda Presensi Karyawan</h3>
                <p className="text-xs text-slate-500">{editingRecord.employeeName} ({editingRecord.date})</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Jam Datang Realtime:</span>
                  <span className="font-bold text-slate-900">{editingRecord.time} WIB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Keterlambatan:</span>
                  <span className="font-bold text-rose-600">{editingRecord.lateMinutes} Menit</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Denda Sistem Otomatis:</span>
                  <span className="font-bold text-slate-900">{formatRupiah(editingRecord.latePenalty || 0)}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Sesuaikan Nominal Denda (Rp):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={customPenalty}
                    onChange={(e) => setCustomPenalty(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                  <button
                    type="button"
                    onClick={() => setCustomPenalty(0)}
                    className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold border border-emerald-200 shrink-0"
                    title="Bebaskan Denda Jadi Rp 0"
                  >
                    Bebaskan Denda
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Alasan / Catatan Resmi HRD:
                </label>
                <textarea
                  value={waiveReason}
                  onChange={(e) => setWaiveReason(e.target.value)}
                  placeholder="Contoh: Diberi dispensasi karena dinas luar belanja kain ke Pasar Baru..."
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveCorrection}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
