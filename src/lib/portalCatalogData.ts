import { SizeChartItem } from '@/lib/masterDataTypes';
import { ALL_MASTER_PRODUCTS, STANDARD_CONVECTION_SIZE_CHART } from '@/lib/masterProductsCatalog';
import { ALL_MASTER_MATERIALS } from '@/lib/masterMaterialsCatalog';

export interface CatalogProductItem {
  id: string;
  name: string;
  division: 'KONVEKSI' | 'PERCETAKAN' | 'SUBLIME';
  category: string;
  categoryLabel: string;
  tagline: string;
  desc: string;
  recommendedFabrics: string[];
  specs: string[];
  minOrder: number;
  estDays: string;
  priceRange: string;
  features: string[];
  badge?: string;
  colorOptions: string[];
  popular: boolean;
  accentColor: string;
  svgType: string;
  sizeChart?: SizeChartItem[];
  unit?: string;
  sku?: string;
}

export type ApparelItem = CatalogProductItem;

export interface FabricItem {
  id: string;
  name: string;
  category: 'katun' | 'drill' | 'fleece' | 'dryfit' | 'canvas';
  categoryLabel: string;
  pabrik: string;
  gsm: string;
  handfeel: string;
  composition: string;
  desc: string;
  characteristics: {
    softness: number; // 1-5
    breathability: number; // 1-5
    durability: number; // 1-5
    thickness: number; // 1-5
  };
  recommendedFor: string[];
  swatches: string[];
  badge?: string;
  popular: boolean;
  texturePattern: string;
}

// -------------------------------------------------------------
// HELPER PEMETAAN DARI MASTER DATA RESMI KE KATALOG PORTAL
// -------------------------------------------------------------

function getStableApparelId(pName: string, pId: string): string {
  const n = pName.toLowerCase();
  if (n.includes('kaos oblong')) return 'kaos-oblong';
  if (n.includes('kaos oversize')) return 'kaos-oversize';
  if (n.includes('kaos boxy')) return 'kaos-boxy';
  if (n.includes('kemeja pdh/pdl')) return 'kemeja-pdh-pdl';
  if (n.includes('jas almamater')) return 'jas-almamater';
  if (n.includes('rompi reguler')) return 'rompi';
  if (n.includes('jaket windbreaker')) return 'jaket';
  if (n.includes('jaket hoodie')) return 'hoodie';
  if (n.includes('sweater')) return 'sweater';
  if (n.includes('stelan kaos olahraga sd') || n.includes('stelan olahraga sd')) return 'stelan-olahraga-sd';
  if (n.includes('stelan kaos olahraga smp') || n.includes('stelan olahraga smp')) return 'stelan-olahraga-smp';
  if (n.includes('stelan kaos olahraga sma') || n.includes('stelan olahraga sma')) return 'stelan-olahraga-sma';
  return pId;
}

function getApparelCategory(pName: string): 'kaos' | 'kemeja' | 'jaket' | 'olahraga' | 'seragam' {
  const n = pName.toLowerCase();
  if (n.includes('kaos') || n.includes('crewneck') || n.includes('slayer') || n.includes('arm band')) return 'kaos';
  if (n.includes('kemeja') || n.includes('wearpack')) return 'kemeja';
  if (n.includes('jaket') || n.includes('hoodie') || n.includes('sweater')) return 'jaket';
  if (n.includes('jersey') || n.includes('olahraga') || n.includes('training')) return 'olahraga';
  if (n.includes('jas') || n.includes('jasket') || n.includes('toga') || n.includes('jubah') || n.includes('slempang') || n.includes('rompi') || n.includes('batik')) return 'seragam';
  if (n.includes('celana') || n.includes('totebag') || n.includes('tas') || n.includes('topi')) return 'kaos';
  return 'kaos';
}

function getApparelCategoryLabel(cat: 'kaos' | 'kemeja' | 'jaket' | 'olahraga' | 'seragam'): string {
  switch (cat) {
    case 'kaos': return 'T-Shirt, Kasual & Topi';
    case 'kemeja': return 'Seragam & Kemeja';
    case 'jaket': return 'Outerwear & Jaket';
    case 'olahraga': return 'Sportswear & Training';
    case 'seragam': return 'Jas, Batik & Seragam';
    default: return 'Konveksi Apparel';
  }
}

function getApparelTagline(pName: string): string {
  const n = pName.toLowerCase();
  if (n.includes('kaos oblong')) return 'Standar Distro Premium Jahitan Rantai';
  if (n.includes('kaos custom')) return 'Bebas Desain Sablon DTF High-Res & Plastisol';
  if (n.includes('kaos olahraga')) return 'Bahan Sejuk Cepat Serap Keringat';
  if (n.includes('pdh/pdl')) return 'Standar Instansi, Komunitas & Lapangan';
  if (n.includes('workshirt')) return 'Kemeja Kerja Kasual Street Workwear Kuat';
  if (n.includes('pdh 2 in 1')) return 'Lengan Fleksibel Bisa Dilipat Pendek & Panjang';
  if (n.includes('tactical')) return 'Saku Rahasia Utilitas & Airflow Ventilasi';
  if (n.includes('wearpack')) return 'Safety K3 Perlindungan Mekanik & Tambang Scotlight';
  if (n.includes('almamater')) return 'Jas Resmi Kampus, OSIS & Organisasi Berfuring';
  if (n.includes('blazer')) return 'Potongan Slim-Fit Modern Eksekutif Furing Halus';
  if (n.includes('jasket')) return 'Perpaduan Jas Formal & Jaket Eksekutif';
  if (n.includes('toga') || n.includes('jubah') || n.includes('slempang')) return 'Perlengkapan Wisuda & Kelulusan Eksklusif';
  if (n.includes('rompi')) return 'Rompi Fungsional Multi-Pocket Standar K3 & Lapangan';
  if (n.includes('hoodie')) return 'Hoodie Tebal Premium Hangat & Nyaman 280 GSM';
  if (n.includes('varsity')) return 'Jaket Baseball Klasik Bordir Chenille Handuk';
  if (n.includes('parka') || n.includes('parasut') || n.includes('waterproof')) return 'Outerwear Tahan Angin & Percikan Air';
  if (n.includes('corduroy')) return 'Jaket Retro Estetik Beludru Salur Kekinian';
  if (n.includes('jeans')) return 'Denim Autentik Kokoh Tahan Gesekan';
  if (n.includes('batik')) return 'Motif Batik Khas Presisi Jahitan Seragam Sekolah';
  if (n.includes('training') || n.includes('olahraga')) return 'Setelan Olahraga Gerak Aktif Dingin & Nyaman';
  if (n.includes('topi')) return 'Headwear Custom Bordir Komputer Rapi & Kokoh';
  if (n.includes('totebag') || n.includes('tas')) return 'Tas Kain Kuat Jahitan X-Box Bebas Sablon';
  return `${pName} Berkualitas Standar Garment Pabrik AL HIJAZ`;
}

