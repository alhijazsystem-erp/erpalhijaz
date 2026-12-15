'use client';

import React, { useState, useMemo } from 'react';
import { 
  Megaphone, 
  X, 
  Filter, 
  Send, 
  Copy, 
  Check, 
  Users, 
  Phone, 
  Sparkles,
  ShoppingBag,
  ExternalLink,
  MessageCircle,
  Clock
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { buildClassifiedCustomers, CustomerSegmentKey, CUSTOMER_SEGMENTS } from '@/lib/customerSegmentHelper';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';

interface CustomerBroadcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: MockOrder[];
}

interface BroadcastTemplate {
  id: string;
  title: string;
  badge: string;
  text: string;
}

const BROADCAST_TEMPLATES: BroadcastTemplate[] = [
  {
    id: 'promo_diskon',
    title: '🎉 Promo Diskon & Cashback Seragam Baru',
    badge: 'Diskon 10%',
    text: `Halo {nama} dari {organisasi}! ✨

Salam hangat dari AL HIJAZ GARMENT. Kami sedang menghadirkan PROMO SPESIAL BULAN INI untuk pembuatan seragam custom, kemeja PDH/PDL, polo shirt, dan kaos komunitas:

🎁 *DISKON UP TO 10% + CASHBACK PEMESANAN*
🎁 *FREE DESAIN MOCKUP 3D EKSKLUSIF*
🎁 *FREE STIKER & BENDERA KOMUNITAS/ORGANISASI*
🎁 *GARANSI 100% RETUR JIKA CACAT PRODUKSI*

Apakah dalam waktu dekat ada rencana pembuatan seragam untuk teman-teman di {organisasi}? Yuk konsultasikan bahan & desainnya sekarang dengan kami! 🙏👕`,
  },
  {
    id: 'follow_up_dp',
    title: '⚡ Follow-Up Kunci Jadwal Antrean (Reminder DP)',
    badge: 'Kunci Antrean',
    text: `Halo {nama} ({organisasi})! 🙏

Melanjutkan diskusi sebelumnya mengenai pesanan pakaian custom di AL HIJAZ GARMENT, saat ini antrean meja potong & jahit kami sudah mulai padat.

Untuk mengunci jadwal pengerjaan agar selesai tepat waktu dan tidak terkena lonjakan antrean, Kakak bisa amankan slot produksinya cukup dengan *DP 50%*.

Ada yang ingin disesuaikan kembali mengenai rincian ukuran atau penawarannya, Kak? Kami siap bantu! ✨`,
  },
  {
    id: 'promo_sekolah_kampus',
    title: '🏫 Promo Early Bird Seragam Sekolah & Angkatan Kampus',
    badge: 'Pelajar & Mahasiswa',
    text: `Halo {nama}! Salam untuk rekan-rekan di {organisasi} 🎓✨

Ada kabar gembira dari AL HIJAZ GARMENT! Menyambut agenda kegiatan organisasi & kepengurusan baru, kami menyediakan *Paket Early Bird Spesial Seragam Organisasi / BEM / HIMA / OSIS*:

✅ Free Sample Kain & Katalog Warna Asli
✅ Bordir Komputer Tajima Presisi & Tajam
✅ Bahan Dingin & Nyaman Dipakai (Japan Drill / Lacoste CVC / Combed 24s)
✅ Pembayaran Fleksibel & Invoice Resmi Ber-NPWP

Yuk kunci jadwalnya sebelum antrean produksi penuh! Bisa tanya-tanya dulu yaa Kak. 🙏`,
  },
  {
    id: 'reminder_pelunasan',
    title: '📦 Pemberitahuan Pesanan Beres QC Siap Kirim (Pelunasan)',
    badge: 'Siap Kirim',
    text: `Halo {nama} ({organisasi})! 🚚🎉

Kabar gembira! Pesanan pakaian custom Anda di AL HIJAZ GARMENT telah selesai diproduksi, lolos uji Quality Control, dan sudah dipacking rapi siap serah terima.

Mohon konfirmasi pelunasan sisa tagihan pesanan agar paket dapat segera diserahkan ke kurir ekspedisi pengiriman hari ini.

Terima kasih banyak atas kerjasamanya bermitra dengan AL HIJAZ GARMENT! 🙏📦`,
  },
];

