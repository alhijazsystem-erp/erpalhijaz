'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Palette, 
  Sparkles, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Upload, 
  Send, 
  Plus, 
  X, 
  ExternalLink, 
  Tag, 
  User, 
  Calendar, 
  FileText, 
  Layers, 
  Search, 
  CheckSquare, 
  ArrowRight,
  Eye,
  Filter,
  Trash2,
  Copy,
  Paintbrush
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { UserRole } from '@/lib/types';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { formatRupiah } from '@/lib/utils';

export interface DesignSpecialTask {
  id: string;
  title: string;
  category: 'Promo Diskon' | 'Sosmed Feed/Story' | 'Banner Web' | 'Brosur & Flyer' | 'Katalog HD' | 'Branding & Logo';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  deadline: string;
  assignee: string; // Misal: Rapi, Desta, dll
  status: 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED';
  assetUrl?: string; // Link Drive/Figma/Cloud
  notes?: string;
  createdAt: string;
}

const DEFAULT_DESIGN_TASKS: DesignSpecialTask[] = [];

interface DesignWorkspaceViewProps {
  orders: MockOrder[];
  currentRole: UserRole;
  onViewSpk?: (order: MockOrder) => void;
  onOpenTracking?: (orderId: string) => void;
  onOpenRelay?: () => void;
}

