'use client';

import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, 
  CheckSquare, 
  AlertTriangle, 
  Target, 
  Star, 
  Send, 
  Sparkles, 
  Calendar, 
  User, 
  Clock, 
  Award, 
  Filter,
  CheckCircle2,
  Layers,
  MessageSquare,
  Trash2
} from 'lucide-react';
import { UserRole } from '@/lib/types';

export interface DailyLogbookEntry {
  id: string;
  employeeName: string;
  role: string;
  date: string;
  spkNumbers: string[];
  totalQtyPcs: number;
  completedTasks: string[];
  blockers: string;
  tomorrowTarget: string;
  ceoRating?: number; // 1-5
  ceoComment?: string;
  submittedAt: string;
}

const INITIAL_LOGBOOKS: DailyLogbookEntry[] = [];

interface DailyActivityLogbookViewProps {
  currentRole: UserRole;
  userName?: string;
}

export const DailyActivityLogbookView: React.FC<DailyActivityLogbookViewProps> = ({
  currentRole,
  userName = 'Karyawan Hebat',
}) => {
  const isCeo = currentRole === 'owner';
  const [logbooks, setLogbooks] = useState<DailyLogbookEntry[]>(INITIAL_LOGBOOKS);
  const [filterRole, setFilterRole] = useState<string>('ALL');

  // Form State
  const [spkInput, setSpkInput] = useState('');
  const [qtyInput, setQtyInput] = useState('');
  const [tasksInput, setTasksInput] = useState('');
  const [blockersInput, setBlockersInput] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Review CEO State
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [ratingVal, setRatingVal] = useState<number>(5);
  const [commentVal, setCommentVal] = useState<string>('Bagus sekali! Pertahankan kualitas dan semangatnya!');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_daily_logbooks');
        if (stored) {
          const parsed = JSON.parse(stored);
          const cleaned = Array.isArray(parsed) 
            ? parsed.filter((l: DailyLogbookEntry) => l.id !== 'log-1' && l.id !== 'log-2') 
            : [];
          setLogbooks(cleaned);
          localStorage.setItem('armey_daily_logbooks', JSON.stringify(cleaned));
        } else {
          setLogbooks([]);
          localStorage.setItem('armey_daily_logbooks', JSON.stringify([]));
        }
      } catch (e) {
        console.error('Error loading logbooks:', e);
      }
    }
  }, []);

  const saveLogbooks = (list: DailyLogbookEntry[]) => {
    setLogbooks(list);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_daily_logbooks', JSON.stringify(list));
    }
  };

  const handleSubmitLogbook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qtyInput) return;

    const taskList = tasksInput
      .split('\n')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const newLog: DailyLogbookEntry = {
      id: `log-${Date.now()}`,
      employeeName: userName,
      role: currentRole.toUpperCase(),
      date: new Date().toISOString().split('T')[0],
      spkNumbers: [spkInput.trim()],
      totalQtyPcs: Number(qtyInput) || 0,
      completedTasks: taskList,
      blockers: blockersInput.trim() || 'Tidak ada kendala, semua berjalan optimal.',
      tomorrowTarget: targetInput.trim(),
      submittedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
    };

    const next = [newLog, ...logbooks];
    saveLogbooks(next);
    setIsFormOpen(false);
    setQtyInput('');
    setBlockersInput('');
    alert('✅ Logbook aktivitas harian berhasil disimpan dan dikirim ke Pak CEO untuk dinilai!');
  };

  const handleCeoReview = (id: string) => {
    const next = logbooks.map((l) =>
      l.id === id ? { ...l, ceoRating: ratingVal, ceoComment: commentVal } : l
    );
    saveLogbooks(next);
    setReviewingId(null);
    alert('✅ Penilaian & Apresiasi Pak CEO berhasil disimpan!');
  };

  const filteredLogs = filterRole === 'ALL'
    ? logbooks
    : logbooks.filter((l) => l.role.toLowerCase().includes(filterRole.toLowerCase()));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 md:p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-indigo-900/60">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 border border-emerald-400/30 px-3 py-0.5 text-emerald-300 text-xs font-bold">
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Daily Logbook & Target OKR Karyawan</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
            Aktivitas Harian, Pencapaian Pcs & Review Langsung Pak CEO
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl font-medium">
            Setiap karyawan mencatatkan SPK yang dikerjakan, jumlah pcs yang terselesaikan, kendala di lapangan, serta target besok pagi untuk ditinjau dan diapresiasi oleh Pak CEO.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/25 transition-all cursor-pointer active:scale-95 shrink-0 self-start md:self-center"
        >
          <Sparkles className="h-4 w-4" />
          <span>{isFormOpen ? 'Tutup Formulir' : '+ Tulis Logbook Hari Ini'}</span>
        </button>
      </div>

      {/* Form Tulis Logbook */}
      {isFormOpen && (
        <div className="rounded-3xl border border-indigo-200 bg-white p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-indigo-600" />
              <span>Formulir Logbook Aktivitas Harian ({userName} - {currentRole.toUpperCase()})</span>
            </h3>
            <span className="text-[10px] font-bold text-slate-400">
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          </div>

          <form onSubmit={handleSubmitLogbook} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">No. SPK yang Dikerjakan:</label>
              <input
                type="text"
                required
                value={spkInput}
                onChange={(e) => setSpkInput(e.target.value)}
                placeholder="Contoh: SPK-2026-001, SPK-2026-002"
                className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Total Volume Pcs Terselesaikan Hari Ini:</label>
              <input
                type="number"
                required
                min="1"
                value={qtyInput}
                onChange={(e) => setQtyInput(e.target.value)}
                placeholder="Contoh: 150"
                className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Rincian Tugas yang Selesai (Satu per baris):</label>
              <textarea
                rows={3}
                required
                value={tasksInput}
                onChange={(e) => setTasksInput(e.target.value)}
                placeholder="1. Potong kain 3 roll&#10;2. Sortir ukuran&#10;3. Serah terima ke meja jahit"
                className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Kendala / Masalah Lapangan Hari Ini (Jika ada):</label>
              <input
                type="text"
                value={blockersInput}
                onChange={(e) => setBlockersInput(e.target.value)}
                placeholder="Contoh: Mesin jahit no 3 sempat putus benang, stok kancing habis"
                className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Target Prioritas Besok Pagi:</label>
              <input
                type="text"
                required
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                placeholder="Contoh: Menyelesaikan 200 pcs kemeja bordir sebelum jam 12"
                className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900"
              />
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 text-slate-500 font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black shadow-md cursor-pointer"
              >
                Kirim Logbook Harian
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter & Daftar Riwayat Logbook */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-indigo-600" />
            <span>Laporan Aktivitas & Review CEO ({filteredLogs.length})</span>
          </h3>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-semibold">Filter Divisi:</span>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white p-1.5 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="ALL">Semua Divisi</option>
              <option value="POTONG">Cutting / Potong</option>
              <option value="SEWING">Sewing / Penjahit</option>
              <option value="SABLON">Sablon</option>
              <option value="BORDIR">Bordir</option>
              <option value="FINISHING">QC & Packing</option>
              <option value="MARKETING">Marketing</option>
              <option value="DESAIN">Desain</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="rounded-3xl border border-slate-200 bg-white p-5 md:p-6 shadow-xs space-y-4 hover:border-indigo-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-black">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-slate-900">{log.employeeName}</h4>
                      <span className="rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2 py-0.2">
                        {log.role}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {log.date} &bull; Dikirim {log.submittedAt}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  <span className="rounded-xl bg-slate-900 text-amber-400 font-mono text-xs font-black px-3 py-1">
                    {log.totalQtyPcs} Pcs Selesai
                  </span>
                  {log.spkNumbers.map((spk, idx) => (
                    <span key={idx} className="rounded-xl bg-indigo-50 text-indigo-800 font-mono text-xs font-bold px-2.5 py-1">
                      {spk}
                    </span>
                  ))}
                </div>
              </div>

              {/* Rincian Pekerjaan */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1.5 md:col-span-1">
                  <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                    <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
                    Tugas yang Diselesaikan:
                  </span>
                  <ul className="space-y-1 text-slate-700 font-medium list-disc list-inside">
                    {log.completedTasks.map((task, i) => (
                      <li key={i}>{task}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5 md:col-span-1">
                  <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                    Kendala / Hambatan Lapangan:
                  </span>
                  <p className="text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100 font-medium">
                    {log.blockers}
                  </p>
                </div>

                <div className="space-y-1.5 md:col-span-1">
                  <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                    <Target className="h-3.5 w-3.5 text-indigo-600" />
                    Target Prioritas Besok:
                  </span>
                  <p className="text-indigo-950 bg-indigo-50/60 p-2.5 rounded-xl border border-indigo-100 font-semibold">
                    {log.tomorrowTarget}
                  </p>
                </div>
              </div>

              {/* Review & Rating dari CEO */}
              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-amber-50/60 via-slate-50 to-white p-3.5 rounded-2xl border border-amber-200/60">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1">
                      <User className="h-3 w-3 text-amber-600" />
                      <span>Review & Rating Pak CEO:</span>
                    </span>
                    {log.ceoRating ? (
                      <div className="flex items-center text-amber-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${i < log.ceoRating! ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                          />
                        ))}
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-400 italic">Menunggu review Pak CEO</span>
                    )}
                  </div>
                  {log.ceoComment && (
                    <p className="text-xs text-slate-800 font-medium italic">
                      &ldquo;{log.ceoComment}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 self-start sm:self-center">
                  {isCeo && (
                    <button
                      type="button"
                      onClick={() => {
                        setReviewingId(log.id);
                        setRatingVal(log.ceoRating || 5);
                        setCommentVal(log.ceoComment || 'Kerja bagus! Pertahankan semangatnya!');
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0"
                    >
                      <Award className="h-3.5 w-3.5" />
                      <span>{log.ceoRating ? 'Ubah Penilaian' : 'Beri Nilai & Komentar'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Hapus catatan logbook dari ${log.employeeName} (${log.date})?`)) {
                        const updated = logbooks.filter(l => l.id !== log.id);
                        saveLogbooks(updated);
                      }
                    }}
                    title="Hapus Logbook"
                    className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Form Penilaian CEO (Modal Inline) */}
              {reviewingId === log.id && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-amber-950">
                    <span>Beri Penilaian Kinerja untuk {log.employeeName}</span>
                    <button onClick={() => setReviewingId(null)} className="text-slate-400">✕</button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-slate-700">Rating Bintang:</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setRatingVal(val)}
                          className="p-1 cursor-pointer"
                        >
                          <Star className={`h-5 w-5 ${val <= ratingVal ? 'fill-amber-500 text-amber-500' : 'text-slate-300'}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Catatan Apresiasi / Evaluasi:</label>
                    <input
                      type="text"
                      value={commentVal}
                      onChange={(e) => setCommentVal(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-2 font-medium bg-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setReviewingId(null)} className="px-3 py-1 text-slate-500 font-bold">Batal</button>
                    <button onClick={() => handleCeoReview(log.id)} className="px-4 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold">Simpan Review</button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {filteredLogs.length === 0 && (
            <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center space-y-2">
              <ClipboardList className="h-10 w-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">Belum Ada Catatan Logbook Harian</p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Data bawaan telah dibersihkan. Karyawan dapat mengisi laporan aktivitas harian dan target kerja melalui formulir di atas.
              </p>
              <button
                type="button"
                onClick={() => setIsFormOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs mt-2 cursor-pointer"
              >
                <span>Isi Logbook Hari Ini</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