export const CustomerBroadcastModal: React.FC<CustomerBroadcastModalProps> = ({
  isOpen,
  onClose,
  orders,
}) => {
  const [selectedSegment, setSelectedSegment] = useState<CustomerSegmentKey>('ALL');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('promo_diskon');
  const [customText, setCustomText] = useState<string>('');
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const allCustomers = useMemo(() => {
    return buildClassifiedCustomers(orders);
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    if (selectedSegment === 'ALL') return allCustomers;
    return allCustomers.filter((c) => c.segment === selectedSegment);
  }, [allCustomers, selectedSegment]);

  const activeTemplate = useMemo(() => {
    return BROADCAST_TEMPLATES.find((t) => t.id === selectedTemplateId) || BROADCAST_TEMPLATES[0];
  }, [selectedTemplateId]);

  const getPersonalizedText = (customerName: string, orgName: string) => {
    const raw = isCustomMode ? customText : activeTemplate.text;
    const finalName = customerName || 'Kakak';
    const finalOrg = orgName && orgName !== '-' ? orgName : 'Organisasi/Perusahaan Kakak';
    return raw.replace(/\{nama\}/g, finalName).replace(/\{organisasi\}/g, finalOrg);
  };

  const handleSendWa = (phone: string, customerName: string, orgName: string) => {
    const msg = getPersonalizedText(customerName, orgName);
    const link = createWhatsAppDirectLink(phone, msg);
    window.open(link, '_blank');
  };

  const handleCopyPersonalized = (id: string, customerName: string, orgName: string) => {
    const msg = getPersonalizedText(customerName, orgName);
    navigator.clipboard.writeText(msg);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden font-sans text-slate-800">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-emerald-900 via-teal-950 to-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                <span>Broadcast & Follow-Up WhatsApp Konsumen</span>
                <span className="text-[10px] bg-emerald-400 text-slate-950 font-black px-2 py-0.5 rounded-full uppercase">
                  Marketing Hub
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Kirim promo, follow-up DP & penawaran langsung terhubung ke WhatsApp Marketing
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content (2 Kolom: Pilih Template & Daftar Penerima) */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* KOLOM KIRI: PILIH TEMPLATE & PESAN (5 Kolom) */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                1. Pilih Template Pesan Promo & Follow Up:
              </label>
              <div className="space-y-2">
                {BROADCAST_TEMPLATES.map((tmpl) => {
                  const active = !isCustomMode && selectedTemplateId === tmpl.id;
                  return (
                    <button
                      key={tmpl.id}
                      type="button"
                      onClick={() => {
                        setIsCustomMode(false);
                        setSelectedTemplateId(tmpl.id);
                      }}
                      className={`w-full p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-emerald-600 bg-emerald-50/70 shadow-xs ring-1 ring-emerald-500'
                          : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${active ? 'text-emerald-950' : 'text-slate-800'}`}>
                          {tmpl.title}
                        </span>
                        <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 shrink-0">
                          {tmpl.badge}
                        </span>
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setIsCustomMode(true)}
                  className={`w-full p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    isCustomMode
                      ? 'border-emerald-600 bg-emerald-50/70 shadow-xs ring-1 ring-emerald-500'
                      : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className={`text-xs font-bold block ${isCustomMode ? 'text-emerald-950' : 'text-slate-800'}`}>
                    ✍️ Tulis Pesan Broadcast Sendiri (Kustom)
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Gunakan tag {'{nama}'} dan {'{organisasi}'} untuk sapaan otomatis
                  </span>
                </button>
              </div>
            </div>

            {/* Preview Teks Template */}
            <div className="p-3.5 rounded-2xl bg-slate-100/80 border border-slate-200">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 block mb-1">
                Preview Teks Template:
              </span>
              {isCustomMode ? (
                <textarea
                  rows={6}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Ketik pesan kustom di sini... Contoh: Halo {nama} dari {organisasi}, kami ada promo spesial..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              ) : (
                <p className="text-xs text-slate-700 whitespace-pre-line max-h-48 overflow-y-auto leading-relaxed font-sans bg-white p-3 rounded-xl border border-slate-200">
                  {activeTemplate.text}
                </p>
              )}
            </div>
          </div>

          {/* KOLOM KANAN: DAFTAR KONSUMEN & AKSI 1-CLICK WA (7 Kolom) */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
            <div>
              {/* Filter Segmen Konsumen */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                    2. Filter Target Konsumen ({filteredCustomers.length} Penerima)
                  </h3>
                  <p className="text-[11px] text-slate-500">Pilih kelompok konsumen untuk follow-up tepat sasaran</p>
                </div>
              </div>

              {/* Segment Pills */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {(Object.keys(CUSTOMER_SEGMENTS) as CustomerSegmentKey[]).map((segKey) => {
                  const meta = CUSTOMER_SEGMENTS[segKey];
                  const active = selectedSegment === segKey;
                  const count = segKey === 'ALL' 
                    ? allCustomers.length 
                    : allCustomers.filter((c) => c.segment === segKey).length;

                  return (
                    <button
                      key={segKey}
                      type="button"
                      onClick={() => setSelectedSegment(segKey)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span>{meta.icon}</span>
                      <span>{segKey === 'ALL' ? 'Semua' : segKey}</span>
                      <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Daftar Konsumen */}
              <div className="max-h-[380px] overflow-y-auto space-y-2 border border-slate-200 rounded-2xl p-2 bg-slate-50/50">
                {filteredCustomers.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    Belum ada konsumen pada segmen ini.
                  </div>
                ) : (
                  filteredCustomers.map((cust) => {
                    const segMeta = CUSTOMER_SEGMENTS[cust.segment] || CUSTOMER_SEGMENTS.UMUM;
                    const isCopied = copiedId === cust.id;

                    return (
                      <div
                        key={cust.id}
                        className="p-3 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 truncate">
                              {cust.name}
                            </span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${segMeta.badgeBg} ${segMeta.badgeBorder}`}>
                              {segMeta.icon} {cust.segment}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                            <span className="font-mono text-emerald-700 font-bold">{cust.phone}</span>
                            {cust.organization && cust.organization !== '-' && (
                              <span>&bull; {cust.organization}</span>
                            )}
                          </div>

                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {cust.totalOrders}x Order &bull; Total {cust.totalQtyPcs} Pcs ({cust.lastProduct})
                          </div>
                        </div>

                        {/* Tombol Aksi WA 1-Klik */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyPersonalized(cust.id, cust.name, cust.organization)}
                            title="Salin teks personal untuk konsumen ini"
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                          >
                            {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendWa(cust.phone, cust.name, cust.organization)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            <span>Kirim WA</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-500 text-center italic">
              💡 Pesan WhatsApp akan langsung dibuka di aplikasi WhatsApp HP / Web Anda tanpa membebani server.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};
