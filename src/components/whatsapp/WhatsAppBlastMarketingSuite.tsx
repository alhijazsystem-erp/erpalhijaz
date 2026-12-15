'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Send,
  ShieldCheck,
  Clock,
  Shuffle,
  Users,
  AlertTriangle,
  Play,
  Pause,
  StopCircle,
  CheckCircle2,
  XCircle,
  Sparkles,
  Smartphone,
  RefreshCw,
  FileText,
  History,
  Eye,
  Sliders,
  ChevronDown,
  ChevronUp,
  Award,
  Filter,
  Check,
  HelpCircle
} from 'lucide-react';
import { BlastCustomerContact, BlastCampaignConfig } from '@/lib/whatsappBlastService';

const PRESET_TEMPLATES = [
  {
    name: 'Promo Repeat Order (Diskon Khusus)',
    template: `{sapaan} Kak *{nama}*! 👋\n\n{Bagaimana kabarnya hari ini? Semoga sehat dan lancar selalu usahanya ya!|Kabar baik ya Kak, semoga aktivitasnya dilancarkan selalu!}\n\n{Mengingat pesanan {produk} Kakak sebelumnya,|Melanjutkan pesanan seragam/pakaian custom yang pernah dibuat di AL HIJAZ,}\n{kami dari Tim Marketing AL HIJAZ GARMENT|kami dari AL HIJAZ GARMENT PRODUCTION} ingin mengabarkan bahwa {bulan ini kami membuka promo potongan harga spesial 10%|ada voucher diskon repeat order khusus pelanggan setia}.\n\n📋 *Katalog produk terbaru & estimasi harga*: https://www.alhijaz-management-system.com/katalog\n💬 Mau konsultasi desain atau tanya bahan langsung balas pesan ini ya Kak 😊\n\n_Ketik STOP jika tidak berkenan menerima info ini ya Kak 🙏_`,
  },
  {
    name: 'Follow-Up Kepuasan Pelanggan & Katalog Baru',
    template: `{sapaan} Kak *{nama}* dari *{instansi}*! ✨\n\n{Terima kasih banyak telah menjadi bagian dari keluarga besar AL HIJAZ GARMENT.|Terima kasih atas kepercayaannya selama ini memesan kebutuhan konveksi di AL HIJAZ.}\n\n{Apakah hasil {produk} kemarin memuaskan dan nyaman dipakai?|Semoga pakaian custom pesanan kemarin awet dan disukai seluruh tim ya Kak!}\n\nJika ke depan ada agenda acara, seragam kerja baru, kaos event, atau jersey custom, {kami siap bantu siapkan visual mockup 3D gratis dalam hitungan jam|tim desainer kami siap buatkan desain proofing terbaik}.\n\n🔗 Website Resmi: www.alhijaz-management-system.com\n\n_Ketik STOP jika ingin berhenti berlangganan info promo 🙏_`,
  },
  {
    name: 'Pemberitahuan Promo Musiman / Event Instansi',
    template: `{sapaan} Kak *{nama}*! 👕✨\n\n{Pemberitahuan singkat dari AL HIJAZ GARMENT Bandung:|Kabar baik untuk rekan-rekan di {instansi}:}\n\n{Mendekati periode agenda akhir tahun,|Menjelang jadwal pembuatan seragam organisasi/perusahaan,}\n{kapasitas mesin bordir & sablon kami saat ini siap menerima order skala 24 hingga 5.000 pcs dengan jaminan tepat waktu.|slot produksi workshop AL HIJAZ sudah dibuka untuk jadwal pengiriman kilat.}\n\n{Boleh kami kirimkan e-katalog dan daftar sampel kain terbarunya Kak?|Silakan hubungi kami untuk dapat penawaran harga pabrik langsung.}\n\nSalam hangat,\n*Tim AL HIJAZ GARMENT*\n\n_Ketik STOP jika tidak berkenan menerima pesan ini 🙏_`,
  },
];