function getApparelPriceRange(baseSellingPrice?: number): string {
  const min = baseSellingPrice || 50000;
  const max = Math.round((min * 1.35) / 1000) * 1000;
  return `Rp ${min.toLocaleString('id-ID')} - Rp ${max.toLocaleString('id-ID')}`;
}

function getApparelColors(pName: string): string[] {
  const n = pName.toLowerCase();
  if (n.includes('kemeja') || n.includes('pdh') || n.includes('pdl') || n.includes('wearpack')) {
    return ['#0f172a', '#1e3a8a', '#14532d', '#78350f', '#334155', '#fafaf9'];
  }
  if (n.includes('jas') || n.includes('jasket') || n.includes('blazer')) {
    return ['#0f172a', '#1e3a8a', '#7f1d1d', '#14532d', '#581c87', '#334155'];
  }
  if (n.includes('jaket') || n.includes('hoodie') || n.includes('sweater') || n.includes('crewneck')) {
    return ['#0f172a', '#64748b', '#475569', '#1e3a8a', '#991b1b', '#065f46'];
  }
  if (n.includes('olahraga') || n.includes('training')) {
    return ['#2563eb', '#dc2626', '#16a34a', '#ca8a04', '#0f172a'];
  }
  if (n.includes('batik')) {
    return ['#78350f', '#1e3a8a', '#14532d', '#991b1b'];
  }
  if (n.includes('topi') || n.includes('totebag') || n.includes('tas')) {
    return ['#0f172a', '#ffffff', '#1e3a8a', '#78716c', '#15803d'];
  }
  return ['#0f172a', '#ffffff', '#dc2626', '#2563eb', '#16a34a', '#eab308', '#7c3aed'];
}

function getApparelAccentColor(pName: string): string {
  const n = pName.toLowerCase();
  if (n.includes('kaos')) return '#4f46e5';
  if (n.includes('kemeja')) return '#2563eb';
  if (n.includes('jas') || n.includes('jasket') || n.includes('blazer')) return '#d97706';
  if (n.includes('jaket') || n.includes('hoodie')) return '#a855f7';
  if (n.includes('olahraga') || n.includes('training')) return '#10b981';
  if (n.includes('rompi')) return '#eab308';
  return '#6366f1';
}

function getApparelSvgType(pName: string): string {
  const n = pName.toLowerCase();
  if (n.includes('kaos oversize')) return 'tshirt_oversize';
  if (n.includes('kaos boxy')) return 'tshirt_boxy';
  if (n.includes('kaos')) return 'tshirt_basic';
  if (n.includes('pdh') || n.includes('pdl') || n.includes('kemeja') || n.includes('wearpack')) return 'shirt_pdh';
  if (n.includes('almamater') || n.includes('blazer')) return 'blazer_almamater';
  if (n.includes('jasket')) return 'jasket_exec';
  if (n.includes('rompi')) return 'vest_tactical';
  if (n.includes('hoodie')) return 'hoodie_pullover';
  if (n.includes('sweater') || n.includes('crewneck')) return 'sweater_crewneck';
  if (n.includes('varsity')) return 'jacket_varsity';
  if (n.includes('bomber')) return 'jacket_bomber';
  if (n.includes('jaket')) return 'jacket_coach';
  if (n.includes('olahraga sd')) return 'sport_sd';
  if (n.includes('olahraga smp')) return 'sport_smp';
  if (n.includes('olahraga sma')) return 'sport_sma';
  return 'tshirt_basic';
}

function getApparelBadge(pName: string): string | undefined {
  const n = pName.toLowerCase();
  if (n.includes('kaos oblong')) return 'Best Seller';
  if (n.includes('kemeja pdh/pdl')) return 'Favorit Instansi';
  if (n.includes('jas almamater')) return 'Resmi';
  if (n.includes('jaket hoodie')) return 'Favorit Komunitas';
  if (n.includes('jasket')) return 'Eksekutif';
  if (n.includes('jaket varsity')) return 'High Demand';
  if (n.includes('stelan kaos olahraga sd')) return 'Sekolah';
  return undefined;
}

function getApparelEstDays(pName: string): string {
  const n = pName.toLowerCase();
  if (n.includes('kaos')) return '5 - 8 Hari';
  if (n.includes('kemeja') || n.includes('wearpack')) return '7 - 12 Hari';
  if (n.includes('jas') || n.includes('jasket') || n.includes('blazer')) return '10 - 14 Hari';
  if (n.includes('jaket') || n.includes('hoodie') || n.includes('varsity')) return '8 - 12 Hari';
  if (n.includes('olahraga') || n.includes('seragam')) return '10 - 14 Hari';
  if (n.includes('topi') || n.includes('totebag')) return '5 - 8 Hari';
  return '7 - 10 Hari';
}

