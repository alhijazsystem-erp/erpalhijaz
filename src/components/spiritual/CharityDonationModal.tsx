'use client';

import React, { useState, useEffect } from 'react';
import { 
  HeartHandshake, 
  X, 
  Sparkles, 
  CheckCircle2, 
  Users, 
  Building2, 
  Calendar, 
  History, 
  CreditCard,
  Gift,
  Coins
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { UserRole } from '@/lib/types';

export interface SedekahRecord {
  id: string;
  employeeName: string;
  role: string;
  amount: number;
  date: string;
  notes?: string;
  monthPeriod: string; // e.g. "September 2026"
}

interface CharityDonationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
  userName?: string;
  onDonationConfirmed?: (record: SedekahRecord) => void;
}

const QUICK_AMOUNTS = [2000, 5000, 10000, 20000, 50000];

export function maskDonorName(name?: string): string {
  if (!name || name.trim() === '' || name.toLowerCase().includes('hamba allah')) {
    return 'Hamba Allah';
  }
  const parts = name.trim().split(' ');
  const maskedParts = parts.map((part) => {
    if (part.length <= 1) return part;
    if (part.length === 2) return part[0] + '*';
    return part[0] + '*'.repeat(Math.min(part.length - 1, 4));
  });
  return `Hamba Allah (${maskedParts.join(' ')})`;
}

