'use client';

import React, { useState, useMemo } from 'react';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Coffee, 
  Sunset, 
  Zap, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle, 
  Flag, 
  ShieldCheck, 
  Info,
  CalendarCheck,
  CalendarX
} from 'lucide-react';

interface HolidayInfo {
  date: string; // YYYY-MM-DD
  name: string;
  type: 'NASIONAL' | 'CUTI_BERSAMA';
}

// Daftar Hari Libur Nasional & Tanggal Merah Indonesia (Tahun Berjalan 2026)
const INDONESIA_HOLIDAYS_2026: Record<string, string> = {
  '2026-01-01': 'Tahun Baru 2026 Masehi',
  '2026-01-16': 'Isra Mi\'raj Nabi Muhammad SAW',
  '2026-02-17': 'Tahun Baru Imlek 2577 Kongzili',
  '2026-03-20': 'Hari Suci Nyepi (Tahun Baru Saka 1948)',
  '2026-03-21': 'Hari Raya Idul Fitri 1447 H (Hari 1)',
  '2026-03-22': 'Hari Raya Idul Fitri 1447 H (Hari 2)',
  '2026-04-03': 'Wafat Isa Almasih (Jumat Agung)',
  '2026-05-01': 'Hari Buruh Internasional',
  '2026-05-14': 'Kenaikan Isa Almasih',
  '2026-05-31': 'Hari Raya Waisak 2570 BE',
  '2026-06-01': 'Hari Lahir Pancasila',
  '2026-05-27': 'Hari Raya Idul Adha 1447 H',
  '2026-06-16': 'Tahun Baru Islam 1448 H',
  '2026-08-17': 'Hari Kemerdekaan RI Ke-81',
  '2026-08-25': 'Maulid Nabi Muhammad SAW',
  '2026-12-25': 'Hari Raya Natal',
};

import { UserRole } from '@/lib/types';

interface EmployeeCalendarViewProps {
  currentRole?: UserRole;
}