function getApparelSpecs(pName: string): string[] {
  const n = pName.toLowerCase();
  if (n.includes('kaos')) {
    return [
      'Pundak jahit rantai kumis standar distro',
      'Rib leher 2-3cm spandex elastis anti-molor',
      'Overdeck 3 jarum benang bawah rapat',
      'Obras benang 4 kuat & presisi'
    ];
  }
  if (n.includes('kemeja') || n.includes('wearpack')) {
    return [
      'Jahitan stik balik 2 jarum kuat & rapi',
      'Kancing kuat bertulang anti lepas',
      'Krah daun kemeja tegak kokoh berinterlining',
      'Saku dada flap presisi dengan slot pulpen'
    ];
  }
  if (n.includes('jas') || n.includes('jasket') || n.includes('blazer')) {
    return [
      'Furing badan penuh / separuh dormeuil adem',
      'Busa padding pundak tegak proporsional',
      'Saku bobok paspol rapi luar dan dalam',
      'Kancing berlogo khusus / custom kuningan'
    ];
  }
  if (n.includes('rompi')) {
    return [
      'Multi-pocket tactical design fungsional',
      'Scotchlite 3M reflektor opsi safety K3',
      'Furing jaring breathable / dakron hangat',
      'Resleting YKK gigi vislon kuat'
    ];
  }
  if (n.includes('hoodie') || n.includes('jaket') || n.includes('sweater') || n.includes('crewneck')) {
    return [
      'Tudung dobel kain 2 layer / krah tegak kokoh',
      'Tali bulat katun dengan tip metalik',
      'Jahitan bar-tack penguat saku & sambungan',
      'Rib manset & pinggang rajut 2x2 elastis'
    ];
  }
  if (n.includes('olahraga') || n.includes('training')) {
    return [
      'Celana berkolor elastis karet lebar & tali pengencang',
      'Jahit rantai & obras 4 benang anti-robek',
      'Aplikasi sablon identitas tahan cuci',
      'Saku celana kanan & kiri fungsional'
    ];
  }
  if (n.includes('topi')) {
    return [
      'Lidah visor presisi kokoh tahan tekuk',
      'Jahitan rantai lingkar dalam & pita penutup',
      'Pengatur ukuran gesper / snap plastic / velcro',
      'Bordir komputer HD timbul atau flat'
    ];
  }
  if (n.includes('totebag') || n.includes('tas')) {
    return [
      'Jahitan tali silang X-box kokoh tahan beban berat',
      'Obras keliling rapi & kuat',
      'Pilihan penutup ritsleting atau velcro',
      'Sablon presisi gambar tajam tidak pecah'
    ];
  }
  return [
    'Pola jahit presisi standar pabrik garment AL HIJAZ',
    'Quality control ketat sebelum packing',
    'Finishing steam uap presisi'
  ];
}

function getApparelRecFabrics(pName: string, supportedFabrics?: string[]): string[] {
  if (supportedFabrics && supportedFabrics.length > 0) {
    return supportedFabrics;
  }
  const n = pName.toLowerCase();
  if (n.includes('kaos')) {
    return ['Bahan Cotton Commbed Knitto 24s', 'Bahan Cotton Commbed Knitto 30s', 'Bahan Cotton Commbed Karunia 24s'];
  }
  if (n.includes('kemeja')) {
    return ['Bahan American dril Unione', 'Bahan Nagata dril', 'Bahan Japandril Shinzoku', 'Bahan Ripstop Pernusa'];
  }
  if (n.includes('jas') || n.includes('jasket') || n.includes('blazer')) {
    return ['Bahan Hight Twist Valencia', 'Bahan Belini', 'Bahan American dril Glora'];
  }
  if (n.includes('rompi')) {
    return ['Bahan Ripstop Pernusa', 'Bahan American dril Unione', 'Bahan Taslan RJN'];
  }
  if (n.includes('hoodie') || n.includes('sweater') || n.includes('crewneck')) {
    return ['Bahan Fleece Cooton gr 280', 'Bahan Flecee Cotton gramasi 300'];
  }
  if (n.includes('jaket')) {
    return ['Bahan Taslan RJN', 'Bahan Taslan JN', 'Bahan Despo', 'Bahan Corduroy Cotton'];
  }
  if (n.includes('olahraga') || n.includes('training')) {
    return ['Bahan diadora', 'Bahan Lotto', 'Bahan Cotton Commbed Knitto 24s'];
  }
  if (n.includes('batik')) {
    return ['Bahan Katun Prima Halus', 'Bahan Sanwos'];
  }
  if (n.includes('topi')) {
    return ['Bahan Twil', 'Bahan American dril Unione', 'Bahan Lotto'];
  }
  if (n.includes('totebag')) {
    return ['Bahan Twil', 'Bahan Pasada', 'Bahan Blacu'];
  }
  return ['Bahan American dril Unione', 'Bahan Cotton Commbed Knitto 24s'];
}

// =============================================================
// PEMETAAN BAHAN KAIN
// =============================================================

function getFabricId(mName: string, mId: string): string {
  const n = mName.toLowerCase();
  if (n.includes('knitto 24s')) return 'combed-24s';
  if (n.includes('knitto 30s')) return 'combed-30s';
  if (n.includes('knitto 20s')) return 'combed-20s';
  if (n.includes('fleece cooton gr 280') || (n.includes('fleece') && n.includes('280'))) return 'fleece-280';
  if (n.includes('american dril unione')) return 'american-drill';
  if (n.includes('japandril shinzoku') || n.includes('japan dril')) return 'japan-drill';
  if (n.includes('ripstop pernusa') || n.includes('ripstop')) return 'ripstop';
  if (n.includes('hight twist valencia')) return 'high-twist-valencia';
  return mId;
}

function getFabricCategory(mName: string): 'katun' | 'drill' | 'fleece' | 'dryfit' | 'canvas' {
  const n = mName.toLowerCase();
  if (n.includes('cotton') || n.includes('combed') || n.includes('hyget') || n.includes('kaos pe')) return 'katun';
  if (n.includes('dril') || n.includes('drill') || n.includes('ripstop') || n.includes('tropical') || n.includes('putramil') || n.includes('pasada') || n.includes('twist') || n.includes('belini') || n.includes('cassamoda')) return 'drill';
  if (n.includes('fleece') || n.includes('rajut')) return 'fleece';
  if (n.includes('lotto') || n.includes('diadora')) return 'dryfit';
  if (n.includes('corduroy') || n.includes('twil') || n.includes('jeans') || n.includes('taslan') || n.includes('despo') || n.includes('puring')) return 'canvas';
  return 'katun';
}

function getFabricCategoryLabel(cat: 'katun' | 'drill' | 'fleece' | 'dryfit' | 'canvas'): string {
  switch (cat) {
    case 'katun': return 'Katun Alami (Kaos Distro & Casual)';
    case 'drill': return 'Drill, Twill & Kemeja Seragam';
    case 'fleece': return 'Fleece, Rajut & Outer Hangat';
    case 'dryfit': return 'Sportswear & Training Olahraga';
    case 'canvas': return 'Kanvas, Parasut & Bahan Khusus';
    default: return 'Bahan Kain Tekstil';
  }
}

