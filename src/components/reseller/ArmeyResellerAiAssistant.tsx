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
  Clock,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  X,
  Copy,
  Check,
  RotateCcw,
  Maximize2,
  Minimize2,
  ChevronRight,
  ShieldAlert,
  Boxes,
  HelpCircle
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { MeyAnimatedAvatar } from './MeyAnimatedAvatar';
import {
  speakAiVoice,
  stopAiVoice,
  isAiVoiceMuted,
  toggleAiVoiceMute,
  formatRupiahSpoken,
  unlockAudioContext,
  cleanTextForSpeech
} from '@/lib/aiVoice';

export interface ArmeyResellerAiAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  orders: MockOrder[];
  reseller: any;
  currentTier: {
    label: string;
    discountPerPcs: number;
    minQty: number;
    commissionRatePercent?: number;
    perks?: string[];
  };
  monthlyTargetNominal?: number;
  resellerPeriodOmzet: number;
  resellerPeriodNetProfit: number;
  resellerTotalPiutangAmount: number;
  manualCustomers?: any[];
  manualExpenses?: any[];
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  spokenText?: string;
  timestamp: string;
  category?: 'aktivitas' | 'kendala' | 'keuangan' | 'tier' | 'crm' | 'rekomendasi' | 'umum';
}

export const ArmeyResellerAiAssistant: React.FC<ArmeyResellerAiAssistantProps> = ({
  isOpen,
  onClose,
  orders = [],
  reseller,
  currentTier,
  resellerPeriodOmzet = 0,
  resellerPeriodNetProfit = 0,
  resellerTotalPiutangAmount = 0,
  manualCustomers = [],
  manualExpenses = []
}) => {
  // Store intelligence summary
  const storeData = useMemo(() => {
    const totalOrders = orders.length;
    const activeOrders = orders.filter(o => o.productionStatus !== 'COMPLETED');
    const completedOrders = orders.filter(o => o.productionStatus === 'COMPLETED');

    const totalActiveQty = activeOrders.reduce((acc, o) => acc + (o.totalQty || o.quantity || 0), 0);
    const totalPcsAccumulated = orders.reduce((acc, o) => acc + (o.totalQty || o.quantity || 0), 0);

    // Divisi SPK di Pabrik
    const cuttingOrders = activeOrders.filter(o => o.productionStatus === 'CUTTING');
    const printingOrders = activeOrders.filter(o => o.productionStatus === 'APPLICATION');
    const sewingOrders = activeOrders.filter(o => o.productionStatus === 'SEWING');
    const qcOrders = activeOrders.filter(o => o.productionStatus === 'QC_PACKING');
    const readyOrders = activeOrders.filter(o => o.productionStatus === 'WAITING_SHIPPING');

    // Analisis Kendala & Kritis
    const delayedOrders = orders.filter(o => o.productionDelay?.hasDelay);
    
    // SPK Menunggu DP (Belum masuk antrean potong pabrik)
    const unpaidDpOrders = orders.filter(o => o.paymentStatus === 'UNPAID' || (o.paidAmount === 0 && o.totalPrice > 0));
    
    // Piutang Konsumen (Pesanan berjalan atau selesai yang belum lunas)
    const piutangOrders = orders.filter(o => o.paymentStatus !== 'PAID' && (o.remainingAmount || 0) > 0);

    // Estimasi Target Tier Selanjutnya
    let nextTierName = 'DIAMOND';
    let nextTierMinQty = 500;
    if (currentTier.label === 'BRONZE') {
      nextTierName = 'SILVER';
      nextTierMinQty = 50;
    } else if (currentTier.label === 'SILVER') {
      nextTierName = 'GOLD';
      nextTierMinQty = 120;
    } else if (currentTier.label === 'GOLD') {
      nextTierName = 'PLATINUM';
      nextTierMinQty = 250;
    } else if (currentTier.label === 'PLATINUM') {
      nextTierName = 'DIAMOND';
      nextTierMinQty = 500;
    }

    const remainingQtyToNextTier = Math.max(0, nextTierMinQty - totalPcsAccumulated);
    const tierProgressPct = Math.min(100, Math.round((totalPcsAccumulated / nextTierMinQty) * 100));

    return {
      storeName: reseller?.storeName || 'Toko Mitra AL HIJAZ',
      ownerName: reseller?.fullName || 'Pemilik Mitra AL HIJAZ',
      totalOrders,
      activeOrders,
      completedOrders,
      totalActiveQty,
      totalPcsAccumulated,
      cuttingOrders,
      printingOrders,
      sewingOrders,
      qcOrders,
      readyOrders,
      delayedOrders,
      unpaidDpOrders,
      piutangOrders,
      nextTierName,
      nextTierMinQty,
      remainingQtyToNextTier,
      tierProgressPct
    };
  }, [orders, reseller, currentTier]);

  const welcomeSpoken = `Halo ${storeData.ownerName}! Saya Mey, Asisten Owner Anda. Seluruh data aktivitas antrean SPK di workshop pabrik, kendala deadline, sisa piutang konsumen, dan target level tier telah terhubung real-time. Silakan pilih tombol analisis cepat di bawah atau tanyakan kondisi toko Anda.`;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuery, setInputQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [autoVoice, setAutoVoice] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);

  const recognitionRef = useRef<any>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Initialize initial greeting when opened
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const initialGreeting: ChatMessage = {
        id: 'welcome',
        sender: 'ai',
        text: `Halo **${storeData.ownerName}** (Pemilik **${storeData.storeName}**)! Saya **Mey**, Asisten Owner cerdas toko mitra resmi AL HIJAZ.\n\nSaya telah terhubung secara real-time dengan sistem ERP Pabrik Pusat untuk memantau:\n* **Aktivitas Produksi SPK:** ${storeData.activeOrders.length} antrean pengerjaan (${storeData.totalActiveQty} pcs aktif).\n* **Status Kendala Toko:** ${storeData.delayedOrders.length} SPK delay, ${storeData.unpaidDpOrders.length} pesanan menunggu DP, dan ${storeData.piutangOrders.length} piutang konsumen.\n* **Level Kemitraan:** Tier **${currentTier.label}** (Diskon -${formatRupiah(currentTier.discountPerPcs)}/pcs).\n\nSilakan pilih salah satu tombol ringkasan cepat di bawah atau ajukan pertanyaan spesifik terkait operasional toko Anda.`,
        spokenText: welcomeSpoken,
        timestamp: 'Baru saja',
        category: 'umum'
      };
      setMessages([initialGreeting]);
      if (autoVoice) {
        handleSpeak(initialGreeting.id, welcomeSpoken);
      }
    }
  }, [isOpen, storeData, currentTier]);

  // Scroll to bottom on new message
  useEffect(() => {
    if (isOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  // Clean speech when closed
  useEffect(() => {
    if (!isOpen) {
      stopAiVoice();
      setSpeakingMsgId(null);
      if (isListening && recognitionRef.current) {
        recognitionRef.current.stop();
        setIsListening(false);
      }
    }
  }, [isOpen]);

  // Handle Speech Recognition (STT)
  const toggleSpeechRecognition = () => {
    unlockAudioContext();
    if (typeof window === 'undefined') return;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Fitur pengenalan suara mikrofon tidak didukung pada peramban ini. Silakan ketik pertanyaan Anda.');
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'id-ID';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputQuery(transcript);
          setIsListening(false);
          handleExecuteQuery(transcript);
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

  // Handle Voice Output (TTS)
  const handleSpeak = (msgId: string, text: string) => {
    unlockAudioContext();
    if (speakingMsgId === msgId) {
      stopAiVoice();
      setSpeakingMsgId(null);
      return;
    }

    setSpeakingMsgId(msgId);
    speakAiVoice(text, {
      playChime: true,
      onStart: () => setSpeakingMsgId(msgId),
      onEnd: () => setSpeakingMsgId(null)
    });
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Dynamic Query Generator for Reseller Store Intelligence
  const generateStoreAiResponse = (query: string): { text: string; spokenText: string; category: ChatMessage['category'] } => {
    const q = query.toLowerCase();

    // 1. KENDALA & BOTTLENECK / DEADLINE / DELAY
    if (
      q.includes('kendala') ||
      q.includes('masalah') ||
      q.includes('delay') ||
      q.includes('terlambat') ||
      q.includes('telat') ||
      q.includes('deadline') ||
      q.includes('hambatan')
    ) {
      let issuesFound = 0;
      let text = `### Laporan Kendala & Titik Kritis Toko Mitra\n\n`;
      let spoken = `Berikut ringkasan kendala dan titik kritis toko mitra Anda. `;

      // Check Delays
      if (storeData.delayedOrders.length > 0) {
        issuesFound++;
        text += `**1. SPK Terdeteksi Mengalami Delay (${storeData.delayedOrders.length} Pesanan):**\n`;
        storeData.delayedOrders.forEach(o => {
          text += `* **${o.spkNumber}** - ${o.customerName} (${o.totalQty} pcs)\n`;
          text += `  Alasan: *${o.productionDelay?.reason || 'Penyesuaian bahan/desain'}*\n`;
        });
        text += `\n`;
        spoken += `Terdapat ${storeData.delayedOrders.length} pesanan yang terdeteksi delay di workshop. `;
      } else {
        text += `* **Workshop Pabrik:** Tidak ada SPK yang terhambat kendala teknis pabrik.\n\n`;
      }

      // Check Unpaid DP
      if (storeData.unpaidDpOrders.length > 0) {
        issuesFound++;
        text += `**2. SPK Menunggu Konfirmasi DP (${storeData.unpaidDpOrders.length} Pesanan):**\n`;
        text += `Pesanan ini belum masuk antrean potong kain pabrik karena uang muka belum tervalidasi.\n`;
        storeData.unpaidDpOrders.slice(0, 3).forEach(o => {
          text += `* **${o.spkNumber}** - ${o.customerName} (Tagihan: ${formatRupiah(o.totalPrice)})\n`;
        });
        text += `*Rekomendasi:* Segera kirimkan bukti transfer DP via menu Dompet & Tagihan atau hubungi CS AL HIJAZ (0821-2563-3154).\n\n`;
        spoken += `${storeData.unpaidDpOrders.length} pesanan menunggu pembayaran uang muka agar dapat diproses pabrik. `;
      }

      // Check Receivables (Piutang)
      if (storeData.piutangOrders.length > 0) {
        issuesFound++;
        text += `**3. Piutang Konsumen Belum Tertagih (${storeData.piutangOrders.length} Konsumen):**\n`;
        text += `Total sisa dana tertahan di konsumen: **${formatRupiah(resellerTotalPiutangAmount)}**.\n`;
        storeData.piutangOrders.slice(0, 3).forEach(o => {
          text += `* **${o.customerName}**: Sisa ${formatRupiah(o.remainingAmount || 0)} (No SPK: ${o.spkNumber})\n`;
        });
        text += `*Rekomendasi:* Gunakan tombol Follow-Up WhatsApp di menu Dompet untuk menagih pelunasan secara santun.\n\n`;
        spoken += `Sisa piutang konsumen yang belum tertagih sebesar ${formatRupiahSpoken(resellerTotalPiutangAmount)}. `;
      }

      if (issuesFound === 0) {
        text += `**Kabar Baik:** Operasional toko Anda berada dalam kondisi prima. Seluruh SPK berjalan lancar sesuai jadwal, tidak ada penundaan kritis pabrik, dan arus kas berjalan sehat.`;
        spoken += `Operasional toko Anda dalam kondisi prima tanpa hambatan kritis.`;
      }

      return { text, spokenText: spoken, category: 'kendala' };
    }

    // 2. AKTIVITAS PRODUKSI SPK DI PABRIK
    if (
      q.includes('aktivitas') ||
      q.includes('produksi') ||
      q.includes('workshop') ||
      q.includes('pabrik') ||
      q.includes('antrean') ||
      q.includes('proses') ||
      q.includes('status spk') ||
      q.includes('jahit') ||
      q.includes('potong') ||
      q.includes('sablon')
    ) {
      const active = storeData.activeOrders;
      let text = `### Status & Aktivitas Produksi Workshop Realtime\n\n`;
      text += `Saat ini toko Anda memiliki **${active.length} SPK aktif** dalam proses workshop pabrik dengan total kuantiti **${storeData.totalActiveQty} pcs**.\n\n`;
      text += `**Rincian Estafet Divisi Pabrik:**\n`;
      text += `* **Pola & Potong (Cutting):** ${storeData.cuttingOrders.length} SPK (${storeData.cuttingOrders.reduce((a, b) => a + (b.totalQty || 0), 0)} pcs)\n`;
      text += `* **Sablon & Bordir Komputer:** ${storeData.printingOrders.length} SPK (${storeData.printingOrders.reduce((a, b) => a + (b.totalQty || 0), 0)} pcs)\n`;
      text += `* **Penjahitan (Sewing Garment):** ${storeData.sewingOrders.length} SPK (${storeData.sewingOrders.reduce((a, b) => a + (b.totalQty || 0), 0)} pcs)\n`;
      text += `* **QC & Steam Finishing:** ${storeData.qcOrders.length} SPK (${storeData.qcOrders.reduce((a, b) => a + (b.totalQty || 0), 0)} pcs)\n`;
      text += `* **Siap Dikirim / Menunggu Resi:** ${storeData.readyOrders.length} SPK\n\n`;

      if (active.length > 0) {
        text += `**3 Antrean Produksi Teratas:**\n`;
        active.slice(0, 3).forEach((o, idx) => {
          text += `${idx + 1}. **${o.spkNumber}** - ${o.customerName} | ${o.productName} (${o.totalQty} pcs) - Status: *${o.productionStatus}*\n`;
        });
      }

      const spoken = `Saat ini toko Anda memiliki ${active.length} pesanan aktif dalam proses workshop dengan total ${storeData.totalActiveQty} pcs. Sebanyak ${storeData.cuttingOrders.length} di divisi potong, ${storeData.printingOrders.length} di divisi sablon dan bordir, serta ${storeData.sewingOrders.length} di divisi penjahitan.`;

      return { text, spokenText: spoken, category: 'aktivitas' };
    }

    // 3. PIUTANG & PENAGIHAN KONSUMEN
    if (
      q.includes('piutang') ||
      q.includes('tagihan') ||
      q.includes('belum lunas') ||
      q.includes('sisa bayar') ||
      q.includes('konsumen') ||
      q.includes('utang')
    ) {
      let text = `### Analisis Piutang Konsumen Mitra\n\n`;
      text += `* **Total Nilai Piutang Tertahan:** **${formatRupiah(resellerTotalPiutangAmount)}**\n`;
      text += `* **Jumlah SPK Belum Lunas:** ${storeData.piutangOrders.length} pesanan\n\n`;

      if (storeData.piutangOrders.length > 0) {
        text += `**Daftar Konsumen yang Perlu Ditagih:**\n`;
        storeData.piutangOrders.forEach((o, i) => {
          text += `${i + 1}. **${o.customerName}** (No SPK: ${o.spkNumber})\n`;
          text += `   Sisa Tagihan: **${formatRupiah(o.remainingAmount || 0)}** dari total ${formatRupiah(o.totalPrice)}\n`;
          text += `   Kontak: ${o.customerPhone || 'Gunakan invoice PDF'}\n`;
        });
        text += `\n*Tips Penagihan:* Kirimkan Invoice Dropship dengan mengklik tab *Dompet & Tagihan* lalu klik tombol bagikan rincian tagihan via WhatsApp.`;
      } else {
        text += `Luar biasa! Tidak ada piutang tertunggak saat ini. Seluruh pesanan konsumen Anda telah terlunasi dengan tertib.`;
      }

      const spoken = `Total piutang konsumen yang belum dilunasi adalah ${formatRupiahSpoken(resellerTotalPiutangAmount)} dari ${storeData.piutangOrders.length} pesanan. Silakan periksa daftar tagihan untuk melakukan penagihan via WhatsApp.`;

      return { text, spokenText: spoken, category: 'crm' };
    }

    // 4. TARGET PENJUALAN & TIER DISKON
    if (
      q.includes('tier') ||
      q.includes('target') ||
      q.includes('diskon') ||
      q.includes('level') ||
      q.includes('bonus') ||
      q.includes('cashback') ||
      q.includes('komisi') ||
      q.includes('naik')
    ) {
      let text = `### Evaluasi Target Tier & Bonus Kemitraan\n\n`;
      text += `* **Level Kemitraan Saat Ini:** Tier **${currentTier.label}**\n`;
      text += `* **Diskon Potongan Khusus:** **-${formatRupiah(currentTier.discountPerPcs)} / pcs**\n`;
      text += `* **Akumulasi Volume Penjualan:** **${storeData.totalPcsAccumulated} pcs**\n`;
      text += `* **Progres Menuju Tier ${storeData.nextTierName}:** ${storeData.tierProgressPct}% (${storeData.totalPcsAccumulated}/${storeData.nextTierMinQty} pcs)\n`;
      text += `* **Sisa Kebutuhan Order:** Butuh **${storeData.remainingQtyToNextTier} pcs** lagi untuk naik ke level **${storeData.nextTierName}**.\n\n`;

      text += `**Keuntungan Tier Berikutnya (${storeData.nextTierName}):**\n`;
      if (storeData.nextTierName === 'SILVER') {
        text += `* Potongan modal bertambah menjadi -Rp 5.000 / pcs.\n* Bonus cashback bulanan Rp 250.000.\n* Konsultasi prioritas admin workshop.\n`;
      } else if (storeData.nextTierName === 'GOLD') {
        text += `* Potongan modal bertambah menjadi -Rp 8.000 / pcs.\n* Bonus cashback bulanan Rp 750.000.\n* Gratis 15 template promosi HD.\n`;
      } else {
        text += `* Potongan modal bertambah maksimal hingga -Rp 15.000 / pcs.\n* Bonus tunai hingga Rp 3.500.000 / bulan.\n* Akses jalur ekspres antrean produksi workshop.\n`;
      }

      const spoken = `Level kemitraan Anda saat ini adalah Tier ${currentTier.label} dengan potongan modal ${formatRupiahSpoken(currentTier.discountPerPcs)} per pcs. Akumulasi volume Anda telah mencapai ${storeData.totalPcsAccumulated} pcs. Anda memerlukan ${storeData.remainingQtyToNextTier} pcs lagi untuk naik ke level ${storeData.nextTierName}.`;

      return { text, spokenText: spoken, category: 'tier' };
    }

    // 5. PERFORMA KEUANGAN / LABA BERSIH / OMZET
    if (
      q.includes('omzet') ||
      q.includes('omset') ||
      q.includes('laba') ||
      q.includes('profit') ||
      q.includes('cuan') ||
      q.includes('keuangan') ||
      q.includes('pendapatan') ||
      q.includes('rekening')
    ) {
      const marginPct = resellerPeriodOmzet > 0 ? ((resellerPeriodNetProfit / resellerPeriodOmzet) * 100).toFixed(1) : '0';
      let text = `### Laporan Ringkas Performa Keuangan Toko\n\n`;
      text += `* **Gross Revenue (Total Nilai Omzet):** **${formatRupiah(resellerPeriodOmzet)}**\n`;
      text += `* **Net Profit Bersih Riil:** **${formatRupiah(resellerPeriodNetProfit)}** (Margin: ${marginPct}%)\n`;
      text += `* **Total Piutang Berjalan:** **${formatRupiah(resellerTotalPiutangAmount)}**\n`;
      text += `* **Catatan Pengeluaran Operasional:** ${manualExpenses.length} transaksi tercatat\n\n`;
      text += `*Rekomendasi Manajerial:* Margin profit Anda saat ini berada di kisaran ${marginPct}%. Pertahankan margin sehat minimal 25% - 35% pada pesanan retail kemeja dan jaket untuk memperkuat arus kas likuid toko.`;

      const spoken = `Realisasi gross omzet toko Anda sebesar ${formatRupiahSpoken(resellerPeriodOmzet)} dengan estimasi laba bersih riil mencapai ${formatRupiahSpoken(resellerPeriodNetProfit)}, menghasilkan margin profit sekitar ${marginPct} persen.`;

      return { text, spokenText: spoken, category: 'keuangan' };
    }

    // 6. REKOMENDASI PRODUK & BAHAN KAIN
    if (
      q.includes('bahan') ||
      q.includes('kain') ||
      q.includes('produk') ||
      q.includes('rekomendasi') ||
      q.includes('laris') ||
      q.includes('jual') ||
      q.includes('combed') ||
      q.includes('drill') ||
      q.includes('jersey')
    ) {
      let text = `### Rekomendasi Produk & Strategi Penjualan Margin Tinggi\n\n`;
      text += `Berdasarkan data antrean workshop konveksi AL HIJAZ, berikut 4 produk paling diminati dengan potensi cuan optimal:\n\n`;
      text += `1. **Kaos Custom Cotton Combed 24s Super Soft**\n`;
      text += `   * *Keunggulan:* Standar distro terlaris, serat kapas 100%, adem dan tidak menerawang.\n`;
      text += `   * *Estimasi Modal Reseller:* Rp 45.000 - Rp 52.000 / pcs\n`;
      text += `   * *Rekomendasi Harga Jual:* Rp 75.000 - Rp 95.000 / pcs (Margin: ~Rp 30.000/pcs)\n\n`;
      text += `2. **Kemeja PDL/PDH American Drill 1919 & Nagata**\n`;
      text += `   * *Keunggulan:* Wajib untuk seragam kantor, instansi dinas, dan BEM kampus. Bordir tajam.\n`;
      text += `   * *Estimasi Modal Reseller:* Rp 85.000 - Rp 98.000 / pcs\n`;
      text += `   * *Rekomendasi Harga Jual:* Rp 135.000 - Rp 175.000 / pcs (Margin: ~Rp 50.000/pcs)\n\n`;
      text += `3. **Jersey Olahraga Dryfit Milano Full Sublimasi**\n`;
      text += `   * *Keunggulan:* Sangat diminati komunitas lari, futsal, dan esport. Warna cerah abadi.\n`;
      text += `   * *Estimasi Modal Reseller:* Rp 60.000 - Rp 75.000 / pcs\n`;
      text += `   * *Rekomendasi Harga Jual:* Rp 105.000 - Rp 140.000 / pcs (Margin: ~Rp 45.000/pcs)\n\n`;
      text += `4. **Hoodie & Jaket Cotton Fleece 280-300 Gsm**\n`;
      text += `   * *Keunggulan:* Tekstur bulu lembut tebal, cocok untuk merchandise brand dan jaket kelas.\n`;
      text += `   * *Estimasi Modal Reseller:* Rp 110.000 - Rp 125.000 / pcs\n`;
      text += `   * *Rekomendasi Harga Jual:* Rp 175.000 - Rp 220.000 / pcs (Margin: ~Rp 65.000/pcs)\n`;

      const spoken = `Empat produk dengan perputaran paling cepat dan margin tertinggi saat ini adalah Kaos Cotton Combed 24s, Kemeja PDL American Drill, Jersey Milano Full Sublimasi, dan Jaket Cotton Fleece. Seluruh bahan tersebut ready stock di gudang pusat AL HIJAZ.`;

      return { text, spokenText: spoken, category: 'rekomendasi' };
    }

    // DEFAULT / GENERAL RESPONSE
    let defaultText = `### Rangkuman Operasional Toko Mitra\n\n`;
    defaultText += `Terkait pertanyaan Anda seputar "*${query}*", berikut ikhtisar sistem ERP workshop AL HIJAZ:\n\n`;
    defaultText += `* **Status Pesanan:** Memiliki ${storeData.activeOrders.length} SPK dalam proses pabrik.\n`;
    defaultText += `* **Kendala Aktif:** ${storeData.delayedOrders.length} SPK tertunda, ${storeData.unpaidDpOrders.length} menunggu DP.\n`;
    defaultText += `* **Posisi Keuangan:** Omzet ${formatRupiah(resellerPeriodOmzet)}, Laba Bersih ${formatRupiah(resellerPeriodNetProfit)}, Piutang ${formatRupiah(resellerTotalPiutangAmount)}.\n\n`;
    defaultText += `Jika Anda butuh bantuan teknis workshop atau konsultasi bahan khusus yang belum tertera, Anda dapat langsung menghubungi CS AL HIJAZ di nomor **0821-2563-3154**.`;

    const defaultSpoken = `Untuk pertanyaan Anda seputar ${cleanTextForSpeech(query)}, saat ini toko Anda memiliki ${storeData.activeOrders.length} pesanan aktif dalam proses pabrik. Seluruh layanan workshop dan CS AL HIJAZ di 0821-2563-3154 siap mendampingi kebutuhan konveksi Anda.`;

    return { text: defaultText, spokenText: defaultSpoken, category: 'umum' };
  };

  const handleExecuteQuery = (queryText: string) => {
    const text = queryText.trim();
    if (!text) return;

    unlockAudioContext();

    const userMsg: ChatMessage = {
      id: 'usr_' + Date.now(),
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setIsTyping(true);

    setTimeout(() => {
      const { text: replyText, spokenText, category } = generateStoreAiResponse(text);
      const aiMsg: ChatMessage = {
        id: 'ai_' + Date.now(),
        sender: 'ai',
        text: replyText,
        spokenText,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        category
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);

      if (autoVoice) {
        handleSpeak(aiMsg.id, spokenText);
      }
    }, 600);
  };

  const handleResetChat = () => {
    stopAiVoice();
    setSpeakingMsgId(null);
    setMessages([
      {
        id: 'welcome_reset',
        sender: 'ai',
        text: `Percakapan telah direset. Silakan pilih tombol analisis cepat di bawah atau ajukan pertanyaan baru terkait aktivitas dan kendala toko Anda.`,
        spokenText: 'Percakapan telah direset. Silakan ajukan pertanyaan baru.',
        timestamp: 'Baru saja',
        category: 'umum'
      }
    ]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className={`bg-white rounded-3xl shadow-2xl border border-purple-100 flex flex-col overflow-hidden transition-all duration-300 ${
          isMaximized ? 'w-full h-full max-w-6xl max-h-[96vh]' : 'w-full max-w-3xl h-[86vh] max-h-[780px]'
        }`}
      >
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-purple-800/40 shrink-0">
          <div className="flex items-center gap-3">
            <MeyAnimatedAvatar
              size="lg"
              isTalking={speakingMsgId !== null}
              showOnlineBadge={true}
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-sm sm:text-base text-white tracking-tight flex items-center gap-1.5">
                  <span>Asisten Owner</span>
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.2 bg-amber-400 text-slate-950 rounded-full">AI 24/7</span>
                </h3>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-purple-500/30 text-purple-200 border border-purple-400/30">
                  ERP Terhubung
                </span>
              </div>
              <p className="text-[11px] text-purple-200/90 font-medium">
                Asisten Pribadi Pemilik &bull; {storeData.ownerName} ({storeData.storeName})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Auto Voice Toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !autoVoice;
                setAutoVoice(next);
                if (!next) {
                  stopAiVoice();
                  setSpeakingMsgId(null);
                }
              }}
              className={`p-2 rounded-xl transition-all cursor-pointer text-xs flex items-center gap-1.5 ${
                autoVoice
                  ? 'bg-purple-600/80 text-white ring-2 ring-purple-400/40 shadow-sm'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
              }`}
              title={autoVoice ? 'Suara Narasi Otomatis Aktif' : 'Aktifkan Suara Narasi Otomatis'}
            >
              {autoVoice ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              <span className="hidden sm:inline font-bold text-[11px]">
                {autoVoice ? 'Suara Aktif' : 'Mute'}
              </span>
            </button>

            {/* Reset Chat */}
            <button
              type="button"
              onClick={handleResetChat}
              className="p-2 rounded-xl bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white transition-all cursor-pointer"
              title="Reset Percakapan"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            {/* Maximize Toggle */}
            <button
              type="button"
              onClick={() => setIsMaximized(!isMaximized)}
              className="hidden sm:inline-flex p-2 rounded-xl bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white transition-all cursor-pointer"
              title={isMaximized ? 'Perkecil' : 'Perbesar'}
            >
              {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 text-slate-300 hover:bg-rose-500/80 hover:text-white transition-all cursor-pointer"
              title="Tutup Asisten AI"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Quick KPI Bar */}
        <div className="bg-slate-50 border-b border-purple-100/70 px-4 py-2.5 flex items-center justify-between text-xs overflow-x-auto gap-4 shrink-0">
          <div className="flex items-center gap-1.5 text-slate-600 shrink-0">
            <Boxes className="h-3.5 w-3.5 text-purple-600" />
            <span>SPK Aktif:</span>
            <strong className="text-purple-700 font-mono">{storeData.activeOrders.length} antrean ({storeData.totalActiveQty} pcs)</strong>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600 shrink-0">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            <span>Kendala/Delay:</span>
            <strong className={storeData.delayedOrders.length > 0 ? "text-rose-600 font-mono" : "text-emerald-600 font-mono"}>
              {storeData.delayedOrders.length} pesanan
            </strong>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600 shrink-0">
            <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
            <span>Net Profit:</span>
            <strong className="text-emerald-700 font-mono">{formatRupiah(resellerPeriodNetProfit)}</strong>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600 shrink-0">
            <Clock className="h-3.5 w-3.5 text-indigo-600" />
            <span>Tier Kemitraan:</span>
            <strong className="text-indigo-700 font-extrabold">{currentTier.label}</strong>
          </div>
        </div>

        {/* Chat Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-gradient-to-b from-white via-purple-50/20 to-white">
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'ai' && (
                <MeyAnimatedAvatar
                  size="sm"
                  isTalking={speakingMsgId === msg.id}
                  showOnlineBadge={false}
                  className="mt-1"
                />
              )}

              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-3xl p-4 sm:p-5 text-xs sm:text-sm leading-relaxed shadow-sm relative group ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-tr from-purple-700 to-indigo-600 text-white rounded-br-xs'
                    : 'bg-white border border-purple-100/90 text-slate-800 rounded-bl-xs shadow-[0_4px_20px_rgba(124,58,237,0.04)]'
                }`}
              >
                {/* Category Badge for AI */}
                {msg.sender === 'ai' && msg.category && msg.category !== 'umum' && (
                  <div className="mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                      Topik: {msg.category}
                    </span>
                  </div>
                )}

                {/* Message Body with Markdown-like Rendering */}
                <div className="space-y-2 whitespace-pre-line font-normal">
                  {msg.text.split('\n\n').map((paragraph, pIdx) => {
                    // Header rendering
                    if (paragraph.startsWith('### ')) {
                      return (
                        <h4 key={pIdx} className="font-extrabold text-slate-900 text-sm sm:text-base border-b border-purple-100 pb-1 mb-2">
                          {paragraph.replace('### ', '')}
                        </h4>
                      );
                    }
                    return (
                      <p key={pIdx} className={msg.sender === 'user' ? 'text-white' : 'text-slate-700'}>
                        {paragraph}
                      </p>
                    );
                  })}
                </div>

                {/* Footer Controls for AI Message */}
                {msg.sender === 'ai' && (
                  <div className="pt-3 mt-3 border-t border-purple-50 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="text-[10px]">{msg.timestamp}</span>

                    <div className="flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                      {/* Audio Playback Button */}
                      <button
                        type="button"
                        onClick={() => handleSpeak(msg.id, msg.spokenText || msg.text)}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${
                          speakingMsgId === msg.id
                            ? 'bg-purple-100 text-purple-700 font-bold'
                            : 'hover:bg-slate-100 text-slate-500'
                        }`}
                        title={speakingMsgId === msg.id ? 'Hentikan Suara' : 'Dengarkan Narasi Suara'}
                      >
                        {speakingMsgId === msg.id ? (
                          <>
                            <span className="flex gap-0.5 items-center">
                              <span className="w-1 h-3 bg-purple-600 animate-bounce" />
                              <span className="w-1 h-4 bg-purple-600 animate-bounce delay-75" />
                              <span className="w-1 h-2 bg-purple-600 animate-bounce delay-150" />
                            </span>
                            <span className="text-[10px]">Bersuara</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" />
                            <span className="text-[10px]">Dengar</span>
                          </>
                        )}
                      </button>

                      {/* Copy Text Button */}
                      <button
                        type="button"
                        onClick={() => handleCopyText(msg.id, msg.text)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors cursor-pointer flex items-center gap-1"
                        title="Salin Teks Jawaban"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span className="text-[10px] text-emerald-600 font-bold">Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span className="text-[10px]">Salin</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {msg.sender === 'user' && (
                  <div className="text-right text-[10px] text-purple-200 mt-1">
                    {msg.timestamp}
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex items-center gap-3">
              <MeyAnimatedAvatar
                size="sm"
                isTalking={true}
                showOnlineBadge={false}
                className="mt-0.5"
              />
              <div className="bg-white border border-purple-100 rounded-2xl px-4 py-3 shadow-xs flex items-center gap-2">
                <div className="flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-purple-500 animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-purple-500 animate-bounce delay-100" />
                  <span className="w-2 h-2 rounded-full bg-purple-500 animate-bounce delay-200" />
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  Menganalisis data workshop pabrik & toko mitra...
                </span>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Quick Action Prompt Chips */}
        <div className="bg-slate-50/80 border-t border-purple-100/70 p-3 overflow-x-auto shrink-0 flex items-center gap-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 pl-1">
            Analisis Cepat:
          </span>

          <button
            type="button"
            onClick={() => handleExecuteQuery('Bagaimana aktivitas dan antrean produksi SPK saya di pabrik saat ini?')}
            className="px-3 py-1.5 rounded-full bg-white border border-purple-200 hover:border-purple-400 hover:bg-purple-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 shrink-0 transition-all shadow-xs cursor-pointer"
          >
            <Boxes className="h-3.5 w-3.5 text-purple-600" />
            <span>Aktivitas SPK Pabrik</span>
          </button>

          <button
            type="button"
            onClick={() => handleExecuteQuery('Apakah ada kendala, delay pesanan, atau SPK yang mendekati deadline di workshop?')}
            className="px-3 py-1.5 rounded-full bg-white border border-amber-200 hover:border-amber-400 hover:bg-amber-50 text-amber-900 font-bold text-xs flex items-center gap-1.5 shrink-0 transition-all shadow-xs cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            <span>Cek Kendala & Deadline</span>
          </button>

          <button
            type="button"
            onClick={() => handleExecuteQuery('Berapa sisa piutang konsumen saya dan siapa saja yang belum melunasi pembayaran?')}
            className="px-3 py-1.5 rounded-full bg-white border border-rose-200 hover:border-rose-400 hover:bg-rose-50 text-rose-900 font-bold text-xs flex items-center gap-1.5 shrink-0 transition-all shadow-xs cursor-pointer"
          >
            <Users className="h-3.5 w-3.5 text-rose-600" />
            <span>Piutang Konsumen</span>
          </button>

          <button
            type="button"
            onClick={() => handleExecuteQuery('Berapa target penjualan saya bulan ini dan bagaimana cara naik ke level tier berikutnya?')}
            className="px-3 py-1.5 rounded-full bg-white border border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50 text-indigo-900 font-bold text-xs flex items-center gap-1.5 shrink-0 transition-all shadow-xs cursor-pointer"
          >
            <TrendingUp className="h-3.5 w-3.5 text-indigo-600" />
            <span>Target & Bonus Tier</span>
          </button>

          <button
            type="button"
            onClick={() => handleExecuteQuery('Berapa rincian omzet, laba bersih riil, dan margin profit toko saya?')}
            className="px-3 py-1.5 rounded-full bg-white border border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50 text-emerald-900 font-bold text-xs flex items-center gap-1.5 shrink-0 transition-all shadow-xs cursor-pointer"
          >
            <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
            <span>Performa Cuan & Omzet</span>
          </button>

          <button
            type="button"
            onClick={() => handleExecuteQuery('Bahan kain dan produk konveksi apa yang paling laris dengan margin profit tertinggi?')}
            className="px-3 py-1.5 rounded-full bg-white border border-purple-200 hover:border-purple-400 hover:bg-purple-50 text-purple-900 font-bold text-xs flex items-center gap-1.5 shrink-0 transition-all shadow-xs cursor-pointer"
          >
            <Shirt className="h-3.5 w-3.5 text-purple-600" />
            <span>Rekomendasi Kain Laris</span>
          </button>
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-white border-t border-purple-100 shrink-0">
          <form
            onSubmit={e => {
              e.preventDefault();
              handleExecuteQuery(inputQuery);
            }}
            className="flex items-center gap-2"
          >
            {/* Microphone Button (Speech to Text) */}
            <button
              type="button"
              onClick={toggleSpeechRecognition}
              className={`p-3 rounded-2xl transition-all cursor-pointer ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse shadow-md shadow-rose-500/30 ring-2 ring-rose-400'
                  : 'bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200'
              }`}
              title={isListening ? 'Mendengarkan suara Anda...' : 'Bicara lewat Mikrofon'}
            >
              {isListening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </button>

            {/* Text Input */}
            <input
              type="text"
              value={inputQuery}
              onChange={e => setInputQuery(e.target.value)}
              placeholder={isListening ? 'Mendengarkan suara Anda...' : 'Tanyakan aktivitas SPK, kendala workshop, piutang, atau target toko...'}
              className="flex-1 bg-slate-50 border border-purple-100 focus:border-purple-500 focus:bg-white focus:outline-none rounded-2xl px-4 py-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 transition-all"
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={!inputQuery.trim() || isTyping}
              className="px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-700 to-indigo-600 hover:from-purple-800 hover:to-indigo-700 disabled:opacity-50 text-white font-black text-xs sm:text-sm flex items-center gap-2 transition-all shadow-md shadow-purple-700/20 active:scale-95 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Kirim</span>
              <Send className="h-4 w-4" />
            </button>
          </form>
          <div className="flex items-center justify-between pt-2 px-1 text-[10px] text-slate-400">
            <span>Koneksi Real-time ERP Workshop Pabrik & Toko Mitra</span>
            <span>CS Pabrik: <strong>0821-2563-3154</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};
