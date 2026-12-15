'use client';

import React, { useState, useEffect } from 'react';
import { 
  Target, 
  Compass, 
  Flag, 
  Sparkles, 
  Edit3, 
  Save, 
  RotateCcw, 
  CheckCircle2, 
  Heart, 
  ShieldCheck, 
  Zap, 
  TrendingUp, 
  Award, 
  Volume2, 
  VolumeX,
  Building2,
  Users,
  User,
  Calendar
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { speakAiVoice, stopAiVoice, isAiVoiceMuted } from '@/lib/aiVoice';

interface CompanyVisionMissionViewProps {
  currentRole: UserRole;
}

interface VisionMissionData {
  tagline: string;
  vision: string;
  missions: string[];
  coreValues: { letter: string; word: string; description: string }[];
  milestones: { year: string; title: string; desc: string }[];
  ceoMessage: string;
  lastUpdated: string;
}

const DEFAULT_DATA: VisionMissionData = {
  tagline: 'Membangun Ekosistem Konveksi & Garment Custom Modern Nomor 1 di Indonesia',
  vision: 'Menjadi Perusahaan Konveksi, Garment, dan Manufaktur Pakaian Custom Terbesar, Terpercaya, dan Paling Modern Berbasis Teknologi di Indonesia dengan Standar Kualitas Internasional serta Memberikan Keberkahan Nyata bagi Karyawan, Mitra, dan Umat.',
  missions: [
    'Memberikan pelayanan tercepat, ramah, dan solutif dengan garansi mutu 100% bebas cacat bagi setiap konsumen setia.',
    'Menerapkan otomasi teknologi manufaktur modern, smart ERP, mesin bordir & sablon digital presisi tinggi untuk memimpin industri apparel nasional.',
    'Membangun budaya kerja kekeluargaan yang disiplin, religius, berintegritas tinggi, dan menjamin kesejahteraan lahir batin seluruh tim AL HIJAZ.',
    'Mewujudkan efisiensi rantai pasok zero-waste, ketepatan waktu pengiriman tanpa kompromi, dan harga yang kompetitif bagi seluruh lapisan masyarakat.',
    'Menjadikan setiap helai pakaian sebagai sarana ibadah dan keberkahan dengan komitmen sedekah rutin, Jumat Berkah, dan kepedulian lingkungan hidup.',
  ],
  coreValues: [
    {
      letter: 'H',
      word: 'Handal & Rapi',
      description: 'Cepat tanggap melayani konsumen dan menghasilkan kualitas jahitan, sablon, serta bordir yang super rapi tanpa cela.',
    },
    {
      letter: 'I',
      word: 'Inovatif & Modern',
      description: 'Terbuka terhadap perkembangan teknologi digital, mesin modern, desain tren terkini, dan otomasi alur kerja estafet.',
    },
    {
      letter: 'J',
      word: 'Jujur & Amanah',
      description: 'Menjaga kepercayaan konsumen, keakuratan timbangan kain, spesifikasi bahan, dan integritas transaksi keuangan.',
    },
    {
      letter: 'A',
      word: 'Akurat & Tepat Waktu',
      description: 'Menghargai waktu konsumen dengan menyelesaikan pesanan sebelum deadline serta meminimalkan sisa limbah bahan produksi.',
    },
    {
      letter: 'Z',
      word: 'Zuhud & Berkah',
      description: 'Bekerja dengan niat tulus beribadah, saling mendoakan kesuksesan bersama, dan berbagi keberkahan rezeki.',
    },
  ],
  milestones: [
    { year: '2026', title: 'Smart Workshop & Dominasi Regional', desc: 'Implementasi Full ERP AI, pembukaan kapasitas 25.000 pcs/bulan, dan ekspansi cabang Jabodetabek.' },
    { year: '2027', title: 'Ekspansi Multi-Cabang Nasional', desc: 'Peresmian Hub Distribusi & Workshop Satelit di Surabaya, Yogyakarta, dan integrasi kemitraan CMT Jawa Tengah.' },
    { year: '2028', title: 'Lini Bahan Kain Mandiri & Automated Laser', desc: 'Penyediaan kain rajut mandiri, mesin potong laser otomatis 4 ply, dan sertifikasi ISO mutu pakaian.' },
    { year: '2029', title: 'Tender Korporasi BUMN & Ekspor Asia Tenggara', desc: 'Menjadi mitra pengadaan seragam instansi BUMN skala nasional dan mulai penetrasi pasar seragam regional.' },
    { year: '2030', title: 'Pabrik Garment Terpadu Ramah Lingkungan', desc: 'Kawasan industri konveksi hijau mandiri dengan fasilitas asrama karyawan dan kesejahteraan paripurna.' },
  ],
  ceoMessage: 'Perusahaan ini dibangun bukan sekadar untuk mencari laba, melainkan wadah perjuangan kita bersama untuk membanggakan keluarga, memajukan industri sandang Indonesia, dan menebar kebaikan. Setiap helai benang yang Anda jahit, setiap desain yang Anda ciptakan, dan setiap pesanan yang Anda kemas adalah bukti kehebatan tangan-tangan berkah tim AL HIJAZ.',
  lastUpdated: 'Desember 2026',
};

export const CompanyVisionMissionView: React.FC<CompanyVisionMissionViewProps> = ({ currentRole }) => {
  const [data, setData] = useState<VisionMissionData>(DEFAULT_DATA);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editedData, setEditedData] = useState<VisionMissionData>(DEFAULT_DATA);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const isCeo = currentRole === 'owner';

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('alhijaz_company_vision_mission_v2');
        if (stored) {
          const parsed = JSON.parse(stored);
          setData(parsed);
          setEditedData(parsed);
        }
      } catch (e) {
        console.error('Error loading vision mission:', e);
      }
    }
  }, []);

  const handleSave = () => {
    const updated = {
      ...editedData,
      lastUpdated: new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
    };
    setData(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('alhijaz_company_vision_mission_v2', JSON.stringify(updated));
    }
    setIsEditing(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleResetDefault = () => {
    if (confirm('Apakah Anda yakin ingin mengembalikan Visi Misi ke teks standar perusahaan?')) {
      setData(DEFAULT_DATA);
      setEditedData(DEFAULT_DATA);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('alhijaz_company_vision_mission_v2');
      }
      setIsEditing(false);
    }
  };

  const handleSpeakVision = () => {
    if (isSpeaking) {
      stopAiVoice();
      setIsSpeaking(false);
      return;
    }

    const speechText = `Visi Perusahaan AL HIJAZ GARMENT. ${data.vision}. Misi utama kami: ${data.missions.slice(0, 3).join('. ')}. Nilai Inti AL HIJAZ: Handal, Inovatif, Jujur, Akurat, dan Berkah. Pesan dari Pak CEO: ${data.ceoMessage}`;
    
    setIsSpeaking(true);
    speakAiVoice(speechText, {
      playChime: true,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-indigo-950 to-armey-950 p-6 md:p-8 text-white shadow-xl border border-indigo-900/50">
        <div className="absolute right-0 top-0 -mt-10 -mr-10 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 bottom-0 h-48 w-48 rounded-full bg-indigo-500/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 border border-amber-400/30 px-3.5 py-1 text-amber-300 text-xs font-black tracking-wider uppercase">
              <Compass className="h-3.5 w-3.5 text-amber-400 animate-spin" style={{ animationDuration: '10s' }} />
              <span>Arah & Kompas Strategis AL HIJAZ GARMENT</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white">
              Visi, Misi & Falsafah Budaya Perusahaan
            </h1>
            <p className="text-xs md:text-sm text-slate-300 font-medium leading-relaxed">
              Panduan arah ke mana AL HIJAZ akan dibawa melangkah. Menjadi pedoman bagi seluruh karyawan dari seluruh divisi (Cutting, Sablon, Bordir, Sewing, QC, Marketing, HRD, dan Keuangan) untuk bergerak satu irama, satu hati, dan satu tujuan mulia.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSpeakVision}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shadow-md cursor-pointer active:scale-95 ${
                isSpeaking
                  ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-300 animate-pulse'
                  : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
              }`}
            >
              {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-amber-400" />}
              <span>{isSpeaking ? 'Hentikan Audio' : 'Dengarkan Visi'}</span>
            </button>

            {isCeo && !isEditing && (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/25 transition-all cursor-pointer active:scale-95"
              >
                <Edit3 className="h-4 w-4" />
                <span>Edit Visi Misi (CEO)</span>
              </button>
            )}

            {isCeo && isEditing && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 transition-all cursor-pointer active:scale-95"
                >
                  <Save className="h-4 w-4" />
                  <span>Simpan Perubahan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="p-2.5 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold transition-all cursor-pointer"
                  title="Reset ke Default"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {savedSuccess && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Perubahan Visi & Misi berhasil disimpan dan otomatis terupdate untuk seluruh karyawan perusahaan!</span>
          </div>
        )}
      </div>

      {/* 1. VISI UTAMA PERUSAHAAN */}
      <div className="rounded-3xl border border-amber-200/90 bg-gradient-to-br from-amber-50/70 via-white to-orange-50/40 p-6 md:p-8 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/30">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-800">
                Puncak Impian Bersama
              </span>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                VISI BESAR AL HIJAZ (2026 - 2030)
              </h2>
            </div>
          </div>
          <span className="text-[11px] font-bold text-amber-900 bg-amber-100/90 px-3 py-1 rounded-full border border-amber-300">
            Target Kelas Nasional
          </span>
        </div>

        {isEditing ? (
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-700">Teks Pernyataan Visi:</label>
            <textarea
              rows={4}
              value={editedData.vision}
              onChange={(e) => setEditedData({ ...editedData, vision: e.target.value })}
              className="w-full rounded-2xl border border-amber-300 p-4 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-inner"
            />
          </div>
        ) : (
          <div className="relative rounded-2xl bg-white/90 border border-amber-200/60 p-6 shadow-xs">
            <div className="text-3xl text-amber-400 font-serif leading-none select-none mb-1">&ldquo;</div>
            <p className="text-base md:text-lg font-black text-slate-900 leading-relaxed text-center px-4 italic">
              {data.vision}
            </p>
            <div className="text-3xl text-amber-400 font-serif leading-none select-none text-right mt-1">&rdquo;</div>
          </div>
        )}
      </div>

      {/* 2. LIMA PILAR MISI STRATEGIS */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600 text-white font-black shadow-md shadow-indigo-600/30">
              <Flag className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-700">
                Langkah Nyata Eksekusi Harian
              </span>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                5 MISI STRATEGIS AL HIJAZ
              </h2>
            </div>
          </div>
          <span className="text-[11px] font-bold text-indigo-800 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
            5 Pilar Operasional
          </span>
        </div>

        {isEditing ? (
          <div className="space-y-3">
            {editedData.missions.map((m, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white font-black text-xs">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={m}
                  onChange={(e) => {
                    const next = [...editedData.missions];
                    next[idx] = e.target.value;
                    setEditedData({ ...editedData, missions: next });
                  }}
                  className="flex-1 rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.missions.map((mission, index) => (
              <div
                key={index}
                className="group relative rounded-2xl border border-slate-100 bg-gradient-to-br from-slate-50/70 to-white p-4 hover:border-indigo-300 hover:shadow-md transition-all flex items-start gap-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white font-black text-sm shadow-sm group-hover:scale-110 transition-transform">
                  {index + 1}
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight">
                    Misi Pilar {index + 1}
                  </h4>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">
                    {mission}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. CORE VALUES: H.I.J.A.Z */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white font-black shadow-md shadow-emerald-600/30">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700">
                Nilai Inti & Karakter Tim
              </span>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                NILAI-NILAI UTAMA (CORE VALUES): H.I.J.A.Z
              </h2>
            </div>
          </div>
          <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            DNA Insan AL HIJAZ
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {data.coreValues.map((cv, idx) => {
            const colors = [
              'from-amber-500 to-orange-600 border-amber-200 bg-amber-50/50',
              'from-blue-600 to-indigo-700 border-blue-200 bg-blue-50/50',
              'from-purple-600 to-pink-600 border-purple-200 bg-purple-50/50',
              'from-teal-600 to-emerald-700 border-teal-200 bg-teal-50/50',
              'from-emerald-600 to-green-700 border-emerald-200 bg-emerald-50/50',
            ][idx % 5];

            return (
              <div
                key={idx}
                className={`rounded-2xl border p-4 flex flex-col justify-between space-y-3 transition-transform hover:-translate-y-1 shadow-xs ${colors.split(' ')[2]} ${colors.split(' ')[3]}`}
              >
                <div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${colors.split(' ')[0]} ${colors.split(' ')[1]} text-white font-black text-xl shadow-md mb-2`}>
                    {cv.letter}
                  </div>
                  <h3 className="text-sm font-black text-slate-900 tracking-tight">
                    {cv.word}
                  </h3>
                </div>
                <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                  {cv.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. ROADMAP STRATEGIS 5 TAHUN (2026 - 2030) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-600 text-white font-black shadow-md shadow-sky-600/30">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-sky-700">
                Peta Jalan Pertumbuhan
              </span>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                ROADMAP TAHAPAN TARGET PERUSAHAAN (2026 - 2030)
              </h2>
            </div>
          </div>
          <span className="text-[11px] font-bold text-sky-800 bg-sky-50 px-3 py-1 rounded-full border border-sky-200">
            5 Tahun Bertumbuh
          </span>
        </div>

        <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-indigo-600 before:via-sky-400 before:to-emerald-500">
          {data.milestones.map((m, idx) => (
            <div key={idx} className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-white hover:border-sky-300 hover:shadow-xs transition-all">
              <div className="absolute -left-[27px] top-5 flex h-5 w-5 items-center justify-center rounded-full bg-white ring-4 ring-sky-500 text-sky-600">
                <span className="h-2 w-2 rounded-full bg-sky-600" />
              </div>
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-sky-600 text-white text-[10px] font-black px-2 py-0.5">
                    Tahun {m.year}
                  </span>
                  <h4 className="text-xs font-black text-slate-900">
                    {m.title}
                  </h4>
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  {m.desc}
                </p>
              </div>
              <span className="text-[10px] font-bold text-slate-400 shrink-0 self-start sm:self-center">
                Target Fase {idx + 1}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 5. PESAN HANGAT DARI CEO / FOUNDER */}
      <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-900 via-slate-950 to-indigo-950 p-6 md:p-8 text-white shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/20">
              <User className="h-6 w-6 text-slate-950" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                Pesan Khusus Pak CEO untuk Seluruh Keluarga Besar AL HIJAZ
              </h3>
              <p className="text-xs text-amber-300 font-medium">
                Founder & Direktur Utama AL HIJAZ GARMENT
              </p>
            </div>
          </div>
          <span className="rounded-full bg-white/10 border border-white/20 text-white text-[10px] font-bold px-3 py-1">
            Motivasi Bersama
          </span>
        </div>

        {isEditing ? (
          <div className="space-y-2">
            <label className="block text-xs font-bold text-indigo-200">Edit Pesan CEO:</label>
            <textarea
              rows={3}
              value={editedData.ceoMessage}
              onChange={(e) => setEditedData({ ...editedData, ceoMessage: e.target.value })}
              className="w-full rounded-2xl border border-indigo-400 bg-slate-900/80 p-4 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        ) : (
          <p className="text-xs md:text-sm text-slate-200 font-medium leading-relaxed italic bg-white/5 border border-white/10 p-5 rounded-2xl">
            &ldquo;{data.ceoMessage}&rdquo;
          </p>
        )}

        <div className="flex items-center justify-between text-[11px] text-indigo-300 pt-2 border-t border-white/10">
          <span>Tetap Kompak, Bekerja Cerdas, dan Selalu Jaga Kualitas</span>
          <span>Diperbarui: {data.lastUpdated}</span>
        </div>
      </div>
    </div>
  );
};