function getFabricGsm(mName: string): string {
  const n = mName.toLowerCase();
  if (n.includes('30s')) return '140 - 150 GSM';
  if (n.includes('24s')) return '175 - 185 GSM';
  if (n.includes('20s')) return '190 - 210 GSM';
  if (n.includes('16s')) return '230 - 250 GSM';
  if (n.includes('fleece cooton gr 280') || n.includes('fleece pe gr 280')) return '280 GSM';
  if (n.includes('300')) return '300 GSM';
  if (n.includes('drill') || n.includes('dril')) return '210 - 240 GSM';
  if (n.includes('ripstop')) return '220 - 240 GSM';
  if (n.includes('tropical')) return '200 - 220 GSM';
  if (n.includes('twist') || n.includes('belini')) return '200 - 230 GSM';
  if (n.includes('lotto')) return '180 - 200 GSM';
  if (n.includes('diadora')) return '220 - 240 GSM';
  if (n.includes('taslan') || n.includes('despo')) return '110 - 130 GSM';
  if (n.includes('corduroy')) return '260 - 290 GSM';
  if (n.includes('jeans')) return '12 - 14 Oz (Heavy Denim)';
  if (n.includes('puring')) return '70 - 90 GSM';
  return '160 - 200 GSM';
}

function getFabricHandfeel(mName: string): string {
  const n = mName.toLowerCase();
  if (n.includes('30s')) return 'Sangat Lembut, Tipis, Ringan & Super Dingin';
  if (n.includes('24s')) return 'Lembut, Halus & Jatuh Proporsional Standar Distro';
  if (n.includes('20s')) return 'Tebal, Kokoh, Mantap & Mewah';
  if (n.includes('16s')) return 'Sangat Tebal, Heavyweight Kaku & Streetwear';
  if (n.includes('fleece')) return 'Luar Halus Rapat, Dalam Bulu Lembut (Brushed Fleece)';
  if (n.includes('drill') || n.includes('dril')) return 'Serat Miring Diagonal Kokoh, Rapi & Berwibawa';
  if (n.includes('ripstop')) return 'Tekstur Motif Anyaman Kotak Anti-Robek Outdoor';
  if (n.includes('twist') || n.includes('belini')) return 'Halus Licin, Jatuh Anggun, Elegan & Anti Kusut';
  if (n.includes('tropical')) return 'Dingin, Ringan & Menyerap Keringat Sangat Cepat';
  if (n.includes('diadora')) return 'Mengkilap Luar, Dalam Lembut Berbulu Halus';
  if (n.includes('lotto')) return 'Lentur, Elastis Halus Khusus Training';
  if (n.includes('taslan')) return 'Efek Daun Talas (Water-Repellent), Halus Anti Angin';
  if (n.includes('corduroy')) return 'Tekstur Beludru Bergaris-Garis Timbul (Ribbed) Retro';
  if (n.includes('jeans')) return 'Tebal, Kokoh, Tahan Gesekan & Autentik';
  if (n.includes('puring')) return 'Licin, Halus, Ringan & Nyaman di Kulit Bagian Dalam';
  return 'Halus, Rapi & Kuat';
}

function getFabricComposition(mName: string): string {
  const n = mName.toLowerCase();
  if (n.includes('cotton commbed knitto') || n.includes('cotton commbed karunia') || n.includes('cotton commbed nirwana')) {
    return '100% Serat Kapas Murni (Combed Cotton Reaktif)';
  }
  if (n.includes('hyget')) return '100% Poliester Filament Ekonomis';
  if (n.includes('kaos pe')) return '100% Polyester Rajut Single Jersey';
  if (n.includes('fleece cooton')) return '70% Katun + 30% Poliester Halus';
  if (n.includes('fleece pe')) return '100% Poliester Fleece Hangat';
  if (n.includes('american dril')) return 'Katun + Polyester Tenun Twill Diagonal';
  if (n.includes('nagata dril') || n.includes('japan dril') || n.includes('japandril')) return 'Kandungan Katun Tinggi (High Cotton) + Poliester';
  if (n.includes('ripstop')) return 'Poliester / Katun Tenun Anyam Kotak';
  if (n.includes('tropical')) return 'Campuran Katun Viscose & Poliester Dingin';
  if (n.includes('twist') || n.includes('belini')) return 'Filamen Poliester High Twist Sintetis Mewah';
  if (n.includes('diadora') || n.includes('lotto')) return '100% Micro Polyester Sportswear';
  if (n.includes('taslan') || n.includes('despo')) return 'Polyester Microfiber Coating Anti Air';
  if (n.includes('corduroy')) return 'Katun / PE Tenun Salur Beludru';
  if (n.includes('jeans')) return '100% Denim Cotton Twill';
  if (n.includes('puring')) return 'Polyester Silk Taffeta / Satin Furing';
  return 'Serat Campuran Berkualitas Tekstil';
}

function getFabricRecommendedFor(mName: string): string[] {
  const n = mName.toLowerCase();
  if (n.includes('30s')) return ['Kaos Distro Slim Fit', 'Kaos Event Musik / Fun Run', 'Kaos Komunitas Casual'];
  if (n.includes('24s')) return ['Kaos Oblong Distro', 'Kaos Promosi Event', 'Kaos Komunitas', 'Kaos Polo Kasual'];
  if (n.includes('20s')) return ['Kaos Oversize Streetwear', 'Kaos Boxy Cut', 'Heavyweight T-Shirt Brand'];
  if (n.includes('16s')) return ['Kaos Heavyweight Streetwear', 'Kaos Boxy Kaku Mewah', 'Clothing Brand Flagship'];
  if (n.includes('hyget')) return ['Kaos Partai', 'Kaos Kampanye Massal', 'Kaos Promosi Skala Besar'];
  if (n.includes('kaos pe')) return ['Kaos Panitia Event', 'Kaos Seragam Pabrik Massal', 'Kaos Souvenir'];
  if (n.includes('fleece')) return ['Hoodie Pullover & Zipper', 'Sweater Crewneck', 'Jaket Varsity Baseball'];
  if (n.includes('american dril')) return ['Kemeja PDH Instansi', 'Kemeja PDL Komunitas', 'Rompi Safety K3', 'Jas Almamater'];
  if (n.includes('japan dril') || n.includes('japandril') || n.includes('nagata dril')) return ['Kemeja Pimpinan / Direksi', 'Seragam Premium Korporat', 'Kemeja PDH Grade A'];
  if (n.includes('ripstop')) return ['Kemeja Tactical 5.11', 'Celana Cargo Lapangan', 'Rompi Outdoor & SAR', 'Topi Komando'];
  if (n.includes('tropical')) return ['Kemeja Dinas Kantoran', 'Seragam Medis & Lab', 'Kemeja Kerja Indoor'];
  if (n.includes('twist') || n.includes('belini') || n.includes('cassamoda')) return ['Jas Almamater Kampus', 'JASKET Eksekutif', 'Celana Formal', 'Jas Blazer'];
  if (n.includes('diadora') || n.includes('lotto')) return ['Celana Training Olahraga', 'Jaket Training Olahraga', 'Stelan Olahraga Sekolah'];
  if (n.includes('taslan') || n.includes('despo')) return ['Jaket Windbreaker', 'Jaket Parasut Waterproof', 'Jaket Bomber', 'Rompi Parasut'];
  if (n.includes('corduroy')) return ['Jaket Corduroy Retro', 'Kemeja Outerwear Kasual', 'Celana Chino Corduroy', 'Topi Bucket'];
  if (n.includes('jeans')) return ['Jaket Jeans Denim', 'Celana Jeans Kasual', 'Totebag Denim'];
  if (n.includes('puring')) return ['Lapisan Dalam Jas Almamater', 'Lapisan Dalam Jaket & Rompi', 'Furing Jas Blazer'];
  return ['Kemeja Seragam', 'Kaos Custom', 'Jaket & Outer'];
}

