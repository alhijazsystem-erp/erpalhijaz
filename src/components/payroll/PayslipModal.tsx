'use client';

import React from 'react';
import { 
  X, 
  Printer, 
  Send, 
  CheckCircle2, 
  ShieldAlert, 
  Clock, 
  Coins, 
  Briefcase, 
  Calendar, 
  Building2, 
  CreditCard, 
  UserCheck,
  FileCheck2,
  FileText,
  Scissors,
  Pencil,
  Trash2,
  Plus
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { OFFICIAL_SIGNERS } from '@/lib/officialSignatures';
import { OfficialKopSuratLogo } from '@/components/common/OfficialKopSuratLogo';
import { getOfficialEmployees } from '@/lib/officialEmployeesData';
import { createFinancialTransaction } from '@/actions/finance';
import { calculateProratedBaseSalary } from '@/lib/attendancePenaltyHelper';
import { 
  calculateWeeklyBoronganSummary, 
  getSaturdayOfWeek, 
  formatSaturdayDisplay, 
  getRecentSaturdayOptions,
  markWeeklyBoronganAsPaid,
  saveBoronganWorkRecord,
  deleteBoronganWorkRecord,
  BoronganWorkRecord,
  BoronganWorkType,
  WeeklyBoronganSummary 
} from '@/lib/boronganPieceRateService';

export interface EmployeePayrollData {
  id: string;
  name: string;
  role: string;
  division?: string;
  phone: string;
  address?: string;
  nik?: string;
  bankName?: string;
  bankAccount?: string;
  bankHolder?: string;
  contractDuration?: string;
  baseSalary: number;
  salaryType?: string;
  isBorongan?: boolean;
  saturdayPeriodDate?: string;
  isDaily?: boolean;
  dailyRate?: number;
  mealAllowancePerDay?: number; // default: 8500
  workDays: number;
  overtimeHours: number; // Disetujui (Rp 15.000 / jam, max 3 jam/hari)
  overtimePay?: number; // Upah lembur riil terhitung
  reimburseAmount?: number; // Klaim reimburse nota yang BELUM dicairkan (masuk slip gaji)
  reimburseDisbursedAmount?: number; // Klaim reimburse yang SUDAH dicairkan/ditransfer sebelumnya (tidak masuk slip)
  commissionAmount?: number; // Komisi sales (SPK Lunas)
  commissionPendingAmount?: number; // Komisi tertahan (SPK belum lunas)
  commissionPaidCount?: number; // Jumlah SPK lunas
  commissionPendingCount?: number; // Jumlah SPK belum lunas
  designBonusAmount?: number; // Bonus Desain Mockup ACC
  designApprovedCount?: number; // Jumlah SPK ter-ACC
  pressBonusAmount?: number; // Bonus Heat Press Kaos, Totebag, Syal disetujui
  pressPcsCount?: number; // Jumlah pcs dipress
  disciplineReward?: number; // Reward Rp 100.000 jika 0 menit telat & selalu hadir
  cashbon: number;
  bonus?: number;
  lateMinutes?: number; // Menit keterlambatan akumulasi
  lateDeduction?: number; // Denda keterlambatan (toleransi 08:15, >15m = 5rb / 15 menit)
  alphaDays?: number; // Alfa denda Rp 70.000 / hari
  izinDays?: number; // Izin denda Rp 50.000 / hari
  sickWithoutCertDays?: number; // Sakit tanpa SKD denda Rp 30.000 / hari
  kpiScore?: number; // Skor KPI
  kpiBonus?: number; // Bonus KPI
  sedekahDeduction?: number; // Sedekah rutin
  disciplinaryDeduction?: number; // Sanksi lain
  notes?: string;
}

interface PayslipModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: EmployeePayrollData | null;
  onMarkAsPaid: (empId: string, totalAmount: number) => void;
  periodMonth?: string;
  kasbonRequests?: any[];
}

// Konversi Angka ke Terbilang Rupiah Resmi
function angkaKeKata(n: number): string {
  const satuan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  if (n < 12) return satuan[n];
  if (n < 20) return angkaKeKata(n - 10) + ' Belas';
  if (n < 100) return angkaKeKata(Math.floor(n / 10)) + ' Puluh ' + satuan[n % 10];
  if (n < 200) return 'Seratus ' + angkaKeKata(n - 100);
  if (n < 1000) return angkaKeKata(Math.floor(n / 100)) + ' Ratus ' + angkaKeKata(n % 100);
  if (n < 2000) return 'Seribu ' + angkaKeKata(n - 1000);
  if (n < 1000000) return angkaKeKata(Math.floor(n / 1000)) + ' Ribu ' + angkaKeKata(n % 1000);
  if (n < 1000000000) return angkaKeKata(Math.floor(n / 1000000)) + ' Juta ' + angkaKeKata(n % 1000000);
  return angkaKeKata(Math.floor(n / 1000000000)) + ' Miliar ' + angkaKeKata(n % 1000000000);
}

export function terbilangRupiah(nominal: number): string {
  if (nominal <= 0) return 'Nol Rupiah';
  const hasil = angkaKeKata(Math.round(nominal)).replace(/\s+/g, ' ').trim();
  return hasil + ' Rupiah';
}

/**
 * Membukukan rincian pekerjaan SPK dari Slip Gaji Sabtuan ke Buku Kas Keuangan & Audit HPP SPK
 */
export function disburseBoronganRecordsToFinance(
  records: BoronganWorkRecord[],
  employeeName: string,
  bankAccount: string = 'BCA',
  saturdayDate: string = ''
): void {
  if (typeof window === 'undefined' || !Array.isArray(records) || records.length === 0) return;

  try {
    const todayStr = new Date().toISOString().slice(0, 10);
    const satDate = saturdayDate || getSaturdayOfWeek(new Date());

    let existingTxs: any[] = [];
    const rawTx = localStorage.getItem('armey_finance_transactions');
    if (rawTx) {
      try {
        const parsed = JSON.parse(rawTx);
        if (Array.isArray(parsed)) existingTxs = parsed;
      } catch {}
    }

    const newTxsToPush: any[] = [];

    records.forEach((rec, idx) => {
      const wage = Number(rec.totalWage) || (Number(rec.qtyPcs) * Number(rec.ratePerPcs));
      if (wage <= 0) return;

      const txId = `tx-slip-${rec.id || `spk-${rec.spkNumber}`}-${Date.now().toString(36)}-${idx}`;

      // Cek apakah transaksi sudah pernah ada agar tidak tercatat ganda
      const alreadyLogged = existingTxs.some((t: any) => {
        if (t.id === txId) return true;
        const isSpkMatch = t.spkNumber && rec.spkNumber && t.spkNumber.toLowerCase() === rec.spkNumber.toLowerCase();
        const isEmpMatch = (t.description || '').toLowerCase().includes(employeeName.toLowerCase());
        const isAmountMatch = Math.abs(Number(t.amount) - wage) < 100;
        return isSpkMatch && isEmpMatch && isAmountMatch && (t.date === satDate || t.date === todayStr);
      });

      if (alreadyLogged) return;

      let stageCat = 'Upah Jahit';
      if (rec.workType === 'POLA' || rec.workType === 'CUTTING') stageCat = 'Upah Cutting';
      else if (rec.workType === 'FINISHING') stageCat = 'Upah Finishing';
      else if (rec.workType === 'JAHIT') stageCat = 'Upah Jahit';

      const unitLabel = rec.workType === 'POLA' ? 'size pola' : 'pcs';
      const stageName = rec.workType === 'POLA' ? 'Bikin Pola' : rec.workType === 'CUTTING' ? 'Meja Potong' : rec.workType === 'FINISHING' ? 'Finishing' : 'Jahit';

      const validBank = (bankAccount === 'MANDIRI' || bankAccount === 'PETTY_CASH' ? bankAccount : 'BCA') as 'BCA' | 'MANDIRI' | 'PETTY_CASH';

      const tx = {
        id: txId,
        date: satDate || todayStr,
        type: 'EXPENSE' as const,
        category: stageCat,
        amount: wage,
        description: `Upah ${stageName} (Tim Internal Workshop) - ${employeeName} - SPK: ${rec.spkNumber} (${rec.qtyPcs} ${unitLabel} @ ${formatRupiah(rec.ratePerPcs)})`,
        bankAccount: validBank,
        spkNumber: rec.spkNumber,
        notes: `Pencairan Slip Gaji Sabtuan Periode ${satDate}. Model: ${rec.itemModel || ''}`,
        createdAt: new Date().toISOString(),
      };

      newTxsToPush.push(tx);
      createFinancialTransaction(tx).catch(err => console.warn('Gagal sync tx payroll borongan ke server:', err));
    });

    if (newTxsToPush.length > 0) {
      const combined = [...newTxsToPush, ...existingTxs];
      localStorage.setItem('armey_finance_transactions', JSON.stringify(combined));

      fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactions: newTxsToPush }),
      }).catch(() => {});

      window.dispatchEvent(new CustomEvent('armey_transactions_updated', { detail: combined }));
      window.dispatchEvent(new Event('armey_production_jobs_updated'));
      window.dispatchEvent(new Event('armey_hpp_updated'));
      window.dispatchEvent(new Event('armey_finance_updated'));
      window.dispatchEvent(new Event('storage'));
    }
  } catch (err) {
    console.warn('Gagal membukukan rincian slip borongan ke kas keluar:', err);
  }
}

/**
 * Membukukan Slip Gaji Karyawan Bulanan/Harian/Staff ke Buku Kas Keuangan & Laporan Laba Rugi (OPEX)
 */
