'use client';

import React, { useState, useMemo, useRef } from 'react';
import { 
  Users, 
  UserPlus, 
  Search, 
  Filter, 
  CreditCard, 
  Building2, 
  Calendar, 
  KeyRound, 
  Eye, 
  EyeOff, 
  Copy, 
  Check, 
  Edit3, 
  Trash2, 
  ShieldCheck, 
  Phone, 
  MapPin, 
  BadgeCheck, 
  FileText, 
  Download, 
  Printer, 
  Sparkles,
  QrCode,
  X,
  Camera,
  RotateCcw,
  Upload,
  Coins,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Briefcase,
  Clock,
  LayoutGrid,
  List,
  RefreshCw
} from 'lucide-react';
import { 
  ArmeyOfficialEmployee, 
  getOfficialEmployees, 
  saveOfficialEmployees,
  deleteOfficialEmployee,
  updateEmployeeBiometrics,
  updateEmployeeSalary,
  resetOfficialEmployeesToFresh,
  syncOfficialEmployeesFromServer,
  startRealtimeEmployeeSync
} from '@/lib/officialEmployeesData';
import { syncProductionDataWithOfficialEmployees } from '@/lib/productionFloorService';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import { DataTablePagination } from '@/components/common/DataTablePagination';

interface OfficialEmployeeDatabaseViewProps {
  currentRole: UserRole;
  onSelectEmployeeForLogin?: (employee: ArmeyOfficialEmployee) => void;
}

