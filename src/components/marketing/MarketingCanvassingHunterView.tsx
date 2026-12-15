'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Target, 
  MapPin, 
  Building2, 
  GraduationCap, 
  School, 
  Compass, 
  Phone, 
  ExternalLink, 
  CheckCircle2, 
  Plus, 
  Search, 
  Filter, 
  TrendingUp, 
  Clock, 
  Flame, 
  Award,
  Navigation,
  FileText,
  Map,
  Compass as CompassIcon,
  Layers,
  Mail,
  Copy,
  Check,
  Send,
  Globe,
  Sparkles,
  FileCheck,
  BookOpen,
  Landmark,
  Printer,
  Download,
  Share2,
  Edit3,
  Save,
  RotateCcw,
  CheckSquare,
  Square,
  Eye,
  PackageCheck,
  Package,
  Layers as LayersIcon,
  Calculator,
  Zap
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { CanvassingTargetLead, JabarRegionZone, EducationLevel } from '@/app/api/marketing-canvassing/route';
import { DataTablePagination } from '@/components/common/DataTablePagination';

// =========================================================================
// DATA RESMI PERUSAHAAN & KATALOG PRODUK AL HIJAZ GARMENT
// =========================================================================
export const ARMEY_COMPANY_INFO = {
  name: 'AL HIJAZ GARMENT',
  brand: 'AL HIJAZ GARMENT',
  nib: '2009220008007',
  address: 'Jl. Kp baru no 38, Kel Cigending, RT/RW 003/005 Kec. Ujung Berung Kota Bandung',
  city: 'Kota Bandung, Jawa Barat',
  email: 'info@alhijaz-management-system.com',
  phone1: '0821-2563-3154',
  phone2: '+62 831-7310-3143',
  website: 'https://www.alhijaz-management-system.com',
  director: 'Ardiansyah Saputra, S.E.',
  directorRole: 'Direktur Utama',
  logoUrl: '/armey-official-emblem.png',
  logoWhiteUrl: '/armey-official-emblem.png',
};

export interface ArmeyCatalogItem {
  id: string;
  code: string;
  name: string;
  category: ('KAMPUS' | 'SMA_SMK' | 'SMP' | 'SD' | 'INSTANSI_PERUSAHAAN' | 'KOMUNITAS')[];
  image: string;
  badge: string;
  material: string;
  description: string;
  spec: string;
}

export const ARMEY_CATALOG_ITEMS: ArmeyCatalogItem[] = [
  {
    id: 'knv-001',
    code: 'KNV-001',
    name: 'Kemeja PDH / PDL Instansi & Kampus',
    category: ['KAMPUS', 'SMA_SMK', 'INSTANSI_PERUSAHAAN', 'KOMUNITAS'],
    image: '/images/catalog/knv-001.png',
    badge: 'Best Seller Organisasi',
    material: 'American Drill / Nagata Drill / Japan Drill',
    description: 'Kain tebal bertekstur kokoh, adem tidak kaku, jahitan rantai rapi, bordir komputer presisi tinggi logo dada & lengan.',
    spec: 'Min. Order 24 Pcs • Bordir Komputer • Free Desain Mockup',
  },
  {
    id: 'knv-006',
    code: 'KNV-006',
    name: 'Jas Almamater Kampus & Sekolah',
    category: ['KAMPUS', 'SMA_SMK', 'SMP'],
    image: '/images/catalog/knv-006.png',
    badge: 'Standar Universitas & OSIS',
    material: 'High Twist / Drill Nagata + Furing Dormeuil England',
    description: 'Pola slim fit elegan, furing penuh nyaman, kancing timbul kuningan berlogo, bantalan pundak busa busana resmi.',
    spec: 'Min. Order 30 Pcs • Kancing Cor Logam • Bordir Badge Komputer',
  },
  {
    id: 'knv-028',
    code: 'KNV-028',
    name: 'Jaket Varsity Angkatan (Wool Fleece x Leather)',
    category: ['SMA_SMK', 'KAMPUS', 'KOMUNITAS'],
    image: '/images/catalog/knv-028.png',
    badge: 'Favorit Angkatan & BEM',
    material: 'Heavy Cotton Fleece 280-330 GSM + Lengan Sintetis Oscar',
    description: 'Desain retro streetwear, rib katun elastis garis custom, aplikasi bordir toweling chenille timbul dan emblem nama angkatan.',
    spec: 'Min. Order 24 Pcs • Toweling Chenille • Kancing Snap Button',
  },
  {
    id: 'knv-034',
    code: 'KNV-034',
    name: 'Kaos Event & Angkatan Combed 24s/30s',
    category: ['SMA_SMK', 'KAMPUS', 'SMP', 'SD', 'KOMUNITAS', 'INSTANSI_PERUSAHAAN'],
    image: '/images/catalog/knv-034.png',
    badge: 'Pensi & Gathering Favorit',
    material: '100% Cotton Combed Reaktif 24s/30s Anti-Bakteri',
    description: 'Bahan super sejuk menyerap keringat maksimal, jahit rantai pundak standar ekspor, tidak susut dicuci berulang.',
    spec: 'Min. Order 24 Pcs • Sablon DTF / Plastisol • Rib Leher Double Stick',
  },
  {
    id: 'knv-035',
    code: 'KNV-035',
    name: 'Kaos Sablon DTF HD & Plastisol Halus',
    category: ['SMA_SMK', 'KAMPUS', 'KOMUNITAS'],
    image: '/images/catalog/knv-035.png',
    badge: 'Desain Grafis Rumit',
    material: 'Cotton Combed 24s + Direct-To-Film (DTF) Hot Peel Curing',
    description: 'Gradasi warna tidak terbatas, detail garis mikro sangat presisi, tahan cuci sikat dan tidak pecah/retak.',
    spec: 'Min. Order 12 Pcs • Full Color CMYK • Garansi Sablon 100%',
  },
  {
    id: 'knv-012',
    code: 'KNV-012',
    name: 'Rompi Kerja Lapangan / Safety & KKN',
    category: ['INSTANSI_PERUSAHAAN', 'KAMPUS', 'SMP', 'SD', 'KOMUNITAS'],
    image: '/images/catalog/knv-012.png',
    badge: 'Proyek, KKN & Outdoor',
    material: 'Taslan Waterproof / Baby Canvas / Drill + Furing Jaring',
    description: 'Multi kompartemen saku fungsional, resleting YKK awet, opsi pita scotlight reflektor menyala saat gelap.',
    spec: 'Min. Order 20 Pcs • Scotlight 3M • Bordir Komputer Otomatis',
  },
  {
    id: 'knv-037',
    code: 'KNV-037',
    name: 'Setelan Olahraga Sekolah (Training & Baju)',
    category: ['SD', 'SMP', 'SMA_SMK', 'INSTANSI_PERUSAHAAN'],
    image: '/images/catalog/knv-037.png',
    badge: 'Standar Kurikulum Olahraga',
    material: 'Atasan Dryfit / TC Katun Halus + Celana Lotto / Diadora Tebal',
    description: 'Sirkulasi udara cepat kering, elastis nyaman untuk senam dan olahraga outdoor, jahitan obras 4 benang anti jebol.',
    spec: 'Min. Order 24 Pcs • Free Sablon Logo Sekolah • Size Chart Lengkap',
  },
  {
    id: 'knv-039',
    code: 'KNV-039',
    name: 'Jersey Printing Sublim Full-Custom',
    category: ['SMA_SMK', 'KAMPUS', 'KOMUNITAS', 'SMP'],
    image: '/images/catalog/knv-039.png',
    badge: 'Futsal, Basket & Esports',
    material: 'Dryfit Milano / Benzema / Diadora Soft',
    description: 'Tinta sublimasi impor standar OEKO-TEX menyatu dengan serat kain, tidak luntur selamanya, warna cerah memukau.',
    spec: 'Min. Order 12 Pcs • Free Name-Set & Nomor • Desain Bebas',
  },
];

interface MarketingCanvassingHunterViewProps {
  currentRole: UserRole;
  onOpenOrderModal?: () => void;
  onOpenPriceSimulator?: () => void;
}

