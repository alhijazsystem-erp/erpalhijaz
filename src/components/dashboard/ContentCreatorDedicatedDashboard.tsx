'use client';

import React, { useState } from 'react';
import {
  Video,
  Sparkles,
  Flame,
  Calendar,
  Clock,
  CheckCircle2,
  Share2,
  ExternalLink,
  Plus,
  Play,
  TrendingUp,
  DollarSign,
  Eye,
  Film,
  Camera,
  Layers,
  Heart,
  MessageCircle,
  Award,
  Trash2
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';

interface ContentPostItem {
  id: string;
  title: string;
  platform: 'TikTok' | 'Instagram Reels' | 'YouTube Shorts';
  status: 'DRAFT' | 'SHOOTING' | 'EDITING' | 'PUBLISHED';
  url?: string;
  views?: number;
  date: string;
  category: string;
}

const INITIAL_POSTS: ContentPostItem[] = [];

export const ContentCreatorDedicatedDashboard: React.FC = () => {
  const [posts, setPosts] = useState<ContentPostItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('armey_content_posts');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error('Error loading posts:', e);
      }
    }
    return INITIAL_POSTS;
  });

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_content_posts', JSON.stringify(posts));
      } catch (e) {
        console.error('Error saving posts:', e);
      }
    }
  }, [posts]);

  const [newTitle, setNewTitle] = useState('');
  const [newPlatform, setNewPlatform] = useState<'TikTok' | 'Instagram Reels' | 'YouTube Shorts'>('TikTok');
  const [newUrl, setNewUrl] = useState('');
  const [newCategory, setNewCategory] = useState('Behind The Scenes');

  const dailyRate = 85000;
  const workingDaysMonth = 24;
  const publishedCount = posts.filter((p) => p.status === 'PUBLISHED').length;
  const totalViews = posts.reduce((acc, p) => acc + (p.views || 0), 0);

  const handleDeletePost = (id: string, title: string) => {
    if (confirm(`Hapus postingan "${title}"?`)) {
      setPosts(prev => prev.filter(p => p.id !== id));
    }
  };

  const handleAddPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newPost: ContentPostItem = {
      id: `post-${Date.now()}`,
      title: newTitle.trim(),
      platform: newPlatform,
      status: newUrl.trim() ? 'PUBLISHED' : 'DRAFT',
      url: newUrl.trim() || undefined,
      views: newUrl.trim() ? 0 : undefined,
      date: new Date().toISOString().split('T')[0],
      category: newCategory,
    };

    setPosts([newPost, ...posts]);
    setNewTitle('');
    setNewUrl('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Banner Konten Kreator */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-rose-600 via-pink-600 to-indigo-950 p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-rose-200 text-xs font-black uppercase tracking-wider border border-white/20">
              <Film className="h-3.5 w-3.5 text-rose-300" />
              <span>Studio Kreatif Media Sosial & Branding</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Pusat Komando Konten Kreator AL HIJAZ GARMENT
            </h1>
            <p className="text-xs sm:text-sm text-rose-100 max-w-2xl font-medium">
              Rancang ide video viral konveksi, jadwalkan shooting di workshop pabrik, kelola konten harian TikTok & Reels, dan setor bukti publikasi di satu dashboard terpadu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="p-3.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 text-center min-w-[120px]">
              <span className="text-[10px] text-rose-200 uppercase font-black block">Honor Harian</span>
              <span className="text-xl font-black text-amber-300 mt-0.5 block">{formatRupiah(dailyRate)}</span>
              <span className="text-[9px] text-rose-200 block">Per Hari Kerja</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 text-center min-w-[120px]">
              <span className="text-[10px] text-rose-200 uppercase font-black block">Target Harian</span>
              <span className="text-xl font-black text-white mt-0.5 block">1 - 2 Video</span>
              <span className="text-[9px] text-rose-200 block">TikTok & Reels</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Top Metrik Kartu Konten */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Video Tayang Bulan Ini */}
        <div className="p-5 rounded-3xl border border-slate-200 bg-white hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Video Tayang Bulan Ini
            </span>
            <div className="p-2.5 rounded-2xl bg-rose-100 text-rose-700">
              <Video className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-slate-900 mt-2">
            {publishedCount} <span className="text-sm text-slate-500 font-bold">Video</span>
          </h3>
          <p className="text-[11px] text-rose-600 font-bold mt-1">
            Tersebar di TikTok & Reels
          </p>
        </div>

        {/* Total Views Organik */}
        <div className="p-5 rounded-3xl border border-slate-200 bg-white hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Total Tayangan Organik
            </span>
            <div className="p-2.5 rounded-2xl bg-purple-100 text-purple-700">
              <Eye className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-purple-950 mt-2">
            {totalViews.toLocaleString('id-ID')} <span className="text-sm text-purple-600 font-bold">Views</span>
          </h3>
          <p className="text-[11px] text-purple-700 font-medium mt-1">
            Jangkauan calon konsumen
          </p>
        </div>

        {/* Jam Upload FYP Terbaik */}
        <div className="p-5 rounded-3xl border border-slate-200 bg-white hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Jam FYP Terbaik
            </span>
            <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-700">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-xl font-black text-amber-950 mt-2">
            11:30 & 19:00
          </h3>
          <p className="text-[11px] text-amber-700 font-bold mt-1">
            Waktu istirahat & santai
          </p>
        </div>

        {/* Estimasi Gaji Bulan Ini */}
        <div className="p-5 rounded-3xl border border-emerald-200 bg-emerald-50/50 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800">
              Estimasi Honor Bulanan
            </span>
            <div className="p-2.5 rounded-2xl bg-emerald-100 text-emerald-700">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-emerald-950 mt-2">
            {formatRupiah(dailyRate * workingDaysMonth)}
          </h3>
          <p className="text-[11px] text-emerald-700 font-bold mt-1">
            24 Hari Kerja Resmi
          </p>
        </div>
      </div>

      {/* 3. Form Input Cepat Setor Konten Harian & Ide Viral */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Setor Konten */}
        <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-rose-100 text-rose-700">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Setor Konten Harian Baru</h3>
              <p className="text-[11px] text-slate-500">Catat video yang sudah diunggah untuk verifikasi KPI harian</p>
            </div>
          </div>

          <form onSubmit={handleAddPost} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-black uppercase text-slate-600 mb-1">
                Judul / Topik Video
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Proses Sablon Plastisol Kaos Hitam Komunitas Bandung"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-600 mb-1">
                  Platform
                </label>
                <select
                  value={newPlatform}
                  onChange={(e) => setNewPlatform(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-800 bg-white"
                >
                  <option value="TikTok">TikTok</option>
                  <option value="Instagram Reels">Instagram Reels</option>
                  <option value="YouTube Shorts">YouTube Shorts</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-slate-600 mb-1">
                  Kategori
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-800 bg-white"
                >
                  <option value="Behind The Scenes">Behind The Scenes</option>
                  <option value="ASMR Pabrik">ASMR Pabrik</option>
                  <option value="Portofolio Klien">Portofolio Klien</option>
                  <option value="Edukasi Tekstil">Edukasi Tekstil</option>
                  <option value="Testimoni Konsumen">Testimoni Konsumen</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-slate-600 mb-1">
                  Link Postingan (Opsional)
                </label>
                <input
                  type="url"
                  placeholder="https://tiktok.com/..."
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white font-black text-xs shadow-md shadow-rose-600/20 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Simpan & Verifikasi Konten Hari Ini</span>
            </button>
          </form>
        </div>

        {/* Ide Konten Viral Rekomendasi */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-3.5">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-amber-500" />
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Ide Konten Viral Pabrik</h4>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
              <span className="font-bold text-amber-900 block">1. Sound ASMR Mesin</span>
              <p className="text-[11px] text-amber-800">
                Sorot close-up jarum jahit overdeck dan desisan steam uap tanpa musik latar. Sangat disukai penonton TikTok.
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 space-y-1">
              <span className="font-bold text-purple-900 block">2. Uji Gesek Sablon</span>
              <p className="text-[11px] text-purple-800">
                Tarik kain sablonan hingga melar maksimal untuk membuktikan sablon plastisol AL HIJAZ tidak retak / pecah.
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 space-y-1">
              <span className="font-bold text-rose-900 block">3. Packing 200 Pcs Seragam</span>
              <p className="text-[11px] text-rose-800">
                Timelapse proses pelipatan, pemasangan hangtag, dan penyusunan ke kardus AL HIJAZ GARMENT.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Daftar Riwayat Konten yang Telah Dibuat */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-black text-slate-900">Daftar Rilisan Video & Status Tayang</h3>
        <div className="divide-y divide-slate-100">
          {posts.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <Film className="h-8 w-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-700">Belum Ada Rilisan Konten</p>
              <p className="text-[11px] text-slate-400">Data bawaan telah dibersihkan. Catat rencana atau publikasi konten video pertama Anda melalui formulir di atas.</p>
            </div>
          ) : (
            posts.map((post) => (
              <div key={post.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-xl text-xs font-black ${
                    post.platform === 'TikTok' ? 'bg-slate-900 text-white' : post.platform === 'Instagram Reels' ? 'bg-pink-600 text-white' : 'bg-red-600 text-white'
                  }`}>
                    {post.platform.split(' ')[0]}
                  </div>
                  <div>
                    <h4 className="font-black text-xs text-slate-900">{post.title}</h4>
                    <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                      <span className="font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">{post.category}</span>
                      <span>&bull; Rilis: {post.date}</span>
                      {post.views !== undefined && <span>&bull; {post.views.toLocaleString('id-ID')} Views</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${
                    post.status === 'PUBLISHED'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
                  }`}>
                    {post.status}
                  </span>

                  {post.url && (
                    <a
                      href={post.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                      title="Buka Postingan"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeletePost(post.id, post.title)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Hapus Konten"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
