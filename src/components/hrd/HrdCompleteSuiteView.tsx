'use client';

import React, { useState } from 'react';
import { 
  Users, 
  UserPlus, 
  FileText, 
  Award, 
  CheckCircle2, 
  Clock, 
  Briefcase, 
  TrendingUp, 
  Star, 
  Search, 
  Download, 
  Printer, 
  Sparkles,
  ChevronRight,
  Filter
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';

export interface JobCandidate {
  id: string;
  name: string;
  appliedPosition: string;
  stage: 'APPLIED' | 'SCREENING' | 'SKILL_TEST' | 'INTERVIEW' | 'HIRED' | 'REJECTED';
  experienceYears: number;
  portfolioUrl?: string;
  phone: string;
  ratingScore: number; // 1-100
  notes: string;
  appliedDate: string;
}

export interface EmployeeContract {
  id: string;
  employeeName: string;
  nik: string;
  role: string;
  contractType: 'PKWT' | 'PKWTT';
  startDate: string;
  endDate?: string;
  baseSalary: number;
  allowance: number;
  bpjsStatus: string;
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED';
}

const INITIAL_CANDIDATES: JobCandidate[] = [];

const INITIAL_CONTRACTS: EmployeeContract[] = [];

import { OfficialEmployeeDatabaseView } from './OfficialEmployeeDatabaseView';
import { ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';

interface HrdCompleteSuiteViewProps {
  currentRole: UserRole;
  onSelectEmployeeForLogin?: (employee: ArmeyOfficialEmployee) => void;
}

export const HrdCompleteSuiteView: React.FC<HrdCompleteSuiteViewProps> = ({ currentRole, onSelectEmployeeForLogin }) => {
  const [activeSubTab, setActiveSubTab] = useState<'DATABASE' | 'ATS' | 'CONTRACTS' | 'REVIEW360'>('DATABASE');
  const [candidates, setCandidates] = useState<JobCandidate[]>(INITIAL_CANDIDATES);
  const [contracts, setContracts] = useState<EmployeeContract[]>(INITIAL_CONTRACTS);
  const [selectedContractForPrint, setSelectedContractForPrint] = useState<EmployeeContract | null>(null);

  const moveStage = (candId: string, newStage: JobCandidate['stage']) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candId ? { ...c, stage: newStage } : c))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Sistem HRD Terpadu: Database Resmi, Rekrutmen ATS & Kontrak Kerja
            </h2>
            <span className="rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold px-2.5 py-0.5">
              Suite HRD Lengkap
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Manajemen siklus hidup karyawan AL HIJAZ GARMENT dari database induk karyawan resmi, akun login ERP, proses ATS, hingga kontrak PKWT.
          </p>
        </div>

        {/* Sub-tab Navigation */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveSubTab('DATABASE')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeSubTab === 'DATABASE'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            👥 Database Karyawan Resmi
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('ATS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeSubTab === 'ATS'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🎯 Recruitment ATS
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('CONTRACTS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeSubTab === 'CONTRACTS'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            📋 Kontrak PKWT/PKWTT
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('REVIEW360')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeSubTab === 'REVIEW360'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ⭐ Review 360°
          </button>
        </div>
      </div>

      {/* SUB-TAB 0: DATABASE KARYAWAN RESMI AL HIJAZ */}
      {activeSubTab === 'DATABASE' && (
        <OfficialEmployeeDatabaseView 
          currentRole={currentRole} 
          onSelectEmployeeForLogin={onSelectEmployeeForLogin}
        />
      )}

      {/* SUB-TAB 1: RECRUITMENT ATS */}
      {activeSubTab === 'ATS' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pelamar Masuk</span>
              <p className="text-xl font-black text-slate-900 mt-0.5">{candidates.length} Kandidat</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tes Jahit & Skill</span>
              <p className="text-xl font-black text-indigo-700 mt-0.5">{candidates.filter(c => c.stage === 'SKILL_TEST').length} Orang</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Interview Final</span>
              <p className="text-xl font-black text-amber-700 mt-0.5">{candidates.filter(c => c.stage === 'INTERVIEW').length} Orang</p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 shadow-xs">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Diterima Kerja</span>
              <p className="text-xl font-black text-emerald-600 mt-0.5">{candidates.filter(c => c.stage === 'HIRED').length} Orang</p>
            </div>
          </div>

          {/* Tabel Kandidat Pelamar */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Pipeline Seleksi Calon Tim AL HIJAZ</h3>
              <span className="text-xs text-slate-400">Tahapan: Berkas &rarr; Tes Keterampilan Mesin &rarr; Wawancara &rarr; PKWT</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Nama Pelamar</th>
                    <th className="p-3">Posisi Dilamar</th>
                    <th className="p-3 text-center">Pengalaman</th>
                    <th className="p-3 text-center">Skor Uji Skill</th>
                    <th className="p-3">Status Tahapan</th>
                    <th className="p-3">Catatan HRD</th>
                    <th className="p-3 text-right">Aksi Pindah Tahap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {candidates.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        <UserPlus className="h-8 w-8 mx-auto mb-2 text-slate-300 opacity-60" />
                        <p className="font-bold text-slate-600 text-sm">Belum Ada Pelamar Masuk</p>
                        <p className="text-xs text-slate-400 mt-1">Daftar kandidat pelamar kerja workshop akan tampil di sini saat ada rekrutmen baru.</p>
                      </td>
                    </tr>
                  ) : (
                    candidates.map((cand) => (
                      <tr key={cand.id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <span className="font-bold text-slate-900 block">{cand.name}</span>
                          <span className="text-[11px] text-slate-400 font-mono">{cand.phone}</span>
                        </td>
                        <td className="p-3 font-semibold text-indigo-900">{cand.appliedPosition}</td>
                        <td className="p-3 text-center font-bold text-slate-700">{cand.experienceYears} Tahun</td>
                        <td className="p-3 text-center">
                          <span className="rounded-lg bg-emerald-100 text-emerald-800 font-mono font-black px-2 py-0.5">
                            {cand.ratingScore}/100
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            cand.stage === 'HIRED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : cand.stage === 'SKILL_TEST'
                              ? 'bg-indigo-100 text-indigo-800'
                              : cand.stage === 'INTERVIEW'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            {cand.stage}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600 text-[11px] max-w-xs">{cand.notes}</td>
                        <td className="p-3 text-right">
                          <select
                            value={cand.stage}
                            onChange={(e) => moveStage(cand.id, e.target.value as any)}
                            className="rounded-lg border border-slate-300 p-1 text-[11px] font-bold text-slate-700 bg-white"
                          >
                            <option value="APPLIED">Applied</option>
                            <option value="SKILL_TEST">Skill Test (Jahit/Grafis)</option>
                            <option value="INTERVIEW">Interview</option>
                            <option value="HIRED">✓ Hired (Diterima)</option>
                            <option value="REJECTED">✕ Tolak</option>
                          </select>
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

      {/* SUB-TAB 2: KONTRAK KERJA (PKWT / PKWTT) */}
      {activeSubTab === 'CONTRACTS' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">Buku Register Perjanjian Kerja Karyawan</h3>
                <p className="text-xs text-slate-500">Standar Hukum Ketenagakerjaan RI &bull; Perlindungan Hak Karyawan & Kerahasiaan Formula Produksi</p>
              </div>
              <button
                type="button"
                onClick={() => alert('Fitur terintegrasi dengan pencetakan surat perjanjian PKWT standar format A4.')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>+ Buat Draft PKWT Baru</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">No. Dokumen</th>
                    <th className="p-3">Nama Karyawan & NIK</th>
                    <th className="p-3">Posisi / Divisi</th>
                    <th className="p-3 text-center">Jenis Kontrak</th>
                    <th className="p-3">Masa Berlaku</th>
                    <th className="p-3 text-right">Gaji Pokok & Tunjangan</th>
                    <th className="p-3">BPJS</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {contracts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        <FileText className="h-8 w-8 mx-auto mb-2 text-slate-300 opacity-60" />
                        <p className="font-bold text-slate-600 text-sm">Belum Ada Register Kontrak Kerja</p>
                        <p className="text-xs text-slate-400 mt-1">Surat perjanjian PKWT/PKWTT yang telah diterbitkan akan terdaftar di sini.</p>
                      </td>
                    </tr>
                  ) : (
                    contracts.map((ctr) => (
                      <tr key={ctr.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-purple-700">{ctr.id}</td>
                        <td className="p-3">
                          <span className="font-bold text-slate-900 block">{ctr.employeeName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">NIK: {ctr.nik}</span>
                        </td>
                        <td className="p-3 font-semibold text-slate-800">{ctr.role}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                            ctr.contractType === 'PKWTT' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {ctr.contractType}
                          </span>
                        </td>
                        <td className="p-3 text-[11px] text-slate-600">
                          {ctr.startDate} s/d {ctr.endDate || 'Tetap'}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900">
                          {formatRupiah(ctr.baseSalary + ctr.allowance)}
                        </td>
                        <td className="p-3 text-[10px] text-slate-600">{ctr.bpjsStatus}</td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedContractForPrint(ctr)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-purple-50 text-purple-700 font-bold text-xs"
                          >
                            Lihat Surat
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal / Preview Cetak PKWT */}
          {selectedContractForPrint && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
              <div className="w-full max-w-2xl rounded-3xl bg-white p-8 shadow-2xl space-y-6 my-8 text-xs text-slate-800">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <h3 className="text-base font-black text-slate-900">
                    Surat Perjanjian Kerja Waktu Tertentu (PKWT)
                  </h3>
                  <button onClick={() => setSelectedContractForPrint(null)} className="text-slate-400 text-sm font-bold">✕</button>
                </div>

                <div className="space-y-3 font-serif leading-relaxed text-justify">
                  <p>
                    Pada hari ini, disepakati perjanjian kerja antara <b>AL HIJAZ GARMENT</b> yang diwakili oleh <b>Pak CEO</b> (Pihak Pertama) dan <b>{selectedContractForPrint.employeeName}</b> NIK {selectedContractForPrint.nik} (Pihak Kedua).
                  </p>
                  <p>
                    <b>Pasal 1: Tugas & Penempatan</b> &bull; Pihak Kedua ditempatkan sebagai <b>{selectedContractForPrint.role}</b> dengan masa kerja efektif terhitung sejak <b>{selectedContractForPrint.startDate}</b>.
                  </p>
                  <p>
                    <b>Pasal 2: Kompensasi & BPJS</b> &bull; Pihak Pertama memberikan hak imbalan berupa Gaji Pokok sebesar <b>{formatRupiah(selectedContractForPrint.baseSalary)}</b> dan Tunjangan Operasional <b>{formatRupiah(selectedContractForPrint.allowance)}</b>, serta pendaftaran kepesertaan BPJS Ketenagakerjaan.
                  </p>
                  <p>
                    <b>Pasal 3: Kerahasiaan Pola & SOP</b> &bull; Pihak Kedua berkewajiban menjaga kerahasiaan master pola jahit, data pelanggan, dan formula sablon milik AL HIJAZ GARMENT.
                  </p>
                </div>

                <div className="pt-6 border-t border-slate-200 grid grid-cols-2 text-center text-xs">
                  <div>
                    <span className="text-slate-500 block mb-12">Pihak Pertama (Manajemen AL HIJAZ)</span>
                    <p className="font-bold underline">Pak CEO</p>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-12">Pihak Kedua (Karyawan)</span>
                    <p className="font-bold underline">{selectedContractForPrint.employeeName}</p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3">
                  <button onClick={() => setSelectedContractForPrint(null)} className="px-4 py-2 text-slate-500 font-bold">Tutup</button>
                  <button onClick={() => window.print()} className="px-5 py-2 rounded-xl bg-purple-600 text-white font-bold">Cetak Surat A4</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: REVIEW 360 DERAJAT */}
      {activeSubTab === 'REVIEW360' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900">Evaluasi Kinerja 360° (Peers, Supervisor & Subordinate)</h3>
              <p className="text-xs text-slate-500">Mencakup 4 Dimensi: Kerapian Hasil Jahitan/Sablon, Kecepatan Kerja, Kedisiplinan & Akhlak Tim</p>
            </div>
            <span className="rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold px-3 py-1">
              Periode Q3 2026
            </span>
          </div>

          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center space-y-3">
            <Award className="h-10 w-10 mx-auto text-purple-400 opacity-70" />
            <p className="font-bold text-slate-800 text-sm">Belum Ada Evaluasi 360° Periode Ini</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Penilaian rekan kerja dan supervisor divisi konveksi (Cutting, Sewing, Sablon, Finishing) akan muncul secara otomatis saat sesi kuesioner evaluasi triwulan diaktifkan.
            </p>
            <button
              type="button"
              onClick={() => alert('Formulir Evaluasi 360° Triwulan siap diisi oleh masing-masing Head Divisi & Supervisor.')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
            >
              <Award className="h-3.5 w-3.5" />
              <span>Mulai Sesi Evaluasi 360° Baru</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
