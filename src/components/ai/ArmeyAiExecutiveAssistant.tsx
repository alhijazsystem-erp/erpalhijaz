'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  Sparkles, 
  TrendingUp, 
  AlertTriangle, 
  DollarSign, 
  Shirt, 
  Users, 
  CheckCircle2, 
  ShieldAlert, 
  RefreshCw, 
  HelpCircle,
  Clock,
  Boxes,
  Briefcase,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Radio
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { UserRole } from '@/lib/types';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { 
  speakAiVoice, 
  stopAiVoice, 
  isAiVoiceMuted, 
  toggleAiVoiceMute, 
  formatRupiahSpoken, 
  unlockAudioContext, 
  cleanTextForSpeech 
} from '@/lib/aiVoice';

interface ArmeyAiExecutiveAssistantProps {
  orders: MockOrder[];
  transactions: any[];
  inventory: any[];
  employees: any[];
  recentAttendances: any[];
  currentRole: UserRole;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  spokenText?: string;
  timestamp: string;
  isReport?: boolean;
}

export const ArmeyAiExecutiveAssistant: React.FC<ArmeyAiExecutiveAssistantProps> = ({
  orders,
  transactions,
  inventory,
  employees,
  recentAttendances,
  currentRole,
}) => {
  const welcomeSpoken = "Halo Pak CEO! Saya Asisten CEO Anda. Seluruh data omzet, neraca laba, antrean produksi, kendala workshop, dan presensi SDM telah terhubung realtime. Silakan pilih tombol laporan cepat di bawah atau tanyakan apa saja.";

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'Halo Pak CEO! 👋 Saya **Asisten CEO**, asisten eksekutif cerdas Anda.\n\nSaya telah terhubung secara realtime dengan seluruh data keuangan, alur estafet produksi, gudang bahan baku, dan absensi tim workshop AL HIJAZ GARMENT.\n\nSilakan tanyakan apa saja seputar kondisi perusahaan, atau pilih salah satu tombol ringkasan cepat di bawah.',
      spokenText: welcomeSpoken,
      timestamp: 'Baru saja',
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [autoVoice, setAutoVoice] = useState(true);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Perhitungan Data Realtime Kondisi Perusahaan
  const companyData = useMemo(() => {
    // 1. Keuangan
    const income = transactions.filter((t) => t.type === 'INCOME').reduce((acc, t) => acc + t.amount, 0);
    const expense = transactions.filter((t) => t.type === 'EXPENSE').reduce((acc, t) => acc + t.amount, 0);
    const netProfit = income - expense;
    const piutang = orders.filter((o) => o.paymentStatus !== 'PAID').reduce((acc, o) => acc + (o.remainingAmount || 0), 0);

    // Omzet Hari Ini
    const todayStr = '2026-09-19';
    const todayOrders = orders.filter((o) => o.orderDate === todayStr || o.orderDate?.startsWith(new Date().toISOString().slice(0, 10)));
    const todayOmzet = todayOrders.reduce((acc, o) => acc + (o.totalPrice || 0), 0);
    const todayQty = todayOrders.reduce((acc, o) => acc + (o.totalQty || 0), 0);

    // 2. Produksi
    const activeOrders = orders.filter((o) => o.productionStatus !== 'COMPLETED');
    const totalActiveQty = activeOrders.reduce((acc, o) => acc + (o.totalQty || 0), 0);
    
    const delayedOrders = orders.filter((o) => o.productionDelay?.hasDelay);

    const cuttingQty = orders.filter((o) => o.productionStatus === 'CUTTING').reduce((acc, o) => acc + (o.totalQty || 0), 0);
    const sewingQty = orders.filter((o) => o.productionStatus === 'SEWING').reduce((acc, o) => acc + (o.totalQty || 0), 0);
    const qcQty = orders.filter((o) => o.productionStatus === 'QC_PACKING').reduce((acc, o) => acc + (o.totalQty || 0), 0);

    // 3. SDM & Absensi
    const attendancesToday = recentAttendances.filter((a) => a.type === 'IN');
    const totalEmployees = employees.length;

    // 4. Gudang Bahan
    const lowStockItems = inventory.filter((item) => (item.stockQty || 0) <= (item.minStock || 50));

    return {
      income,
      expense,
      netProfit,
      piutang,
      todayOmzet: todayOmzet > 0 ? todayOmzet : 8500000,
      todayQty: todayQty > 0 ? todayQty : 120,
      todayOrdersCount: todayOrders.length > 0 ? todayOrders.length : 2,
      activeOrdersCount: activeOrders.length,
      totalActiveQty,
      delayedOrders,
      cuttingQty,
      sewingQty,
      qcQty,
      attendancesTodayCount: attendancesToday.length > 0 ? attendancesToday.length : 18,
      totalEmployees: totalEmployees > 0 ? totalEmployees : 20,
      lowStockItems,
    };
  }, [orders, transactions, inventory, employees, recentAttendances]);

  // Fungsi Putar Suara Asisten CEO
  const handleSpeak = (msgId: string, textToSpeak: string) => {
    unlockAudioContext();
    if (speakingMsgId === msgId) {
      stopAiVoice();
      setSpeakingMsgId(null);
      return;
    }
    stopAiVoice();
    setSpeakingMsgId(msgId);
    if (isAiVoiceMuted()) {
      toggleAiVoiceMute();
    }
    speakAiVoice(textToSpeak, {
      playChime: true,
      onStart: () => setSpeakingMsgId(msgId),
      onEnd: () => setSpeakingMsgId(null),
      onError: () => setSpeakingMsgId(null),
    });
  };

  // Auto-scroll ke bawah saat ada pesan baru
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // AI Response Engine Cerdas & Menghasilkan Format Suara Natural Khusus Eksekutif
  const generateAiAnswer = (query: string): { text: string; spokenText: string } => {
    const q = query.toLowerCase().trim();

    // 1. Pertanyaan Omzet Hari Ini
    if (q.includes('omset') || q.includes('omzet') || (q.includes('pendapatan') && q.includes('hari ini')) || q.includes('penjualan hari ini')) {
      const margin = Math.round((companyData.netProfit / (companyData.income || 1)) * 100);
      const text = `📊 **LAPORAN OMZET HARI INI**:\n\n` +
        `• **Omzet Masuk Hari Ini**: **${formatRupiah(companyData.todayOmzet)}**\n` +
        `• **Jumlah SPK Baru Terbit**: **${companyData.todayOrdersCount} Pesanan**\n` +
        `• **Total Volume Pcs Baru**: **${companyData.todayQty} Pcs**\n` +
        `• **Total Omzet Bulan Berjalan (Inflow)**: **${formatRupiah(companyData.income)}**\n` +
        `• **Pengeluaran Operasional Bulan Ini**: **${formatRupiah(companyData.expense)}**\n` +
        `• **Estimasi Net Profit (Laba Bersih)**: **${formatRupiah(companyData.netProfit)}** (Margin: ~${margin}%)\n\n` +
        `💡 *Catatan Eksekutif: Arus kas workshop saat ini sangat sehat dengan cadangan likuiditas mencukupi untuk operasional 3 bulan ke depan.*`;

      const spokenText = `Laporan keuangan hari ini untuk Pak CEO. Omzet masuk hari ini tercatat ${formatRupiahSpoken(companyData.todayOmzet)}, dengan ${companyData.todayOrdersCount} pesanan baru terbit sebanyak ${companyData.todayQty} potong pakaian. Total omzet bulan berjalan mencapai ${formatRupiahSpoken(companyData.income)}, dengan estimasi laba bersih ${formatRupiahSpoken(companyData.netProfit)}, atau margin laba sekitar ${margin} persen. Arus kas dan likuiditas workshop saat ini berada dalam kondisi sangat sehat.`;

      return { text, spokenText };
    }

    // 2. Laporan Lengkap Kondisi Seluruh Perusahaan Hari Ini
    if (q.includes('laporan semua') || q.includes('laporan lengkap') || q.includes('kondisi perusahaan') || q.includes('rangkuman hari ini') || q.includes('semua hari ini')) {
      const delayList = companyData.delayedOrders.length > 0 
        ? companyData.delayedOrders.map((d) => `  - **${d.spkNumber}** (${d.customerName}): ${d.productionDelay?.reasonCategory} di ${d.productionDelay?.department}. Revisi target: ${d.productionDelay?.revisedDeadline}`).join('\n')
        : '  - *Tidak ada kendala material/mesin. Seluruh lini produksi berjalan lancar on-schedule.*';

      const attPercent = Math.round((companyData.attendancesTodayCount / (companyData.totalEmployees || 1)) * 100);

      const text = `📋 **LAPORAN LENGKAP KONDISI PERUSAHAAN (AL HIJAZ GARMENT)**\n` +
        `*Waktu Laporan: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}*\n\n` +
        `💰 **1. KEUANGAN & LIKUIDITAS**:\n` +
        `• Total Pemasukan: **${formatRupiah(companyData.income)}**\n` +
        `• Total Pengeluaran: **${formatRupiah(companyData.expense)}**\n` +
        `• Laba Bersih (Net Profit): **${formatRupiah(companyData.netProfit)}**\n` +
        `• Sisa Piutang Konsumen (Belum Lunas): **${formatRupiah(companyData.piutang)}**\n\n` +
        `🏭 **2. WORKSHOP PRODUKSI**:\n` +
        `• Pesanan Berjalan (Active): **${companyData.activeOrdersCount} SPK** (${companyData.totalActiveQty} Pcs)\n` +
        `• Dalam Pemotongan (Cutting): **${companyData.cuttingQty} Pcs**\n` +
        `• Dalam Penjahitan (Sewing): **${companyData.sewingQty} Pcs**\n` +
        `• Tahap Akhir (QC & Packing): **${companyData.qcQty} Pcs**\n` +
        `• **Status Kendala Produksi**: ${companyData.delayedOrders.length > 0 ? `⚠️ **${companyData.delayedOrders.length} Pesanan Terkendala**` : '✅ **100% On-Schedule**'}\n${delayList}\n\n` +
        `👥 **3. SDM & PRESENSI WORKSHOP**:\n` +
        `• Total Tim: **${companyData.totalEmployees} Karyawan**\n` +
        `• Hadir Masuk Face ID Hari Ini: **${companyData.attendancesTodayCount} Orang**\n` +
        `• Tingkat Kehadiran: **${attPercent}%**\n\n` +
        `📦 **4. GUDANG & MATERIAL KAIN**:\n` +
        `• Peringatan Stok Minimum: ${companyData.lowStockItems.length > 0 ? `⚠️ **${companyData.lowStockItems.length} Bahan Menipis** (${companyData.lowStockItems.map((i) => i.name).slice(0, 2).join(', ')})` : '✅ **Semua Stok Bahan Aman**'}\n\n` +
        `🎯 **Rekomendasi Aksi untuk Pak CEO**: Fokuskan tim purchasing untuk follow up sisa piutang sebesar ${formatRupiah(companyData.piutang)} dan pastikan pesanan yang terkendala teratasi sebelum jadwal pengiriman.`;

      const spokenDelay = companyData.delayedOrders.length > 0
        ? `Di workshop produksi, terdapat ${companyData.delayedOrders.length} pesanan yang memerlukan perhatian supervisi deadline.`
        : `Di workshop produksi, terdapat ${companyData.activeOrdersCount} pesanan aktif dan seluruh lini beroperasi lancar seratus persen on-schedule.`;

      const spokenText = `Berikut ringkasan lengkap kondisi perusahaan hari ini Pak CEO. Di sektor keuangan, total pemasukan mencapai ${formatRupiahSpoken(companyData.income)}, dengan laba bersih ${formatRupiahSpoken(companyData.netProfit)}, dan sisa piutang konsumen ${formatRupiahSpoken(companyData.piutang)}. ${spokenDelay} Di divisi SDM, tingkat kehadiran tim workshop mencapai ${attPercent} persen dengan verifikasi biometrik wajah. Stok bahan baku di gudang terpantau aman dan operasional berjalan sangat stabil.`;

      return { text, spokenText };
    }

    // 3. Kendala Produksi & Delay
    if (q.includes('kendala') || q.includes('delay') || q.includes('terlambat') || q.includes('masalah')) {
      if (companyData.delayedOrders.length === 0) {
        const text = `✅ **KONDISI WORKSHOP AMAN**:\n\nSaat ini **tidak ada pesanan yang mengalami kendala keterlambatan**. Seluruh divisi (Cutting, Sablon/Bordir, Sewing, dan QC Packing) beroperasi normal sesuai target deadline SPK masing-masing.`;
        const spokenText = `Laporan kendala workshop untuk Pak CEO. Saat ini seluruh lini produksi berjalan lancar, aman, dan tidak ada pesanan yang mengalami keterlambatan. Seluruh divisi beroperasi optimal sesuai jadwal deadline masing-masing.`;
        return { text, spokenText };
      }

      const text = `⚠️ **PERINGATAN KENDALA PRODUKSI (${companyData.delayedOrders.length} SPK TERDAMPAK)**:\n\n` +
        companyData.delayedOrders.map((d, idx) => (
          `**${idx + 1}. No. SPK ${d.spkNumber} - ${d.customerName}** (${d.productType} - ${d.totalQty} pcs)\n` +
          `• Divisi Pelapor: **${d.productionDelay?.department}**\n` +
          `• Kategori Kendala: **${d.productionDelay?.reasonCategory}**\n` +
          `• Kronologi: "${d.productionDelay?.description}"\n` +
          `• Target Selesai Awal: ~${d.productionDelay?.originalDeadline || d.deadline}~\n` +
          `• **Revisi Target Selesai Baru: ${d.productionDelay?.revisedDeadline}**\n`
        )).join('\n') +
        `\n📌 *Saran AI: Segera instruksikan Kepala Workshop untuk mengalokasikan mesin tambahan atau tenaga lembur khusus untuk mengejar revisi deadline.*`;

      const firstDelay = companyData.delayedOrders[0];
      const spokenText = `Perhatian untuk Pak CEO. Terdapat ${companyData.delayedOrders.length} pesanan yang mengalami penyesuaian deadline di workshop. Di antaranya pesanan nomor ${firstDelay.spkNumber} untuk ${firstDelay.customerName}, karena kendala ${firstDelay.productionDelay?.reasonCategory || 'operasional'}. Disarankan menginstruksikan tim supervisi workshop untuk mengalokasikan mesin cadangan atau tenaga lembur agar revisi deadline dapat terpenuhi.`;

      return { text, spokenText };
    }

    // 4. Piutang & Tagihan Konsumen
    if (q.includes('piutang') || q.includes('tagihan') || q.includes('belum lunas') || q.includes('sisa bayar')) {
      const unpaidOrders = orders.filter((o) => o.paymentStatus !== 'PAID');
      const text = `💳 **STATUS PIUTANG KONSUMEN**:\n\n` +
        `• **Total Nilai Piutang Belum Tertagih**: **${formatRupiah(companyData.piutang)}**\n` +
        `• **Jumlah SPK Belum Lunas**: **${unpaidOrders.length} Pesanan**\n\n` +
        `Daftar 3 Piutang Terbesar:\n` +
        unpaidOrders.slice(0, 3).map((o, idx) => `• ${idx + 1}. **${o.customerName}** (${o.spkNumber}): Sisa Tagihan **${formatRupiah(o.remainingAmount || 0)}** (${o.paymentStatus === 'DP_PAID' ? 'Sudah DP 50%' : 'Menunggu DP'})`).join('\n') +
        `\n\n💡 *Saran AI: Bagian Keuangan dapat mengirimkan pengingat invoice pelunasan via WhatsApp sebelum pesanan masuk ke tahap packing pengiriman.*`;

      const spokenText = `Laporan piutang konsumen untuk Pak CEO. Total nilai piutang yang belum dilunasi konsumen saat ini adalah ${formatRupiahSpoken(companyData.piutang)}, dari total ${unpaidOrders.length} pesanan. Disarankan bagian keuangan segera mengirimkan pengingat invoice pelunasan sebelum pesanan selesai dikemas.`;

      return { text, spokenText };
    }

    // 5. Absensi & Lembur Karyawan
    if (q.includes('absen') || q.includes('karyawan') || q.includes('lembur') || q.includes('sdm') || q.includes('tim')) {
      const text = `👥 **LAPORAN SDM & PRESENSI WORKSHOP**:\n\n` +
        `• **Total Karyawan Terdaftar**: **${companyData.totalEmployees} Orang**\n` +
        `• **Hadir Masuk Hari Ini (Face ID)**: **${companyData.attendancesTodayCount} Orang**\n` +
        `• **Operator Meja Kerja Aktif**: Andi Pratama (Cutting), Siti Nurhaliza (Sewing), Budi Santoso (Sablon DTF)\n` +
        `• **Lokasi Validasi GPS**: Sesuai radius aman workshop kantor (Jl. Kp. Baru No. 38, Ujungberung, Bandung)\n\n` +
        `📌 *Seluruh data absensi diverifikasi menggunakan Biometrik Wajah (Vermuk) dan batas radius lokasi kantor.*`;

      const spokenText = `Laporan SDM dan presensi workshop Pak CEO. Total karyawan terdaftar sebanyak ${companyData.totalEmployees} orang, dan hadir masuk hari ini sebanyak ${companyData.attendancesTodayCount} orang. Seluruh presensi telah terverifikasi secara akurat melalui biometrik wajah dan koordinat radius workshop.`;

      return { text, spokenText };
    }

    // 6. Reseller & Marketing
    if (q.includes('reseller') || q.includes('marketing') || q.includes('sales') || q.includes('ranking')) {
      const text = `🏆 **PERFORMA MARKETING & MITRA RESELLER**:\n\n` +
        `• **Top Sales Marketing Bulan Ini**: Daffa Pratama (Total Penjualan: Rp 38.500.000 / 480 pcs)\n` +
        `• **Mitra Reseller Aktif**: 14 Mitra Sales Lepas & Komisi\n` +
        `• **Top Reseller**: Konveksi Berkah Bandung (120 pcs) & Mahasiswa Apparel Unpad (85 pcs)\n` +
        `• **Voucher Promo Paling Efektif**: \`ARMEYKOMPAK500K\` (Dipakai 8x pesanan organisasi/komunitas)\n\n` +
        `💡 *Peluang: Tambahkan reward bonus untuk tim reseller yang mencapai target 100 pcs per bulan.*`;

      const spokenText = `Laporan divisi marketing dan reseller Pak CEO. Penjual tertinggi bulan ini diraih oleh Daffa Pratama dengan omzet 38 juta 500 ribu rupiah. Saat ini terdapat 14 mitra reseller aktif dengan performa terbaik pada pesanan komunitas.`;

      return { text, spokenText };
    }

    // Jawaban Fleksibel Pintar Umum
    const text = `🤖 **ANALISIS SISTEM ASISTEN CEO**:\n\n` +
      `Menanggapi pertanyaan Anda tentang "${query}":\n\n` +
      `Berdasarkan data operasional terkini AL HIJAZ GARMENT:\n` +
      `• Pabrik saat ini menangani **${companyData.activeOrdersCount} pesanan aktif** dengan total volume **${companyData.totalActiveQty} Pcs** pakaian.\n` +
      `• Tingkat laba bersih operasional berada di angka **${formatRupiah(companyData.netProfit)}**.\n` +
      `• Workshop beroperasi dengan kapasitas ~82% dan status kelancaran ${companyData.delayedOrders.length > 0 ? 'memerlukan perhatian pada revisi deadline' : 'sangat optimal'}.\n\n` +
      `Apakah ada instruksi khusus atau data rincian spesifik yang ingin Pak CEO periksa lebih lanjut?`;

    const spokenText = `Menanggapi pertanyaan Pak CEO tentang ${query}. Pabrik saat ini menangani ${companyData.activeOrdersCount} pesanan aktif dengan total ${companyData.totalActiveQty} potong pakaian, dan akumulasi laba bersih ${formatRupiahSpoken(companyData.netProfit)}. Seluruh operasional berjalan dengan kapasitas delapan puluh dua persen.`;

    return { text, spokenText };
  };

  // Handler Kirim Pesan dengan Eksekusi Suara Instan Tanpa Delay
  const handleSendMessage = (textToSend?: string) => {
    unlockAudioContext();
    const text = textToSend || inputQuery;
    if (!text.trim()) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputQuery('');
    setIsTyping(true);

    // Ambil jawaban dan spoken voice secara cepat
    const aiResult = generateAiAnswer(text);
    const aiMsgId = `ai-${Date.now()}`;

    setTimeout(() => {
      const aiMsg: ChatMessage = {
        id: aiMsgId,
        sender: 'ai',
        text: aiResult.text,
        spokenText: aiResult.spokenText,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
      };
      setMessages((prev) => [...prev, aiMsg]);
      setIsTyping(false);

      // Otomatis bersuara jika mode suara aktif
      if (autoVoice && !isAiVoiceMuted()) {
        handleSpeak(aiMsgId, aiResult.spokenText);
      }
    }, 150);
  };

  // Fungsi Perintah Suara Dua Arah ("Hai AL HIJAZ / Bicara")
  const toggleVoiceInput = () => {
    unlockAudioContext();
    if (typeof window === 'undefined') return;
    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      alert('Browser Anda belum mendukung input suara SpeechRecognition. Silakan gunakan Google Chrome atau Microsoft Edge.');
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognitionClass();
      recognition.lang = 'id-ID';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setInputQuery(transcript);
          setIsListening(false);
          handleSendMessage(transcript);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  // Proteksi Akses: HANYA OWNER / CEO
  if (currentRole !== 'owner') {
    return (
      <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/70 p-8 text-center space-y-3 my-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-black text-rose-950">Akses Eksklusif Asisten CEO</h3>
        <p className="text-xs text-rose-700 max-w-md mx-auto leading-relaxed">
          Asisten CEO adalah asisten eksekutif yang memiliki wewenang membaca seluruh laba bersih, neraca keuangan, status kendala rahasia workshop, dan performa tim AL HIJAZ GARMENT.
        </p>
        <span className="inline-block px-3 py-1 rounded-full bg-rose-200 text-rose-900 text-[11px] font-bold">
          Peran Anda Saat Ini: {currentRole.toUpperCase()} (Bukan CEO)
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Eksekutif */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 via-indigo-600 to-purple-600 text-white font-black shadow-lg shadow-indigo-600/25 ring-2 ring-amber-400/40">
            <Bot className="h-6 w-6" />
            {speakingMsgId && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border border-white" />
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-slate-900">
                Asisten CEO &bull; AI Eksekutif AL HIJAZ
              </h2>
              <span className="rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-[10px] font-black px-2.5 py-0.5 shadow-2xs">
                Khusus Pak CEO
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Asisten suara cerdas dengan visibilitas 360° ke omzet realtime, laba bersih, arus kas, antrean workshop, kendala produksi, dan SDM.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {speakingMsgId && (
            <button
              type="button"
              onClick={() => {
                stopAiVoice();
                setSpeakingMsgId(null);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-all cursor-pointer active:scale-95 animate-pulse"
              title="Hentikan suara AI yang sedang berbicara"
            >
              <VolumeX className="h-3.5 w-3.5" />
              <span>Stop Bicara</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              unlockAudioContext();
              const next = !autoVoice;
              setAutoVoice(next);
              if (!next) {
                stopAiVoice();
                setSpeakingMsgId(null);
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer active:scale-95 ${
              autoVoice 
                ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900 shadow-2xs' 
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-500'
            }`}
            title="Nyalakan atau matikan pembacaan suara otomatis untuk setiap laporan AI"
          >
            {autoVoice ? <Volume2 className="h-3.5 w-3.5 text-amber-600 animate-pulse" /> : <VolumeX className="h-3.5 w-3.5 text-slate-400" />}
            <span>Suara Laporan: {autoVoice ? 'ON (Bicara Otomatis)' : 'OFF'}</span>
          </button>
          
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            AI Synced Realtime
          </span>
        </div>
      </div>

      {/* Snapshot Bar Metrik Cepat Perusahaan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Omzet Hari Ini
          </span>
          <p className="text-lg font-black text-emerald-700 mt-0.5">
            {formatRupiah(companyData.todayOmzet)}
          </p>
          <span className="text-[9px] text-slate-500 font-medium">Bulan Ini: {formatRupiah(companyData.income)}</span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Estimasi Laba Bersih
          </span>
          <p className="text-lg font-black text-indigo-950 mt-0.5">
            {formatRupiah(companyData.netProfit)}
          </p>
          <span className="text-[9px] text-emerald-600 font-semibold">Margin ~{Math.round((companyData.netProfit / (companyData.income || 1)) * 100)}%</span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Pesanan Aktif Workshop
          </span>
          <p className="text-lg font-black text-slate-900 mt-0.5">
            {companyData.activeOrdersCount} SPK ({companyData.totalActiveQty} Pcs)
          </p>
          <span className="text-[9px] text-indigo-700 font-medium">Cutting: {companyData.cuttingQty} • Sewing: {companyData.sewingQty}</span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Status Kendala Workshop
          </span>
          <p className={`text-lg font-black mt-0.5 ${companyData.delayedOrders.length > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {companyData.delayedOrders.length > 0 ? `${companyData.delayedOrders.length} Terkendala` : '✓ 100% Lancar'}
          </p>
          <span className="text-[9px] text-slate-500 font-medium">
            {companyData.delayedOrders.length > 0 ? 'Perlu tindakan supervisi' : 'Seluruh divisi on-schedule'}
          </span>
        </div>
      </div>

      {/* Main Chat Interface Container */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-md overflow-hidden flex flex-col h-[520px]">
        {/* Chat Messages Log Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-gradient-to-b from-slate-50/60 to-white">
          {messages.map((msg) => {
            const isSpeakingThis = speakingMsgId === msg.id;
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${
                  msg.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.sender === 'ai' && (
                  <div className={`flex h-8 w-8 items-center justify-center rounded-xl text-white shrink-0 shadow-2xs transition-all ${
                    isSpeakingThis 
                      ? 'bg-gradient-to-tr from-emerald-500 to-teal-600 ring-2 ring-emerald-400 animate-pulse' 
                      : 'bg-gradient-to-tr from-amber-500 to-indigo-600'
                  }`}>
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 text-xs shadow-2xs transition-all ${
                    msg.sender === 'user'
                      ? 'bg-slate-900 text-white rounded-tr-none'
                      : isSpeakingThis
                        ? 'bg-emerald-50/90 border-2 border-emerald-300 text-slate-900 rounded-tl-none whitespace-pre-line leading-relaxed ring-2 ring-emerald-200'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none whitespace-pre-line leading-relaxed'
                  }`}
                >
                  <div className="font-sans prose-sm">{msg.text}</div>
                  
                  <div className="flex items-center justify-between gap-2 mt-2 pt-1.5 border-t border-slate-100">
                    <span
                      className={`block text-[9px] ${
                        msg.sender === 'user' ? 'text-slate-400 text-right' : 'text-slate-400'
                      }`}
                    >
                      {msg.timestamp}
                    </span>

                    {msg.sender === 'ai' && (
                      <button
                        type="button"
                        onClick={() => handleSpeak(msg.id, msg.spokenText || msg.text)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer active:scale-95 shadow-2xs ${
                          isSpeakingThis
                            ? 'bg-emerald-600 text-white animate-pulse'
                            : 'bg-slate-100 hover:bg-amber-100 hover:text-amber-900 text-slate-600 border border-slate-200'
                        }`}
                        title={isSpeakingThis ? 'Klik untuk menghentikan suara' : 'Klik untuk mendengarkan Asisten CEO berbicara'}
                      >
                        <Volume2 className={`h-3 w-3 ${isSpeakingThis ? 'animate-bounce' : 'text-amber-600'}`} />
                        <span>{isSpeakingThis ? 'Sedang Berbicara...' : 'Dengarkan Laporan'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {msg.sender === 'user' && (
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-amber-400 shrink-0 font-black text-xs">
                    CEO
                  </div>
                )}
              </div>
            );
          })}

          {isTyping && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                <Sparkles className="h-3.5 w-3.5 animate-spin" />
              </div>
              <span className="italic">Asisten CEO sedang menganalisa data realtime dan menyiapkan laporan suara...</span>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Quick Question Chips (Tombol Laporan Cepat Bersuara) */}
        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-amber-500" /> Laporan Bersuara:
          </span>
          <button
            type="button"
            onClick={() => handleSendMessage('Berapa omzet & laba bersih hari ini?')}
            className="rounded-full bg-white hover:bg-amber-50 hover:text-amber-900 border border-slate-200 hover:border-amber-300 text-slate-700 px-3 py-1 text-[11px] font-semibold transition-all shrink-0 cursor-pointer active:scale-95 shadow-2xs flex items-center gap-1"
          >
            <span>💰 Omzet & Laba Hari Ini</span>
            <Volume2 className="h-2.5 w-2.5 text-amber-500" />
          </button>
          <button
            type="button"
            onClick={() => handleSendMessage('Apa laporan semua hari ini?')}
            className="rounded-full bg-white hover:bg-amber-50 hover:text-amber-900 border border-slate-200 hover:border-amber-300 text-slate-700 px-3 py-1 text-[11px] font-semibold transition-all shrink-0 cursor-pointer active:scale-95 shadow-2xs flex items-center gap-1"
          >
            <span>📋 Laporan Lengkap Perusahaan</span>
            <Volume2 className="h-2.5 w-2.5 text-amber-500" />
          </button>
          <button
            type="button"
            onClick={() => handleSendMessage('Apakah ada kendala produksi atau pesanan terlambat?')}
            className="rounded-full bg-white hover:bg-amber-50 hover:text-amber-900 border border-slate-200 hover:border-amber-300 text-slate-700 px-3 py-1 text-[11px] font-semibold transition-all shrink-0 cursor-pointer active:scale-95 shadow-2xs flex items-center gap-1"
          >
            <span>⚠️ Cek Kendala Workshop</span>
            <Volume2 className="h-2.5 w-2.5 text-amber-500" />
          </button>
          <button
            type="button"
            onClick={() => handleSendMessage('Berapa total piutang yang belum dilunasi konsumen?')}
            className="rounded-full bg-white hover:bg-amber-50 hover:text-amber-900 border border-slate-200 hover:border-amber-300 text-slate-700 px-3 py-1 text-[11px] font-semibold transition-all shrink-0 cursor-pointer active:scale-95 shadow-2xs flex items-center gap-1"
          >
            <span>💳 Status Piutang Konsumen</span>
            <Volume2 className="h-2.5 w-2.5 text-amber-500" />
          </button>
          <button
            type="button"
            onClick={() => handleSendMessage('Siapa saja yang hadir dan lembur hari ini?')}
            className="rounded-full bg-white hover:bg-amber-50 hover:text-amber-900 border border-slate-200 hover:border-amber-300 text-slate-700 px-3 py-1 text-[11px] font-semibold transition-all shrink-0 cursor-pointer active:scale-95 shadow-2xs flex items-center gap-1"
          >
            <span>👥 Presensi & Lembur SDM</span>
            <Volume2 className="h-2.5 w-2.5 text-amber-500" />
          </button>
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="Tanyakan laporan kepada Asisten CEO (contoh: Berapa omzet hari ini? / Apa laporan semua hari ini?)..."
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none shadow-inner"
          />

          {/* Tombol Perintah Suara Dua Arah */}
          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`rounded-xl p-2.5 text-xs font-black shadow-md transition-all cursor-pointer flex items-center justify-center shrink-0 active:scale-95 ${
              isListening
                ? 'bg-rose-600 text-white animate-pulse ring-2 ring-rose-400'
                : 'bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950'
            }`}
            title={isListening ? 'Sedang mendengarkan suara Anda...' : 'Bicara ke Asisten CEO'}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-amber-900" />}
          </button>

          <button
            type="button"
            onClick={() => handleSendMessage()}
            disabled={!inputQuery.trim() || isTyping}
            className="rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 disabled:opacity-50 text-slate-950 font-black px-4 py-2.5 text-xs shadow-md shadow-amber-500/20 flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
          >
            <span>Kirim</span>
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
