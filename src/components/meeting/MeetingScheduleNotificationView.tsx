'use client';

import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  BellRing, 
  Users, 
  MapPin, 
  Plus, 
  Trash2, 
  AlertCircle, 
  CheckCircle2, 
  Coffee, 
  Sparkles, 
  Video, 
  Building2,
  CalendarDays,
  Send,
  Volume2
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { speakAiVoice } from '@/lib/aiVoice';

export interface ScheduledMeeting {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm WIB
  location: string;
  isOnline: boolean;
  targetDivisions: string[]; // ['ALL', 'PRODUKSI', 'MARKETING', etc]
  hostName: string;
  agendas: string[];
  notes?: string;
  createdAt: string;
}

export interface FactoryHoliday {
  date: string;
  name: string;
  type: 'NASIONAL' | 'CUTI_BERSAMA';
  daysCount: number;
}

const FACTORY_HOLIDAYS_2026: FactoryHoliday[] = [];

const INITIAL_MEETINGS: ScheduledMeeting[] = [];

interface MeetingScheduleNotificationViewProps {
  currentRole: UserRole;
  onJoinZoom?: () => void;
}

export const MeetingScheduleNotificationView: React.FC<MeetingScheduleNotificationViewProps> = ({
  currentRole,
  onJoinZoom,
}) => {
  const [meetings, setMeetings] = useState<ScheduledMeeting[]>([]);
  const [holidays, setHolidays] = useState<FactoryHoliday[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);
  
  // Meeting Form
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('08:30 WIB');
  const [newLocation, setNewLocation] = useState('Ruang Workshop Utama / Zoom Meet');
  const [newIsOnline, setNewIsOnline] = useState(true);
  const [newDivisions, setNewDivisions] = useState<string>('Semua Divisi (All-Hands)');
  const [newAgendas, setNewAgendas] = useState<string>('1. Evaluasi Produksi\n2. Target SPK Hari Ini');
  const [newNotes, setNewNotes] = useState('');

  // Holiday Form
  const [newHolDate, setNewHolDate] = useState('');
  const [newHolName, setNewHolName] = useState('');
  const [newHolType, setNewHolType] = useState<'NASIONAL' | 'CUTI_BERSAMA'>('NASIONAL');
  const [newHolDays, setNewHolDays] = useState(1);

  const canManage = ['owner', 'admin'].includes(currentRole);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_scheduled_meetings');
        if (stored) {
          const parsed: ScheduledMeeting[] = JSON.parse(stored);
          const cleaned = parsed.filter(m => m.id !== 'meet-1' && m.id !== 'meet-2');
          setMeetings(cleaned);
          localStorage.setItem('armey_scheduled_meetings', JSON.stringify(cleaned));
        } else {
          setMeetings([]);
        }

        const storedHolidays = localStorage.getItem('armey_company_holidays');
        if (storedHolidays) {
          setHolidays(JSON.parse(storedHolidays));
        } else {
          setHolidays([]);
        }
      } catch (e) {
        console.error('Error loading meetings or holidays:', e);
      }
    }
  }, []);

  const saveMeetings = (list: ScheduledMeeting[]) => {
    setMeetings(list);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_scheduled_meetings', JSON.stringify(list));
    }
  };

  const saveHolidays = (list: FactoryHoliday[]) => {
    setHolidays(list);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_company_holidays', JSON.stringify(list));
    }
  };

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHolDate || !newHolName.trim()) {
      alert('Mohon isi tanggal dan nama hari libur.');
      return;
    }
    const item: FactoryHoliday = {
      date: newHolDate,
      name: newHolName.trim(),
      type: newHolType,
      daysCount: Number(newHolDays) || 1,
    };
    const next = [...holidays, item].sort((a, b) => a.date.localeCompare(b.date));
    saveHolidays(next);
    setIsHolidayModalOpen(false);
    setNewHolDate('');
    setNewHolName('');
    setNewHolDays(1);
  };

  const handleDeleteHoliday = (index: number) => {
    if (confirm('Hapus jadwal hari libur ini?')) {
      const next = holidays.filter((_, i) => i !== index);
      saveHolidays(next);
    }
  };

  const handleAddMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDate) {
      alert('Mohon isi judul rapat dan tanggal pelaksanaan.');
      return;
    }

    const agendaList = newAgendas
      .split('\n')
      .map((a) => a.trim())
      .filter((a) => a.length > 0);

    const meeting: ScheduledMeeting = {
      id: `meet-${Date.now()}`,
      title: newTitle.trim(),
      date: newDate,
      time: newTime.trim(),
      location: newLocation.trim(),
      isOnline: newIsOnline,
      targetDivisions: [newDivisions],
      hostName: currentRole === 'owner' ? 'Pak CEO' : 'Admin Operasional',
      agendas: agendaList,
      notes: newNotes.trim(),
      createdAt: new Date().toISOString().split('T')[0],
    };

    const next = [meeting, ...meetings];
    saveMeetings(next);
    setIsModalOpen(false);
    setNewTitle('');
    setNewDate('');
    setNewNotes('');

    // Suarakan pengumuman rapat baru
    speakAiVoice(`Pengumuman: Jadwal rapat baru "${meeting.title}" telah diagendakan untuk tanggal ${meeting.date} pukul ${meeting.time}. Seluruh tim terkait dimohon bersiap.`);
  };

  const handleDeleteMeeting = (id: string) => {
    if (confirm('Hapus jadwal meeting ini?')) {
      const filtered = meetings.filter((m) => m.id !== id);
      saveMeetings(filtered);
    }
  };

  // Cek apakah ada rapat H-1 (besok) atau hari ini
  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const upcomingHMinusOne = meetings.filter(
    (m) => m.date === tomorrowStr || m.date === todayStr
  );

  return (
    <div className="space-y-6">
      {/* Top Banner Alert H-1 Meeting jika ada */}
      {upcomingHMinusOne.length > 0 && (
        <div className="rounded-3xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 p-5 text-slate-950 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-amber-300">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-amber-600 shadow-md animate-bounce">
              <BellRing className="h-6 w-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 text-amber-300 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider">
                <AlertCircle className="h-3 w-3" />
                <span>PEMBERITAHUAN H-1 RAPAT / BRIEFING</span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-white mt-1">
                {upcomingHMinusOne[0].date === todayStr ? 'HARI INI ADA RAPAT:' : 'BESOK ADA BRIEFING / RAPAT:'} {upcomingHMinusOne[0].title}
              </h3>
              <p className="text-xs text-amber-100 font-semibold mt-0.5">
                Pukul <b>{upcomingHMinusOne[0].time}</b> &bull; Lokasi: <b>{upcomingHMinusOne[0].location}</b> &bull; Peserta: <b>{upcomingHMinusOne[0].targetDivisions.join(', ')}</b>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end md:self-center shrink-0">
            {onJoinZoom && (
              <button
                type="button"
                onClick={onJoinZoom}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-black text-xs shadow-md transition-all cursor-pointer active:scale-95"
              >
                <Video className="h-4 w-4 text-amber-400" />
                <span>Buka Ruang Zoom</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const m = upcomingHMinusOne[0];
                speakAiVoice(`Perhatian seluruh tim. ${m.date === todayStr ? 'Hari ini' : 'Besok'} jam ${m.time} ada ${m.title} yang dipimpin oleh ${m.hostName}. Dimohon hadir tepat waktu.`);
              }}
              className="p-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold transition-all cursor-pointer"
              title="Dengarkan pengumuman suara"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Jadwal Meeting, Briefing Pagi & Kalender Libur Pabrik 2026
            </h2>
            <span className="rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-bold px-2.5 py-0.5">
              Notif H-1 Otomatis
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Owner dan manajemen menentukan jadwal koordinasi berkala. Seluruh tim menerima pengingat otomatis sehari sebelum briefing dimulai.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer active:scale-95 shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Jadwal Meeting</span>
          </button>
        )}
      </div>

      {/* 2 Kolom Layout: Kiri (Agenda Meeting Terjadwal), Kanan (Hari Libur 2026) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom 1 & 2: Daftar Meeting Terjadwal */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-indigo-600" />
              <span>Agenda Rapat & Briefing Terjadwal ({meetings.length})</span>
            </h3>
            <span className="text-[11px] text-slate-400 font-medium">
              Dipantau Seluruh Divisi
            </span>
          </div>

          <div className="space-y-3">
            {meetings.map((meet) => {
              const isTomorrow = meet.date === tomorrowStr;
              const isToday = meet.date === todayStr;

              return (
                <div
                  key={meet.id}
                  className={`rounded-2xl border p-5 transition-all shadow-xs ${
                    isToday
                      ? 'border-emerald-300 bg-emerald-50/40 ring-1 ring-emerald-400'
                      : isTomorrow
                      ? 'border-amber-300 bg-amber-50/40 ring-1 ring-amber-400'
                      : 'border-slate-200 bg-white hover:border-indigo-300'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isToday && (
                          <span className="rounded-full bg-emerald-600 text-white text-[10px] font-black px-2.5 py-0.5 animate-pulse">
                            HARI INI
                          </span>
                        )}
                        {isTomorrow && (
                          <span className="rounded-full bg-amber-500 text-slate-950 text-[10px] font-black px-2.5 py-0.5">
                            BESOK (H-1)
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold px-2.5 py-0.5 flex items-center gap-1">
                          <Users className="h-3 w-3 text-indigo-600" />
                          <span>{meet.targetDivisions.join(', ')}</span>
                        </span>
                        <span className="rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2.5 py-0.5">
                          Host: {meet.hostName}
                        </span>
                      </div>

                      <h4 className="text-base font-black text-slate-900">
                        {meet.title}
                      </h4>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
                        <span className="flex items-center gap-1.5 font-semibold text-indigo-900">
                          <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                          <span>{meet.date}</span>
                        </span>
                        <span className="flex items-center gap-1.5 font-bold text-slate-900">
                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                          <span>{meet.time}</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <MapPin className="h-3.5 w-3.5 text-rose-500" />
                          <span>{meet.location}</span>
                        </span>
                      </div>

                      {/* Agendas */}
                      {meet.agendas && meet.agendas.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-100 space-y-1">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                            Poin Pembahasan / Agenda:
                          </span>
                          <ul className="text-xs text-slate-700 space-y-0.5 list-disc list-inside">
                            {meet.agendas.map((ag, i) => (
                              <li key={i} className="font-medium">{ag}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {meet.notes && (
                        <p className="text-[11px] text-amber-800 bg-amber-50/80 p-2 rounded-xl border border-amber-200 mt-2 font-medium">
                          📌 <b>Catatan:</b> {meet.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center sm:flex-col gap-2 shrink-0">
                      {onJoinZoom && (
                        <button
                          type="button"
                          onClick={onJoinZoom}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                        >
                          <Video className="h-3.5 w-3.5" />
                          <span>Zoom</span>
                        </button>
                      )}

                      {canManage && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMeeting(meet.id)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Hapus meeting"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {meetings.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                Belum ada agenda rapat terjadwal. Klik tombol &ldquo;Tambah Jadwal Meeting&rdquo; untuk merencanakan briefing baru.
              </div>
            )}
          </div>
        </div>

        {/* Kolom 3: Kalender Hari Libur Pabrik */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-emerald-600" />
              <span>Libur Resmi Pabrik ({holidays.length})</span>
            </h3>
            {canManage && (
              <button
                type="button"
                onClick={() => setIsHolidayModalOpen(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-xs cursor-pointer transition-all active:scale-95"
              >
                <Plus className="h-3 w-3" />
                <span>Tambah Libur</span>
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5 max-h-[560px] overflow-y-auto">
            {holidays.map((hol, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-2 p-2.5 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors text-xs"
              >
                <div className="space-y-0.5 flex-1">
                  <span className="font-mono text-[10px] font-bold text-slate-400 block">
                    {hol.date} {hol.daysCount > 1 ? `(${hol.daysCount} hari)` : ''}
                  </span>
                  <h5 className="font-bold text-slate-800 leading-snug">
                    {hol.name}
                  </h5>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                    hol.type === 'CUTI_BERSAMA' 
                      ? 'bg-amber-100 text-amber-800' 
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {hol.type === 'CUTI_BERSAMA' ? 'Cuti Pabrik' : 'Libur Nas'}
                  </span>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => handleDeleteHoliday(idx)}
                      className="p-1 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Hapus hari libur"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {holidays.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                Belum ada data hari libur pabrik. Klik &ldquo;Tambah Libur&rdquo; untuk menetapkan tanggal libur atau cuti bersama.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Tambah Meeting */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-indigo-600" />
                <span>Jadwalkan Briefing / Meeting Baru</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddMeeting} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Judul Rapat / Topik Pembahasan:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Briefing Pagi Evaluasi SPK & Koordinasi Cutting"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Pelaksanaan:
                  </label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Waktu / Jam:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 08:30 WIB"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Lokasi Rapat:
                  </label>
                  <input
                    type="text"
                    required
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Target Peserta Divisi:
                  </label>
                  <select
                    value={newDivisions}
                    onChange={(e) => setNewDivisions(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Semua Divisi (All-Hands)">Semua Divisi (All-Hands)</option>
                    <option value="Divisi Produksi (Cutting, Sablon, Bordir, Sewing, QC)">Divisi Produksi Saja</option>
                    <option value="Divisi Marketing & Reseller">Marketing & Reseller</option>
                    <option value="Divisi Desain & Mockup">Desain & Mockup</option>
                    <option value="Divisi HRD & Keuangan">HRD & Keuangan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Poin Agenda Pembahasan (Satu per baris):
                </label>
                <textarea
                  rows={3}
                  value={newAgendas}
                  onChange={(e) => setNewAgendas(e.target.value)}
                  placeholder="1. Poin pertama&#10;2. Poin kedua"
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Catatan Tambahan (Opsional):
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Dimohon membawa sampel bahan dan rekap SPK"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:text-slate-800 font-bold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                >
                  Simpan Jadwal Meeting
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Hari Libur Pabrik */}
      {isHolidayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-emerald-600" />
                <span>Tambah Hari Libur / Cuti Pabrik</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsHolidayModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddHoliday} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Hari Libur / Keterangan:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Hari Raya Idul Fitri 1447 H"
                  value={newHolName}
                  onChange={(e) => setNewHolName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Mulai Libur:
                  </label>
                  <input
                    type="date"
                    required
                    value={newHolDate}
                    onChange={(e) => setNewHolDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Durasi (Hari):
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newHolDays}
                    onChange={(e) => setNewHolDays(parseInt(e.target.value) || 1)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tipe Libur:
                </label>
                <select
                  value={newHolType}
                  onChange={(e) => setNewHolType(e.target.value as 'NASIONAL' | 'CUTI_BERSAMA')}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="NASIONAL">Libur Nasional (Resmi)</option>
                  <option value="CUTI_BERSAMA">Cuti Bersama (Workshop Tutup)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsHolidayModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:text-slate-800 font-bold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                >
                  Simpan Hari Libur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