export const EmployeeCalendarView: React.FC<EmployeeCalendarViewProps> = ({ currentRole }) => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 8, 1)); // Default September 2026
  const [selectedDateStr, setSelectedDateStr] = useState<string>('2026-09-23');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  // Navigasi bulan
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Kalkulasi hari dalam bulan
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Minggu, 1 = Senin, ...

  // Normalisasi index agar Senin = 0, ..., Minggu = 6
  const startOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;

  // Rekap statistik bulan ini
  const monthStats = useMemo(() => {
    let workDaysCount = 0;
    let sundayCount = 0;
    let nationalHolidayCount = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const dayOfWeek = d.getDay();
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      const isSunday = dayOfWeek === 0;
      const isNationalHoliday = !!INDONESIA_HOLIDAYS_2026[dateStr];

      if (isSunday) {
        sundayCount++;
      } else if (isNationalHoliday) {
        nationalHolidayCount++;
      } else {
        workDaysCount++;
      }
    }

    const totalHours = workDaysCount * 8; // 8 jam kerja sehari (08.00 - 17.00 minus 1 jam istirahat)

    return {
      daysInMonth,
      workDaysCount,
      sundayCount,
      nationalHolidayCount,
      totalHours,
    };
  }, [year, month, daysInMonth]);

  // Selected Day Details
  const selectedDayInfo = useMemo(() => {
    if (!selectedDateStr) return null;
    const [y, m, d] = selectedDateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const dayOfWeek = dateObj.getDay();
    const isSunday = dayOfWeek === 0;
    const holidayName = INDONESIA_HOLIDAYS_2026[selectedDateStr];
    const isHoliday = isSunday || !!holidayName;

    const formatted = dateObj.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    return {
      dateStr: selectedDateStr,
      formatted,
      isSunday,
      holidayName,
      isHoliday,
    };
  }, [selectedDateStr]);

  return (
    <div className="space-y-6">
      {/* Header Utama Kalender Kerja */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-3xl text-white shadow-xl border border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Jadwal Kerja & Ketetapan Libur Resmi AL HIJAZ GARMENT
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight flex items-center gap-2.5">
            <CalendarIcon className="h-7 w-7 text-indigo-400" />
            <span>Kalender Kerja, Shift & Hari Libur Karyawan</span>
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Panduan operasional resmi workshop: jam masuk, jeda istirahat, batas lembur, serta informasi seluruh hari libur mingguan dan tanggal merah nasional.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToday}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20 cursor-pointer active:scale-95"
          >
            Hari Ini
          </button>
          <div className="flex items-center rounded-xl bg-white/10 border border-white/20 p-0.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Bulan Sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 text-xs font-black min-w-[130px] text-center">
              {monthNames[month]} {year}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Bulan Berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Banner 4 Pilar Jam Kerja Resmi AL HIJAZ GARMENT */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 shadow-2xs">
          <div className="flex items-center gap-2 text-indigo-900 font-black text-xs">
            <Clock className="h-4 w-4 text-indigo-600" />
            <span>Jam Masuk Pagi</span>
          </div>
          <p className="text-2xl font-black text-indigo-950 mt-1">08.00 <span className="text-xs font-bold text-slate-500">WIB</span></p>
          <p className="text-[11px] text-slate-600 mt-1">
            Absensi Face ID wajib sebelum 08.00 WIB. Terlambat &gt;30m kena denda Rp 10.000.
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-2xs">
          <div className="flex items-center gap-2 text-amber-900 font-black text-xs">
            <Coffee className="h-4 w-4 text-amber-600" />
            <span>Jam Istirahat Resmi</span>
          </div>
          <p className="text-2xl font-black text-amber-950 mt-1">12.00 - 13.00 <span className="text-xs font-bold text-slate-500">WIB</span></p>
          <p className="text-[11px] text-slate-600 mt-1">
            Wajib istirahat 1 jam penuh: makan siang, sholat, dan istirahat memulihkan tenaga.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-2xs">
          <div className="flex items-center gap-2 text-emerald-900 font-black text-xs">
            <Sunset className="h-4 w-4 text-emerald-600" />
            <span>Jam Pulang Shift Normal</span>
          </div>
          <p className="text-2xl font-black text-emerald-950 mt-1">17.00 <span className="text-xs font-bold text-slate-500">WIB</span></p>
          <p className="text-[11px] text-slate-600 mt-1">
            Waktu pulang bersama keluarga. Absensi kepulangan wajib sebelum meninggalkan workshop.
          </p>
        </div>

        <div className="rounded-2xl border border-purple-200 bg-purple-50/70 p-4 shadow-2xs">
          <div className="flex items-center gap-2 text-purple-900 font-black text-xs">
            <Zap className="h-4 w-4 text-purple-600" />
            <span>Batas Maksimal Lembur</span>
          </div>
          <p className="text-2xl font-black text-purple-950 mt-1">Maks. 3 Jam <span className="text-xs font-bold text-slate-500">(s/d 20.00)</span></p>
          <p className="text-[11px] text-slate-600 mt-1">
            Upah lembur Rp 15.000 / jam. Maksimal 3 jam per hari demi menjaga kesehatan karyawan.
          </p>
        </div>
      </div>

      {/* Rekap Kerja Bulanan Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="font-bold text-slate-700 flex items-center gap-1.5">
            <Info className="h-4 w-4 text-indigo-600" />
            <span>Rekap Bulan {monthNames[month]} {year}:</span>
          </span>
          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-lg font-bold">
            <CalendarCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>{monthStats.workDaysCount} Hari Kerja Efektif</span>
          </span>
          <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-800 border border-rose-200 px-2.5 py-1 rounded-lg font-bold">
            <CalendarX className="h-3.5 w-3.5 text-rose-600" />
            <span>{monthStats.sundayCount} Hari Minggu (Libur Rutin)</span>
          </span>
          {monthStats.nationalHolidayCount > 0 && (
            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-lg font-bold">
              <Flag className="h-3.5 w-3.5 text-amber-600" />
              <span>{monthStats.nationalHolidayCount} Tanggal Merah Nasional</span>
            </span>
          )}
        </div>

        <span className="font-mono text-slate-500">
          Total Standar Kerja: <b>~{monthStats.totalHours} Jam / Bulan</b>
        </span>
      </div>

      {/* Grid Kalender Bulanan */}
      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden p-4 sm:p-6 space-y-4">
        {/* Header Nama Hari: Senin - Minggu */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-black uppercase tracking-wider pb-2 border-b border-slate-200">
          <span className="text-slate-700">Senin</span>
          <span className="text-slate-700">Selasa</span>
          <span className="text-slate-700">Rabu</span>
          <span className="text-slate-700">Kamis</span>
          <span className="text-slate-700">Jumat</span>
          <span className="text-slate-700">Sabtu</span>
          <span className="text-rose-600">Minggu (Libur)</span>
        </div>

        {/* Tanggal-Tanggal Grid */}
        <div className="grid grid-cols-7 gap-2">
          {/* Kotak kosong sebelum tanggal 1 */}
          {Array.from({ length: startOffset }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[90px] rounded-2xl bg-slate-50/50 border border-dashed border-slate-100" />
          ))}

          {/* Tanggal 1 s/d selesai bulan */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const dateObj = new Date(year, month, dayNum);
            const dayOfWeek = dateObj.getDay();
            const isSunday = dayOfWeek === 0;
            const holidayName = INDONESIA_HOLIDAYS_2026[dateStr];
            const isHoliday = isSunday || !!holidayName;
            const isSelected = selectedDateStr === dateStr;

            return (
              <div
                key={dateStr}
                onClick={() => setSelectedDateStr(dateStr)}
                className={`min-h-[90px] sm:min-h-[105px] p-2.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'ring-2 ring-indigo-600 border-indigo-600 bg-indigo-50/40 shadow-sm'
                    : isSunday
                    ? 'bg-rose-50/40 border-rose-200/80 hover:bg-rose-50'
                    : holidayName
                    ? 'bg-amber-50/40 border-amber-300 hover:bg-amber-50'
                    : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-xl text-xs font-black ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : isSunday
                        ? 'text-rose-700 bg-rose-100 font-black'
                        : holidayName
                        ? 'text-amber-800 bg-amber-200 font-black'
                        : 'text-slate-800 font-bold'
                    }`}
                  >
                    {dayNum}
                  </span>

                  {holidayName && (
                    <span className="p-0.5 rounded bg-amber-100 text-amber-800" title={holidayName}>
                      <Flag className="h-3 w-3" />
                    </span>
                  )}
                  {isSunday && !holidayName && (
                    <span className="text-[9px] font-black text-rose-600 uppercase">Off</span>
                  )}
                </div>

                <div className="space-y-1">
                  {holidayName ? (
                    <div className="rounded-lg bg-amber-100/80 border border-amber-300/80 p-1 text-[9px] font-bold text-amber-950 leading-tight line-clamp-2">
                      🚩 {holidayName}
                    </div>
                  ) : isSunday ? (
                    <div className="rounded-lg bg-rose-100/60 p-1 text-[9px] font-bold text-rose-800 text-center">
                      Libur Rutin Minggu
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded block truncate">
                        Masuk 08.00 - 17.00
                      </span>
                      <span className="text-[8px] text-slate-500 font-medium block truncate">
                        Lembur maks 3 jam
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Panel Detail Tanggal yang Dipilih */}
      {selectedDayInfo && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400">
                Rincian Jadwal Kerja:
              </span>
              <h3 className="text-base font-black text-slate-900 mt-0.5">
                {selectedDayInfo.formatted}
              </h3>
            </div>

            <div>
              {selectedDayInfo.holidayName ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 font-black text-xs">
                  <Flag className="h-3.5 w-3.5 text-amber-600" />
                  <span>Tanggal Merah: {selectedDayInfo.holidayName}</span>
                </span>
              ) : selectedDayInfo.isSunday ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 font-black text-xs">
                  <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                  <span>Hari Minggu (Workshop Tutup / Libur Rutin)</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 font-black text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Hari Kerja Aktif Pabrik (Wajib Hadir)</span>
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-700">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1">
              <span className="font-bold text-slate-900 block">Status Operasional:</span>
              <p className="text-slate-600">
                {selectedDayInfo.isHoliday
                  ? 'Pabrik tidak beroperasi. Karyawan menikmati waktu libur bersama keluarga.'
                  : 'Seluruh divisi (Desain, Meja Potong, Sablon, Bordir, Jahit, QC, Purchasing, Admin) beroperasi normal.'}
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1">
              <span className="font-bold text-slate-900 block">Jadwal Shift:</span>
              <p className="text-slate-600">
                {selectedDayInfo.isHoliday
                  ? 'Tidak ada shift terjadwal.'
                  : 'Masuk: 08.00 WIB | Istirahat: 12.00 - 13.00 WIB | Pulang: 17.00 WIB.'}
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1">
              <span className="font-bold text-slate-900 block">Ketentuan Lembur:</span>
              <p className="text-slate-600">
                {selectedDayInfo.isHoliday
                  ? 'Lembur di hari libur memerlukan persetujuan khusus Owner.'
                  : 'Diizinkan maksimal 3 jam (s/d 20.00 WIB) dengan upah Rp 15.000 / jam.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