function getFabricSwatches(mName: string): string[] {
  const n = mName.toLowerCase();
  if (n.includes('drill') || n.includes('dril') || n.includes('ripstop')) {
    return ['#0f172a', '#1e3a8a', '#14532d', '#713f12', '#475569', '#f8fafc', '#ea580c'];
  }
  if (n.includes('twist') || n.includes('belini')) {
    return ['#0f172a', '#1e3a8a', '#7f1d1d', '#14532d', '#581c87', '#334155'];
  }
  if (n.includes('fleece')) {
    return ['#0f172a', '#64748b', '#475569', '#1e3a8a', '#991b1b', '#14532d'];
  }
  if (n.includes('taslan') || n.includes('despo')) {
    return ['#0f172a', '#1e293b', '#1e3a8a', '#065f46', '#7f1d1d', '#eab308'];
  }
  if (n.includes('corduroy')) {
    return ['#451a03', '#1e293b', '#14532d', '#78350f', '#0f172a'];
  }
  if (n.includes('jeans')) {
    return ['#1e3a8a', '#1e293b', '#0f172a', '#64748b'];
  }
  return ['#000000', '#ffffff', '#1e293b', '#dc2626', '#16a34a', '#eab308', '#2563eb', '#7c3aed'];
}

function getFabricCharacteristics(mName: string) {
  const n = mName.toLowerCase();
  if (n.includes('30s')) return { softness: 5, breathability: 5, durability: 4, thickness: 2 };
  if (n.includes('24s')) return { softness: 5, breathability: 5, durability: 4, thickness: 3 };
  if (n.includes('20s')) return { softness: 4, breathability: 4, durability: 5, thickness: 5 };
  if (n.includes('16s')) return { softness: 4, breathability: 4, durability: 5, thickness: 5 };
  if (n.includes('fleece')) return { softness: 5, breathability: 3, durability: 5, thickness: 5 };
  if (n.includes('nagata') || n.includes('japan')) return { softness: 4, breathability: 5, durability: 5, thickness: 4 };
  if (n.includes('drill') || n.includes('dril')) return { softness: 3, breathability: 4, durability: 5, thickness: 4 };
  if (n.includes('ripstop')) return { softness: 3, breathability: 3, durability: 5, thickness: 4 };
  if (n.includes('twist') || n.includes('belini')) return { softness: 4, breathability: 3, durability: 5, thickness: 3 };
  if (n.includes('taslan') || n.includes('despo')) return { softness: 3, breathability: 3, durability: 5, thickness: 3 };
  if (n.includes('diadora')) return { softness: 4, breathability: 4, durability: 5, thickness: 4 };
  if (n.includes('lotto')) return { softness: 4, breathability: 4, durability: 4, thickness: 3 };
  return { softness: 4, breathability: 4, durability: 4, thickness: 3 };
}

function getFabricTexture(mName: string): string {
  const n = mName.toLowerCase();
  if (n.includes('fleece')) return 'fleece_brushed';
  if (n.includes('ripstop')) return 'ripstop_grid';
  if (n.includes('drill') || n.includes('dril') || n.includes('twil')) return 'drill_diagonal';
  if (n.includes('twist') || n.includes('belini')) return 'high_twist_silky';
  if (n.includes('diadora') || n.includes('lotto')) return 'dryfit_smooth';
  if (n.includes('corduroy')) return 'corduroy_ribs';
  if (n.includes('taslan') || n.includes('despo')) return 'taslan_weave';
  return 'fine_knit';
}

function getFabricBadge(mName: string): string | undefined {
  const n = mName.toLowerCase();
  if (n.includes('knitto 24s')) return 'Paling Populer';
  if (n.includes('knitto 30s')) return 'Super Adem';
  if (n.includes('knitto 20s')) return 'Heavyweight';
  if (n.includes('american dril unione')) return 'Best Seller PDH';
  if (n.includes('nagata dril')) return 'Grade A Katun';
  if (n.includes('ripstop pernusa')) return 'Tactical Anti-Sobek';
  if (n.includes('hight twist valencia')) return 'Elegan Jas';
  if (n.includes('fleece cooton gr 280')) return 'Favorit Hoodie';
  return undefined;
}

// =============================================================
// PEMETAAN KATALOG PERCETAKAN
// =============================================================

function getPercetakanCategory(pName: string): string {
  const n = pName.toLowerCase();
  if (n.includes('id card') || n.includes('lanyard') || n.includes('kta') || n.includes('e-money') || n.includes('kartu nama') || n.includes('gelang ticket')) return 'kartu_id';
  if (n.includes('stiker') || n.includes('packing') || n.includes('stanpouch') || n.includes('paperbag') || n.includes('box')) return 'kemasan_stiker';
  if (n.includes('banner') || n.includes('neon box') || n.includes('stanbooth') || n.includes('spinwhell') || n.includes('nama akrilik')) return 'display_banner';
  if (n.includes('gantungan') || n.includes('medali') || n.includes('cangkir') || n.includes('tumbler') || n.includes('mug') || n.includes('payung') || n.includes('jam') || n.includes('kipas') || n.includes('gelang karet') || n.includes('pulpen')) return 'merchandise';
  if (n.includes('notebook') || n.includes('yasin') || n.includes('tahunan') || n.includes('ijazah') || n.includes('nota') || n.includes('surat jalan') || n.includes('stempel') || n.includes('brosur') || n.includes('calender') || n.includes('kalender')) return 'buku_dokumen';
  return 'merchandise';
}