export function disburseMonthlySalaryToFinance(
  employee: EmployeePayrollData,
  netSalary: number,
  bankAccount: string = 'BCA',
  periodMonth?: string,
  docRefNumber?: string
): void {
  if (typeof window === 'undefined' || !employee || netSalary <= 0) return;

  try {
    const todayStr = new Date().toISOString().slice(0, 10);
    let txDate = todayStr;
    let periodKey = '';
    let periodLabel = periodMonth || '';

    if (periodMonth) {
      const m = periodMonth.match(/^(\d{4})[-/.](\d{1,2})/);
      if (m) {
        const y = parseInt(m[1], 10);
        const mo = parseInt(m[2], 10);
        const lastDay = new Date(y, mo, 0).getDate();
        const mmStr = String(mo).padStart(2, '0');
        const ddStr = String(lastDay).padStart(2, '0');
        txDate = `${y}-${mmStr}-${ddStr}`;
        periodKey = `${y}${mmStr}`;
        const dt = new Date(y, mo - 1, 1);
        periodLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(dt);
      }
    }
    if (!periodKey) {
      periodKey = txDate.replace(/-/g, '').slice(0, 6);
    }

    const cleanEmpId = (employee.id || employee.name).replace(/[^a-zA-Z0-9]/g, '');
    const txId = `tx-salary-${cleanEmpId}-${periodKey}`;
    const effectiveDoc = docRefNumber || `ARM-PAY/${periodKey}/${cleanEmpId}`;

    let existingTxs: any[] = [];
    const rawTx = localStorage.getItem('armey_finance_transactions');
    if (rawTx) {
      try {
        const parsed = JSON.parse(rawTx);
        if (Array.isArray(parsed)) existingTxs = parsed;
      } catch {}
    }

    const roleLower = (employee.role || '').toLowerCase();
    const divLower = (employee.division || '').toLowerCase();
    let category = 'Gaji Staf Kantor & Manajemen';
    if (roleLower.includes('cutting') || roleLower.includes('potong') || divLower.includes('cutting')) {
      category = 'Upah Cutting';
    } else if (roleLower.includes('finishing') || divLower.includes('finishing')) {
      category = 'Upah Finishing';
    } else if (roleLower.includes('jahit') || roleLower.includes('sewing') || divLower.includes('jahit')) {
      category = 'Upah Jahit';
    }

    const validBank = (bankAccount === 'MANDIRI' || bankAccount === 'PETTY_CASH' ? bankAccount : 'BCA') as 'BCA' | 'MANDIRI' | 'PETTY_CASH';

    const tx = {
      id: txId,
      date: txDate,
      type: 'EXPENSE' as const,
      category,
      amount: netSalary,
      description: `Gaji Staf & Manajemen - ${employee.name} (${employee.role || 'Staff'}) - Periode ${periodLabel || periodMonth || txDate.slice(0, 7)} (Ref: ${effectiveDoc})`,
      bankAccount: validBank,
      notes: `Pencairan Slip Gaji Karyawan ${employee.name}. ID: ${employee.id}. Dokumen: ${effectiveDoc}. Masuk Beban Operasional (OPEX) Laporan Laba Rugi.`,
      createdAt: new Date().toISOString(),
    };

    // Bersihkan duplikat bila ada transaksi gaji yang sama untuk karyawan ini pada periode yang sama
    const filteredTxs = existingTxs.filter((t: any) => {
      if (t.id === txId) return false;
      const isSameEmp = (t.description || '').toLowerCase().includes(employee.name.toLowerCase());
      const isSalaryCat = (t.category || '').toLowerCase().includes('gaji') || (t.category || '').toLowerCase().includes('staf');
      const isSamePeriod = t.date && t.date.slice(0, 7) === txDate.slice(0, 7);
      if (isSameEmp && isSalaryCat && isSamePeriod) return false;
      return true;
    });

    const updatedTxs = [tx, ...filteredTxs];
    localStorage.setItem('armey_finance_transactions', JSON.stringify(updatedTxs));

    createFinancialTransaction(tx).catch(err => console.warn('Gagal sync tx gaji staf ke server action:', err));
    fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tx),
    }).catch(err => console.warn('Gagal sync tx gaji staf ke REST API:', err));

    // Selesaikan kasbon jika ada kasbon terpotong
    if ((employee.cashbon || 0) > 0) {
      try {
        const rawKasbon = localStorage.getItem('armey_kasbon_requests');
        if (rawKasbon) {
          const parsedKasbon = JSON.parse(rawKasbon);
          if (Array.isArray(parsedKasbon)) {
            let kasbonChanged = false;
            const updatedKasbon = parsedKasbon.map((k: any) => {
              const isMatch = (k.employeeId && k.employeeId.toLowerCase() === employee.id.toLowerCase()) ||
                (k.employeeName && k.employeeName.toLowerCase().includes(employee.name.toLowerCase()));
              if (['APPROVED', 'VERIFIED'].includes(k.status) && isMatch) {
                kasbonChanged = true;
                return {
                  ...k,
                  remainingBalance: 0,
                  status: 'PAID',
                  settledPeriod: periodMonth || txDate.slice(0, 7),
                  updatedAt: Date.now(),
                };
              }
              return k;
            });
            if (kasbonChanged) {
              localStorage.setItem('armey_kasbon_requests', JSON.stringify(updatedKasbon));
              window.dispatchEvent(new Event('armey_hr_requests_updated'));
              fetch('/api/hr/requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'SYNC_KASBON', kasbonRequests: updatedKasbon }),
              }).catch(() => {});
            }
          }
        }
      } catch (e) {}
    }

    window.dispatchEvent(new CustomEvent('armey_transactions_updated', { detail: updatedTxs }));
    window.dispatchEvent(new Event('armey_finance_updated'));
    window.dispatchEvent(new Event('storage'));
  } catch (err) {
    console.warn('Gagal membukukan gaji staf ke kas keluar:', err);
  }
}

