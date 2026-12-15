'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Award, 
  AlertTriangle, 
  Clock, 
  TrendingUp, 
  Users, 
  CheckCircle2, 
  ShieldAlert, 
  Search, 
  Filter, 
  Printer, 
  Send, 
  Edit3, 
  FileText, 
  Star, 
  DollarSign, 
  X,
  AlertCircle,
  HelpCircle,
  RotateCcw
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { PayslipModal, EmployeePayrollData } from '@/components/payroll/PayslipModal';
import { getOfficialEmployees, ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';
import { calculateEmployeeCommissionForOrders } from '@/lib/hppService';
import { calculateDesignerBonus } from '@/lib/designBonusService';
import { calculatePurchasingBonusSummary } from '@/lib/pressBonusService';
import { MockOrder } from '@/lib/mockData';
import { calculateOfficialLatePenalty } from '@/lib/attendancePenaltyHelper';
import { 
  OfficialWarningLetterModal, 
  WarningLevel, 
  WarningLetterEmployeeData 
} from './OfficialWarningLetterModal';

export interface EmployeeKpiRecord {
  id: string;
  name: string;
  role: string;
  phone: string;
  baseSalary: number;
  workDays: number;
  overtimeHours: number;
  cashbon: number;
  kpiScore: number; // 0 - 100
  sopComplianceScore: number; // 0 - 100
  qualityScore: number; // 0 - 100
  lateMinutes: number; // Total menit keterlambatan
  lateCount?: number; // Frekuensi keterlambatan
  lateDeduction?: number; // Total potongan denda rupiah
  alphaDays: number; // Hari tanpa keterangan
  izinDays?: number;
  sickWithoutCertDays: number; // Sakit tanpa surat dokter
  disciplinaryStatus: 'NORMAL' | 'TEGURAN_LISAN' | 'SP1' | 'SP2' | 'SP3';
  isModelEmployee: boolean; // Karyawan Teladan
  evaluatorNotes: string;
  updatedAt: string;
  hasCustomEvaluation?: boolean; // Penilaian manual HRD
}

interface HrdKpiDashboardViewProps {
  currentRole: UserRole;
  onLaunchPayslip?: (empData: EmployeePayrollData) => void;
  orders?: MockOrder[];
  transactions?: any[];
  recentAttendances?: any[];
  overtimeRequests?: any[];
  kasbonRequests?: any[];
  reimburseRequests?: any[];
}

export const HrdKpiDashboardView: React.FC<HrdKpiDashboardViewProps> = ({ 
  currentRole, 
  onLaunchPayslip,
  orders = [],
  transactions = [],
  recentAttendances = [],
  overtimeRequests = [],
  kasbonRequests = [],
  reimburseRequests = []
}) => {
  // Modal Evaluasi KPI Manual
  const [editingEmp, setEditingEmp] = useState<EmployeeKpiRecord | null>(null);
  const [editKpiScore, setEditKpiScore] = useState(90);
  const [editSopScore, setEditSopScore] = useState(90);
  const [editLateMinutes, setEditLateMinutes] = useState(0);
  const [editAlphaDays, setEditAlphaDays] = useState(0);
  const [editSickWithoutCert, setEditSickWithoutCert] = useState(0);
  const [editDisciplinary, setEditDisciplinary] = useState<EmployeeKpiRecord['disciplinaryStatus']>('NORMAL');
  const [editNotes, setEditNotes] = useState('');

  // Modal Surat Peringatan (SP 1, SP 2, SP 3)
  const [spModalEmp, setSpModalEmp] = useState<WarningLetterEmployeeData | null>(null);
  const [spModalLevel, setSpModalLevel] = useState<WarningLevel>('SP1');

  // Modal Payslip
  const [selectedPayslipEmp, setSelectedPayslipEmp] = useState<EmployeePayrollData | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterPredicate, setFilterPredicate] = useState<'all' | 'model' | 'discipline' | 'warning'>('all');

  // Helper Pencocokan Nama / ID Karyawan
  const isMatch = (targetId?: string, targetName?: string, empId?: string, empName?: string): boolean => {
    if (targetId && empId && targetId.trim().toLowerCase() === empId.trim().toLowerCase()) return true;
    if (!targetName || !empName) return false;
    const n1 = targetName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const n2 = empName.toLowerCase().replace(/[^a-z0-9]/g, '');
    return n1 === n2 || n1.includes(n2) || n2.includes(n1);
  };

  // Kalkulasi Denda Terlambat: Skema Resmi Blok 15 Menit (5rb, 10rb, 20rb, 35rb)
  const calculateLateDeduction = (minutes: number, directPenalty?: number): number => {
    if (directPenalty !== undefined && directPenalty > 0) return directPenalty;
    if (!minutes || minutes <= 15) return 0;
    if (minutes <= 30) return 5000;
    if (minutes <= 45) return 10000;
    if (minutes <= 60) return 20000;
    return 35000;
  };

  // Kalkulasi Bonus KPI Karyawan Teladan:
  // Skor >= 95: Rp 350.000
  // Skor >= 90: Rp 200.000
  // Skor >= 80: Rp 50.000
  const calculateKpiBonus = (score: number, isModel: boolean): number => {
    if (score <= 0) return 0;
    if (score >= 95 || isModel) return 350000;
    if (score >= 90) return 200000;
    if (score >= 80) return 50000;
    return 0;
  };

  // Periode Bulan KPI Terpilih (Default: Bulan Berjalan)
  const [kpiSelectedMonth, setKpiSelectedMonth] = useState<string>(() => {
    const now = new Date();
    const offset = 7 * 60; // UTC+7
    const local = new Date(now.getTime() + (offset + now.getTimezoneOffset()) * 60000);
    return local.toISOString().slice(0, 7);
  });
  const [attendanceRefreshTick, setAttendanceRefreshTick] = useState<number>(0);

  // Listener untuk reaktif terhadap update denda/koreksi HRD dari menu riwayat presensi
  useEffect(() => {
    const handleAttUpdate = () => {
      setAttendanceRefreshTick((t) => t + 1);
    };
    window.addEventListener('armey_attendance_updated', handleAttUpdate);
    window.addEventListener('storage', handleAttUpdate);
    return () => {
      window.removeEventListener('armey_attendance_updated', handleAttUpdate);
      window.removeEventListener('storage', handleAttUpdate);
    };
  }, []);

  // State daftar evaluasi KPI karyawan
  const [employees, setEmployees] = useState<EmployeeKpiRecord[]>([]);

  // Sinkronisasi data presensi, lembur, kasbon, reimburse, komisi SPK & evaluasi KPI
  useEffect(() => {
    const officialList = getOfficialEmployees();
    const currentYearMonth = kpiSelectedMonth;

    // Ambil list absensi dari props atau localStorage
    let attendancesList: any[] = recentAttendances;
    if (!attendancesList || attendancesList.length === 0) {
      if (typeof window !== 'undefined') {
        try {
          const s = localStorage.getItem('armey_recent_attendances') || localStorage.getItem('armey_attendance_history');
          if (s) attendancesList = JSON.parse(s);
        } catch {}
      }
    }
    if (!Array.isArray(attendancesList)) attendancesList = [];

    // Jika bulan berjalan tidak memiliki data riil tetapi bulan lain memiliki data, switch otomatis ke bulan terbaru berdata
    if (attendancesList.length > 0) {
      const dates = attendancesList.map((a: any) => a.date).filter(Boolean);
      const months = Array.from(new Set(dates.map((d: string) => d.slice(0, 7)))).sort().reverse();
      const countCurrent = dates.filter((d: string) => d.startsWith(currentYearMonth)).length;
      if (countCurrent === 0 && months.length > 0 && months[0] !== currentYearMonth) {
        setKpiSelectedMonth(months[0]);
        return;
      }
    }

    // Ambil list lembur
    let otList: any[] = overtimeRequests;
    if (!otList || otList.length === 0) {
      if (typeof window !== 'undefined') {
        try {
          const s = localStorage.getItem('armey_overtime_requests');
          if (s) otList = JSON.parse(s);
        } catch {}
      }
    }
    if (!Array.isArray(otList)) otList = [];

    // Ambil list kasbon
    let ksbList: any[] = kasbonRequests;
    if (!ksbList || ksbList.length === 0) {
      if (typeof window !== 'undefined') {
        try {
          const s = localStorage.getItem('armey_kasbon_requests');
          if (s) ksbList = JSON.parse(s);
        } catch {}
      }
    }
    if (!Array.isArray(ksbList)) ksbList = [];

    // Ambil list reimburse
    let rmbList: any[] = reimburseRequests;
    if (!rmbList || rmbList.length === 0) {
      if (typeof window !== 'undefined') {
        try {
          const s = localStorage.getItem('armey_reimburse_requests');
          if (s) rmbList = JSON.parse(s);
        } catch {}
      }
    }
    if (!Array.isArray(rmbList)) rmbList = [];

    // Ambil riwayat evaluasi manual yang disimpan sebelumnya
    const savedCustomEvaluations = new Map<string, any>();
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_hrd_employee_kpi_v2');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            parsed.forEach((e: any) => {
              if (e && e.id) savedCustomEvaluations.set(e.id, e);
            });
          }
        }
      } catch {}
    }

    const synchronizedEmployees: EmployeeKpiRecord[] = officialList.map((emp) => {
      // 1. Filter absensi untuk bulan berjalan
      const empAtts = attendancesList.filter((att: any) => {
        if (!isMatch(att.employeeId, att.employeeName, emp.id, emp.fullName)) return false;
        const d = String(att.date || '');
        return !d || d.startsWith(currentYearMonth);
      });

      // 2. Kelompokkan per tanggal unik untuk menghitung keterlambatan hanya pada check-in pertama
      const attendancesByDate = new Map<string, any[]>();
      empAtts.forEach((att: any) => {
        const dt = att.date || 'default';
        if (!attendancesByDate.has(dt)) attendancesByDate.set(dt, []);
        attendancesByDate.get(dt)!.push(att);
      });

      let lateMinutes = 0;
      let lateCount = 0;
      let lateDeduction = 0;

      attendancesByDate.forEach((dayAtts) => {
        const inAtt = dayAtts.find((a: any) => a.type === 'IN') || dayAtts[0];
        if (inAtt && inAtt.type !== 'OUT') {
          const directPenalty = typeof inAtt.latePenalty === 'number' ? inAtt.latePenalty : undefined;
          const directMinutes = typeof inAtt.lateMinutes === 'number' ? inAtt.lateMinutes : undefined;

          if (directPenalty !== undefined) {
            const isLate = inAtt.isLate ?? (directPenalty > 0 || (directMinutes && directMinutes > 0));
            if (isLate) {
              lateMinutes += (directMinutes !== undefined ? directMinutes : (inAtt.time ? calculateOfficialLatePenalty(inAtt.time, 'IN').lateMinutes : 0));
              lateDeduction += directPenalty;
              lateCount++;
            }
          } else {
            const res = calculateOfficialLatePenalty(inAtt.time || '08:00', 'IN');
            if (res.isLate) {
              lateMinutes += res.lateMinutes;
              lateDeduction += res.fineAmount;
              lateCount++;
            }
          }
        }
      });

      const workDays = attendancesByDate.size || empAtts.filter((att: any) => att.type !== 'OUT').length;
      const alphaDays = empAtts.filter((att: any) => att.status === 'ALFA').length;
      const izinDays = empAtts.filter((att: any) => att.status === 'IZIN').length;
      const sickWithoutCertDays = empAtts.filter((att: any) => att.status === 'SAKIT_TANPA_SKD').length;

      // 3. Hitung lembur disetujui bulan berjalan
      const empApprovedOvertimes = otList.filter((r: any) => {
        if (!['APPROVED', 'VERIFIED', 'DISBURSED'].includes(r.status)) return false;
        if (!isMatch(r.employeeId, r.employeeName, emp.id, emp.fullName)) return false;
        const rDate = String(r.date || r.createdAt || '');
        return !rDate || rDate.startsWith(currentYearMonth);
      });
      const overtimeHours = Number(
        empApprovedOvertimes.reduce((s: number, r: any) => s + (Number(r.totalHours) || 0), 0).toFixed(1)
      );

      // 4. Hitung kasbon
      const approvedKasbon = ksbList.filter((k: any) => {
        if (!['APPROVED', 'VERIFIED'].includes(k.status)) return false;
        return isMatch(k.employeeId, k.employeeName, emp.id, emp.fullName);
      });
      const kasbonAmount = approvedKasbon.reduce((s: number, k: any) => {
        const rem = Number(k.remainingBalance !== undefined ? k.remainingBalance : k.amount);
        return s + (isNaN(rem) ? 0 : rem);
      }, 0);

      // 5. Komisi dan bonus pesanan SPK
      const comm = calculateEmployeeCommissionForOrders(emp.fullName, orders, transactions, 'THIS_MONTH');
      const isDesigner = (emp.position && emp.position.toLowerCase().includes('desain')) || emp.fullName === 'Fariz Arsy';
      const designerBonus = isDesigner ? calculateDesignerBonus(orders, emp.fullName, 'THIS_MONTH') : null;
      const isPurchasing = (emp.position && emp.position.toLowerCase().includes('purchasing')) || emp.fullName === 'Faisal Akbar' || emp.division === 'purchasing';
      const purchasingBonus = isPurchasing ? calculatePurchasingBonusSummary(emp.fullName, 'THIS_MONTH') : null;

      // 6. Cek apakah ada penilaian manual HRD
      const custom = savedCustomEvaluations.get(emp.id);

      if (custom && custom.hasCustomEvaluation) {
        // Gunakan nilai yang disimpan HRD, namun perbarui data presensi/kasbon/lembur riil
        return {
          id: emp.id,
          name: emp.fullName,
          role: emp.position || emp.division,
          phone: emp.phone,
          baseSalary: emp.baseSalary,
          workDays: workDays,
          overtimeHours: overtimeHours,
          cashbon: kasbonAmount,
          kpiScore: custom.kpiScore ?? 0,
          sopComplianceScore: custom.sopComplianceScore ?? 0,
          qualityScore: custom.qualityScore ?? 0,
          lateMinutes: lateMinutes,
          lateCount: lateCount,
          lateDeduction: lateDeduction,
          alphaDays: alphaDays,
          izinDays: izinDays,
          sickWithoutCertDays: sickWithoutCertDays,
          disciplinaryStatus: custom.disciplinaryStatus || 'NORMAL',
          isModelEmployee: !!custom.isModelEmployee,
          evaluatorNotes: custom.evaluatorNotes || 'Evaluasi manual HRD.',
          updatedAt: custom.updatedAt || new Date().toISOString().split('T')[0],
          hasCustomEvaluation: true,
        };
      }

      // 7. Hitung Skor KPI, Kepatuhan SOP, dan Status Disiplin Otomatis jika belum dievaluasi manual
      let autoSop = 100;
      let autoKpi = 0;
      let autoStatus: EmployeeKpiRecord['disciplinaryStatus'] = 'NORMAL';
      let isModel = false;
      let evaluatorNotes = 'Menunggu absensi masuk / belum dievaluasi.';

      if (workDays > 0) {
        // Kepatuhan SOP: berkurang jika telat atau alpa
        autoSop = Math.max(0, Math.min(100, Math.round(100 - (lateCount * 3) - (alphaDays * 20) - (sickWithoutCertDays * 10))));

        // Skor Ketepatan Waktu & Kehadiran
        const punctualityScore = Math.max(0, Math.min(100, 100 - (lateCount * 3) - Math.floor(lateMinutes / 30) * 2));
        const attendanceScore = Math.max(0, Math.min(100, 100 - (alphaDays * 25) - (izinDays * 5) - (sickWithoutCertDays * 10)));

        // Bonus dorongan performa operasional
        let perfBonus = 0;
        if (comm && comm.paidCount > 0) perfBonus += Math.min(10, comm.paidCount * 2);
        if (designerBonus && designerBonus.totalAccCount > 0) perfBonus += Math.min(10, designerBonus.totalAccCount);
        if (purchasingBonus && purchasingBonus.totalApprovedPcs > 0) perfBonus += 5;
        if (workDays >= 20) perfBonus += 5;

        autoKpi = Math.max(0, Math.min(100, Math.round((autoSop * 0.4) + (punctualityScore * 0.3) + (attendanceScore * 0.2) + perfBonus)));

        // Penetapan Status Disiplin Otomatis
        if (alphaDays >= 3 || lateCount >= 8) {
          autoStatus = 'SP3';
        } else if (alphaDays >= 2 || lateCount >= 5) {
          autoStatus = 'SP2';
        } else if (alphaDays >= 1 || lateCount >= 3 || lateMinutes >= 120) {
          autoStatus = 'SP1';
        } else if (lateCount >= 1 || lateMinutes > 0) {
          autoStatus = 'TEGURAN_LISAN';
        } else {
          autoStatus = 'NORMAL';
        }

        // Karyawan Teladan: Skor >= 90, keterlambatan minim (<= 30m), tanpa alpa, kehadiran tinggi
        isModel = autoKpi >= 90 && lateMinutes <= 30 && alphaDays === 0 && autoStatus === 'NORMAL' && workDays >= 15;
        
        evaluatorNotes = `Tersinkron otomatis: ${workDays} hari hadir, ${lateCount > 0 ? `${lateCount}x terlambat (${lateMinutes}m)` : 'disiplin tepat waktu'}, ${alphaDays > 0 ? `${alphaDays} alpa` : 'tanpa alpa'}.`;
      }

      return {
        id: emp.id,
        name: emp.fullName,
        role: emp.position || emp.division,
        phone: emp.phone,
        baseSalary: emp.baseSalary,
        workDays: workDays,
        overtimeHours: overtimeHours,
        cashbon: kasbonAmount,
        kpiScore: autoKpi,
        sopComplianceScore: autoSop,
        qualityScore: 90,
        lateMinutes: lateMinutes,
        lateCount: lateCount,
        lateDeduction: lateDeduction,
        alphaDays: alphaDays,
        izinDays: izinDays,
        sickWithoutCertDays: sickWithoutCertDays,
        disciplinaryStatus: autoStatus,
        isModelEmployee: isModel,
        evaluatorNotes: evaluatorNotes,
        updatedAt: new Date().toISOString().split('T')[0],
        hasCustomEvaluation: false,
      };
    });

    setEmployees(synchronizedEmployees);
  }, [kpiSelectedMonth, attendanceRefreshTick, recentAttendances, overtimeRequests, kasbonRequests, reimburseRequests, orders, transactions]);

  // Simpan data ke localStorage
  const saveEmployees = (data: EmployeeKpiRecord[]) => {
    setEmployees(data);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_hrd_employee_kpi_v2', JSON.stringify(data));
      } catch (err) {
        console.warn('Gagal simpan KPI:', err);
      }
    }
  };

  // Ringkasan Statistik HRD
  const stats = useMemo(() => {
    const total = employees.length;
    const evaluatedList = employees.filter((e) => e.workDays > 0 || e.kpiScore > 0);
    const modelEmployees = evaluatedList.filter((e) => e.isModelEmployee || e.kpiScore >= 90).length;
    const totalLateDeductions = employees.reduce((acc, e) => acc + (e.lateDeduction || calculateLateDeduction(e.lateMinutes)), 0);
    const employeesWithLate = employees.filter((e) => e.lateMinutes > 0).length;
    const warningEmployees = evaluatedList.filter((e) => e.disciplinaryStatus !== 'NORMAL' || e.kpiScore < 75).length;
    const avgSop = evaluatedList.length > 0
      ? (evaluatedList.reduce((acc, e) => acc + e.sopComplianceScore, 0) / evaluatedList.length).toFixed(1) + '%'
      : '0.0%';

    return { total, modelEmployees, totalLateDeductions, employeesWithLate, warningEmployees, avgSop, evaluatedCount: evaluatedList.length };
  }, [employees]);

  // Filter Karyawan
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match = emp.name.toLowerCase().includes(q) || emp.role.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (filterPredicate === 'model') return emp.isModelEmployee || emp.kpiScore >= 90;
      if (filterPredicate === 'discipline') return emp.lateMinutes > 0 || emp.alphaDays > 0;
      if (filterPredicate === 'warning') return emp.disciplinaryStatus !== 'NORMAL' || emp.kpiScore < 75;

      return true;
    });
  }, [employees, searchQuery, filterPredicate]);

  const handleOpenEdit = (emp: EmployeeKpiRecord) => {
    setEditingEmp(emp);
    setEditKpiScore(emp.kpiScore || 85);
    setEditSopScore(emp.sopComplianceScore || 90);
    setEditLateMinutes(emp.lateMinutes);
    setEditAlphaDays(emp.alphaDays);
    setEditSickWithoutCert(emp.sickWithoutCertDays);
    setEditDisciplinary(emp.disciplinaryStatus);
    setEditNotes(emp.evaluatorNotes);
  };

  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmp) return;

    const isModel = editKpiScore >= 90 && editDisciplinary === 'NORMAL' && editLateMinutes <= 30 && editAlphaDays === 0;

    const updated = employees.map((emp) => {
      if (emp.id === editingEmp.id) {
        return {
          ...emp,
          kpiScore: editKpiScore,
          sopComplianceScore: editSopScore,
          lateMinutes: editLateMinutes,
          alphaDays: editAlphaDays,
          sickWithoutCertDays: editSickWithoutCert,
          disciplinaryStatus: editDisciplinary,
          isModelEmployee: isModel,
          evaluatorNotes: editNotes,
          updatedAt: new Date().toISOString().split('T')[0],
          hasCustomEvaluation: true,
        };
      }
      return emp;
    });

    saveEmployees(updated);
    setEditingEmp(null);
  };

  // Buka Modal Penerbitan Surat Peringatan (SP 1, SP 2, SP 3)
  const handleOpenWarningLetter = (emp: EmployeeKpiRecord, forcedLevel?: WarningLevel) => {
    const level: WarningLevel = forcedLevel || (
      emp.disciplinaryStatus === 'SP3' ? 'SP3' : emp.disciplinaryStatus === 'SP2' ? 'SP2' : 'SP1'
    );
    setSpModalLevel(level);
    setSpModalEmp({
      id: emp.id,
      name: emp.name,
      role: emp.role,
      phone: emp.phone,
      lateMinutes: emp.lateMinutes,
      lateCount: emp.lateCount || (emp.lateMinutes > 0 ? 1 : 0),
      alphaDays: emp.alphaDays,
      sickWithoutCertDays: emp.sickWithoutCertDays,
      notes: emp.evaluatorNotes,
    });
  };

  const handleSaveSpStatus = (newStatus: WarningLevel) => {
    if (!spModalEmp) return;
    const updated = employees.map((emp) => {
      if (emp.id === spModalEmp.id) {
        return {
          ...emp,
          disciplinaryStatus: newStatus as any,
          isModelEmployee: false,
          evaluatorNotes: `Diterbitkan Surat Peringatan (${newStatus}) periode ${new Date().toLocaleDateString('id-ID')}.`,
          updatedAt: new Date().toISOString().split('T')[0],
          hasCustomEvaluation: true,
        };
      }
      return emp;
    });
    saveEmployees(updated);
  };

  // Buka Slip Gaji dengan Denda Terlambat & Bonus KPI Terkini
  const handleOpenPayslip = (emp: EmployeeKpiRecord) => {
    const lateDeduction = emp.lateDeduction !== undefined ? emp.lateDeduction : calculateLateDeduction(emp.lateMinutes);
    const kpiBonus = calculateKpiBonus(emp.kpiScore, emp.isModelEmployee);

    // Hitung akumulasi komisi penjualan marketing dari pesanan SPK bulan berjalan
    const comm = calculateEmployeeCommissionForOrders(
      emp.name,
      orders,
      transactions,
      'THIS_MONTH'
    );

    // Hitung bonus desain untuk role desain (Fariz Arsy)
    const isDesigner = (emp.role && emp.role.toLowerCase().includes('desain')) || emp.name === 'Fariz Arsy';
    const designerBonus = isDesigner ? calculateDesignerBonus(orders, emp.name, 'THIS_MONTH') : null;

    // Hitung bonus press kaos/totebag/syal untuk role purchasing (Faisal Akbar)
    const isPurchasing = (emp.role && emp.role.toLowerCase().includes('purchasing')) || emp.name === 'Faisal Akbar' || (emp as any).division === 'purchasing';
    const purchasingBonus = isPurchasing ? calculatePurchasingBonusSummary(emp.name, 'THIS_MONTH') : null;

    let overtimeHours = emp.overtimeHours || 0;
    let overtimePay = 0;
    let kasbonAmount = emp.cashbon || 0;
    let reimburseAmount = 0;

    const thisMonth = kpiSelectedMonth;

    // Ambil reimburse yang BELUM dicairkan (semua pengajuan yang belum dicairkan terpisah: status !== 'DISBURSED' dan !== 'REJECTED')
    const approvedRmb = (reimburseRequests || []).filter((rmb: any) => {
      if (rmb.status === 'DISBURSED' || rmb.status === 'REJECTED') return false;
      if (!isMatch(rmb.employeeId, rmb.employeeName, emp.id, emp.name)) return false;
      const rDate = String(rmb.date || rmb.createdAt || '');
      return !rDate || rDate.startsWith(thisMonth);
    });
    reimburseAmount = approvedRmb.reduce((s: number, r: any) => s + (Number(r.amount) || 0), 0);

    // Reimbursement yang SUDAH dicairkan / ditransfer sebelumnya (tidak masuk take home pay slip gaji)
    const disbursedRmb = (reimburseRequests || []).filter((rmb: any) => {
      if (rmb.status !== 'DISBURSED') return false;
      if (!isMatch(rmb.employeeId, rmb.employeeName, emp.id, emp.name)) return false;
      const rDate = String(rmb.date || rmb.createdAt || '');
      return !rDate || rDate.startsWith(thisMonth);
    });
    const reimburseDisbursedAmount = disbursedRmb.reduce((s: number, r: any) => s + (Number(r.amount) || 0), 0);

    // Overtime pay
    const approvedOt = (overtimeRequests || []).filter((r: any) => {
      if (!['APPROVED', 'VERIFIED', 'DISBURSED'].includes(r.status)) return false;
      if (!isMatch(r.employeeId, r.employeeName, emp.id, emp.name)) return false;
      const rDate = String(r.date || r.createdAt || '');
      return !rDate || rDate.startsWith(thisMonth);
    });
    overtimePay = approvedOt.reduce((s: number, r: any) => {
      const est = Number(r.totalEstimatedPay);
      if (!isNaN(est) && est > 0) return s + est;
      const hrs = Number(r.totalHours) || 0;
      const rate = Number(r.ratePerHour) || 15000;
      return s + (hrs * rate);
    }, 0);

    const officialList = getOfficialEmployees();
    const officialEmp = officialList.find((o) => o.id === emp.id || o.fullName === emp.name);

    const isPerfectAttendance = emp.workDays > 0 && emp.lateMinutes === 0 && lateDeduction === 0 && (emp.alphaDays || 0) === 0 && (emp.izinDays || 0) === 0;
    const disciplineReward = isPerfectAttendance ? 100000 : 0;

    const payrollData: EmployeePayrollData = {
      id: emp.id,
      name: emp.name,
      role: emp.role,
      phone: emp.phone || officialEmp?.phone || '',
      address: (emp as any).address || officialEmp?.address || '',
      nik: (emp as any).nik || officialEmp?.nik || '',
      bankName: (emp as any).bankName || officialEmp?.bankName || 'BCA',
      bankAccount: (emp as any).bankAccount || officialEmp?.bankAccount || '',
      bankHolder: (emp as any).bankHolder || officialEmp?.bankHolder || emp.name,
      contractDuration: (emp as any).contractDuration || officialEmp?.contractDuration || '',
      baseSalary: emp.baseSalary,
      workDays: emp.workDays,
      overtimeHours: overtimeHours,
      overtimePay: overtimePay,
      reimburseAmount: reimburseAmount,
      reimburseDisbursedAmount: reimburseDisbursedAmount,
      commissionAmount: comm.paidCommission,
      commissionPendingAmount: comm.pendingCommission,
      commissionPaidCount: comm.paidCount,
      commissionPendingCount: comm.pendingCount,
      designBonusAmount: designerBonus ? designerBonus.totalBonus : 0,
      designApprovedCount: designerBonus ? designerBonus.totalAccCount : 0,
      pressBonusAmount: purchasingBonus ? purchasingBonus.grandTotalApproved : 0,
      pressPcsCount: purchasingBonus ? purchasingBonus.totalApprovedPcs : 0,
      disciplineReward: disciplineReward,
      cashbon: kasbonAmount,
      lateMinutes: emp.lateMinutes,
      lateDeduction: lateDeduction,
      alphaDays: emp.alphaDays || 0,
      izinDays: emp.izinDays || 0,
      sickWithoutCertDays: emp.sickWithoutCertDays || 0,
      kpiScore: emp.kpiScore,
      kpiBonus: kpiBonus,
      notes: emp.evaluatorNotes,
    };

    if (onLaunchPayslip) {
      onLaunchPayslip(payrollData);
    } else {
      setSelectedPayslipEmp(payrollData);
    }
  };

  // Kirim WhatsApp Rapor KPI
  const handleSendKpiWhatsApp = (emp: EmployeeKpiRecord) => {
    const lateDeduction = emp.lateDeduction !== undefined ? emp.lateDeduction : calculateLateDeduction(emp.lateMinutes);
    const kpiBonus = calculateKpiBonus(emp.kpiScore, emp.isModelEmployee);

    const msg = `Halo Kak *${emp.name}* (${emp.role}) 👋\n\nBerikut ringkasan *EVALUASI KPI & KEDISIPLINAN WORKSHOP AL HIJAZ GARMENT*:\n\n⭐ *Skor KPI Total*: *${emp.kpiScore}/100* (${emp.isModelEmployee ? '🏆 Karyawan Teladan' : 'Standar Kinerja Baik'})\n📋 *Kepatuhan SOP*: ${emp.sopComplianceScore}%\n\n⏱️ *Catatan Kehadiran*:\n• Kehadiran: ${emp.workDays} Hari Masuk\n• Menit Keterlambatan: ${emp.lateMinutes} menit\n• Denda Keterlambatan (SOP Rp 10rb/30m): ${lateDeduction > 0 ? `-${formatRupiah(lateDeduction)} (Memotong slip gaji)` : 'Rp 0 (Tepat Waktu ✓)'}\n• Alpa / Sakit Tanpa Surat: ${emp.alphaDays + emp.sickWithoutCertDays} hari\n\n🎁 *Bonus Prestasi KPI*: *+${formatRupiah(kpiBonus)}*\n💬 *Catatan Evaluasi*: "${emp.evaluatorNotes}"\n\nTerima kasih atas kontribusi terbaiknya untuk kemajuan AL HIJAZ GARMENT! Tetap semangat & jaga kedisiplinan! ✨`;
    const waUrl = createWhatsAppDirectLink(emp.phone, msg);
    window.open(waUrl, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header Dashboard KPI */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-3xl text-white shadow-xl border border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Manajemen Sumber Daya Manusia & SOP Pabrik
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight flex items-center gap-2.5">
            <Award className="h-7 w-7 text-amber-400" />
            <span>Penilaian KPI & Kedisiplinan Karyawan HRD</span>
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Sistem evaluasi kinerja berkala berbasis SOP konveksi, pemberian bonus karyawan teladan, kalkulasi denda keterlambatan (<b>Skema Resmi Blok 15 Menit</b>), dan penerbitan Surat Peringatan (<b>SP 1, SP 2, SP 3</b>) resmi format hukum ketenagakerjaan.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-right">
            <span className="text-[10px] font-bold text-amber-300 block uppercase">
              Skema Resmi Blok 15 Menit:
            </span>
            <span className="text-sm font-black text-amber-400">
              08:16–08:30 (15rb) &bull; 08:31–08:45 (30rb)
            </span>
            <span className="text-[9px] text-slate-400 block mt-0.5">
              08:46–09:00 (50rb) &bull; &gt;09:00 (Potong Harian 70rb)
            </span>
          </div>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Karyawan Teladan / Terbaik
          </span>
          <p className="text-2xl font-black text-amber-500 mt-1 flex items-center gap-1.5">
            <span>{stats.modelEmployees}</span>
            <span className="text-sm text-slate-400 font-bold">/ {stats.total} Orang</span>
          </p>
          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md mt-1 inline-block">
            ★ Berhak Bonus KPI
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Total Denda Terlambat
          </span>
          <p className="text-2xl font-black text-rose-600 mt-1">
            {formatRupiah(stats.totalLateDeductions)}
          </p>
          <span className="text-[10px] font-bold text-rose-800 bg-rose-50 px-2 py-0.5 rounded-md mt-1 inline-block">
            {stats.employeesWithLate} Karyawan Terpotong
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Rata-rata Skor Kepatuhan SOP
          </span>
          <p className="text-2xl font-black text-indigo-900 mt-1">
            {stats.avgSop}
          </p>
          <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md mt-1 inline-block">
            {stats.evaluatedCount > 0 ? `${stats.evaluatedCount} Karyawan Aktif/Dinilai` : 'Belum Ada Penilaian'}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Status Pembinaan / Sanksi
          </span>
          <p className="text-2xl font-black text-amber-600 mt-1">
            {stats.warningEmployees} Orang
          </p>
          <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md mt-1 inline-block">
            Evaluasi Intensif HRD
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          {/* Filter Bulan KPI */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
            <span className="text-xs font-bold text-slate-700">Periode KPI:</span>
            <input
              type="month"
              value={kpiSelectedMonth}
              onChange={(e) => {
                if (e.target.value) setKpiSelectedMonth(e.target.value);
              }}
              className="text-xs border border-indigo-200 bg-white rounded-lg px-2 py-0.5 font-bold text-indigo-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setKpiSelectedMonth(new Date().toISOString().slice(0, 7))}
              className={`text-xs font-bold px-2 py-0.5 rounded-lg border transition-colors cursor-pointer ${
                kpiSelectedMonth === new Date().toISOString().slice(0, 7)
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              Bulan Ini
            </button>
          </div>

          <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" /> Filter:
          </span>
          {[
            { key: 'all', label: 'Semua Karyawan' },
            { key: 'model', label: '🏆 Karyawan Teladan' },
            { key: 'discipline', label: '⏱️ Ada Keterlambatan' },
            { key: 'warning', label: '⚠️ Dalam Pembinaan / SP' },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilterPredicate(f.key as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterPredicate === f.key
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama karyawan atau divisi..."
            className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
          />
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2 pointer-events-none" />
        </div>
      </div>

      {/* Tabel Karyawan & KPI */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-black uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Karyawan & Divisi</th>
                <th className="py-3.5 px-4 text-center">Kehadiran</th>
                <th className="py-3.5 px-4 text-center">Skor KPI</th>
                <th className="py-3.5 px-4 text-center">Predikat</th>
                <th className="py-3.5 px-4 text-center">Keterlambatan (Denda)</th>
                <th className="py-3.5 px-4 text-center">Alpa / Izin</th>
                <th className="py-3.5 px-4 text-right">Bonus KPI</th>
                <th className="py-3.5 px-4 text-center">Aksi Manajemen & SP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredEmployees.map((emp) => {
                const lateDeduction = emp.lateDeduction !== undefined ? emp.lateDeduction : calculateLateDeduction(emp.lateMinutes);
                const kpiBonus = calculateKpiBonus(emp.kpiScore, emp.isModelEmployee);
                const isModel = emp.isModelEmployee || emp.kpiScore >= 90;

                return (
                  <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Nama & Role */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 border border-indigo-100 text-sm font-black text-indigo-700">
                          {emp.name.charAt(0)}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block text-xs">
                            {emp.name}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium">
                            {emp.role} &bull; {emp.phone}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Kehadiran Hari Masuk */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono text-xs font-bold text-slate-800">
                        {emp.workDays} Hari
                      </span>
                    </td>

                    {/* Skor KPI */}
                    <td className="py-3.5 px-4 text-center">
                      {emp.workDays > 0 || emp.kpiScore > 0 ? (
                        <>
                          <span className="font-black text-sm text-slate-900 block">
                            {emp.kpiScore}/100
                          </span>
                          <span className="text-[10px] text-slate-400">
                            SOP: {emp.sopComplianceScore}%
                          </span>
                        </>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-400 italic">
                          Belum Dinilai
                        </span>
                      )}
                    </td>

                    {/* Predikat Kinerja */}
                    <td className="py-3.5 px-4 text-center">
                      {emp.workDays === 0 && emp.kpiScore === 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-500 px-2.5 py-0.5 text-[10px] font-medium border border-slate-200">
                          <span>Menunggu Absensi</span>
                        </span>
                      ) : isModel ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500/20 to-yellow-500/20 text-amber-800 border border-amber-400/50 px-2.5 py-0.5 text-[10px] font-black">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          <span>Karyawan Teladan</span>
                        </span>
                      ) : emp.disciplinaryStatus === 'SP3' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-900 border border-rose-300 px-2.5 py-0.5 text-[10px] font-black">
                          <ShieldAlert className="h-3 w-3 text-rose-600" />
                          <span>SP 3 (Terakhir)</span>
                        </span>
                      ) : emp.disciplinaryStatus === 'SP2' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 text-orange-900 border border-orange-300 px-2.5 py-0.5 text-[10px] font-bold">
                          <AlertTriangle className="h-3 w-3 text-orange-600" />
                          <span>SP 2 (Sedang)</span>
                        </span>
                      ) : emp.disciplinaryStatus === 'SP1' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold">
                          <AlertTriangle className="h-3 w-3 text-amber-600" />
                          <span>SP 1 (Peringatan)</span>
                        </span>
                      ) : emp.disciplinaryStatus === 'TEGURAN_LISAN' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 text-[10px] font-semibold">
                          <span>Teguran Lisan</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 text-[10px] font-bold">
                          <span>Standar Baik</span>
                        </span>
                      )}
                    </td>

                    {/* Menit Terlambat & Denda */}
                    <td className="py-3.5 px-4 text-center">
                      {emp.lateMinutes > 0 ? (
                        <div>
                          <span className="font-mono text-xs font-bold text-rose-700 block">
                            {emp.lateMinutes} Menit {emp.lateCount ? `(${emp.lateCount}x)` : ''}
                          </span>
                          <span className="font-mono text-[10px] font-black text-rose-600 bg-rose-50 border border-rose-200 px-2 py-0.2 rounded-md">
                            -{formatRupiah(lateDeduction)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] font-bold text-emerald-700 flex items-center justify-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Disiplin 0 Mnt</span>
                        </span>
                      )}
                    </td>

                    {/* Alpa & Sakit Tanpa Surat */}
                    <td className="py-3.5 px-4 text-center">
                      {emp.alphaDays > 0 || (emp.izinDays && emp.izinDays > 0) || emp.sickWithoutCertDays > 0 ? (
                        <div className="space-y-0.5">
                          {emp.alphaDays > 0 && (
                            <span className="font-mono text-[10px] font-black text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded border border-rose-300 block">
                              {emp.alphaDays} Hari Alpa
                            </span>
                          )}
                          {emp.izinDays && emp.izinDays > 0 ? (
                            <span className="font-mono text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 block">
                              {emp.izinDays} Hari Izin
                            </span>
                          ) : null}
                          {emp.sickWithoutCertDays > 0 && (
                            <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded block">
                              {emp.sickWithoutCertDays} Sakit No SKD
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-mono">-</span>
                      )}
                    </td>

                    {/* Bonus KPI */}
                    <td className="py-3.5 px-4 text-right">
                      {kpiBonus > 0 ? (
                        <span className="font-mono text-xs font-black text-emerald-700 block">
                          +{formatRupiah(kpiBonus)}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-mono text-xs">Rp 0</span>
                      )}
                    </td>

                    {/* Tombol Aksi & Surat Peringatan */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Tombol Evaluasi KPI */}
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(emp)}
                          className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                          title="Nilai KPI & Catat Kedisiplinan Manual"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>

                        {/* Tombol Terbitkan / Cetak Surat Peringatan (SP) */}
                        {emp.disciplinaryStatus === 'SP3' ? (
                          <button
                            type="button"
                            onClick={() => handleOpenWarningLetter(emp, 'SP3')}
                            className="flex items-center gap-1 px-2 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black transition-colors cursor-pointer shadow-xs active:scale-95"
                            title="Buka / Cetak Dokumen Surat Peringatan Terakhir (SP 3)"
                          >
                            <ShieldAlert className="h-3 w-3" />
                            <span>SP 3</span>
                          </button>
                        ) : emp.disciplinaryStatus === 'SP2' ? (
                          <button
                            type="button"
                            onClick={() => handleOpenWarningLetter(emp, 'SP2')}
                            className="flex items-center gap-1 px-2 py-1 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-black transition-colors cursor-pointer shadow-xs active:scale-95"
                            title="Buka / Cetak Dokumen Surat Peringatan Kedua (SP 2)"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            <span>SP 2</span>
                          </button>
                        ) : emp.disciplinaryStatus === 'SP1' ? (
                          <button
                            type="button"
                            onClick={() => handleOpenWarningLetter(emp, 'SP1')}
                            className="flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-[10px] font-black transition-colors cursor-pointer shadow-xs active:scale-95"
                            title="Buka / Cetak Dokumen Surat Peringatan Pertama (SP 1)"
                          >
                            <AlertTriangle className="h-3 w-3 text-slate-950" />
                            <span>SP 1</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenWarningLetter(emp, 'SP1')}
                            className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors cursor-pointer border border-rose-200"
                            title="Terbitkan Surat Peringatan (SP 1 / SP 2 / SP 3) untuk pelanggaran kerja"
                          >
                            <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                          </button>
                        )}

                        {/* Tombol Slip Gaji Terintegrasi */}
                        <button
                          type="button"
                          onClick={() => handleOpenPayslip(emp)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 text-[11px] font-bold transition-colors cursor-pointer border border-purple-200"
                          title="Buka Slip Gaji Resmi Terpotong Denda"
                        >
                          <FileText className="h-3 w-3 text-purple-600" />
                          <span>Slip Gaji</span>
                        </button>

                        {/* Tombol Kirim Rapor WhatsApp */}
                        <button
                          type="button"
                          onClick={() => handleSendKpiWhatsApp(emp)}
                          className="p-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors cursor-pointer border border-emerald-200"
                          title="Kirim Evaluasi KPI via WhatsApp"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL INPUT & EVALUASI KPI KARYAWAN                                     */}
      {/* ========================================================================= */}
      {editingEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Award className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Form Evaluasi KPI: {editingEmp.name}
                  </h3>
                  <p className="text-[10px] text-slate-500">{editingEmp.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingEmp(null)}
                className="p-1 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvaluation} className="space-y-4 text-xs">
              {/* Skor Kinerja & SOP */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Skor Kinerja KPI (0 - 100) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={editKpiScore}
                    onChange={(e) => setEditKpiScore(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 font-bold focus:border-indigo-600 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    {editKpiScore >= 90 ? '🏆 Berhak Karyawan Teladan' : 'Standar Kinerja'}
                  </span>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Kepatuhan SOP (%) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={editSopScore}
                    onChange={(e) => setEditSopScore(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 font-bold focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Keterlambatan & Perhitungan Denda Otomatis */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-amber-950 font-black flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-amber-700" />
                    <span>Akumulasi Menit Terlambat (Bulan Ini)</span>
                  </label>
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                    SOP: Rp 10.000 / 30m
                  </span>
                </div>
                <input
                  type="number"
                  min="0"
                  value={editLateMinutes}
                  onChange={(e) => setEditLateMinutes(Number(e.target.value))}
                  placeholder="0 menit"
                  className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-slate-900 font-mono font-bold focus:border-amber-600 focus:outline-none"
                />
                <div className="flex justify-between items-center text-[11px] pt-1">
                  <span className="text-slate-600 font-medium">Potongan Denda ke Slip Gaji:</span>
                  <span className="font-mono font-black text-rose-600 text-xs">
                    -{formatRupiah(calculateLateDeduction(editLateMinutes))}
                  </span>
                </div>
              </div>

              {/* Alpa & Sakit Tanpa Surat Dokter */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Hari Alpa (Tanpa Keterangan)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editAlphaDays}
                    onChange={(e) => setEditAlphaDays(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Sakit Tanpa Surat Dokter (Hari)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editSickWithoutCert}
                    onChange={(e) => setEditSickWithoutCert(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Status Sanksi Tertulis & Tombol Format Dokumen SP */}
              <div className="space-y-2">
                <label className="block text-slate-700 font-bold">
                  Status Sanksi Disiplin
                </label>
                <div className="flex gap-2">
                  <select
                    value={editDisciplinary}
                    onChange={(e) => setEditDisciplinary(e.target.value as any)}
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-slate-900 font-bold focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="NORMAL">Normal (Disiplin Terjaga)</option>
                    <option value="TEGURAN_LISAN">Teguran Lisan (Pelanggaran Ringan)</option>
                    <option value="SP1">Surat Peringatan 1 (SP 1)</option>
                    <option value="SP2">Surat Peringatan 2 (SP 2)</option>
                    <option value="SP3">Surat Peringatan 3 (SP 3)</option>
                  </select>

                  {['SP1', 'SP2', 'SP3'].includes(editDisciplinary) && (
                    <button
                      type="button"
                      onClick={() => {
                        const lvl = editDisciplinary as WarningLevel;
                        handleOpenWarningLetter(editingEmp, lvl);
                      }}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      <span>Format Surat {editDisciplinary}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Catatan Evaluator */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Catatan Evaluasi HRD / Owner
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Tuliskan catatan apresiasi atau arahan perbaikan kedisiplinan..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingEmp(null)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs px-5 py-2 shadow-md shadow-indigo-600/20 cursor-pointer active:scale-95 transition-all"
                >
                  Simpan Evaluasi KPI
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cetak Surat Peringatan (SP 1, SP 2, SP 3) Resmi */}
      {spModalEmp && (
        <OfficialWarningLetterModal
          isOpen={!!spModalEmp}
          onClose={() => setSpModalEmp(null)}
          employee={spModalEmp}
          initialWarningLevel={spModalLevel}
          onSaveStatus={handleSaveSpStatus}
        />
      )}

      {/* Modal Cetak Slip Gaji Terintegrasi */}
      {selectedPayslipEmp && (
        <PayslipModal
          isOpen={!!selectedPayslipEmp}
          onClose={() => setSelectedPayslipEmp(null)}
          employee={selectedPayslipEmp}
          periodMonth={kpiSelectedMonth}
          kasbonRequests={kasbonRequests}
          onMarkAsPaid={() => {
            setSelectedPayslipEmp(null);
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new Event('armey_finance_updated'));
            }
          }}
        />
      )}
    </div>
  );
};
