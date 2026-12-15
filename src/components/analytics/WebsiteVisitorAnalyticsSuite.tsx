'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Globe,
  Users,
  Eye,
  Clock,
  Calendar,
  Filter,
  RotateCcw,
  TrendingUp,
  Smartphone,
  Monitor,
  Share2,
  ExternalLink,
  Flame,
  Activity,
  CheckCircle2,
  Sparkles,
  ArrowUpRight,
  MapPin,
  Layers,
  Trash2
} from 'lucide-react';
import { AnalyticsSummary, AnalyticsFilterParams, WebVisitorRecord } from '@/lib/analyticsService';

interface WebsiteVisitorAnalyticsSuiteProps {
  compact?: boolean;
  title?: string;
  subtitle?: string;
  roleScope?: 'OWNER' | 'ADMIN' | 'MARKETING';
}

const DAY_OPTIONS = [
  { value: 'ALL', label: 'Semua Hari' },
  { value: 'Senin', label: 'Senin' },
  { value: 'Selasa', label: 'Selasa' },
  { value: 'Rabu', label: 'Rabu' },
  { value: 'Kamis', label: 'Kamis' },
  { value: 'Jumat', label: 'Jumat' },
  { value: 'Sabtu', label: 'Sabtu' },
  { value: 'Minggu', label: 'Minggu' },
];