function getPercetakanCategoryLabel(cat: string): string {
  switch (cat) {
    case 'kartu_id': return 'ID Card, Kartu & Lanyard';
    case 'kemasan_stiker': return 'Stiker, Label & Kemasan';
    case 'display_banner': return 'Banner, Booth & Display';
    case 'merchandise': return 'Merchandise & Souvenir Promosi';
    case 'buku_dokumen': return 'Buku, Kalender & Dokumen';
    default: return 'Percetakan & Digital Printing';
  }
}

function getPercetakanTagline(pName: string): string {
  const n = pName.toLowerCase();
  if (n.includes('id card') || n.includes('kta')) return 'PVC Tebal Standar ATM Tahan Air & Pudar';
  if (n.includes('lanyard')) return 'Tali Tissue Halus Printing Full Color + Stopper';
  if (n.includes('e-money')) return 'Kartu Saldo Resmi Print UV Timbul Awet';
  if (n.includes('tumbler')) return 'Tumbler Stainless Tahan Panas Dingin Grafir/Print UV';
  if (n.includes('gelas mug') || n.includes('cangkir')) return 'Keramik Sublimasi Berkilau Tahan Cuci';
  if (n.includes('stiker')) return 'Daya Rekat Kuat Anti Air Kiss-Cut / Die-Cut Presisi';
  if (n.includes('banner')) return 'Bahan Flexi Tebal Cetak Tajam Luar & Dalam Ruangan';
  if (n.includes('packing') || n.includes('box') || n.includes('paperbag') || n.includes('stanpouch')) return 'Packaging Brand Eksklusif Rapi & Kuat';
  if (n.includes('nota') || n.includes('surat jalan')) return 'Kertas NCR Tembus Tanpa Karbon Nomorator Rapi';
  if (n.includes('stempel')) return 'Stempel Flash Otomatis Praktis Tanpa Bantalan';
  if (n.includes('medali')) return 'Medali Custom Akrilik / Logam Cor Elegan Juara';
  if (n.includes('calender') || n.includes('kalender')) return 'Kalender Dinding / Meja Jilid Spiral Kertas Tebal';
  if (n.includes('brosur') || n.includes('kartu nama')) return 'Cetak High-Resolution Art Carton Finishing Doff/Glossy';
  return `${pName} Berkualitas Cetak Presisi Tinggi AL HIJAZ GARMENT`;
}

function getPercetakanEstDays(pName: string): string {
  const n = pName.toLowerCase();
  if (n.includes('stempel') || n.includes('id card') || n.includes('e-money') || n.includes('banner')) return '1 - 3 Hari';
  if (n.includes('lanyard') || n.includes('mug') || n.includes('tumbler') || n.includes('stiker')) return '3 - 5 Hari';
  if (n.includes('buku') || n.includes('kalender') || n.includes('box') || n.includes('payung')) return '5 - 8 Hari';
  return '3 - 6 Hari';
}

function getPercetakanBadge(pName: string): string | undefined {
  const n = pName.toLowerCase();
  if (n.includes('id card')) return 'Wajib Kantor';
  if (n.includes('tali lanyard')) return 'Best Seller';
  if (n.includes('tumbler')) return 'Souvenir Mewah';
  if (n.includes('stiker')) return 'Best Seller';
  if (n.includes('x banner') || n.includes('rol banner')) return 'Event Favorit';
  if (n.includes('nota')) return 'Bisnis';
  return undefined;
}

function getPercetakanColors(pName: string): string[] {
  const n = pName.toLowerCase();
  if (n.includes('tumbler')) return ['#0f172a', '#ffffff', '#dc2626', '#2563eb', '#16a34a', '#ca8a04'];
  if (n.includes('lanyard')) return ['#2563eb', '#dc2626', '#0f172a', '#16a34a', '#7c3aed', '#ea580c'];
  if (n.includes('stempel')) return ['#1e3a8a', '#dc2626', '#7f1d1d', '#14532d', '#581c87'];
  return ['#0f172a', '#ffffff', '#2563eb', '#dc2626', '#eab308'];
}

function getPercetakanSvgType(pName: string): string {
  const n = pName.toLowerCase();
  if (n.includes('id card') || n.includes('kta') || n.includes('e-money')) return 'print_idcard';
  if (n.includes('lanyard')) return 'print_lanyard';
  if (n.includes('tumbler')) return 'print_tumbler';
  if (n.includes('mug') || n.includes('cangkir')) return 'print_mug';
  if (n.includes('stiker')) return 'print_sticker';
  if (n.includes('banner') || n.includes('neon box')) return 'print_banner';
  if (n.includes('box') || n.includes('packing') || n.includes('paperbag') || n.includes('stanpouch')) return 'print_box';
  if (n.includes('notebook') || n.includes('buku') || n.includes('nota') || n.includes('ijazah')) return 'print_book';
  if (n.includes('stempel')) return 'print_stamp';
  if (n.includes('medali')) return 'print_medal';
  if (n.includes('calender') || n.includes('kalender')) return 'print_calendar';
  return 'print_general';
}