export const DIVISION_OPTIONS: { value: UserRole; label: string; badgeColor: string }[] = [
  // Divisi Manajerial & Kantor
  { value: 'owner', label: 'Owner / CEO', badgeColor: 'bg-amber-100 text-amber-900 border-amber-300' },
  { value: 'admin', label: 'Admin & Keuangan', badgeColor: 'bg-blue-100 text-blue-900 border-blue-300' },
  { value: 'marketing', label: 'Marketing & Sales', badgeColor: 'bg-orange-100 text-orange-900 border-orange-300' },
  { value: 'desain', label: 'Desain & Mockup', badgeColor: 'bg-pink-100 text-pink-900 border-pink-300' },
  { value: 'purchasing', label: 'Purchasing & Shipping (Bahan Baku & Ekspedisi)', badgeColor: 'bg-teal-100 text-teal-900 border-teal-300' },
  { value: 'digital_marketing', label: 'Digital Marketing & Ads', badgeColor: 'bg-cyan-100 text-cyan-900 border-cyan-300' },
  { value: 'content', label: 'Konten Kreator (Harian 85k)', badgeColor: 'bg-rose-100 text-rose-900 border-rose-300' },

  // Divisi Khusus Lantai Produksi & Workshop
  { value: 'produksi', label: 'Kepala Produksi Pabrik (All Line)', badgeColor: 'bg-purple-100 text-purple-900 border-purple-300' },
  { value: 'cutting', label: 'Divisi Cutting', badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  { value: 'sewing', label: 'Sewing', badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300' },
  { value: 'cutting_sewing', label: 'Cutting & Sewing', badgeColor: 'bg-violet-100 text-violet-900 border-violet-300' },
  { value: 'lobang_kancing', label: 'Lobang Kancing', badgeColor: 'bg-sky-100 text-sky-900 border-sky-300' },
  { value: 'steam', label: 'Steam', badgeColor: 'bg-cyan-100 text-cyan-900 border-cyan-300' },
  { value: 'packing', label: 'Packing', badgeColor: 'bg-yellow-100 text-yellow-900 border-yellow-300' },
  { value: 'buang_benang', label: 'Buang Benang', badgeColor: 'bg-lime-100 text-lime-900 border-lime-300' },
  { value: 'finishing', label: 'Finishing', badgeColor: 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300' },
];

export function getDivisionInfo(division?: string): { value: string; label: string; badgeColor: string } {
  if (!division) {
    return { value: 'produksi', label: 'Produksi', badgeColor: 'bg-purple-100 text-purple-900 border-purple-300' };
  }
  const effective = division === 'shipping' ? 'purchasing' : division;
  const found = DIVISION_OPTIONS.find(
    (d) => d.value.toLowerCase() === effective.toLowerCase() || d.label.toLowerCase() === effective.toLowerCase()
  );
  if (found) return found;
  return {
    value: division,
    label: division,
    badgeColor: 'bg-purple-50 text-purple-900 border-purple-200',
  };
}

// Helper: Menghitung Lama Bekerja secara Dinamis dari Tanggal Masuk (Join Date)
export function calculateTenure(joinDateStr?: string): string {
  if (!joinDateStr) return '-';
  const join = new Date(joinDateStr);
  if (isNaN(join.getTime())) return '-';
  const now = new Date();
  
  let years = now.getFullYear() - join.getFullYear();
  let months = now.getMonth() - join.getMonth();
  let days = now.getDate() - join.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const parts = [];
  if (years > 0) parts.push(`${years} Thn`);
  if (months > 0) parts.push(`${months} Bln`);
  if (parts.length === 0 || (years === 0 && months === 0)) {
    parts.push(`${Math.max(1, days)} Hari`);
  }
  return parts.join(' ');
}

export const OfficialEmployeeDatabaseView: React.FC<OfficialEmployeeDatabaseViewProps> = ({
  currentRole,
  onSelectEmployeeForLogin,
}) => {
  const [employees, setEmployees] = useState<ArmeyOfficialEmployee[]>(() => getOfficialEmployees());
  const [viewMode, setViewMode] = useState<'CARDS' | 'TABLE'>('CARDS');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivisionFilter, setSelectedDivisionFilter] = useState<string>('ALL');
  const [showPasswordMap, setShowPasswordMap] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSyncingServer, setIsSyncingServer] = useState(false);

  // Sinkronisasi Real-Time Otomatis dengan Server Cloud & Semua Perangkat (HP / Laptop)
  React.useEffect(() => {
    const handleUpdate = () => {
      setEmployees(getOfficialEmployees());
    };

    window.addEventListener('armey-employees-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);

    // Jalankan sinkronisasi awal dan polling otomatis (tiap 3 detik)
    const stopSync = startRealtimeEmployeeSync(3000);

    return () => {
      window.removeEventListener('armey-employees-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
      stopSync();
    };
  }, []);

  const handleManualSync = async () => {
    setIsSyncingServer(true);
    await syncOfficialEmployeesFromServer();
    setEmployees(getOfficialEmployees());
    setTimeout(() => setIsSyncingServer(false), 600);
  };

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<ArmeyOfficialEmployee | null>(null);
  const [idCardEmployee, setIdCardEmployee] = useState<ArmeyOfficialEmployee | null>(null);

  // Modal Face Enrollment Biometrik HRD
  const [faceEnrollEmployee, setFaceEnrollEmployee] = useState<ArmeyOfficialEmployee | null>(null);
  const [capturedEnrollPhoto, setCapturedEnrollPhoto] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoEnrollRef = useRef<HTMLVideoElement | null>(null);
  const streamEnrollRef = useRef<MediaStream | null>(null);
  const enrollFileInputRef = useRef<HTMLInputElement | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);

  // Modal Edit Gaji Cepat
  const [salaryEditEmployee, setSalaryEditEmployee] = useState<ArmeyOfficialEmployee | null>(null);
  const [editBaseSalaryInput, setEditBaseSalaryInput] = useState<number>(2500000);
  const [editMealAllowanceInput, setEditMealAllowanceInput] = useState<number>(8500);
  const [editIsDailyInput, setEditIsDailyInput] = useState<boolean>(false);
  const [editDailyRateInput, setEditDailyRateInput] = useState<number>(85000);

  // Divisi Kustom State
  const [isCustomDivision, setIsCustomDivision] = useState(false);
  const [customDivisionText, setCustomDivisionText] = useState('');

  // Form State
  const [formData, setFormData] = useState<Partial<ArmeyOfficialEmployee>>({
    id: '',
    fullName: '',
    address: '',
    nik: '',
    joinDate: new Date().toISOString().split('T')[0],
    contractDuration: '1 Tahun',
    employmentStatus: 'PKWT',
    salaryType: 'BULANAN',
    bankName: 'BCA',
    bankAccount: '',
    bankHolder: '',
    position: '',
    division: 'produksi',
    username: '',
    password: '',
    status: 'AKTIF',
    phone: '',
    email: '',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80',
    baseSalary: 2500000,
    mealAllowancePerDay: 8500,
    isDaily: false,
    dailyRate: 85000,
  });

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawUrl = event.target?.result as string;
      if (rawUrl) {
        setFormData((prev) => ({ ...prev, avatar: rawUrl }));
      }
    };
    reader.readAsDataURL(file);
  };

  const togglePasswordVisibility = (empId: string) => {
    setShowPasswordMap((prev) => ({ ...prev, [empId]: !prev[empId] }));
  };

  const handleCopyCredentials = (emp: ArmeyOfficialEmployee) => {
    const text = `*KREDENSIAL LOGIN AL HIJAZ ERP*\nNama: ${emp.fullName}\nDivisi: ${emp.position}\nUsername: ${emp.username}\nPassword: ${emp.password}\nPortal: ${window.location.origin}`;
    navigator.clipboard.writeText(text);
    setCopiedId(emp.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Reset page when filter changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedDivisionFilter]);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const matchSearch =
        emp.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.nik.includes(searchQuery) ||
        emp.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.position.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.phone.includes(searchQuery);

      const matchDivision =
        selectedDivisionFilter === 'ALL' ||
        (selectedDivisionFilter === 'purchasing'
          ? ['purchasing', 'shipping'].includes(emp.division)
          : emp.division === selectedDivisionFilter);

      return matchSearch && matchDivision;
    });
  }, [employees, searchQuery, selectedDivisionFilter]);

  const paginatedEmployees = useMemo(() => {
    if (pageSize >= 999999) return filteredEmployees;
    const startIndex = (currentPage - 1) * pageSize;
    return filteredEmployees.slice(startIndex, startIndex + pageSize);
  }, [filteredEmployees, currentPage, pageSize]);

  const handleOpenAddModal = () => {
    setEditingEmployee(null);
    setIsCustomDivision(false);
    setCustomDivisionText('');
    const newEmpId = `ARM-EMP-${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 90)}`;
    setFormData({
      id: newEmpId,
      fullName: '',
      phone: '',
      address: '',
      nik: '',
      joinDate: new Date().toISOString().split('T')[0],
      contractDuration: '1 Tahun',
      employmentStatus: 'PKWT',
      salaryType: 'BULANAN',
      bankName: 'BCA',
      bankAccount: '',
      bankHolder: '',
      position: '',
      division: 'produksi',
      username: '',
      password: 'AL HIJAZ' + Math.floor(1000 + Math.random() * 9000),
      status: 'AKTIF',
      email: '',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80',
      baseSalary: 2500000,
      mealAllowancePerDay: 8500,
      isDaily: false,
      dailyRate: 85000,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (emp: ArmeyOfficialEmployee) => {
    setEditingEmployee(emp);
    const isStandard = DIVISION_OPTIONS.some((d) => d.value.toLowerCase() === (emp.division || '').toLowerCase());
    if (!isStandard && emp.division) {
      setIsCustomDivision(true);
      setCustomDivisionText(emp.division);
    } else {
      setIsCustomDivision(false);
      setCustomDivisionText('');
    }
    const inferredStatus = emp.employmentStatus || (emp.contractDuration?.toLowerCase().includes('tetap') ? 'TETAP' : emp.contractDuration?.toLowerCase().includes('lepas') ? 'BURUH_LEPAS' : 'PKWT');
    const inferredSalaryType = emp.salaryType || (emp.isDaily ? 'HARIAN' : 'BULANAN');
    setFormData({
      ...emp,
      salaryType: inferredSalaryType,
      employmentStatus: inferredStatus,
    });
    setIsModalOpen(true);
  };

  // Face Enrollment Camera Controls
  const startEnrollCamera = async () => {
    try {
      if (streamEnrollRef.current) {
        streamEnrollRef.current.getTracks().forEach((t) => t.stop());
        streamEnrollRef.current = null;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamEnrollRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoEnrollRef.current) {
          videoEnrollRef.current.srcObject = stream;
          videoEnrollRef.current.play().catch(() => {});
        }
      }, 60);
    } catch (e) {
      console.warn('Gagal akses kamera:', e);
      setCameraActive(false);
    }
  };

  // Otomatis buka kamera saat modal biometrik dibuka
  React.useEffect(() => {
    if (faceEnrollEmployee && !capturedEnrollPhoto) {
      startEnrollCamera();
    }
  }, [faceEnrollEmployee]);

  const stopEnrollCamera = () => {
    if (streamEnrollRef.current) {
      streamEnrollRef.current.getTracks().forEach((t) => t.stop());
      streamEnrollRef.current = null;
    }
    setCameraActive(false);
  };

  const captureEnrollSnap = () => {
    if (!videoEnrollRef.current) return;
    const video = videoEnrollRef.current;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    const size = Math.min(vw, vh);
    const startX = (vw - size) / 2;
    const startY = (vh - size) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, startX, startY, size, size, 0, 0, 256, 256);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      setCapturedEnrollPhoto(dataUrl);
      stopEnrollCamera();
    }
  };

  const handleEnrollPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawUrl = event.target?.result as string;
      if (rawUrl) {
        const img = new Image();
        img.onload = () => {
          const size = Math.min(img.width, img.height);
          const startX = (img.width - size) / 2;
          const startY = (img.height - size) / 2;
          const canvas = document.createElement('canvas');
          canvas.width = 256;
          canvas.height = 256;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, startX, startY, size, size, 0, 0, 256, 256);
            const optimized = canvas.toDataURL('image/jpeg', 0.82);
            setCapturedEnrollPhoto(optimized);
          } else {
            setCapturedEnrollPhoto(rawUrl);
          }
          stopEnrollCamera();
        };
        img.src = rawUrl;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveFaceEnrollment = () => {
    if (!faceEnrollEmployee || !capturedEnrollPhoto) return;
    const updated = updateEmployeeBiometrics(faceEnrollEmployee.id, capturedEnrollPhoto);
    setEmployees(updated);
    stopEnrollCamera();
    setFaceEnrollEmployee(null);
    setCapturedEnrollPhoto(null);
    alert(`✓ Biometrik wajah resmi ${faceEnrollEmployee.fullName} berhasil didaftarkan di sistem HRD!`);
  };

  // Quick Salary Edit Save
  const handleOpenSalaryEdit = (emp: ArmeyOfficialEmployee) => {
    setSalaryEditEmployee(emp);
    setEditBaseSalaryInput(emp.baseSalary);
    setEditMealAllowanceInput(emp.mealAllowancePerDay || 8500);
    setEditIsDailyInput(Boolean(emp.isDaily));
    setEditDailyRateInput(emp.dailyRate || (emp.isDaily ? emp.baseSalary : 85000));
  };

  const handleSaveSalaryEdit = () => {
    if (!salaryEditEmployee) return;
    const updated = updateEmployeeSalary(
      salaryEditEmployee.id,
      editBaseSalaryInput,
      editMealAllowanceInput,
      editIsDailyInput ? editDailyRateInput : undefined
    );
    setEmployees(updated);
    setSalaryEditEmployee(null);
    alert(`✓ Data gaji dan uang makan ${salaryEditEmployee.fullName} berhasil disesuaikan!`);
  };

  const handleDeleteEmployee = async (empId: string) => {
    if (confirm('Yakin ingin menghapus data karyawan resmi ini dari database AL HIJAZ?')) {
      const updated = await deleteOfficialEmployee(empId);
      setEmployees(updated);
    }
  };

  const handleClearDefaultEmployees = () => {
    if (confirm('⚠️ HAPUS SEMUA DATA BAWAAN KARYAWAN?\n\nSemua data dummy karyawan akan dibersihkan agar Anda dapat menginput karyawan baru yang sebenarnya. Akun Master Owner akan tetap tersedia untuk login & kelola ERP.\n\nLanjutkan?')) {
      const fresh = resetOfficialEmployeesToFresh();
      setEmployees(fresh);
      alert('✓ Semua data bawaan karyawan berhasil dibersihkan! Anda sekarang dapat menambahkan data karyawan baru dengan tombol "+ Tambah Karyawan Baru".');
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.nik || !formData.address || !formData.username) {
      alert('Mohon lengkapi Nama Lengkap, NIK 16 digit, Alamat Lengkap, dan Username Login!');
      return;
    }

    if (isCustomDivision && !customDivisionText.trim()) {
      alert('Mohon ketikkan nama divisi kustom pilihan Anda!');
      return;
    }

    const finalDivision = (isCustomDivision ? customDivisionText.trim() : formData.division) || 'produksi';

    if (editingEmployee) {
      const updated = employees.map((emp) =>
        emp.id === editingEmployee.id ? ({
          ...emp,
          ...formData,
          division: finalDivision as UserRole,
          baseSalary: formData.salaryType === 'BORONGAN' ? 0 : Number(formData.baseSalary || 0),
          mealAllowancePerDay: formData.salaryType === 'BORONGAN' ? 50000 : Number(formData.mealAllowancePerDay || 8500),
          isDaily: formData.salaryType === 'HARIAN' || Boolean(formData.isDaily),
        } as ArmeyOfficialEmployee) : emp
      );
      setEmployees(updated);
      await saveOfficialEmployees(updated);
      if (typeof window !== 'undefined') {
        syncProductionDataWithOfficialEmployees();
        window.dispatchEvent(new Event('armey_official_employees_updated'));
        window.dispatchEvent(new Event('armey_production_workstations_updated'));
        window.dispatchEvent(new Event('armey_production_jobs_updated'));
      }
    } else {
      const newEmpId = formData.id?.trim() || `ARM-EMP-${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 90)}`;
      const isBorongan = formData.salaryType === 'BORONGAN';
      const newEmp: ArmeyOfficialEmployee = {
        id: newEmpId,
        fullName: formData.fullName || '',
        phone: formData.phone || '',
        address: formData.address || '',
        nik: formData.nik || '',
        joinDate: formData.joinDate || new Date().toISOString().split('T')[0],
        contractDuration: formData.contractDuration || (isBorongan ? 'Borongan Sabtuan' : '1 Tahun (PKWT)'),
        employmentStatus: formData.employmentStatus || (isBorongan ? 'BURUH_LEPAS' : 'PKWT'),
        salaryType: (formData.salaryType as any) || (formData.isDaily ? 'HARIAN' : 'BULANAN'),
        bankName: formData.bankName || 'BCA',
        bankAccount: formData.bankAccount || '',
        bankHolder: formData.bankHolder || formData.fullName || '',
        position: formData.position || (isBorongan ? 'Penjahit Borongan' : 'Staf Produksi'),
        division: finalDivision as UserRole,
        username: formData.username || '',
        password: formData.password || 'armey2026',
        status: (formData.status as any) || 'AKTIF',
        email: formData.email || '',
        avatar: formData.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80',
        baseSalary: isBorongan ? 0 : (formData.baseSalary !== undefined && formData.baseSalary !== null && !isNaN(Number(formData.baseSalary)) ? Number(formData.baseSalary) : 2500000),
        mealAllowancePerDay: isBorongan ? 50000 : (Number(formData.mealAllowancePerDay) || 8500),
        isDaily: formData.salaryType === 'HARIAN' || Boolean(formData.isDaily),
        dailyRate: Number(formData.dailyRate) || 85000,
        enrolledFaceUrl: formData.avatar,
      };
      const updated = [newEmp, ...employees];
      setEmployees(updated);
      await saveOfficialEmployees(updated);
      if (typeof window !== 'undefined') {
        syncProductionDataWithOfficialEmployees();
        window.dispatchEvent(new Event('armey_official_employees_updated'));
        window.dispatchEvent(new Event('armey_production_workstations_updated'));
        window.dispatchEvent(new Event('armey_production_jobs_updated'));
      }
    }

    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Database Induk Karyawan & Biometrik Wajah AL HIJAZ
            </h2>
            <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5 border border-emerald-300">
              Master HRD & Gaji Otomatis
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Manajemen data SDM, Pendaftaran Biometrik Wajah Absen Vermuk, Penyesuaian Gaji Pokok & Uang Makan (Rp 8.500/hari).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleClearDefaultEmployees}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition-all cursor-pointer shadow-xs active:scale-95"
            title="Hapus semua data dummy bawaan untuk mulai data baru"
          >
            <Trash2 className="h-4 w-4 text-rose-600" />
            <span>Bersihkan Data Bawaan</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-md shadow-purple-700/20 transition-all cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>+ Tambah Karyawan Resmi</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards Eksekutif */}
      {(() => {
        const boronganWorkers = employees.filter(
          (e) => e.salaryType === 'BORONGAN' || 
                 e.division?.toLowerCase().includes('jahit') || 
                 e.division?.toLowerCase().includes('cutting') || 
                 e.position?.toLowerCase().includes('jahit') || 
                 e.position?.toLowerCase().includes('cutting')
        );
        const fixedStaff = employees.filter(
          (e) => e.salaryType === 'BULANAN' || (!e.isDaily && e.salaryType !== 'BORONGAN')
        );
        const faceEnrolled = employees.filter((e) => Boolean(e.enrolledFaceUrl));

        return (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Total SDM Terdaftar</span>
              <p className="text-2xl font-black text-slate-900 mt-1">{employees.length} Orang</p>
              <span className="text-[10px] text-emerald-700 font-bold mt-1 inline-block">100% Terenkripsi & Lengkap NIK</span>
            </div>
            <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 shadow-xs">
              <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">Staff Bulanan & Tetap</span>
              <p className="text-2xl font-black text-blue-900 mt-1">{fixedStaff.length} Orang</p>
              <span className="text-[10px] text-blue-700 font-bold mt-1 inline-block">Kantor & Manajemen Workshop</span>
            </div>
            <div className="rounded-2xl border border-purple-200 bg-purple-50/50 p-4 shadow-xs">
              <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider block">Penjahit & Cutting Sabtuan</span>
              <p className="text-2xl font-black text-purple-900 mt-1">{boronganWorkers.length} Orang</p>
              <span className="text-[10px] text-purple-700 font-bold mt-1 inline-block">Upah Borongan Pcs Tiap Sabtu</span>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Biometrik Wajah Aktif</span>
              <p className="text-2xl font-black text-emerald-700 mt-1">{faceEnrolled.length} Terdaftar</p>
              <span className="text-[10px] text-emerald-700 font-bold mt-1 inline-block">Presensi Vermuk GPS Radius 50m</span>
            </div>
          </div>
        );
      })()}

      {/* Search, Filter Bar & View Mode Toggle */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama karyawan, NIK, username, jabatan, atau no HP..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-purple-600 bg-slate-50 focus:bg-white transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedDivisionFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              selectedDivisionFilter === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Semua ({employees.length})
          </button>
          {DIVISION_OPTIONS.map((opt) => {
            const count = employees.filter((e) => e.division === opt.value).length;
            if (count === 0) return null;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSelectedDivisionFilter(opt.value)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  selectedDivisionFilter === opt.value
                    ? 'bg-purple-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {opt.label} ({count})
              </button>
            );
          })}
          {/* Custom divisions pills */}
          {Array.from(new Set(employees.map(e => e.division)))
            .filter(div => Boolean(div) && !DIVISION_OPTIONS.some(o => o.value === div))
            .map((customDiv) => {
              const count = employees.filter((e) => e.division === customDiv).length;
              if (count === 0) return null;
              return (
                <button
                  key={customDiv}
                  type="button"
                  onClick={() => setSelectedDivisionFilter(customDiv)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    selectedDivisionFilter === customDiv
                      ? 'bg-purple-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {customDiv} ({count})
                </button>
              );
            })}
        </div>

        {/* Dual View Mode Switcher */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0 self-end lg:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('CARDS')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'CARDS'
                ? 'bg-white text-purple-900 shadow-2xs font-black'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Tampilan Kartu Profil Eksekutif"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Mode Kartu</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('TABLE')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'TABLE'
                ? 'bg-white text-purple-900 shadow-2xs font-black'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Tampilan Tabel Enterprise Lengkap"
          >
            <List className="h-3.5 w-3.5" />
            <span>Mode Tabel</span>
          </button>
        </div>
      </div>

      {/* Main Container: Dual View Karyawan Resmi AL HIJAZ */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-black text-slate-900">
              Database SDM, Biometrik & Kredensial Login Sistem ({filteredEmployees.length} Personel)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap divisi login dengan Username & Password masing-masing. Biometrik wajah didaftarkan untuk absensi vermuk.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200">
              RBAC Terenkripsi
            </span>
          </div>
        </div>

        {/* 1. VIEW MODE: KARTU PROFIL EKSEKUTIF (CARD GRID) */}
        {viewMode === 'CARDS' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {paginatedEmployees.map((emp) => {
              const divInfo = getDivisionInfo(emp.division);
              const isPassVisible = showPasswordMap[emp.id] || false;
              const isCopied = copiedId === emp.id;
              const hasFace = Boolean(emp.enrolledFaceUrl);
              const isTetap = emp.employmentStatus === 'TETAP' || emp.contractDuration?.toLowerCase().includes('tetap');
              const isLepas = emp.employmentStatus === 'BURUH_LEPAS' || emp.contractDuration?.toLowerCase().includes('lepas');
              const cleanPhone = (emp.phone || '').replace(/[^0-9]/g, '').replace(/^0/, '62');
              const isBorongan = emp.salaryType === 'BORONGAN' || 
                                emp.division?.toLowerCase().includes('jahit') || 
                                emp.division?.toLowerCase().includes('sewing') || 
                                emp.division?.toLowerCase().includes('cutting') || 
                                emp.division?.toLowerCase().includes('lobang') || 
                                emp.division?.toLowerCase().includes('steam') || 
                                emp.division?.toLowerCase().includes('packing') || 
                                emp.division?.toLowerCase().includes('buang') || 
                                emp.position?.toLowerCase().includes('jahit') || 
                                emp.position?.toLowerCase().includes('sewing') || 
                                emp.position?.toLowerCase().includes('cutting');

              return (
                <div 
                  key={emp.id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs hover:shadow-md transition-all hover:border-purple-300 flex flex-col justify-between space-y-3.5 group"
                >
                  {/* Top Header Card: Avatar + Nama + Status Badges */}
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <img
                            src={emp.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'}
                            alt={emp.fullName}
                            className="h-12 w-12 rounded-xl object-cover border-2 border-white shadow-sm ring-1 ring-slate-200"
                          />
                          <span className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white ${
                            emp.status === 'AKTIF' ? 'bg-emerald-500' : 'bg-slate-400'
                          }`} />
                        </div>
                        <div>
                          <h4 className="font-black text-slate-900 text-sm leading-snug group-hover:text-purple-900 transition-colors">
                            {emp.fullName}
                          </h4>
                          <span className="text-[11px] font-bold text-slate-600 block">
                            {emp.position}
                          </span>
                          <span className="text-[10px] font-mono font-bold text-purple-700 block mt-0.5">
                            {emp.id}
                          </span>
                        </div>
                      </div>

                      {/* Face ID Status Pill */}
                      <div>
                        {hasFace ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            Face ID OK
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                            No Face ID
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Divisi & Status Kontrak Badges */}
                    <div className="flex items-center gap-1.5 flex-wrap mt-2.5">
                      <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black border ${divInfo?.badgeColor || 'bg-slate-100 text-slate-800'}`}>
                        {divInfo?.label || emp.division}
                      </span>
                      <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black border ${
                        isTetap
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                          : isLepas
                          ? 'bg-amber-50 text-amber-900 border-amber-200'
                          : 'bg-indigo-50 text-indigo-900 border-indigo-200'
                      }`}>
                        {isTetap ? 'Karyawan Tetap' : isLepas ? 'Buruh Lepas' : `PKWT (${emp.contractDuration || '1 Tahun'})`}
                      </span>
                    </div>

                    {/* Personal Information Grid */}
                    <div className="mt-3 space-y-1.5 text-xs border-t border-slate-100 pt-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-semibold">NIK KTP:</span>
                        <span className="font-mono font-bold text-slate-800">{emp.nik || '-'}</span>
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-semibold">Kontak WA:</span>
                        {emp.phone ? (
                          <a
                            href={`https://wa.me/${cleanPhone}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:text-emerald-800 font-bold bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-200 transition-colors"
                          >
                            <Phone className="h-3 w-3" />
                            <span>{emp.phone}</span>
                          </a>
                        ) : (
                          <span className="text-slate-400 italic">Belum diisi</span>
                        )}
                      </div>

                      <div className="flex items-start justify-between text-[11px] gap-2">
                        <span className="text-slate-500 font-semibold shrink-0">Domisili:</span>
                        <span className="text-slate-700 text-right truncate font-medium" title={emp.address}>
                          {emp.address || '-'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-semibold">Masa Kerja:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-slate-600">{emp.joinDate || '-'}</span>
                          <span className="inline-block px-1.5 py-0.2 rounded text-[10px] font-black bg-indigo-50 text-indigo-800 border border-indigo-200">
                            {calculateTenure(emp.joinDate)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Skema & Besaran Gaji */}
                    <div className="mt-2.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Skema Payroll:</span>
                        <button
                          type="button"
                          onClick={() => handleOpenSalaryEdit(emp)}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 hover:text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 transition-colors cursor-pointer"
                        >
                          <Coins className="h-2.5 w-2.5" />
                          <span>Ubah Gaji</span>
                        </button>
                      </div>

                      {isBorongan ? (
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-900 border border-purple-300">
                              BORONGAN SABTUAN
                            </span>
                          </div>
                          <p className="text-[11px] font-bold text-purple-950 mt-1">
                            Upah per Pcs Beres (Cair Tiap Hari Sabtu)
                          </p>
                          <span className="text-[10px] text-slate-500 block">
                            Model & tarif upah ditentukan fleksibel per SPK
                          </span>
                        </div>
                      ) : emp.isDaily || emp.salaryType === 'HARIAN' ? (
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
                              HARIAN
                            </span>
                            <span className="font-mono font-black text-xs text-slate-900">
                              {formatRupiah(emp.dailyRate || emp.baseSalary)} /hari
                            </span>
                          </div>
                          <span className="text-[10px] text-emerald-700 font-bold block mt-0.5">
                            + Uang Makan: {formatRupiah(emp.mealAllowancePerDay || 8500)} /hari masuk
                          </span>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-900 border border-blue-300">
                              BULANAN
                            </span>
                            <span className="font-mono font-black text-xs text-slate-900">
                              {formatRupiah(emp.baseSalary)} /bln
                            </span>
                          </div>
                          <span className="text-[10px] text-emerald-700 font-bold block mt-0.5">
                            + Uang Makan: {formatRupiah(emp.mealAllowancePerDay || 8500)} /hari masuk
                          </span>
                        </div>
                      )}

                      {/* Rekening Bank */}
                      <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-slate-200">
                        <span className="flex items-center gap-1 font-semibold">
                          <CreditCard className="h-3 w-3 text-indigo-600" />
                          <span>{emp.bankName}</span>
                        </span>
                        <span className="font-mono font-bold text-slate-800">
                          {emp.bankAccount || '-'}
                        </span>
                      </div>
                    </div>

                    {/* Kredensial Login Sistem */}
                    <div className="mt-2.5 p-2 rounded-xl bg-slate-100/90 border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-semibold">Username:</span>
                        <span className="font-mono font-black text-indigo-700">{emp.username}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-semibold">Password:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-800">
                            {isPassVisible ? emp.password : '••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility(emp.id)}
                            className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                          >
                            {isPassVisible ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyCredentials(emp)}
                        className={`w-full mt-1 py-1 px-2 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          isCopied
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-300'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>Kredensial Tersalin!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Salin Akun Login</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Card Bottom Quick Actions */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setIdCardEmployee(emp)}
                        className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors cursor-pointer"
                        title="Lihat ID Card Resmi Karyawan"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setFaceEnrollEmployee(emp);
                          setCapturedEnrollPhoto(null);
                          startEnrollCamera();
                        }}
                        className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors cursor-pointer"
                        title={hasFace ? 'Ubah Wajah Biometrik' : 'Daftarkan Wajah Biometrik'}
                      >
                        <Camera className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(emp)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                        title="Edit Data Lengkap Karyawan"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>

                      {emp.division !== 'owner' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteEmployee(emp.id)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                          title="Hapus Karyawan"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {onSelectEmployeeForLogin && (
                      <button
                        type="button"
                        onClick={() => onSelectEmployeeForLogin(emp)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer"
                        title="Login Langsung Sebagai Karyawan Ini"
                      >
                        Masuk
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 2. VIEW MODE: TABEL ENTERPRISE (TABLE VIEW DENGAN STICKY ACTION) */}
        {viewMode === 'TABLE' && (
          <div className="overflow-x-auto overflow-y-auto max-h-[620px] rounded-2xl border border-slate-200 relative scrollbar-thin">
            <table className="w-full min-w-[1250px] text-left text-xs border-collapse">
              <thead className="sticky top-0 z-20 shadow-xs">
                <tr className="sticky top-0 z-20 bg-slate-100 text-slate-800 uppercase tracking-wider font-bold text-[10px] border-b border-slate-200 shadow-xs">
                  <th className="sticky top-0 z-20 bg-slate-100 p-3 min-w-[180px]">Karyawan & NIK</th>
                  <th className="sticky top-0 z-20 bg-slate-100 p-3 min-w-[140px]">Jabatan & Divisi</th>
                  <th className="sticky top-0 z-20 bg-slate-100 p-3 min-w-[130px]">Kontak (WA)</th>
                  <th className="sticky top-0 z-20 bg-slate-100 p-3 min-w-[160px]">Alamat Domisili</th>
                  <th className="sticky top-0 z-20 bg-slate-100 p-3 min-w-[160px]">Skema Gaji</th>
                  <th className="sticky top-0 z-20 bg-slate-100 p-3 min-w-[120px]">Masa Kerja</th>
                  <th className="sticky top-0 z-20 bg-slate-100 p-3 min-w-[130px]">Status Kontrak</th>
                  <th className="sticky top-0 z-20 bg-slate-100 p-3 min-w-[140px]">Rekening Payroll</th>
                  <th className="sticky top-0 z-20 bg-slate-100 p-3 min-w-[140px]">Akun Login</th>
                  <th className="sticky right-0 top-0 z-30 bg-slate-100 p-3 text-right shadow-l-xs min-w-[160px]">
                    Biometrik & Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedEmployees.map((emp) => {
                  const divInfo = getDivisionInfo(emp.division);
                  const isPassVisible = showPasswordMap[emp.id] || false;
                  const isCopied = copiedId === emp.id;
                  const hasFace = Boolean(emp.enrolledFaceUrl);
                  const isTetap = emp.employmentStatus === 'TETAP' || emp.contractDuration?.toLowerCase().includes('tetap');
                  const isLepas = emp.employmentStatus === 'BURUH_LEPAS' || emp.contractDuration?.toLowerCase().includes('lepas');
                  const cleanPhone = (emp.phone || '').replace(/[^0-9]/g, '').replace(/^0/, '62');
                  const isBorongan = emp.salaryType === 'BORONGAN' || 
                                    emp.division?.toLowerCase().includes('jahit') || 
                                    emp.division?.toLowerCase().includes('sewing') || 
                                    emp.division?.toLowerCase().includes('cutting') || 
                                    emp.division?.toLowerCase().includes('lobang') || 
                                    emp.division?.toLowerCase().includes('steam') || 
                                    emp.division?.toLowerCase().includes('packing') || 
                                    emp.division?.toLowerCase().includes('buang') || 
                                    emp.position?.toLowerCase().includes('jahit') || 
                                    emp.position?.toLowerCase().includes('sewing') || 
                                    emp.position?.toLowerCase().includes('cutting');

                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Foto, Nama, ID & NIK */}
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={emp.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'}
                            alt={emp.fullName}
                            className="h-10 w-10 rounded-xl object-cover border border-slate-200 shrink-0 shadow-2xs"
                          />
                          <div>
                            <span className="font-black text-slate-900 block leading-tight text-xs">
                              {emp.fullName}
                            </span>
                            <span className="text-[10px] text-purple-900 font-mono font-bold block mt-0.5">
                              {emp.id}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono block">
                              NIK: {emp.nik || '-'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Jabatan & Divisi */}
                      <td className="p-3">
                        <span className="font-bold text-slate-900 block leading-tight">{emp.position}</span>
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black border mt-1 whitespace-nowrap ${divInfo?.badgeColor || 'bg-slate-100 text-slate-800'}`}>
                          {divInfo?.label || emp.division}
                        </span>
                      </td>

                      {/* Kontak WA */}
                      <td className="p-3">
                        {emp.phone ? (
                          <a
                            href={`https://wa.me/${cleanPhone}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:text-emerald-800 font-bold bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded-md border border-emerald-200 transition-colors whitespace-nowrap"
                            title="Chat WhatsApp Karyawan"
                          >
                            <Phone className="h-3 w-3" />
                            <span>{emp.phone}</span>
                          </a>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic block">No WA belum diisi</span>
                        )}
                      </td>

                      {/* Alamat Domisili */}
                      <td className="p-3 max-w-[200px]">
                        <div className="flex items-start gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span className="text-[11px] text-slate-600 line-clamp-2" title={emp.address}>
                            {emp.address || '-'}
                          </span>
                        </div>
                      </td>

                      {/* Skema & Nominal Gaji */}
                      <td className="p-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider whitespace-nowrap ${
                              isBorongan
                                ? 'bg-purple-100 text-purple-900 border border-purple-300'
                                : (emp.salaryType === 'HARIAN' || emp.isDaily)
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-blue-100 text-blue-900 border border-blue-300'
                            }`}>
                              {isBorongan ? 'BORONGAN SABTUAN' : emp.salaryType || (emp.isDaily ? 'HARIAN' : 'BULANAN')}
                            </span>
                          </div>
                          <div className="font-mono font-black text-slate-900 text-xs">
                            {isBorongan
                              ? 'Upah Sabtuan (Pcs)'
                              : emp.isDaily || emp.salaryType === 'HARIAN'
                              ? `${formatRupiah(emp.dailyRate || emp.baseSalary)} /hr`
                              : `${formatRupiah(emp.baseSalary)} /bln`}
                          </div>
                          {!isBorongan && (
                            <span className="text-[10px] text-emerald-700 font-bold block whitespace-nowrap">
                              + Makan: {formatRupiah(emp.mealAllowancePerDay || 8500)}/hr
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenSalaryEdit(emp)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-900 text-[10px] font-bold border border-amber-300 transition-colors cursor-pointer mt-0.5"
                          >
                            <Coins className="h-2.5 w-2.5 text-amber-600" />
                            <span>Edit Gaji</span>
                          </button>
                        </div>
                      </td>

                      {/* Masa Kerja */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 text-[11px] text-slate-700 font-semibold">
                            <Calendar className="h-3 w-3 text-slate-400" />
                            <span>{emp.joinDate || '-'}</span>
                          </div>
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-indigo-50 text-indigo-800 border border-indigo-200">
                            <Clock className="h-2.5 w-2.5" />
                            <span>{calculateTenure(emp.joinDate)}</span>
                          </div>
                        </div>
                      </td>

                      {/* Waktu Kontrak & Status */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="space-y-1">
                          <span className="text-xs font-bold text-slate-800 block">
                            {emp.contractDuration || '1 Tahun'}
                          </span>
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black border ${
                            isTetap
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                              : isLepas
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : 'bg-indigo-100 text-indigo-900 border-indigo-300'
                          }`}>
                            {isTetap ? 'Karyawan Tetap' : isLepas ? 'Buruh Lepas' : 'PKWT (Kontrak)'}
                          </span>
                          <span className={`block text-[9px] font-bold ${emp.status === 'AKTIF' ? 'text-emerald-600' : 'text-slate-400'}`}>
                            ● {emp.status}
                          </span>
                        </div>
                      </td>

                      {/* Rekening Payroll */}
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <CreditCard className="h-3.5 w-3.5 text-indigo-600" />
                          <span className="font-black text-slate-900">{emp.bankName}</span>
                        </div>
                        <span className="font-mono text-xs text-indigo-900 font-bold block mt-0.5">
                          {emp.bankAccount || '-'}
                        </span>
                        <span className="text-[10px] text-slate-500 block truncate max-w-[120px]">
                          a.n. {emp.bankHolder}
                        </span>
                      </td>

                      {/* Akun Login */}
                      <td className="p-3">
                        <div className="bg-slate-100 p-2 rounded-xl border border-slate-200 space-y-1 max-w-[140px]">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-black text-indigo-700 text-xs truncate">{emp.username}</span>
                            <button
                              type="button"
                              onClick={() => togglePasswordVisibility(emp.id)}
                              className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer ml-1"
                              title={isPassVisible ? 'Sembunyikan' : 'Lihat'}
                            >
                              {isPassVisible ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                            </button>
                          </div>
                          <div className="font-mono text-[10px] text-slate-600 font-bold">
                            {isPassVisible ? emp.password : '••••••••'}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyCredentials(emp)}
                            className={`w-full mt-1 py-0.5 px-1.5 rounded text-[9px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                              isCopied
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-300'
                            }`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-2.5 w-2.5" />
                                <span>Tersalin!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-2.5 w-2.5" />
                                <span>Salin</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Biometrik & Aksi: STICKY RIGHT COLUMN */}
                      <td className="sticky right-0 z-10 bg-white/95 backdrop-blur-xs p-3 text-right shadow-l-xs border-l border-slate-100">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-end gap-1">
                            {hasFace ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                                <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600" />
                                Face OK
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-rose-100 text-rose-800 border border-rose-300">
                                No Face
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setFaceEnrollEmployee(emp);
                                setCapturedEnrollPhoto(null);
                                startEnrollCamera();
                              }}
                              className="p-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors cursor-pointer"
                              title={hasFace ? 'Ubah Wajah Biometrik' : 'Daftarkan Wajah Biometrik'}
                            >
                              <Camera className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setIdCardEmployee(emp)}
                              className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors cursor-pointer"
                              title="Lihat ID Card Resmi Karyawan"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                            </button>

                            {onSelectEmployeeForLogin && (
                              <button
                                type="button"
                                onClick={() => onSelectEmployeeForLogin(emp)}
                                className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] shadow-2xs transition-colors cursor-pointer"
                                title="Login Langsung Sebagai Karyawan Ini"
                              >
                                Masuk
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(emp)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                              title="Edit Data Lengkap Karyawan"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>

                            {emp.division !== 'owner' && (
                              <button
                                type="button"
                                onClick={() => handleDeleteEmployee(emp.id)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                                title="Hapus Karyawan"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <DataTablePagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredEmployees.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          itemName="karyawan"
        />
      </div>

      {/* MODAL PENDAFTARAN BIOMETRIK WAJAH HRD */}
      {faceEnrollEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <input
            ref={enrollFileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleEnrollPhotoUpload}
          />
          <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between bg-slate-900 px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-emerald-400" />
                <h3 className="text-xs font-black">
                  Daftarkan Biometrik Wajah: {faceEnrollEmployee.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopEnrollCamera();
                  setFaceEnrollEmployee(null);
                  setCapturedEnrollPhoto(null);
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600">
                Wajah resmi ini akan dijadikan <b>acuan validasi Vermuk Face ID</b>. Jika saat absen muka tidak sama dengan foto ini, sistem akan menolak otomatis.
              </p>

              {/* Viewfinder / Foto Preview */}
              <div className="relative h-64 rounded-2xl bg-slate-950 flex items-center justify-center overflow-hidden border border-slate-800">
                {capturedEnrollPhoto ? (
                  <img
                    src={capturedEnrollPhoto}
                    alt="Preview Wajah HRD"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <video
                      ref={videoEnrollRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover scale-x-[-1] ${cameraActive ? 'block' : 'hidden'}`}
                    />
                    {!cameraActive && (
                      <div className="text-center p-4 space-y-2">
                        <Camera className="h-10 w-10 text-slate-500 mx-auto animate-pulse" />
                        <p className="text-xs text-slate-300 font-semibold">Sedang mengaktifkan kamera...</p>
                        <p className="text-[10px] text-slate-400">Jika kamera tidak muncul otomatis, klik tombol di bawah:</p>
                        <button
                          type="button"
                          onClick={startEnrollCamera}
                          className="mt-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          <span>Mulai Kamera</span>
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Controls */}
              <div className="flex flex-col gap-2">
                {!capturedEnrollPhoto ? (
                  <div className="flex gap-2">
                    {cameraActive ? (
                      <button
                        type="button"
                        onClick={captureEnrollSnap}
                        className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="h-4 w-4" />
                        <span>Jepret Foto Wajah</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={startEnrollCamera}
                        className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="h-4 w-4" />
                        <span>Buka Kamera Laptop/HP</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => enrollFileInputRef.current?.click()}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="h-4 w-4" />
                      <span>Unggah File</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCapturedEnrollPhoto(null);
                        startEnrollCamera();
                      }}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Ulangi</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveFaceEnrollment}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Simpan Biometrik ke Database HRD</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL QUICK EDIT GAJI & UANG MAKAN */}
      {salaryEditEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between bg-slate-900 px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4 text-amber-400" />
                <h3 className="text-xs font-black">
                  Penyesuaian Gaji: {salaryEditEmployee.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSalaryEditEmployee(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Jenis Pembayaran Gaji
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditIsDailyInput(false)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                      !editIsDailyInput
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Gaji Bulanan
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditIsDailyInput(true)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                      editIsDailyInput
                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Harian (e.g. Konten)
                  </button>
                </div>
              </div>

              {!editIsDailyInput ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Gaji Pokok Bulanan (Rp)
                  </label>
                  <input
                    type="number"
                    value={editBaseSalaryInput}
                    onChange={(e) => setEditBaseSalaryInput(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-900 font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    Terbaca: {formatRupiah(editBaseSalaryInput)} / bulan
                  </span>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tarif Harian per Kehadiran (Rp)
                  </label>
                  <input
                    type="number"
                    value={editDailyRateInput}
                    onChange={(e) => setEditDailyRateInput(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-900 font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    Terbaca: {formatRupiah(editDailyRateInput)} / hari
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Uang Makan per Hari Masuk Kerja (Rp)
                </label>
                <input
                  type="number"
                  value={editMealAllowanceInput}
                  onChange={(e) => setEditMealAllowanceInput(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-900 font-mono"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  Standar AL HIJAZ: Rp 8.500 / hari kehadiran (Dikalikan jumlah hari masuk di slip gaji)
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSalaryEditEmployee(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 font-bold text-xs hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveSalaryEdit}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md"
                >
                  Simpan Gaji
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Tambah & Edit Karyawan Lengkap */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {editingEmployee ? `Edit Data Resmi: ${editingEmployee.fullName}` : 'Tambah Karyawan Resmi AL HIJAZ'}
                </h3>
                <p className="text-xs text-slate-500">
                  Pastikan NIK 16 digit, Rekening Bank, dan Kredensial Login akurat sesuai dokumen legal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
              {/* Row 0: Foto Profil & ID Karyawan */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative group shrink-0">
                    <img
                      src={formData.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'}
                      alt="Preview Foto"
                      className="h-20 w-20 rounded-full object-cover border-2 border-purple-500 shadow-md"
                    />
                    <button
                      type="button"
                      onClick={() => avatarFileInputRef.current?.click()}
                      className="absolute inset-0 bg-black/40 text-white rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-[10px] font-bold"
                    >
                      <Camera className="h-5 w-5 mb-0.5" />
                      <span>Ubah</span>
                    </button>
                    <input
                      type="file"
                      ref={avatarFileInputRef}
                      onChange={handleAvatarUpload}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-bold text-slate-700">
                        Foto Profil Karyawan
                      </label>
                      <button
                        type="button"
                        onClick={() => avatarFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg border border-purple-200 transition-colors cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Unggah Foto dari HP / Laptop</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={formData.avatar}
                      onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                      placeholder="Atau tempel URL foto online..."
                      className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono text-slate-700 bg-white"
                    />
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-500">ID Karyawan:</span>
                      <input
                        type="text"
                        value={formData.id}
                        onChange={(e) => setFormData({ ...formData, id: e.target.value.toUpperCase() })}
                        placeholder="ARM-EMP-XXXX"
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-mono font-black text-purple-950 bg-white uppercase w-44"
                      />
                      <span className="text-[10px] text-slate-400 italic">(Otomatis/Custom)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 1: Nama Lengkap & No WhatsApp */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nama Lengkap (Beserta Gelar jika ada) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Contoh: Andi Pratama, S.T."
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-none focus:border-purple-600 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nomor WhatsApp / HP Aktif <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="0821-2563-3154"
                      className="w-full rounded-xl border border-slate-300 pl-8 pr-3 py-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-purple-600 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: NIK & Alamat Lengkap */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    NIK KTP (16 Digit Resmi) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={16}
                    value={formData.nik}
                    onChange={(e) => setFormData({ ...formData, nik: e.target.value.replace(/\D/g, '') })}
                    placeholder="327318xxxxxxxxxx"
                    className="w-full font-mono rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-purple-950 focus:outline-none focus:border-purple-600 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Alamat Domisili Lengkap (RT/RW, Desa, Kota) <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Jl. Terusan Cibaduyut No. 42, Dayeuhkolot, Bandung"
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-none focus:border-purple-600 bg-white"
                  />
                </div>
              </div>

              {/* Row 3: Divisi & Jabatan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Divisi / Role ERP <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={isCustomDivision ? 'CUSTOM_DIVISION_OPTION' : (formData.division || 'produksi')}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'CUSTOM_DIVISION_OPTION') {
                        setIsCustomDivision(true);
                        const text = customDivisionText.trim();
                        setFormData(prev => ({ ...prev, division: (text || '') as UserRole }));
                      } else {
                        setIsCustomDivision(false);
                        setCustomDivisionText('');
                        setFormData(prev => ({ ...prev, division: val as UserRole }));
                      }
                    }}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-800 bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-2xs"
                  >
                    <optgroup label="Divisi Kantor &amp; Manajemen">
                      <option value="owner">Owner / CEO</option>
                      <option value="admin">Admin &amp; Keuangan</option>
                      <option value="marketing">Marketing &amp; Sales</option>
                      <option value="desain">Desain &amp; Mockup</option>
                      <option value="purchasing">Purchasing &amp; Shipping (Bahan Baku &amp; Ekspedisi)</option>
                      <option value="digital_marketing">Digital Marketing &amp; Ads</option>
                      <option value="content">Konten Kreator (Harian 85k)</option>
                    </optgroup>
                    <optgroup label="Divisi Produksi &amp; Workshop">
                      <option value="produksi">Kepala Produksi Pabrik (All Line)</option>
                      <option value="cutting">Divisi Cutting</option>
                      <option value="sewing">Sewing</option>
                      <option value="cutting_sewing">Cutting &amp; Sewing</option>
                      <option value="lobang_kancing">Lobang Kancing</option>
                      <option value="steam">Steam</option>
                      <option value="packing">Packing</option>
                      <option value="buang_benang">Buang Benang</option>
                      <option value="finishing">Finishing</option>
                    </optgroup>
                    <optgroup label="Opsi Kustom (Ketik Sendiri)">
                      <option value="CUSTOM_DIVISION_OPTION">-- Opsi Sendiri (Ketik Manual) --</option>
                    </optgroup>
                  </select>

                  {isCustomDivision && (
                    <div className="mt-2 p-2.5 rounded-xl bg-purple-50 border border-purple-200">
                      <label className="block text-[11px] font-bold text-purple-900 mb-1">
                        Ketik Nama Divisi Sendiri <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={customDivisionText}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomDivisionText(val);
                          setFormData(prev => ({ ...prev, division: val as UserRole }));
                        }}
                        placeholder="Contoh: Bordir Manual, Sablon DTF, QC Akhir, dll."
                        className="w-full rounded-lg border border-purple-300 p-2 text-xs font-bold text-purple-950 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                      />
                      <span className="text-[10px] text-purple-700 mt-1 block">
                        Divisi kustom ini akan langsung tersimpan dan otomatis menjadi label identitas resmi karyawan.
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nama Posisi / Jabatan Resmi
                  </label>
                  <input
                    type="text"
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    placeholder="Contoh: Kepala Pabrik Workshop"
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:outline-none bg-white"
                  />
                </div>
              </div>

              {/* Row 4: Skema Gaji (Bulanan / Harian / Borongan) */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-amber-950 font-black text-xs">
                    <Coins className="h-4 w-4 text-amber-600" />
                    <span>Skema Kompensasi & Gaji Pokok</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-amber-900">Tipe Gaji:</span>
                    <select
                      value={formData.salaryType || (formData.isDaily ? 'HARIAN' : 'BULANAN')}
                      onChange={(e) => {
                        const val = e.target.value as 'BULANAN' | 'HARIAN' | 'BORONGAN';
                        setFormData({
                          ...formData,
                          salaryType: val,
                          isDaily: val === 'HARIAN',
                          baseSalary: val === 'BORONGAN' ? 0 : formData.baseSalary,
                          mealAllowancePerDay: val === 'BORONGAN' ? 50000 : 8500,
                        });
                      }}
                      className="rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs font-bold text-amber-900 shadow-2xs"
                    >
                      <option value="BULANAN">Gaji Bulanan</option>
                      <option value="HARIAN">Gaji Harian (Per Hari)</option>
                      <option value="BORONGAN">Gaji Borongan (Per SPK/Pcs Sabtuan)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-1">
                      {formData.salaryType === 'HARIAN' ? 'Tarif Harian per Kehadiran (Rp)' : formData.salaryType === 'BORONGAN' ? 'Gaji Pokok (Borongan Bebas Gapok)' : 'Gaji Pokok Bulanan (Rp)'}
                    </label>
                    <input
                      type="number"
                      disabled={formData.salaryType === 'BORONGAN'}
                      value={formData.salaryType === 'BORONGAN' ? 0 : formData.salaryType === 'HARIAN' ? (formData.dailyRate || formData.baseSalary) : formData.baseSalary}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (formData.salaryType === 'HARIAN') {
                          setFormData({ ...formData, dailyRate: val, baseSalary: val });
                        } else {
                          setFormData({ ...formData, baseSalary: val });
                        }
                      }}
                      className={`w-full rounded-xl border p-2 text-xs font-bold font-mono ${formData.salaryType === 'BORONGAN' ? 'bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed' : 'bg-white border-slate-300'}`}
                    />
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      {formData.salaryType === 'BORONGAN'
                        ? 'Tenaga borongan tidak memiliki gaji bulanan tetap, upah murni dari hasil pcs SPK selesai dicairkan setiap Sabtu.'
                        : `Terbaca: ${formatRupiah((formData.salaryType === 'HARIAN' ? formData.dailyRate : formData.baseSalary) || 0)}`}
                    </span>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-1">
                      {formData.salaryType === 'BORONGAN' ? 'Uang Makan Mingguan Sabtuan (Rp)' : 'Uang Makan per Hari Kerja (Rp)'}
                    </label>
                    <input
                      type="number"
                      value={formData.salaryType === 'BORONGAN' ? (formData.mealAllowancePerDay || 50000) : formData.mealAllowancePerDay}
                      onChange={(e) => setFormData({ ...formData, mealAllowancePerDay: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-300 p-2 text-xs font-bold font-mono bg-white"
                    />
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      {formData.salaryType === 'BORONGAN'
                        ? 'Jatah makan borongan: Rp 50.000 / minggu (Otomatis ditambahkan pada slip sabtuan).'
                        : 'Standar AL HIJAZ: Rp 8.500 / hari masuk kerja (Dikalikan jumlah kehadiran).'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Row 5: Tanggal Masuk, Waktu Kontrak & Status Karyawan */}
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-indigo-900 font-black text-xs">
                  <Briefcase className="h-4 w-4 text-indigo-600" />
                  <span>Masa Kerja, Kontrak & Status Karyawan</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Tanggal Masuk Kerja
                    </label>
                    <input
                      type="date"
                      value={formData.joinDate}
                      onChange={(e) => setFormData({ ...formData, joinDate: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 p-2 text-xs font-bold bg-white"
                    />
                    <span className="text-[10px] text-indigo-700 font-bold block mt-0.5">
                      Lama: {calculateTenure(formData.joinDate)}
                    </span>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Waktu / Durasi Kontrak
                    </label>
                    <input
                      type="text"
                      value={formData.contractDuration}
                      onChange={(e) => setFormData({ ...formData, contractDuration: e.target.value })}
                      placeholder="Contoh: 1 Tahun / Tetap"
                      className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Status Hubungan Kerja
                    </label>
                    <select
                      value={formData.employmentStatus || 'PKWT'}
                      onChange={(e) => setFormData({ ...formData, employmentStatus: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 p-2 text-xs font-bold bg-white"
                    >
                      <option value="TETAP">Karyawan Tetap (PKWTT)</option>
                      <option value="PKWT">PKWT (Kontrak Waktu Tertentu)</option>
                      <option value="BURUH_LEPAS">Buruh Lepas / Freelance</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Row 6: Rekening Payroll Bank */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-slate-900 font-black text-xs">
                  <CreditCard className="h-4 w-4 text-indigo-600" />
                  <span>Informasi Rekening Bank Payroll</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Nama Bank</label>
                    <input
                      type="text"
                      value={formData.bankName}
                      onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                      placeholder="BCA / Mandiri / BRI / BNI"
                      className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Nomor Rekening</label>
                    <input
                      type="text"
                      value={formData.bankAccount}
                      onChange={(e) => setFormData({ ...formData, bankAccount: e.target.value })}
                      placeholder="Contoh: 1390887211"
                      className="w-full font-mono rounded-xl border border-slate-300 p-2 text-xs font-bold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Atas Nama Rekening</label>
                    <input
                      type="text"
                      value={formData.bankHolder}
                      onChange={(e) => setFormData({ ...formData, bankHolder: e.target.value })}
                      placeholder="Nama di buku tabungan"
                      className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Row 7: Kredensial Login Sistem ERP */}
              <div className="rounded-2xl border border-purple-200 bg-purple-50/40 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-purple-950 font-black text-xs">
                    <KeyRound className="h-4 w-4 text-purple-600" />
                    <span>Kredensial Login Sistem ERP Karyawan</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-purple-900">Status Akun:</span>
                    <select
                      value={formData.status || 'AKTIF'}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                      className="rounded-lg border border-purple-300 bg-white px-2 py-0.5 text-xs font-bold text-purple-900"
                    >
                      <option value="AKTIF">AKTIF</option>
                      <option value="CUTI">CUTI</option>
                      <option value="NONAKTIF">NONAKTIF</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Username Login ERP <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase().trim() })}
                      placeholder="Contoh: bambang_produksi"
                      className="w-full font-mono rounded-xl border border-slate-300 p-2 text-xs font-bold text-purple-900 bg-white"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[10px] font-bold text-slate-600">
                        Password Login ERP <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const rand = 'AL HIJAZ' + Math.floor(1000 + Math.random() * 9000) + '!';
                          setFormData({ ...formData, password: rand });
                        }}
                        className="text-[10px] text-purple-700 hover:text-purple-900 font-bold cursor-pointer"
                      >
                        Acak Sandi
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Password login akun"
                      className="w-full font-mono rounded-xl border border-slate-300 p-2 text-xs font-bold text-purple-900 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-black shadow-md shadow-purple-700/20 transition-all cursor-pointer"
                >
                  {editingEmployee ? 'Simpan Perubahan Data' : 'Simpan Karyawan Resmi AL HIJAZ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ID CARD RESMI KARYAWAN AL HIJAZ GARMENT */}
      {idCardEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4 text-center">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Kartu Tanda Pengenal Resmi
              </span>
              <button
                type="button"
                onClick={() => setIdCardEmployee(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer font-bold"
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl border-2 border-slate-900 bg-slate-900 text-white p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-black tracking-wider text-amber-400 uppercase">AL HIJAZ GARMENT</span>
                <span className="text-[9px] bg-white/20 px-2 py-0.5 rounded text-white font-mono">STAFF BADGE</span>
              </div>

              <img
                src={idCardEmployee.enrolledFaceUrl || idCardEmployee.avatar}
                alt={idCardEmployee.fullName}
                className="w-24 h-24 rounded-full mx-auto object-cover border-4 border-amber-400 shadow-md"
              />

              <div>
                <h4 className="font-black text-sm text-white">{idCardEmployee.fullName}</h4>
                <p className="text-[11px] text-amber-300 font-semibold">{idCardEmployee.position}</p>
                <p className="text-[10px] text-slate-400 font-mono mt-1">ID: {idCardEmployee.id}</p>
              </div>

              <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-[10px] text-slate-400">
                <span>DIVISI: {idCardEmployee.division.toUpperCase()}</span>
                <span className="text-emerald-400 font-bold">STATUS: {idCardEmployee.status}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIdCardEmployee(null)}
              className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
            >
              Tutup ID Card
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
