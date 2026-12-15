'use client';

import React, { useState } from 'react';
import {
  TrendingUp,
  Target,
  Sparkles,
  BarChart3,
  DollarSign,
  Users,
  Activity,
  Flame,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Plus,
  Zap,
  Globe,
  Radio,
  Share2,
  Percent,
  Search,
  Filter
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { WebsiteVisitorAnalyticsSuite } from '@/components/analytics/WebsiteVisitorAnalyticsSuite';

interface AdCampaignItem {
  id: string;
  name: string;
  platform: 'Meta Ads' | 'TikTok Ads' | 'Google Ads';
  dailyBudget: number;
  spend: number;
  leads: number;
  cpl: number;
  roas: number;
  status: 'ACTIVE' | 'LEARNING' | 'PAUSED';
}

const INITIAL_CAMPAIGNS: AdCampaignItem[] = [
  {
    id: 'camp-1',
    name: 'Seragam Kantor B2B & Kemeja Drill - Korporat Bandung & Jkt',
    platform: 'Meta Ads',
    dailyBudget: 150000,
    spend: 3250000,
    leads: 245,
    cpl: 13265,
    roas: 7.2,
    status: 'ACTIVE',
  },
  {
    id: 'camp-2',
    name: 'Kaos Sablon Komunitas & Event Cepat Selesai 3 Hari',
    platform: 'TikTok Ads',
    dailyBudget: 100000,
    spend: 2100000,
    leads: 180,
    cpl: 11666,
    roas: 5.8,
    status: 'ACTIVE',
  },
  {
    id: 'camp-3',
    name: 'Google Search: Jasa Konveksi Kaos Bandung Terpercaya',
    platform: 'Google Ads',
    dailyBudget: 75000,
    spend: 1450000,
    leads: 88,
    cpl: 16477,
    roas: 6.4,
    status: 'ACTIVE',
  },
];

export const DigitalMarketingDedicatedDashboard: React.FC = () => {
  const [activeView, setActiveView] = useState<'ADS' | 'WEB_TRAFFIC'>('ADS');
  const [campaigns, setCampaigns] = useState<AdCampaignItem[]>(INITIAL_CAMPAIGNS);

  const totalSpend = campaigns.reduce((acc, c) => acc + c.spend, 0);
  const totalLeads = campaigns.reduce((acc, c) => acc + c.leads, 0);
  const avgCpl = totalLeads > 0 ? Math.round(totalSpend / totalLeads) : 0;
  const avgRoas = campaigns.length > 0 ? (campaigns.reduce((acc, c) => acc + c.roas, 0) / campaigns.length).toFixed(1) : '0';

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Banner Digital Marketing */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-cyan-600 via-blue-700 to-indigo-950 p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-cyan-200 text-xs font-black uppercase tracking-wider border border-white/20">
              <Zap className="h-3.5 w-3.5 text-cyan-300" />
              <span>Akuisisi Prospek Digital & Manajemen Iklan Berbayar</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Pusat Komando Digital Marketing & Ads Performance
            </h1>
            <p className="text-xs sm:text-sm text-cyan-100 max-w-2xl font-medium">
              Pantau alokasi budget iklan Meta & TikTok Ads, konversi leads masuk ke WhatsApp tim sales, biaya per lead (CPL), dan efektivitas ROAS secara real-time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="p-3.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 text-center min-w-[120px]">
              <span className="text-[10px] text-cyan-200 uppercase font-black block">Target ROAS</span>
              <span className="text-xl font-black text-amber-300 mt-0.5 block">&gt; 5.0x</span>
              <span className="text-[9px] text-cyan-200 block">Sangat Profitabel</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 text-center min-w-[120px]">
              <span className="text-[10px] text-cyan-200 uppercase font-black block">Target CPL</span>
              <span className="text-xl font-black text-white mt-0.5 block">&lt; Rp 15.000</span>
              <span className="text-[9px] text-cyan-200 block">Per Lead WA</span>
            </div>
          </div>
        </div>
      </div>

      {/* BILAH SWITCHER MODE: Ads Performance vs Trafik Web (Live) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setActiveView('ADS')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeView === 'ADS'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Zap className="h-4 w-4" />
            <span>Manajemen Ads & ROAS</span>
          </button>

          <button
            onClick={() => setActiveView('WEB_TRAFFIC')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeView === 'WEB_TRAFFIC'
                ? 'bg-gradient-to-r from-cyan-600 via-sky-600 to-indigo-600 text-white shadow-sm ring-1 ring-cyan-400/50'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Globe className="h-4 w-4 text-cyan-500" />
            <span>Trafik Web (Live www.alhijaz-management-system.com)</span>
            <span className="relative flex h-2 w-2 ml-0.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 pr-2 text-[11px] text-slate-500">
          <span>Mode Aktif:</span>
          <span className="font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
            {activeView === 'ADS' ? '📊 Kampanye Iklan Berbayar' : '🌐 Real-time Beacon Analytics'}
          </span>
        </div>
      </div>

      {activeView === 'WEB_TRAFFIC' ? (
        <WebsiteVisitorAnalyticsSuite roleScope="MARKETING" />
      ) : (
        <>
          {/* 2. Top Metrik Kartu Performa Iklan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Ad Spend */}
        <div className="p-5 rounded-3xl border border-slate-200 bg-white hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Total Budget Terpakai
            </span>
            <div className="p-2.5 rounded-2xl bg-blue-100 text-blue-700">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
            {formatRupiah(totalSpend)}
          </h3>
          <p className="text-[11px] text-blue-600 font-bold mt-1">
            Meta, TikTok & Google Ads
          </p>
        </div>

        {/* Total Leads WA Masuk */}
        <div className="p-5 rounded-3xl border border-cyan-200 bg-cyan-50/40 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-cyan-800">
              Total Leads WA Masuk
            </span>
            <div className="p-2.5 rounded-2xl bg-cyan-100 text-cyan-700">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-cyan-950 mt-2">
            {totalLeads} <span className="text-sm text-cyan-600 font-bold">Leads</span>
          </h3>
          <p className="text-[11px] text-cyan-700 font-bold mt-1">
            Diteruskan ke Sales Marketing
          </p>
        </div>

        {/* Rata-Rata CPL */}
        <div className="p-5 rounded-3xl border border-slate-200 bg-white hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Cost Per Lead (CPL)
            </span>
            <div className="p-2.5 rounded-2xl bg-emerald-100 text-emerald-700">
              <Target className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-emerald-950 mt-2">
            {formatRupiah(avgCpl)}
          </h3>
          <p className="text-[11px] text-emerald-700 font-bold mt-1">
            Di bawah batas aman Rp 15.000
          </p>
        </div>

        {/* Rata-Rata ROAS */}
        <div className="p-5 rounded-3xl border border-amber-200 bg-amber-50/50 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-800">
              Rata-Rata ROAS
            </span>
            <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-700">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-amber-950 mt-2">
            {avgRoas}x
          </h3>
          <p className="text-[11px] text-amber-700 font-bold mt-1">
            Return on ad spend sangat tinggi
          </p>
        </div>
      </div>

      {/* 3. Status Tracking & Conversion API Health */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-3xl bg-white border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-100 text-blue-700 font-bold text-xs">Meta</div>
            <div>
              <h4 className="text-xs font-black text-slate-900">Meta Conversion API</h4>
              <p className="text-[10px] text-slate-500">Pixel ID: 8829-1039-4401</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
            Aktif 100%
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-white border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-slate-900 text-white font-bold text-xs">TikTok</div>
            <div>
              <h4 className="text-xs font-black text-slate-900">TikTok Events API</h4>
              <p className="text-[10px] text-slate-500">Pixel ID: TT-883920-AL HIJAZ</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
            Aktif 100%
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-white border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-800 font-bold text-xs">Google</div>
            <div>
              <h4 className="text-xs font-black text-slate-900">Google Tag Manager</h4>
              <p className="text-[10px] text-slate-500">GTM-ARMEY2026</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
            Terverifikasi
          </span>
        </div>
      </div>

      {/* 4. Tabel Kampanye Iklan Aktif */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900">Daftar Kampanye Iklan Berbayar Aktif</h3>
            <p className="text-[11px] text-slate-500">Metrik real-time performa lead generation konveksi</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 uppercase font-black tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-3">Nama Kampanye</th>
                <th className="p-3">Platform</th>
                <th className="p-3 text-right">Budget / Hari</th>
                <th className="p-3 text-right">Total Spend</th>
                <th className="p-3 text-center">Leads WA</th>
                <th className="p-3 text-right">CPL</th>
                <th className="p-3 text-center">ROAS</th>
                <th className="p-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {campaigns.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3 font-bold text-slate-900">{c.name}</td>
                  <td className="p-3">
                    <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-slate-100 text-slate-800 border border-slate-200">
                      {c.platform}
                    </span>
                  </td>
                  <td className="p-3 text-right font-semibold">{formatRupiah(c.dailyBudget)}</td>
                  <td className="p-3 text-right font-black text-slate-900">{formatRupiah(c.spend)}</td>
                  <td className="p-3 text-center font-black text-cyan-800">{c.leads} Leads</td>
                  <td className="p-3 text-right font-bold text-emerald-700">{formatRupiah(c.cpl)}</td>
                  <td className="p-3 text-center font-black text-amber-600">{c.roas}x</td>
                  <td className="p-3 text-center">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                      {c.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </>
    )}
    </div>
  );
};