const TYPE_CONFIG: Record<string, { label: string; icon: any; badgeCls: string }> = {
  KAMPUS: { label: 'Kampus / Universitas', icon: GraduationCap, badgeCls: 'bg-purple-100 text-purple-800 border-purple-300' },
  SMA_SMK: { label: 'SMA & SMK', icon: School, badgeCls: 'bg-blue-100 text-blue-800 border-blue-300' },
  SMP: { label: 'SMP / MTs', icon: School, badgeCls: 'bg-cyan-100 text-cyan-800 border-cyan-300' },
  SD: { label: 'SD / MI', icon: School, badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  INSTANSI_PERUSAHAAN: { label: 'Instansi & BUMN', icon: Building2, badgeCls: 'bg-amber-100 text-amber-800 border-amber-300' },
  KOMUNITAS: { label: 'Komunitas & Klub', icon: Target, badgeCls: 'bg-rose-100 text-rose-800 border-rose-300' },
};

const STATUS_CONFIG = {
  BELUM_DIKUNJUNGI: { label: '01. Belum Dikunjungi', cls: 'bg-slate-100 text-slate-700 border-slate-300' },
  TERHUBUNG_PIC: { label: '02. Dapat Kontak PIC', cls: 'bg-amber-100 text-amber-800 border-amber-300' },
  SAMPEL_TERKIRIM: { label: '03. Sampel Diterima', cls: 'bg-blue-100 text-blue-800 border-blue-300' },
  PENAWARAN_HARGA: { label: '04. Negosiasi Harga', cls: 'bg-purple-100 text-purple-800 border-purple-300' },
  CLOSING_SPK: { label: '05. CLOSING SPK 🎉', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
};

const REGION_ZONES: {
  id: 'ALL' | JabarRegionZone;
  label: string;
  badge: string;
  desc: string;
  center: { lat: number; lng: number; span: number };
  gmapsQuery: string;
}[] = [
  {
    id: 'ALL',
    label: 'Semua Jawa Barat',
    badge: 'Jawa Barat',
    desc: 'Database seluruh SD, SMP, SMA, SMK, dan Kampus di 27 Kab/Kota Jawa Barat',
    center: { lat: -6.9147, lng: 107.6098, span: 0.8 },
    gmapsQuery: 'sekolah+kampus+universitas+jawa+barat',
  },
  {
    id: 'BANDUNG_RAYA',
    label: 'Bandung Raya',
    badge: 'Bandung & Cimahi',
    desc: 'Kota Bandung, Cimahi, Kab. Bandung, KBB (ITB, Unpad, UPI, SMAN 3, 5, SMKN 4)',
    center: { lat: -6.9020, lng: 107.6150, span: 0.08 },
    gmapsQuery: 'sekolah+kampus+universitas+bandung',
  },
  {
    id: 'BOGOR_DEPOK',
    label: 'Bogor, Depok & SMI',
    badge: 'Bodetabek & Sukabumi',
    desc: 'IPB Dramaga, UI Depok, SMAN 1 Bogor, SMAN 1 Depok, SMAN 1 Sukabumi',
    center: { lat: -6.5950, lng: 106.8000, span: 0.15 },
    gmapsQuery: 'sekolah+kampus+universitas+bogor+depok',
  },
  {
    id: 'BEKASI_KARAWANG',
    label: 'Bekasi & Karawang',
    badge: 'Kawasan Industri',
    desc: 'UNSIKA, UNISMA, SMAN 1 Bekasi, SMKN 1 Karawang, Purwakarta, Subang',
    center: { lat: -6.3200, lng: 107.2500, span: 0.15 },
    gmapsQuery: 'sekolah+kampus+universitas+bekasi+karawang',
  },
  {
    id: 'PRIANGAN_TIMUR',
    label: 'Priangan Timur',
    badge: 'Garut & Tasikmalaya',
    desc: 'Unpad Jatinangor, IPDN, UNSIL Tasik, UNIGA Garut, SMAN 1 Garut, Tasik',
    center: { lat: -7.2500, lng: 108.1000, span: 0.2 },
    gmapsQuery: 'sekolah+kampus+universitas+garut+tasikmalaya',
  },
  {
    id: 'CIREBON_PANTURA',
    label: 'Cirebon & Pantura',
    badge: 'Ciayumajakuning',
    desc: 'UGJ Cirebon, UNIKU Kuningan, SMAN 1 Cirebon, SMKN 1 Cirebon, Indramayu',
    center: { lat: -6.7200, lng: 108.5500, span: 0.15 },
    gmapsQuery: 'sekolah+kampus+universitas+cirebon',
  },
];

export const MarketingCanvassingHunterView: React.FC<MarketingCanvassingHunterViewProps> = ({
  currentRole,
  onOpenOrderModal,
  onOpenPriceSimulator,
}) => {
  const [leads, setLeads] = useState<CanvassingTargetLead[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedZone, setSelectedZone] = useState<'ALL' | JabarRegionZone>('ALL');
  const [subZoneFilter, setSubZoneFilter] = useState<string>('all');
  const [kemenagFilter, setKemenagFilter] = useState<string>('all');
  const [copiedEmails, setCopiedEmails] = useState<boolean>(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState<boolean>(false);
  const [activeTemplateTab, setActiveTemplateTab] = useState<'formal' | 'osis' | 'kampus' | 'sd_smp'>('formal');
  const [copiedTemplate, setCopiedTemplate] = useState<boolean>(false);
  const [proposalTargetLead, setProposalTargetLead] = useState<CanvassingTargetLead | null>(null);
  
  // State Edit & Tab Modal Proposal Resmi
  const [proposalModalTab, setProposalModalTab] = useState<'preview' | 'edit' | 'catalog'>('preview');
  const [customProposalData, setCustomProposalData] = useState<{
    letterNumber: string;
    dateFormatted: string;
    recipientTitle: string;
    institutionName: string;
    picSuffix: string;
    address: string;
    city: string;
    potentialProducts: string;
    estimatedQty: string;
    materialSpec: string;
    finishingSpec: string;
    customNotes: string;
    signerName: string;
    signerTitle: string;
    selectedCatalogIds: string[];
  } | null>(null);
  
  // Selected Lead & Modals
  const [selectedLead, setSelectedLead] = useState<CanvassingTargetLead | null>(null);
  const [isVisitModalOpen, setIsVisitModalOpen] = useState<boolean>(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // Form Kunjungan
  const [visitNotes, setVisitNotes] = useState<string>('');
  const [visitStatus, setVisitStatus] = useState<CanvassingTargetLead['status']>('TERHUBUNG_PIC');
  const [visitContactPerson, setVisitContactPerson] = useState<string>('');
  const [visitContactPhone, setVisitContactPhone] = useState<string>('');

  // Form Tambah Target Baru
  const [newLeadForm, setNewLeadForm] = useState({
    name: '',
    type: 'SMA_SMK' as EducationLevel,
    address: '',
    city: 'Kota Bandung',
    regionZone: 'BANDUNG_RAYA' as JabarRegionZone,
    email: '',
    instagram: '',
    potentialProducts: 'Jaket Angkatan & Kemeja PDH',
    estimatedQty: '250 Pcs',
    contactPerson: '',
    contactPhone: '',
    notes: '',
  });

  // Pagination Table
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const fetchLeads = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/marketing-canvassing');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setLeads(json.data);
          if (json.data.length > 0 && !selectedLead) {
            setSelectedLead(json.data[0]);
          }
        }
      }
    } catch (e) {
      console.warn('Gagal fetch canvassing leads:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const handleUpdateVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;

    try {
      const res = await fetch('/api/marketing-canvassing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_visit',
          id: selectedLead.id,
          updates: {
            status: visitStatus,
            contactPerson: visitContactPerson || selectedLead.contactPerson,
            contactPhone: visitContactPhone || selectedLead.contactPhone,
            notes: visitNotes || selectedLead.notes,
            lastVisitedBy: currentRole.toUpperCase(),
          }
        })
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setLeads(leads.map((l) => (l.id === selectedLead.id ? json.data : l)));
          setSelectedLead(json.data);
          setIsVisitModalOpen(false);
          alert('✓ Laporan hasil canvassing berhasil disimpan!');
        }
      }
    } catch (err) {
      alert('Gagal menyimpan laporan kunjungan.');
    }
  };

  const handleAddNewLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadForm.name.trim()) return;

    try {
      const res = await fetch('/api/marketing-canvassing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead: newLeadForm })
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setLeads([json.data, ...leads]);
          setSelectedLead(json.data);
          setIsAddModalOpen(false);
          setNewLeadForm({
            name: '',
            type: 'SMA_SMK',
            address: '',
            city: 'Kota Bandung',
            regionZone: 'BANDUNG_RAYA',
            email: '',
            instagram: '',
            potentialProducts: 'Jaket Angkatan & Kemeja PDH',
            estimatedQty: '250 Pcs',
            contactPerson: '',
            contactPhone: '',
            notes: '',
          });
          alert('✓ Target prospek sekolah/kampus baru berhasil didaftarkan!');
        }
      }
    } catch (e) {
      alert('Gagal menambah target prospek.');
    }
  };

  
  // Koleksi Template Email Pengajuan Proposal Resmi AL HIJAZ GARMENT
  const getProposalTemplates = (lead?: CanvassingTargetLead | null) => {
    const schoolName = lead?.name || '[Nama Sekolah / Kampus]';
    const address = lead?.address || '[Alamat Sekolah / Kota]';
    const products = lead?.potentialProducts || 'Seragam Olahraga, Jaket Angkatan, Kemeja PDH, Batik Sekolah';
    const targetEmail = lead?.email || 'email-tujuan@sekolah.sch.id';

    return {
      formal: {
        title: '01. Resmi & Formal (Kepsek / Wakasek / Pengadaan)',
        tag: 'Resmi Kemendikbud & Kemenag',
        subject: `SURAT PENAWARAN KERJASAMA KEMITRAAN PENGADAAN SERAGAM & APPAREL SEKOLAH T.A. 2026/2027 - AL HIJAZ GARMENT x ${schoolName}`,
        body: `Nomor       : 088/SPK-EXT/AL HIJAZ/X/2026
Lampiran    : 1 (Satu) Berkas Portofolio & Katalog Fisik (PDF)
Perihal     : Permohonan Kerjasama & Penawaran Pengadaan Seragam/Apparel Sekolah

Kepada Yth.
Bapak/Ibu Kepala Sekolah / Wakasek Kesiswaan & Tim Pengadaan
${schoolName}
di ${address}

Dengan hormat,

Semoga Bapak/Ibu senantiasa dalam keadaan sehat walafiat serta sukses dalam memimpin institusi pendidikan yang berprestasi.

Perkenalkan kami dari AL HIJAZ GARMENT, produsen garmen, konveksi, dan industri apparel modern berbasis di Bandung, Jawa Barat. Kami telah berpengalaman selama lebih dari 8 tahun dalam memproduksi seragam resmi sekolah, pakaian olahraga, batik identitas, wearpack kejuruan, jas almamater, serta jaket angkatan untuk ratusan institusi pendidikan di wilayah Jawa Barat dan nasional.

Bersama surat ini, kami bermaksud mengajukan penawaran kerjasama kemitraan pengadaan kebutuhan apparel dan seragam siswa untuk Tahun Ajaran 2026/2027 di ${schoolName}, khususnya untuk kebutuhan:
1. ${products}
2. Jaket Angkatan / Hoodie Kelulusan Kelas Akhir

Mengapa Memilih AL HIJAZ GARMENT sebagai Mitra Resmi Pengadaan:
1. LEGALITAS RESMI & BERBADAN HUKUM: Perusahaan kami berbadan hukum resmi (AL HIJAZ GARMENT) dengan NIB: 2009220008007, NPWP terdaftar, dan siap menerbitkan Faktur Pajak resmi serta SPK (Surat Perjanjian Kerja).
2. STANDAR KUALITAS GRADE-A: Menggunakan bahan kain bersertifikasi standar OEKO-TEX (adem, nyaman, tidak berbulu, dan tahan luntur).
3. TEKNOLOGI MODERN: Didukung mesin bordir komputer otomatis presisi tinggi dan sablon digital DTF/Plastisol bergaransi.
4. TEPAT WAKTU (ON-TIME DELIVERY): Kapasitas pabrik mencapai puluhan ribu pcs per bulan dengan jaminan kompensasi keterlambatan.
5. LAYANAN SAMPLE & DESAIN GRATIS: Kami siap mengirimkan sampel fisik kain (sample kit) dan membuatkan mockup visual 3D secara gratis tanpa dipungut biaya.

Sebagai bentuk komitmen, tim representatif kami siap hadir berkunjung ke ${schoolName} guna memperlihatkan sampel bahan fisik, katalog warna, dan mendiskusikan skema harga grosir terbaik yang fleksibel sesuai anggaran sekolah.

Bapak/Ibu dapat menghubungi layanan kemitraan kami melalui:
- WhatsApp Priority Sales : 0821-2563-3154 / +62 831-7310-3143
- Email Resmi             : info@alhijaz-management-system.com
- Website Resmi           : https://www.alhijaz-management-system.com
- Alamat Workshop         : Jl. Kp baru no 38, Kel Cigending, RT/RW 003/005 Kec. Ujung Berung Kota Bandung

Demikian surat penawaran ini kami sampaikan. Besar harapan kami dapat terjalin kerjasama yang saling menguntungkan demi menunjang kenyamanan belajar siswa-siswi ${schoolName}. Atas perhatian dan kesediaan Bapak/Ibu, kami ucapkan terima kasih.

Hormat kami,
AL HIJAZ GARMENT

Departemen Kemitraan & Penjualan Institusi
Email: info@alhijaz-management-system.com | Web: www.alhijaz-management-system.com`,
      },
      osis: {
        title: '02. Keren & Trendi (OSIS / MPK / Panitia Angkatan SMA-SMK)',
        tag: 'OSIS & Gen-Z',
        subject: `🔥 SPESIAL PROPOSAL JAKET ANGKATAN & MERCHANDISE EVENT - AL HIJAZ GARMENT x ${schoolName}`,
        body: `Halo Guys! / Salam Hangat untuk Pengurus OSIS, MPK & Panitia Angkatan
${schoolName}

Apa kabar teman-teman panitia? Semoga persiapan agenda sekolah dan event kalian lancar terus ya!

Kenalin kami dari AL HIJAZ GARMENT (@alhijazgarment) – konveksi & apparel vendor asal Bandung yang biasa pegang jaket angkatan keren buat SMA & SMK favorit se-Jawa Barat (seperti SMAN 3 Bandung, SMAN 5, SMAN 1 Bogor, SMKN 1 Cimahi, dan puluhan sekolah lainnya).

Kami melihat ${schoolName} punya tradisi angkatan yang solid dan acara-acara keren. Kami mau kasih penawaran spesial buat pembuatan:
🧥 Jaket Angkatan (Varsity Jacket Wool-Leather, Parka Taslan, Bomber, Windbreaker)
👕 Hoodie & Crewneck Kelas (Cotton Fleece Tebal 280-330 Gsm, Nyaman & Adem)
🎽 Kaos Event / Dies Natalis / Supporter (Cotton Combed 24s/30s Reactive + Sablon DTF/Plastisol Halus)
🎒 Merchandise Kustom (Tote Bag, Lanyard, Topi Bordir, Keyring)

BENEFIT SPESIAL BUAT OSIS & PANITIA ANGKATAN:
✨ FREE Desain Mockup 3D sampai kalian fix & puas
✨ FREE Sampel Kain & Fitting Size dikirim langsung ke sekolah kalian
✨ FREE Merchandise Khusus Ketua Panitia & Pengurus Inti
✨ Harga Spesial Pabrik (Langsung Konveksi Tangan Pertama di Bandung, tanpa perantara calo!)
✨ Garansi Retur 100% jika ada cacat jahitan atau sablon

Kalian bisa intip portofolio karya-karya jaket kami di Instagram resmi kami:
👉 Instagram: https://instagram.com/alhijazgarment (@alhijazgarment)
👉 Website: https://www.alhijaz-management-system.com

Yuk diskusi santai atau konsultasi desain bareng tim desainer AL HIJAZ GARMENT via WhatsApp:
📲 Tim Sales Consultant AL HIJAZ: 0821-2563-3154 / +62 831-7310-3143
📧 Email: info@alhijaz-management-system.com
📍 Workshop: Jl. Kp baru no 38, Kel Cigending, RT/RW 003/005 Kec. Ujung Berung Kota Bandung

Ditunggu kabar baiknya ya guys, let's make your batch jacket unforgettable! 🔥🚀

Salam Kreatif,
Tim AL HIJAZ GARMENT Bandung (AL HIJAZ GARMENT)`,
      },
      kampus: {
        title: '03. Profesional Organisasi (BEM / Himpunan / UKM Kampus)',
        tag: 'BEM & Mahasiswa',
        subject: `Proposal Kemitraan Konveksi Kemeja PDH, Jaket Himpunan & Merchandise - AL HIJAZ GARMENT x ${schoolName}`,
        body: `Yth. Pengurus BEM / Himpunan Mahasiswa / UKM / Panitia Pelaksana
${schoolName}
di Tempat

Salam hangat dan salam perjuangan mahasiswa,

Semoga rekan-rekan pengurus senantiasa bersemangat dalam menjalankan roda organisasi dan amanah kemahasiswaan.

Perkenalkan kami dari AL HIJAZ GARMENT, apparel manufacturer terpercaya di Bandung yang menjadi vendor resmi seragam organisasi mahasiswa di berbagai kampus ternama seperti ITB, Unpad, UPI, Telkom University, UI, dan IPB.

Kami bermaksud mengajukan penawaran kerjasama pengadaan apparel organisasi untuk kepengurusan periode ini, meliputi:
1. KEMEJA PDH / PDL ORGANISASI (Bahan American Drill, Japan Drill, Taipan Drill dengan Bordir Komputer Otomatis)
2. JAKET ANGKATAN / HOODIE JURUSAN (Cotton Fleece, Micro Despo, Taslan Waterproof)
3. ROMPI KKN & KEGIATAN LAPANGAN (Rompi Drill Multi-Saku dengan Reflektor Fosfor 3M)
4. KAOS OSPEK / DIES NATALIS / EVENT KAMPUS (Kaos Combed 24s/30s Anti-Luntur)
5. JAS ALMAMATER KAMPUS (High Twist Lembut + Furing Penuh)

KEUNTUNGAN KERJASAMA DENGAN AL HIJAZ GARMENT:
- Harga Grosir Mahasiswa (Direct Factory dari pabrik konveksi sendiri di Bandung)
- Fleksibilitas Pembayaran (Bisa DP bertahap menyesuaikan kas organisasi)
- Garansi Kualitas & Ketepatan Deadline (Ada SPK tertulis berbadan hukum AL HIJAZ GARMENT)
- Desain Visual 3D Gratis & Sample Swatch Kain dikirimkan ke sekretariat organisasi

Kami siap mengirimkan katalog lengkap dan sampel fisik ke sekretariat BEM/Himpunan rekan-rekan, atau berdiskusi online via WhatsApp:
WhatsApp Kemitraan Mahasiswa: 0821-2563-3154 / +62 831-7310-3143
Email Resmi: info@alhijaz-management-system.com
Alamat Workshop: Jl. Kp baru no 38, Kel Cigending, RT/RW 003/005 Kec. Ujung Berung Kota Bandung
Portofolio Instagram: @alhijazgarment
Website: https://www.alhijaz-management-system.com

Terima kasih atas perhatian rekan-rekan pengurus. Kami siap mendukung penampilan terbaik organisasi rekan-rekan!

Hidup Mahasiswa!

Salam hormat,
Divisi Kemitraan Kampus - AL HIJAZ GARMENT Bandung (AL HIJAZ GARMENT)`,
      },
      sd_smp: {
        title: '04. Komite & Paguyuban Orang Tua (SD & SMP)',
        tag: 'Komite Sekolah & Orang Tua',
        subject: `Penawaran Kerjasama Pengadaan Seragam Olahraga, Rompi & Kaos Perpisahan - AL HIJAZ GARMENT x ${schoolName}`,
        body: `Yth. Bapak/Ibu Pengurus Komite Sekolah & Paguyuban Orang Tua Siswa
${schoolName}
di Tempat

Dengan hormat,

Semoga Bapak/Ibu senantiasa dalam keadaan sehat walafiat bersama putra-putri tercinta.

Perkenalkan kami dari AL HIJAZ GARMENT, produsen konveksi seragam anak dan sekolah di Bandung yang mengedepankan kualitas kenyamanan bahan serta standar keamanan pakaian anak.

Menjelang tahun ajaran baru serta kegiatan wisuda perpisahan sekolah, kami bermaksud menawarkan solusi pengadaan apparel terbaik untuk siswa-siswi ${schoolName}:
1. Seragam Olahraga Anak (Bahan Dryfit / TC Katun Lembut, Menyerap Keringat & Nyaman untuk Aktivitas Fisik)
2. Baju Batik Ciri Khas Sekolah & Muslim
3. Rompi Rajut / Rompi Identitas Sekolah
4. Kaos Kenang-kenangan / Kaos Study Tour / Wisuda Kelas Akhir
5. Topi, Dasi & Atribut Sekolah Berlogo Bordir Presisi

KEUNGGULAN PRODUK AL HIJAZ GARMENT:
- BAHAN RAMAH KULIT ANAK: Lembut, tidak panas, dan menggunakan pewarna kain aman standar nasional.
- POLA JAHITAN KUAT & NYAMAN: Disesuaikan dengan postur gerak aktif anak usia sekolah.
- HARGA TERJANGKAU DENGAN KUALITAS PREMIUM: Langsung dari produsen tangan pertama di Bandung.
- GARANSI UKURAN: Kami sediakan tabel panduan ukuran detail (Size Chart) serta sampel fitting fisik untuk dicoba terlebih dahulu.

Kami sangat senang jika diberikan kesempatan untuk mengirimkan paket sampel bahan fisik langsung kepada Bapak/Ibu pengurus komite agar dapat dinilai langsung kualitasnya.

Bapak/Ibu dapat menghubungi kami kapan saja melalui:
- WhatsApp Layanan Komite : 0821-2563-3154 / +62 831-7310-3143
- Email Resmi             : info@alhijaz-management-system.com
- Alamat Workshop         : Jl. Kp baru no 38, Kel Cigending, RT/RW 003/005 Kec. Ujung Berung Kota Bandung
- Website Portofolio      : https://www.alhijaz-management-system.com

Terima kasih atas waktu dan perhatian Bapak/Ibu. Semoga silaturahmi dan kerjasama baik dapat terjalin demi kenyamanan putra-putri kita di sekolah.

Salam hangat,
Tim Kemitraan Komite Sekolah - AL HIJAZ GARMENT Bandung (AL HIJAZ GARMENT)`,
      }
    };
  };

  // Helper untuk membuka draft email proposal penawaran
  const getEmailProposalHref = (lead: CanvassingTargetLead) => {
    const subject = encodeURIComponent(`Penawaran Kerjasama Pembuatan Seragam & Jaket Angkatan - AL HIJAZ GARMENT x ${lead.name}`);
    const body = encodeURIComponent(
`Yth. Bapak/Ibu Pimpinan / Pembina OSIS & BEM / Panitia Pengadaan
${lead.name}
${lead.address}

Dengan hormat,
Perkenalkan kami dari AL HIJAZ GARMENT, produsen konveksi, garmen & apparel terpercaya di Jawa Barat yang berpengalaman memproduksi ribuan seragam sekolah, jaket angkatan, jas almamater, hoodie kelas, dan kemeja organisasi.

Kami bermaksud mengajukan penawaran kerjasama untuk kebutuhan apparel di ${lead.name}:
- Potensi Kebutuhan: ${lead.potentialProducts}
- Keunggulan Kami: Bahan kain Grade-A (Adem & Tahan Lama), Sablon DTF/Plastisol Presisi Tinggi, Bordir Komputer Otomatis, Bergaransi Resmi, dan Gratis Jasa Desain Mockup.

Katalog lengkap dan sampel fisik kain dapat kami kirimkan langsung ke alamat sekolah/kampus.

Website Resmi: https://www.alhijaz-management-system.com
WhatsApp Customer Care: 0831-7310-3143 / 0821-2563-3154
Instagram Portofolio: @alhijazgarment

Terima kasih atas perhatian dan kerjasamanya.

Salam hormat,
Tim Kemitraan & Marketing AL HIJAZ GARMENT`
    );
    return `mailto:${lead.email || ''}?subject=${subject}&body=${body}`;
  };

  // Copy seluruh email hasil filter untuk Blast BCC di Gmail
  const handleCopyAllEmails = () => {
    const validEmails = filteredLeads
      .map((l) => l.email)
      .filter((e): e is string => Boolean(e && e.includes('@')));
    
    if (validEmails.length === 0) {
      alert('Tidak ada alamat email yang valid pada daftar yang difilter.');
      return;
    }

    const emailListString = validEmails.join(', ');
    navigator.clipboard.writeText(emailListString);
    setCopiedEmails(true);
    setTimeout(() => setCopiedEmails(false), 3000);
    alert(`✓ Berhasil menyalin ${validEmails.length} email sekolah/kampus!\n\nSilakan buka Gmail/Outlook, dan paste ke kolom BCC (Blind Carbon Copy) untuk broadcast penawaran katalog pagi hari.`);
  };



  // Helper data surat penawaran resmi yang terpersonalisasi otomatis
  const generateProposalLetterData = (lead: CanvassingTargetLead) => {
    const today = new Date();
    const day = today.getDate();
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const monthName = months[today.getMonth()];
    const year = today.getFullYear();
    const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    const romanMonth = romanMonths[today.getMonth()];

    // Generate nomor surat unik berdasarkan ID
    const numPart = String((lead.id ? Math.abs(lead.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) : 101) % 900 + 100);
    const letterNumber = `${numPart}/SPN-AL HIJAZ/${romanMonth}/${year}`;
    const dateFormatted = `Bandung, ${day} ${monthName} ${year}`;

    // Penentuan pimpinan & divisi yang dituju sesuai tingkat pendidikan
    let recipientTitle = 'Kepala Sekolah & Pembina Kesiswaan';
    let divisionTitle = 'Wakasek Kesiswaan, Pembina OSIS & MPK';
    if (lead.type === 'KAMPUS') {
      recipientTitle = 'Rektor / Wakil Rektor Bidang Kemahasiswaan';
      divisionTitle = 'Ketua BEM, Pengurus DPM & Ketua Himpunan Mahasiswa (HIMA)';
    } else if (lead.type === 'SMA_SMK') {
      recipientTitle = 'Kepala Sekolah & Wakasek Bidang Kesiswaan';
      divisionTitle = 'Pembina OSIS, Pengurus MPK & Koordinator Angkatan';
    } else if (lead.type === 'SMP') {
      recipientTitle = 'Kepala Sekolah & Pembina Kesiswaan';
      divisionTitle = 'Pengurus OSIS & Panitia Pengadaan Seragam';
    } else if (lead.type === 'SD') {
      recipientTitle = 'Kepala Sekolah & Pengurus Komite Sekolah';
      divisionTitle = 'Panitia Pengadaan Seragam & Kegiatan Siswa';
    } else if (lead.type === 'INSTANSI_PERUSAHAAN') {
      recipientTitle = 'Pimpinan Perusahaan / General Manager';
      divisionTitle = 'Divisi HRD, General Affairs & Procurement';
    }

    const picSuffix = lead.contactPerson
      ? `Up. Yth. ${lead.contactPerson} (${divisionTitle})`
      : `Up. ${divisionTitle}`;

    return {
      letterNumber,
      dateFormatted,
      recipientTitle,
      divisionTitle,
      picSuffix,
      institutionName: lead.name,
      address: lead.address,
      city: lead.city || 'Jawa Barat',
      potentialProducts: lead.potentialProducts || 'Seragam, Jaket Angkatan & Merchandise',
      estimatedQty: lead.estimatedQty || '250 Pcs',
    };
  };

  // Helper inisialisasi default proposal data untuk lead
  const initProposalDataForLead = (lead: CanvassingTargetLead) => {
    const base = generateProposalLetterData(lead);
    const relevant = ARMEY_CATALOG_ITEMS.filter((item) =>
      item.category.includes(lead.type as any)
    ).map((c) => c.id);

    return {
      letterNumber: base.letterNumber,
      dateFormatted: base.dateFormatted,
      recipientTitle: base.recipientTitle,
      institutionName: base.institutionName,
      picSuffix: base.picSuffix,
      address: base.address,
      city: base.city,
      potentialProducts: base.potentialProducts,
      estimatedQty: base.estimatedQty,
      materialSpec: 'Fleece Cotton 280-330 GSM / American & Japan Drill Grade-A / Cotton Combed Reaktif OEKO-TEX',
      finishingSpec: 'Bordir Komputer density tinggi, sablon DTF/Plastisol tahan cuci, jahitan rantai rapi bergaransi',
      customNotes: 'Fasilitas konsultasi langsung, pembuatan sample fisik kain gratis, serta pendampingan fitting size ke lokasi.',
      signerName: ARMEY_COMPANY_INFO.director,
      signerTitle: ARMEY_COMPANY_INFO.directorRole,
      selectedCatalogIds: relevant.length > 0 ? relevant : ARMEY_CATALOG_ITEMS.slice(0, 4).map((c) => c.id),
    };
  };

  // Buka Modal Proposal Resmi untuk target lead tertentu
  const handleOpenProposalModal = (lead: CanvassingTargetLead) => {
    setProposalTargetLead(lead);
    setSelectedLead(lead);
    setCustomProposalData(initProposalDataForLead(lead));
    setProposalModalTab('preview');
    setIsTemplateModalOpen(true);
  };

  // Reset proposal kembali ke format awal
  const handleResetProposal = () => {
    const targetLead = proposalTargetLead || selectedLead || filteredLeads[0] || leads[0];
    if (targetLead) {
      setCustomProposalData(initProposalDataForLead(targetLead));
      alert('✓ Data surat penawaran berhasil di-reset ke format standar.');
    }
  };

  // Toggle checklist katalog
  const handleToggleCatalogItem = (catalogId: string) => {
    setCustomProposalData((prev) => {
      const targetLead = proposalTargetLead || selectedLead || filteredLeads[0] || leads[0];
      const current = prev || (targetLead ? initProposalDataForLead(targetLead) : null);
      if (!current) return prev;
      const exists = current.selectedCatalogIds.includes(catalogId);
      const updated = exists
        ? current.selectedCatalogIds.filter((id) => id !== catalogId)
        : [...current.selectedCatalogIds, catalogId];
      return { ...current, selectedCatalogIds: updated };
    });
  };

  // Plain text untuk copy to clipboard
  const getProposalPlainPlainText = (lead: CanvassingTargetLead) => {
    const data = customProposalData || initProposalDataForLead(lead);
    return `${ARMEY_COMPANY_INFO.brand}
${ARMEY_COMPANY_INFO.name}
${ARMEY_COMPANY_INFO.address}
Hotline Kemitraan: ${ARMEY_COMPANY_INFO.phone1} / ${ARMEY_COMPANY_INFO.phone2} | Email: ${ARMEY_COMPANY_INFO.email}
================================================================================

Nomor    : ${data.letterNumber}
Lampiran : 1 (Satu) Berkas Proposal Profil Usaha & Lembar Katalog Sampel
Perihal  : Penawaran Kerjasama Resmi Pengadaan ${data.potentialProducts}
Tanggal  : ${data.dateFormatted}

Kepada Yth.
${data.recipientTitle}
${data.institutionName}
${data.picSuffix}
di
${data.address}, ${data.city}

Dengan hormat,

Teriring doa dan salam kami sampaikan, semoga Bapak/Ibu pimpinan beserta seluruh jajaran senantiasa diberikan kelancaran dan kesuksesan dalam memajukan institusi.

Perkenankan kami dari ${ARMEY_COMPANY_INFO.brand} (${ARMEY_COMPANY_INFO.name}), produsen garmen dan konveksi manufaktur terpercaya di Bandung dengan pengalaman lebih dari 8 tahun dalam melayani kebutuhan seragam dan merchandise institusi pendidikan maupun instansi.

Sehubungan dengan agenda tahunan institusi, kami bermaksud mengajukan penawaran kerjasama resmi untuk pengadaan ${data.potentialProducts} bagi ${data.institutionName} dengan estimasi kebutuhan ${data.estimatedQty}.

RINGKASAN SPESIFIKASI MUTU STANDAR:
- Produk Ditawarkan : ${data.potentialProducts}
- Bahan Rekomendasi : ${data.materialSpec}
- Standar Mutu      : ${data.finishingSpec}

KEUNGGULAN DAN FASILITAS KEMITRAAN YANG KAMI BERIKAN:
1. GRATIS SAMPEL FISIK & FITTING: Kami bersedia mengirimkan/mengantarkan sampel fisik kain dan size chart langsung ke sekolah/kampus tanpa dipungut biaya.
2. GRATIS JASA DESAIN 3D MOCKUP: Fasilitas revisi desain visual custom tanpa batas hingga mencapai kesepakatan final.
3. MATERIAL GRADE-A BERGARANSI 100%: Menggunakan bahan standar pilihan (OEKO-TEX) dengan jaminan ganti baru apabila terdapat cacat jahitan/sablon/bordir.
4. DUKUNGAN ADMINISTRASI & SPK LEGAL: Penerbitan Surat Perjanjian Kerjasama (SPK), kwitansi bermaterai, dan faktur resmi (NIB: ${ARMEY_COMPANY_INFO.nib}) untuk LPJ anggaran sekolah/dana BOS/kemahasiswaan.
5. JAMINAN KETEPATAN WAKTU: Sistem kompensasi penalti keterlambatan pengiriman barang (On-Time Delivery Guarantee).

${data.customNotes ? `Catatan Khusus Kemitraan:\n${data.customNotes}\n` : ''}
Besar harapan kami agar penawaran ini dapat ditindaklanjuti dalam bentuk pertemuan singkat, presentasi, atau pengantaran sampel fisik bahan. Untuk konfirmasi lebih lanjut, Bapak/Ibu dapat menghubungi Tim Kemitraan kami melalui:
- WhatsApp / Telepon : ${ARMEY_COMPANY_INFO.phone1} / ${ARMEY_COMPANY_INFO.phone2}
- Email Resmi        : ${ARMEY_COMPANY_INFO.email}
- Website Resmi      : ${ARMEY_COMPANY_INFO.website}
- Alamat Workshop    : ${ARMEY_COMPANY_INFO.address}

Demikian surat penawaran ini kami sampaikan. Atas perhatian, kepercayaan, dan kerjasama yang baik dari Bapak/Ibu, kami ucapkan terima kasih yang sebesar-besarnya.

Hormat kami,
${ARMEY_COMPANY_INFO.brand}
(${ARMEY_COMPANY_INFO.name})

${data.signerName}
${data.signerTitle}`;
  };

  // Salin teks proposal ke clipboard
  const handleCopyProposalText = (lead: CanvassingTargetLead) => {
    const text = getProposalPlainPlainText(lead);
    navigator.clipboard.writeText(text);
    setCopiedTemplate(true);
    setTimeout(() => setCopiedTemplate(false), 3000);
    alert(`✓ Surat Penawaran Resmi untuk ${lead.name} berhasil disalin ke clipboard!\n\nFormat sudah rapi dan siap dipaste ke Microsoft Word, Google Docs, atau WhatsApp.`);
  };

  // Buka WhatsApp PIC dengan pesan pengantar sopan
  const getWhatsAppProposalUrl = (lead: CanvassingTargetLead) => {
    const phone = (lead.contactPhone || '082125633154').replace(/[^0-9]/g, '');
    const data = customProposalData || initProposalDataForLead(lead);
    const text = `Selamat pagi/siang Bapak/Ibu ${lead.contactPerson || 'Pimpinan'} ${lead.name}, salam hormat dari Tim Kemitraan AL HIJAZ GARMENT Bandung.

Perkenankan kami mengajukan Surat Penawaran Resmi & Sampel Kain Gratis untuk pengadaan *${data.potentialProducts}* (${data.estimatedQty}) di *${data.institutionName}*.

Surat Penawaran Resmi bernomor *${data.letterNumber}* telah kami terbitkan. Apakah kami diperkenankan mengantarkan berkas proposal dan sampel fisik kain langsung ke sekolah/kampus?

Katalog & Portofolio: https://www.alhijaz-management-system.com
Hotline Kemitraan: ${ARMEY_COMPANY_INFO.phone1} / ${ARMEY_COMPANY_INFO.phone2}

Terima kasih banyak atas perhatian Bapak/Ibu.
Salam hormat,
${data.signerName}
${ARMEY_COMPANY_INFO.brand} (${ARMEY_COMPANY_INFO.name})`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  };

  // Fungsi Cetak / Download PDF
  const handlePrintProposal = (lead: CanvassingTargetLead) => {
    const data = customProposalData || initProposalDataForLead(lead);
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const selectedCatalogs = ARMEY_CATALOG_ITEMS.filter((item) =>
      data.selectedCatalogIds.includes(item.id)
    );

    const catalogCardsHtml = selectedCatalogs.map((item) => `
      <div class="catalog-card">
        <div class="catalog-img-wrap">
          <img src="${item.image}" onerror="this.src='https://www.alhijaz-management-system.com${item.image}'" class="catalog-img" alt="${item.name}" />
          <span class="catalog-badge">${item.badge}</span>
        </div>
        <div class="catalog-body">
          <div class="catalog-code">${item.code}</div>
          <div class="catalog-name">${item.name}</div>
          <div class="catalog-mat"><b>Bahan:</b> ${item.material}</div>
          <div class="catalog-desc">${item.description}</div>
          <div class="catalog-spec">${item.spec}</div>
        </div>
      </div>
    `).join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="UTF-8">
          <title>Surat Penawaran Resmi - ${ARMEY_COMPANY_INFO.brand} x ${data.institutionName}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 15mm 15mm 15mm 15mm;
            }
            body {
              font-family: 'Times New Roman', Times, serif;
              font-size: 10.5pt;
              line-height: 1.45;
              color: #0f172a;
              margin: 0;
              padding: 0;
            }
            .kop-container {
              display: flex;
              align-items: center;
              gap: 16px;
              padding-bottom: 8px;
              border-bottom: 2.5px solid #0f172a;
            }
            .kop-border-sub {
              border-bottom: 1px solid #0f172a;
              margin-bottom: 14px;
              margin-top: 2px;
            }
            .kop-logo-img {
              width: 68px;
              height: 68px;
              object-fit: contain;
              border-radius: 14px;
              background: linear-gradient(135deg, #020617, #0f172a);
              padding: 6px;
              border: 1.5px solid #1e293b;
              box-shadow: 0 2px 6px rgba(0,0,0,0.18);
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .kop-text {
              flex: 1;
              text-align: center;
            }
            .kop-title {
              font-family: Arial, sans-serif;
              font-size: 14.5pt;
              font-weight: 900;
              letter-spacing: 0.5px;
              margin: 0;
              text-transform: uppercase;
              color: #0f172a;
            }
            .kop-company {
              font-family: Arial, sans-serif;
              font-size: 11pt;
              font-weight: bold;
              margin: 2px 0;
              color: #1e293b;
              letter-spacing: 0.3px;
            }
            .kop-desc {
              font-family: Arial, sans-serif;
              font-size: 8.5pt;
              font-style: italic;
              margin: 1px 0;
              color: #334155;
            }
            .kop-address {
              font-family: Arial, sans-serif;
              font-size: 8pt;
              margin: 2px 0 0 0;
              color: #475569;
              line-height: 1.35;
            }
            .meta-grid {
              display: flex;
              justify-content: space-between;
              margin-bottom: 12px;
              font-size: 10.5pt;
            }
            .meta-table td {
              padding: 1px 0;
              vertical-align: top;
            }
            .meta-table td.label {
              width: 90px;
            }
            .meta-table td.colon {
              width: 15px;
              text-align: center;
            }
            .recipient-block {
              margin: 10px 0 14px 0;
              font-size: 10.5pt;
              line-height: 1.4;
            }
            .content-p {
              text-align: justify;
              text-justify: inter-word;
              margin: 7px 0;
              font-size: 10.5pt;
              line-height: 1.45;
            }
            .specs-table {
              width: 100%;
              border-collapse: collapse;
              margin: 8px 0;
              font-size: 9.5pt;
            }
            .specs-table th, .specs-table td {
              border: 1px solid #475569;
              padding: 5px 8px;
            }
            .specs-table th {
              background-color: #f1f5f9;
              font-weight: bold;
              text-align: left;
            }
            .benefits-list {
              margin: 4px 0 8px 18px;
              padding: 0;
              font-size: 9.5pt;
              line-height: 1.4;
            }
            .benefits-list li {
              margin-bottom: 3px;
            }
            .signature-container {
              margin-top: 18px;
              display: flex;
              justify-content: flex-end;
            }
            .signature-box {
              width: 260px;
              text-align: center;
            }
            .stamp-box {
              height: 60px;
              position: relative;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .stamp-badge {
              border: 2px solid #b91c1c;
              color: #b91c1c;
              padding: 3px 10px;
              border-radius: 6px;
              font-size: 8pt;
              font-weight: bold;
              text-transform: uppercase;
              transform: rotate(-4deg);
              letter-spacing: 0.5px;
            }
            .sign-name {
              font-weight: bold;
              text-decoration: underline;
              font-size: 11pt;
              margin: 0;
            }
            .sign-title {
              font-size: 9.5pt;
              color: #475569;
              margin: 2px 0 0 0;
            }

            /* Lampiran Halaman 2 */
            .page-break {
              page-break-before: always;
              margin-top: 25px;
              padding-top: 15px;
            }
            .lampiran-header {
              text-align: center;
              margin-bottom: 16px;
              padding-bottom: 8px;
              border-bottom: 1.5px solid #0f172a;
            }
            .lampiran-title {
              font-family: Arial, sans-serif;
              font-size: 12.5pt;
              font-weight: 900;
              text-transform: uppercase;
              color: #0f172a;
              margin: 0;
            }
            .lampiran-sub {
              font-family: Arial, sans-serif;
              font-size: 9pt;
              color: #475569;
              margin-top: 2px;
            }
            .catalog-grid {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 12px;
              margin-top: 12px;
            }
            .catalog-card {
              border: 1px solid #cbd5e1;
              border-radius: 8px;
              overflow: hidden;
              background: #ffffff;
              display: flex;
              flex-direction: column;
            }
            .catalog-img-wrap {
              height: 140px;
              background: #f8fafc;
              display: flex;
              align-items: center;
              justify-content: center;
              position: relative;
              overflow: hidden;
              border-bottom: 1px solid #e2e8f0;
            }
            .catalog-img {
              max-height: 100%;
              max-width: 100%;
              object-fit: contain;
            }
            .catalog-badge {
              position: absolute;
              top: 6px;
              right: 6px;
              background: #4338ca;
              color: #ffffff;
              font-family: Arial, sans-serif;
              font-size: 7pt;
              font-weight: bold;
              padding: 2px 6px;
              border-radius: 4px;
            }
            .catalog-body {
              padding: 8px 10px;
              flex: 1;
              display: flex;
              flex-direction: column;
              font-family: Arial, sans-serif;
            }
            .catalog-code {
              font-size: 7.5pt;
              font-weight: bold;
              color: #6366f1;
            }
            .catalog-name {
              font-size: 9.5pt;
              font-weight: bold;
              color: #0f172a;
              margin: 1px 0;
            }
            .catalog-mat {
              font-size: 8pt;
              color: #334155;
              margin-bottom: 2px;
            }
            .catalog-desc {
              font-size: 7.5pt;
              color: #64748b;
              line-height: 1.35;
              flex: 1;
              margin-bottom: 4px;
            }
            .catalog-spec {
              font-size: 7pt;
              font-weight: bold;
              color: #0f766e;
              background: #f0fdfa;
              padding: 2px 4px;
              border-radius: 4px;
              display: inline-block;
            }

            @media print {
              body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .page-break { page-break-before: always; }
            }
          </style>
        </head>
        <body>
          <!-- KOP SURAT RESMI -->
          <div class="kop-container">
            <img src="${ARMEY_COMPANY_INFO.logoUrl}" onerror="this.src='https://www.alhijaz-management-system.com/armey-logo-white.png'" class="kop-logo-img" alt="AL HIJAZ" />
            <div class="kop-text">
              <h1 class="kop-title">${ARMEY_COMPANY_INFO.brand}</h1>
              <div class="kop-company">${ARMEY_COMPANY_INFO.name}</div>
              <div class="kop-desc">Official Garment & Apparel Manufacturer • NIB: ${ARMEY_COMPANY_INFO.nib}</div>
              <div class="kop-address">${ARMEY_COMPANY_INFO.address}<br/>Hotline WhatsApp: ${ARMEY_COMPANY_INFO.phone1} / ${ARMEY_COMPANY_INFO.phone2} • Email: ${ARMEY_COMPANY_INFO.email} • Web: ${ARMEY_COMPANY_INFO.website}</div>
            </div>
          </div>
          <div class="kop-border-sub"></div>

          <!-- META INFORMASI SURAT -->
          <div class="meta-grid">
            <table class="meta-table">
              <tr>
                <td class="label">Nomor</td>
                <td class="colon">:</td>
                <td><b>${data.letterNumber}</b></td>
              </tr>
              <tr>
                <td class="label">Lampiran</td>
                <td class="colon">:</td>
                <td>1 (Satu) Berkas Proposal & Katalog Sampel Fisik</td>
              </tr>
              <tr>
                <td class="label">Perihal</td>
                <td class="colon">:</td>
                <td><b>Penawaran Kerjasama Pengadaan ${data.potentialProducts}</b></td>
              </tr>
            </table>
            <div style="text-align: right; font-weight: bold;">
              ${data.dateFormatted}
            </div>
          </div>

          <div class="recipient-block">
            Kepada Yth.<br/>
            <b>${data.recipientTitle}</b><br/>
            <b>${data.institutionName}</b><br/>
            ${data.picSuffix}<br/>
            di ${data.address}, ${data.city}
          </div>

          <p class="content-p">
            Dengan hormat,<br/>
            Teriring doa dan salam kami sampaikan, semoga Bapak/Ibu pimpinan beserta jajaran senantiasa diberikan kelancaran dan kesuksesan dalam memajukan institusi.
          </p>

          <p class="content-p">
            Perkenankan kami dari <b>${ARMEY_COMPANY_INFO.brand} (${ARMEY_COMPANY_INFO.name})</b>, produsen garmen dan konveksi manufaktur terpercaya di Bandung dengan pengalaman lebih dari 8 tahun dalam melayani kebutuhan seragam, apparel, dan merchandise institusi pendidikan formal maupun instansi. Kami bermaksud mengajukan penawaran kerjasama resmi untuk pengadaan <b>${data.potentialProducts}</b> bagi <b>${data.institutionName}</b> dengan estimasi kebutuhan <b>${data.estimatedQty}</b> langsung dari produsen tangan pertama.
          </p>

          <p class="content-p" style="margin-bottom: 3px;">
            Berikut adalah ringkasan spesifikasi mutu standar produksi yang kami tawarkan:
          </p>

          <table class="specs-table">
            <thead>
              <tr>
                <th style="width: 25%;">Item Kebutuhan</th>
                <th style="width: 38%;">Spesifikasi Rekomendasi Bahan</th>
                <th style="width: 37%;">Standar Mutu & Finishing</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><b>${data.potentialProducts}</b></td>
                <td>${data.materialSpec}</td>
                <td>${data.finishingSpec}</td>
              </tr>
            </tbody>
          </table>

          <p class="content-p" style="margin-bottom: 3px;">
            <b>Fasilitas & Jaminan Kemitraan Resmi AL HIJAZ GARMENT:</b>
          </p>
          <ol class="benefits-list">
            <li><b>Gratis Sampel Fisik & Fitting:</b> Kami bersedia mengirimkan/mengantarkan sampel fisik kain dan size chart langsung ke lokasi tanpa dipungut biaya.</li>
            <li><b>Gratis Jasa Desain 3D Mockup:</b> Fasilitas revisi desain visual custom tanpa batas hingga mencapai kesepakatan final.</li>
            <li><b>Garansi 100% Ganti Baru:</b> Jaminan penggantian apabila ditemukan cacat jahitan, warna, atau sablon/bordir.</li>
            <li><b>Dukungan Dokumen Legalitas Lengkap:</b> Penerbitan Surat Perjanjian Kerjasama (SPK), kwitansi bermaterai, dan faktur resmi (NIB: ${ARMEY_COMPANY_INFO.nib}) untuk LPJ anggaran sekolah/dana BOS/kemahasiswaan.</li>
            <li><b>Jaminan Ketepatan Waktu:</b> Garansi kompensasi penalti keterlambatan pengiriman (On-Time Delivery Guarantee).</li>
          </ol>

          <p class="content-p">
            Besar harapan kami agar penawaran ini dapat ditindaklanjuti dalam bentuk pertemuan singkat, presentasi, atau pengantaran sampel fisik bahan. Untuk konfirmasi jadwal dan koordinasi, Bapak/Ibu dapat menghubungi Tim Kemitraan kami via WhatsApp di <b>${ARMEY_COMPANY_INFO.phone1} / ${ARMEY_COMPANY_INFO.phone2}</b> atau email di <b>${ARMEY_COMPANY_INFO.email}</b>.
          </p>

          <p class="content-p">
            Demikian surat penawaran ini kami sampaikan. Atas perhatian, kepercayaan, dan kerjasama yang baik dari Bapak/Ibu, kami ucapkan terima kasih yang sebesar-besarnya.
          </p>

          <div class="signature-container">
            <div class="signature-box">
              <div>Hormat kami,</div>
              <div style="font-weight: bold; margin-top: 2px;">${ARMEY_COMPANY_INFO.brand}</div>
              <div style="font-size: 8.5pt; color: #475569;">${ARMEY_COMPANY_INFO.name}</div>
              <div class="stamp-box">
                <div class="stamp-badge">TERVERIFIKASI RESMI<br/>AL HIJAZ GARMENT BANDUNG</div>
              </div>
              <div class="sign-name">${data.signerName}</div>
              <div class="sign-title">${data.signerTitle}</div>
            </div>
          </div>

          ${selectedCatalogs.length > 0 ? `
            <div class="page-break">
              <div class="lampiran-header">
                <h2 class="lampiran-title">LAMPIRAN: PORTOFOLIO & KATALOG SAMPEL PRODUK</h2>
                <div class="lampiran-sub">Rekomendasi Produk Resmi AL HIJAZ GARMENT untuk ${data.institutionName}</div>
              </div>
              <div class="catalog-grid">
                ${catalogCardsHtml}
              </div>
            </div>
          ` : ''}
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);
  };

  // Filter Target Berdasarkan Wilayah Jabar, Kategori Tingkat Sekolah, Status & Pencarian
  const filteredLeads = leads.filter((l) => {
    if (selectedZone !== 'ALL') {
      if (l.regionZone && l.regionZone !== selectedZone) return false;
    }
    if (subZoneFilter !== 'all') {
      if (l.subZone && l.subZone !== subZoneFilter) return false;
    }
    if (kemenagFilter !== 'all') {
      if (l.kementerian && l.kementerian !== kemenagFilter) return false;
    }
    if (typeFilter !== 'all' && l.type !== typeFilter) return false;
    if (statusFilter !== 'all' && l.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        l.name.toLowerCase().includes(q) ||
        l.address.toLowerCase().includes(q) ||
        (l.npsn || '').toLowerCase().includes(q) ||
        (l.subZone || '').toLowerCase().includes(q) ||
        (l.kementerian || '').toLowerCase().includes(q) ||
        l.potentialProducts.toLowerCase().includes(q) ||
        (l.city || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.instagram || '').toLowerCase().includes(q) ||
        (l.contactPerson || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const paginatedLeads = filteredLeads.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Perhitungan Statistik
  const closingCount = leads.filter((l) => l.status === 'CLOSING_SPK').length;
  const inProgressCount = leads.filter((l) => ['TERHUBUNG_PIC', 'SAMPEL_TERKIRIM', 'PENAWARAN_HARGA'].includes(l.status)).length;
  const unvisitedCount = leads.filter((l) => l.status === 'BELUM_DIKUNJUNGI').length;

  const currentZoneConfig = REGION_ZONES.find((z) => z.id === selectedZone) || REGION_ZONES[0];

  // Map Iframe URL: Jika ada target terpilih, pusatkan ke target; jika tidak, pusatkan ke zona aktif
  const mapLat = selectedLead ? selectedLead.latitude : currentZoneConfig.center.lat;
  const mapLng = selectedLead ? selectedLead.longitude : currentZoneConfig.center.lng;
  const mapSpan = selectedLead ? 0.008 : currentZoneConfig.center.span;

  // Hitung jumlah sekolah yang memiliki email terdata
  const totalEmailsCount = filteredLeads.filter((l) => Boolean(l.email && l.email.includes('@'))).length;

  // Helper untuk menentukan tema visual dinamis Hero Banner berdasarkan Filter Tingkat Pendidikan & Zona Wilayah
  const heroTheme = useMemo(() => {
    // Tema Tingkat Pendidikan
    const typeThemes: Record<string, {
      name: string;
      gradient: string;
      border: string;
      glowPrimary: string;
      glowSecondary: string;
      iconBg: string;
      iconBorder: string;
      iconText: string;
      btnBg: string;
      badge: { label: string; bg: string; text: string; border: string };
    }> = {
      SD: {
        name: 'SD & MI',
        gradient: 'from-slate-950 via-amber-950/85 to-orange-950/90',
        border: 'border-amber-500/50 ring-1 ring-amber-500/30',
        glowPrimary: 'bg-amber-500/30',
        glowSecondary: 'bg-orange-500/25',
        iconBg: 'bg-amber-500/20',
        iconBorder: 'border-amber-400/50',
        iconText: 'text-amber-400',
        btnBg: 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 shadow-amber-950/50',
        badge: { label: 'Tingkat: SD / MI', bg: 'bg-amber-500/25', text: 'text-amber-200', border: 'border-amber-400/40' },
      },
      SMP: {
        name: 'SMP & MTs',
        gradient: 'from-slate-950 via-emerald-950/85 to-teal-950/90',
        border: 'border-emerald-500/50 ring-1 ring-emerald-500/30',
        glowPrimary: 'bg-emerald-500/30',
        glowSecondary: 'bg-teal-500/25',
        iconBg: 'bg-emerald-500/20',
        iconBorder: 'border-emerald-400/50',
        iconText: 'text-emerald-400',
        btnBg: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-950/50',
        badge: { label: 'Tingkat: SMP / MTs', bg: 'bg-emerald-500/25', text: 'text-emerald-200', border: 'border-emerald-400/40' },
      },
      SMA_SMK: {
        name: 'SMA & SMK',
        gradient: 'from-slate-950 via-sky-950/85 to-blue-950/90',
        border: 'border-sky-500/50 ring-1 ring-sky-500/30',
        glowPrimary: 'bg-sky-500/30',
        glowSecondary: 'bg-blue-500/25',
        iconBg: 'bg-sky-500/20',
        iconBorder: 'border-sky-400/50',
        iconText: 'text-sky-400',
        btnBg: 'bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 shadow-blue-950/50',
        badge: { label: 'Tingkat: SMA & SMK', bg: 'bg-sky-500/25', text: 'text-sky-200', border: 'border-sky-400/40' },
      },
      KAMPUS: {
        name: 'Universitas / Kampus',
        gradient: 'from-slate-950 via-purple-950/85 to-indigo-950/90',
        border: 'border-purple-500/50 ring-1 ring-purple-500/30',
        glowPrimary: 'bg-purple-500/30',
        glowSecondary: 'bg-indigo-500/25',
        iconBg: 'bg-purple-500/20',
        iconBorder: 'border-purple-400/50',
        iconText: 'text-purple-400',
        btnBg: 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-purple-950/50',
        badge: { label: 'Tingkat: Kampus / Univ', bg: 'bg-purple-500/25', text: 'text-purple-200', border: 'border-purple-400/40' },
      },
    };

    // Tema Zona Wilayah
    const zoneThemes: Record<string, {
      name: string;
      gradient: string;
      border: string;
      glowPrimary: string;
      glowSecondary: string;
      iconBg: string;
      iconBorder: string;
      iconText: string;
      btnBg: string;
      badge: { label: string; bg: string; text: string; border: string };
    }> = {
      BANDUNG_RAYA: {
        name: 'Bandung Raya',
        gradient: 'from-slate-950 via-indigo-950/85 to-blue-950/90',
        border: 'border-indigo-500/50 ring-1 ring-indigo-500/30',
        glowPrimary: 'bg-indigo-500/30',
        glowSecondary: 'bg-blue-500/25',
        iconBg: 'bg-indigo-500/20',
        iconBorder: 'border-indigo-400/50',
        iconText: 'text-indigo-400',
        btnBg: 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 shadow-indigo-950/50',
        badge: { label: 'Zona: Bandung & Cimahi', bg: 'bg-indigo-500/25', text: 'text-indigo-200', border: 'border-indigo-400/40' },
      },
      BOGOR_DEPOK: {
        name: 'Bogor & Depok',
        gradient: 'from-slate-950 via-sky-950/85 to-cyan-950/90',
        border: 'border-sky-500/50 ring-1 ring-sky-500/30',
        glowPrimary: 'bg-sky-500/30',
        glowSecondary: 'bg-cyan-500/25',
        iconBg: 'bg-sky-500/20',
        iconBorder: 'border-sky-400/50',
        iconText: 'text-sky-400',
        btnBg: 'bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 shadow-sky-950/50',
        badge: { label: 'Zona: Bodetabek & SMI', bg: 'bg-sky-500/25', text: 'text-sky-200', border: 'border-sky-400/40' },
      },
      BEKASI_KARAWANG: {
        name: 'Bekasi & Karawang',
        gradient: 'from-slate-950 via-amber-950/85 to-orange-950/90',
        border: 'border-amber-500/50 ring-1 ring-amber-500/30',
        glowPrimary: 'bg-amber-500/30',
        glowSecondary: 'bg-orange-500/25',
        iconBg: 'bg-amber-500/20',
        iconBorder: 'border-amber-400/50',
        iconText: 'text-amber-400',
        btnBg: 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 shadow-amber-950/50',
        badge: { label: 'Zona: Kawasan Industri', bg: 'bg-amber-500/25', text: 'text-amber-200', border: 'border-amber-400/40' },
      },
      PRIANGAN_TIMUR: {
        name: 'Priangan Timur',
        gradient: 'from-slate-950 via-emerald-950/85 to-teal-950/90',
        border: 'border-emerald-500/50 ring-1 ring-emerald-500/30',
        glowPrimary: 'bg-emerald-500/30',
        glowSecondary: 'bg-teal-500/25',
        iconBg: 'bg-emerald-500/20',
        iconBorder: 'border-emerald-400/50',
        iconText: 'text-emerald-400',
        btnBg: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-950/50',
        badge: { label: 'Zona: Garut & Tasik', bg: 'bg-emerald-500/25', text: 'text-emerald-200', border: 'border-emerald-400/40' },
      },
      CIREBON_PANTURA: {
        name: 'Cirebon & Pantura',
        gradient: 'from-slate-950 via-purple-950/85 to-violet-950/90',
        border: 'border-purple-500/50 ring-1 ring-purple-500/30',
        glowPrimary: 'bg-purple-500/30',
        glowSecondary: 'bg-violet-500/25',
        iconBg: 'bg-purple-500/20',
        iconBorder: 'border-purple-400/50',
        iconText: 'text-purple-400',
        btnBg: 'bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 shadow-purple-950/50',
        badge: { label: 'Zona: Ciayumajakuning', bg: 'bg-purple-500/25', text: 'text-purple-200', border: 'border-purple-400/40' },
      },
    };

    // Tema Sub-Wilayah Bandung Raya
    const subZoneThemes: Record<string, {
      name: string;
      gradient: string;
      border: string;
      glowPrimary: string;
      glowSecondary: string;
      iconBg: string;
      iconBorder: string;
      iconText: string;
      btnBg: string;
      badge: { label: string; bg: string; text: string; border: string };
    }> = {
      KOTA_BANDUNG: {
        name: 'Kota Bandung',
        gradient: 'from-slate-950 via-blue-950/85 to-indigo-950/90',
        border: 'border-blue-500/50 ring-1 ring-blue-500/30',
        glowPrimary: 'bg-blue-500/30',
        glowSecondary: 'bg-indigo-500/25',
        iconBg: 'bg-blue-500/20',
        iconBorder: 'border-blue-400/50',
        iconText: 'text-blue-400',
        btnBg: 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-blue-950/50',
        badge: { label: 'Sub-Wilayah: Kota Bandung', bg: 'bg-blue-500/25', text: 'text-blue-200', border: 'border-blue-400/40' },
      },
      BANDUNG_TIMUR: {
        name: 'Bandung Timur',
        gradient: 'from-slate-950 via-amber-950/85 to-orange-950/90',
        border: 'border-amber-500/50 ring-1 ring-amber-500/30',
        glowPrimary: 'bg-amber-500/30',
        glowSecondary: 'bg-orange-500/25',
        iconBg: 'bg-amber-500/20',
        iconBorder: 'border-amber-400/50',
        iconText: 'text-amber-400',
        btnBg: 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 shadow-amber-950/50',
        badge: { label: 'Sub-Wilayah: Bandung Timur', bg: 'bg-amber-500/25', text: 'text-amber-200', border: 'border-amber-400/40' },
      },
      BANDUNG_BARAT: {
        name: 'Bandung Barat & Cimahi',
        gradient: 'from-slate-950 via-emerald-950/85 to-teal-950/90',
        border: 'border-emerald-500/50 ring-1 ring-emerald-500/30',
        glowPrimary: 'bg-emerald-500/30',
        glowSecondary: 'bg-teal-500/25',
        iconBg: 'bg-emerald-500/20',
        iconBorder: 'border-emerald-400/50',
        iconText: 'text-emerald-400',
        btnBg: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-950/50',
        badge: { label: 'Sub-Wilayah: KBB & Cimahi', bg: 'bg-emerald-500/25', text: 'text-emerald-200', border: 'border-emerald-400/40' },
      },
      BANDUNG_SELATAN: {
        name: 'Bandung Selatan',
        gradient: 'from-slate-950 via-cyan-950/85 to-teal-950/90',
        border: 'border-cyan-500/50 ring-1 ring-cyan-500/30',
        glowPrimary: 'bg-cyan-500/30',
        glowSecondary: 'bg-teal-500/25',
        iconBg: 'bg-cyan-500/20',
        iconBorder: 'border-cyan-400/50',
        iconText: 'text-cyan-400',
        btnBg: 'bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 shadow-cyan-950/50',
        badge: { label: 'Sub-Wilayah: Bandung Selatan', bg: 'bg-cyan-500/25', text: 'text-cyan-200', border: 'border-cyan-400/40' },
      },
    };

    const hasSubZone = subZoneFilter !== 'all' && subZoneThemes[subZoneFilter];
    const hasType = typeFilter !== 'all' && typeThemes[typeFilter];
    const hasZone = selectedZone !== 'ALL' && zoneThemes[selectedZone];

    // Helper untuk menambahkan badge kementerian
    const attachKemenagBadge = (badgesList: { label: string; bg: string; text: string; border: string }[]) => {
      if (kemenagFilter === 'KEMENDIKBUD') {
        badgesList.push({ label: 'Kemendikbud', bg: 'bg-blue-500/25', text: 'text-blue-200', border: 'border-blue-400/40' });
      } else if (kemenagFilter === 'KEMENAG') {
        badgesList.push({ label: 'Kemenag', bg: 'bg-emerald-500/25', text: 'text-emerald-200', border: 'border-emerald-400/40' });
      }
      return badgesList;
    };

    // SKENARIO 1: Sub-Wilayah Bandung Raya Dipilih Spesifik (Kota Bandung, KBB, Timur, Selatan)
    if (hasSubZone) {
      const sz = subZoneThemes[subZoneFilter];
      if (hasType) {
        const t = typeThemes[typeFilter];
        const badges = attachKemenagBadge([t.badge, sz.badge]);
        return {
          gradient: `from-slate-950 via-${t.gradient.split('via-')[1]?.split(' ')[0] || 'slate-900'} to-${sz.gradient.split('to-')[1] || 'indigo-950'}`,
          border: sz.border,
          glowPrimary: t.glowPrimary,
          glowSecondary: sz.glowPrimary,
          iconBg: sz.iconBg,
          iconBorder: sz.iconBorder,
          iconText: sz.iconText,
          btnBg: sz.btnBg,
          badges,
        };
      }

      // Hanya Sub-Wilayah dipilih (tanpa filter tingkat)
      const badges = attachKemenagBadge([sz.badge, { label: 'Aglomerasi Bandung', bg: 'bg-white/10', text: 'text-slate-200', border: 'border-white/15' }]);
      return {
        gradient: sz.gradient,
        border: sz.border,
        glowPrimary: sz.glowPrimary,
        glowSecondary: sz.glowSecondary,
        iconBg: sz.iconBg,
        iconBorder: sz.iconBorder,
        iconText: sz.iconText,
        btnBg: sz.btnBg,
        badges,
      };
    }

    // SKENARIO 2: Keduanya aktif (Tingkat Pendidikan + Zona Wilayah Jabar)
    if (hasType && hasZone) {
      const t = typeThemes[typeFilter];
      const z = zoneThemes[selectedZone];
      const badges = attachKemenagBadge([t.badge, z.badge]);

      let combinedGradient = 'from-slate-950 via-slate-900 to-indigo-950';
      if (typeFilter === 'SD') {
        if (selectedZone === 'BANDUNG_RAYA') combinedGradient = 'from-slate-950 via-amber-950/85 to-indigo-950';
        else if (selectedZone === 'BOGOR_DEPOK') combinedGradient = 'from-slate-950 via-amber-950/85 to-sky-950';
        else if (selectedZone === 'PRIANGAN_TIMUR') combinedGradient = 'from-slate-950 via-amber-950/85 to-emerald-950';
        else if (selectedZone === 'CIREBON_PANTURA') combinedGradient = 'from-slate-950 via-amber-950/85 to-purple-950';
        else combinedGradient = 'from-slate-950 via-amber-950/85 to-orange-950';
      } else if (typeFilter === 'SMP') {
        if (selectedZone === 'BANDUNG_RAYA') combinedGradient = 'from-slate-950 via-emerald-950/85 to-indigo-950';
        else if (selectedZone === 'BEKASI_KARAWANG') combinedGradient = 'from-slate-950 via-emerald-950/85 to-amber-950';
        else if (selectedZone === 'CIREBON_PANTURA') combinedGradient = 'from-slate-950 via-emerald-950/85 to-purple-950';
        else combinedGradient = 'from-slate-950 via-emerald-950/85 to-teal-950';
      } else if (typeFilter === 'SMA_SMK') {
        if (selectedZone === 'BANDUNG_RAYA') combinedGradient = 'from-slate-950 via-sky-950/85 to-indigo-950';
        else if (selectedZone === 'BEKASI_KARAWANG') combinedGradient = 'from-slate-950 via-sky-950/85 to-amber-950';
        else if (selectedZone === 'PRIANGAN_TIMUR') combinedGradient = 'from-slate-950 via-sky-950/85 to-emerald-950';
        else combinedGradient = 'from-slate-950 via-sky-950/85 to-blue-950';
      } else if (typeFilter === 'KAMPUS') {
        if (selectedZone === 'BANDUNG_RAYA') combinedGradient = 'from-slate-950 via-purple-950/85 to-indigo-950';
        else if (selectedZone === 'BOGOR_DEPOK') combinedGradient = 'from-slate-950 via-purple-950/85 to-sky-950';
        else if (selectedZone === 'PRIANGAN_TIMUR') combinedGradient = 'from-slate-950 via-purple-950/85 to-emerald-950';
        else combinedGradient = 'from-slate-950 via-purple-950/85 to-indigo-950';
      }

      return {
        gradient: combinedGradient,
        border: t.border,
        glowPrimary: t.glowPrimary,
        glowSecondary: z.glowPrimary,
        iconBg: t.iconBg,
        iconBorder: t.iconBorder,
        iconText: t.iconText,
        btnBg: t.btnBg,
        badges,
      };
    }

    // SKENARIO 3: Hanya Tingkat Pendidikan aktif
    if (hasType) {
      const t = typeThemes[typeFilter];
      const badges = attachKemenagBadge([t.badge, { label: 'Seluruh Jawa Barat', bg: 'bg-white/10', text: 'text-slate-200', border: 'border-white/15' }]);
      return {
        gradient: t.gradient,
        border: t.border,
        glowPrimary: t.glowPrimary,
        glowSecondary: t.glowSecondary,
        iconBg: t.iconBg,
        iconBorder: t.iconBorder,
        iconText: t.iconText,
        btnBg: t.btnBg,
        badges,
      };
    }

    // SKENARIO 4: Hanya Zona Wilayah aktif
    if (hasZone) {
      const z = zoneThemes[selectedZone];
      const badges = attachKemenagBadge([z.badge, { label: 'Semua Tingkat', bg: 'bg-white/10', text: 'text-slate-200', border: 'border-white/15' }]);
      return {
        gradient: z.gradient,
        border: z.border,
        glowPrimary: z.glowPrimary,
        glowSecondary: z.glowSecondary,
        iconBg: z.iconBg,
        iconBorder: z.iconBorder,
        iconText: z.iconText,
        btnBg: z.btnBg,
        badges,
      };
    }

    // SKENARIO 5: Default (Semua Tingkat & Semua Jabar)
    const badges = attachKemenagBadge([{ label: 'Jawa Barat Database', bg: 'bg-indigo-500/15', text: 'text-indigo-300', border: 'border-indigo-400/30' }]);
    return {
      gradient: 'from-slate-950 via-slate-900 to-indigo-950',
      border: 'border-slate-800/80',
      glowPrimary: 'bg-indigo-500/10',
      glowSecondary: 'bg-emerald-500/5',
      iconBg: 'bg-indigo-600/20',
      iconBorder: 'border-indigo-500/30',
      iconText: 'text-indigo-400',
      btnBg: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-950/50',
      badges,
    };
  }, [typeFilter, selectedZone, subZoneFilter, kemenagFilter]);

  const activeProposalLead = proposalTargetLead || selectedLead || filteredLeads[0] || leads[0];
  const proposalData = customProposalData || (activeProposalLead ? initProposalDataForLead(activeProposalLead) : null);

  return (
    <div className="space-y-6">
      {/* Header Banner Canvassing Hunter (Dynamic Adaptive Modern SaaS Style) */}
      <div className={`rounded-2xl bg-gradient-to-br ${heroTheme.gradient} p-6 text-white shadow-xl border ${heroTheme.border} relative overflow-hidden transition-all duration-500`}>
        {/* Subtle glow highlights */}
        <div className={`absolute top-0 right-0 w-80 h-80 ${heroTheme.glowPrimary} rounded-full blur-3xl pointer-events-none transition-all duration-500`} />
        <div className={`absolute bottom-0 left-1/4 w-60 h-60 ${heroTheme.glowSecondary} rounded-full blur-2xl pointer-events-none transition-all duration-500`} />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${heroTheme.iconBg} ${heroTheme.iconText} border ${heroTheme.iconBorder} shadow-inner transition-all duration-300`}>
                <Compass className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl md:text-2xl font-black tracking-tight text-white">
                    Radar Canvassing & Intelijen Institusi
                  </h1>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {heroTheme.badges.map((b, idx) => (
                      <span
                        key={idx}
                        className={`rounded-full ${b.bg} border ${b.border} ${b.text} text-[11px] px-2.5 py-0.5 font-bold tracking-wide transition-all duration-300 shadow-xs flex items-center gap-1`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                        {b.label}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Pemetaan sebaran SD, SMP, SMA/SMK, & Kampus di Jawa Barat lengkap dengan Email Resmi, Akun Instagram, dan GPS Navigasi.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Tombol Buka Simulasi Harga Jual Marketing */}
            {onOpenPriceSimulator && (
              <button
                type="button"
                onClick={onOpenPriceSimulator}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-orange-400 hover:opacity-95 text-slate-950 font-black text-xs shadow-md transition-all cursor-pointer active:scale-95"
                title="Kalkulator Penentuan Harga Jual Marketing Otomatis (HPP Tersembunyi)"
              >
                <Zap className="h-4 w-4 text-slate-950 fill-slate-950" />
                <span>Hitung Harga Jual</span>
              </button>
            )}

            {/* Tombol Buka Template Email Proposal */}
            <button
              type="button"
              onClick={() => {
                const target = selectedLead || filteredLeads[0] || leads[0];
                if (target) setProposalTargetLead(target);
                setIsTemplateModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-white font-bold text-xs border border-white/10 shadow-sm transition-all cursor-pointer active:scale-95 backdrop-blur-sm"
              title="Buka Koleksi Surat Penawaran & Proposal Resmi AL HIJAZ GARMENT"
            >
              <FileText className={`h-4 w-4 ${heroTheme.iconText}`} />
              <span>Template Proposal</span>
            </button>

            {/* Tombol Copy Semua Email untuk Blast Marketing */}
            <button
              type="button"
              onClick={handleCopyAllEmails}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer active:scale-95"
              title="Salin semua email sekolah terfilter untuk broadcast email BCC"
            >
              {copiedEmails ? <Check className="h-4 w-4 text-emerald-200" /> : <Mail className="h-4 w-4 text-emerald-200" />}
              <span>{copiedEmails ? 'Email Tersalin' : `Salin ${totalEmailsCount} Email (BCC)`}</span>
            </button>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl ${heroTheme.btnBg} text-white font-bold text-xs shadow-md transition-all cursor-pointer active:scale-95`}
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Target</span>
            </button>
          </div>
        </div>

        {/* Quick KPI Bar (Clean FinTech Style - Dynamic Filter Count) */}
        <div className="relative z-10 mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/10">
          <div className="bg-slate-900/80 backdrop-blur-md rounded-xl p-3.5 border border-white/10 shadow-xs transition-all">
            <div className="text-[11px] text-slate-300 font-semibold flex items-center gap-1.5 uppercase tracking-wider">
              <School className={`h-3.5 w-3.5 ${heroTheme.iconText}`} /> Total Institusi
            </div>
            <div className="text-xl md:text-2xl font-black text-white mt-1 font-mono tracking-tight">
              {filteredLeads.length} <span className="text-xs text-slate-400 font-sans font-normal">Lokasi ({leads.length} Total)</span>
            </div>
          </div>

          <div className="bg-slate-900/80 backdrop-blur-md rounded-xl p-3.5 border border-white/10 shadow-xs transition-all">
            <div className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1.5 uppercase tracking-wider">
              <Mail className="h-3.5 w-3.5 text-emerald-400" /> Email Terverifikasi
            </div>
            <div className="text-xl md:text-2xl font-black text-emerald-300 mt-1 font-mono tracking-tight">
              {filteredLeads.filter((l) => Boolean(l.email)).length} <span className="text-xs text-slate-400 font-sans font-normal">Siap Blast</span>
            </div>
          </div>

          <div className="bg-slate-900/80 backdrop-blur-md rounded-xl p-3.5 border border-white/10 shadow-xs transition-all">
            <div className="text-[11px] text-amber-400 font-semibold flex items-center gap-1.5 uppercase tracking-wider">
              <TrendingUp className="h-3.5 w-3.5 text-amber-400" /> Pipeline Prospek
            </div>
            <div className="text-xl md:text-2xl font-black text-amber-300 mt-1 font-mono tracking-tight">
              {filteredLeads.filter((l) => ['TERHUBUNG_PIC', 'SAMPEL_TERKIRIM', 'PENAWARAN_HARGA'].includes(l.status)).length} <span className="text-xs text-slate-400 font-sans font-normal">Institusi</span>
            </div>
          </div>

          <div className="bg-slate-900/80 backdrop-blur-md rounded-xl p-3.5 border border-white/10 shadow-xs transition-all">
            <div className="text-[11px] text-slate-300 font-semibold flex items-center gap-1.5 uppercase tracking-wider">
              <Clock className="h-3.5 w-3.5 text-slate-400" /> Belum Terhubung
            </div>
            <div className="text-xl md:text-2xl font-black text-slate-200 mt-1 font-mono tracking-tight">
              {filteredLeads.filter((l) => l.status === 'BELUM_DIKUNJUNGI').length} <span className="text-xs text-slate-400 font-sans font-normal">Target Baru</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. FILTER TINGKAT PENDIDIKAN (KAMPUS, SMA/SMK, SMP, SD)                  */}
      {/* ========================================================================= */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-indigo-600" />
            Tingkat Pendidikan Institusi
          </span>
          <span className="text-xs text-slate-500 font-medium">
            Menampilkan <b className="text-slate-900 font-bold">{filteredLeads.length}</b> Institusi
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            { 
              id: 'all', 
              label: 'Semua Tingkat', 
              count: leads.length, 
              icon: Layers,
              activeCls: 'bg-gradient-to-r from-slate-900 to-indigo-950 text-white border-slate-900 shadow-md ring-2 ring-indigo-500/20',
              inactiveCls: 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200/90 hover:border-slate-300',
              iconActive: 'bg-white/10 text-indigo-300',
              iconInactive: 'bg-slate-100 text-slate-600',
              badgeActive: 'bg-indigo-600 text-white',
              badgeInactive: 'bg-slate-100 text-slate-700'
            },
            { 
              id: 'KAMPUS', 
              label: 'Kampus / Universitas', 
              count: leads.filter(l => l.type === 'KAMPUS').length, 
              icon: GraduationCap,
              activeCls: 'bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 text-white border-purple-600 shadow-md shadow-purple-500/20 ring-2 ring-purple-400/30',
              inactiveCls: 'bg-purple-50/70 hover:bg-purple-100/80 text-purple-950 border-purple-200/80 hover:border-purple-300',
              iconActive: 'bg-white/20 text-purple-200',
              iconInactive: 'bg-purple-200/60 text-purple-700',
              badgeActive: 'bg-white text-purple-900 font-black',
              badgeInactive: 'bg-purple-200/70 text-purple-900'
            },
            { 
              id: 'SMA_SMK', 
              label: 'SMA & SMK', 
              count: leads.filter(l => l.type === 'SMA_SMK').length, 
              icon: School,
              activeCls: 'bg-gradient-to-r from-blue-600 via-sky-600 to-blue-700 text-white border-sky-500 shadow-md shadow-sky-500/20 ring-2 ring-sky-400/30',
              inactiveCls: 'bg-sky-50/70 hover:bg-sky-100/80 text-sky-950 border-sky-200/80 hover:border-sky-300',
              iconActive: 'bg-white/20 text-sky-200',
              iconInactive: 'bg-sky-200/60 text-sky-700',
              badgeActive: 'bg-white text-blue-900 font-black',
              badgeInactive: 'bg-sky-200/70 text-sky-900'
            },
            { 
              id: 'SMP', 
              label: 'SMP / MTs', 
              count: leads.filter(l => l.type === 'SMP').length, 
              icon: BookOpen,
              activeCls: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white border-emerald-500 shadow-md shadow-emerald-500/20 ring-2 ring-emerald-400/30',
              inactiveCls: 'bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-950 border-emerald-200/80 hover:border-emerald-300',
              iconActive: 'bg-white/20 text-emerald-200',
              iconInactive: 'bg-emerald-200/60 text-emerald-700',
              badgeActive: 'bg-white text-emerald-900 font-black',
              badgeInactive: 'bg-emerald-200/70 text-emerald-900'
            },
            { 
              id: 'SD', 
              label: 'SD / MI', 
              count: leads.filter(l => l.type === 'SD').length, 
              icon: Sparkles,
              activeCls: 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white border-amber-400 shadow-md shadow-amber-500/20 ring-2 ring-amber-300/30',
              inactiveCls: 'bg-amber-50/70 hover:bg-amber-100/80 text-amber-950 border-amber-200/80 hover:border-amber-300',
              iconActive: 'bg-white/20 text-amber-100',
              iconInactive: 'bg-amber-200/60 text-amber-800',
              badgeActive: 'bg-white text-amber-950 font-black',
              badgeInactive: 'bg-amber-200/70 text-amber-900'
            },
          ].map((lvl) => {
            const isActive = typeFilter === lvl.id;
            const IconComp = lvl.icon;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => {
                  setTypeFilter(lvl.id);
                  setCurrentPage(1);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between shadow-xs ${
                  isActive ? lvl.activeCls : lvl.inactiveCls
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className={`p-1.5 rounded-lg shrink-0 transition-colors ${isActive ? lvl.iconActive : lvl.iconInactive}`}>
                    <IconComp className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-bold truncate">{lvl.label}</span>
                </div>
                <span className={`text-[11px] font-black px-2 py-0.5 rounded-full font-mono shrink-0 ml-1.5 transition-colors ${
                  isActive ? lvl.badgeActive : lvl.badgeInactive
                }`}>
                  {lvl.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ========================================================================= */}
      {/* 2. FILTER WILAYAH SE-JAWA BARAT                                          */}
      {/* ========================================================================= */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <Map className="h-4 w-4 text-indigo-600" />
            Zona Wilayah Distribusi Jawa Barat
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {REGION_ZONES.map((zone) => {
            const isZoneActive = selectedZone === zone.id;
            const countInZone = zone.id === 'ALL'
              ? leads.length
              : leads.filter((l) => l.regionZone === zone.id).length;

            const themeMap: Record<string, {
              activeBg: string;
              inactiveBg: string;
              badgeActive: string;
              badgeInactive: string;
              countActive: string;
              countInactive: string;
            }> = {
              ALL: {
                activeBg: 'bg-gradient-to-br from-slate-900 to-indigo-950 text-white border-indigo-600 shadow-md ring-1 ring-indigo-400/30',
                inactiveBg: 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200/90',
                badgeActive: 'bg-white/15 text-indigo-200 border border-white/20',
                badgeInactive: 'bg-slate-100 text-slate-600',
                countActive: 'bg-indigo-500 text-white',
                countInactive: 'bg-slate-100 text-slate-700',
              },
              BANDUNG_RAYA: {
                activeBg: 'bg-gradient-to-br from-indigo-600 to-blue-700 text-white border-indigo-500 shadow-md ring-1 ring-indigo-300',
                inactiveBg: 'bg-gradient-to-br from-indigo-50/60 to-white hover:bg-indigo-50 text-indigo-950 border-indigo-200/80',
                badgeActive: 'bg-white/20 text-white border border-white/25',
                badgeInactive: 'bg-indigo-100/90 text-indigo-800',
                countActive: 'bg-white text-indigo-700 shadow-xs',
                countInactive: 'bg-indigo-100 text-indigo-800',
              },
              BOGOR_DEPOK: {
                activeBg: 'bg-gradient-to-br from-sky-600 to-cyan-700 text-white border-sky-500 shadow-md ring-1 ring-sky-300',
                inactiveBg: 'bg-gradient-to-br from-sky-50/60 to-white hover:bg-sky-50 text-sky-950 border-sky-200/80',
                badgeActive: 'bg-white/20 text-white border border-white/25',
                badgeInactive: 'bg-sky-100/90 text-sky-800',
                countActive: 'bg-white text-sky-700 shadow-xs',
                countInactive: 'bg-sky-100 text-sky-800',
              },
              BEKASI_KARAWANG: {
                activeBg: 'bg-gradient-to-br from-amber-600 to-orange-600 text-white border-amber-500 shadow-md ring-1 ring-amber-300',
                inactiveBg: 'bg-gradient-to-br from-amber-50/60 to-white hover:bg-amber-50 text-amber-950 border-amber-200/80',
                badgeActive: 'bg-white/20 text-white border border-white/25',
                badgeInactive: 'bg-amber-100/90 text-amber-900',
                countActive: 'bg-white text-amber-700 shadow-xs',
                countInactive: 'bg-amber-100 text-amber-800',
              },
              PRIANGAN_TIMUR: {
                activeBg: 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white border-emerald-500 shadow-md ring-1 ring-emerald-300',
                inactiveBg: 'bg-gradient-to-br from-emerald-50/60 to-white hover:bg-emerald-50 text-emerald-950 border-emerald-200/80',
                badgeActive: 'bg-white/20 text-white border border-white/25',
                badgeInactive: 'bg-emerald-100/90 text-emerald-900',
                countActive: 'bg-white text-emerald-700 shadow-xs',
                countInactive: 'bg-emerald-100 text-emerald-800',
              },
              CIREBON_PANTURA: {
                activeBg: 'bg-gradient-to-br from-purple-600 to-violet-700 text-white border-purple-500 shadow-md ring-1 ring-purple-300',
                inactiveBg: 'bg-gradient-to-br from-purple-50/60 to-white hover:bg-purple-50 text-purple-950 border-purple-200/80',
                badgeActive: 'bg-white/20 text-white border border-white/25',
                badgeInactive: 'bg-purple-100/90 text-purple-900',
                countActive: 'bg-white text-purple-700 shadow-xs',
                countInactive: 'bg-purple-100 text-purple-800',
              },
            };

            const theme = themeMap[zone.id] || themeMap.ALL;

            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => {
                  setSelectedZone(zone.id);
                  setCurrentPage(1);
                  const firstInZone = zone.id === 'ALL'
                    ? leads[0]
                    : leads.find((l) => l.regionZone === zone.id);
                  if (firstInZone) setSelectedLead(firstInZone);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer shadow-xs ${
                  isZoneActive ? theme.activeBg : theme.inactiveBg
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                    isZoneActive ? theme.badgeActive : theme.badgeInactive
                  }`}>
                    {zone.badge}
                  </span>
                  <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-full font-mono ${
                    isZoneActive ? theme.countActive : theme.countInactive
                  }`}>
                    {countInZone}
                  </span>
                </div>
                <h4 className="font-extrabold text-xs mt-2 truncate">
                  {zone.label}
                </h4>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-Wilayah Khusus Bandung Raya (Kemendikbudristek & Kemenag) */}
      {(selectedZone === 'ALL' || selectedZone === 'BANDUNG_RAYA') && (
        <div className="bg-gradient-to-br from-indigo-50/70 via-white to-sky-50/70 border border-indigo-200/80 rounded-2xl p-4 space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-2.5">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-indigo-600" />
              Sub-Wilayah Aglomerasi Bandung Raya
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500 font-semibold mr-1">Afiliasi:</span>
              <button
                type="button"
                onClick={() => { setKemenagFilter('all'); setCurrentPage(1); }}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  kemenagFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-xs ring-1 ring-slate-800'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                Semua Lembaga
              </button>
              <button
                type="button"
                onClick={() => { setKemenagFilter('KEMENDIKBUD'); setCurrentPage(1); }}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  kemenagFilter === 'KEMENDIKBUD'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs ring-1 ring-blue-500/50'
                    : 'bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50'
                }`}
              >
                <Landmark className="h-3.5 w-3.5" />
                <span>Kemendikbud</span>
              </button>
              <button
                type="button"
                onClick={() => { setKemenagFilter('KEMENAG'); setCurrentPage(1); }}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  kemenagFilter === 'KEMENAG'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs ring-1 ring-emerald-500/50'
                    : 'bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50'
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                <span>Kemenag (MAN / UIN)</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {[
              {
                id: 'all',
                label: 'Semua Bandung',
                desc: 'Seluruh 4 Sub-Wilayah',
                icon: MapPin,
                activeBg: 'bg-gradient-to-br from-slate-900 to-indigo-950 text-white border-slate-900 shadow-md ring-1 ring-indigo-400/30',
                inactiveBg: 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200/90',
                iconActive: 'bg-white/15 text-indigo-200',
                iconInactive: 'bg-slate-100 text-slate-600',
                badgeActive: 'bg-indigo-500 text-white',
                badgeInactive: 'bg-slate-100 text-slate-700',
              },
              {
                id: 'KOTA_BANDUNG',
                label: 'Kota Bandung',
                desc: 'Pusat, Dago, Sukajadi',
                icon: Building2,
                activeBg: 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-blue-500 shadow-md ring-1 ring-blue-300',
                inactiveBg: 'bg-gradient-to-br from-blue-50/60 to-white hover:bg-blue-50 text-blue-950 border-blue-200/80',
                iconActive: 'bg-white/20 text-white',
                iconInactive: 'bg-blue-100 text-blue-700',
                badgeActive: 'bg-white text-blue-700 shadow-xs',
                badgeInactive: 'bg-blue-100 text-blue-800',
              },
              {
                id: 'BANDUNG_TIMUR',
                label: 'Bandung Timur',
                desc: 'Cibiru, Ujungberung, Gedebage',
                icon: Navigation,
                activeBg: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white border-amber-500 shadow-md ring-1 ring-amber-300',
                inactiveBg: 'bg-gradient-to-br from-amber-50/60 to-white hover:bg-amber-50 text-amber-950 border-amber-200/80',
                iconActive: 'bg-white/20 text-white',
                iconInactive: 'bg-amber-100 text-amber-700',
                badgeActive: 'bg-white text-amber-700 shadow-xs',
                badgeInactive: 'bg-amber-100 text-amber-800',
              },
              {
                id: 'BANDUNG_BARAT',
                label: 'Bandung Barat & Cimahi',
                desc: 'Lembang, Padalarang, Cimahi',
                icon: Compass,
                activeBg: 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white border-emerald-500 shadow-md ring-1 ring-emerald-300',
                inactiveBg: 'bg-gradient-to-br from-emerald-50/60 to-white hover:bg-emerald-50 text-emerald-950 border-emerald-200/80',
                iconActive: 'bg-white/20 text-white',
                iconInactive: 'bg-emerald-100 text-emerald-700',
                badgeActive: 'bg-white text-emerald-700 shadow-xs',
                badgeInactive: 'bg-emerald-100 text-emerald-800',
              },
              {
                id: 'BANDUNG_SELATAN',
                label: 'Bandung Selatan',
                desc: 'Baleendah, Soreang, Banjaran',
                icon: Map,
                activeBg: 'bg-gradient-to-br from-cyan-600 to-teal-600 text-white border-cyan-500 shadow-md ring-1 ring-cyan-300',
                inactiveBg: 'bg-gradient-to-br from-cyan-50/60 to-white hover:bg-cyan-50 text-cyan-950 border-cyan-200/80',
                iconActive: 'bg-white/20 text-white',
                iconInactive: 'bg-cyan-100 text-cyan-700',
                badgeActive: 'bg-white text-cyan-700 shadow-xs',
                badgeInactive: 'bg-cyan-100 text-cyan-800',
              },
            ].map((sub) => {
              const isActive = subZoneFilter === sub.id;
              const IconComponent = sub.icon;
              const countInSub = sub.id === 'all' 
                ? leads.filter(l => l.regionZone === 'BANDUNG_RAYA').length
                : leads.filter(l => l.subZone === sub.id).length;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setSubZoneFilter(sub.id);
                    setCurrentPage(1);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between shadow-xs ${
                    isActive ? sub.activeBg : sub.inactiveBg
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`p-1.5 rounded-lg ${isActive ? sub.iconActive : sub.iconInactive}`}>
                      <IconComponent className="h-3.5 w-3.5" />
                    </span>
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full font-mono ${
                      isActive ? sub.badgeActive : sub.badgeInactive
                    }`}>
                      {countInSub}
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <div className="text-xs font-bold leading-tight">{sub.label}</div>
                    <div className={`text-[10px] truncate mt-0.5 ${isActive ? 'text-white/80' : 'text-slate-500'}`}>
                      {sub.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Pipeline Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1 mr-1">
            <Filter className="h-3.5 w-3.5" /> Pipeline:
          </span>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 cursor-pointer"
          >
            <option value="all">Semua Status Pipeline ({filteredLeads.length})</option>
            <option value="BELUM_DIKUNJUNGI">01. Belum Dikunjungi</option>
            <option value="TERHUBUNG_PIC">02. Dapat Kontak PIC</option>
            <option value="SAMPEL_TERKIRIM">03. Sampel Diterima</option>
            <option value="PENAWARAN_HARGA">04. Negosiasi Penawaran</option>
            <option value="CLOSING_SPK">05. CLOSING SPK 🎉</option>
          </select>
        </div>

        <div className="relative min-w-[280px]">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari sekolah, kampus, kota, email, IG..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-500 font-medium"
          />
        </div>
      </div>

      {/* Main Grid: Card Explorer + Selected Lead Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Tabel & Kartu Canvassing (7 Kolom) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="overflow-x-auto overflow-y-auto max-h-[640px] rounded-2xl border border-slate-200 relative scrollbar-thin bg-white shadow-xs">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="sticky top-0 z-20 bg-slate-900 text-white uppercase text-[10px] tracking-wider shadow-xs">
                <tr className="sticky top-0 z-20 bg-slate-900">
                  <th className="p-3 sticky top-0 z-20 bg-slate-900">Sekolah / Kampus</th>
                  <th className="p-3 sticky top-0 z-20 bg-slate-900">Email & Media Sosial</th>
                  <th className="p-3 sticky top-0 z-20 bg-slate-900">Potensi Order</th>
                  <th className="p-3 sticky top-0 z-20 bg-slate-900 text-center">Pipeline</th>
                  <th className="p-3 sticky top-0 z-20 bg-slate-900 text-center print:hidden">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedLeads.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-slate-400">
                      <Target className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                      <p className="font-bold text-slate-600">Tidak ada target yang sesuai filter di zona ini</p>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedZone('ALL');
                          setTypeFilter('all');
                          setStatusFilter('all');
                          setSearchQuery('');
                        }}
                        className="mt-2 text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Reset semua filter
                      </button>
                    </td>
                  </tr>
                ) : (
                  paginatedLeads.map((lead) => {
                    const isSelected = selectedLead?.id === lead.id;
                    const typeInfo = TYPE_CONFIG[lead.type] || TYPE_CONFIG.KOMUNITAS;
                    const statusInfo = STATUS_CONFIG[lead.status] || STATUS_CONFIG.BELUM_DIKUNJUNGI;

                    return (
                      <tr 
                        key={lead.id}
                        onClick={() => setSelectedLead(lead)}
                        className={`transition-colors cursor-pointer ${
                          isSelected ? 'bg-purple-50/80 font-semibold' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="p-3">
                          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                            <span className={`px-1.5 py-0.2 rounded text-[9px] font-black uppercase border ${typeInfo.badgeCls}`}>
                              {typeInfo.label}
                            </span>
                            {lead.kementerian && (
                              <span className={`px-1.5 py-0.2 rounded text-[9px] font-black border ${
                                lead.kementerian === 'KEMENAG'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : 'bg-blue-100 text-blue-800 border-blue-300'
                              }`}>
                                {lead.kementerian === 'KEMENAG' ? '🕌 Kemenag' : '🏛️ Kemendikbud'}
                              </span>
                            )}
                            {lead.npsn && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-amber-50 text-amber-900 border border-amber-200">
                                NPSN: {lead.npsn}
                              </span>
                            )}
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              📍 {lead.city}
                            </span>
                          </div>
                          <h4 className="font-black text-slate-900 text-xs leading-snug">
                            {lead.name}
                          </h4>
                          <p className="text-[10px] text-slate-500 truncate max-w-xs mt-0.5">
                            {lead.address}
                          </p>
                        </td>

                        {/* Kolom Email & Instagram */}
                        <td className="p-3">
                          <div className="space-y-1">
                            {lead.email ? (
                              <a
                                href={getEmailProposalHref(lead)}
                                onClick={(e) => e.stopPropagation()}
                                className="text-[11px] font-mono text-indigo-700 hover:text-indigo-900 font-bold flex items-center gap-1 hover:underline truncate max-w-[190px]"
                                title="Klik untuk kirim email proposal penawaran"
                              >
                                <Mail className="h-3 w-3 shrink-0 text-indigo-500" />
                                <span className="truncate">{lead.email}</span>
                              </a>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">Belum ada email</span>
                            )}

                            {lead.instagram && (
                              <a
                                href={`https://instagram.com/${lead.instagram.replace('@', '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-[10px] font-bold text-pink-700 hover:text-pink-900 flex items-center gap-1 hover:underline"
                                title="Buka profil Instagram"
                              >
                                <span className="text-pink-600 font-black">IG:</span>
                                <span>{lead.instagram}</span>
                              </a>
                            )}
                          </div>
                        </td>

                        <td className="p-3">
                          <span className="font-bold text-slate-800 block text-xs">
                            {lead.potentialProducts}
                          </span>
                          <span className="text-[10px] font-mono text-emerald-700 font-black">
                            Est: {lead.estimatedQty}
                          </span>
                        </td>

                        <td className="p-3 text-center whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black border ${statusInfo.cls}`}>
                            {statusInfo.label}
                          </span>
                        </td>

                        <td className="p-3 text-center whitespace-nowrap print:hidden">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Tombol Buat & Unduh Surat Penawaran Resmi */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenProposalModal(lead);
                              }}
                              className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center gap-1 shadow-2xs border border-emerald-300 cursor-pointer active:scale-95 transition-all"
                              title="Buat Surat Penawaran Resmi & Unduh PDF untuk institusi ini"
                            >
                              <FileText className="h-3 w-3 text-emerald-600" />
                              <span className="hidden sm:inline">Surat Penawaran</span>
                            </button>

                            {/* Tombol Email Langsung */}
                            {lead.email && (
                              <a
                                href={getEmailProposalHref(lead)}
                                onClick={(e) => e.stopPropagation()}
                                className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] flex items-center gap-1 shadow-2xs border border-indigo-200"
                                title="Kirim Email Penawaran Langsung"
                              >
                                <Send className="h-3 w-3" />
                                <span className="hidden sm:inline">Email</span>
                              </a>
                            )}

                            {/* Tombol Rute Maps */}
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${lead.latitude},${lead.longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] flex items-center gap-1 shadow-xs"
                              title="Buka Navigasi Rute Maps"
                            >
                              <Navigation className="h-3 w-3" />
                              <span className="hidden sm:inline">Rute</span>
                            </a>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedLead(lead);
                                setVisitStatus(lead.status);
                                setVisitContactPerson(lead.contactPerson || '');
                                setVisitContactPhone(lead.contactPhone || '');
                                setVisitNotes(lead.notes || '');
                                setIsVisitModalOpen(true);
                              }}
                              className="px-2 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-bold text-[10px] cursor-pointer"
                            >
                              Catat
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <DataTablePagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredLeads.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            itemName="sekolah & kampus"
          />
        </div>

        {/* Kolom Kanan: Detail & Peta Radar Interaktif (5 Kolom) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 sticky top-20">
            {/* Header Radar Mini */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-[11px] font-black uppercase text-indigo-700 tracking-wider">
                    Radar GPS & Satelit Canvassing
                  </span>
                </div>
                <h3 className="text-sm font-black text-slate-900 mt-0.5">
                  {selectedLead ? selectedLead.name : currentZoneConfig.label}
                </h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 border border-purple-200 font-mono">
                {selectedLead ? `📍 ${selectedLead.city}` : currentZoneConfig.badge}
              </span>
            </div>

            {/* Peta Mini Interaktif OpenStreetMap */}
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 aspect-video bg-slate-100 shadow-inner">
              <iframe
                title="Target Location Map"
                width="100%"
                height="100%"
                frameBorder="0"
                scrolling="no"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${mapLng - mapSpan}%2C${mapLat - mapSpan}%2C${mapLng + mapSpan}%2C${mapLat + mapSpan}&layer=mapnik&marker=${mapLat}%2C${mapLng}`}
                className="w-full h-full"
              />
              <div className="absolute top-2 left-2 bg-slate-950/80 backdrop-blur-xs text-white text-[9px] font-black px-2 py-1 rounded-md shadow-xs">
                {selectedLead ? `Target: ${selectedLead.name}` : `Area: ${currentZoneConfig.label}`}
              </div>
            </div>

            {/* Tombol Aksi Utama: Kirim Email & Navigasi Maps */}
            <div className="space-y-2">
              {selectedLead && selectedLead.email ? (
                <a
                  href={getEmailProposalHref(selectedLead)}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <Mail className="h-4 w-4" />
                  <span>Kirim Email Proposal ke {selectedLead.email}</span>
                </a>
              ) : null}

              {selectedLead ? (
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${selectedLead.latitude},${selectedLead.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all"
                  >
                    <Navigation className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Rute Google Maps</span>
                  </a>

                  {selectedLead.instagram ? (
                    <a
                      href={`https://instagram.com/${selectedLead.instagram.replace('@', '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>Buka Instagram IG</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setVisitStatus(selectedLead.status);
                        setVisitContactPerson(selectedLead.contactPerson || '');
                        setVisitContactPhone(selectedLead.contactPhone || '');
                        setVisitNotes(selectedLead.notes || '');
                        setIsVisitModalOpen(true);
                      }}
                      className="py-2 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 font-bold text-xs flex items-center justify-center gap-1.5 border border-purple-200"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Catat Kunjungan</span>
                    </button>
                  )}
                </div>
              ) : null}

              {/* Tombol Radar Pencarian Google Maps di Area Ini */}
              <a
                href={`https://www.google.com/maps/search/${currentZoneConfig.gmapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 transition-all border border-slate-200"
              >
                <CompassIcon className="h-4 w-4 text-indigo-600" />
                <span>Buka Radar Maps di {currentZoneConfig.label}</span>
                <ExternalLink className="h-3 w-3 text-slate-400" />
              </a>
            </div>

            {/* Quick Picker Chips: Sekolah & Kampus di Wilayah Aktif */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider flex items-center gap-1">
                <Layers className="h-3 w-3 text-purple-600" />
                Sekolah & Kampus di {currentZoneConfig.label}:
              </span>
              <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto pr-1">
                {filteredLeads.slice(0, 20).map((item) => {
                  const isCurrent = selectedLead?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedLead(item)}
                      className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-purple-50 hover:border-purple-300'
                      }`}
                    >
                      {item.name.replace(/\(.*?\)/g, '').trim()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Rincian Target Terpilih */}
            {selectedLead && (
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-2">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Alamat Lengkap</span>
                  <p className="font-semibold text-slate-800">{selectedLead.address}</p>
                </div>
                {(selectedLead.npsn || selectedLead.kementerian || selectedLead.subZone) && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-200/60">
                    {selectedLead.kementerian && (
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                        selectedLead.kementerian === 'KEMENAG' 
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300' 
                          : 'bg-blue-100 text-blue-800 border-blue-300'
                      }`}>
                        {selectedLead.kementerian === 'KEMENAG' ? '🕌 Naungan Kemenag' : '🏛️ Kemendikbudristek'}
                      </span>
                    )}
                    {selectedLead.npsn && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        NPSN / Kode: <b>{selectedLead.npsn}</b>
                      </span>
                    )}
                    {selectedLead.subZone && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                        📍 {selectedLead.subZone.replace('_', ' ')}
                      </span>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Potensi Pesanan</span>
                    <p className="font-bold text-slate-900">{selectedLead.potentialProducts}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Estimasi Qty</span>
                    <p className="font-black text-emerald-700">{selectedLead.estimatedQty}</p>
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-200/60">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Kontak PIC / Organisasi</span>
                  {selectedLead.contactPerson ? (
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="font-bold text-slate-900">{selectedLead.contactPerson}</span>
                      {selectedLead.contactPhone && (
                        <a
                          href={`https://wa.me/${selectedLead.contactPhone.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-bold text-[10px] flex items-center gap-1 shadow-xs hover:bg-emerald-500"
                        >
                          <Phone className="h-3 w-3" />
                          <span>Chat WA</span>
                        </a>
                      )}
                    </div>
                  ) : (
                    <span className="text-slate-400 italic text-[11px]">Belum terdata, temui PIC saat kunjungan</span>
                  )}
                </div>

                {selectedLead.notes && (
                  <div className="pt-1 border-t border-slate-200/60">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Catatan Intelijen Tim Marketing</span>
                    <p className="text-slate-600 italic text-[11px] mt-0.5">&quot;{selectedLead.notes}&quot;</p>
                  </div>
                )}

                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleOpenProposalModal(selectedLead)}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95 transition-all"
                  >
                    <FileText className="h-4 w-4" />
                    <span>Buat & Unduh Surat Penawaran Resmi</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setVisitStatus(selectedLead.status);
                      setVisitContactPerson(selectedLead.contactPerson || '');
                      setVisitContactPhone(selectedLead.contactPhone || '');
                      setVisitNotes(selectedLead.notes || '');
                      setIsVisitModalOpen(true);
                    }}
                    className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Update Hasil Kunjungan & PIC Lapangan</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL: LAPORKAN HASIL KUNJUNGAN CANVASSING */}
      {isVisitModalOpen && selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <FileText className="h-4 w-4 text-purple-600" />
                Catat Hasil Kunjungan Canvassing
              </h2>
              <button
                type="button"
                onClick={() => setIsVisitModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateVisit} className="space-y-3">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <p className="font-black text-slate-900">{selectedLead.name}</p>
                <p className="text-slate-500 text-[11px] mt-0.5">{selectedLead.address}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status Progres Canvassing</label>
                <select
                  value={visitStatus}
                  onChange={(e) => setVisitStatus(e.target.value as any)}
                  className="w-full text-xs border border-slate-300 rounded-xl p-2.5 font-bold bg-white"
                >
                  <option value="BELUM_DIKUNJUNGI">01. Belum Dikunjungi</option>
                  <option value="TERHUBUNG_PIC">02. Dapat Kontak PIC / OSIS / BEM</option>
                  <option value="SAMPEL_TERKIRIM">03. Sampel Kain & Katalog Diterima Klien</option>
                  <option value="PENAWARAN_HARGA">04. Tahap Negosiasi Harga / SPK</option>
                  <option value="CLOSING_SPK">05. CLOSING SPK ORDER RESMI 🎉</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nama PIC / Jabatan</label>
                  <input
                    type="text"
                    placeholder="Cth: Mas Dika (Ketua Himpunan)"
                    value={visitContactPerson}
                    onChange={(e) => setVisitContactPerson(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-xl p-2 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nomor WhatsApp PIC</label>
                  <input
                    type="text"
                    placeholder="0812-xxxx-xxxx"
                    value={visitContactPhone}
                    onChange={(e) => setVisitContactPhone(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-xl p-2 font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Catatan Hasil Pertemuan & Follow Up</label>
                <textarea
                  rows={3}
                  placeholder="Cth: Sudah serahkan katalog jaket varsity. Rencana mereka butuh 350 pcs di bulan depan..."
                  value={visitNotes}
                  onChange={(e) => setVisitNotes(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-xl p-2 font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsVisitModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs cursor-pointer"
                >
                  Simpan Laporan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH TARGET LOKASI BARU */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Plus className="h-4 w-4 text-purple-600" />
                Tambah Target Sekolah / Kampus Baru
              </h2>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddNewLead} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Kampus / Sekolah / Instansi</label>
                <input
                  type="text"
                  required
                  placeholder="Cth: SMAN 1 Bogor"
                  value={newLeadForm.name}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, name: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded-xl p-2 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tingkat Pendidikan</label>
                  <select
                    value={newLeadForm.type}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, type: e.target.value as any })}
                    className="w-full text-xs border border-slate-300 rounded-xl p-2 font-semibold bg-white"
                  >
                    <option value="KAMPUS">🎓 Kampus & Universitas</option>
                    <option value="SMA_SMK">🏫 SMA & SMK</option>
                    <option value="SMP">🎒 SMP / MTs</option>
                    <option value="SD">🧒 SD / MI</option>
                    <option value="INSTANSI_PERUSAHAAN">🏢 Instansi & Perusahaan</option>
                    <option value="KOMUNITAS">🎯 Komunitas</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Zona Jawa Barat</label>
                  <select
                    value={newLeadForm.regionZone}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, regionZone: e.target.value as JabarRegionZone })}
                    className="w-full text-xs border border-slate-300 rounded-xl p-2 font-semibold bg-white"
                  >
                    <option value="BANDUNG_RAYA">Bandung Raya (Bandung & Cimahi)</option>
                    <option value="BOGOR_DEPOK">Bogor, Depok & Sukabumi</option>
                    <option value="BEKASI_KARAWANG">Bekasi, Karawang & Purwakarta</option>
                    <option value="PRIANGAN_TIMUR">Priangan Timur (Garut & Tasik)</option>
                    <option value="CIREBON_PANTURA">Cirebon & Pantura</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Resmi Sekolah</label>
                  <input
                    type="email"
                    placeholder="info@sekolah.sch.id"
                    value={newLeadForm.email}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
                    className="w-full text-xs border border-slate-300 rounded-xl p-2 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Akun Instagram (@)</label>
                  <input
                    type="text"
                    placeholder="@osis_sman1"
                    value={newLeadForm.instagram}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, instagram: e.target.value })}
                    className="w-full text-xs border border-slate-300 rounded-xl p-2 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Lengkap</label>
                <input
                  type="text"
                  placeholder="Cth: Jl. Ir. H. Juanda No.16, Kota Bogor"
                  value={newLeadForm.address}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, address: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded-xl p-2 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Potensi Produk</label>
                  <input
                    type="text"
                    placeholder="Cth: Jaket Varsity Angkatan"
                    value={newLeadForm.potentialProducts}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, potentialProducts: e.target.value })}
                    className="w-full text-xs border border-slate-300 rounded-xl p-2 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Estimasi Kuantitas</label>
                  <input
                    type="text"
                    placeholder="Cth: 300 Pcs"
                    value={newLeadForm.estimatedQty}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, estimatedQty: e.target.value })}
                    className="w-full text-xs border border-slate-300 rounded-xl p-2 font-medium"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs cursor-pointer"
                >
                  Daftarkan Target
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ========================================================================= */}
      {/* MODAL: DOKUMEN SURAT PENAWARAN & PROPOSAL RESMI AL HIJAZ GARMENT */}
      {/* ========================================================================= */}
      {isTemplateModalOpen && activeProposalLead && proposalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-2 sm:p-4 overflow-y-auto">
          <div className="relative w-full max-w-5xl max-h-[94vh] flex flex-col rounded-2xl bg-slate-100 border border-slate-200/80 shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
            {/* Header Modal */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white p-4 sm:px-6 flex items-center justify-between shrink-0 border-b border-white/10">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-700 p-1 flex items-center justify-center shrink-0 shadow-md border border-white/20">
                  <img
                    src={ARMEY_COMPANY_INFO.logoWhiteUrl}
                    alt="AL HIJAZ"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.src = 'https://www.alhijaz-management-system.com/armey-logo-white.png';
                    }}
                  />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black tracking-tight flex items-center gap-2">
                    <span>Surat Penawaran Kerjasama & Proposal Resmi</span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/25 text-emerald-300 border border-emerald-400/30">
                      AL HIJAZ GARMENT
                    </span>
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Dokumen administrasi sah untuk <b className="text-white">{proposalData.institutionName}</b> &bull; NIB: {ARMEY_COMPANY_INFO.nib}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsTemplateModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Navigation Tabs & Action Bar */}
            <div className="bg-white border-b border-slate-200 p-2.5 sm:px-6 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-xs">
              {/* Tab Mode (Pratinjau, Edit, Katalog) */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setProposalModalTab('preview')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    proposalModalTab === 'preview'
                      ? 'bg-white text-indigo-700 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Pratinjau Surat A4</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProposalModalTab('edit')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    proposalModalTab === 'edit'
                      ? 'bg-white text-indigo-700 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit Isi Dokumen</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProposalModalTab('catalog')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    proposalModalTab === 'catalog'
                      ? 'bg-white text-indigo-700 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <PackageCheck className="h-3.5 w-3.5" />
                  <span>
                    Lampiran Katalog ({proposalData.selectedCatalogIds?.length || 0})
                  </span>
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Cetak / Download PDF */}
                <button
                  type="button"
                  onClick={() => handlePrintProposal(activeProposalLead)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all"
                  title="Cetak dokumen resmi atau simpan langsung sebagai PDF A4"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Cetak / PDF A4</span>
                </button>

                {/* Salin Teks Dokumen */}
                <button
                  type="button"
                  onClick={() => handleCopyProposalText(activeProposalLead)}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 border border-slate-200 cursor-pointer active:scale-95 transition-all"
                  title="Salin teks formal untuk Microsoft Word / Email"
                >
                  {copiedTemplate ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-600" />}
                  <span>{copiedTemplate ? 'Tersalin!' : 'Salin Teks'}</span>
                </button>

                {/* WhatsApp PIC */}
                <a
                  href={getWhatsAppProposalUrl(activeProposalLead)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all active:scale-95"
                  title="Buka WhatsApp dengan pesan pengantar penawaran resmi"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Chat WA PIC</span>
                </a>

                {/* Email Langsung */}
                {activeProposalLead.email && (
                  <a
                    href={getEmailProposalHref(activeProposalLead)}
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all active:scale-95"
                    title="Buka aplikasi Email untuk kirim penawaran"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Kirim Email</span>
                  </a>
                )}
              </div>
            </div>

            {/* Selector Institusi Cepat */}
            <div className="bg-slate-50/80 px-4 py-2 border-b border-slate-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 max-w-md w-full">
                <span className="text-[11px] font-bold text-slate-500 shrink-0">Target Institusi:</span>
                <select
                  value={activeProposalLead.id}
                  onChange={(e) => {
                    const found = leads.find((l) => l.id === e.target.value);
                    if (found) {
                      setProposalTargetLead(found);
                      setSelectedLead(found);
                      setCustomProposalData(initProposalDataForLead(found));
                    }
                  }}
                  className="text-xs font-bold bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-full sm:max-w-sm cursor-pointer truncate shadow-2xs"
                >
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.city})
                    </option>
                  ))}
                </select>
              </div>

              {proposalModalTab === 'edit' && (
                <button
                  type="button"
                  onClick={handleResetProposal}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset ke Standar</span>
                </button>
              )}
            </div>

            {/* TAB CONTENT 1: PRATINJAU SURAT (A4 Aesthetic) */}
            {proposalModalTab === 'preview' && (
              <div className="overflow-y-auto p-4 sm:p-8 flex-1 bg-gradient-to-b from-slate-200/80 to-slate-300/80">
                <div 
                  id="printable-proposal-content"
                  className="max-w-3xl mx-auto bg-white p-8 sm:p-12 rounded-xl border border-slate-300/90 text-slate-900 shadow-xl text-xs sm:text-[13px] leading-relaxed font-serif relative"
                >
                  {/* Floating Edit Button Quick Access */}
                  <div className="absolute top-4 right-4 print:hidden">
                    <button
                      type="button"
                      onClick={() => setProposalModalTab('edit')}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-sans font-bold text-[11px] border border-indigo-200 flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit Isi Surat</span>
                    </button>
                  </div>

                  {/* KOP SURAT RESMI MODERN */}
                  <div className="border-b-2 border-slate-950 pb-3 flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-slate-950 p-1.5 flex items-center justify-center shrink-0 shadow-sm border border-slate-700 overflow-hidden">
                      <img
                        src={ARMEY_COMPANY_INFO.logoWhiteUrl}
                        alt="AL HIJAZ"
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.src = 'https://www.alhijaz-management-system.com/armey-logo-white.png';
                        }}
                      />
                    </div>
                    <div className="text-center flex-1 pr-6 sm:pr-0">
                      <h1 className="text-base sm:text-lg font-black tracking-wider uppercase text-slate-950 font-sans leading-tight">
                        {ARMEY_COMPANY_INFO.brand}
                      </h1>
                      <div className="text-xs font-bold text-slate-900 font-sans tracking-wide mt-0.5">
                        {ARMEY_COMPANY_INFO.name} &bull; NIB: {ARMEY_COMPANY_INFO.nib}
                      </div>
                      <div className="text-[10px] text-slate-600 font-sans italic mt-0.5">
                        Produsen Spesialis Seragam Sekolah & Kampus, Jas Almamater, Jaket Angkatan & Merchandise Korporat
                      </div>
                      <div className="text-[9px] text-slate-500 font-sans mt-0.5 leading-tight">
                        {ARMEY_COMPANY_INFO.address} &bull; Hotline WA: {ARMEY_COMPANY_INFO.phone1} / {ARMEY_COMPANY_INFO.phone2} &bull; Email: {ARMEY_COMPANY_INFO.email} &bull; Web: {ARMEY_COMPANY_INFO.website}
                      </div>
                    </div>
                  </div>
                  <div className="border-b border-slate-950 mt-0.5 mb-5" />

                  {/* META SURAT: NOMOR, LAMPIRAN, HAL & TANGGAL */}
                  <div className="flex items-start justify-between gap-4 mb-4 font-sans text-xs">
                    <div className="space-y-1">
                      <div className="flex">
                        <span className="w-20 font-bold text-slate-600">Nomor</span>
                        <span className="w-3 text-center">:</span>
                        <span className="font-bold text-slate-950 font-mono">{proposalData.letterNumber}</span>
                      </div>
                      <div className="flex">
                        <span className="w-20 font-bold text-slate-600">Lampiran</span>
                        <span className="w-3 text-center">:</span>
                        <span>1 (Satu) Berkas Proposal Profil & Katalog Sampel Fisik</span>
                      </div>
                      <div className="flex">
                        <span className="w-20 font-bold text-slate-600">Perihal</span>
                        <span className="w-3 text-center">:</span>
                        <span className="font-extrabold text-slate-950">
                          Penawaran Kerjasama Pengadaan {proposalData.potentialProducts}
                        </span>
                      </div>
                    </div>
                    <div className="text-right font-bold text-slate-800 shrink-0">
                      {proposalData.dateFormatted}
                    </div>
                  </div>

                  {/* TUJUAN SURAT */}
                  <div className="mb-4 font-sans text-xs leading-relaxed">
                    <p>Kepada Yth.</p>
                    <p className="font-bold text-slate-950 text-sm">{proposalData.recipientTitle}</p>
                    <p className="font-extrabold text-slate-950">{proposalData.institutionName}</p>
                    <p className="font-semibold text-slate-700">{proposalData.picSuffix}</p>
                    <p className="text-slate-600">di {proposalData.address}, {proposalData.city}</p>
                  </div>

                  {/* ISI SURAT PENAWARAN */}
                  <div className="space-y-3 text-justify leading-relaxed">
                    <p>
                      Dengan hormat,
                    </p>
                    <p>
                      Teriring doa dan salam kami sampaikan, semoga Bapak/Ibu pimpinan beserta seluruh jajaran senantiasa diberikan kelancaran dan kesuksesan dalam memajukan mutu institusi.
                    </p>
                    <p>
                      Perkenankan kami dari <b>{ARMEY_COMPANY_INFO.brand} ({ARMEY_COMPANY_INFO.name})</b>, produsen garmen dan konveksi manufaktur berbadan hukum resmi di Bandung dengan kapasitas produksi puluhan ribu pcs/bulan dan pengalaman lebih dari 8 tahun dalam melayani kebutuhan seragam, apparel, serta merchandise institusi pendidikan formal maupun instansi.
                    </p>
                    <p>
                      Sehubungan dengan agenda kegiatan dan kebutuhan pengadaan rutin di lingkungan <b>{proposalData.institutionName}</b>, kami bermaksud mengajukan penawaran kerjasama resmi untuk pengadaan <b>{proposalData.potentialProducts}</b> dengan estimasi kebutuhan <b>{proposalData.estimatedQty}</b> dengan skema harga produsen langsung tangan pertama.
                    </p>

                    {/* TABEL SPESIFIKASI MUTU */}
                    <div className="my-2 overflow-hidden rounded-lg border border-slate-300 font-sans text-xs">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-100 text-slate-800 font-bold uppercase text-[10px]">
                          <tr>
                            <th className="p-2.5 border-b border-r border-slate-300 w-1/4">Item Produk</th>
                            <th className="p-2.5 border-b border-r border-slate-300 w-3/8">Rekomendasi Bahan Pilihan</th>
                            <th className="p-2.5 border-b border-slate-300 w-3/8">Standar Mutu & Bordir/Sablon</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          <tr>
                            <td className="p-2.5 border-r border-slate-200 font-bold text-slate-900">
                              {proposalData.potentialProducts}
                            </td>
                            <td className="p-2.5 border-r border-slate-200 text-slate-700">
                              {proposalData.materialSpec}
                            </td>
                            <td className="p-2.5 text-slate-700">
                              {proposalData.finishingSpec}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <p className="font-sans font-bold text-slate-900 pt-1">
                      FASILITAS & JAMINAN KEMITRAAN RESMI AL HIJAZ GARMENT:
                    </p>
                    <ol className="list-decimal pl-5 space-y-1 font-sans text-xs">
                      <li>
                        <b>Gratis Sampel Fisik & Fitting:</b> Kami bersedia mengirimkan sampel fisik kain dan ukuran fitting langsung ke alamat pemesan tanpa dikenakan biaya.
                      </li>
                      <li>
                        <b>Gratis Desain Mockup 3D & Konsultasi:</b> Fasilitas perancangan desain visual custom dengan revisi tanpa batas sebelum proses produksi berjalan.
                      </li>
                      <li>
                        <b>Garansi Mutu 100% Ganti Baru:</b> Jaminan penggantian penuh tanpa biaya tambahan apabila terdapat ketidaksesuaian bordir, sablon, maupun cacat jahitan.
                      </li>
                      <li>
                        <b>Legalitas & Dokumen Administrasi Lengkap:</b> Penerbitan Surat Perjanjian Kerjasama (SPK), kwitansi bermaterai, dan faktur resmi berbadan hukum (AL HIJAZ GARMENT) untuk laporan pertanggungjawaban (LPJ/BOS).
                      </li>
                      <li>
                        <b>Jaminan Ketepatan Waktu (On-Time Guarantee):</b> Kompensasi penalti keterlambatan pengiriman guna menjamin agenda institusi terlaksana tepat waktu.
                      </li>
                    </ol>

                    {proposalData.customNotes && (
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 font-sans text-xs text-slate-700">
                        <b>Catatan Khusus:</b> {proposalData.customNotes}
                      </div>
                    )}

                    <p>
                      Besar harapan kami agar penawaran ini dapat ditindaklanjuti dalam agenda pertemuan singkat, presentasi, atau pengantaran sampel bahan fisik ke lokasi. Untuk konfirmasi jadwal dan koordinasi teknis, Bapak/Ibu dapat menghubungi Tim Kemitraan kami via WhatsApp/Telepon di <b>{ARMEY_COMPANY_INFO.phone1} / {ARMEY_COMPANY_INFO.phone2}</b> atau email di <b>{ARMEY_COMPANY_INFO.email}</b>.
                    </p>
                    <p>
                      Demikian surat penawaran ini kami sampaikan. Atas perhatian, kepercayaan, dan kerjasama yang baik dari Bapak/Ibu, kami haturkan terima kasih yang sebesar-besarnya.
                    </p>
                  </div>

                  {/* TANDA TANGAN & STEMPEL RESMI */}
                  <div className="mt-8 flex justify-end font-sans">
                    <div className="text-center w-64">
                      <p className="text-xs text-slate-600">Hormat kami,</p>
                      <p className="font-bold text-xs text-slate-950 mt-0.5">{ARMEY_COMPANY_INFO.brand}</p>
                      <p className="text-[10px] text-slate-500">{ARMEY_COMPANY_INFO.name}</p>
                      
                      {/* Kotak Stempel Digital */}
                      <div className="h-[72px] flex items-center justify-center my-1 relative">
                        <div className="border-2 border-red-700 text-red-700 px-3 py-1 rounded-lg font-black text-[10px] tracking-widest uppercase transform -rotate-5 shadow-2xs border-dashed">
                          TERVERIFIKASI RESMI
                          <div className="text-[8px] font-normal tracking-normal text-slate-600 mt-0.5">
                            AL HIJAZ GARMENT BANDUNG
                          </div>
                        </div>
                      </div>

                      <p className="font-bold text-xs text-slate-950 underline">{proposalData.signerName}</p>
                      <p className="text-[11px] text-slate-600">{proposalData.signerTitle}</p>
                    </div>
                  </div>

                  {/* PREVIEW LAMPIRAN KATALOG PRODUK REKOMENDASI DI HALAMAN KEDUA */}
                  {proposalData.selectedCatalogIds && proposalData.selectedCatalogIds.length > 0 && (
                    <div className="mt-12 pt-8 border-t-2 border-dashed border-slate-300 font-sans">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 font-bold text-[10px] uppercase">
                              Lampiran Berkas
                            </span>
                            <h3 className="font-black text-sm text-slate-900 uppercase">
                              Katalog Sampel Produk Rekomendasi
                            </h3>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Produk terpilih yang dilampirkan dalam berkas penawaran resmi untuk {proposalData.institutionName}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setProposalModalTab('catalog')}
                          className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                        >
                          <span>Ubah Pilihan Katalog</span>
                          <span>&rarr;</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {ARMEY_CATALOG_ITEMS.filter((item) =>
                          proposalData.selectedCatalogIds.includes(item.id)
                        ).map((item) => (
                          <div
                            key={item.id}
                            className="flex gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white transition-all shadow-2xs"
                          >
                            <div className="w-20 h-20 rounded-lg bg-white border border-slate-200 p-1 shrink-0 flex items-center justify-center overflow-hidden">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-full h-full object-contain"
                                onError={(e) => {
                                  e.currentTarget.src = `https://www.alhijaz-management-system.com${item.image}`;
                                }}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] font-bold text-indigo-600 font-mono">
                                  {item.code}
                                </span>
                                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/50">
                                  {item.badge}
                                </span>
                              </div>
                              <h4 className="font-bold text-xs text-slate-900 truncate mt-0.5">
                                {item.name}
                              </h4>
                              <p className="text-[10px] text-slate-600 line-clamp-1 mt-0.5">
                                <b>Bahan:</b> {item.material}
                              </p>
                              <p className="text-[9.5px] text-slate-500 line-clamp-2 mt-0.5">
                                {item.description}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: FORM EDITOR DOKUMEN SURAT */}
            {proposalModalTab === 'edit' && (
              <div className="overflow-y-auto p-4 sm:p-6 flex-1 bg-slate-100">
                <div className="max-w-3xl mx-auto bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-md space-y-6">
                  <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                        <Edit3 className="h-5 w-5 text-indigo-600" />
                        <span>Form Kustomisasi & Edit Surat Penawaran</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Sesuaikan detail nomor surat, nama pimpinan, item pesanan, dan catatan khusus sebelum dicetak atau disalin.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProposalModalTab('preview')}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Lihat Pratinjau</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Nomor Surat */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nomor Surat Penawaran
                      </label>
                      <input
                        type="text"
                        value={proposalData.letterNumber}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, letterNumber: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                      />
                    </div>

                    {/* Tanggal Surat */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Tanggal Dokumen
                      </label>
                      <input
                        type="text"
                        value={proposalData.dateFormatted}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, dateFormatted: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                      />
                    </div>

                    {/* Jabatan Penerima */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Jabatan Pimpinan yang Dituju
                      </label>
                      <input
                        type="text"
                        value={proposalData.recipientTitle}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, recipientTitle: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Contoh: Kepala Sekolah & Wakasek Kesiswaan"
                      />
                    </div>

                    {/* Nama Institusi */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nama Institusi / Sekolah / Kampus
                      </label>
                      <input
                        type="text"
                        value={proposalData.institutionName}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, institutionName: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* PIC / Sub-Divisi */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Keterangan Up. PIC / Panitia
                      </label>
                      <input
                        type="text"
                        value={proposalData.picSuffix}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, picSuffix: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Contoh: Up. Yth. Bapak Dimas (Ketua Panitia Angkatan)"
                      />
                    </div>

                    {/* Kota */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Kota / Kabupaten
                      </label>
                      <input
                        type="text"
                        value={proposalData.city}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, city: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Alamat Lengkap */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Alamat Lengkap Institusi
                      </label>
                      <input
                        type="text"
                        value={proposalData.address}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, address: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Produk Penawaran */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Item Produk Penawaran
                      </label>
                      <input
                        type="text"
                        value={proposalData.potentialProducts}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, potentialProducts: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Contoh: Jaket Varsity Angkatan & Kemeja PDH"
                      />
                    </div>

                    {/* Estimasi Kuantitas */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Estimasi Kuantitas (Qty)
                      </label>
                      <input
                        type="text"
                        value={proposalData.estimatedQty}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, estimatedQty: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Contoh: 350 Pcs"
                      />
                    </div>

                    {/* Rekomendasi Bahan */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Rekomendasi Spesifikasi Material Bahan
                      </label>
                      <input
                        type="text"
                        value={proposalData.materialSpec}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, materialSpec: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Standar Finishing / Bordir */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Standar Mutu Jahitan & Finishing / Sablon / Bordir
                      </label>
                      <input
                        type="text"
                        value={proposalData.finishingSpec}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, finishingSpec: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Catatan Khusus */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Catatan Khusus Kemitraan (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={proposalData.customNotes}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, customNotes: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Contoh: Termasuk fasilitas bonus 5 pcs jaket untuk pengurus inti, DP bertahap, dan free ongkir wilayah Bandung."
                      />
                    </div>

                    {/* Penandatangan */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nama Penandatangan Dokumen
                      </label>
                      <input
                        type="text"
                        value={proposalData.signerName}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, signerName: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Jabatan Penandatangan
                      </label>
                      <input
                        type="text"
                        value={proposalData.signerTitle}
                        onChange={(e) =>
                          setCustomProposalData((prev) => prev ? { ...prev, signerTitle: e.target.value } : null)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={handleResetProposal}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Kembalikan ke Nilai Awal</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProposalModalTab('preview');
                        alert('✓ Perubahan dokumen berhasil disimpan dan diterapkan!');
                      }}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                    >
                      <Save className="h-4 w-4" />
                      <span>Simpan & Lihat Pratinjau Surat</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT 3: PILIHAN LAMPIRAN KATALOG PRODUK RESMI */}
            {proposalModalTab === 'catalog' && (
              <div className="overflow-y-auto p-4 sm:p-6 flex-1 bg-slate-100">
                <div className="max-w-4xl mx-auto space-y-4">
                  <div className="bg-white p-4 sm:px-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                        <PackageCheck className="h-5 w-5 text-indigo-600" />
                        <span>Koleksi Katalog Sampel Resmi AL HIJAZ GARMENT</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Centang produk yang ingin Anda lampirkan ke dalam berkas cetak PDF penawaran untuk {proposalData.institutionName}.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {proposalData.selectedCatalogIds?.length || 0} Terpilih dari {ARMEY_CATALOG_ITEMS.length} Produk
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const allIds = ARMEY_CATALOG_ITEMS.map((c) => c.id);
                          setCustomProposalData((prev) =>
                            prev ? { ...prev, selectedCatalogIds: allIds } : null
                          );
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer transition-colors"
                      >
                        Pilih Semua
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {ARMEY_CATALOG_ITEMS.map((item) => {
                      const isSelected = proposalData.selectedCatalogIds?.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleToggleCatalogItem(item.id)}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer flex gap-4 ${
                            isSelected
                              ? 'bg-white border-indigo-500 shadow-md ring-2 ring-indigo-500/20'
                              : 'bg-white/80 border-slate-200 hover:border-slate-300 opacity-75 hover:opacity-100'
                          }`}
                        >
                          {/* Image Box */}
                          <div className="w-24 h-24 rounded-xl bg-slate-50 border border-slate-200 p-1.5 shrink-0 flex items-center justify-center relative overflow-hidden">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-contain"
                              onError={(e) => {
                                e.currentTarget.src = `https://www.alhijaz-management-system.com${item.image}`;
                              }}
                            />
                            <div className="absolute top-1 left-1">
                              {isSelected ? (
                                <CheckSquare className="h-5 w-5 text-indigo-600 fill-indigo-100" />
                              ) : (
                                <Square className="h-5 w-5 text-slate-400" />
                              )}
                            </div>
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-black text-indigo-600 font-mono">
                                {item.code}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                {item.badge}
                              </span>
                            </div>

                            <h4 className="font-extrabold text-sm text-slate-900 mt-1 line-clamp-1">
                              {item.name}
                            </h4>

                            <p className="text-xs text-slate-600 mt-1">
                              <b className="text-slate-800">Bahan:</b> {item.material}
                            </p>

                            <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>

                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200/50">
                                {item.spec}
                              </span>
                              <span className={`text-xs font-bold ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`}>
                                {isSelected ? '✓ Dilampirkan' : '+ Tambahkan'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-4 bg-white rounded-2xl border border-slate-200 flex items-center justify-between">
                    <span className="text-xs text-slate-500 font-medium">
                      💡 Produk yang dicentang akan otomatis disertakan pada lembar lampiran cetak PDF A4.
                    </span>
                    <button
                      type="button"
                      onClick={() => setProposalModalTab('preview')}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <Eye className="h-4 w-4" />
                      <span>Tinjau di Pratinjau Surat</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Footer Modal */}
            <div className="bg-white border-t border-slate-200 p-3 sm:px-6 flex items-center justify-between text-xs shrink-0">
              <span className="text-slate-500 text-[11px] font-semibold flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                <span>Dokumen legal resmi AL HIJAZ GARMENT &bull; Dilengkapi stempel dan barcode verifikasi</span>
              </span>
              <button
                type="button"
                onClick={() => setIsTemplateModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