export const CharityDonationModal: React.FC<CharityDonationModalProps> = ({
  isOpen,
  onClose,
  currentRole,
  userName,
  onDonationConfirmed,
}) => {
  const [selectedAmount, setSelectedAmount] = useState<number>(10000);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [donorName, setDonorName] = useState<string>(userName || 'Hamba Allah');
  const [donorRole, setDonorRole] = useState<string>(currentRole);
  const [notes, setNotes] = useState<string>('Sedekah harian berkah workshop');
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [donations, setDonations] = useState<SedekahRecord[]>([]);

  const currentMonthYear = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date());

  // Muat riwayat sedekah dari localStorage & bersihkan data dummy bawaan lama
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem('armey_charity_donations');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          // Bersihkan data bawaan seed dummy lama (id: sed-1 s/d sed-4 atau nama dummy Rapi Ganteng, Siti Marketing, dsb)
          const realDonations = parsed.filter((d: SedekahRecord) => 
            d && d.id && !['sed-1', 'sed-2', 'sed-3', 'sed-4'].includes(d.id) &&
            !['Rapi Ganteng', 'Siti Marketing', 'Pak Bos Owner', 'Budi Purchasing'].includes(d.employeeName)
          );
          setDonations(realDonations);
          localStorage.setItem('armey_charity_donations', JSON.stringify(realDonations));
          return;
        }
      }
      setDonations([]);
      localStorage.setItem('armey_charity_donations', JSON.stringify([]));
    } catch {
      setDonations([]);
    }
  }, [currentMonthYear]);

  // Update donor name jika userName berubah
  useEffect(() => {
    if (userName) setDonorName(userName);
  }, [userName]);

  if (!isOpen) return null;

  const currentAmountToDonate = customAmount ? parseInt(customAmount.replace(/\D/g, ''), 10) || 0 : selectedAmount;

  // Total Donasi Bulan Ini
  const monthlyTotal = donations
    .filter((d) => d.monthPeriod === currentMonthYear)
    .reduce((acc, d) => acc + d.amount, 0);

  const targetMonthlyDonation = 2000000; // Target Rp 2.000.000 per bulan
  const progressPercent = Math.min(100, Math.round((monthlyTotal / targetMonthlyDonation) * 100));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentAmountToDonate <= 0) {
      alert('Mohon pilih atau masukkan nominal sedekah yang valid.');
      return;
    }

    const newRecord: SedekahRecord = {
      id: `sed-${Date.now()}`,
      employeeName: donorName.trim() || 'Hamba Allah',
      role: donorRole,
      amount: currentAmountToDonate,
      date: new Date().toISOString().slice(0, 10),
      notes: notes.trim(),
      monthPeriod: currentMonthYear,
    };

    const updated = [newRecord, ...donations];
    setDonations(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_charity_donations', JSON.stringify(updated));
      
      // Update data akumulasi pemotongan slip gaji untuk nama karyawan ini
      const employeeDeductionKey = `armey_sedekah_deduction_${donorName.trim()}_${currentMonthYear}`;
      const existing = parseInt(localStorage.getItem(employeeDeductionKey) || '0', 10);
      localStorage.setItem(employeeDeductionKey, String(existing + currentAmountToDonate));

      // Trigger custom event agar komponen slip gaji / navbar terupdate seketika
      window.dispatchEvent(new CustomEvent('armey_sedekah_updated', { detail: newRecord }));
    }

    if (onDonationConfirmed) {
      onDonationConfirmed(newRecord);
    }

    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-xl rounded-3xl bg-white border border-slate-100 shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
        {/* Header Visual Bar */}
        <div className="h-2.5 w-full bg-gradient-to-r from-emerald-500 via-amber-400 to-indigo-600 shrink-0" />

        <div className="p-6 space-y-4 overflow-y-auto">
          {/* Title & Close Button */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white font-black shadow-md shadow-emerald-600/20">
                <HeartHandshake className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full inline-block">
                  Gerakan Sedekah AL HIJAZ Peduli
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">
                  Open Sedekah Harian & Tabungan Panti Asuhan
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Celengan Terkumpul & Penyaluran Panti Asuhan */}
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4 text-white space-y-3 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                  Celengan Sedekah Tim ({currentMonthYear})
                </span>
                <p className="text-2xl font-black text-white mt-0.5">
                  {formatRupiah(monthlyTotal)}
                </p>
                <span className="text-[11px] text-slate-300">
                  Target: {formatRupiah(targetMonthlyDonation)} • Terkumpul: <b>{progressPercent}%</b>
                </span>
              </div>
              <div className="text-right">
                <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] px-2.5 py-1 font-bold inline-block">
                  Alokasi Akhir Bulan
                </span>
                <p className="text-[11px] text-slate-300 font-semibold mt-1">
                  Panti Asuhan Yatim Piatu Al-Fajar
                </p>
                <p className="text-[9px] text-slate-400">Ujungberung, Kota Bandung</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
              <div
                className="bg-gradient-to-r from-emerald-400 to-amber-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Form Input Sedekah */}
          {!isSuccess ? (
            <form onSubmit={handleSubmit} className="space-y-4 pt-1">
              {/* Input Nama & Divisi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700">Nama Donatur / Karyawan:</label>
                    <span className="text-[10px] text-emerald-600 font-bold">Tersensor Otomatis 🔒</span>
                  </div>
                  <input
                    type="text"
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:border-indigo-600 focus:outline-none"
                    placeholder="Nama Karyawan"
                  />
                  <p className="text-[9px] text-slate-400 mt-1">
                    Nama akan disensor sebagai &quot;Hamba Allah&quot; di riwayat publik untuk menjaga keikhlasan.
                  </p>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Divisi / Posisi:</label>
                  <select
                    value={donorRole}
                    onChange={(e) => setDonorRole(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:border-indigo-600 focus:outline-none capitalize"
                  >
                    <option value="owner">Owner / Pimpinan</option>
                    <option value="desain">Tim Desain & Mockup</option>
                    <option value="marketing">Marketing & Sales</option>
                    <option value="admin">Admin & Keuangan</option>
                    <option value="purchasing">Purchasing & Shipping</option>
                    <option value="produksi">Produksi (Potong / Jahit / QC)</option>
                    <option value="content">Content Creator</option>
                  </select>
                </div>
              </div>

              {/* Pilihan Nominal Cepat */}
              <div>
                <label className="font-bold text-slate-800 text-xs block mb-1.5 flex items-center gap-1.5">
                  <Coins className="h-4 w-4 text-amber-500" />
                  <span>Pilih Nominal Sedekah Hari Ini:</span>
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {QUICK_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(amt);
                        setCustomAmount('');
                      }}
                      className={`py-2 px-1 rounded-xl text-xs font-black transition-all border cursor-pointer ${
                        selectedAmount === amt && !customAmount
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm scale-102'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {formatRupiah(amt)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Nominal Bebas */}
              <div>
                <label className="font-bold text-slate-600 text-xs block mb-1">
                  Atau Masukkan Nominal Lain:
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">Rp</span>
                  <input
                    type="text"
                    value={customAmount}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setCustomAmount(val ? Number(val).toLocaleString('id-ID') : '');
                    }}
                    placeholder="Contoh: 25.000"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Catatan Transparansi Potong Slip Gaji */}
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2.5">
                <CreditCard className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed">
                  <span className="font-bold">Otomatis Terpotong di Slip Gaji:</span>
                  <p className="mt-0.5 text-amber-800">
                    Nominal <b>{formatRupiah(currentAmountToDonate)}</b> akan dicatat sebagai potongan resmi <i>&ldquo;Sedekah Rutin Team AL HIJAZ Peduli&rdquo;</i> pada slip gaji periode <b>{currentMonthYear}</b> dan disalurkan ke panti asuhan di akhir bulan.
                  </p>
                </div>
              </div>

              {/* Tombol Konfirmasi Sedekah */}
              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black text-sm shadow-lg shadow-emerald-700/25 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <HeartHandshake className="h-5 w-5" />
                <span>Bismillah, Sedekah {formatRupiah(currentAmountToDonate)}</span>
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-6 text-center space-y-3 my-4 animate-in zoom-in duration-300">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h4 className="text-base font-black text-emerald-950">
                Alhamdulillah, Sedekah Berhasil Dicatat!
              </h4>
              <p className="text-xs text-emerald-800 max-w-sm mx-auto">
                Terima kasih, <b>{maskDonorName(donorName)}</b>! Nama Anda disensor di tampilan umum demi menjaga keikhlasan amal jariyah. Semoga Allah melipatgandakan rezeki Anda.
              </p>
            </div>
          )}

          {/* Riwayat Sedekah Tim Terkini (Nama Tersensor) */}
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <h5 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <History className="h-3.5 w-3.5 text-indigo-600" />
                <span>Riwayat Sedekah Tim AL HIJAZ Terbaru</span>
              </h5>
              <span className="text-[10px] text-slate-400 font-semibold">🔒 Nama Donatur Disensor</span>
            </div>

            {donations.length === 0 ? (
              <div className="py-6 px-4 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <p className="text-xs font-bold text-slate-600">Belum ada donasi sedekah di bulan ini.</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Jadilah yang pertama berinfaq berkah untuk panti asuhan!</p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {donations.slice(0, 10).map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-[10px]">
                        🤲
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">{maskDonorName(d.employeeName)}</span>
                          <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-1 py-0.2 rounded font-black uppercase">
                            Anonim
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 capitalize">Divisi {d.role.replace('_', ' ')} • {d.date}</span>
                      </div>
                    </div>
                    <span className="font-black text-emerald-700">{formatRupiah(d.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