function getPercetakanSpecs(pName: string): string[] {
  const n = pName.toLowerCase();
  if (n.includes('id card') || n.includes('kta') || n.includes('e-money')) {
    return [
      'Bahan PVC Standar ISO (Ukuran 85.6 x 54 mm)',
      'Ketebalan 0.76 - 0.8 mm kokoh tahan lentur',
      'Cetak resolusi ultra tinggi anti pudar anti luntur',
      'Sudut round melingkar presisi'
    ];
  }
  if (n.includes('lanyard')) {
    return [
      'Bahan tali tissue halus lembut di kulit',
      'Lebar 2.0 cm / 2.5 cm panjang standar 90 cm',
      'Full printing sublimasi 2 sisi warna cerah tajam',
      'Aksesoris stopper putar & cantolan oval besi kokoh'
    ];
  }
  if (n.includes('tumbler') || n.includes('mug') || n.includes('cangkir')) {
    return [
      'Food Grade BPA Free aman dikonsumsi',
      'Double wall insulated tahan suhu panas / dingin lama',
      'Finishing grafir laser presisi atau UV print full color',
      'Individual box packaging aman'
    ];
  }
  if (n.includes('stiker')) {
    return [
      'Bahan stiker vinyl / chromo waterproof tahan gores',
      'Tinta cetak tahan air cuci dan sinar matahari UV',
      'Cutting presisi mesin Roland (Kiss Cut / Die Cut)',
      'Laminasi doff / glossy pelindung ekstra'
    ];
  }
  if (n.includes('banner')) {
    return [
      'Bahan Flexi China / Korchin tebal anti sobek',
      'Tinta outdoor warna kuat tahan cuaca hujan panas',
      'Finishing mata ayam (lubang ring besi) di tiap sudut',
      'Standing tiang besi / fiber lentur kokoh'
    ];
  }
  if (n.includes('nota') || n.includes('surat jalan')) {
    return [
      'Kertas NCR berkualitas tembus jelas 2 / 3 ply',
      'Nomorator otomatis merah berurutan',
      'Garis porporasi sobek rapi dan mudah',
      'Cover art paper jilid lem kuat'
    ];
  }
  return [
    'Standar produksi percetakan presisi AL HIJAZ',
    'Hasil warna akurat CMYK / Spot Color',
    'Quality control ketat sebelum pengiriman'
  ];
}

// =============================================================
// PEMETAAN KATALOG SUBLIME
// =============================================================

function getSublimeCategory(pName: string): string {
  const n = pName.toLowerCase();
  if (n.includes('sepak bola') || n.includes('futsal')) return 'sepakbola';
  if (n.includes('badminton')) return 'badminton';
  if (n.includes('basket')) return 'basket';
  if (n.includes('voly') || n.includes('voli')) return 'voli';
  if (n.includes('burung') || n.includes('mancing') || n.includes('bikes') || n.includes('moto cros') || n.includes('running')) return 'outdoor';
  if (n.includes('hijab') || n.includes('krudung') || n.includes('kemeja printing') || n.includes('jaket printing') || n.includes('anak') || n.includes('animasi')) return 'fashion';
  return 'sepakbola';
}

function getSublimeCategoryLabel(cat: string): string {
  switch (cat) {
    case 'sepakbola': return 'Jersey Bola & Futsal';
    case 'badminton': return 'Jersey Badminton';
    case 'basket': return 'Jersey Basket';
    case 'voli': return 'Jersey Voli';
    case 'outdoor': return 'Jersey Komunitas & Outdoor';
    case 'fashion': return 'Printing Kain & Hijab';
    default: return 'Sublimasi Jersey & Kain';
  }
}

function getSublimeTagline(pName: string): string {
  const n = pName.toLowerCase();
  if (n.includes('sepak bola')) return 'Full Printing Sublimasi High Definition Gradasi Bebas Desain';
  if (n.includes('badminton')) return 'Ringan, Dingin & Menyerap Keringat Maksimal Saat Bergerak';
  if (n.includes('basket')) return 'Bahan Dryfit Berpori Adem Tanpa Lengan Bebas Gerak';
  if (n.includes('voly')) return 'Elastisitas Nyaman Lompat Tinggi Pola Jahitan Kuat';
  if (n.includes('mancing') || n.includes('burung')) return 'Lengan Panjang Tahan Terik Matahari UV Protection';
  if (n.includes('moto cros')) return 'Bahan Tebal Anti Gores Perlindungan Jalur Terjal';
  if (n.includes('hijab') || n.includes('krudung')) return 'Voal Premium Halus Lembut Tegak di Dahi Motif Tajam';
  if (n.includes('kemeja printing')) return 'Kemeja Hawaii / Casual Full Print Kain Adem Jatuh';
  if (n.includes('jaket printing')) return 'Outerwear Full Corak Print Tinta Tahan Cuci Rib Elastis';
  return `${pName} Sublimasi Kualitas High Resolution AL HIJAZ`;
}

function getSublimeEstDays(pName: string): string {
  return '6 - 10 Hari';
}

function getSublimeBadge(pName: string): string | undefined {
  const n = pName.toLowerCase();
  if (n.includes('sepak bola')) return 'Best Seller Tim';
  if (n.includes('badminton')) return 'Favorit PB';
  if (n.includes('mancing')) return 'Komunitas';
  if (n.includes('hijab')) return 'Koleksi Cantik';
  if (n.includes('moto cros')) return 'Pro Rider';
  return undefined;
}

function getSublimeSpecs(pName: string): string[] {
  const n = pName.toLowerCase();
  if (n.includes('hijab') || n.includes('krudung')) {
    return [
      'Bahan Voal Ultrafine / Paris Premium lembut',
      'Laser cut pinggiran rapi presisi tanpa benang terurai',
      'Tinta ramah kulit OEKO-TEX bersertifikasi aman',
      'Warna cerah tajam bolak-balik tembus 80-90%'
    ];
  }
  return [
    'Mesin printer sublimasi Epson industri hasil cetak tajam 1440 DPI',
    'Tinta sublimasi original warna pekat dan tidak luntur saat dicuci',
    'Heat press suhu stabil merata di seluruh bidang kain',
    'Jahitan stik 2 jarum & obras rantai kuat standar sportswear internasional',
    'Kerah rib / V-neck / O-neck elastis anti melar'
  ];
}

function getSublimeColors(): string[] {
  return ['#2563eb', '#dc2626', '#16a34a', '#ca8a04', '#7c3aed', '#ea580c', '#0f172a'];
}

function getSublimeSvgType(pName: string): string {
  const n = pName.toLowerCase();
  if (n.includes('sepak bola')) return 'sublime_bola';
  if (n.includes('badminton')) return 'sublime_badminton';
  if (n.includes('basket')) return 'sublime_basket';
  if (n.includes('voly') || n.includes('voli')) return 'sublime_voli';
  if (n.includes('hijab') || n.includes('krudung')) return 'sublime_hijab';
  if (n.includes('kemeja')) return 'sublime_shirt';
  if (n.includes('jaket')) return 'sublime_jacket';
  return 'sublime_sport';
}

// =============================================================
// EKSPOR KATALOG RESMI MASTER DATA AL HIJAZ GARMENT
// 1. Konveksi (56 Produk Resmi)
// 2. Percetakan (45 Produk Resmi)
// 3. Sublime (20 Produk Resmi)
// 4. Bahan Kain (50 Bahan Resmi)
// =============================================================

