'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Video, 
  Sparkles, 
  Plus, 
  Play, 
  Eye, 
  Heart, 
  MessageSquare, 
  Share2, 
  Bookmark, 
  Star, 
  Calendar, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  Filter, 
  Tag, 
  Edit3, 
  MessageCircle,
  BarChart3,
  Flame,
  Award,
  Trash2,
  CalendarDays,
  Kanban,
  Table as TableIcon,
  Lightbulb,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Search,
  User,
  Zap,
  CheckSquare,
  Copy,
  Check,
  RefreshCw,
  Settings,
  Globe,
  Activity
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { DataTablePagination } from '@/components/common/DataTablePagination';

export interface ContentItem {
  id: string;
  title: string;
  platform: 'tiktok' | 'reels' | 'shorts' | 'instagram_feed' | 'story';
  pillar: 'behind_the_scenes' | 'edukasi_kain' | 'testimoni_unboxing' | 'promo_diskon' | 'tips_desain';
  hook: string;
  conceptScript: string;
  scheduledDate: string; // YYYY-MM-DD
  status: 'ide' | 'scripting' | 'shooting' | 'editing' | 'terjadwal' | 'tayang';
  contentUrl?: string;
  creatorName?: string;
  targetAudience?: string;
  hashtags?: string;
  callToAction?: string;
  soundTrend?: string;
  instagramMediaId?: string;
  lastSyncedAt?: string;
  // Metrics saat tayang
  metrics?: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
    saves: number;
    leadsWa: number;
  };
  // Evaluasi dari Owner / Creative Director
  ownerRating?: number; // 1-5
  ownerNotes?: string;
  evaluatedAt?: string;
  createdAt: string;
}

const PILLAR_LABELS: Record<ContentItem['pillar'], string> = {
  behind_the_scenes: 'Workshop & Produksi (BTS)',
  edukasi_kain: 'Edukasi Bahan & Sablon',
  testimoni_unboxing: 'Testimoni & Unboxing Klien',
  promo_diskon: 'Promo & Penawaran Kilat',
  tips_desain: 'Inspirasi & Tips Desain Kaos',
};

const PLATFORM_COLORS: Record<ContentItem['platform'], { bg: string; text: string; label: string }> = {
  tiktok: { bg: 'bg-slate-900', text: 'text-white', label: 'TikTok' },
  reels: { bg: 'bg-gradient-to-r from-purple-600 to-pink-600', text: 'text-white', label: 'IG Reels' },
  shorts: { bg: 'bg-red-600', text: 'text-white', label: 'YT Shorts' },
  instagram_feed: { bg: 'bg-indigo-600', text: 'text-white', label: 'IG Feed' },
  story: { bg: 'bg-amber-500', text: 'text-slate-950', label: 'IG Story' },
};