export const PayslipModal: React.FC<PayslipModalProps> = ({
  isOpen,
  onClose,
  employee,
  onMarkAsPaid,
  periodMonth,
  kasbonRequests = [],
}) => {
  if (!isOpen || !employee) return null;

  // Sinkronkan data profil dari database resmi jika ada field yang belum terisi
  const officialList = typeof window !== 'undefined' ? getOfficialEmployees() : [];
  const officialEmp = officialList.find(
    (e) => (e.id && e.id.toLowerCase() === employee.id.toLowerCase()) || 
           (e.fullName && e.fullName.toLowerCase() === employee.name.toLowerCase())
  );

  const displayPhone = employee.phone || officialEmp?.phone || '-';
  const displayNik = employee.nik || officialEmp?.nik || '-';
  const displayAddress = employee.address || officialEmp?.address || 'Bandung, Jawa Barat';
  const displayBankName = employee.bankName || officialEmp?.bankName || 'BCA';
  const displayBankAccount = employee.bankAccount || officialEmp?.bankAccount || '-';
  const displayBankHolder = employee.bankHolder || officialEmp?.bankHolder || employee.name;
  const displayContract = employee.contractDuration || officialEmp?.contractDuration || 'Karyawan Kontrak (PKWT)';

  // 1. Cek apakah Karyawan adalah Tenaga Borongan (Penjahit / Operator Meja Potong Sabtuan)
  const isBorongan = Boolean(
    employee.isBorongan ||
    employee.salaryType === 'BORONGAN' ||
    officialEmp?.salaryType === 'BORONGAN' ||
    employee.role?.toLowerCase().includes('jahit') ||
    employee.role?.toLowerCase().includes('cutting') ||
    employee.division?.toLowerCase().includes('jahit') ||
    employee.division?.toLowerCase().includes('cutting') ||
    (employee.baseSalary === 0 && !employee.isDaily)
  );

  const [selectedSaturday, setSelectedSaturday] = React.useState<string>(
    () => employee.saturdayPeriodDate || getSaturdayOfWeek(new Date())
  );
  const saturdayOptions = React.useMemo(() => getRecentSaturdayOptions(8), []);

  const [refreshCounter, setRefreshCounter] = React.useState<number>(0);

  // State Edit Pengerjaan Borongan
  const [editingBoronganRecord, setEditingBoronganRecord] = React.useState<BoronganWorkRecord | null>(null);
  const [editBoronganFormData, setEditBoronganFormData] = React.useState({
    spkNumber: '',
    customerName: '',
    itemModel: '',
    workType: 'JAHIT' as BoronganWorkType,
    workTypeLabel: '',
    sizeBreakdown: '',
    qtyPcs: 1,
    ratePerPcs: 15000,
    notes: '',
  });

  // State Tambah Pengerjaan Borongan Manual
  const [isAddManualOpen, setIsAddManualOpen] = React.useState<boolean>(false);
  const [addManualFormData, setAddManualFormData] = React.useState({
    spkNumber: 'SPK-MANUAL',
    customerName: 'Internal AL HIJAZ',
    itemModel: 'Pekerjaan Borongan Tambahan',
    workType: 'JAHIT' as BoronganWorkType,
    sizeBreakdown: 'All Size',
    qtyPcs: 1,
    ratePerPcs: 15000,
    notes: '',
  });

  const boronganSummary = React.useMemo(() => {
    if (!isBorongan) return null;
    return calculateWeeklyBoronganSummary(employee.name, selectedSaturday, kasbonRequests, employee.id);
  }, [isBorongan, employee.name, employee.id, selectedSaturday, kasbonRequests, refreshCounter]);

  // Handler Buka Modal Edit Pengerjaan
  const handleOpenEditRecord = (rec: BoronganWorkRecord) => {
    setEditingBoronganRecord(rec);
    setEditBoronganFormData({
      spkNumber: rec.spkNumber || '',
      customerName: rec.customerName || '',
      itemModel: rec.itemModel || '',
      workType: rec.workType || 'JAHIT',
      workTypeLabel: rec.workTypeLabel || '',
      sizeBreakdown: rec.sizeBreakdown || '',
      qtyPcs: Number(rec.qtyPcs) || 1,
      ratePerPcs: Number(rec.ratePerPcs) || 0,
      notes: rec.notes || '',
    });
  };

  // Handler Simpan Perubahan Pengerjaan
  const handleSaveEditRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBoronganRecord) return;
    const qty = Number(editBoronganFormData.qtyPcs) || 0;
    const rate = Number(editBoronganFormData.ratePerPcs) || 0;
    if (qty <= 0) {
      alert('Kuantiti selesai harus lebih dari 0.');
      return;
    }
    if (rate < 0) {
      alert('Tarif satuan tidak boleh negatif.');
      return;
    }

    const defaultLabel = editBoronganFormData.workType === 'POLA' ? `Bikin Pola (${qty} size pola)`
      : editBoronganFormData.workType === 'CUTTING' ? `Meja Potong (${qty} pcs)`
      : editBoronganFormData.workType === 'JAHIT' ? `Operator Jahit (${qty} pcs)`
      : `Finishing QC (${qty} pcs)`;

    saveBoronganWorkRecord({
      ...editingBoronganRecord,
      spkNumber: editBoronganFormData.spkNumber.trim() || 'SPK-INTERNAL',
      customerName: editBoronganFormData.customerName.trim() || undefined,
      itemModel: editBoronganFormData.itemModel.trim() || 'Pakaian Custom',
      workType: editBoronganFormData.workType,
      workTypeLabel: editBoronganFormData.workTypeLabel.trim() || defaultLabel,
      sizeBreakdown: editBoronganFormData.sizeBreakdown.trim() || undefined,
      qtyPcs: qty,
      ratePerPcs: rate,
      totalWage: qty * rate,
      notes: editBoronganFormData.notes.trim() || undefined,
    });

    // Jika record ini terkait alokasi meja produksi, perbarui juga di data alokasi
    if (editingBoronganRecord.id.startsWith('bor-floor-') && typeof window !== 'undefined') {
      try {
        const allocId = editingBoronganRecord.id.replace('bor-floor-', '');
        const rawAlloc = localStorage.getItem('armey_production_job_allocations_v1');
        if (rawAlloc) {
          const allocList = JSON.parse(rawAlloc);
          if (Array.isArray(allocList)) {
            const nextAllocList = allocList.map((a: any) => {
              if (a.id === allocId) {
                return {
                  ...a,
                  spkNumber: editBoronganFormData.spkNumber.trim() || a.spkNumber,
                  customerName: editBoronganFormData.customerName.trim() || a.customerName,
                  itemModel: editBoronganFormData.itemModel.trim() || a.itemModel,
                  qtyPcs: qty,
                  wageRatePerPcs: rate,
                  totalWage: qty * rate,
                  sizeBreakdown: editBoronganFormData.sizeBreakdown.trim() || a.sizeBreakdown,
                  notes: editBoronganFormData.notes.trim() || a.notes,
                  updatedAt: Date.now(),
                };
              }
              return a;
            });
            localStorage.setItem('armey_production_job_allocations_v1', JSON.stringify(nextAllocList));
            window.dispatchEvent(new Event('armey_production_jobs_updated'));
          }
        }
      } catch {}
    }

    setEditingBoronganRecord(null);
    setRefreshCounter(prev => prev + 1);
  };

  // Handler Buka Modal Tambah Pengerjaan Manual
  const handleOpenAddManual = () => {
    setAddManualFormData({
      spkNumber: 'SPK-MANUAL',
      customerName: 'Internal AL HIJAZ',
      itemModel: 'Pekerjaan Borongan Tambahan',
      workType: 'JAHIT',
      sizeBreakdown: 'All Size',
      qtyPcs: 1,
      ratePerPcs: 15000,
      notes: 'Pekerjaan manual / borongan tambahan',
    });
    setIsAddManualOpen(true);
  };

  // Handler Simpan Pengerjaan Manual
  const handleSaveAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(addManualFormData.qtyPcs) || 0;
    const rate = Number(addManualFormData.ratePerPcs) || 0;
    if (qty <= 0) {
      alert('Kuantiti selesai harus lebih dari 0.');
      return;
    }
    if (rate < 0) {
      alert('Tarif satuan tidak boleh negatif.');
      return;
    }

    const defaultLabel = addManualFormData.workType === 'POLA' ? `Bikin Pola (${qty} size pola)`
      : addManualFormData.workType === 'CUTTING' ? `Meja Potong (${qty} pcs)`
      : addManualFormData.workType === 'JAHIT' ? `Operator Jahit (${qty} pcs)`
      : `Finishing QC (${qty} pcs)`;

    saveBoronganWorkRecord({
      id: `BRG-MANUAL-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      employeeId: employee.id,
      employeeName: employee.name,
      workDate: new Date().toISOString().slice(0, 10),
      saturdayPeriodDate: selectedSaturday,
      spkNumber: addManualFormData.spkNumber.trim() || 'SPK-MANUAL',
      customerName: addManualFormData.customerName.trim() || undefined,
      itemModel: addManualFormData.itemModel.trim() || 'Pekerjaan Tambahan',
      workType: addManualFormData.workType,
      workTypeLabel: `${defaultLabel} - Manual`,
      qtyPcs: qty,
      ratePerPcs: rate,
      totalWage: qty * rate,
      sizeBreakdown: addManualFormData.sizeBreakdown.trim() || undefined,
      notes: addManualFormData.notes.trim() || undefined,
      isPaid: false,
    });

    setIsAddManualOpen(false);
    setRefreshCounter(prev => prev + 1);
  };

  // Handler Hapus Pengerjaan dari Slip Gaji
  const handleDeleteRecord = (rec: BoronganWorkRecord) => {
    if (confirm(`Apakah Anda yakin ingin menghapus pengerjaan "${rec.itemModel} (${rec.spkNumber})" dari slip gaji sabtuan ini?`)) {
      deleteBoronganWorkRecord(rec.id);
      setRefreshCounter(prev => prev + 1);
    }
  };

  // 1. Gaji Pokok (Bulanan vs Harian, disesuaikan prorata jika kehadiran tidak penuh)
  const isDaily = Boolean(employee.isDaily ?? officialEmp?.isDaily);
  const dailyRate = employee.dailyRate || officialEmp?.dailyRate || 85000;
  const {
    computedBaseSalary,
    totalWorkingDays,
    isProrated,
  } = calculateProratedBaseSalary(
    employee.baseSalary,
    employee.workDays,
    periodMonth,
    isDaily,
    dailyRate
  );

  // 2. Uang Makan: Rp 8.500 per hari kehadiran riil
  const mealRate = employee.mealAllowancePerDay || officialEmp?.mealAllowancePerDay || 8500;
  const mealAllowanceTotal = employee.workDays * mealRate;

  // 3. Upah Lembur (Rp 15.000 / jam)
  const hourlyOvertimeRate = 15000;
  const overtimePay = (employee.overtimePay !== undefined && employee.overtimePay > 0)
    ? employee.overtimePay
    : (employee.overtimeHours * hourlyOvertimeRate);

  // 5. Potongan: Denda Keterlambatan (Skema Resmi Blok 15 Menit: 5rb, 10rb, 20rb, 35rb)
  let computedLateDeduction = 0;
  if (employee.lateDeduction !== undefined && employee.lateDeduction >= 0) {
    computedLateDeduction = employee.lateDeduction;
  } else if (employee.lateMinutes && employee.lateMinutes > 15) {
    if (employee.lateMinutes <= 30) computedLateDeduction = 5000;
    else if (employee.lateMinutes <= 45) computedLateDeduction = 10000;
    else if (employee.lateMinutes <= 60) computedLateDeduction = 20000;
    else computedLateDeduction = 35000;
  }

  // 6. Denda Absensi (SOP AL HIJAZ: Alfa 70rb, Izin 50rb, Sakit Tanpa SKD 30rb)
  const alphaDays = employee.alphaDays || 0;
  const izinDays = employee.izinDays || 0;
  const sickWithoutCertDays = employee.sickWithoutCertDays || 0;
  const alphaDeduction = alphaDays * 70000;
  const izinDeduction = izinDays * 50000;
  const sickWithoutCertDeduction = sickWithoutCertDays * 30000;
  const totalAbsenceDeductions = alphaDeduction + izinDeduction + sickWithoutCertDeduction;

  // 7. Reward Disiplin & Presensi Sempurna (+Rp 100.000)
  // Syarat: Memiliki kehadiran hadir > 0, 0 menit denda telat, dan tanpa alpa/izin
  const isPerfectAttendance = employee.workDays > 0 && 
    (employee.lateMinutes || 0) === 0 && 
    computedLateDeduction === 0 && 
    alphaDays === 0 && 
    izinDays === 0;

  const disciplineReward = employee.disciplineReward !== undefined 
    ? employee.disciplineReward 
    : (isPerfectAttendance ? 100000 : 0);

  // 4. Reimbursement, Komisi & Bonus
  const reimburseAmount = employee.reimburseAmount || 0;
  const reimburseDisbursedAmount = employee.reimburseDisbursedAmount || 0;
  const commissionAmount = employee.commissionAmount || 0;
  const designBonusAmount = employee.designBonusAmount || 0;
  const pressBonusAmount = employee.pressBonusAmount || 0;
  const kpiBonus = employee.kpiBonus || 0;
  const generalBonus = employee.bonus || 0;
  const totalBonusAndCommission = commissionAmount + designBonusAmount + pressBonusAmount + kpiBonus + disciplineReward + generalBonus;

  // Total Penghasilan Kotor (Gross Earnings)
  const grossEarnings = computedBaseSalary + mealAllowanceTotal + overtimePay + reimburseAmount + totalBonusAndCommission;

  // 7. Potongan Sedekah Rutin Team
  const targetDate = periodMonth ? new Date(`${periodMonth}-01T00:00:00`) : new Date();
  const currentMonthYear = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(targetDate);
  let sedekahDeduction = employee.sedekahDeduction || 0;
  if (!sedekahDeduction && typeof window !== 'undefined') {
    const key = `armey_sedekah_deduction_${employee.name}_${currentMonthYear}`;
    const storedSedekah = localStorage.getItem(key);
    if (storedSedekah) {
      sedekahDeduction = parseInt(storedSedekah, 10) || 0;
    }
  }

  // 8. Kasbon & Sanksi
  const cashbonDeduction = employee.cashbon || 0;
  const otherDeduction = employee.disciplinaryDeduction || 0;
  const totalDeductions = cashbonDeduction + computedLateDeduction + totalAbsenceDeductions + sedekahDeduction + otherDeduction;

  // 9. GAJI BERSIH (TAKE HOME PAY)
  const netSalary = Math.max(0, grossEarnings - totalDeductions);
  const terbilangText = terbilangRupiah(netSalary);

  // Nilai Efektif: Borongan Sabtuan vs Karyawan Bulanan/Harian
  const effectiveGrossSalary = isBorongan && boronganSummary ? boronganSummary.totalGrossWage : grossEarnings;
  const effectiveTotalDeductions = isBorongan && boronganSummary ? boronganSummary.totalKasbonDeduction : totalDeductions;
  const effectiveNetSalary = isBorongan && boronganSummary ? boronganSummary.netWage : netSalary;
  const effectiveTerbilangText = terbilangRupiah(effectiveNetSalary);

  // Tanggal Cetak Dokumen & Nomor Referensi
  const now = new Date();
  const printDateStr = `${now.getDate()} ${new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(now)}`;
  const periodCode = periodMonth ? periodMonth.replace('-', '') : `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  
  const effectiveDocRefNumber = isBorongan
    ? `ARM-SABTU/${selectedSaturday.replace(/-/g, '')}/${employee.id.replace(/[^a-zA-Z0-9]/g, '')}`
    : `ARM-PAY/${periodCode}/${employee.id.replace(/[^a-zA-Z0-9]/g, '')}`;

  const effectivePeriodLabel = isBorongan && boronganSummary
    ? `${boronganSummary.saturdayFormatted} (${boronganSummary.periodRangeLabel})`
    : currentMonthYear;

  const handlePrint = () => {
    const docTitle = isBorongan
      ? `SLIP_UPAH_SABTUAN_${employee.name.replace(/[^a-zA-Z0-9]/g, '_')}_ARMEY_CUSTOM`
      : `SLIP_GAJI_${employee.name.replace(/[^a-zA-Z0-9]/g, '_')}_ARMEY_CUSTOM`;
    triggerPrintDocument('printable-payslip', docTitle);
  };

  const handleSendViaWhatsApp = () => {
    if (isBorongan && boronganSummary) {
      const recordsListText = (boronganSummary.records || []).map((r, idx) => {
        const unit = r.workType === 'POLA' ? 'size pola' : 'pcs';
        const rateSuffix = r.workType === 'POLA' ? ' / size' : '';
        return `${idx + 1}. ${r.spkNumber} - ${r.itemModel}\n   * ${r.workTypeLabel}: ${r.qtyPcs} ${unit} @ ${formatRupiah(r.ratePerPcs)}${rateSuffix} = ${formatRupiah(r.totalWage)}${r.notes ? ` (${r.notes})` : ''}`;
      }).join('\n');

      const msg = `*SLIP UPAH BORONGAN JAHIT, CUTTING & BIKIN POLA (SABTUAN)*\n` +
        `AL HIJAZ GARMENT\n` +
        `No. Dokumen: ${effectiveDocRefNumber}\n` +
        `Periode: ${effectivePeriodLabel}\n` +
        `----------------------------------------\n` +
        `Nama Karyawan: *${employee.name}*\n` +
        `Spesialisasi: ${employee.role}\n` +
        `Rekening: ${displayBankName} ${displayBankAccount} (a.n. ${displayBankHolder})\n` +
        `----------------------------------------\n` +
        `[1] RINCIAN HASIL PENGERJAAN MINGGU INI:\n` +
        (recordsListText || '* Belum ada catatan setoran jahit/potong/pola minggu ini') + '\n' +
        `----------------------------------------\n` +
        `-> Total Hasil Selesai: ${boronganSummary.totalPcs} Output (${boronganSummary.totalSpkCount} SPK)\n` +
        `-> Subtotal Upah Borongan: ${formatRupiah(boronganSummary.totalPieceRateWage)}\n` +
        `-> Uang Makan Mingguan: +${formatRupiah(boronganSummary.weeklyMealAllowance)} (Jatah Rp 50.000 / minggu cair Sabtu)\n` +
        `-> Total Upah Borongan Kotor: ${formatRupiah(boronganSummary.totalGrossWage)}\n` +
        `----------------------------------------\n` +
        `[2] RINCIAN POTONGAN KASBON:\n` +
        (boronganSummary.totalKasbonDeduction > 0 
          ? `* Potongan Kasbon Mingguan: -${formatRupiah(boronganSummary.totalKasbonDeduction)}\n* Sisa Saldo Kasbon: ${formatRupiah(boronganSummary.remainingKasbonBalance || 0)}\n` 
          : '* Potongan Kasbon: Rp 0 (Tidak ada kasbon aktif)\n') +
        `-> Total Potongan: -${formatRupiah(boronganSummary.totalKasbonDeduction)}\n` +
        `----------------------------------------\n` +
        `*TOTAL UPAH BERSIH DITERIMA (SABTUAN): ${formatRupiah(boronganSummary.netWage)}*\n` +
        `Terbilang: ${effectiveTerbilangText}\n` +
        `----------------------------------------\n` +
        `Upah borongan cair setiap hari Sabtu. Dokumen sah diterbitkan resmi melalui ERP AL HIJAZ GARMENT.\n` +
        `Terima kasih atas dedikasi dan kerja keras Anda di AL HIJAZ GARMENT.`;

      const url = createWhatsAppDirectLink(displayPhone, msg);
      window.open(url, '_blank');
      return;
    }

    const bonusDesainSection = designBonusAmount > 0 
      ? `\n* Bonus Desain Mockup ACC (${employee.designApprovedCount || 0} SPK): +${formatRupiah(designBonusAmount)}` 
      : '';
    const bonusPressSection = pressBonusAmount > 0
      ? `\n* Bonus Heat Press (${employee.pressPcsCount || 0} Pcs ACC): +${formatRupiah(pressBonusAmount)}`
      : '';
    const commissionSection = commissionAmount > 0
      ? `\n* Komisi Penjualan SPK (Lunas 100%): +${formatRupiah(commissionAmount)}${employee.commissionPaidCount ? ` (${employee.commissionPaidCount} SPK)` : ''}`
      : '';
    const pendingCommSection = (employee.commissionPendingAmount && employee.commissionPendingAmount > 0)
      ? `\n* Komisi Tertahan (Menunggu Pelunasan): ${formatRupiah(employee.commissionPendingAmount)} (${employee.commissionPendingCount || 0} SPK belum lunas - otomatis cair setelah konsumen melunasi)`
      : '';
    const reimburseSection = reimburseAmount > 0
      ? `\n* Klaim Reimbursement Belum Cair (Masuk Gaji): +${formatRupiah(reimburseAmount)}`
      : '';
    const disbursedRmbSection = reimburseDisbursedAmount > 0
      ? `\n* Info Reimbursement Telah Ditransfer Langsung: ${formatRupiah(reimburseDisbursedAmount)} (Sudah cair terpisah, tidak dihitung dobel)`
      : '';
    const kpiSection = (kpiBonus + generalBonus) > 0
      ? `\n* Bonus Prestasi KPI: +${formatRupiah(kpiBonus + generalBonus)}`
      : '';
    const rewardSection = disciplineReward > 0
      ? `\n* Reward Disiplin & Presensi Sempurna (100% Tepat Waktu): +${formatRupiah(disciplineReward)}`
      : '';

    const msg = `*SLIP GAJI RESMI AL HIJAZ GARMENT*\n` +
      `No. Referensi: ${effectiveDocRefNumber}\n` +
      `Periode: ${currentMonthYear}\n` +
      `----------------------------------------\n` +
      `Nama Karyawan: *${employee.name}*\n` +
      `Jabatan: ${employee.role}\n` +
      `Rekening: ${displayBankName} ${displayBankAccount} (a.n. ${displayBankHolder})\n` +
      `Kehadiran: ${employee.workDays} Hari Masuk | Lembur: ${employee.overtimeHours} Jam\n` +
      `----------------------------------------\n` +
      `[1] RINCIAN PENGHASILAN:\n` +
      `* Gaji Pokok: ${formatRupiah(computedBaseSalary)}${isDaily ? ` (${employee.workDays} hari x ${formatRupiah(dailyRate)})` : isProrated ? ` (Prorata ${employee.workDays}/${totalWorkingDays} hari kerja)` : ''}\n` +
      `* Uang Makan: +${formatRupiah(mealAllowanceTotal)} (${employee.workDays} hari @ ${formatRupiah(mealRate)})\n` +
      `* Upah Lembur: +${formatRupiah(overtimePay)} (${employee.overtimeHours} Jam @ Rp 15.000)${reimburseSection}${commissionSection}${bonusDesainSection}${bonusPressSection}${kpiSection}${rewardSection}\n` +
      `-> Total Penghasilan Kotor: ${formatRupiah(grossEarnings)}\n` +
      `----------------------------------------\n` +
      `[2] RINCIAN POTONGAN:\n` +
      (cashbonDeduction > 0 ? `* Potongan Kasbon: -${formatRupiah(cashbonDeduction)}\n` : '') +
      (computedLateDeduction > 0 ? `* Denda Keterlambatan: -${formatRupiah(computedLateDeduction)} (Telat ${employee.lateMinutes || 0}m, tol. 08:15)\n` : '') +
      (alphaDays > 0 ? `* Denda Alpa: -${formatRupiah(alphaDeduction)} (${alphaDays} hari)\n` : '') +
      (izinDays > 0 ? `* Denda Izin: -${formatRupiah(izinDeduction)} (${izinDays} hari)\n` : '') +
      (sedekahDeduction > 0 ? `* Sedekah Rutin Team: -${formatRupiah(sedekahDeduction)}\n` : '') +
      `-> Total Potongan: -${formatRupiah(totalDeductions)}\n` +
      `----------------------------------------\n` +
      `*TOTAL GAJI BERSIH (TAKE HOME PAY): ${formatRupiah(netSalary)}*\n` +
      `Terbilang: ${terbilangText}\n` +
      (pendingCommSection || disbursedRmbSection ? `----------------------------------------\nCATATAN KEUANGAN:${pendingCommSection}${disbursedRmbSection}\n` : '') +
      `----------------------------------------\n` +
      `Dokumen sah diterbitkan otomatis melalui ERP AL HIJAZ GARMENT.\n` +
      `Terima kasih atas dedikasi dan kerja keras Anda di AL HIJAZ GARMENT.`;

    const url = createWhatsAppDirectLink(displayPhone, msg);
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/80 p-2 sm:p-6 backdrop-blur-xs overflow-y-auto print:p-0 print:m-0 print:bg-transparent print:static print:overflow-visible print:block print:w-full select-none">
      <div className="relative w-full max-w-3xl rounded-3xl bg-white shadow-2xl border border-slate-200 my-4 sm:my-8 overflow-hidden print:m-0 print:p-0 print:border-none print:shadow-none print:rounded-none print:max-w-none print:w-full">
        
        {/* Top Control Bar (Hidden on Print) */}
        <div className="sticky top-0 z-30 flex flex-col sm:flex-row items-stretch sm:items-center justify-between bg-slate-900 px-6 py-3.5 text-white print:hidden border-b border-slate-800 gap-2">
          <div className="flex items-center gap-2.5">
            <div className={`p-1.5 rounded-lg ${isBorongan ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' : 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'}`}>
              {isBorongan ? <Scissors className="h-4 w-4" /> : <FileCheck2 className="h-4 w-4" />}
            </div>
            <div>
              <span className="text-xs font-bold text-white block">
                {isBorongan ? 'Slip Upah Borongan Sabtuan' : 'Slip Gaji Resmi'}: {employee.name}
              </span>
              <span className="text-[10px] text-slate-400 block font-mono">
                {effectiveDocRefNumber} &bull; Periode {isBorongan ? boronganSummary?.saturdayFormatted : currentMonthYear}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            {isBorongan && (
              <select
                value={selectedSaturday}
                onChange={(e) => setSelectedSaturday(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-white rounded-xl px-2.5 py-1.5 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer"
                title="Pilih Periode Hari Sabtu"
              >
                {saturdayOptions.map((opt) => (
                  <option key={opt.dateStr} value={opt.dateStr}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer shadow-xs"
              title="Cetak Dokumen atau Simpan sebagai PDF A4"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              onClick={handleSendViaWhatsApp}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer shadow-xs"
              title="Kirim Format Rincian Slip Gaji ke WhatsApp Karyawan"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Kirim WhatsApp</span>
            </button>
            <button
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Payslip Body */}
        <div className="p-8 sm:p-10 space-y-6 text-slate-800 bg-white print:p-6" id="printable-payslip">
          
          {/* Top Elegant Brand Stripe */}
          <div 
            className="h-2 w-full bg-gradient-to-r from-slate-950 via-indigo-900 to-slate-900 -mt-2 mb-4 rounded-full" 
            style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
          />

          {/* Kop Surat Resmi AL HIJAZ GARMENT */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-5">
            <div className="flex items-center gap-3.5">
              <OfficialKopSuratLogo size="md" />
              <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-950 leading-tight">
                  AL <span className={isBorongan ? 'text-purple-600' : 'text-indigo-600'}>HIJAZ</span>
                </h1>
                <p className="text-xs font-black text-slate-800 uppercase tracking-wider mt-0.5">
                  AL HIJAZ GARMENT
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Konveksi, Sablon DTF/Plastisol, Bordir Komputer & Apparel Manufacturing
                </p>
                <p className="text-[10px] text-slate-500">
                  Bandung, Jawa Barat &bull; WhatsApp Office: 0821-2233-4455
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className={`inline-block rounded-lg px-3 py-1 text-xs font-black uppercase tracking-wider shadow-2xs ${
                isBorongan 
                  ? 'bg-purple-100 border border-purple-300 text-purple-950'
                  : 'bg-indigo-50 border border-indigo-300 text-indigo-950'
              }`}>
                {isBorongan ? 'SLIP UPAH BORONGAN (SABTUAN)' : 'SLIP GAJI KARYAWAN'}
              </span>
              <p className="text-xs font-black text-slate-900 mt-2">
                Periode: {effectivePeriodLabel}
              </p>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                No: {effectiveDocRefNumber}
              </p>
              <p className="text-[10px] text-slate-400">
                Dicetak: {printDateStr}
              </p>
            </div>
          </div>

          {/* Employee Identity Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-4 border border-slate-200 text-xs">
            {/* Kolom 1: Data Personal */}
            <div className="space-y-2">
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">
                  Nama Lengkap Karyawan:
                </span>
                <span className="font-black text-slate-950 text-sm block">
                  {employee.name}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">
                    NIK KTP:
                  </span>
                  <span className="font-mono font-bold text-slate-800 text-[11px]">
                    {displayNik}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">
                    Nomor WhatsApp:
                  </span>
                  <span className="font-mono font-bold text-slate-800 text-[11px]">
                    {displayPhone}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">
                  Alamat Domisili:
                </span>
                <span className="text-slate-700 text-[11px] block truncate" title={displayAddress}>
                  {displayAddress}
                </span>
              </div>
            </div>

            {/* Kolom 2: Jabatan, Payroll & Rekap Presensi */}
            <div className="space-y-2 sm:border-l sm:border-slate-200 sm:pl-4">
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">
                  Divisi & Jabatan:
                </span>
                <span className="font-black text-indigo-950 text-sm block">
                  {employee.role}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">
                    Status Kontrak:
                  </span>
                  <span className="text-slate-800 font-bold text-[11px]">
                    {isBorongan ? 'Tenaga Borongan Sabtuan' : displayContract}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">
                    Rekening Payroll:
                  </span>
                  <span className="font-mono font-bold text-slate-900 text-[11px]">
                    {displayBankName} {displayBankAccount}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">
                  {isBorongan ? 'Rekapitulasi Output Pcs Sabtuan:' : 'Rekapitulasi Presensi Bulan Ini:'}
                </span>
                {isBorongan ? (
                  <div className="flex items-center gap-1.5 flex-wrap font-bold text-[11px] mt-0.5">
                    <span className="bg-purple-100 text-purple-950 px-2 py-0.5 rounded font-black text-[10px] border border-purple-200">
                      {boronganSummary?.totalPcs || 0} Pcs Selesai
                    </span>
                    <span className="bg-indigo-100 text-indigo-950 px-2 py-0.5 rounded font-black text-[10px] border border-indigo-200">
                      {boronganSummary?.totalSpkCount || 0} SPK Beres
                    </span>
                    <span className="bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded font-bold text-[10px] border border-emerald-200">
                      Sistem Borongan Pcs
                    </span>
                  </div>
                ) : (
                  <span className="font-bold text-slate-900 text-[11px] flex items-center gap-1.5 flex-wrap">
                    <span className="bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded font-black text-[10px]">
                      {employee.workDays} Hari Masuk
                    </span>
                    <span className="bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded font-bold text-[10px]">
                      {employee.overtimeHours} Jam Lembur
                    </span>
                    {alphaDays > 0 && (
                      <span className="bg-rose-100 text-rose-900 px-2 py-0.5 rounded font-bold text-[10px]">
                        {alphaDays} Alpa
                      </span>
                    )}
                    {izinDays > 0 && (
                      <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-bold text-[10px]">
                        {izinDays} Izin
                      </span>
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* FINANCIAL SECTION: CONDITIONAL BORONGAN PIECE-RATE VS MONTHLY REGULAR */}
          {!isBorongan ? (
            /* 1. KARYAWAN BULANAN / HARIAN REGULAR */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
            
            {/* 1. RINCIAN PENGHASILAN (EARNINGS) */}
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50/25 p-4 space-y-2.5">
              <div className="border-b border-emerald-200 pb-2 flex items-center justify-between">
                <span className="text-xs font-black text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                  <Coins className="h-4 w-4 text-emerald-700" />
                  <span>1. Rincian Penghasilan</span>
                </span>
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded">
                  Penerimaan
                </span>
              </div>

              {/* Gaji Pokok */}
              <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                <div>
                  <span className="text-slate-800 font-bold block">Gaji Pokok</span>
                  <span className="text-[10px] text-slate-500">
                    {isDaily ? (
                      `(${employee.workDays} hari masuk x ${formatRupiah(dailyRate)})`
                    ) : isProrated ? (
                      <span className="text-amber-700 font-medium block">
                        Prorata {employee.workDays} hari masuk dari {totalWorkingDays} hari kerja ({formatRupiah(employee.baseSalary)} &times; {employee.workDays}/{totalWorkingDays})
                      </span>
                    ) : (
                      `Gaji Bulanan Penuh (${totalWorkingDays}/${totalWorkingDays} hari kerja)`
                    )}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-slate-900 block">{formatRupiah(computedBaseSalary)}</span>
                  {isProrated && (
                    <span className="text-[10px] text-slate-400 line-through font-mono block">
                      {formatRupiah(employee.baseSalary)}
                    </span>
                  )}
                </div>
              </div>

              {/* Uang Makan Kehadiran */}
              <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                <div>
                  <span className="text-slate-800 font-bold block">Uang Makan Kehadiran</span>
                  <span className="text-[10px] text-emerald-700 font-medium">
                    ({employee.workDays} hari masuk x {formatRupiah(mealRate)}/hari)
                  </span>
                </div>
                <span className="font-mono font-bold text-emerald-700">+{formatRupiah(mealAllowanceTotal)}</span>
              </div>

              {/* Upah Lembur */}
              <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                <div>
                  <span className="text-slate-800 font-bold block">Upah Lembur Resmi</span>
                  <span className="text-[10px] text-slate-500">
                    {employee.overtimeHours > 0 
                      ? `(${employee.overtimeHours} jam lembur disetujui @ Rp 15.000)` 
                      : '0 jam lembur di periode ini'}
                  </span>
                </div>
                <span className="font-mono font-bold text-indigo-700">+{formatRupiah(overtimePay)}</span>
              </div>

              {/* Komisi Penjualan / SPK Lunas (Marketing) */}
              {commissionAmount > 0 && (
                <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                  <div>
                    <span className="text-slate-800 font-bold block">Komisi Penjualan / SPK Lunas</span>
                    <span className="text-[10px] text-emerald-700 font-medium">
                      Cair dari {employee.commissionPaidCount || 0} SPK lunas 100% bulan ini
                    </span>
                  </div>
                  <span className="font-mono font-bold text-emerald-700">+{formatRupiah(commissionAmount)}</span>
                </div>
              )}

              {/* Bonus Desain Mockup ACC (Fariz Arsy) */}
              {designBonusAmount > 0 && (
                <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                  <div>
                    <span className="text-slate-800 font-bold block">Bonus Desain Mockup ACC</span>
                    <span className="text-[10px] text-purple-700 font-medium">
                      Insentif {employee.designApprovedCount || 0} SPK desain telah di-ACC konsumen
                    </span>
                  </div>
                  <span className="font-mono font-bold text-purple-700">+{formatRupiah(designBonusAmount)}</span>
                </div>
              )}

              {/* Bonus Heat Press Kaos, Totebag & Syal (Faisal Akbar) */}
              {pressBonusAmount > 0 && (
                <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                  <div>
                    <span className="text-slate-800 font-bold block">Bonus Heat Press Apparel</span>
                    <span className="text-[10px] text-emerald-700 font-medium">
                      Insentif {employee.pressPcsCount || 0} pcs heat press disetujui
                    </span>
                  </div>
                  <span className="font-mono font-bold text-emerald-700">+{formatRupiah(pressBonusAmount)}</span>
                </div>
              )}

              {/* Klaim Reimbursement Operasional Belum Dicairkan (Siap Masuk Gaji) */}
              {reimburseAmount > 0 && (
                <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                  <div>
                    <span className="text-slate-800 font-bold block">Klaim Reimbursement (Belum Dicairkan)</span>
                    <span className="text-[10px] text-blue-700 font-medium">
                      Penggantian nota belanja/transport disetujui Finance (siap cair bersama gaji)
                    </span>
                  </div>
                  <span className="font-mono font-bold text-blue-700">+{formatRupiah(reimburseAmount)}</span>
                </div>
              )}

              {/* Bonus Prestasi KPI / Karyawan Teladan */}
              {(kpiBonus > 0 || generalBonus > 0) && (
                <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                  <div>
                    <span className="text-slate-800 font-bold block">Bonus Prestasi KPI</span>
                    <span className="text-[10px] text-emerald-700 font-medium">
                      Apresiasi kinerja dan kedisiplinan workshop
                    </span>
                  </div>
                  <span className="font-mono font-bold text-emerald-700">+{formatRupiah(kpiBonus + generalBonus)}</span>
                </div>
              )}

              {/* Reward Disiplin & Presensi Sempurna (+Rp 100.000) */}
              {disciplineReward > 0 && (
                <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-emerald-300 bg-emerald-100/40 px-2 rounded-lg">
                  <div>
                    <span className="text-emerald-950 font-black block flex items-center gap-1">
                      <span>★ Reward Disiplin & Presensi Sempurna</span>
                    </span>
                    <span className="text-[10px] text-emerald-800 font-medium">
                      Bonus kehadiran 100% tepat waktu & selalu masuk bekerja sebulan penuh
                    </span>
                  </div>
                  <span className="font-mono font-black text-emerald-800 self-center">+{formatRupiah(disciplineReward)}</span>
                </div>
              )}

              {/* Subtotal Penghasilan Kotor */}
              <div className="pt-2 border-t-2 border-emerald-300 flex justify-between font-black text-xs text-slate-900">
                <span className="text-emerald-950 uppercase tracking-wider">Total Penghasilan Kotor:</span>
                <span className="font-mono text-emerald-800 text-sm font-black">{formatRupiah(grossEarnings)}</span>
              </div>

              {/* Kotak Transparansi: Reimbursement Telah Ditransfer Langsung (Tidak Masuk Take Home Pay) */}
              {reimburseDisbursedAmount > 0 && (
                <div className="mt-2.5 p-3 rounded-xl bg-blue-50/90 border border-blue-200">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-blue-950 font-black text-[11px] block flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                        <span>Reimbursement Telah Ditransfer Langsung</span>
                      </span>
                      <p className="text-[10px] text-blue-800 mt-1 leading-relaxed">
                        Klaim nota belanja/operasional telah dicairkan/ditransfer langsung oleh Finance selama bulan berjalan. Sesuai aturan penggajian, reimbursement yang sudah cair tidak dimasukkan kembali ke Take Home Pay slip gaji ini.
                      </p>
                    </div>
                    <span className="font-mono font-black text-blue-900 text-xs whitespace-nowrap self-center bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-300">
                      {formatRupiah(reimburseDisbursedAmount)}
                    </span>
                  </div>
                </div>
              )}

              {/* Kotak Transparansi: Komisi Tertahan (Menunggu Pelunasan Konsumen) */}
              {Boolean(employee.commissionPendingAmount && employee.commissionPendingAmount > 0) && (
                <div className="mt-3 p-3 rounded-xl bg-amber-50/90 border border-amber-300">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-amber-950 font-black text-[11px] block flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                        <span>Komisi Tertahan (Menunggu Pelunasan)</span>
                      </span>
                      <p className="text-[10px] text-amber-800 mt-1 leading-relaxed">
                        Terdapat <b>{employee.commissionPendingCount || 0} SPK</b> yang belum dilunasi konsumen. Komisi ini akan otomatis cair dan masuk ke slip gaji begitu konsumen melunasi tagihannya.
                      </p>
                    </div>
                    <span className="font-mono font-black text-amber-900 text-xs whitespace-nowrap self-center bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-300">
                      +{formatRupiah(employee.commissionPendingAmount || 0)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* 2. RINCIAN PEMOTONGAN (DEDUCTIONS) */}
            <div className="rounded-2xl border border-rose-300 bg-rose-50/25 p-4 space-y-2.5">
              <div className="border-b border-rose-200 pb-2 flex items-center justify-between">
                <span className="text-xs font-black text-rose-950 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 text-rose-700" />
                  <span>2. Rincian Pemotongan</span>
                </span>
                <span className="text-[10px] font-bold text-rose-800 bg-rose-100/80 px-2 py-0.5 rounded">
                  Potongan
                </span>
              </div>

              {/* Cicilan Kasbon Karyawan */}
              <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                <div>
                  <span className="text-slate-800 font-bold block">Cicilan Kasbon Aktif</span>
                  <span className="text-[10px] text-slate-500">
                    {cashbonDeduction > 0 ? 'Pemotongan darurat kasbon disetujui' : 'Tidak ada cicilan kasbon aktif'}
                  </span>
                </div>
                <span className={`font-mono font-bold ${cashbonDeduction > 0 ? 'text-rose-700' : 'text-slate-400'}`}>
                  {cashbonDeduction > 0 ? `-${formatRupiah(cashbonDeduction)}` : 'Rp 0'}
                </span>
              </div>

              {/* Denda Keterlambatan Masuk */}
              <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                <div>
                  <span className="text-slate-800 font-bold block">Denda Keterlambatan Masuk</span>
                  <span className="text-[10px] text-slate-500">
                    {computedLateDeduction > 0
                      ? `Telat ${employee.lateMinutes || 0} menit (Skema Resmi Blok 15 Menit)`
                      : 'Tepat waktu / dalam batas toleransi 08:15 WIB'}
                  </span>
                </div>
                <span className={`font-mono font-bold ${computedLateDeduction > 0 ? 'text-rose-700' : 'text-slate-400'}`}>
                  {computedLateDeduction > 0 ? `-${formatRupiah(computedLateDeduction)}` : 'Rp 0'}
                </span>
              </div>

              {/* Denda Alpa (Tanpa Keterangan) */}
              {alphaDays > 0 && (
                <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                  <div>
                    <span className="text-slate-800 font-bold block">Denda Alpa (Tanpa Keterangan)</span>
                    <span className="text-[10px] text-rose-700 font-medium">
                      ({alphaDays} hari x Rp 70.000/hari)
                    </span>
                  </div>
                  <span className="font-mono font-bold text-rose-700">-{formatRupiah(alphaDeduction)}</span>
                </div>
              )}

              {/* Denda Izin Kerja */}
              {izinDays > 0 && (
                <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                  <div>
                    <span className="text-slate-800 font-bold block">Denda Izin Tidak Masuk</span>
                    <span className="text-[10px] text-amber-700 font-medium">
                      ({izinDays} hari x Rp 50.000/hari)
                    </span>
                  </div>
                  <span className="font-mono font-bold text-amber-800">-{formatRupiah(izinDeduction)}</span>
                </div>
              )}

              {/* Denda Sakit Tanpa SKD */}
              {sickWithoutCertDays > 0 && (
                <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                  <div>
                    <span className="text-slate-800 font-bold block">Sakit Tanpa Surat Dokter</span>
                    <span className="text-[10px] text-rose-700 font-medium">
                      ({sickWithoutCertDays} hari x Rp 30.000/hari)
                    </span>
                  </div>
                  <span className="font-mono font-bold text-rose-700">-{formatRupiah(sickWithoutCertDeduction)}</span>
                </div>
              )}

              {/* Sedekah Rutin Team AL HIJAZ */}
              {sedekahDeduction > 0 && (
                <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                  <div>
                    <span className="text-slate-800 font-bold block">Sedekah Rutin Team Workshop</span>
                    <span className="text-[10px] text-emerald-700 font-medium">Alokasi Kas Peduli Panti Asuhan</span>
                  </div>
                  <span className="font-mono font-bold text-emerald-700">-{formatRupiah(sedekahDeduction)}</span>
                </div>
              )}

              {/* Sanksi Disiplin Lain */}
              {otherDeduction > 0 && (
                <div className="flex justify-between text-xs py-1.5 border-b border-dashed border-slate-200">
                  <div>
                    <span className="text-slate-800 font-bold block">Sanksi Disiplin / Potongan Khusus</span>
                  </div>
                  <span className="font-mono font-bold text-rose-700">-{formatRupiah(otherDeduction)}</span>
                </div>
              )}

              {/* Subtotal Pemotongan */}
              <div className="pt-2 border-t-2 border-rose-300 flex justify-between font-black text-xs text-rose-950">
                <span className="uppercase tracking-wider">Total Pemotongan:</span>
                <span className="font-mono text-rose-700 text-sm font-black">-{formatRupiah(totalDeductions)}</span>
              </div>
            </div>
          </div>
          ) : (
            /* 2. TENAGA BORONGAN (PENJAHIT & OPERATOR MEJA POTONG) - UPAH SABTUAN BERBASIS PCS */
            <div className="space-y-4">
              <div className="rounded-2xl border border-purple-300 bg-purple-50/20 p-4 space-y-3">
                <div className="border-b border-purple-200 pb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-purple-950 uppercase tracking-wider flex items-center gap-1.5">
                    <Scissors className="h-4 w-4 text-purple-700" />
                    <span>1. Rincian Pengerjaan Borongan Jahit, Potong & Bikin Pola (Output Selesai)</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenAddManual}
                      className="flex items-center gap-1 rounded-lg bg-purple-700 hover:bg-purple-800 text-white px-2.5 py-1 text-xs font-bold shadow-xs transition-colors cursor-pointer print:hidden"
                      title="Tambah pengerjaan borongan atau lembur/sampel secara manual"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>+ Tambah Manual</span>
                    </button>
                    <span className="text-[10px] font-bold text-purple-900 bg-purple-100 px-2.5 py-0.5 rounded-full border border-purple-300">
                      Piece-Rate Output Pcs & Pola
                    </span>
                  </div>
                </div>

                {boronganSummary && boronganSummary.records.length > 0 ? (
                  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 text-[10px] font-black uppercase tracking-wider border-b border-slate-200">
                          <th className="p-2.5">No</th>
                          <th className="p-2.5">No. SPK & Pelanggan</th>
                          <th className="p-2.5">Model Pakaian</th>
                          <th className="p-2.5">Pengerjaan</th>
                          <th className="p-2.5 text-center">Qty Selesai</th>
                          <th className="p-2.5 text-right">Tarif Satuan</th>
                          <th className="p-2.5 text-right">Subtotal Upah</th>
                          <th className="p-2.5 text-center print:hidden">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {boronganSummary.records.map((rec, idx) => (
                          <tr key={rec.id} className="hover:bg-purple-50/40 transition-colors">
                            <td className="p-2.5 font-bold text-slate-500">{idx + 1}</td>
                            <td className="p-2.5">
                              <span className="font-mono font-bold text-purple-900 block">{rec.spkNumber}</span>
                              {rec.customerName && (
                                <span className="text-[10px] text-slate-500 block">{rec.customerName}</span>
                              )}
                            </td>
                            <td className="p-2.5 font-semibold text-slate-800">
                              <div>{rec.itemModel}</div>
                              {rec.sizeBreakdown && (
                                <span className="text-[10px] font-mono font-bold text-indigo-700 block">
                                  Size: {rec.sizeBreakdown}
                                </span>
                              )}
                            </td>
                            <td className="p-2.5">
                              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black ${
                                rec.workType === 'POLA'
                                  ? 'bg-rose-100 text-rose-900 border border-rose-300'
                                  : rec.workType === 'CUTTING'
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : 'bg-purple-100 text-purple-900 border border-purple-300'
                              }`}>
                                {rec.workTypeLabel}
                              </span>
                            </td>
                            <td className="p-2.5 text-center font-mono font-black text-slate-900">
                              {rec.qtyPcs} {rec.workType === 'POLA' ? 'Size Pola' : 'Pcs'}
                            </td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-700">
                              {formatRupiah(rec.ratePerPcs)} {rec.workType === 'POLA' ? '/ size' : ''}
                            </td>
                            <td className="p-2.5 text-right font-mono font-black text-purple-950">
                              {formatRupiah(rec.totalWage)}
                            </td>
                            <td className="p-2.5 text-center print:hidden">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditRecord(rec)}
                                  className="rounded-lg p-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                                  title="Edit Pengerjaan Ini"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRecord(rec)}
                                  className="rounded-lg p-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                  title="Hapus Pengerjaan Ini"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-purple-50 font-black border-t-2 border-purple-300 text-purple-950 text-xs">
                          <td colSpan={4} className="p-2.5 uppercase tracking-wider">
                            Total Akumulasi Hasil Pcs & Size Pola Beres Minggu Ini
                          </td>
                          <td className="p-2.5 text-center font-mono text-sm text-purple-900">
                            {boronganSummary.totalPcs} Output
                          </td>
                          <td className="p-2.5 text-right text-slate-500 text-[10px]">Subtotal Upah Borongan:</td>
                          <td className="p-2.5 text-right font-mono text-sm text-purple-950">
                            {formatRupiah(boronganSummary.totalPieceRateWage)}
                          </td>
                          <td className="print:hidden"></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                ) : (
                  <div className="p-4 text-center rounded-xl bg-white border border-dashed border-purple-300 text-slate-500 text-xs space-y-2">
                    <p className="font-bold text-slate-700">Belum ada catatan setoran hasil jahit/cutting/pola pada periode hari Sabtu ini.</p>
                    <p className="text-[11px] text-slate-500">
                      Upah dihitung dari setoran pcs & size pola SPK selesai dicairkan setiap hari Sabtu.
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenAddManual}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white px-3 py-1.5 text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>+ Tambah Pekerjaan / Upah Manual</span>
                    </button>
                  </div>
                )}

                {/* Komponen Penghasilan Borongan Mingguan (Upah Pcs + Uang Makan Sabtuan) */}
                <div className="rounded-xl border border-purple-200 bg-white p-3 space-y-2 text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-slate-100">
                    <span className="text-slate-600 font-medium">Subtotal Upah Hasil Pcs & Pola SPK ({boronganSummary?.totalPcs || 0} Output Selesai):</span>
                    <span className="font-mono font-bold text-slate-900">{formatRupiah(boronganSummary?.totalPieceRateWage || 0)}</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-slate-100">
                    <div>
                      <span className="font-bold text-emerald-800 block">Jatah Uang Makan Borongan Mingguan</span>
                      <span className="text-[10px] text-emerald-600">Hak makan operasional penjahit (Rp 50.000 / minggu cair hari Sabtu)</span>
                    </div>
                    <span className="font-mono font-black text-emerald-700">+{formatRupiah(boronganSummary?.weeklyMealAllowance || 50000)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-1 font-black text-purple-950">
                    <span className="uppercase text-[11px] tracking-wider">Total Penghasilan Kotor Sabtuan:</span>
                    <span className="font-mono text-sm">{formatRupiah(boronganSummary?.totalGrossWage || 50000)}</span>
                  </div>
                </div>
              </div>

              {/* Rincian Pemotongan Kasbon Mingguan */}
              <div className="rounded-2xl border border-rose-300 bg-rose-50/20 p-4 space-y-3">
                <div className="border-b border-rose-200 pb-2 flex items-center justify-between">
                  <span className="text-xs font-black text-rose-950 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 text-rose-700" />
                    <span>2. Rincian Pemotongan Kasbon Mingguan</span>
                  </span>
                  <span className="text-[10px] font-bold text-rose-900 bg-rose-100 px-2.5 py-0.5 rounded-full border border-rose-300">
                    Potongan
                  </span>
                </div>
                <div className="rounded-xl border border-rose-200 bg-white p-3 space-y-2 text-xs">
                  <div className="flex justify-between items-center py-1">
                    <div>
                      <span className="font-bold text-slate-800 block">Potongan Kasbon Mingguan</span>
                      <span className="text-[10px] text-slate-500">
                        {boronganSummary && boronganSummary.totalKasbonDeduction > 0
                          ? 'Dipotong otomatis dari upah sabtuan minggu berjalan'
                          : 'Tidak ada kasbon aktif / lunas'}
                      </span>
                    </div>
                    <span className={`font-mono font-black ${boronganSummary && boronganSummary.totalKasbonDeduction > 0 ? 'text-rose-700 text-sm' : 'text-slate-400'}`}>
                      {boronganSummary && boronganSummary.totalKasbonDeduction > 0 ? `-${formatRupiah(boronganSummary.totalKasbonDeduction)}` : 'Rp 0'}
                    </span>
                  </div>
                  {boronganSummary && (boronganSummary.remainingKasbonBalance !== undefined && (boronganSummary.totalKasbonDeduction > 0 || boronganSummary.remainingKasbonBalance > 0)) && (
                    <div className="flex justify-between items-center pt-1 border-t border-slate-100 text-[11px]">
                      <span className="text-slate-500">Sisa Saldo Kasbon Berjalan:</span>
                      <span className="font-mono font-bold text-amber-800">{formatRupiah(boronganSummary.remainingKasbonBalance)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Banner Total Gaji Bersih (Take Home Pay) - Executive Dark Gradient */}
          <div className="rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-5 sm:p-6 text-white shadow-xl border border-indigo-900/50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] sm:text-xs font-black text-indigo-300 uppercase tracking-widest block">
                  {isBorongan ? 'TOTAL UPAH BERSIH DITERIMA SABTU INI (TAKE HOME PAY)' : 'TOTAL GAJI BERSIH DITERIMA (TAKE HOME PAY)'}
                </span>
                <p className="text-2xl sm:text-3xl font-black mt-1 text-white font-mono tracking-tight">
                  {formatRupiah(effectiveNetSalary)}
                </p>
                <p className="text-xs text-indigo-200 italic mt-1 font-medium">
                  Terbilang: &ldquo;{effectiveTerbilangText}&rdquo;
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs px-3.5 py-1.5 font-black inline-flex items-center gap-1.5 shadow-sm">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{isBorongan ? (boronganSummary?.isAllPaid ? 'Sudah Lunas' : 'Siap Ditransfer Sabtu Ini') : 'Siap Ditransfer'}</span>
                </span>
                <span className="block text-[10px] text-slate-400 mt-1 font-mono">
                  {displayBankName} &bull; {displayBankAccount}
                </span>
              </div>
            </div>
          </div>

          {/* Pengesahan Tanda Tangan & Stempel Digital Resmi */}
          <div className="relative pt-6 border-t-2 border-slate-200 mt-6">
            <div className="grid grid-cols-2 text-center text-xs text-slate-700">
              
              {/* Tanda Tangan Penerima (Karyawan) */}
              <div>
                <p className="mb-14 font-semibold text-slate-600">Penerima (Karyawan),</p>
                <p className="font-black text-slate-950 underline text-sm">{employee.name}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{employee.role}</p>
                <p className="text-[9px] text-slate-400 font-mono">ID: {employee.id.toUpperCase()}</p>
              </div>

              {/* Tanda Tangan Mengetahui (Finance & HRD) */}
              <div className="relative">
                <p className="mb-14 font-semibold text-slate-600">Mengetahui (Finance & Management),</p>

                {/* Stempel Digital Berwarna Resmi AL HIJAZ GARMENT */}
                <div className="absolute top-1 left-1/2 -translate-x-1/2 pointer-events-none opacity-90 rotate-[-10deg] select-none">
                  <div className="border-3 border-indigo-700 rounded-2xl px-4 py-1.5 text-indigo-800 bg-white/80 backdrop-blur-2xs shadow-xs text-center">
                    <span className="text-[9px] font-black tracking-widest block uppercase text-indigo-900">
                      AL HIJAZ GARMENT
                    </span>
                    <span className="text-xs font-black text-rose-700 tracking-wider block">
                      VERIFIED OFFICIAL
                    </span>
                    <span className="text-[8px] font-bold text-indigo-950 block font-mono">
                      FINANCE & HRD DEPARTMENT
                    </span>
                  </div>
                </div>

                <p className="font-black text-slate-950 underline text-sm">{OFFICIAL_SIGNERS.FINANCE.name}</p>
                <p className="text-[10px] text-slate-600 mt-0.5">{OFFICIAL_SIGNERS.HRD.position}</p>
                <p className="text-[9px] text-slate-400">{OFFICIAL_SIGNERS.HRD.company}</p>
              </div>
            </div>

            {/* Document Hash & Keabsahan Otentikasi */}
            <div className="mt-8 pt-3 border-t border-dashed border-slate-300 flex items-center justify-between text-[10px] text-slate-500">
              <div className="flex items-center gap-2">
                <span className="font-mono bg-slate-100 px-2 py-0.5 rounded font-bold text-slate-800 border border-slate-200">
                  DOC-ID: {effectiveDocRefNumber}
                </span>
                <span className="hidden sm:inline">
                  Dokumen sah diterbitkan otomatis melalui ERP AL HIJAZ GARMENT
                </span>
              </div>
              <span className="font-bold text-emerald-800 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                <span>Autentikasi Payroll Terverifikasi</span>
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Control Bar (Hidden on Print) */}
        <div className="flex items-center justify-between bg-slate-50 px-6 py-4 border-t border-slate-200 print:hidden">
          <span className="text-xs text-slate-500 font-medium">
            Status: <b className="text-slate-800">{isBorongan ? (boronganSummary?.isAllPaid ? 'Lunas / Sudah Ditransfer' : 'Upah Sabtuan Siap Dicairkan') : 'Dokumen Siap Dicairkan'}</b>
          </span>
          <div className="flex items-center gap-2.5">
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              onClick={() => {
                if (isBorongan) {
                  markWeeklyBoronganAsPaid(employee.name, selectedSaturday);
                  disburseBoronganRecordsToFinance(boronganSummary?.records || [], employee.name, displayBankName, selectedSaturday);
                } else {
                  disburseMonthlySalaryToFinance(employee, effectiveNetSalary, displayBankName, periodMonth, effectiveDocRefNumber);
                }
                onMarkAsPaid(employee.id, effectiveNetSalary);
                alert(`Upah/Gaji ${employee.name} sebesar ${formatRupiah(effectiveNetSalary)} telah berhasil dibukukan ke Kas Keluar & disinkronkan ke Keuangan serta Laporan Laba Rugi!`);
                onClose();
              }}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-black text-white shadow-md flex items-center gap-2 cursor-pointer transition-all active:scale-98"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Tandai Sudah Ditransfer & Catat Kas Keluar</span>
            </button>
          </div>
        </div>

        {/* MODAL EDIT PENGERJAAN BORONGAN */}
        {editingBoronganRecord && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs print:hidden">
            <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Pencil className="h-5 w-5 text-purple-400" />
                  <div>
                    <h3 className="text-sm font-black tracking-tight text-white">Edit Rincian Pengerjaan Borongan</h3>
                    <p className="text-[11px] text-purple-200">{employee.name} &bull; {editingBoronganRecord.spkNumber}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingBoronganRecord(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEditRecord} className="p-6 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      No. SPK *
                    </label>
                    <input
                      type="text"
                      value={editBoronganFormData.spkNumber}
                      onChange={(e) => setEditBoronganFormData({ ...editBoronganFormData, spkNumber: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 shadow-2xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Pelanggan
                    </label>
                    <input
                      type="text"
                      value={editBoronganFormData.customerName}
                      onChange={(e) => setEditBoronganFormData({ ...editBoronganFormData, customerName: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 shadow-2xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Model Pakaian *
                  </label>
                  <input
                    type="text"
                    value={editBoronganFormData.itemModel}
                    onChange={(e) => setEditBoronganFormData({ ...editBoronganFormData, itemModel: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Jenis Pengerjaan
                    </label>
                    <select
                      value={editBoronganFormData.workType}
                      onChange={(e) => setEditBoronganFormData({ ...editBoronganFormData, workType: e.target.value as any })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs cursor-pointer"
                    >
                      <option value="JAHIT">Operator Jahit (Sewing)</option>
                      <option value="CUTTING">Meja Potong (Cutting)</option>
                      <option value="POLA">Bikin Pola Master (Per Size)</option>
                      <option value="FINISHING">Finishing & Packing</option>
                      <option value="SABLON_BORDIR">Sablon / Bordir</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Rincian Size / Ukuran
                    </label>
                    <input
                      type="text"
                      value={editBoronganFormData.sizeBreakdown}
                      onChange={(e) => setEditBoronganFormData({ ...editBoronganFormData, sizeBreakdown: e.target.value })}
                      placeholder="Misal: S 20, M 15"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 shadow-2xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Qty Selesai ({editBoronganFormData.workType === 'POLA' ? 'Size' : 'Pcs'}) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={editBoronganFormData.qtyPcs}
                      onChange={(e) => setEditBoronganFormData({ ...editBoronganFormData, qtyPcs: Math.max(1, parseInt(e.target.value) || 0) })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 shadow-2xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tarif Satuan (Rp) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      value={editBoronganFormData.ratePerPcs}
                      onChange={(e) => setEditBoronganFormData({ ...editBoronganFormData, ratePerPcs: Math.max(0, parseInt(e.target.value) || 0) })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 shadow-2xs"
                      required
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-purple-50 p-3 border border-purple-200 flex items-center justify-between text-xs">
                  <span className="font-bold text-purple-900">Subtotal Upah Dihitung:</span>
                  <span className="font-mono font-black text-purple-950 text-sm">
                    {formatRupiah((Number(editBoronganFormData.qtyPcs) || 0) * (Number(editBoronganFormData.ratePerPcs) || 0))}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Catatan Tambahan
                  </label>
                  <input
                    type="text"
                    value={editBoronganFormData.notes}
                    onChange={(e) => setEditBoronganFormData({ ...editBoronganFormData, notes: e.target.value })}
                    placeholder="Catatan pengerjaan atau alasan penyesuaian"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-2xs"
                  />
                </div>

                <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      handleDeleteRecord(editingBoronganRecord);
                      setEditingBoronganRecord(null);
                    }}
                    className="rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 px-3.5 py-2 text-xs font-bold text-rose-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    <span>Hapus Baris Ini</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingBoronganRecord(null)}
                      className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-purple-700 hover:bg-purple-800 px-5 py-2 text-xs font-black text-white shadow-sm cursor-pointer"
                    >
                      Simpan Perubahan
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL TAMBAH PENGERJAAN BORONGAN MANUAL */}
        {isAddManualOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs print:hidden">
            <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 px-6 py-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    <Plus className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black tracking-tight text-white">Tambah Pengerjaan / Upah Manual</h3>
                    <p className="text-[11px] text-purple-200">{employee.name} &bull; Periode Sabtu: {selectedSaturday}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddManualOpen(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveAddManual} className="p-6 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      No. SPK / Keterangan *
                    </label>
                    <input
                      type="text"
                      value={addManualFormData.spkNumber}
                      onChange={(e) => setAddManualFormData({ ...addManualFormData, spkNumber: e.target.value })}
                      placeholder="Misal: SPK-MANUAL / Sampel"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 shadow-2xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Pelanggan / Konsumen
                    </label>
                    <input
                      type="text"
                      value={addManualFormData.customerName}
                      onChange={(e) => setAddManualFormData({ ...addManualFormData, customerName: e.target.value })}
                      placeholder="Internal AL HIJAZ / Konsumen"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 shadow-2xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Model Pakaian / Jenis Tambahan *
                  </label>
                  <input
                    type="text"
                    value={addManualFormData.itemModel}
                    onChange={(e) => setAddManualFormData({ ...addManualFormData, itemModel: e.target.value })}
                    placeholder="Misal: Jahit Sampel Master / Korsa Tambahan"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Jenis Pengerjaan
                    </label>
                    <select
                      value={addManualFormData.workType}
                      onChange={(e) => setAddManualFormData({ ...addManualFormData, workType: e.target.value as any })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs cursor-pointer"
                    >
                      <option value="JAHIT">Operator Jahit (Sewing)</option>
                      <option value="CUTTING">Meja Potong (Cutting)</option>
                      <option value="POLA">Bikin Pola Master (Per Size)</option>
                      <option value="FINISHING">Finishing & Packing</option>
                      <option value="SABLON_BORDIR">Sablon / Bordir</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Rincian Size / Ukuran
                    </label>
                    <input
                      type="text"
                      value={addManualFormData.sizeBreakdown}
                      onChange={(e) => setAddManualFormData({ ...addManualFormData, sizeBreakdown: e.target.value })}
                      placeholder="Misal: L 10 atau All Size"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 shadow-2xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Qty Selesai ({addManualFormData.workType === 'POLA' ? 'Size' : 'Pcs'}) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={addManualFormData.qtyPcs}
                      onChange={(e) => setAddManualFormData({ ...addManualFormData, qtyPcs: Math.max(1, parseInt(e.target.value) || 0) })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 shadow-2xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tarif Satuan (Rp) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      value={addManualFormData.ratePerPcs}
                      onChange={(e) => setAddManualFormData({ ...addManualFormData, ratePerPcs: Math.max(0, parseInt(e.target.value) || 0) })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 shadow-2xs"
                      required
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-purple-50 p-3 border border-purple-200 flex items-center justify-between text-xs">
                  <span className="font-bold text-purple-900">Total Upah Ditambahkan:</span>
                  <span className="font-mono font-black text-purple-950 text-sm">
                    {formatRupiah((Number(addManualFormData.qtyPcs) || 0) * (Number(addManualFormData.ratePerPcs) || 0))}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Catatan Pekerjaan
                  </label>
                  <input
                    type="text"
                    value={addManualFormData.notes}
                    onChange={(e) => setAddManualFormData({ ...addManualFormData, notes: e.target.value })}
                    placeholder="Misal: Jahit sampel ACC konsumen / lembur khusus"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-2xs"
                  />
                </div>

                <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsAddManualOpen(false)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-purple-700 hover:bg-purple-800 px-5 py-2 text-xs font-black text-white shadow-sm cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tambahkan ke Slip Gaji</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