export const OFFICIAL_APPAREL_CATALOG: CatalogProductItem[] = ALL_MASTER_PRODUCTS
  .filter((p) => p.categoryId === 'KONVEKSI')
  .map((p) => {
    const cat = getApparelCategory(p.name);
    return {
      id: getStableApparelId(p.name, p.id),
      name: p.name,
      division: 'KONVEKSI' as const,
      category: cat,
      categoryLabel: getApparelCategoryLabel(cat),
      tagline: getApparelTagline(p.name),
      desc: p.description || `Model pakaian ${p.name} diproduksi dengan pola potong presisi dan jahitan berkualitas standar garmen AL HIJAZ GARMENT.`,
      recommendedFabrics: getApparelRecFabrics(p.name, p.supportedFabricsOrMedia),
      specs: getApparelSpecs(p.name),
      minOrder: p.minOrderQty || 12,
      estDays: getApparelEstDays(p.name),
      priceRange: getApparelPriceRange(p.baseSellingPrice),
      features: [
        'Custom Bahan & Warna Bebas',
        'Bordir Komputer / Sablon DTF High-Res',
        'Packaging Polybag Rapi Standar Garment',
      ],
      badge: getApparelBadge(p.name),
      colorOptions: getApparelColors(p.name),
      popular: Boolean(getApparelBadge(p.name)),
      accentColor: getApparelAccentColor(p.name),
      svgType: getApparelSvgType(p.name),
      sizeChart: p.sizeChart && p.sizeChart.length > 0 ? p.sizeChart : STANDARD_CONVECTION_SIZE_CHART,
      unit: p.unit || 'pcs',
      sku: p.sku || p.code,
    };
  });

export const OFFICIAL_PERCETAKAN_CATALOG: CatalogProductItem[] = ALL_MASTER_PRODUCTS
  .filter((p) => p.categoryId === 'PERCETAKAN')
  .map((p) => {
    const cat = getPercetakanCategory(p.name);
    return {
      id: p.id,
      name: p.name,
      division: 'PERCETAKAN' as const,
      category: cat,
      categoryLabel: getPercetakanCategoryLabel(cat),
      tagline: getPercetakanTagline(p.name),
      desc: p.description || `Produk percetakan ${p.name} dikerjakan dengan mesin digital printing mutakhir menghasilkan cetakan tajam dan awet.`,
      recommendedFabrics: p.supportedFabricsOrMedia && p.supportedFabricsOrMedia.length > 0
        ? p.supportedFabricsOrMedia
        : ['Media Cetak Standar Industri'],
      specs: getPercetakanSpecs(p.name),
      minOrder: p.minOrderQty || 1,
      estDays: getPercetakanEstDays(p.name),
      priceRange: getApparelPriceRange(p.baseSellingPrice),
      features: [
        'Cetak Full Color Resolusi Tinggi',
        'Bahan Berkualitas Tahan Lama',
        'Finishing Rapi Siap Pakai',
      ],
      badge: getPercetakanBadge(p.name),
      colorOptions: getPercetakanColors(p.name),
      popular: Boolean(getPercetakanBadge(p.name)),
      accentColor: '#0ea5e9', // Cyan/Sky
      svgType: getPercetakanSvgType(p.name),
      sizeChart: [],
      unit: p.unit || 'pcs',
      sku: p.sku || p.code,
    };
  });

export const OFFICIAL_SUBLIME_CATALOG: CatalogProductItem[] = ALL_MASTER_PRODUCTS
  .filter((p) => p.categoryId === 'SUBLIME')
  .map((p) => {
    const cat = getSublimeCategory(p.name);
    return {
      id: p.id,
      name: p.name,
      division: 'SUBLIME' as const,
      category: cat,
      categoryLabel: getSublimeCategoryLabel(cat),
      tagline: getSublimeTagline(p.name),
      desc: p.description || `Jersey dan busana ${p.name} dibuat dengan metode full printing sublimasi tajam warna cerah meresap ke serat kain.`,
      recommendedFabrics: p.supportedFabricsOrMedia && p.supportedFabricsOrMedia.length > 0
        ? p.supportedFabricsOrMedia
        : ['Dryfit Milano Sublim', 'Dryfit Brazil'],
      specs: getSublimeSpecs(p.name),
      minOrder: p.minOrderQty || 12,
      estDays: getSublimeEstDays(p.name),
      priceRange: getApparelPriceRange(p.baseSellingPrice),
      features: [
        'Full Print Sublimasi 100% Bebas Desain',
        'Tinta Original Anti Luntur Seumur Hidup',
        'Kain Dryfit Sejuk Cepat Kering',
      ],
      badge: getSublimeBadge(p.name),
      colorOptions: getSublimeColors(),
      popular: Boolean(getSublimeBadge(p.name)),
      accentColor: '#8b5cf6', // Violet
      svgType: getSublimeSvgType(p.name),
      sizeChart: p.sizeChart && p.sizeChart.length > 0 ? p.sizeChart : STANDARD_CONVECTION_SIZE_CHART,
      unit: p.unit || 'pcs',
      sku: p.sku || p.code,
    };
  });

export const ALL_OFFICIAL_CATALOG_PRODUCTS: CatalogProductItem[] = [
  ...OFFICIAL_APPAREL_CATALOG,
  ...OFFICIAL_PERCETAKAN_CATALOG,
  ...OFFICIAL_SUBLIME_CATALOG,
];

export const OFFICIAL_FABRIC_CATALOG: FabricItem[] = ALL_MASTER_MATERIALS
  .filter((m) => m.materialType === 'FABRIC')
  .map((m) => {
    const cat = getFabricCategory(m.name);
    return {
      id: getFabricId(m.name, m.id),
      name: m.name,
      category: cat,
      categoryLabel: getFabricCategoryLabel(cat),
      pabrik: m.supplierName || 'Tekstil Industri Bandung',
      gsm: getFabricGsm(m.name),
      handfeel: getFabricHandfeel(m.name),
      composition: getFabricComposition(m.name),
      desc: m.notes || `Bahan ${m.name} berkualitas standar garment konveksi AL HIJAZ GARMENT.`,
      characteristics: getFabricCharacteristics(m.name),
      recommendedFor: getFabricRecommendedFor(m.name),
      swatches: getFabricSwatches(m.name),
      badge: getFabricBadge(m.name),
      popular: Boolean(getFabricBadge(m.name)),
      texturePattern: getFabricTexture(m.name),
    };
  });