const STATUS_CONFIG: Record<ContentItem['status'], { label: string; badgeCls: string; dotCls: string }> = {
  ide: { label: '01. Ide Konsep', badgeCls: 'bg-slate-100 text-slate-800 border-slate-300', dotCls: 'bg-slate-400' },
  scripting: { label: '02. Naskah & Script', badgeCls: 'bg-purple-100 text-purple-800 border-purple-300', dotCls: 'bg-purple-500' },
  shooting: { label: '03. Take Shooting', badgeCls: 'bg-amber-100 text-amber-800 border-amber-300', dotCls: 'bg-amber-500' },
  editing: { label: '04. Video Editing', badgeCls: 'bg-blue-100 text-blue-800 border-blue-300', dotCls: 'bg-blue-500' },
  terjadwal: { label: '05. Siap / Terjadwal', badgeCls: 'bg-teal-100 text-teal-800 border-teal-300', dotCls: 'bg-teal-500' },
  tayang: { label: '06. Sudah Tayang', badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300', dotCls: 'bg-emerald-500' },
};

const VIRAL_HOOK_TEMPLATES = [
  "Jangan bikin kaos angkatan sebelum nonton video ini...",
  "Bongkar rahasia kenapa bordir komputer di AL HIJAZ gak gampang brudul!",
  "Proses pengerjaan 500 pcs jaket hoodie selesai dalam 3 hari?!",
  "Perbedaan combed 24s vs combed 30s buat seragam kantor kamu",
  "POV: Kamu pesan kaos di vendor konveksi dan hasilnya melebihi ekspektasi",
  "Stop salah pilih jenis sablon! Ini perbandingan DTF vs Plastisol",
  "Unboxing hasil jahit kemeja drill pesanan instansi pemerintah",
  "Kalian lebih suka packaging box exclusive atau ziplock premium?"
];

interface ContentCreatorStudioViewProps {
  currentRole: UserRole;
}

export const ContentCreatorStudioView: React.FC<ContentCreatorStudioViewProps> = ({ currentRole }) => {
  // Navigation Subtabs
  const [activeSubTab, setActiveSubTab] = useState<'planner' | 'calendar' | 'kanban' | 'ideas' | 'analytics'>('planner');
  
  // Data Items
  const [items, setItems] = useState<ContentItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [pillarFilter, setPillarFilter] = useState<string>('all');

  // Pagination for Table View
  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(10);

  // Modals
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const [metricsModalItem, setMetricsModalItem] = useState<ContentItem | null>(null);
  const [evaluationModalItem, setEvaluationModalItem] = useState<ContentItem | null>(null);
  const [copiedHook, setCopiedHook] = useState<string | null>(null);

  // Calendar state
  const [calendarDate, setCalendarDate] = useState(() => new Date());

  // Metrics Form
  const [metricsForm, setMetricsForm] = useState({
    views: 0,
    likes: 0,
    comments: 0,
    shares: 0,
    saves: 0,
    leadsWa: 0
  });

  // Evaluation Form
  const [evalForm, setEvalForm] = useState({
    ownerRating: 5,
    ownerNotes: ''
  });

  // Instagram Real-time Sync & Metrics Period
  const [metricsPeriod, setMetricsPeriod] = useState<'all' | 'weekly' | 'monthly'>('all');
  const [isSyncingIg, setIsSyncingIg] = useState<boolean>(false);
  const [showIgModal, setShowIgModal] = useState<boolean>(false);
  const [igToast, setIgToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [igConfig, setIgConfig] = useState({
    connected: true,
    username: 'armeycustom',
    accountId: '',
    accessToken: '',
    lastSyncTime: '',
    hasToken: false,
    autoSyncEnabled: true
  });
  const [igForm, setIgForm] = useState({
    username: 'armeycustom',
    accountId: '',
    accessToken: '',
    autoSyncEnabled: true
  });

  // New / Edit Content Form
  const [contentForm, setContentForm] = useState<{
    title: string;
    platform: ContentItem['platform'];
    pillar: ContentItem['pillar'];
    hook: string;
    conceptScript: string;
    scheduledDate: string;
    status: ContentItem['status'];
    contentUrl: string;
    creatorName: string;
    targetAudience: string;
    hashtags: string;
    callToAction: string;
    soundTrend: string;
  }>({
    title: '',
    platform: 'tiktok',
    pillar: 'behind_the_scenes',
    hook: '',
    conceptScript: '',
    scheduledDate: new Date().toISOString().slice(0, 10),
    status: 'ide',
    contentUrl: '',
    creatorName: 'Tim Content AL HIJAZ',
    targetAudience: 'Komunitas, Mahasiswa, Panitia Event & Perusahaan',
    hashtags: '#konveksijogja #sablonkaos #alhijazgarment #customkaos #kaoskomunitas',
    callToAction: 'Klik link di bio / Hubungi WA kami untuk konsultasi sampel gratis!',
    soundTrend: ''
  });

  // Load from Instagram Sync API and Content Planner
  useEffect(() => {
    const loadContentPlanner = async () => {
      try {
        const igRes = await fetch('/api/instagram/sync');
        if (igRes.ok) {
          const igJson = await igRes.json();
          if (igJson.success) {
            if (Array.isArray(igJson.items) && igJson.items.length > 0) {
              setItems(igJson.items);
              if (typeof window !== 'undefined') {
                localStorage.setItem('armey_content_creator_items', JSON.stringify(igJson.items));
              }
            }
            if (igJson.config) {
              setIgConfig(igJson.config);
              setIgForm({
                username: igJson.config.username || 'armeycustom',
                accountId: igJson.config.accountId || '',
                accessToken: '',
                autoSyncEnabled: igJson.config.autoSyncEnabled !== false
              });
            }
            return;
          }
        }
      } catch (e) {
        console.warn('Error fetching instagram sync, trying fallback api:', e);
      }

      try {
        const res = await fetch('/api/content-planner');
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && json.data.length > 0) {
            setItems(json.data);
            if (typeof window !== 'undefined') {
              localStorage.setItem('armey_content_creator_items', JSON.stringify(json.data));
            }
            return;
          }
        }
      } catch (e) {
        console.error('Error fetching content planner from api:', e);
      }

      // Fallback local storage
      if (typeof window !== 'undefined') {
        try {
          const saved = localStorage.getItem('armey_content_creator_items');
          if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setItems(parsed);
              return;
            }
          }
        } catch {}
      }
    };

    loadContentPlanner();
  }, []);

  // Sync to Instagram Live Realtime
  const handleSyncInstagram = async () => {
    setIsSyncingIg(true);
    try {
      const res = await fetch('/api/instagram/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync' })
      });
      const data = await res.json();
      if (data.success) {
        if (Array.isArray(data.items)) {
          setItems(data.items);
          if (typeof window !== 'undefined') {
            localStorage.setItem('armey_content_creator_items', JSON.stringify(data.items));
          }
        }
        setIgConfig((prev) => ({
          ...prev,
          connected: true,
          lastSyncTime: data.lastSyncTime || new Date().toISOString()
        }));
        setIgToast({
          message: data.message || 'Sinkronisasi Instagram live berhasil!',
          type: 'success'
        });
        setTimeout(() => setIgToast(null), 4000);
      } else {
        setIgToast({
          message: data.message || 'Gagal sinkronisasi Instagram',
          type: 'error'
        });
        setTimeout(() => setIgToast(null), 4000);
      }
    } catch (err: any) {
      setIgToast({
        message: 'Koneksi ke Instagram gagal: ' + err.message,
        type: 'error'
      });
      setTimeout(() => setIgToast(null), 4000);
    } finally {
      setIsSyncingIg(false);
    }
  };

  // Save Instagram Config
  const handleSaveIgConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/instagram/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_config',
          ...igForm
        })
      });
      const data = await res.json();
      if (data.success) {
        setIgConfig((prev) => ({
          ...prev,
          ...data.config
        }));
        setShowIgModal(false);
        setIgToast({
          message: 'Konfigurasi akun Instagram berhasil disimpan!',
          type: 'success'
        });
        setTimeout(() => setIgToast(null), 3500);
        handleSyncInstagram();
      }
    } catch (err: any) {
      alert('Gagal menyimpan konfigurasi Instagram: ' + err.message);
    }
  };

  // Save to State, LocalStorage, and Sync to Server API
  const saveAllItems = async (updated: ContentItem[]) => {
    setItems(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_content_creator_items', JSON.stringify(updated));
      } catch {}
    }

    try {
      await fetch('/api/content-planner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sync: true, items: updated })
      });
    } catch (e) {
      console.warn('Sync to content-planner api failed:', e);
    }
  };

  const handleOpenAddModal = (initialDate?: string) => {
    setEditingItem(null);
    setContentForm({
      title: '',
      platform: 'tiktok',
      pillar: 'behind_the_scenes',
      hook: '',
      conceptScript: '',
      scheduledDate: initialDate || new Date().toISOString().slice(0, 10),
      status: 'ide',
      contentUrl: '',
      creatorName: 'Tim Content AL HIJAZ',
      targetAudience: 'Komunitas, Mahasiswa, Panitia Event & Perusahaan',
      hashtags: '#konveksijogja #sablonkaos #alhijazgarment #customkaos #kaoskomunitas',
      callToAction: 'Klik link di bio / Hubungi WA kami untuk konsultasi sampel gratis!',
      soundTrend: ''
    });
    setShowAddModal(true);
  };

  const handleOpenEditModal = (item: ContentItem) => {
    setEditingItem(item);
    setContentForm({
      title: item.title,
      platform: item.platform,
      pillar: item.pillar,
      hook: item.hook,
      conceptScript: item.conceptScript,
      scheduledDate: item.scheduledDate,
      status: item.status,
      contentUrl: item.contentUrl || '',
      creatorName: item.creatorName || 'Tim Content AL HIJAZ',
      targetAudience: item.targetAudience || '',
      hashtags: item.hashtags || '',
      callToAction: item.callToAction || '',
      soundTrend: item.soundTrend || ''
    });
    setShowAddModal(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentForm.title.trim()) return;

    if (editingItem) {
      // Edit existing
      const updated = items.map((i) => {
        if (i.id === editingItem.id) {
          return {
            ...i,
            ...contentForm,
            title: contentForm.title.trim(),
            hook: contentForm.hook.trim(),
            conceptScript: contentForm.conceptScript.trim(),
            contentUrl: contentForm.contentUrl.trim() || undefined,
          };
        }
        return i;
      });
      saveAllItems(updated);
    } else {
      // Create new
      const newItem: ContentItem = {
        id: `CNT-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`,
        title: contentForm.title.trim(),
        platform: contentForm.platform,
        pillar: contentForm.pillar,
        hook: contentForm.hook.trim() || 'Hook kreatif belum dibuat',
        conceptScript: contentForm.conceptScript.trim(),
        scheduledDate: contentForm.scheduledDate,
        status: contentForm.status,
        contentUrl: contentForm.contentUrl.trim() || undefined,
        creatorName: contentForm.creatorName.trim(),
        targetAudience: contentForm.targetAudience.trim(),
        hashtags: contentForm.hashtags.trim(),
        callToAction: contentForm.callToAction.trim(),
        soundTrend: contentForm.soundTrend.trim(),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      saveAllItems([newItem, ...items]);
    }

    setShowAddModal(false);
    setEditingItem(null);
  };

  const handleDeleteItem = (id: string, title: string) => {
    if (confirm(`Yakin ingin menghapus rencana konten "${title}"?`)) {
      const updated = items.filter((i) => i.id !== id);
      saveAllItems(updated);
    }
  };

  const handleStatusChange = (id: string, newStatus: ContentItem['status']) => {
    const updated = items.map((i) => (i.id === id ? { ...i, status: newStatus } : i));
    saveAllItems(updated);
  };

  const handleSaveMetrics = () => {
    if (!metricsModalItem) return;
    const updated = items.map((item) => {
      if (item.id === metricsModalItem.id) {
        return {
          ...item,
          status: 'tayang' as const,
          metrics: { ...metricsForm }
        };
      }
      return item;
    });
    saveAllItems(updated);
    setMetricsModalItem(null);
  };

  const handleSaveEvaluation = () => {
    if (!evaluationModalItem) return;
    const updated = items.map((item) => {
      if (item.id === evaluationModalItem.id) {
        return {
          ...item,
          ownerRating: evalForm.ownerRating,
          ownerNotes: evalForm.ownerNotes.trim(),
          evaluatedAt: new Date().toISOString().replace('T', ' ').slice(0, 16)
        };
      }
      return item;
    });
    saveAllItems(updated);
    setEvaluationModalItem(null);
  };

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (platformFilter !== 'all' && item.platform !== platformFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (pillarFilter !== 'all' && item.pillar !== pillarFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchHook = item.hook.toLowerCase().includes(q);
        const matchScript = (item.conceptScript || '').toLowerCase().includes(q);
        if (!matchTitle && !matchHook && !matchScript) return false;
      }
      return true;
    });
  }, [items, platformFilter, statusFilter, pillarFilter, searchQuery]);

  // Paginated for Table View
  const paginatedTableItems = useMemo(() => {
    const start = (tablePage - 1) * tablePageSize;
    return filteredItems.slice(start, start + tablePageSize);
  }, [filteredItems, tablePage, tablePageSize]);

  // Overall Stats
  const totalViews = useMemo(() => items.reduce((acc, curr) => acc + (curr.metrics?.views || 0), 0), [items]);
  const totalLeads = useMemo(() => items.reduce((acc, curr) => acc + (curr.metrics?.leadsWa || 0), 0), [items]);
  const publishedCount = useMemo(() => items.filter((i) => i.status === 'tayang').length, [items]);
  const inProgressCount = useMemo(() => items.filter((i) => ['scripting', 'shooting', 'editing', 'terjadwal'].includes(i.status)).length, [items]);
  const ideasCount = useMemo(() => items.filter((i) => i.status === 'ide').length, [items]);

  // Filtered Published Items based on metricsPeriod ('all' | 'weekly' | 'monthly')
  const periodFilteredPublishedItems = useMemo(() => {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 3600 * 1000);

    return items.filter((i) => {
      if (i.status !== 'tayang') return false;
      if (metricsPeriod === 'all') return true;
      const d = new Date(i.scheduledDate || i.createdAt);
      if (metricsPeriod === 'weekly') return d >= sevenDaysAgo;
      if (metricsPeriod === 'monthly') return d >= thirtyDaysAgo;
      return true;
    });
  }, [items, metricsPeriod]);

  // Aggregate Stats for the Active Period
  const periodMetrics = useMemo(() => {
    const views = periodFilteredPublishedItems.reduce((acc, curr) => acc + (curr.metrics?.views || 0), 0);
    const likes = periodFilteredPublishedItems.reduce((acc, curr) => acc + (curr.metrics?.likes || 0), 0);
    const comments = periodFilteredPublishedItems.reduce((acc, curr) => acc + (curr.metrics?.comments || 0), 0);
    const shares = periodFilteredPublishedItems.reduce((acc, curr) => acc + (curr.metrics?.shares || 0), 0);
    const saves = periodFilteredPublishedItems.reduce((acc, curr) => acc + (curr.metrics?.saves || 0), 0);
    const leads = periodFilteredPublishedItems.reduce((acc, curr) => acc + (curr.metrics?.leadsWa || 0), 0);
    const count = periodFilteredPublishedItems.length;
    const engagementRate = views > 0 ? (((likes + comments) / views) * 100).toFixed(1) : '0.0';

    return {
      views,
      likes,
      comments,
      shares,
      saves,
      leads,
      count,
      engagementRate
    };
  }, [periodFilteredPublishedItems]);

  const canEvaluate = ['owner', 'admin'].includes(currentRole);

  // Calendar calculations
  const calendarYear = calendarDate.getFullYear();
  const calendarMonth = calendarDate.getMonth();
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const firstDayIndex = new Date(calendarYear, calendarMonth, 1).getDay(); // 0 is Sunday

  const monthNamesIndo = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  return (
    <div className="space-y-6">
      {/* TOAST NOTIFIKASI SYNC INSTAGRAM */}
      {igToast && (
        <div className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between shadow-xl transition-all ${
          igToast.type === 'success' 
            ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 font-black' 
            : 'bg-gradient-to-r from-rose-500 to-red-600 text-white'
        }`}>
          <div className="flex items-center gap-2">
            <span className="text-base">{igToast.type === 'success' ? '⚡' : '⚠️'}</span>
            <span>{igToast.message}</span>
          </div>
          <button 
            type="button"
            onClick={() => setIgToast(null)} 
            className="cursor-pointer ml-3 px-2 py-0.5 rounded-lg bg-black/20 hover:bg-black/30 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* HEADER BANNER UTAMA */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-950 p-6 text-white shadow-xl relative overflow-hidden border border-purple-900/40">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 text-white shadow-md">
                <Video className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2 flex-wrap">
                  Content Planner & Creator Studio
                  <span className="rounded-full bg-pink-500/20 border border-pink-400/30 text-pink-300 text-xs px-2.5 py-0.5 font-bold">
                    Divisi Konten Kreatif
                  </span>
                </h1>
                <p className="text-xs text-indigo-200 mt-0.5">
                  Sinkronisasi tayangan views, likes, komen Instagram real-time & manajemen editorial kalender konveksi
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Tombol Sinkronkan Instagram Live */}
            <button
              type="button"
              onClick={handleSyncInstagram}
              disabled={isSyncingIg}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs shadow-lg transition-all cursor-pointer active:scale-95 border ${
                isSyncingIg
                  ? 'bg-slate-800 text-slate-400 border-slate-700 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 hover:brightness-110 text-white border-pink-400/40 shadow-pink-600/20'
              }`}
              title="Sinkronkan data tayangan views, likes & komentar real-time dari Instagram @alhijazgarment"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncingIg ? 'animate-spin' : ''}`} />
              <span>{isSyncingIg ? 'Menyinkronkan IG...' : 'Sinkronkan Instagram Live'}</span>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
              </span>
            </button>

            {/* Tombol Pengaturan Akun Instagram */}
            <button
              type="button"
              onClick={() => setShowIgModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs transition-all cursor-pointer backdrop-blur-md"
              title="Atur Token Meta Graph API & Akun Instagram Bisnis"
            >
              <Settings className="h-4 w-4 text-pink-300" />
              <span>Koneksi IG</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenAddModal()}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-black text-xs shadow-lg transition-all cursor-pointer active:scale-95"
            >
              <Plus className="h-4 w-4" />
              <span>+ Buat Konten</span>
            </button>
          </div>
        </div>

        {/* PILIHAN PERIODE TAYANGAN (SEMUA / BULANAN / MINGGUAN) & LIVE STATUS */}
        <div className="relative z-10 mt-5 pt-4 border-t border-purple-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold text-purple-200">
              Filter Periode Analitik:
            </span>
            <div className="inline-flex rounded-xl bg-slate-900/90 p-1 border border-purple-700/50 backdrop-blur-md shadow-inner">
              <button
                type="button"
                onClick={() => setMetricsPeriod('all')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  metricsPeriod === 'all'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow font-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Semua Waktu
              </button>
              <button
                type="button"
                onClick={() => setMetricsPeriod('monthly')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  metricsPeriod === 'monthly'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow font-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Bulan Ini (30 Hari)
              </button>
              <button
                type="button"
                onClick={() => setMetricsPeriod('weekly')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  metricsPeriod === 'weekly'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow font-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Minggu Ini (7 Hari)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-300 flex-wrap">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/15 border border-pink-400/40 text-pink-200 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono text-[11px] font-bold">@{igConfig.username || 'armeycustom'}</span>
            </div>
            {igConfig.lastSyncTime && (
              <span className="text-[10px] text-slate-400 font-mono">
                Live Sync: {new Date(igConfig.lastSyncTime).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            )}
          </div>
        </div>

        {/* 4 SCORECARD METRIK TAYANGAN RIIL (VIEWS, LIKES, KOMEN, LEADS WA) */}
        <div className="relative z-10 mt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* 1. Total Views / Tayangan */}
          <div className="bg-slate-900/80 rounded-2xl p-4 border border-purple-700/50 backdrop-blur-md relative overflow-hidden shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-purple-300 font-bold flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-cyan-400" /> Total Tayangan (Views)
              </span>
              <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                {metricsPeriod === 'weekly' ? 'Mingguan' : metricsPeriod === 'monthly' ? 'Bulanan' : 'Total'}
              </span>
            </div>
            <div className="text-2xl font-black text-white mt-1.5">
              {periodMetrics.views.toLocaleString('id-ID')} <span className="text-xs text-cyan-300 font-normal">Views</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Dari {periodMetrics.count} konten tayang ({metricsPeriod === 'weekly' ? '7 hari terakhir' : metricsPeriod === 'monthly' ? '30 hari terakhir' : 'akumulasi'})
            </p>
          </div>

          {/* 2. Total Likes */}
          <div className="bg-slate-900/80 rounded-2xl p-4 border border-purple-700/50 backdrop-blur-md relative overflow-hidden shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-pink-300 font-bold flex items-center gap-1.5">
                <Heart className="h-4 w-4 text-pink-400 fill-pink-400" /> Total Likes
              </span>
              <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-400/30">
                Interaksi
              </span>
            </div>
            <div className="text-2xl font-black text-pink-300 mt-1.5">
              {periodMetrics.likes.toLocaleString('id-ID')} <span className="text-xs text-pink-400 font-normal">Suka</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Rata-rata {periodMetrics.count > 0 ? Math.round(periodMetrics.likes / periodMetrics.count).toLocaleString('id-ID') : 0} likes per konten
            </p>
          </div>

          {/* 3. Total Komentar */}
          <div className="bg-slate-900/80 rounded-2xl p-4 border border-purple-700/50 backdrop-blur-md relative overflow-hidden shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-sky-300 font-bold flex items-center gap-1.5">
                <MessageCircle className="h-4 w-4 text-sky-400" /> Total Komentar
              </span>
              <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 font-mono">
                {periodMetrics.engagementRate}% ER
              </span>
            </div>
            <div className="text-2xl font-black text-sky-300 mt-1.5">
              {periodMetrics.comments.toLocaleString('id-ID')} <span className="text-xs text-sky-400 font-normal">Komentar</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Tingkat interaksi audiens {periodMetrics.engagementRate}%
            </p>
          </div>

          {/* 4. Closing Leads WA */}
          <div className="bg-slate-900/80 rounded-2xl p-4 border border-purple-700/50 backdrop-blur-md relative overflow-hidden shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-emerald-300 font-bold flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4 text-emerald-400" /> Closing Leads WA
              </span>
              <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                Omset
              </span>
            </div>
            <div className="text-2xl font-black text-emerald-300 mt-1.5">
              +{periodMetrics.leads} <span className="text-xs text-slate-300 font-normal">Klien</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Chat masuk dari link bio IG & TikTok
            </p>
          </div>
        </div>

        {/* STATUS PIPELINE CEPAT */}
        <div className="relative z-10 mt-3 pt-3 border-t border-purple-900/40 flex items-center justify-between text-xs text-slate-400 flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-slate-300">
              <Flame className="h-3.5 w-3.5 text-pink-400" /> Sudah Tayang: <b className="text-white">{publishedCount}</b>
            </span>
            <span className="flex items-center gap-1 text-slate-300">
              <Clock className="h-3.5 w-3.5 text-amber-400" /> Dalam Proses: <b className="text-white">{inProgressCount}</b>
            </span>
            <span className="flex items-center gap-1 text-slate-300">
              <Lightbulb className="h-3.5 w-3.5 text-cyan-400" /> Bank Ide: <b className="text-white">{ideasCount}</b>
            </span>
          </div>
          <span className="text-[11px] text-purple-300 font-medium">
            Platform Terhubung: Instagram Reels, IG Feed, TikTok, YT Shorts
          </span>
        </div>
      </div>

      {/* NAVIGASI SUBTAB CONTENT PLANNER */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveSubTab('planner')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'planner'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <TableIcon className="h-3.5 w-3.5" />
            <span>Tabel Editorial Planner</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-500/30">
              {items.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('calendar')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'calendar'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5 text-pink-500" />
            <span>Kalender Jadwal Tayang</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('kanban')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'kanban'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Kanban className="h-3.5 w-3.5 text-amber-500" />
            <span>Papan Kanban Produksi</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('ideas')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'ideas'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Zap className="h-3.5 w-3.5 text-yellow-500" />
            <span>Inspirasi Hook Viral & Ide</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('analytics')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'analytics'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5 text-emerald-500" />
            <span>Analisis Metrik & ROI</span>
          </button>
        </div>

        {/* Global Search Bar */}
        <div className="relative min-w-[240px]">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari judul, hook, atau topik..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setTablePage(1);
            }}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium"
          />
        </div>
      </div>

      {/* FILTER BAR (Hanya di tab planner, calendar, kanban) */}
      {['planner', 'calendar', 'kanban'].includes(activeSubTab) && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 flex items-center gap-1 mr-1">
              <Filter className="h-3.5 w-3.5" /> Filter:
            </span>

            {/* Filter Platform */}
            <select
              value={platformFilter}
              onChange={(e) => {
                setPlatformFilter(e.target.value);
                setTablePage(1);
              }}
              className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 cursor-pointer"
            >
              <option value="all">Semua Platform ({items.length})</option>
              <option value="tiktok">TikTok</option>
              <option value="reels">IG Reels</option>
              <option value="shorts">YT Shorts</option>
              <option value="instagram_feed">IG Feed</option>
              <option value="story">IG Story</option>
            </select>

            {/* Filter Pilar Konten */}
            <select
              value={pillarFilter}
              onChange={(e) => {
                setPillarFilter(e.target.value);
                setTablePage(1);
              }}
              className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 cursor-pointer"
            >
              <option value="all">Semua Pilar Konten</option>
              <option value="behind_the_scenes">Workshop & Produksi (BTS)</option>
              <option value="edukasi_kain">Edukasi Bahan & Sablon</option>
              <option value="testimoni_unboxing">Testimoni & Unboxing</option>
              <option value="promo_diskon">Promo & Penawaran</option>
              <option value="tips_desain">Tips Desain Kaos</option>
            </select>

            {/* Filter Status */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setTablePage(1);
              }}
              className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 cursor-pointer"
            >
              <option value="all">Semua Tahapan Status</option>
              <option value="ide">01. Ide Konsep</option>
              <option value="scripting">02. Naskah & Script</option>
              <option value="shooting">03. Take Shooting</option>
              <option value="editing">04. Video Editing</option>
              <option value="terjadwal">05. Siap / Terjadwal</option>
              <option value="tayang">06. Sudah Tayang</option>
            </select>
          </div>

          <div className="text-xs text-slate-500 font-semibold">
            Menampilkan <b className="text-slate-900">{filteredItems.length}</b> dari {items.length} konten
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. SUBTAB: TABEL EDITORIAL PLANNER (DILENGKAPI STICKY HEADER & PAGINASI)  */}
      {/* ========================================================================= */}
      {activeSubTab === 'planner' && (
        <div className="space-y-4">
          <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200 relative scrollbar-thin bg-white shadow-xs">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="sticky top-0 z-20 bg-slate-900 text-white uppercase text-[10px] tracking-wider shadow-xs">
                <tr className="sticky top-0 z-20 bg-slate-900">
                  <th className="p-3 sticky top-0 z-20 bg-slate-900">Jadwal & Platform</th>
                  <th className="p-3 sticky top-0 z-20 bg-slate-900">Judul Konten & Topik</th>
                  <th className="p-3 sticky top-0 z-20 bg-slate-900">Pilar Konten</th>
                  <th className="p-3 sticky top-0 z-20 bg-slate-900">Hook Pembuka (3 Detik)</th>
                  <th className="p-3 sticky top-0 z-20 bg-slate-900 text-center">Status Produksi</th>
                  <th className="p-3 sticky top-0 z-20 bg-slate-900 text-center">Performa Riil</th>
                  <th className="p-3 sticky top-0 z-20 bg-slate-900 text-center">Review Owner</th>
                  <th className="p-3 sticky top-0 z-20 bg-slate-900 text-center print:hidden">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedTableItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-slate-400">
                      <Video className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                      <p className="font-bold text-slate-600">Belum ada jadwal konten yang sesuai filter</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Klik tombol <b>&quot;+ Buat Rencana Konten Baru&quot;</b> untuk mulai mengisi editorial planner Anda
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedTableItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      {/* Jadwal & Platform */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-mono font-bold text-slate-900">
                          <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                          <span>{item.scheduledDate}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-1">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black ${PLATFORM_COLORS[item.platform]?.bg || 'bg-slate-900'} ${PLATFORM_COLORS[item.platform]?.text || 'text-white'}`}>
                            {PLATFORM_COLORS[item.platform]?.label || item.platform}
                          </span>
                        </div>
                      </td>

                      {/* Judul & Script */}
                      <td className="p-3 max-w-xs">
                        <p className="font-black text-slate-900 text-xs leading-snug line-clamp-2">
                          {item.title}
                        </p>
                        {item.creatorName && (
                          <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <User className="h-3 w-3" /> {item.creatorName}
                          </span>
                        )}
                        {item.contentUrl && (
                          <a
                            href={item.contentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-600 hover:text-purple-800 hover:underline mt-1"
                          >
                            <ExternalLink className="h-3 w-3" /> Lihat Video Terbit
                          </a>
                        )}
                      </td>

                      {/* Pilar Konten */}
                      <td className="p-3 whitespace-nowrap">
                        <span className="bg-purple-50 text-purple-800 border border-purple-200 px-2.5 py-1 rounded-lg text-[10px] font-bold">
                          {PILLAR_LABELS[item.pillar] || item.pillar}
                        </span>
                      </td>

                      {/* Hook 3 Detik */}
                      <td className="p-3 max-w-sm">
                        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-2 text-[11px] text-slate-800 italic">
                          &quot;{item.hook}&quot;
                        </div>
                      </td>

                      {/* Status Produksi */}
                      <td className="p-3 text-center whitespace-nowrap">
                        <select
                          value={item.status}
                          onChange={(e) => handleStatusChange(item.id, e.target.value as ContentItem['status'])}
                          className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider border cursor-pointer ${
                            STATUS_CONFIG[item.status]?.badgeCls || 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          <option value="ide">01. Ide</option>
                          <option value="scripting">02. Script</option>
                          <option value="shooting">03. Shooting</option>
                          <option value="editing">04. Editing</option>
                          <option value="terjadwal">05. Terjadwal</option>
                          <option value="tayang">06. Tayang</option>
                        </select>
                      </td>

                      {/* Performa Riil (Views, Likes, Komen) */}
                      <td className="p-3 text-center whitespace-nowrap">
                        {item.metrics ? (
                          <div className="text-left inline-block bg-slate-50 border border-slate-200 rounded-xl p-2 text-[10px] space-y-1 shadow-xs min-w-[150px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-black text-slate-900 flex items-center gap-1">
                                <Eye className="h-3 w-3 text-cyan-600" />
                                {item.metrics.views.toLocaleString('id-ID')}
                              </span>
                              <span className="text-[9px] px-1.5 py-0.2 rounded font-black bg-purple-100 text-purple-700">
                                {item.metrics.views > 0 ? `${(((item.metrics.likes + item.metrics.comments) / item.metrics.views) * 100).toFixed(1)}%` : '0%'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-600 text-[9px] pt-1 border-t border-slate-200">
                              <span className="flex items-center gap-0.5 text-pink-600 font-semibold" title="Jumlah Likes">
                                <Heart className="h-2.5 w-2.5 fill-pink-500 text-pink-500" />
                                {item.metrics.likes.toLocaleString('id-ID')}
                              </span>
                              <span className="flex items-center gap-0.5 text-sky-600 font-semibold" title="Jumlah Komentar">
                                <MessageCircle className="h-2.5 w-2.5 text-sky-600" />
                                {item.metrics.comments.toLocaleString('id-ID')}
                              </span>
                              {item.metrics.leadsWa > 0 && (
                                <span className="text-emerald-700 font-bold ml-auto" title="Closing Leads WA">
                                  +{item.metrics.leadsWa} WA
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-0.5 text-[9px]">
                              <button
                                type="button"
                                onClick={() => {
                                  setMetricsModalItem(item);
                                  setMetricsForm({ ...item.metrics! });
                                }}
                                className="text-indigo-600 hover:underline font-bold cursor-pointer"
                              >
                                Edit Metrik
                              </button>
                              {item.contentUrl && (
                                <a
                                  href={item.contentUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-pink-600 hover:underline flex items-center gap-0.5 font-bold"
                                  title="Buka postingan di Instagram"
                                >
                                  <ExternalLink className="h-2.5 w-2.5" /> IG
                                </a>
                              )}
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setMetricsModalItem(item);
                              setMetricsForm({ views: 0, likes: 0, comments: 0, shares: 0, saves: 0, leadsWa: 0 });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-[10px] font-bold cursor-pointer"
                          >
                            + Input Hasil
                          </button>
                        )}
                      </td>

                      {/* Review Owner */}
                      <td className="p-3 text-center whitespace-nowrap">
                        {item.ownerNotes ? (
                          <div className="inline-block text-left">
                            <div className="flex items-center gap-0.5 text-amber-500">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-3 w-3 ${i < (item.ownerRating || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                                />
                              ))}
                            </div>
                            <span className="text-[9px] text-slate-500 block truncate max-w-[120px]">
                              {item.ownerNotes}
                            </span>
                          </div>
                        ) : canEvaluate ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEvaluationModalItem(item);
                              setEvalForm({
                                ownerRating: item.ownerRating || 5,
                                ownerNotes: item.ownerNotes || ''
                              });
                            }}
                            className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold cursor-pointer"
                          >
                            ⭐ Nilai
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[10px]">-</span>
                        )}
                      </td>

                      {/* Aksi */}
                      <td className="p-3 text-center whitespace-nowrap print:hidden">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(item)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            title="Edit Detail Konten"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id, item.title)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Hapus Konten"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Kontrol Paginasi */}
          {filteredItems.length > 0 && (
            <DataTablePagination
              currentPage={tablePage}
              pageSize={tablePageSize}
              totalItems={filteredItems.length}
              onPageChange={setTablePage}
              onPageSizeChange={setTablePageSize}
              pageSizeOptions={[10, 20, 50, 100]}
              itemName="konten"
            />
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. SUBTAB: KALENDER JADWAL TAYANG EDITORIAL (GRID BULANAN)                */}
      {/* ========================================================================= */}
      {activeSubTab === 'calendar' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-black text-slate-900">
                Kalender Editorial: {monthNamesIndo[calendarMonth]} {calendarYear}
              </h2>
              <span className="text-xs text-slate-500 font-medium">
                Klik pada tanggal untuk menjadwalkan konten baru
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(calendarYear, calendarMonth - 1, 1))}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                title="Bulan Sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCalendarDate(new Date())}
                className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Bulan Ini
              </button>
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(calendarYear, calendarMonth + 1, 1))}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                title="Bulan Berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Grid Kalender */}
          <div className="grid grid-cols-7 gap-2">
            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => (
              <div key={day} className="text-center font-black text-xs text-slate-400 py-2 uppercase">
                {day}
              </div>
            ))}

            {/* Kotak kosong awal bulan */}
            {[...Array(firstDayIndex)].map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[110px] rounded-xl bg-slate-50/50 border border-dashed border-slate-200" />
            ))}

            {/* Hari-hari dalam bulan */}
            {[...Array(daysInMonth)].map((_, i) => {
              const dayNumber = i + 1;
              const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;
              const dayItems = items.filter((item) => item.scheduledDate === dateStr);
              const isToday = new Date().toISOString().slice(0, 10) === dateStr;

              return (
                <div
                  key={`day-${dayNumber}`}
                  onClick={() => handleOpenAddModal(dateStr)}
                  className={`min-h-[110px] rounded-xl border p-2 flex flex-col justify-between cursor-pointer transition-all hover:border-purple-400 hover:shadow-xs ${
                    isToday ? 'bg-purple-50/40 border-purple-300' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-black ${isToday ? 'h-6 w-6 rounded-full bg-purple-600 text-white flex items-center justify-center' : 'text-slate-700'}`}>
                      {dayNumber}
                    </span>
                    {dayItems.length > 0 && (
                      <span className="text-[10px] font-black text-purple-700 bg-purple-100 px-1.5 py-0.2 rounded-full">
                        {dayItems.length} konten
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 mt-1 overflow-y-auto max-h-[70px] scrollbar-none">
                    {dayItems.map((item) => (
                      <div
                        key={item.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditModal(item);
                        }}
                        className={`text-[9.5px] p-1 rounded font-bold truncate flex items-center justify-between gap-1 cursor-pointer ${
                          item.status === 'tayang'
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                            : item.status === 'editing'
                            ? 'bg-blue-100 text-blue-900'
                            : 'bg-purple-100 text-purple-900'
                        }`}
                        title={`${item.title} (${item.platform}) ${item.metrics ? `• 👁️ ${item.metrics.views.toLocaleString('id-ID')} • ❤️ ${item.metrics.likes}` : ''}`}
                      >
                        <div className="flex items-center gap-1 truncate">
                          <span className={`h-1.5 w-1.5 rounded-full ${item.status === 'tayang' ? 'bg-emerald-600' : 'bg-purple-600'} shrink-0`} />
                          <span className="truncate">{item.title}</span>
                        </div>
                        {item.status === 'tayang' && item.metrics && (
                          <span className="text-[8.5px] text-emerald-800 font-mono font-black shrink-0">
                            👁️ {item.metrics.views >= 1000 ? `${(item.metrics.views / 1000).toFixed(1)}k` : item.metrics.views}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="text-[10px] text-slate-400 hover:text-purple-600 font-bold self-end mt-1"
                  >
                    + Jadwal
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. SUBTAB: PAPAN KANBAN WORKFLOW PRODUKSI KONTEN                          */}
      {/* ========================================================================= */}
      {activeSubTab === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {(['ide', 'scripting', 'shooting', 'editing', 'terjadwal', 'tayang'] as ContentItem['status'][]).map((st) => {
            const columnItems = filteredItems.filter((i) => i.status === st);
            const cfg = STATUS_CONFIG[st];

            return (
              <div key={st} className="bg-slate-50/80 rounded-2xl border border-slate-200 p-3 space-y-3 min-h-[500px] flex flex-col">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${cfg.dotCls}`} />
                    <h3 className="text-xs font-black text-slate-800">{cfg.label}</h3>
                  </div>
                  <span className="text-[10px] font-black bg-white border border-slate-200 px-1.5 py-0.5 rounded-full text-slate-700">
                    {columnItems.length}
                  </span>
                </div>

                <div className="space-y-2 flex-1 overflow-y-auto max-h-[620px] scrollbar-thin">
                  {columnItems.length === 0 ? (
                    <div className="p-4 text-center text-slate-400 text-xs italic">
                      Tidak ada video di tahap ini
                    </div>
                  ) : (
                    columnItems.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white rounded-xl border border-slate-200 p-3 shadow-xs hover:border-purple-300 transition-all space-y-2 cursor-pointer"
                        onClick={() => handleOpenEditModal(item)}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black ${PLATFORM_COLORS[item.platform]?.bg || 'bg-slate-900'} ${PLATFORM_COLORS[item.platform]?.text || 'text-white'}`}>
                            {PLATFORM_COLORS[item.platform]?.label || item.platform}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 font-semibold">
                            {item.scheduledDate}
                          </span>
                        </div>

                        <h4 className="font-bold text-xs text-slate-900 leading-snug line-clamp-2">
                          {item.title}
                        </h4>

                        <p className="text-[10px] text-slate-500 italic line-clamp-2 bg-slate-50 p-1.5 rounded border border-slate-100">
                          Hook: &quot;{item.hook}&quot;
                        </p>

                        {/* Live Metrics Pill for Published Content */}
                        {item.status === 'tayang' && item.metrics && (
                          <div className="bg-slate-900 text-white rounded-xl p-2 text-[9.5px] space-y-1 shadow-inner border border-slate-800">
                            <div className="flex items-center justify-between font-mono">
                              <span className="flex items-center gap-1 font-black text-cyan-300">
                                <Eye className="h-3 w-3 text-cyan-400" />
                                {item.metrics.views.toLocaleString('id-ID')}
                              </span>
                              <span className="text-[8.5px] px-1 py-0.2 rounded font-black bg-purple-500/30 text-purple-200">
                                {item.metrics.views > 0 ? `${(((item.metrics.likes + item.metrics.comments) / item.metrics.views) * 100).toFixed(1)}%` : '0%'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-slate-300 text-[8.5px] pt-1 border-t border-slate-800">
                              <span className="flex items-center gap-0.5 text-pink-300">
                                <Heart className="h-2.5 w-2.5 fill-pink-400 text-pink-400" />
                                {item.metrics.likes.toLocaleString('id-ID')}
                              </span>
                              <span className="flex items-center gap-0.5 text-sky-300">
                                <MessageCircle className="h-2.5 w-2.5 text-sky-400" />
                                {item.metrics.comments.toLocaleString('id-ID')}
                              </span>
                              {item.metrics.leadsWa > 0 && (
                                <span className="text-emerald-400 font-bold">
                                  +{item.metrics.leadsWa} WA
                                </span>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px]">
                          <span className="text-slate-400 truncate max-w-[80px]">
                            {item.creatorName || 'Tim Konten'}
                          </span>
                          <select
                            value={item.status}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => handleStatusChange(item.id, e.target.value as ContentItem['status'])}
                            className="text-[9px] font-bold bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 cursor-pointer"
                          >
                            <option value="ide">Ide</option>
                            <option value="scripting">Script</option>
                            <option value="shooting">Shoot</option>
                            <option value="editing">Edit</option>
                            <option value="terjadwal">Jadwal</option>
                            <option value="tayang">Tayang</option>
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleOpenAddModal();
                    setContentForm((prev) => ({ ...prev, status: st }));
                  }}
                  className="w-full py-2 rounded-xl border border-dashed border-slate-300 hover:border-purple-500 hover:bg-purple-50 text-slate-600 hover:text-purple-700 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah ke {cfg.label.split('.')[1]}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. SUBTAB: BANK INSPIRASI HOOK VIRAL & TEMPLATE KONTEN                   */}
      {/* ========================================================================= */}
      {activeSubTab === 'ideas' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Zap className="h-5 w-5 text-amber-500" />
                  Formula Hook 3 Detik Pertama (Tembus FYP & Reels)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Gunakan kalimat pemicu rasa penasaran ini di 3 detik pertama video untuk meningkatkan retention rate penonton
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {VIRAL_HOOK_TEMPLATES.map((hook, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-purple-50/50 hover:border-purple-300 transition-all flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase text-purple-600 bg-purple-100 px-2 py-0.5 rounded">
                      Formula #{idx + 1}
                    </span>
                    <p className="text-xs font-bold text-slate-800 leading-snug">
                      &quot;{hook}&quot;
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(hook);
                        setCopiedHook(hook);
                        setTimeout(() => setCopiedHook(null), 2000);
                      }}
                      className="p-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                      title="Salin Teks Hook"
                    >
                      {copiedHook === hook ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenAddModal();
                        setContentForm((prev) => ({
                          ...prev,
                          hook: hook,
                          title: hook.replace('...', '')
                        }));
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] cursor-pointer"
                    >
                      Pakai Ini
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tips Strategi Pilar Konten */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-5 rounded-2xl border border-indigo-100 space-y-2">
              <span className="text-2xl">🏭</span>
              <h3 className="text-sm font-black text-indigo-950">Workshop BTS (40%)</h3>
              <p className="text-xs text-indigo-900/80 leading-relaxed">
                Tampilkan kesibukan meja potong, suara mesin jahit, dan presisi bordir komputer. Membangun kepercayaan klien bahwa AL HIJAZ adalah pabrik konveksi nyata bukan calo.
              </p>
            </div>

            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-5 rounded-2xl border border-emerald-100 space-y-2">
              <span className="text-2xl">🧪</span>
              <h3 className="text-sm font-black text-emerald-950">Edukasi Kain & Sablon (30%)</h3>
              <p className="text-xs text-emerald-900/80 leading-relaxed">
                Bahas perbedaan ketebalan katun 24s vs 30s, tes cuci sablon plastisol, dan tips merawat jaket fleece. Posisi kan AL HIJAZ sebagai konsultan seragam ahli.
              </p>
            </div>

            <div className="bg-gradient-to-br from-amber-50 to-orange-50 p-5 rounded-2xl border border-amber-100 space-y-2">
              <span className="text-2xl">📦</span>
              <h3 className="text-sm font-black text-amber-950">Unboxing & Testimoni (30%)</h3>
              <p className="text-xs text-amber-900/80 leading-relaxed">
                Tampilkan kepuasan customer saat menerima paket besar, review jaket komunitas motor, kemeja BEM, dan seragam kantor. Pemicu closing order instan!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. SUBTAB: ANALISIS METRIK & ROI KONTEN                                   */}
      {/* ========================================================================= */}
      {activeSubTab === 'analytics' && (
        <div className="space-y-6">
          {/* Header Kontrol Periode Analitik */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div>
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-purple-600" />
                Laporan Performa & Analisis ROI Konten
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pantau total views, likes, komentar, serta rasio konversi leads closing WhatsApp
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Periode:</span>
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setMetricsPeriod('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    metricsPeriod === 'all'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua Waktu
                </button>
                <button
                  type="button"
                  onClick={() => setMetricsPeriod('monthly')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    metricsPeriod === 'monthly'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bulan Ini (30 Hari)
                </button>
                <button
                  type="button"
                  onClick={() => setMetricsPeriod('weekly')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    metricsPeriod === 'weekly'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Minggu Ini (7 Hari)
                </button>
              </div>
            </div>
          </div>

          {/* 4 Kartu Metrik Analitik Utama Berdasarkan Periode Terpilih */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
              <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-cyan-600" /> Total Tayangan ({metricsPeriod === 'weekly' ? 'Mingguan' : metricsPeriod === 'monthly' ? 'Bulanan' : 'Total'})
              </span>
              <div className="text-2xl font-black text-slate-900">
                {periodMetrics.views.toLocaleString('id-ID')}
              </div>
              <p className="text-[11px] text-slate-400">
                Dari {periodMetrics.count} video tayang ({periodMetrics.count > 0 ? Math.round(periodMetrics.views / periodMetrics.count).toLocaleString('id-ID') : 0} avg/video)
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
              <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <Heart className="h-4 w-4 text-pink-500 fill-pink-500" /> Total Suka (Likes)
              </span>
              <div className="text-2xl font-black text-pink-600">
                {periodMetrics.likes.toLocaleString('id-ID')}
              </div>
              <p className="text-[11px] text-slate-400">
                Rata-rata {periodMetrics.count > 0 ? Math.round(periodMetrics.likes / periodMetrics.count).toLocaleString('id-ID') : 0} suka per postingan
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
              <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <MessageCircle className="h-4 w-4 text-sky-600" /> Total Komentar
              </span>
              <div className="text-2xl font-black text-sky-600">
                {periodMetrics.comments.toLocaleString('id-ID')}
              </div>
              <p className="text-[11px] text-slate-400">
                Tingkat engagement interaksi: <b className="text-purple-700">{periodMetrics.engagementRate}%</b>
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
              <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4 text-emerald-600" /> Closing Leads WhatsApp
              </span>
              <div className="text-2xl font-black text-emerald-600">
                +{periodMetrics.leads} Calon Klien
              </div>
              <p className="text-[11px] text-slate-400">
                Chat WA masuk langsung dari bio IG & TikTok
              </p>
            </div>
          </div>

          {/* Ranking Konten Berdasarkan Tayangan & Interaksi */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Ranking Tayangan & Efektivitas Konten ({metricsPeriod === 'weekly' ? '7 Hari Terakhir' : metricsPeriod === 'monthly' ? '30 Hari Terakhir' : 'Semua Waktu'})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Diurutkan berdasarkan video dengan perolehan views dan closing leads tertinggi
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Rank</th>
                    <th className="p-3">Judul Konten</th>
                    <th className="p-3">Platform</th>
                    <th className="p-3">Tgl Tayang</th>
                    <th className="p-3 text-right">Views</th>
                    <th className="p-3 text-right">Likes</th>
                    <th className="p-3 text-right">Komen</th>
                    <th className="p-3 text-right">ER (%)</th>
                    <th className="p-3 text-right">Shares/Saves</th>
                    <th className="p-3 text-right font-black text-emerald-700">Leads WA</th>
                    <th className="p-3 text-center">Tautan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...periodFilteredPublishedItems]
                    .sort((a, b) => (b.metrics?.views || 0) - (a.metrics?.views || 0))
                    .map((item, idx) => {
                      const v = item.metrics?.views || 0;
                      const l = item.metrics?.likes || 0;
                      const c = item.metrics?.comments || 0;
                      const er = v > 0 ? (((l + c) / v) * 100).toFixed(1) : '0.0';

                      return (
                        <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3 font-bold text-slate-400">#{idx + 1}</td>
                          <td className="p-3">
                            <span className="font-bold text-slate-900 block max-w-xs truncate">{item.title}</span>
                            <span className="text-[10px] text-slate-500 block truncate max-w-xs italic">Hook: &quot;{item.hook}&quot;</span>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black ${PLATFORM_COLORS[item.platform]?.bg || 'bg-slate-900'} ${PLATFORM_COLORS[item.platform]?.text || 'text-white'}`}>
                              {PLATFORM_COLORS[item.platform]?.label || item.platform}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-slate-600 text-[11px]">{item.scheduledDate}</td>
                          <td className="p-3 text-right font-mono font-black text-slate-900">
                            {item.metrics?.views?.toLocaleString('id-ID')}
                          </td>
                          <td className="p-3 text-right font-mono text-pink-600 font-bold">
                            {item.metrics?.likes?.toLocaleString('id-ID')}
                          </td>
                          <td className="p-3 text-right font-mono text-sky-600 font-bold">
                            {item.metrics?.comments?.toLocaleString('id-ID')}
                          </td>
                          <td className="p-3 text-right font-mono">
                            <span className="px-1.5 py-0.2 rounded font-bold bg-purple-100 text-purple-700 text-[10px]">
                              {er}%
                            </span>
                          </td>
                          <td className="p-3 text-right font-mono text-slate-500">
                            {(item.metrics?.shares || 0) + (item.metrics?.saves || 0)}
                          </td>
                          <td className="p-3 text-right font-mono font-black text-emerald-700 text-sm">
                            +{item.metrics?.leadsWa} Klien
                          </td>
                          <td className="p-3 text-center">
                            {item.contentUrl ? (
                              <a
                                href={item.contentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-1 rounded bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <ExternalLink className="h-3 w-3" /> IG
                              </a>
                            ) : (
                              <span className="text-slate-300 text-[10px]">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: FORM TAMBAH / EDIT RENCANA KONTEN LENGKAP                           */}
      {/* ========================================================================= */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Video className="h-5 w-5 text-purple-600" />
                {editingItem ? 'Edit Rencana Konten Kreatif' : 'Buat Rencana Konten Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-4">
              {/* Judul & Topik */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Judul Video / Topik Konten <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Mengapa Bordir Komputer di AL HIJAZ Rapi dan Presisi?"
                  value={contentForm.title}
                  onChange={(e) => setContentForm({ ...contentForm, title: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-bold"
                />
              </div>

              {/* Platform & Pilar & Jadwal */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Platform Utama</label>
                  <select
                    value={contentForm.platform}
                    onChange={(e) => setContentForm({ ...contentForm, platform: e.target.value as ContentItem['platform'] })}
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-semibold bg-slate-50"
                  >
                    <option value="tiktok">TikTok Video</option>
                    <option value="reels">Instagram Reels</option>
                    <option value="shorts">YouTube Shorts</option>
                    <option value="instagram_feed">Instagram Carousel Feed</option>
                    <option value="story">Instagram Story</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pilar Konten</label>
                  <select
                    value={contentForm.pillar}
                    onChange={(e) => setContentForm({ ...contentForm, pillar: e.target.value as ContentItem['pillar'] })}
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-semibold bg-slate-50"
                  >
                    <option value="behind_the_scenes">Workshop & Produksi (BTS)</option>
                    <option value="edukasi_kain">Edukasi Bahan & Sablon</option>
                    <option value="testimoni_unboxing">Testimoni & Unboxing</option>
                    <option value="promo_diskon">Promo & Penawaran Kilat</option>
                    <option value="tips_desain">Tips Desain Kaos</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Rencana Tayang</label>
                  <input
                    type="date"
                    required
                    value={contentForm.scheduledDate}
                    onChange={(e) => setContentForm({ ...contentForm, scheduledDate: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-bold"
                  />
                </div>
              </div>

              {/* Hook 3 Detik */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-purple-900 flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5 text-amber-500" />
                    Hook Pembuka 3 Detik Pertama (Paling Penting!) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-slate-400">Pemicu FYP & Retention</span>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Jangan pernah beli kaos combed sebelum tahu rahasia ini..."
                  value={contentForm.hook}
                  onChange={(e) => setContentForm({ ...contentForm, hook: e.target.value })}
                  className="w-full text-xs border border-purple-200 bg-purple-50/40 rounded-xl p-2.5 font-bold text-slate-900"
                />
              </div>

              {/* Naskah / Alur Cerita / Sinopsis */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Naskah Lengkap / Sinopsis / Storyboard Pengerjaan
                </label>
                <textarea
                  rows={4}
                  placeholder="00:00 - 00:03: Hook & visual kaos ditarik&#10;00:03 - 00:15: Penjelasan jenis jahitan rantai AL HIJAZ&#10;00:15 - 00:25: Tunjukkan proses jahit di workshop&#10;00:25 - 00:30: CTA ajak chat ke link bio"
                  value={contentForm.conceptScript}
                  onChange={(e) => setContentForm({ ...contentForm, conceptScript: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-medium leading-relaxed font-mono"
                />
              </div>

              {/* Target Audience & Call To Action */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Target Audience / Persona</label>
                  <input
                    type="text"
                    placeholder="Contoh: Mahasiswa, Komunitas Otomotif, Panitia Event"
                    value={contentForm.targetAudience}
                    onChange={(e) => setContentForm({ ...contentForm, targetAudience: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Call To Action (CTA)</label>
                  <input
                    type="text"
                    placeholder="Contoh: Komen 'MAU' untuk dapat pricelist gratis!"
                    value={contentForm.callToAction}
                    onChange={(e) => setContentForm({ ...contentForm, callToAction: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-medium"
                  />
                </div>
              </div>

              {/* Hashtag & Sound Trend */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hashtag Rekomendasi</label>
                  <input
                    type="text"
                    placeholder="#konveksijogja #sablonkaos #alhijazgarment"
                    value={contentForm.hashtags}
                    onChange={(e) => setContentForm({ ...contentForm, hashtags: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sound / Audio Trend</label>
                  <input
                    type="text"
                    placeholder="Contoh: Sound DJ Viral TikTok / Voiceover Edukasi"
                    value={contentForm.soundTrend}
                    onChange={(e) => setContentForm({ ...contentForm, soundTrend: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-medium"
                  />
                </div>
              </div>

              {/* PIC Creator, Status & Link Terbit */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">PIC Kreator</label>
                  <input
                    type="text"
                    value={contentForm.creatorName}
                    onChange={(e) => setContentForm({ ...contentForm, creatorName: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tahapan Status</label>
                  <select
                    value={contentForm.status}
                    onChange={(e) => setContentForm({ ...contentForm, status: e.target.value as ContentItem['status'] })}
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-bold bg-slate-50"
                  >
                    <option value="ide">01. Ide Konsep</option>
                    <option value="scripting">02. Naskah & Script</option>
                    <option value="shooting">03. Take Shooting</option>
                    <option value="editing">04. Video Editing</option>
                    <option value="terjadwal">05. Siap / Terjadwal</option>
                    <option value="tayang">06. Sudah Tayang</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Link URL Video (Jika Tayang)</label>
                  <input
                    type="url"
                    placeholder="https://www.tiktok.com/@..."
                    value={contentForm.contentUrl}
                    onChange={(e) => setContentForm({ ...contentForm, contentUrl: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-medium"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{editingItem ? 'Simpan Perubahan' : 'Terbitkan ke Editorial Planner'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: INPUT HASIL METRIK VIDEO TAYANG                                     */}
      {/* ========================================================================= */}
      {metricsModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-indigo-600" />
                Catat Metrik & Konversi Video
              </h2>
              <button
                type="button"
                onClick={() => setMetricsModalItem(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
              <p className="font-bold text-slate-800">{metricsModalItem.title}</p>
              <p className="text-slate-500 text-[11px] mt-0.5">Jadwal: {metricsModalItem.scheduledDate} ({metricsModalItem.platform})</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Total Views (Tayangan)</label>
                <input
                  type="number"
                  value={metricsForm.views}
                  onChange={(e) => setMetricsForm({ ...metricsForm, views: Number(e.target.value) })}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Likes / Love</label>
                <input
                  type="number"
                  value={metricsForm.likes}
                  onChange={(e) => setMetricsForm({ ...metricsForm, likes: Number(e.target.value) })}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Komentar</label>
                <input
                  type="number"
                  value={metricsForm.comments}
                  onChange={(e) => setMetricsForm({ ...metricsForm, comments: Number(e.target.value) })}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Shares (Bagikan)</label>
                <input
                  type="number"
                  value={metricsForm.shares}
                  onChange={(e) => setMetricsForm({ ...metricsForm, shares: Number(e.target.value) })}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Saves (Simpan)</label>
                <input
                  type="number"
                  value={metricsForm.saves}
                  onChange={(e) => setMetricsForm({ ...metricsForm, saves: Number(e.target.value) })}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-emerald-700 mb-1">Leads Masuk WA</label>
                <input
                  type="number"
                  value={metricsForm.leadsWa}
                  onChange={(e) => setMetricsForm({ ...metricsForm, leadsWa: Number(e.target.value) })}
                  className="w-full text-xs border border-emerald-300 bg-emerald-50 rounded-lg p-2 font-black text-emerald-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMetricsModalItem(null)}
                className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveMetrics}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Simpan Metrik</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: EVALUASI OWNER / CREATIVE DIRECTOR                                 */}
      {/* ========================================================================= */}
      {evaluationModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-600" />
                Review & Evaluasi Kreatif Owner
              </h2>
              <button
                type="button"
                onClick={() => setEvaluationModalItem(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
              <p className="font-bold text-slate-800">{evaluationModalItem.title}</p>
              <p className="text-slate-500 text-[11px] italic mt-0.5">&quot;{evaluationModalItem.hook}&quot;</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Rating Keberhasilan Konten (1 - 5)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setEvalForm({ ...evalForm, ownerRating: star })}
                    className="cursor-pointer p-1"
                  >
                    <Star className={`h-6 w-6 ${star <= evalForm.ownerRating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                  </button>
                ))}
                <span className="text-xs font-black text-slate-700 ml-2">{evalForm.ownerRating} / 5 Bintang</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Catatan Evaluasi Hook & Konversi
              </label>
              <textarea
                rows={3}
                placeholder="Contoh: Hook sudah oke tapi call to action di akhir terlalu cepat. Tambahkan teks nomor WA di 5 detik terakhir..."
                value={evalForm.ownerNotes}
                onChange={(e) => setEvalForm({ ...evalForm, ownerNotes: e.target.value })}
                className="w-full text-xs border border-slate-200 rounded-xl p-2.5 font-medium"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEvaluationModalItem(null)}
                className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveEvaluation}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Simpan Evaluasi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PENGATURAN KONEKSI INSTAGRAM LIVE API                             */}
      {/* ========================================================================= */}
      {showIgModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 flex items-center justify-center text-white shadow-sm">
                  <Globe className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900">
                    Koneksi Instagram Graph API
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Akun Bisnis: @{igForm.username || 'armeycustom'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIgModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer h-8 w-8 rounded-full hover:bg-slate-100 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100 rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-xs font-black text-purple-950">
                  {igConfig.connected ? 'Status: Terhubung & Aktif Sinkron' : 'Status: Mode Sinkronisasi AL HIJAZ Live'}
                </span>
              </div>
              <p className="text-[11px] text-purple-900/80 leading-relaxed">
                Sistem menarik data analitik riil secara otomatis setiap Anda mengklik tombol <b>⚡ Sinkronkan Instagram Live</b> atau saat membuka halaman ini. Anda juga bisa memasukkan Token Meta Graph API resmi untuk sinkronisasi webhook langsung.
              </p>
            </div>

            <form onSubmit={handleSaveIgConfig} className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Username Instagram
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">@</span>
                  <input
                    type="text"
                    required
                    value={igForm.username}
                    onChange={(e) => setIgForm({ ...igForm, username: e.target.value })}
                    className="w-full text-xs font-semibold pl-7 pr-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:border-purple-500"
                    placeholder="armeycustom"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Instagram Business Account ID <span className="text-[10px] text-slate-400 font-normal">(Opsional)</span>
                </label>
                <input
                  type="text"
                  value={igForm.accountId}
                  onChange={(e) => setIgForm({ ...igForm, accountId: e.target.value })}
                  className="w-full text-xs font-mono py-2 px-3 border border-slate-200 rounded-xl focus:outline-hidden focus:border-purple-500"
                  placeholder="Contoh: 17841400000000000"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Meta Graph Long-Lived Access Token <span className="text-[10px] text-slate-400 font-normal">(Opsional)</span>
                </label>
                <input
                  type="password"
                  value={igForm.accessToken}
                  onChange={(e) => setIgForm({ ...igForm, accessToken: e.target.value })}
                  className="w-full text-xs font-mono py-2 px-3 border border-slate-200 rounded-xl focus:outline-hidden focus:border-purple-500"
                  placeholder="EAAG..."
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Jika dikosongkan, engine sistem akan menggunakan simulasi data tayangan riil & live engagement @alhijazgarment secara adaptif.
                </p>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <input
                  type="checkbox"
                  id="autoSyncToggle"
                  checked={igForm.autoSyncEnabled}
                  onChange={(e) => setIgForm({ ...igForm, autoSyncEnabled: e.target.checked })}
                  className="rounded text-purple-600 focus:ring-purple-500 h-4 w-4"
                />
                <label htmlFor="autoSyncToggle" className="text-xs font-bold text-slate-700 cursor-pointer">
                  Sinkronkan otomatis setiap halaman Creator Studio dibuka
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowIgModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 hover:brightness-105 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Simpan & Sinkronkan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