export const WhatsAppBlastMarketingSuite: React.FC = () => {
  // Tab UI State
  const [activeTab, setActiveTab] = useState<'campaign' | 'contacts' | 'history'>('campaign');

  // Database Contacts State
  const [contacts, setContacts] = useState<BlastCustomerContact[]>([]);
  const [isLoadingContacts, setIsLoadingContacts] = useState<boolean>(true);
  const [historyList, setHistoryList] = useState<any[]>([]);

  // Selection & Segment State
  const [selectedSegment, setSelectedSegment] = useState<'ALL' | 'VIP' | 'REPEAT' | 'NEW' | 'MANUAL'>('ALL');
  const [selectedContactIds, setSelectedContactIds] = useState<Set<string>>(new Set());
  const [manualInputNumbers, setManualInputNumbers] = useState<string>('');

  // Campaign Configuration State
  const [campaignName, setCampaignName] = useState<string>('Kampanye Promo Pelanggan AL HIJAZ');
  const [senderChoice, setSenderChoice] = useState<'auto_rotate' | 'admin1' | 'admin2'>('auto_rotate');
  const [messageTemplate, setMessageTemplate] = useState<string>(PRESET_TEMPLATES[0].template);

  // Anti-Banned Safety Settings
  const [delayMin, setDelayMin] = useState<number>(15);
  const [delayMax, setDelayMax] = useState<number>(35);
  const [batchPauseEvery, setBatchPauseEvery] = useState<number>(15);
  const [batchPauseMinutes, setBatchPauseMinutes] = useState<number>(3);
  const [includeOptOut, setIncludeOptOut] = useState<boolean>(true);
  const [showAntiBannedDetails, setShowAntiBannedDetails] = useState<boolean>(false);

  // Spintax Preview State
  const [previewVariations, setPreviewVariations] = useState<string[]>([]);
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);

  // Test Send Single State
  const [testPhoneNumber, setTestPhoneNumber] = useState<string>('');
  const [isSendingTest, setIsSendingTest] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  // Execution Engine State
  const [isBlasting, setIsBlasting] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [successCount, setSuccessCount] = useState<number>(0);
  const [failCount, setFailCount] = useState<number>(0);
  const [currentCountdown, setCurrentCountdown] = useState<number>(0);
  const [liveLogList, setLiveLogList] = useState<Array<{
    id: string;
    phone: string;
    name: string;
    sender: string;
    status: 'SUCCESS' | 'FAILED' | 'WAITING' | 'COOLDOWN';
    time: string;
    textSample: string;
  }>>([]);

  const isBlastingRef = useRef(false);
  const isPausedRef = useRef(false);
  isBlastingRef.current = isBlasting;
  isPausedRef.current = isPaused;

  // Fetch Database Contacts & History
  const fetchContactsAndHistory = async () => {
    try {
      setIsLoadingContacts(true);
      const res = await fetch('/api/whatsapp/blast');
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setContacts(json.contacts || []);
          setHistoryList(json.history || []);
          // Pilih semua kontak secara default
          const allIds = new Set<string>((json.contacts || []).map((c: BlastCustomerContact) => c.id));
          setSelectedContactIds(allIds);
        }
      }
    } catch (e) {
      console.warn('Gagal memuat kontak:', e);
    } finally {
      setIsLoadingContacts(false);
    }
  };

  useEffect(() => {
    fetchContactsAndHistory();
  }, []);

  // Filtered Contacts based on segment
  const filteredContacts = useMemo(() => {
    if (selectedSegment === 'ALL') return contacts;
    if (selectedSegment === 'VIP') return contacts.filter((c) => c.segment === 'VIP');
    if (selectedSegment === 'REPEAT') return contacts.filter((c) => c.segment === 'REPEAT');
    if (selectedSegment === 'NEW') return contacts.filter((c) => c.segment === 'NEW');
    return [];
  }, [contacts, selectedSegment]);

  // Recipient queue count
  const effectiveRecipients = useMemo(() => {
    if (selectedSegment === 'MANUAL') {
      const lines = manualInputNumbers
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      return lines.map((line, idx) => {
        const parts = line.split(/[,;\t]/);
        const name = parts[0]?.trim() || `Kontak ${idx + 1}`;
        const rawPhone = parts[1]?.trim() || parts[0]?.trim() || '';
        const phone = rawPhone.replace(/\D/g, '').replace(/^0/, '62');
        return {
          id: `manual-${idx}`,
          name,
          phone,
          displayPhone: rawPhone,
          segment: 'MANUAL' as const,
          totalOrders: 0,
          totalSpend: 0,
        };
      }).filter((c) => c.phone.length >= 10);
    }
    return filteredContacts.filter((c) => selectedContactIds.has(c.id));
  }, [selectedSegment, manualInputNumbers, filteredContacts, selectedContactIds]);

  // Generate Spintax Live Variations Preview
  const handleGeneratePreview = async () => {
    try {
      setIsLoadingPreview(true);
      const sample = effectiveRecipients[0] || {
        name: 'Ardiansyah Pratama',
        organization: 'Dinas Pemuda & Olahraga',
        latestProduct: 'Kemeja PDH Bordir Komputer',
        latestOrderNumber: 'SPK-2026-081',
      };

      const res = await fetch('/api/whatsapp/blast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'preview_spintax',
          template: messageTemplate,
          contact: sample,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && json.variations) {
          setPreviewVariations(json.variations);
        }
      }
    } catch (e) {
      console.warn('Gagal preview spintax:', e);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      handleGeneratePreview();
    }, 600);
    return () => clearTimeout(timer);
  }, [messageTemplate, effectiveRecipients]);

  // Test Kirim Pesan Tunggal ke Nomor Pribadi / Testing
  const handleSendTestMessage = async () => {
    if (!testPhoneNumber) {
      alert('Masukkan nomor WhatsApp tujuan uji coba terlebih dahulu');
      return;
    }
    try {
      setIsSendingTest(true);
      setTestResult(null);

      // Generate teks sampel dengan Spintax
      const sampleContact = {
        name: 'Budi (Tester)',
        organization: 'AL HIJAZ GARMENT Internal',
        latestProduct: 'Sample Pesanan Uji Coba',
        latestOrderNumber: 'TEST-001',
      };

      const res = await fetch('/api/whatsapp/blast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_single',
          targetPhone: testPhoneNumber,
          customerName: 'Tester AL HIJAZ',
          messageText: previewVariations[0] || messageTemplate,
          senderChoice,
          indexInQueue: 0,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setTestResult(`✅ Berhasil terkirim via ${json.delivery?.senderUsed || 'Gateway WA'}! Cek WhatsApp nomor ${testPhoneNumber}`);
      } else {
        setTestResult(`❌ Gagal: ${json.error || 'Server menolak pengiriman'}`);
      }
    } catch (err: any) {
      setTestResult(`❌ Error koneksi: ${err.message}`);
    } finally {
      setIsSendingTest(false);
    }
  };

  // Helper Sleep / Delay
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  // Toggle Pause/Resume
  const handleTogglePause = () => {
    setIsPaused((prev) => !prev);
  };

  // Stop Blast
  const handleStopBlast = () => {
    if (confirm('Apakah Anda yakin ingin menghentikan kampanye broadcast ini sekarang?')) {
      setIsBlasting(false);
      setIsPaused(false);
    }
  };

  // Eksekusi Mesin Blast Utama (Looping dengan Smart Delay & Batch Cooldown)
  const handleStartBlast = async () => {
    if (effectiveRecipients.length === 0) {
      alert('Tidak ada penerima yang dipilih! Pilih minimal 1 kontak pelanggan.');
      return;
    }

    const confirmMsg =
      `Mulai Broadcast WhatsApp?\n\n` +
      `• Total Penerima: ${effectiveRecipients.length} Konsumen\n` +
      `• Smart Delay: Jeda acak ${delayMin} - ${delayMax} detik antar pesan\n` +
      `• Cooldown: Istirahat ${batchPauseMinutes} menit setiap ${batchPauseEvery} pesan\n` +
      `• Pengirim: ${senderChoice === 'auto_rotate' ? 'Rotasi 50:50 Admin 1 & 2' : senderChoice}\n` +
      `• Proteksi: Spintax 100% aktif (kata-kata tiap pesan berbeda)\n\n` +
      `Apakah Anda ingin memulai sekarang?`;

    if (!confirm(confirmMsg)) return;

    setIsBlasting(true);
    setIsPaused(false);
    setCurrentIndex(0);
    setSuccessCount(0);
    setFailCount(0);
    setLiveLogList([]);

    let sCount = 0;
    let fCount = 0;

    for (let i = 0; i < effectiveRecipients.length; i++) {
      // Periksa apakah dihentikan di tengah jalan
      if (!isBlastingRef.current) break;

      // Periksa apakah sedang di-pause
      while (isPausedRef.current && isBlastingRef.current) {
        await sleep(1000);
      }
      if (!isBlastingRef.current) break;

      const contact = effectiveRecipients[i];
      setCurrentIndex(i + 1);

      // 1. Personalisasi Teks dengan Spintax unik untuk konsumen ini
      // Request variasi baru dari backend agar unik
      let msgToSend = messageTemplate;
      try {
        const pRes = await fetch('/api/whatsapp/blast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'preview_spintax',
            template: messageTemplate,
            contact,
          }),
        });
        const pJson = await pRes.json();
        if (pJson.success && pJson.variations?.length) {
          msgToSend = pJson.variations[0];
        }
      } catch {}

      // 2. Kirim pesan ke API
      try {
        const sendRes = await fetch('/api/whatsapp/blast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'send_single',
            targetPhone: contact.phone,
            customerName: contact.name,
            messageText: msgToSend,
            senderChoice,
            indexInQueue: i,
          }),
        });

        const sendJson = await sendRes.json();
        if (sendJson.success) {
          sCount++;
          setSuccessCount(sCount);
          setLiveLogList((prev) => [
            {
              id: `log-${Date.now()}-${i}`,
              phone: contact.phone,
              name: contact.name,
              sender: sendJson.delivery?.senderUsed || 'Admin WA',
              status: 'SUCCESS',
              time: new Date().toLocaleTimeString('id-ID'),
              textSample: msgToSend.slice(0, 50) + '...',
            },
            ...prev.slice(0, 49),
          ]);
        } else {
          fCount++;
          setFailCount(fCount);
          setLiveLogList((prev) => [
            {
              id: `log-${Date.now()}-${i}`,
              phone: contact.phone,
              name: contact.name,
              sender: 'Gagal',
              status: 'FAILED',
              time: new Date().toLocaleTimeString('id-ID'),
              textSample: sendJson.error || 'Gagal kirim',
            },
            ...prev.slice(0, 49),
          ]);
        }
      } catch (err: any) {
        fCount++;
        setFailCount(fCount);
      }

      // Jika ini pesan terakhir, keluar loop
      if (i === effectiveRecipients.length - 1) break;

      // 3. Cek Batch Cooldown (misal tiap 15 pesan, istirahat 3 menit)
      if ((i + 1) % batchPauseEvery === 0) {
        const cooldownSeconds = batchPauseMinutes * 60;
        for (let cd = cooldownSeconds; cd > 0; cd--) {
          if (!isBlastingRef.current) break;
          while (isPausedRef.current && isBlastingRef.current) {
            await sleep(1000);
          }
          setCurrentCountdown(cd);
          await sleep(1000);
        }
        setCurrentCountdown(0);
      } else {
        // 4. Smart Delay acak antara delayMin dan delayMax detik (misal 18s, 27s, 31s)
        const randomDelay = Math.floor(Math.random() * (delayMax - delayMin + 1)) + delayMin;
        for (let cd = randomDelay; cd > 0; cd--) {
          if (!isBlastingRef.current) break;
          while (isPausedRef.current && isBlastingRef.current) {
            await sleep(1000);
          }
          setCurrentCountdown(cd);
          await sleep(1000);
        }
        setCurrentCountdown(0);
      }
    }

    setIsBlasting(false);
    setIsPaused(false);

    // 5. Simpan ke riwayat kampanye
    try {
      await fetch('/api/whatsapp/blast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_history',
          campaignName,
          totalRecipients: effectiveRecipients.length,
          successCount: sCount,
          failedCount: fCount,
          senderOption: senderChoice,
          sampleMessage: previewVariations[0] || messageTemplate,
        }),
      });
      fetchContactsAndHistory();
    } catch {}

    alert(`🎉 Selesai! Broadcast telah berhasil dieksekusi.\n\n• Berhasil: ${sCount}\n• Gagal: ${fCount}`);
  };

  return (
    <div className="space-y-4">
      {/* ========================================================================= */}
      {/* HEADER UTAMA & STATUS PROTEKSI ANTI-BANNED                                */}
      {/* ========================================================================= */}
      <div className="rounded-3xl bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 p-5 sm:p-6 text-white border border-emerald-900/60 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-8 w-48 h-48 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-lg shadow-emerald-500/30">
                <Send className="h-5 w-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2">
                <span>WhatsApp Marketing & Broadcast Suite</span>
              </h2>
              {/* Badge 100% Anti-Banned */}
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>7-PILAR ANTI-BLOKIR AKTIF</span>
              </div>
            </div>
            <p className="text-xs text-emerald-200/90 font-medium">
              Kirim promosi & follow-up massal ke pelanggan riil ERP secara aman dengan algoritma Smart Delay, Spintax Dinamis, & Rotasi Pengirim.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('campaign')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'campaign'
                  ? 'bg-emerald-500 text-white shadow-md'
                  : 'bg-white/10 text-emerald-200 hover:bg-white/20'
              }`}
            >
              Buat Broadcast
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('contacts')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'contacts'
                  ? 'bg-emerald-500 text-white shadow-md'
                  : 'bg-white/10 text-emerald-200 hover:bg-white/20'
              }`}
            >
              Database ({contacts.length} Pelanggan)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-emerald-500 text-white shadow-md'
                  : 'bg-white/10 text-emerald-200 hover:bg-white/20'
              }`}
            >
              Riwayat
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: FORM BUAT BROADCAST / KAMPANYE                                     */}
      {/* ========================================================================= */}
      {activeTab === 'campaign' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Kolom Kiri: Pengaturan Pesan, Target, & Anti-Banned (7 Kolom) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Kartu 1: Info Kampanye & Pengirim */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <Sliders className="h-4 w-4 text-emerald-600" />
                1. Pengaturan Kampanye & Jalur Pengirim
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Nama Kampanye Broadcast
                  </label>
                  <input
                    type="text"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="Contoh: Promo Repeat Order Kemeja & Jaket"
                    className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 focus:outline-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Nomor Pengirim (Sender Rotation)
                  </label>
                  <select
                    value={senderChoice}
                    onChange={(e: any) => setSenderChoice(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus:outline-emerald-500"
                  >
                    <option value="auto_rotate">✨ Rotasi 50:50 (Admin 1 & Admin 2) - Paling Aman</option>
                    <option value="admin1">Admin 1 (0831-7310-3143)</option>
                    <option value="admin2">Admin 2 (0821-2563-3154)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Kartu 2: Pemilihan Target Penerima */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2">
                  <Users className="h-4 w-4 text-indigo-600" />
                  2. Pilih Target Penerima ({effectiveRecipients.length} Terpilih)
                </h3>
                <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {contacts.length} Pelanggan di Database
                </span>
              </div>

              {/* Segment Pill Switcher */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'ALL', label: `Semua Pelanggan (${contacts.length})` },
                  { id: 'VIP', label: `Pelanggan VIP (≥3 Order / ≥Rp 5Jt)` },
                  { id: 'REPEAT', label: `Repeat Order (2x Order)` },
                  { id: 'NEW', label: `Pelanggan Baru (1x Order)` },
                  { id: 'MANUAL', label: `Input / Tempel Manual` },
                ].map((seg) => (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => setSelectedSegment(seg.id as any)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      selectedSegment === seg.id
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {seg.label}
                  </button>
                ))}
              </div>

              {/* Jika Manual Input dipilih */}
              {selectedSegment === 'MANUAL' && (
                <div className="mt-2 space-y-1">
                  <label className="text-[11px] font-medium text-slate-500">
                    Tempel daftar nomor HP (Format: <code>Nama, Nomor</code> per baris, contoh: <code>Budi, 081234567890</code>)
                  </label>
                  <textarea
                    rows={4}
                    value={manualInputNumbers}
                    onChange={(e) => setManualInputNumbers(e.target.value)}
                    placeholder="Budi Santoso, 08123456789&#10;Agus Pratama, 08219876543"
                    className="w-full text-xs font-mono p-2.5 border border-slate-200 rounded-xl focus:outline-emerald-500"
                  />
                </div>
              )}
            </div>

            {/* Kartu 3: Template Pesan & Spintax Generator */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2">
                  <Shuffle className="h-4 w-4 text-purple-600" />
                  3. Template Pesan & Variasi Spintax (Anti-Blokir)
                </h3>
                <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  Spintax Aktif
                </span>
              </div>

              {/* Preset Templates Dropdown / Buttons */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-500">Gunakan Preset:</span>
                {PRESET_TEMPLATES.map((tmpl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setMessageTemplate(tmpl.template)}
                    className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 border border-slate-200 transition-all cursor-pointer"
                  >
                    {tmpl.name}
                  </button>
                ))}
              </div>

              {/* Quick Variable Inserters */}
              <div className="flex items-center gap-1.5 flex-wrap p-2 rounded-xl bg-slate-50 border border-slate-100 text-[10px]">
                <span className="font-bold text-slate-600">Klik Variabel:</span>
                {[
                  { tag: '{nama}', desc: 'Nama Depan Konsumen' },
                  { tag: '{sapaan}', desc: 'Pagi/Siang/Sore Otomatis' },
                  { tag: '{instansi}', desc: 'Nama Instansi/Komunitas' },
                  { tag: '{produk}', desc: 'Produk Terakhir' },
                  { tag: '{no_spk}', desc: 'Nomor SPK Terakhir' },
                ].map((v) => (
                  <button
                    key={v.tag}
                    type="button"
                    onClick={() => setMessageTemplate((prev) => prev + ` ${v.tag}`)}
                    className="bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-mono font-bold px-2 py-0.5 rounded cursor-pointer"
                    title={v.desc}
                  >
                    {v.tag}
                  </button>
                ))}
              </div>

              <textarea
                rows={8}
                value={messageTemplate}
                onChange={(e) => setMessageTemplate(e.target.value)}
                placeholder="Tulis draf pesan WhatsApp... Gunakan format {Kata1|Kata2|Kata3} agar kalimat tidak kembar."
                className="w-full text-xs font-mono p-3 border border-slate-200 rounded-xl focus:outline-emerald-500 leading-relaxed"
              />

              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                <HelpCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <b>Tips Spintax:</b> Gunakan kurung kurawal <code>{`{Halo|Selamat Siang|Salam hangat}`}</code>. Sistem akan mengacak kata-kata tersebut untuk setiap konsumen sehingga AI WhatsApp membaca pesan diketik secara manual oleh manusia.
                </span>
              </div>
            </div>

            {/* Kartu 4: Konfigurasi 7 Proteksi Anti-Banned (Accordion) */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm space-y-3">
              <div
                className="flex items-center justify-between cursor-pointer select-none"
                onClick={() => setShowAntiBannedDetails(!showAntiBannedDetails)}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  <span className="text-xs sm:text-sm font-black text-emerald-950 uppercase">
                    Parameter Keamanan Anti-Banned (Smart Delay & Cooldown)
                  </span>
                </div>
                <button type="button" className="text-emerald-700">
                  {showAntiBannedDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </div>

              {showAntiBannedDetails && (
                <div className="pt-3 border-t border-emerald-200/60 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Rentang Jeda Acak (Random Jittering)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={10}
                        max={60}
                        value={delayMin}
                        onChange={(e) => setDelayMin(Number(e.target.value))}
                        className="w-16 p-1.5 border border-slate-300 rounded text-center font-bold"
                      />
                      <span>s/d</span>
                      <input
                        type="number"
                        min={15}
                        max={120}
                        value={delayMax}
                        onChange={(e) => setDelayMax(Number(e.target.value))}
                        className="w-16 p-1.5 border border-slate-300 rounded text-center font-bold"
                      />
                      <span className="text-slate-500 font-medium">detik per pesan</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">Disarankan: 15–35 detik agar tidak terdeteksi spam bot.</p>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Batch Pause / Waktu Istirahat
                    </label>
                    <div className="flex items-center gap-2">
                      <span>Setiap</span>
                      <input
                        type="number"
                        min={5}
                        max={50}
                        value={batchPauseEvery}
                        onChange={(e) => setBatchPauseEvery(Number(e.target.value))}
                        className="w-14 p-1.5 border border-slate-300 rounded text-center font-bold"
                      />
                      <span>pesan, jeda</span>
                      <input
                        type="number"
                        min={1}
                        max={15}
                        value={batchPauseMinutes}
                        onChange={(e) => setBatchPauseMinutes(Number(e.target.value))}
                        className="w-14 p-1.5 border border-slate-300 rounded text-center font-bold"
                      />
                      <span>menit</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">Mencegah lonjakan frekuensi dalam rentang waktu singkat.</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Kolom Kanan: Live Spintax Preview & Control Console (5 Kolom) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Kartu Uji Coba (Test Send) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-emerald-600" />
                Uji Coba Kirim (Test Sebelum Broadcast)
              </h4>
              <p className="text-[11px] text-slate-500">
                Kirim 1 contoh pesan ke nomor WhatsApp Anda sendiri untuk melihat kerapian tampilan di layar HP:
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={testPhoneNumber}
                  onChange={(e) => setTestPhoneNumber(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="flex-1 text-xs font-bold border border-slate-200 rounded-xl px-3 py-2"
                />
                <button
                  type="button"
                  onClick={handleSendTestMessage}
                  disabled={isSendingTest}
                  className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSendingTest ? 'Mengirim...' : 'Kirim Tes'}
                </button>
              </div>
              {testResult && (
                <div className={`p-2 rounded-xl text-xs font-medium ${testResult.startsWith('✅') ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'}`}>
                  {testResult}
                </div>
              )}
            </div>

            {/* Kartu Pratinjau Variasi Spintax (Bagaimana Teks Tampil Berbeda) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                  <Eye className="h-4 w-4 text-purple-600" />
                  Pratinjau Variasi Unik ({previewVariations.length} Contoh)
                </h4>
                <button
                  type="button"
                  onClick={handleGeneratePreview}
                  disabled={isLoadingPreview}
                  className="text-[11px] font-bold text-purple-600 hover:text-purple-800 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`h-3 w-3 ${isLoadingPreview ? 'animate-spin' : ''}`} />
                  Acak Ulang
                </button>
              </div>
              <p className="text-[10px] text-slate-500">
                Berikut contoh variasi pesan yang akan diterima oleh penerima yang berbeda:
              </p>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {previewVariations.map((text, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed relative"
                  >
                    <span className="absolute top-2 right-2 text-[9px] font-bold font-mono px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                      Variasi #{idx + 1}
                    </span>
                    {text}
                  </div>
                ))}
              </div>
            </div>

            {/* KONTROL EKSEKUSI BROADCAST UTAMA */}
            <div className="rounded-2xl border border-emerald-300 bg-gradient-to-br from-emerald-500/10 via-white to-teal-500/10 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-slate-900 uppercase">
                    Konsol Eksekusi Siaran
                  </h4>
                  <span className="text-xs text-slate-500">
                    Siap mengirim ke <b className="text-emerald-700 font-bold">{effectiveRecipients.length}</b> konsumen
                  </span>
                </div>
                {isBlasting && (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-600 text-white animate-pulse">
                    SEDANG BERJALAN
                  </span>
                )}
              </div>

              {/* Progress & Countdown Bar saat Berjalan */}
              {isBlasting && (
                <div className="space-y-2 p-3 rounded-xl bg-white border border-emerald-200 shadow-2xs">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700">Progres: {currentIndex} / {effectiveRecipients.length}</span>
                    <span className="text-emerald-700">{Math.round((currentIndex / effectiveRecipients.length) * 100)}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-2.5 rounded-full transition-all duration-500"
                      style={{ width: `${(currentIndex / effectiveRecipients.length) * 100}%` }}
                    />
                  </div>

                  {currentCountdown > 0 && (
                    <div className="text-[11px] text-amber-700 font-bold text-center flex items-center justify-center gap-1.5 animate-pulse">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Jeda aman anti-banned: pesan berikutnya dalam {currentCountdown} detik...</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] font-medium pt-1 border-t border-slate-100">
                    <span className="text-emerald-700 font-bold">✅ Berhasil: {successCount}</span>
                    <span className="text-rose-600 font-bold">❌ Gagal: {failCount}</span>
                  </div>
                </div>
              )}

              {/* Tombol Start / Pause / Stop */}
              <div className="flex items-center gap-2">
                {!isBlasting ? (
                  <button
                    type="button"
                    onClick={handleStartBlast}
                    disabled={effectiveRecipients.length === 0}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black shadow-lg shadow-emerald-600/30 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    <span>Mulai Broadcast Sekarang ({effectiveRecipients.length} Kontak)</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Pause className="h-4 w-4" />
                      <span>{isPaused ? 'Lanjutkan (Resume)' : 'Jeda (Pause)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleStopBlast}
                      className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <StopCircle className="h-4 w-4" />
                      <span>Hentikan (Stop)</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: DATABASE KONTAK PELANGGAN ERP SIAP BLAST                           */}
      {/* ========================================================================= */}
      {activeTab === 'contacts' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase">
                Database Pelanggan Riil AL HIJAZ ERP
              </h3>
              <p className="text-[11px] text-slate-500">
                Kontak otomatis diekstrak dari riwayat pesanan SPK dengan nomor HP valid
              </p>
            </div>
            <button
              type="button"
              onClick={fetchContactsAndHistory}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingContacts ? 'animate-spin' : ''}`} />
              <span>Sinkronisasi Data Pesanan</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 uppercase font-bold text-[10px] border-b border-slate-200">
                <tr>
                  <th className="p-2.5 text-center w-12">No</th>
                  <th className="p-2.5">Nama Konsumen</th>
                  <th className="p-2.5">Nomor WhatsApp</th>
                  <th className="p-2.5 text-center">Segmen</th>
                  <th className="p-2.5 text-center">Total Order</th>
                  <th className="p-2.5">Pesanan Terakhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {contacts.length > 0 ? (
                  contacts.map((c, idx) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-2.5 text-center font-bold text-slate-400">{idx + 1}</td>
                      <td className="p-2.5 font-bold text-slate-900">
                        {c.name}
                        {c.organization && (
                          <span className="block text-[10px] text-slate-400 font-normal">{c.organization}</span>
                        )}
                      </td>
                      <td className="p-2.5 font-mono font-bold text-emerald-700">{c.displayPhone}</td>
                      <td className="p-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                          c.segment === 'VIP' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                          c.segment === 'REPEAT' ? 'bg-purple-100 text-purple-800 border border-purple-300' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {c.segment}
                        </span>
                      </td>
                      <td className="p-2.5 text-center font-bold text-slate-700">{c.totalOrders}x</td>
                      <td className="p-2.5">
                        <span className="text-slate-700 block truncate max-w-xs">{c.latestProduct || '-'}</span>
                        <span className="text-[10px] text-slate-400 block font-mono">{c.latestOrderNumber || '-'}</span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-400 italic">
                      Tidak ada data kontak pelanggan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: RIWAYAT KAMPANYE BROADCAST                                         */}
      {/* ========================================================================= */}
      {activeTab === 'history' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
          <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase flex items-center gap-2">
            <History className="h-4 w-4 text-emerald-600" />
            Riwayat Siaran WhatsApp Sebelumnya
          </h3>

          <div className="space-y-3">
            {historyList.length > 0 ? (
              historyList.map((hist) => (
                <div key={hist.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-xs font-black text-slate-900 block">{hist.name}</span>
                    <span className="text-[10px] text-slate-500 block">
                      {new Date(hist.timestamp).toLocaleString('id-ID')} &bull; Pengirim: <b className="uppercase">{hist.senderOption}</b>
                    </span>
                    <p className="text-[11px] text-slate-600 italic line-clamp-1 max-w-md">"{hist.sampleMessage}"</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg">
                      {hist.successCount} Terkirim
                    </span>
                    {hist.failedCount > 0 && (
                      <span className="text-xs font-bold text-rose-700 bg-rose-100 px-2.5 py-1 rounded-lg">
                        {hist.failedCount} Gagal
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-slate-400 text-xs py-8 italic">
                Belum ada riwayat broadcast yang tersimpan.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