const MONTH_OPTIONS = [
  { value: 'ALL', label: 'Semua Bulan' },
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

const SOURCE_OPTIONS = [
  { value: 'ALL', label: 'Semua Sumber Trafik' },
  { value: 'instagram', label: 'Instagram @armey_custom' },
  { value: 'tiktok', label: 'TikTok @alhijazgarment' },
  { value: 'google', label: 'Google Search / SEO' },
  { value: 'whatsapp', label: 'WhatsApp Direct / Chat' },
  { value: 'direct', label: 'Direct (Ketik URL Langsung)' },
];

export const WebsiteVisitorAnalyticsSuite: React.FC<WebsiteVisitorAnalyticsSuiteProps> = ({
  compact = false,
  title = 'Analitik Pengunjung Website Real-Time',
  subtitle = 'Data kunjungan live 100% tersinkronisasi dari website resmi www.alhijaz-management-system.com',
  roleScope = 'MARKETING',
}) => {
  // State Filter
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<string>(String(currentYear));
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [selectedDayName, setSelectedDayName] = useState<string>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedHour, setSelectedHour] = useState<string>('ALL');
  const [selectedSource, setSelectedSource] = useState<string>('ALL');
  const [selectedDevice, setSelectedDevice] = useState<string>('ALL');

  // State Data & UI
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [livePulse, setLivePulse] = useState<boolean>(false);
  const [newVisitorNotification, setNewVisitorNotification] = useState<WebVisitorRecord | null>(null);
  const [isClearing, setIsClearing] = useState<boolean>(false);

  // Bersihkan data bawaan / mock
  const handleClearBaseline = async () => {
    if (!confirm('Apakah Anda yakin ingin membersihkan data bawaan dan mereset ke 100% data riil website? Semua data dummy bawaan akan dihapus.')) {
      return;
    }
    try {
      setIsClearing(true);
      const res = await fetch('/api/analytics/stats', { method: 'DELETE' });
      if (res.ok) {
        await fetchAnalytics();
        alert('Data bawaan berhasil dibersihkan! Mulai sekarang hanya data kunjungan 100% riil dari www.alhijaz-management-system.com yang tercatat.');
      }
    } catch (e) {
      console.error(e);
      alert('Gagal membersihkan data bawaan.');
    } finally {
      setIsClearing(false);
    }
  };

  // Fetch data analitik dari API server
  const fetchAnalytics = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (selectedYear !== 'ALL') params.set('year', selectedYear);
      if (selectedMonth !== 'ALL') params.set('month', selectedMonth);
      if (selectedDayName !== 'ALL') params.set('dayName', selectedDayName);
      if (selectedDate) params.set('dateStr', selectedDate);
      if (selectedHour !== 'ALL') params.set('hour', selectedHour);
      if (selectedSource !== 'ALL') params.set('referrerSource', selectedSource);
      if (selectedDevice !== 'ALL') params.set('device', selectedDevice);

      const res = await fetch(`/api/analytics/stats?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setData(json.data);
        }
      }
    } catch (err) {
      console.warn('[Analytics UI] Fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [
    selectedYear,
    selectedMonth,
    selectedDayName,
    selectedDate,
    selectedHour,
    selectedSource,
    selectedDevice,
  ]);

  // Efek Pemuatan Awal & Perubahan Filter
  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Real-Time SSE Listener (Menerima sinyal saat ada pengunjung baru di www.alhijaz-management-system.com)
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/realtime');

      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'WEBSITE_VISITOR_EVENT' && payload.visit) {
            // Efek detak visual real-time
            setLivePulse(true);
            setNewVisitorNotification(payload.visit);
            setTimeout(() => setLivePulse(false), 2000);
            setTimeout(() => setNewVisitorNotification(null), 5000);

            // Perbarui counter & live feed langsung tanpa reload penuh
            setData((prev) => {
              if (!prev) return prev;
              const newRecent = [payload.visit, ...prev.recentVisits.slice(0, 24)];
              return {
                ...prev,
                totalPageviews: prev.totalPageviews + 1,
                todayPageviews: prev.todayPageviews + 1,
                activeNow: Math.max(prev.activeNow, prev.activeNow + 1),
                recentVisits: newRecent,
              };
            });
          }
        } catch (e) {}
      };
    } catch (err) {
      console.warn('[Analytics Realtime] SSE connect error:', err);
    }

    return () => {
      if (eventSource) eventSource.close();
    };
  }, []);

  // Reset semua filter ke default
  const handleResetFilter = () => {
    setSelectedYear(String(currentYear));
    setSelectedMonth('ALL');
    setSelectedDayName('ALL');
    setSelectedDate('');
    setSelectedHour('ALL');
    setSelectedSource('ALL');
    setSelectedDevice('ALL');
  };

  // Jam tersibuk (Peak Hour)
  const peakHour = useMemo(() => {
    if (!data || !data.hourlyBreakdown || data.hourlyBreakdown.length === 0) return null;
    let max = data.hourlyBreakdown[0];
    data.hourlyBreakdown.forEach((h) => {
      if (h.pageviews > max.pageviews) max = h;
    });
    return max.pageviews > 0 ? max : null;
  }, [data]);

  // Hari teramai
  const peakDay = useMemo(() => {
    if (!data || !data.dayOfWeekBreakdown || data.dayOfWeekBreakdown.length === 0) return null;
    let max = data.dayOfWeekBreakdown[0];
    data.dayOfWeekBreakdown.forEach((d) => {
      if (d.pageviews > max.pageviews) max = d;
    });
    return max.pageviews > 0 ? max : null;
  }, [data]);

  return (
    <div className="space-y-4">
      {/* ========================================================================= */}
      {/* HEADER UTAMA & STATUS KONEKSI REAL-TIME                                   */}
      {/* ========================================================================= */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-5 sm:p-6 text-white border border-indigo-900/60 shadow-xl relative overflow-hidden">
        {/* Ornamen Latar Belakang */}
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-8 w-48 h-48 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30">
                <Globe className="h-5 w-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2">
                <span>{title}</span>
              </h2>
              {/* Badge Indikator Real-Time */}
              <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black border transition-all duration-300 ${
                livePulse 
                  ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200 scale-105 shadow-md shadow-emerald-500/20' 
                  : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
              }`}>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span>100% REAL-TIME LIVE</span>
              </div>
            </div>
            <p className="text-xs text-indigo-200/90 font-medium">
              {subtitle} &bull; <a href="https://www.alhijaz-management-system.com" target="_blank" rel="noreferrer" className="underline hover:text-white inline-flex items-center gap-0.5">Buka www.alhijaz-management-system.com <ExternalLink className="h-2.5 w-2.5" /></a>
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center flex-wrap">
            {(roleScope === 'OWNER' || roleScope === 'ADMIN') && (
              <button
                type="button"
                onClick={handleClearBaseline}
                disabled={isClearing}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-bold border border-rose-500/30 transition-all cursor-pointer disabled:opacity-50"
                title="Hapus data bawaan / mock dan mulai rekaman 100% riil"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isClearing ? 'Membersihkan...' : 'Bersihkan Data Bawaan'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={fetchAnalytics}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/10 transition-all cursor-pointer disabled:opacity-50"
              title="Perbarui Data Manual"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Notifikasi Pop-up Saat Ada Pengunjung Baru Masuk */}
        {newVisitorNotification && (
          <div className="mt-3 bg-gradient-to-r from-emerald-500/20 to-indigo-500/20 border border-emerald-400/40 rounded-xl p-2.5 text-xs flex items-center justify-between gap-2 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="font-black text-emerald-300">Pengunjung Baru Detik Ini:</span>
              <span className="text-white font-medium">Membuka <b className="text-amber-300">{newVisitorNotification.path}</b></span>
              <span className="text-indigo-200 text-[10px]">({newVisitorNotification.device === 'mobile' ? 'Smartphone HP' : 'Laptop/PC'}) &bull; Sumber: <b className="uppercase text-white">{newVisitorNotification.referrerSource}</b></span>
            </div>
            <span className="text-[10px] text-emerald-300 font-mono font-bold bg-emerald-950/80 px-2 py-0.5 rounded">Baru Saja</span>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 4 KARTU METRIK UTAMA (KPI CARDS)                                          */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Pengunjung Aktif Saat Ini */}
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />
              Aktif Saat Ini
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-emerald-950">
              {data?.activeNow || 0}
            </span>
            <span className="text-xs font-bold text-emerald-700">Online Live</span>
          </div>
          <p className="text-[10px] text-emerald-700 mt-1 font-medium">Sedang menjelajah website 5 menit terakhir</p>
        </div>

        {/* Card 2: Total Kunjungan (Pageviews) */}
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-indigo-600" />
              Total Pageviews
            </span>
            <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-100 px-1.5 py-0.5 rounded">Filter</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-indigo-950">
              {data?.totalPageviews.toLocaleString('id-ID') || 0}
            </span>
            <span className="text-xs font-bold text-indigo-700">Kunjungan</span>
          </div>
          <p className="text-[10px] text-indigo-600 mt-1 font-medium">Berdasarkan kriteria filter yang dipilih</p>
        </div>

        {/* Card 3: Pengunjung Unik (Unique Visitors) */}
        <div className="rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-50 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-purple-800 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-purple-600" />
              Unique Visitors
            </span>
            <span className="text-[10px] font-mono font-bold text-purple-600 bg-purple-100 px-1.5 py-0.5 rounded">Orang</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-purple-950">
              {data?.uniqueVisitors.toLocaleString('id-ID') || 0}
            </span>
            <span className="text-xs font-bold text-purple-700">Individu Unik</span>
          </div>
          <p className="text-[10px] text-purple-600 mt-1 font-medium">Perangkat & browser berbeda</p>
        </div>

        {/* Card 4: Kunjungan Hari Ini */}
        <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-amber-600" />
              Trafik Hari Ini
            </span>
            <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">24 Jam</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-amber-950">
              {data?.todayPageviews || 0}
            </span>
            <span className="text-xs font-bold text-amber-800">Hits ({data?.todayUnique || 0} Orang)</span>
          </div>
          <p className="text-[10px] text-amber-700 mt-1 font-medium">Kunjungan sejak jam 00:00 WIB hari ini</p>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TOOLBAR FILTER LENGKAP: HARI, TANGGAL, JAM, BULAN, TAHUN, SUMBER, DEVICE   */}
      {/* ========================================================================= */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-indigo-600" />
            Filter Data Kunjungan (Multi-Dimensi)
          </span>
          <button
            type="button"
            onClick={handleResetFilter}
            className="text-[11px] font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Semua Filter</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
          {/* 1. Filter Tahun */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tahun</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50 focus:border-indigo-600 focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Tahun</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
            </select>
          </div>

          {/* 2. Filter Bulan */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Bulan</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50 focus:border-indigo-600 focus:outline-none cursor-pointer"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>

          {/* 3. Filter Hari */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Hari</label>
            <select
              value={selectedDayName}
              onChange={(e) => setSelectedDayName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50 focus:border-indigo-600 focus:outline-none cursor-pointer"
            >
              {DAY_OPTIONS.map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>
          </div>

          {/* 4. Filter Tanggal Spesifik */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tanggal</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 focus:border-indigo-600 focus:outline-none cursor-pointer"
            />
          </div>

          {/* 5. Filter Jam */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Jam (00-23)</label>
            <select
              value={selectedHour}
              onChange={(e) => setSelectedHour(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50 focus:border-indigo-600 focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Jam</option>
              {Array.from({ length: 24 }, (_, i) => (
                <option key={i} value={String(i)}>
                  {String(i).padStart(2, '0')}:00 WIB
                </option>
              ))}
            </select>
          </div>

          {/* 6. Filter Sumber Trafik */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Sumber Rujukan</label>
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50 focus:border-indigo-600 focus:outline-none cursor-pointer"
            >
              {SOURCE_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          {/* 7. Filter Perangkat */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Perangkat</label>
            <select
              value={selectedDevice}
              onChange={(e) => setSelectedDevice(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50 focus:border-indigo-600 focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Perangkat</option>
              <option value="mobile">Smartphone (HP)</option>
              <option value="desktop">Laptop / Komputer (PC)</option>
              <option value="tablet">Tablet / iPad</option>
            </select>
          </div>
        </div>

        {/* Highlight Insights Singkat */}
        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          <span className="font-bold text-slate-800">Insight Cepat:</span>
          {peakHour && (
            <span className="flex items-center gap-1 font-medium">
              ⏰ Jam Tersibuk: <b className="text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded font-black">{peakHour.label} WIB ({peakHour.pageviews} Kunjungan)</b>
            </span>
          )}
          {peakDay && (
            <span className="flex items-center gap-1 font-medium">
              🗓️ Hari Paling Ramai: <b className="text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded font-black">{peakDay.dayName} ({peakDay.pageviews} Kunjungan)</b>
            </span>
          )}
          <span className="ml-auto text-[10px] text-slate-400 font-mono">
            Filter Aktif: {selectedYear} &bull; {selectedMonth === 'ALL' ? 'Semua Bln' : `Bulan ${selectedMonth}`} &bull; {selectedDayName} &bull; {selectedHour === 'ALL' ? 'Semua Jam' : `${selectedHour}:00`}
          </span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* GRAFIK 1: HEATMAP JAM SIBUK (HOURLY TRAFFIC 00:00 - 23:00)                */}
      {/* ========================================================================= */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-indigo-600" />
              Persebaran Kunjungan Per Jam (00:00 - 23:00 WIB)
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Mengetahui jam berapa calon pelanggan paling aktif mengunjungi website untuk optimalisasi posting iklan & jam piket CS
            </p>
          </div>
          {peakHour && (
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-black text-indigo-900 bg-indigo-100 px-2.5 py-1 rounded-xl">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              Peak: {peakHour.label}
            </span>
          )}
        </div>

        {/* Bar Chart 24 Jam */}
        <div className="overflow-x-auto pt-2">
          <div className="min-w-[650px] flex items-end gap-1.5 h-36 border-b border-slate-200 pb-2">
            {data?.hourlyBreakdown.map((h) => {
              const maxVal = Math.max(...data.hourlyBreakdown.map((item) => item.pageviews), 1);
              const heightPct = Math.max(8, Math.round((h.pageviews / maxVal) * 100));
              const isPeak = peakHour?.hour === h.hour;
              const isCurrentFilter = selectedHour !== 'ALL' && Number(selectedHour) === h.hour;

              return (
                <div
                  key={h.hour}
                  onClick={() => setSelectedHour(selectedHour === String(h.hour) ? 'ALL' : String(h.hour))}
                  className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
                  title={`Jam ${h.label}: ${h.pageviews} Kunjungan (${h.uniqueVisitors} Pengunjung Unik) - Klik untuk Filter`}
                >
                  <span className="text-[9px] font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity mb-1 font-mono">
                    {h.pageviews}
                  </span>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-t-md transition-all duration-300 ${
                      isCurrentFilter
                        ? 'bg-amber-500 shadow-md ring-2 ring-amber-400'
                        : isPeak
                        ? 'bg-gradient-to-t from-indigo-700 to-indigo-500 shadow-sm'
                        : 'bg-slate-200 hover:bg-indigo-300'
                    }`}
                  />
                  <span className={`text-[9px] mt-1.5 font-mono ${
                    isCurrentFilter ? 'font-black text-amber-700' : isPeak ? 'font-black text-indigo-950' : 'text-slate-400'
                  }`}>
                    {h.hour % 2 === 0 ? String(h.hour).padStart(2, '0') : ''}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5 font-medium">
            <span>Dini Hari (00:00 - 05:00)</span>
            <span>Jam Kerja & Siang (08:00 - 16:00)</span>
            <span>Malam Prime Time (18:00 - 22:00)</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* GRID 2 KOLOM: POLA HARI RAMAI & SUMBER TRAFIK                              */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Kolom Kiri: Pola Hari Ramai (Senin - Minggu) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-purple-600" />
              Pola Kunjungan Hari (Senin - Minggu)
            </h3>
            <span className="text-[10px] text-slate-400">7 Hari</span>
          </div>

          <div className="space-y-2 pt-1">
            {data?.dayOfWeekBreakdown.map((d) => {
              const maxDayVal = Math.max(...data.dayOfWeekBreakdown.map((item) => item.pageviews), 1);
              const pct = Math.round((d.pageviews / maxDayVal) * 100);
              const isSelectedDay = selectedDayName === d.dayName;
              const isMaxDay = peakDay?.dayName === d.dayName;

              return (
                <div
                  key={d.dayName}
                  onClick={() => setSelectedDayName(selectedDayName === d.dayName ? 'ALL' : d.dayName)}
                  className={`p-2 rounded-xl border transition-all cursor-pointer ${
                    isSelectedDay
                      ? 'border-purple-600 bg-purple-50 ring-2 ring-purple-400/40'
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <span>{d.dayName}</span>
                      {isMaxDay && (
                        <span className="text-[9px] font-black text-purple-800 bg-purple-100 px-1.5 py-0.2 rounded-full">
                          Teramai
                        </span>
                      )}
                    </span>
                    <span className="font-mono font-bold text-slate-900">
                      {d.pageviews} Hits ({d.uniqueVisitors} Orang)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${
                        isMaxDay ? 'bg-purple-600' : 'bg-slate-400'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Kolom Kanan: Sumber Rujukan (Referral Instagram, TikTok, Google) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                <Share2 className="h-4 w-4 text-emerald-600" />
                Sumber Rujukan Trafik (Marketing Origin)
              </h3>
              <span className="text-[10px] text-slate-400">Media</span>
            </div>

            <div className="space-y-2.5 pt-1">
              {data?.sourceBreakdown.map((s) => (
                <div
                  key={s.source}
                  onClick={() => setSelectedSource(selectedSource === s.source ? 'ALL' : s.source)}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                    selectedSource === s.source
                      ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-400/40'
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-800 truncate">{s.label}</span>
                    <span className="font-mono font-black text-emerald-800">
                      {s.count} ({s.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      style={{ width: `${s.percentage}%` }}
                      className={`h-full rounded-full ${
                        s.source === 'instagram' ? 'bg-rose-500' :
                        s.source === 'tiktok' ? 'bg-slate-950' :
                        s.source === 'google' ? 'bg-blue-600' :
                        s.source === 'whatsapp' ? 'bg-emerald-500' : 'bg-indigo-600'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Breakdown Perangkat */}
          <div className="pt-3 border-t border-slate-100">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
              Perangkat Pengunjung (Device Breakdown)
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {data?.deviceBreakdown.map((dev) => (
                <div
                  key={dev.device}
                  onClick={() => setSelectedDevice(selectedDevice === dev.device ? 'ALL' : dev.device)}
                  className={`p-2 rounded-xl border flex items-center gap-2 cursor-pointer ${
                    selectedDevice === dev.device ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  {dev.device === 'mobile' ? (
                    <Smartphone className="h-4 w-4 text-indigo-600 shrink-0" />
                  ) : (
                    <Monitor className="h-4 w-4 text-slate-700 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-slate-800 block truncate">{dev.device === 'mobile' ? 'HP / Mobile' : 'PC / Komputer'}</span>
                    <span className="text-[10px] text-slate-500 font-mono font-bold">{dev.count} ({dev.percentage}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TABEL LIVE FEED: 25 LOG PENGUNJUNG TERAKHIR                               */}
      {/* ========================================================================= */}
      {!compact && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-emerald-600" />
                Live Visitor Feed (Log Pengunjung Real-Time dari www.alhijaz-management-system.com)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Daftar rekaman setiap sesi pengunjung secara transparan dan detail
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              {data?.recentVisits.length || 0} Terkini
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 uppercase font-bold text-[10px] border-b border-slate-200">
                <tr>
                  <th className="p-2.5 text-center w-12">No</th>
                  <th className="p-2.5">Waktu Kunjungan</th>
                  <th className="p-2.5">Halaman / URL</th>
                  <th className="p-2.5">Sumber Rujukan</th>
                  <th className="p-2.5 text-center">Perangkat</th>
                  <th className="p-2.5">Kota / Lokasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.recentVisits && data.recentVisits.length > 0 ? (
                  data.recentVisits.map((vis, idx) => {
                    const timeStr = new Date(vis.timestamp).toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    });
                    const dateFmt = `${vis.dayName}, ${vis.dateStr}`;

                    return (
                      <tr key={vis.id || idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-2.5 text-center font-bold text-slate-400">{idx + 1}</td>
                        <td className="p-2.5">
                          <span className="font-mono font-black text-indigo-950 block">{timeStr} WIB</span>
                          <span className="text-[10px] text-slate-400 block">{dateFmt}</span>
                        </td>
                        <td className="p-2.5">
                          <span className="font-bold text-slate-900 block truncate max-w-xs">{vis.path}</span>
                          <span className="text-[10px] text-slate-500 block truncate max-w-xs">{vis.pageTitle}</span>
                        </td>
                        <td className="p-2.5">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            vis.referrerSource === 'instagram' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                            vis.referrerSource === 'tiktok' ? 'bg-slate-900 text-white' :
                            vis.referrerSource === 'google' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                            vis.referrerSource === 'whatsapp' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {vis.referrerSource}
                          </span>
                        </td>
                        <td className="p-2.5 text-center">
                          <span className="font-medium text-slate-700 capitalize flex items-center justify-center gap-1">
                            {vis.device === 'mobile' ? <Smartphone className="h-3 w-3 text-indigo-600" /> : <Monitor className="h-3 w-3 text-slate-600" />}
                            <span>{vis.device}</span>
                          </span>
                          <span className="text-[9px] text-slate-400 block">{vis.os || '-'}</span>
                        </td>
                        <td className="p-2.5">
                          <span className="font-bold text-slate-800 flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-rose-500 shrink-0" />
                            <span>{vis.city || 'Indonesia'}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Activity className="h-8 w-8 text-indigo-400 opacity-60 animate-pulse" />
                        <span className="font-bold text-slate-700">Belum ada kunjungan riil tercatat untuk filter ini</span>
                        <span className="text-[11px] text-slate-400 max-w-md">
                          Sensor telemetry terhubung 100% aktif. Setiap ada pengunjung membuka www.alhijaz-management-system.com, datanya akan langsung muncul di sini secara real-time.
                        </span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