export const DesignWorkspaceView: React.FC<DesignWorkspaceViewProps> = ({
  orders,
  currentRole,
  onViewSpk,
  onOpenTracking,
  onOpenRelay,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'spk_mockup' | 'special_tasks'>('spk_mockup');
  const [spkFilter, setSpkFilter] = useState<'all' | 'need_design' | 'waiting_acc' | 'revision' | 'approved'>('all');
  const [taskFilter, setTaskFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Custom Special Tasks State (Hanya tugas riil yang dibuat user)
  const [tasks, setTasks] = useState<DesignSpecialTask[]>(DEFAULT_DESIGN_TASKS);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('armey_design_custom_tasks');
      if (stored) {
        const parsed: DesignSpecialTask[] = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          // Bersihkan data dummy bawaan (dt-1, dt-2, dt-3, dt-4)
          const realTasks = parsed.filter(
            (t) => !['dt-1', 'dt-2', 'dt-3', 'dt-4'].includes(t.id) && !t.title?.toLowerCase().includes('flash sale 10.10')
          );
          setTasks(realTasks);
          localStorage.setItem('armey_design_custom_tasks', JSON.stringify(realTasks));
        } else {
          setTasks([]);
        }
      } else {
        setTasks([]);
      }
    } catch {
      setTasks([]);
    }
  }, []);

  // Modal Tambah Task Baru
  const [isAddTaskModalOpen, setIsAddTaskModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<DesignSpecialTask['category']>('Promo Diskon');
  const [newTaskPriority, setNewTaskPriority] = useState<DesignSpecialTask['priority']>('HIGH');
  const [newTaskDeadline, setNewTaskDeadline] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState('Rapi');
  const [newTaskAssetUrl, setNewTaskAssetUrl] = useState('');
  const [newTaskNotes, setNewTaskNotes] = useState('');

  // Simpan tasks ke localStorage saat berubah
  const saveTasks = (newTasks: DesignSpecialTask[]) => {
    setTasks(newTasks);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_design_custom_tasks', JSON.stringify(newTasks));
      } catch (err) {
        console.warn('Gagal simpan design tasks:', err);
      }
    }
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newTask: DesignSpecialTask = {
      id: `task-${Date.now()}`,
      title: newTaskTitle.trim(),
      category: newTaskCategory,
      priority: newTaskPriority,
      deadline: newTaskDeadline || new Date().toISOString().split('T')[0],
      assignee: newTaskAssignee,
      status: 'TODO',
      assetUrl: newTaskAssetUrl.trim() || undefined,
      notes: newTaskNotes.trim() || undefined,
      createdAt: new Date().toISOString().split('T')[0],
    };

    saveTasks([newTask, ...tasks]);
    setIsAddTaskModalOpen(false);
    setNewTaskTitle('');
    setNewTaskAssetUrl('');
    setNewTaskNotes('');
  };

  const handleUpdateTaskStatus = (taskId: string, newStatus: DesignSpecialTask['status']) => {
    const updated = tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t));
    saveTasks(updated);
  };

  const handleDeleteTask = (taskId: string) => {
    if (!confirm('Hapus tugas desain ini?')) return;
    const updated = tasks.filter((t) => t.id !== taskId);
    saveTasks(updated);
  };

  // SPK yang relevan dengan tim Desain
  const designOrders = useMemo(() => {
    return orders.filter((o) => {
      // Data status terupdate dari server adalah sumber utama
      let overrideStatus = o.productionStatus;
      let overrideAcc = o.spkApprovalStatus;
      let overrideDesign = o.designStatus;
      if (typeof window !== 'undefined') {
        try {
          const stored = localStorage.getItem('armey_orders_status_override');
          if (stored) {
            const map = JSON.parse(stored);
            const ov = map[o.id] || (o.spkNumber ? map[o.spkNumber] : null);
            if (ov) {
              if (ov.spkApprovalStatus && !o.spkApprovalStatus) overrideAcc = ov.spkApprovalStatus;
              if (ov.designStatus && !o.designStatus) overrideDesign = ov.designStatus;
            }
          }
        } catch {}
      }

      // Filter pencarian
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          o.spkNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.productType.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (spkFilter === 'need_design') {
        return overrideStatus === 'WAITING_DESIGN' && overrideDesign !== 'APPROVED';
      }
      if (spkFilter === 'waiting_acc') {
        return overrideAcc !== 'APPROVED' && overrideAcc !== 'REVISION_REQUESTED';
      }
      if (spkFilter === 'revision') {
        return overrideAcc === 'REVISION_REQUESTED' || overrideDesign === 'REVISION';
      }
      if (spkFilter === 'approved') {
        return overrideAcc === 'APPROVED' || overrideDesign === 'APPROVED';
      }

      return true;
    });
  }, [orders, spkFilter, searchQuery]);

  // Statistik Cepat Desain
  const stats = useMemo(() => {
    const needDesign = orders.filter((o) => o.productionStatus === 'WAITING_DESIGN').length;
    const waitingAcc = orders.filter((o) => o.spkApprovalStatus !== 'APPROVED').length;
    const revision = orders.filter(
      (o) => o.spkApprovalStatus === 'REVISION_REQUESTED' || o.designStatus === 'REVISION'
    ).length;
    const approved = orders.filter((o) => o.spkApprovalStatus === 'APPROVED').length;
    const activeTasks = tasks.filter((t) => t.status !== 'COMPLETED').length;

    return { needDesign, waitingAcc, revision, approved, activeTasks };
  }, [orders, tasks]);

  // Handler kirim WA mockup & ACC
  const handleSendMockupWA = (order: MockOrder) => {
    const trackingUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/track/${order.id}`
      : `https://alhijazgarment.com/track/${order.id}`;

    const msg = `Halo Kak *${order.customerName}*! 🎨\n\nTim Desain *AL HIJAZ GARMENT* telah selesai membuat visual pola & lembar SPK resmi untuk pesanan *${order.spkNumber}* (${order.productType} - ${order.totalQty} Pcs).\n\nSilakan periksa lembar SPK, lihat preview mockup, dan berikan persetujuan (ACC) pada link berikut:\n🔗 ${trackingUrl}\n\nSetelah Kakak setujui (ACC), pesanan akan langsung diproses ke meja potong kain (Cutting).\n\nTerima kasih! ✨\n*AL HIJAZ GARMENT Design Team*`;
    const waUrl = createWhatsAppDirectLink(order.customerPhone, msg);
    window.open(waUrl, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header Studio Desain (Al Hijaz Dark Espresso + Terracotta) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#22120B] bg-gradient-to-r from-[#3B2014] via-[#2A1810] to-[#1D0F09] p-6 rounded-3xl text-white shadow-xl border border-[#4A2B1D]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-orange-400 animate-ping" />
            <span className="text-xs font-bold uppercase tracking-wider text-orange-300">
              Workspace Kreatif &amp; Tata Kelola Visual
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight flex items-center gap-2.5">
            <Palette className="h-7 w-7 text-orange-300" />
            <span>Studio Tim Desain AL HIJAZ GARMENT</span>
          </h1>
          <p className="text-xs text-[#E3D4CB] max-w-2xl leading-relaxed">
            Pusat monitoring antrean visual mockup SPK, status persetujuan (ACC) dari konsumen, serta manajemen tugas kreatif (Desain Promo, Banner Sosmed, E-Flyer, &amp; Katalog Pakaian HD).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsAddTaskModalOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#C7603E] to-[#AA4E30] hover:from-[#AA4E30] hover:to-[#883D24] border border-white/15 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-orange-950/30 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Task Desain Baru</span>
          </button>
        </div>
      </div>

      {/* Ringkasan KPI Mini Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            Antrean Mockup SPK
          </span>
          <p className="text-xl font-black text-orange-950 mt-1">{stats.needDesign}</p>
          <span className="text-[10px] font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-md mt-1 inline-block">
            Tahap Desain
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            Menunggu ACC Konsumen
          </span>
          <p className="text-xl font-black text-amber-600 mt-1">{stats.waitingAcc}</p>
          <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md mt-1 inline-block">
            Wajib ACC
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            Catatan Revisi Klien
          </span>
          <p className="text-xl font-black text-rose-600 mt-1">{stats.revision}</p>
          <span className="text-[10px] font-bold text-rose-800 bg-rose-50 px-2 py-0.5 rounded-md mt-1 inline-block">
            Perlu Penyesuaian
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            SPK Telah Di-ACC (Fix)
          </span>
          <p className="text-xl font-black text-emerald-600 mt-1">{stats.approved}</p>
          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md mt-1 inline-block">
            Siap Meja Potong
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            Task Khusus Non-Mockup
          </span>
          <p className="text-xl font-black text-orange-600 mt-1">{stats.activeTasks}</p>
          <span className="text-[10px] font-bold text-orange-800 bg-orange-50 px-2 py-0.5 rounded-md mt-1 inline-block">
            Promo & Sosmed
          </span>
        </div>
      </div>

      {/* Tab Navigasi Sub-Modul */}
      <div className="flex border-b border-slate-200 space-x-2">
        <button
          type="button"
          onClick={() => setActiveSubTab('spk_mockup')}
          className={`pb-3 px-4 text-xs font-black transition-colors border-b-2 cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'spk_mockup'
              ? 'border-orange-600 text-orange-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>Antrean SPK & Status ACC Konsumen ({designOrders.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('special_tasks')}
          className={`pb-3 px-4 text-xs font-black transition-colors border-b-2 cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'special_tasks'
              ? 'border-orange-600 text-orange-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Sparkles className="h-4 w-4 text-orange-600" />
          <span>Papan Tugas Khusus Tim Desain (Promo, Sosmed, Brosur) ({tasks.length})</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: ANTREAN SPK & APPROVAL MOCKUP KONSUMEN                         */}
      {/* ========================================================================= */}
      {activeSubTab === 'spk_mockup' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
              <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
                <Filter className="h-3.5 w-3.5" /> Filter Status:
              </span>
              {[
                { key: 'all', label: 'Semua SPK' },
                { key: 'need_design', label: 'Tahap Desain' },
                { key: 'waiting_acc', label: 'Menunggu ACC' },
                { key: 'revision', label: 'Catatan Revisi' },
                { key: 'approved', label: 'Telah ACC (Fix)' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setSpkFilter(f.key as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    spkFilter === f.key
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari No. SPK / Konsumen..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
              />
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2 pointer-events-none" />
            </div>
          </div>

          {/* Grid Kartu SPK Desain */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {designOrders.map((order) => {
              const isApproved = order.spkApprovalStatus === 'APPROVED' || order.designStatus === 'APPROVED';
              const isRevision = order.spkApprovalStatus === 'REVISION_REQUESTED' || order.designStatus === 'REVISION';

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2.5">
                    {/* Header Kartu */}
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <div>
                        <span className="font-mono text-xs font-black text-orange-700 block">
                          {order.spkNumber}
                        </span>
                        <h3 className="text-sm font-black text-slate-900 truncate max-w-[200px]">
                          {order.customerName}
                        </h3>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-black border ${
                          isApproved
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : isRevision
                            ? 'bg-rose-50 text-rose-700 border-rose-300 animate-pulse'
                            : 'bg-amber-50 text-amber-700 border-amber-300'
                        }`}
                      >
                        {isApproved ? '✓ ACC FIX' : isRevision ? '⚠️ REVISI' : '⏳ MENUNGGU ACC'}
                      </span>
                    </div>

                    {/* Rincian Produk */}
                    <div className="text-xs space-y-1 text-slate-600">
                      <div className="flex justify-between">
                        <span>Produk:</span>
                        <b className="text-slate-900">{order.productType} ({order.totalQty} Pcs)</b>
                      </div>
                      <div className="flex justify-between">
                        <span>Bahan & Warna:</span>
                        <span className="font-medium text-slate-800">{order.fabricType} ({order.fabricColor})</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Aplikasi:</span>
                        <span className="font-bold text-orange-700">{order.applicationType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Target Deadline:</span>
                        <b className="text-amber-700 font-mono">{order.deadline}</b>
                      </div>
                    </div>

                    {/* Thumbnail Mockup Preview (Clean White / Checkerboard, Proporsional Scaling) */}
                    <div className="relative h-56 rounded-2xl overflow-hidden bg-white border border-slate-200/90 shadow-xs flex items-center justify-center group transition-all duration-200 hover:border-orange-300">
                      {/* Subtle checkerboard pattern for PNG alpha transparency */}
                      <div 
                        className="absolute inset-0 opacity-40 pointer-events-none"
                        style={{
                          backgroundImage: 'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)',
                          backgroundSize: '16px 16px',
                          backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px'
                        }}
                      />
                      {order.mockupUrl ? (
                        <>
                          <img
                            src={order.mockupUrl}
                            alt={`Mockup ${order.productType}`}
                            className="relative z-10 max-h-full max-w-full w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute bottom-2 left-2 z-20 rounded-md bg-[#2A1810]/85 backdrop-blur-xs text-white text-[10px] font-mono font-bold px-2 py-0.5 shadow-xs">
                            Mockup Visual
                          </span>
                        </>
                      ) : (
                        <div className="relative z-10 text-center p-4 text-slate-400">
                          <Paintbrush className="h-8 w-8 mx-auto mb-1.5 text-slate-400" />
                          <span className="text-xs block font-semibold text-slate-500">Menunggu Upload Mockup</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">Pilih pesanan untuk melampirkan mockup visual</span>
                        </div>
                      )}
                    </div>

                    {/* Catatan Revisi jika ada */}
                    {order.spkRevisionNotes && (
                      <div className="rounded-xl bg-rose-50 border border-rose-200 p-2 text-[11px] text-rose-900">
                        <b>Catatan Revisi Klien:</b> &ldquo;{order.spkRevisionNotes}&rdquo;
                      </div>
                    )}
                  </div>

                  {/* Tombol Aksi */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
                    {['owner', 'admin', 'marketing'].includes(currentRole) ? (
                      <button
                        type="button"
                        onClick={() => handleSendMockupWA(order)}
                        className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2 text-xs font-bold shadow-xs transition-colors cursor-pointer active:scale-95"
                        title="Kirim link preview mockup & tombol ACC ke nomor WhatsApp klien"
                      >
                        <Send className="h-3 w-3" />
                        <span>Kirim WA</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const trackingUrl = typeof window !== 'undefined' ? `${window.location.origin}/track/${order.id}` : '';
                          navigator.clipboard.writeText(trackingUrl);
                          alert('Tautan live preview & ACC berhasil disalin! Silakan teruskan ke Marketing atau Admin untuk dikirim ke konsumen.');
                        }}
                        className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 text-xs font-bold shadow-xs transition-colors cursor-pointer"
                        title="Salin tautan preview mockup untuk Admin / Marketing"
                      >
                        <Copy className="h-3 w-3 text-slate-600" />
                        <span>Salin Link ACC</span>
                      </button>
                    )}

                    <a
                      href={`/track/${order.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                      title="Lihat halaman pelacakan live konsumen"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    {onViewSpk && (
                      <button
                        type="button"
                        onClick={() => onViewSpk(order)}
                        className="px-2.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold transition-colors cursor-pointer"
                        title="Buka dokumen SPK A4 resmi"
                      >
                        <FileText className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {designOrders.length === 0 && (
            <div className="p-12 text-center rounded-3xl border border-dashed border-slate-300 bg-white space-y-2">
              <Palette className="h-10 w-10 text-slate-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">Tidak ada SPK dalam filter ini</h3>
              <p className="text-xs text-slate-500">Silakan ubah filter status atau kata kunci pencarian.</p>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: PAPAN TUGAS KHUSUS TIM DESAIN (NON-MOCKUP)                     */}
      {/* ========================================================================= */}
      {activeSubTab === 'special_tasks' && (
        <div className="space-y-4">
          {/* Filter Task Kategori */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-slate-500 mr-1">Kategori Task:</span>
              {[
                'all',
                'Promo Diskon',
                'Sosmed Feed/Story',
                'Banner Web',
                'Brosur & Flyer',
                'Katalog HD',
                'Branding & Logo',
              ].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTaskFilter(cat)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    taskFilter === cat
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {cat === 'all' ? 'Semua Kategori' : cat}
                </button>
              ))}
            </div>

            <span className="text-xs font-bold text-orange-700 bg-orange-50 px-3 py-1 rounded-full border border-orange-200">
              {tasks.length} Total Task Desain
            </span>
          </div>

          {/* Kanban / Card List Task Khusus */}
          {tasks.filter((t) => (taskFilter === 'all' ? true : t.category === taskFilter)).length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-orange-200/80 bg-orange-50/20 p-10 text-center space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-700 shadow-xs">
                <Palette className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black text-slate-800">
                  Papan Tugas Khusus Bersih &amp; Siap
                </h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Tidak ada tugas khusus aktif (semua data dummy bawaan telah dibersihkan). Klik <b>[+ Buat Tugas Baru]</b> untuk membuat penugasan kerja riil (promo, media sosial, atau brosur).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddTaskModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-700 hover:bg-orange-800 text-white px-4 py-2 text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-all"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Buat Tugas Khusus Pertama</span>
              </button>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tasks
              .filter((t) => (taskFilter === 'all' ? true : t.category === taskFilter))
              .map((task) => {
                const isDone = task.status === 'COMPLETED';

                return (
                  <div
                    key={task.id}
                    className={`rounded-2xl border p-4.5 bg-white shadow-sm flex flex-col justify-between space-y-3 transition-all ${
                      isDone
                        ? 'border-emerald-200 bg-emerald-50/20 opacity-80'
                        : task.priority === 'URGENT'
                        ? 'border-rose-300 ring-1 ring-rose-300'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-bold text-orange-800 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-md">
                          {task.category}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                              task.priority === 'URGENT'
                                ? 'bg-rose-600 text-white animate-pulse'
                                : task.priority === 'HIGH'
                                ? 'bg-amber-500 text-slate-950 font-bold'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {task.priority}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Hapus Task"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4
                        className={`text-sm font-black text-slate-900 leading-snug ${
                          isDone ? 'line-through text-slate-500' : ''
                        }`}
                      >
                        {task.title}
                      </h4>

                      {task.notes && (
                        <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          {task.notes}
                        </p>
                      )}

                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                        <span className="flex items-center gap-1 font-medium">
                          <User className="h-3 w-3 text-orange-600" />
                          <span>PIC: <b>{task.assignee}</b></span>
                        </span>
                        <span className="flex items-center gap-1 font-mono">
                          <Calendar className="h-3 w-3 text-amber-600" />
                          <span>Deadline: <b>{task.deadline}</b></span>
                        </span>
                      </div>

                      {task.assetUrl && (
                        <div className="pt-1">
                          <a
                            href={task.assetUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:underline bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>Buka Folder Aset / Link Desain</span>
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Status Changer */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Status:</span>
                      <select
                        value={task.status}
                        onChange={(e) => handleUpdateTaskStatus(task.id, e.target.value as any)}
                        className={`text-xs font-black rounded-xl px-2.5 py-1 border focus:outline-none cursor-pointer ${
                          task.status === 'COMPLETED'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : task.status === 'IN_PROGRESS'
                            ? 'bg-orange-600 text-white border-orange-600'
                            : task.status === 'REVIEW'
                            ? 'bg-amber-500 text-slate-950 border-amber-500'
                            : 'bg-slate-100 text-slate-800 border-slate-300'
                        }`}
                      >
                        <option value="TODO">To Do (Antrean)</option>
                        <option value="IN_PROGRESS">In Progress (Dikerjakan)</option>
                        <option value="REVIEW">Review (Pengecekan)</option>
                        <option value="COMPLETED">Selesai (Done ✓)</option>
                      </select>
                    </div>
                  </div>
                );
              })}
          </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL FORM TAMBAH TASK KHUSUS TIM DESAIN                                */}
      {/* ========================================================================= */}
      {isAddTaskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                  <Palette className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900">
                  Buat Tugas Desain Baru (Non-Mockup)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddTaskModalOpen(false)}
                className="p-1 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Judul Tugas Desain *</label>
                <input
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Contoh: Desain Banner Promo Flash Sale Gajian Kaos Sablon"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Kategori Task</label>
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-orange-600 focus:outline-none"
                  >
                    <option value="Promo Diskon">Promo Diskon</option>
                    <option value="Sosmed Feed/Story">Sosmed Feed/Story</option>
                    <option value="Banner Web">Banner Web</option>
                    <option value="Brosur & Flyer">Brosur & Flyer</option>
                    <option value="Katalog HD">Katalog HD</option>
                    <option value="Branding & Logo">Branding & Logo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Tingkat Prioritas</label>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-orange-600 focus:outline-none"
                  >
                    <option value="LOW">Low (Santai)</option>
                    <option value="MEDIUM">Medium (Normal)</option>
                    <option value="HIGH">High (Penting)</option>
                    <option value="URGENT">Urgent (Segera!)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Target Deadline</label>
                  <input
                    type="date"
                    value={newTaskDeadline}
                    onChange={(e) => setNewTaskDeadline(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-orange-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">PIC Desainer</label>
                  <input
                    type="text"
                    value={newTaskAssignee}
                    onChange={(e) => setNewTaskAssignee(e.target.value)}
                    placeholder="Contoh: Rapi"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-orange-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Link File / Folder Aset (Figma / Drive / Cloud)</label>
                <input
                  type="url"
                  value={newTaskAssetUrl}
                  onChange={(e) => setNewTaskAssetUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 font-mono text-[11px] focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Catatan & Arahan Desain</label>
                <textarea
                  rows={3}
                  value={newTaskNotes}
                  onChange={(e) => setNewTaskNotes(e.target.value)}
                  placeholder="Tuliskan brief ukuran, warna dominan, teks promo, atau referensi desain..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddTaskModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-black text-xs px-5 py-2 shadow-md shadow-orange-600/20 cursor-pointer active:scale-95 transition-all"
                >
                  Simpan Task Desain
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
