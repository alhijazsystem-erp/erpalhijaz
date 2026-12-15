'use client';

import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Wallet, 
  DollarSign, 
  Clock, 
  Users, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Save, 
  RotateCcw, 
  Plus, 
  Trash2, 
  Edit2, 
  Sparkles, 
  ExternalLink, 
  MapPin, 
  Phone, 
  Mail, 
  Globe, 
  Lock, 
  Check, 
  X, 
  KeyRound,
  Percent,
  Layers,
  Settings,
  HelpCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import { 
  SystemSettingsConfig, 
  DEFAULT_SYSTEM_SETTINGS, 
  getSystemSettingsClient, 
  saveSystemSettingsClient,
  BankAccountConfig 
} from '@/lib/systemSettings';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import { ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';

interface SystemSettingsSuiteProps {
  currentRole: UserRole;
}

export const SystemSettingsSuite: React.FC<SystemSettingsSuiteProps> = ({ currentRole }) => {
  // Hanya role owner dan admin yang berhak mengakses
  const isAuthorized = ['owner', 'admin'].includes(currentRole);

  const [activeTab, setActiveTab] = useState<'company' | 'banks' | 'finance' | 'hrd' | 'employees'>('company');
  const [settings, setSettings] = useState<SystemSettingsConfig>(DEFAULT_SYSTEM_SETTINGS);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Bank Form State (Tambah Rekening Baru)
  const [isAddBankModalOpen, setIsAddBankModalOpen] = useState(false);
  const [newBankName, setNewBankName] = useState('BCA');
  const [newBankNumber, setNewBankNumber] = useState('');
  const [newBankHolder, setNewBankHolder] = useState('AL HIJAZ GARMENT');
  const [newBankBranch, setNewBankBranch] = useState('Bandung');

  // Employee Management State
  const [employees, setEmployees] = useState<ArmeyOfficialEmployee[]>([]);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [editingEmployee, setEditingEmployee] = useState<ArmeyOfficialEmployee | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Load Settings from Server / Local
  useEffect(() => {
    let isMounted = true;
    const loadSettings = async () => {
      try {
        const local = getSystemSettingsClient();
        if (isMounted) setSettings(local);

        const res = await fetch('/api/settings?t=' + Date.now(), { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data && isMounted) {
            const merged: SystemSettingsConfig = {
              ...DEFAULT_SYSTEM_SETTINGS,
              ...json.data,
              company: { ...DEFAULT_SYSTEM_SETTINGS.company, ...(json.data.company || {}) },
              banks: Array.isArray(json.data.banks) && json.data.banks.length > 0 ? json.data.banks : DEFAULT_SYSTEM_SETTINGS.banks,
              finance: { ...DEFAULT_SYSTEM_SETTINGS.finance, ...(json.data.finance || {}) },
              hrd: { ...DEFAULT_SYSTEM_SETTINGS.hrd, ...(json.data.hrd || {}) },
            };
            setSettings(merged);
            localStorage.setItem('alhijaz_system_settings', JSON.stringify(merged));
            localStorage.setItem('armey_system_settings', JSON.stringify(merged));
          }
        }
      } catch (err) {
        console.warn('Gagal memuat pengaturan dari server, menggunakan lokal:', err);
      }
    };

    loadSettings();
    return () => { isMounted = false; };
  }, []);

  // Load Employees for Tab 5
  useEffect(() => {
    if (activeTab === 'employees') {
      const fetchEmployees = async () => {
        setIsLoadingEmployees(true);
        try {
          const res = await fetch('/api/employees?t=' + Date.now(), { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.data)) {
              setEmployees(data.data);
            }
          }
        } catch (e) {
          console.warn('Gagal memuat data staf:', e);
        } finally {
          setIsLoadingEmployees(false);
        }
      };
      fetchEmployees();
    }
  }, [activeTab]);

  // Handler Simpan Seluruh Pengaturan
  const handleSaveSettings = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    setSaveSuccess(false);
    try {
      const result = await saveSystemSettingsClient(settings, currentRole.toUpperCase());
      if (result.success) {
        if (result.data) {
          setSettings(result.data);
        }
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      } else {
        setErrorMessage(result.message || 'Gagal menyimpan ke server database, data hanya tersimpan di cache browser.');
      }
    } catch (e: any) {
      setErrorMessage(e?.message || 'Terjadi kesalahan saat menyimpan pengaturan.');
    } finally {
      setIsSaving(false);
    }
  };

  // Handler Reset ke Default
  const handleResetToDefault = async () => {
    if (confirm('Apakah Anda yakin ingin mengembalikan seluruh pengaturan ke setelan pabrik resmi AL HIJAZ GARMENT?')) {
      setIsSaving(true);
      setErrorMessage(null);
      setSettings(DEFAULT_SYSTEM_SETTINGS);
      try {
        const result = await saveSystemSettingsClient(DEFAULT_SYSTEM_SETTINGS, currentRole.toUpperCase());
        if (result.success) {
          setSaveSuccess(true);
          setTimeout(() => setSaveSuccess(false), 3500);
        } else {
          setErrorMessage(result.message || 'Gagal menyimpan setelan bawaan ke server.');
        }
      } catch (e: any) {
        setErrorMessage(e?.message || 'Terjadi kesalahan saat reset pengaturan.');
      } finally {
        setIsSaving(false);
      }
    }
  };

  // Handler Tambah Rekening Bank
  const handleAddBankAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBankNumber.trim()) return;

    const newBank: BankAccountConfig = {
      id: `bank-${Date.now()}`,
      bankName: newBankName.toUpperCase().trim(),
      accountNumber: newBankNumber.trim(),
      accountHolder: newBankHolder.trim() || 'AL HIJAZ GARMENT',
      branch: newBankBranch.trim() || 'Bandung',
      isActive: true,
      isDefaultInvoice: settings.banks.length === 0,
    };

    const updatedBanks = [...settings.banks, newBank];
    setSettings((prev) => ({ ...prev, banks: updatedBanks }));
    setIsAddBankModalOpen(false);
    setNewBankNumber('');
  };

  // Handler Hapus Rekening Bank
  const handleDeleteBank = (id: string) => {
    if (confirm('Hapus rekening bank ini dari daftar sistem?')) {
      setSettings((prev) => ({
        ...prev,
        banks: prev.banks.filter((b) => b.id !== id),
      }));
    }
  };

  // Handler Set Rekening Utama Invoice
  const handleSetDefaultBank = (id: string) => {
    setSettings((prev) => ({
      ...prev,
      banks: prev.banks.map((b) => ({
        ...b,
        isDefaultInvoice: b.id === id,
      })),
    }));
  };

  // Handler Simpan Perubahan Password / Status Karyawan
  const handleSaveEmployeeChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;

    try {
      const updatePayload: any = {
        id: editingEmployee.id,
        status: editingEmployee.status,
        division: editingEmployee.division,
        position: editingEmployee.position,
      };

      if (newPasswordInput.trim()) {
        updatePayload.password = newPasswordInput.trim();
      }

      const res = await fetch('/api/employees', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload),
      });

      if (res.ok) {
        setEmployees((prev) =>
          prev.map((emp) =>
            emp.id === editingEmployee.id
              ? {
                  ...emp,
                  status: editingEmployee.status,
                  division: editingEmployee.division,
                  position: editingEmployee.position,
                  password: newPasswordInput.trim() ? newPasswordInput.trim() : emp.password,
                }
              : emp
          )
        );
        alert(`Perubahan akun "${editingEmployee.fullName}" berhasil disimpan.`);
        setEditingEmployee(null);
        setNewPasswordInput('');
      } else {
        alert('Gagal mengupdate akun staf.');
      }
    } catch (err) {
      console.warn('Gagal update karyawan:', err);
      alert('Terjadi kesalahan koneksi.');
    }
  };

  if (!isAuthorized) {
    return (
      <div className="rounded-3xl border border-rose-300 bg-rose-50/80 p-8 text-center space-y-4 max-w-xl mx-auto my-12 shadow-md">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-100 border border-rose-300 flex items-center justify-center text-rose-800 shadow-xs">
          <Lock className="h-7 w-7" />
        </div>
        <h3 className="text-base font-black text-rose-950">Akses Dibatasi Khusus Owner & Admin</h3>
        <p className="text-xs text-rose-800 leading-relaxed">
          Pusat Pengaturan Sistem memuat konfigurasi profil perusahaan, rekening bank, parameter keuangan, dan kredensial staf yang bersifat rahasia dan hanya boleh diakses oleh Direktur (Owner) dan Administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      
      {/* Header Pengaturan Sistem */}
      <div className="rounded-3xl border border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-7 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-full bg-gradient-to-l from-indigo-500/10 via-purple-500/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="p-2.5 bg-gradient-to-tr from-amber-400 to-amber-500 text-slate-950 rounded-2xl shadow-sm">
                <Settings className="h-6 w-6" />
              </span>
              <div>
                <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
                  <span>Pusat Pengaturan Sistem (General Settings)</span>
                  <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Owner & Admin
                  </span>
                </h1>
                <p className="text-xs text-slate-300">
                  Konfigurasi satu pintu untuk identitas PT, logo, rekening bank resmi, parameter HPP, jam presensi, dan hak akses staf.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetToDefault}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 border border-white/20 transition-all cursor-pointer active:scale-95"
              title="Reset seluruh setelan ke bawaan awal"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-300" />
              <span>Reset Default</span>
            </button>
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs shadow-md shadow-emerald-500/20 flex items-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{isSaving ? 'Menyimpan...' : 'Simpan Semua Perubahan'}</span>
            </button>
          </div>
        </div>

        {/* Notifikasi Status Simpan */}
        {saveSuccess && (
          <div className="mt-4 p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Pengaturan sistem berhasil disimpan secara terpusat dan langsung aktif di seluruh invoice, kop surat, dan WhatsApp gateway!</span>
          </div>
        )}
        {errorMessage && (
          <div className="mt-4 p-3 rounded-2xl bg-rose-500/20 border border-rose-400 text-rose-200 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Tabs Selector 5 Modul Pengaturan */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('company')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'company'
              ? 'bg-indigo-600 text-white shadow-sm font-black'
              : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Building2 className="h-4 w-4" />
          <span>1. Profil & Identitas Perusahaan</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('banks')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'banks'
              ? 'bg-indigo-600 text-white shadow-sm font-black'
              : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Wallet className="h-4 w-4" />
          <span>2. Rekening Bank & Pembayaran ({settings.banks.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('finance')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'finance'
              ? 'bg-indigo-600 text-white shadow-sm font-black'
              : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <DollarSign className="h-4 w-4" />
          <span>3. Parameter Keuangan & SPK</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('hrd')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'hrd'
              ? 'bg-indigo-600 text-white shadow-sm font-black'
              : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>4. Kebijakan HRD, Presensi & Gaji</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('employees')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'employees'
              ? 'bg-indigo-600 text-white shadow-sm font-black'
              : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>5. Manajemen Akun Staf & RBAC</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: IDENTITAS & PROFIL PERUSAHAAN                                       */}
      {/* ========================================================================= */}
      {activeTab === 'company' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-indigo-600" />
                Informasi Legal & Operasional Perusahaan
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Data ini dicetak otomatis pada seluruh kop surat resmi, faktur invoice, surat jalan, dan laporan keuangan.
              </p>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Legal PT / Badan Usaha</label>
                  <input
                    type="text"
                    value={settings.company.legalName}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, legalName: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Brand / Merk Dagang</label>
                  <input
                    type="text"
                    value={settings.company.brandName}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, brandName: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Tagline / Deskripsi Usaha</label>
                <input
                  type="text"
                  value={settings.company.tagline}
                  onChange={(e) => setSettings({ ...settings, company: { ...settings.company, tagline: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Alamat Kantor / Workshop Lengkap</label>
                <textarea
                  rows={2}
                  value={settings.company.address}
                  onChange={(e) => setSettings({ ...settings, company: { ...settings.company, address: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kota / Kabupaten</label>
                  <input
                    type="text"
                    value={settings.company.city}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, city: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Provinsi</label>
                  <input
                    type="text"
                    value={settings.company.province}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, province: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kode Pos</label>
                  <input
                    type="text"
                    value={settings.company.postalCode}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, postalCode: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor Telepon / CS</label>
                  <input
                    type="text"
                    value={settings.company.phone}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, phone: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">WhatsApp Customer Service (Format 62xxx)</label>
                  <input
                    type="text"
                    value={settings.company.whatsapp}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, whatsapp: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-emerald-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Resmi</label>
                  <input
                    type="email"
                    value={settings.company.email}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, email: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Website URL</label>
                  <input
                    type="text"
                    value={settings.company.website}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, website: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">URL Logo Perusahaan (Kop Surat & Header)</label>
                  <input
                    type="text"
                    placeholder="https://... atau /logo.png"
                    value={settings.company.logoUrl || ''}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, logoUrl: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">URL Stempel Basah Digital</label>
                  <input
                    type="text"
                    placeholder="https://... atau /stempel.png"
                    value={settings.company.stampUrl || ''}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, stampUrl: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-[11px]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Live Preview Kop Surat & Dokumen A4 */}
          <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-2 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Live Preview Kop Surat A4
              </span>
              <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded-full">Otomatis</span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 text-slate-800">
              <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
                <div className="space-y-0.5">
                  <h4 className="font-black text-sm text-slate-950 uppercase">{settings.company.legalName || 'NAMA PERUSAHAAN'}</h4>
                  <p className="text-[10px] font-bold text-indigo-700">{settings.company.brandName || 'Brand Dagang'}</p>
                  <p className="text-[9px] text-slate-500 leading-tight">
                    {settings.company.address}, {settings.company.city}, {settings.company.province} {settings.company.postalCode}
                  </p>
                  <p className="text-[9px] text-slate-500">
                    Telp: {settings.company.phone} &bull; WA: +{settings.company.whatsapp} &bull; Email: {settings.company.email}
                  </p>
                </div>
                {settings.company.logoUrl ? (
                  <img src={settings.company.logoUrl} alt="Logo" className="h-10 w-auto object-contain shrink-0" />
                ) : (
                  <div className="h-10 w-10 rounded-xl bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                    ARM
                  </div>
                )}
              </div>

              <div className="py-2 text-[10px] text-slate-400 text-center italic">
                (Isi Dokumen Invoice / Surat Jalan / Kwitansi Pelunasan)
              </div>

              <div className="border-t border-slate-200 pt-2 flex justify-between items-center text-[9px] text-slate-500">
                <span>Rekening Resmi: {settings.banks[0]?.bankName || 'BCA'} {settings.banks[0]?.accountNumber || '-'}</span>
                <span>{settings.company.city}</span>
              </div>
            </div>
            
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Kop di atas mencerminkan identitas yang akan tercetak saat Anda mengklik tombol <b>&quot;Cetak Dokumen Resmi A4&quot;</b> pada seluruh invoice pesanan dan laporan keuangan.
            </p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: REKENING KAS & BANK RESMI                                          */}
      {/* ========================================================================= */}
      {activeTab === 'banks' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-600" />
                Daftar Rekening Bank Resmi Pembayaran
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Rekening ini otomatis dicantumkan di lembar invoice dan pesan WhatsApp reminder penagihan piutang konsumen.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAddBankModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95 shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Rekening Baru</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {settings.banks.map((bank) => (
              <div
                key={bank.id}
                className={`p-5 rounded-3xl border transition-all ${
                  bank.isDefaultInvoice
                    ? 'bg-gradient-to-br from-indigo-50/90 via-white to-indigo-50/40 border-indigo-300 shadow-sm'
                    : 'bg-white border-slate-200 shadow-2xs'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-xl bg-slate-900 text-white font-black text-xs font-mono">
                      {bank.bankName}
                    </span>
                    {bank.isDefaultInvoice && (
                      <span className="text-[10px] bg-indigo-600 text-white font-black px-2 py-0.5 rounded-full">
                        Utama (Invoice)
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteBank(bank.id)}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Hapus rekening ini"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-1">
                  <span className="text-xs text-slate-500 block">Nomor Rekening:</span>
                  <span className="text-base font-black font-mono tracking-wider text-slate-950 block">
                    {bank.accountNumber}
                  </span>
                  <span className="text-xs font-bold text-slate-700 block">
                    a.n. {bank.accountHolder}
                  </span>
                  {bank.branch && (
                    <span className="text-[10px] text-slate-400 block">Cabang: {bank.branch}</span>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  {!bank.isDefaultInvoice ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultBank(bank.id)}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      Jadikan Rekening Utama
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" />
                      Aktif di Invoice
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: PARAMETER KEUANGAN & SPK                                           */}
      {/* ========================================================================= */}
      {activeTab === 'finance' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4 max-w-3xl">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-indigo-600" />
              Kebijakan Keuangan, Penagihan & Margin SPK
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Aturan perhitungan otomatis saat tim marketing membuat pesanan baru atau menerbitkan invoice.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Default Uang Muka (DP) Pesanan (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={settings.finance.defaultDpPercent}
                    onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, defaultDpPercent: Number(e.target.value) } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                  />
                  <Percent className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
                <span className="text-[10px] text-slate-500 mt-0.5 block">Standar industri konveksi: 50%</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Batas Toleransi Jatuh Tempo Piutang (Hari)
                </label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={settings.finance.defaultCreditTermsDays}
                  onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, defaultCreditTermsDays: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Jika melebihi hari ini, status AR Aging masuk &quot;Perhatian / Kritis&quot;</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Target Profit Margin HPP Sehat (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={5}
                    max={80}
                    value={settings.finance.targetProfitMarginPercent}
                    onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, targetProfitMarginPercent: Number(e.target.value) } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-emerald-800"
                  />
                  <Percent className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
                <span className="text-[10px] text-slate-500 mt-0.5 block">Batas margin aman konveksi (default: 20%)</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Komisi Sales Marketing (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={0.5}
                    value={settings.finance.marketingCommissionPercent}
                    onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, marketingCommissionPercent: Number(e.target.value) } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-amber-800"
                  />
                  <Percent className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
                <span className="text-[10px] text-slate-500 mt-0.5 block">Persentase bonus closing untuk marketing internal</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Prefix Penomoran No. SPK Otomatis
                </label>
                <input
                  type="text"
                  value={settings.finance.spkNumberPrefix}
                  onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, spkNumberPrefix: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Contoh hasil: SPK-202610-001</span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Catatan Footer Default di Setiap Invoice
              </label>
              <textarea
                rows={2}
                value={settings.finance.invoiceFooterNote}
                onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, invoiceFooterNote: e.target.value } })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
              />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: KEBIJAKAN HRD, PRESENSI & GAJI                                     */}
      {/* ========================================================================= */}
      {activeTab === 'hrd' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4 max-w-3xl">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <Clock className="h-4 w-4 text-purple-600" />
              Kebijakan Jam Kerja, Denda Absensi & Upah Lembur
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Parameter ini mengontrol perhitungan slip gaji, denda keterlambatan face ID, dan radius geofence absensi.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Jam Masuk Kerja Standar</label>
                <input
                  type="time"
                  value={settings.hrd.workStartTime}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, workStartTime: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Karyawan absen setelah jam ini dikenakan denda keterlambatan</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Jam Pulang Kerja Standar</label>
                <input
                  type="time"
                  value={settings.hrd.workEndTime}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, workEndTime: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Lembur dihitung setelah jam pulang ini</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nominal Denda Keterlambatan Absen (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={settings.hrd.latePenaltyAmount}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, latePenaltyAmount: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-rose-700"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Otomatis dipotong dari slip gaji bulanan staf</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tarif Upah Lembur per Jam (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={2500}
                  value={settings.hrd.overtimeRatePerHour}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, overtimeRatePerHour: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-emerald-800"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Standar default: Rp 15.000 / jam lembur</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Radius Geofence GPS Absen (Meter)
                </label>
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={settings.hrd.attendanceGpsRadiusMeters}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, attendanceGpsRadiusMeters: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Toleransi jarak dari titik bengkel (default 50m)</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Titik Latitude Workshop</label>
                <input
                  type="number"
                  step={0.000001}
                  value={settings.hrd.officeLatitude}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, officeLatitude: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Titik Longitude Workshop</label>
                <input
                  type="number"
                  step={0.000001}
                  value={settings.hrd.officeLongitude}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, officeLongitude: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-[11px]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: MANAJEMEN AKUN STAF & ROLE RBAC                                     */}
      {/* ========================================================================= */}
      {activeTab === 'employees' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-600" />
                Manajemen Kredensial, Password & Role Staf
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Owner dan Admin dapat mereset password staf yang lupa, mengubah divisi/role, atau menonaktifkan akun staf yang telah resign.
              </p>
            </div>

            <div className="w-full sm:w-64">
              <input
                type="text"
                placeholder="Cari nama atau username staf..."
                value={employeeSearch}
                onChange={(e) => setEmployeeSearch(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 font-medium"
              />
            </div>
          </div>

          {isLoadingEmployees ? (
            <div className="p-8 text-center text-xs text-slate-400">Memuat data staf...</div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-900 text-white uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-2.5">Nama Karyawan</th>
                    <th className="p-2.5">Username Login</th>
                    <th className="p-2.5">Divisi / Role</th>
                    <th className="p-2.5">Gaji Pokok</th>
                    <th className="p-2.5 text-center">Status</th>
                    <th className="p-2.5 text-center">Aksi Kelola</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees
                    .filter((emp) =>
                      emp.fullName.toLowerCase().includes(employeeSearch.toLowerCase()) ||
                      emp.username.toLowerCase().includes(employeeSearch.toLowerCase()) ||
                      emp.division.toLowerCase().includes(employeeSearch.toLowerCase())
                    )
                    .map((emp) => (
                      <tr key={emp.id} className="hover:bg-slate-50">
                        <td className="p-2.5">
                          <span className="font-bold text-slate-900 block">{emp.fullName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{emp.phone}</span>
                        </td>
                        <td className="p-2.5 font-mono font-semibold text-indigo-700">
                          {emp.username}
                        </td>
                        <td className="p-2.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-100 text-slate-800 border border-slate-200">
                            {emp.division}
                          </span>
                        </td>
                        <td className="p-2.5 font-mono font-bold text-slate-900">
                          {formatRupiah(emp.baseSalary)}
                        </td>
                        <td className="p-2.5 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            emp.status === 'AKTIF'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}>
                            {emp.status}
                          </span>
                        </td>
                        <td className="p-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEmployee(emp);
                              setNewPasswordInput('');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] cursor-pointer inline-flex items-center gap-1 shadow-2xs transition-all active:scale-95"
                          >
                            <KeyRound className="h-3 w-3 text-amber-300" />
                            <span>Ganti Sandi / Role</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL TAMBAH REKENING BANK                                                */}
      {/* ========================================================================= */}
      {isAddBankModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Wallet className="h-5 w-5 text-emerald-600" />
                Tambah Rekening Bank Resmi
              </h3>
              <button
                type="button"
                onClick={() => setIsAddBankModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddBankAccount} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Bank</label>
                <select
                  value={newBankName}
                  onChange={(e) => setNewBankName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900"
                >
                  <option value="BCA">BCA (Bank Central Asia)</option>
                  <option value="MANDIRI">Bank Mandiri</option>
                  <option value="BRI">BRI (Bank Rakyat Indonesia)</option>
                  <option value="BNI">BNI (Bank Negara Indonesia)</option>
                  <option value="BSI">BSI (Bank Syariah Indonesia)</option>
                  <option value="CIMB">CIMB Niaga</option>
                  <option value="PERMATA">Bank Permata</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nomor Rekening</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 8161177699"
                  value={newBankNumber}
                  onChange={(e) => setNewBankNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Atas Nama Pemilik Rekening</label>
                <input
                  type="text"
                  required
                  value={newBankHolder}
                  onChange={(e) => setNewBankHolder(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Kantor Cabang (Opsional)</label>
                <input
                  type="text"
                  placeholder="Contoh: KCU Bandung"
                  value={newBankBranch}
                  onChange={(e) => setNewBankBranch(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddBankModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Tambahkan Rekening
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL EDIT AKUN / RESET PASSWORD KARYAWAN                                 */}
      {/* ========================================================================= */}
      {editingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-indigo-600" />
                Kelola Akun Staf: {editingEmployee.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEmployee(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployeeChanges} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Username Login:</span>
                  <span className="font-mono font-bold text-slate-900">{editingEmployee.username}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Jabatan:</span>
                  <span className="font-semibold text-slate-700">{editingEmployee.position}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reset Password Baru (Kosongkan jika tidak ingin ganti)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Masukkan password baru..."
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Divisi / Hak Akses (Role)</label>
                <select
                  value={editingEmployee.division}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, division: e.target.value as UserRole })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 uppercase"
                >
                  <option value="owner">OWNER (Direktur Utama)</option>
                  <option value="admin">ADMIN (Administrator)</option>
                  <option value="desain">DESAIN (Studio Tim Desain)</option>
                  <option value="produksi">PRODUKSI (Workshop Konveksi)</option>
                  <option value="marketing">MARKETING (Sales & Closing)</option>
                  <option value="digital_marketing">DIGITAL MARKETING</option>
                  <option value="content">CONTENT CREATOR</option>
                  <option value="purchasing">PURCHASING (Gudang & Bahan)</option>
                  <option value="shipping">SHIPPING (Ekspedisi & Kirim)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Status Keaktifan Akun</label>
                <select
                  value={editingEmployee.status}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, status: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                >
                  <option value="AKTIF">🟢 AKTIF (Dapat Login ke ERP)</option>
                  <option value="CUTI">🟡 CUTI SEMENTARA</option>
                  <option value="NONAKTIF">🔴 NONAKTIF (Resign / Akses Dicabut)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingEmployee(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
