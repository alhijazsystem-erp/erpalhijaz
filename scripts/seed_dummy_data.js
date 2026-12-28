/**
 * Comprehensive 100-Records Dummy Data Seeder for AL HIJAZ GARMENT ERP
 * Populates `.data/alhijaz_erp_database.json` and `.data/armey_web_analytics.json`
 * so EVERY page, tab, table, pagination, modal, TV monitor, and report has 100+ realistic records.
 *
 * Usage: node scripts/seed_dummy_data.js
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'alhijaz_erp_database.json');
const ANALYTICS_FILE = path.join(DATA_DIR, 'armey_web_analytics.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let existingDb = {};
if (fs.existsSync(DB_FILE)) {
  try {
    existingDb = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    const backupDir = path.join(DATA_DIR, 'backups');
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    fs.writeFileSync(
      path.join(backupDir, `pre_seed100_backup_${ts}.json`),
      JSON.stringify(existingDb, null, 2),
      'utf-8'
    );
    console.log('[Seeder] Backup database lama tersimpan di .data/backups/');
  } catch (e) {
    console.warn('[Seeder] Gagal membaca DB lama, membuat baru:', e.message);
  }
}

const TARGET_COUNT = 100;
const TODAY = '2026-12-28';
const NOW_ISO = '2026-12-28T03:20:00.000Z';
const NOW_MS = new Date(NOW_ISO).getTime();

const pad3 = (n) => String(n).padStart(3, '0');
const pad2 = (n) => String(n).padStart(2, '0');
const pick = (arr, i) => arr[i % arr.length];

function offsetDate(baseDateStr, deltaDays) {
  const d = new Date(`${baseDateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

// ============================================================================
// REALISTIC INDONESIAN GARMENT POOLS
// ============================================================================
const FIRST_NAMES = [
  'Ahmad', 'Siti', 'Ridwan', 'Hendra', 'Dinda', 'Farhan', 'Ratna', 'Budi', 'Aulia', 'Maryam',
  'Irwan', 'Salma', 'Dewi', 'Arif', 'Rania', 'Fajar', 'Zulfikar', 'Reza', 'Farida', 'Nadia',
  'Dadan', 'Yusuf', 'Aisyah', 'Fikri', 'Lestari', 'Bagus', 'Nisa', 'Taufik', 'Indah', 'Rizky',
  'Putri', 'Ilham', 'Zahra', 'Gilang', 'Melati', 'Wahyu', 'Kartika', 'Hasan', 'Salsabila', 'Agung',
];
const LAST_NAMES = [
  'Fauzi', 'Khadijah', 'Kamiluddin', 'Gunawan', 'Rahmawati', 'Hidayat', 'Dewi', 'Santoso', 'Rahman', 'Azzahra',
  'Setiawan', 'Anggraeni', 'Hidayatullah', 'Kusuma', 'Nugroho', 'Akbar', 'Mahendra', 'Hanum', 'Pratama', 'Supriatna',
  'Saputra', 'Wijayanti', 'Permana', 'Ramadhan', 'Mulyana', 'Suryadi', 'Wulandari', 'Kurniawan', 'Puspita', 'Hakim',
];
const ORGANIZATIONS = [
  'PT Busana Syariah Nusantara', 'Yayasan Pesantren Al-Falah Bandung', 'Butik Khadijah Official',
  'Koperasi Bank Syariah Jabar', 'Hijab Story Modest Wear', 'BEM FST UIN SGD Bandung',
  'Majelis Taklim Al-Ikhlas', 'Klinik Pratama Sehat Madani', 'Komunitas Hijrah Run Bandung',
  'SDIT Al-Hikmah Garut', 'Kopi Nusantara Roastery', 'Azzahra Modest Boutique',
  'CV Berkah Busana Muslim', 'Rumah Jahit & Hijab Medina', 'Pesantren Darul Quran Cimahi',
  'PT Cahaya Tekstil Indonesia', 'Butik Rayya Modest Jakarta', 'Distributor Al Hijaz Priangan',
  'Forum Muslimah Entrepreneur Jabar', 'SMKN 1 Cimahi', 'Universitas Padjadjaran (UNPAD)',
  'Koperasi Karyawan Bio Farma', 'Syari Gallery Surabaya', 'Baju Muslim El-Zahara',
  'PT Amanah Retail Syariah',
];
const PRODUCTS = [
  'Gamis Syari Premium', 'Koko Kurta Madinah', 'Gamis Ceruty Babydoll Set Khimar',
  'Kemeja PDH Seragam Kantor', 'Tunik Linen Crinkle Airflow', 'Jaket Himpunan Varsity Hoodie',
  'Gamis Seragam Pengajian + Kerudung', 'Baju Scrub Medis & Jas Lab', 'Jersey Running Muslimah',
  'Seragam Olahraga & Rompi Sekolah', 'Apron Barista & Kaos Polo Crew', 'Abaya Jetblack Saudi Bordir',
  'One Set Kulot & Blouse Linen', 'Khimar French Jersey Syari', 'Kemeja Koko Lengan Pendek',
  'Blazer Muslimah Formal', 'Vest Rajut & Inner Gamis', 'Jubah Pria Haramain',
];
const FABRICS = [
  'Rayon Twill Premium', 'Katun Madinah Fodu', 'Ceruty Babydoll Armani',
  'American Drill Verlando', 'Linen Crinkle Airflow Import', 'Cotton Fleece 330 GSM',
  'Wolfis Monalisa Grade A', 'Toyobo Fodu Premium', 'Dryfit Milano Anti-UV',
  'Cotton Combed 24s Reaktif', 'Canvas Marsoto', 'Jetblack Kiara Grade A',
  'Silk Armani Premium', 'Katun Poplin Stretch', 'Lacoste CVC Pique',
];
const COLORS = [
  'Sage Green & Jetblack', 'Putih Tulang & Navy', 'Dusty Mauve & Mocca',
  'Navy Kombinasi Abu', 'Terracotta & Olive', 'Hitam & Cream',
  'Emerald Green', 'Tosca & Putih', 'Maroon & Gold', 'Espresso & Broken White',
  'Hitam Pekat', 'Champagne & Rose', 'Denim Blue', 'Khaki & Coklat Kopi',
];
const APPLICATIONS = [
  'Bordir Komputer Logo Manset', 'Bordir Komputer Dada Kiri', 'Payet Mutiara & Label Plat Besi',
  'Bordir Komputer 3 Titik', 'Label Woven Leher & Kancing Batok', 'Bordir Towel + Sablon Plastisol',
  'Rempel Bawah & Resleting Busui', 'Sublimasi Fullprint', 'Sablon DTF Logo', 'Bordir Emas Tangan & Saku',
];
const CITIES = [
  { city: 'Kota Bandung', prov: 'Jawa Barat', lat: -6.9175, lng: 107.6191, addr: 'Jl. Soekarno Hatta No.' },
  { city: 'Kota Cimahi', prov: 'Jawa Barat', lat: -6.8841, lng: 107.5413, addr: 'Jl. Amir Machmud No.' },
  { city: 'Jakarta Selatan', prov: 'DKI Jakarta', lat: -6.2615, lng: 106.8106, addr: 'Jl. Kemang Raya No.' },
  { city: 'Depok', prov: 'Jawa Barat', lat: -6.4025, lng: 106.7942, addr: 'Jl. Margonda Raya No.' },
  { city: 'Bogor', prov: 'Jawa Barat', lat: -6.5971, lng: 106.8060, addr: 'Jl. Pajajaran No.' },
  { city: 'Bekasi', prov: 'Jawa Barat', lat: -6.2383, lng: 106.9756, addr: 'Jl. Ahmad Yani No.' },
  { city: 'Garut', prov: 'Jawa Barat', lat: -7.2279, lng: 107.9087, addr: 'Jl. Pembangunan No.' },
  { city: 'Tasikmalaya', prov: 'Jawa Barat', lat: -7.3274, lng: 108.2207, addr: 'Jl. KHZ Mustofa No.' },
  { city: 'Cirebon', prov: 'Jawa Barat', lat: -6.7320, lng: 108.5523, addr: 'Jl. Siliwangi No.' },
  { city: 'Yogyakarta', prov: 'DI Yogyakarta', lat: -7.7956, lng: 110.3695, addr: 'Jl. Kaliurang KM 6 No.' },
  { city: 'Surabaya', prov: 'Jawa Timur', lat: -7.2575, lng: 112.7521, addr: 'Jl. Dharmahusada No.' },
  { city: 'Semarang', prov: 'Jawa Tengah', lat: -6.9667, lng: 110.4167, addr: 'Jl. Pandanaran No.' },
];
const COURIERS = ['J&T Cargo', 'JNE', 'SiCepat', 'Lalamove', 'GoSend', 'Ambil ke Kantor'];
const ORDER_SOURCES = ['Repeat Buyer B2B', 'Instagram Ads', 'TikTok Organic', 'Canvassing Sekolah/Pesantren', 'Reseller / Brand Partner', 'Google Search / Website', 'WhatsApp Organik', 'Portal /pesan Mandiri'];
const WORKFLOW_STAGES = [
  'WAITING_DP', 'WAITING_DESIGN', 'WAITING_APPROVAL', 'WAITING_PURCHASING',
  'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING',
  'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED',
];
const SUPPLIERS = [
  'Toko Kain Cigondewah Jaya', 'PT Tekstil Bandung Makmur', 'Toko Tekstil Pasar Baru',
  'CV Sandang Nusantara', 'Knitwear Sentral Bandung', 'CV Benang Prima',
  'YKK Distributor Resmi', 'Toko Jaya Abadi Bandung', 'Percetakan Label Mandiri',
  'Plastik Makmur Jaya', 'Mitra Sablon DTF Berkah', 'Mitra Bordir Tajima Presisi',
];

const fullNameOf = (i) => `${pick(FIRST_NAMES, i)} ${pick(LAST_NAMES, i * 3 + 1)}`;

// ============================================================================
// 1. EMPLOYEES (Preserve existing official accounts + expand to 100 total)
// ============================================================================
const existingEmployees = Array.isArray(existingDb.officialEmployees) ? existingDb.officialEmployees : [];
const DIVISIONS_POOL = [
  { division: 'produksi', position: 'Operator Jahit Line A', salary: 2900000, type: 'BORONGAN' },
  { division: 'produksi', position: 'Operator Jahit Line B', salary: 2900000, type: 'BORONGAN' },
  { division: 'cutting', position: 'Operator Cutting & Gelar Kain', salary: 3100000, type: 'BULANAN' },
  { division: 'qc_inline', position: 'Staff QC & Buang Benang', salary: 2850000, type: 'BULANAN' },
  { division: 'finishing', position: 'Operator Steam Uap & Packing', salary: 2800000, type: 'BULANAN' },
  { division: 'marketing', position: 'Sales & Marketing Executive', salary: 3600000, type: 'BULANAN' },
  { division: 'desain', position: 'Staff Pola & Desain Grafis', salary: 3700000, type: 'BULANAN' },
  { division: 'purchasing', position: 'Staff Purchasing & Gudang', salary: 3300000, type: 'BULANAN' },
  { division: 'shipping', position: 'Staff Ekspedisi & Packing', salary: 3000000, type: 'BULANAN' },
  { division: 'content', position: 'Staff Konten & Media Sosial', salary: 3200000, type: 'HARIAN' },
];

const officialEmployees = [...existingEmployees];
const existingEmpIds = new Set(officialEmployees.map((e) => e.id));
let empSeq = officialEmployees.length + 1;
while (officialEmployees.length < TARGET_COUNT) {
  const id = `AHG-EMP-${pad3(empSeq)}`;
  if (!existingEmpIds.has(id)) {
    const meta = pick(DIVISIONS_POOL, empSeq);
    const name = fullNameOf(empSeq);
    const loc = pick(CITIES, empSeq);
    officialEmployees.push({
      id,
      fullName: name,
      address: `${loc.addr} ${10 + empSeq}, ${loc.city}`,
      nik: `327301010190${pad3(empSeq)}1`.slice(0, 16),
      joinDate: offsetDate('2025-01-01', (empSeq * 11) % 600),
      contractDuration: empSeq % 3 === 0 ? 'PKWT 1 Tahun' : 'Karyawan Tetap',
      bankName: pick(['BCA', 'Mandiri', 'BRI', 'BSI'], empSeq),
      bankAccount: `839012${String(3400 + empSeq)}`,
      bankHolder: name,
      position: meta.position,
      division: meta.division,
      username: `staf_${pad3(empSeq)}`,
      password: 'alhijaz2026',
      status: empSeq % 19 === 0 ? 'CUTI' : 'AKTIF',
      phone: `0812-${pad3(234 + empSeq).slice(0, 4)}-${String(6000 + empSeq)}`,
      email: `staf${pad3(empSeq)}@alhijazgarment.com`,
      avatar: `https://images.unsplash.com/photo-${empSeq % 2 === 0 ? '1507003211169-0a1dd7228f2d' : '1494790108377-be9c29b29330'}?w=200&q=80`,
      emergencyContact: `0813-9988-${String(7000 + empSeq)}`,
      baseSalary: meta.salary,
      salaryType: meta.type,
      employmentStatus: empSeq % 3 === 0 ? 'PKWT' : 'TETAP',
      mealAllowancePerDay: 15000,
      enrolledFaceUrl: '',
    });
    existingEmpIds.add(id);
  }
  empSeq++;
}

// ============================================================================
// 2. ORDERS — 100 SPK Orders across all 11 workflow stages
// ============================================================================
const dummyOrders = [];
const WORKSTATIONS = (existingDb.productionWorkstations || []).map((w) => w.name);
const wsFallback = WORKSTATIONS.length > 0 ? WORKSTATIONS : ['Meja Jahit A (Pak Engkas)', 'Meja Jahit B (Khalih)'];

for (let i = 1; i <= TARGET_COUNT; i++) {
  const stage = WORKFLOW_STAGES[(i - 1) % WORKFLOW_STAGES.length];
  const stageIdx = WORKFLOW_STAGES.indexOf(stage);
  const custName = fullNameOf(i + 5);
  const org = pick(ORGANIZATIONS, i);
  const product = pick(PRODUCTS, i);
  const fabric = pick(FABRICS, i);
  const color = pick(COLORS, i);
  const app = pick(APPLICATIONS, i);
  const loc = pick(CITIES, i);
  const courier = pick(COURIERS, i);
  const qtyS = 10 + (i % 5) * 5;
  const qtyM = 25 + (i % 6) * 10;
  const qtyL = 30 + (i % 7) * 10;
  const qtyXL = 15 + (i % 4) * 5;
  const qtyXXL = 5 + (i % 3) * 5;
  const totalQty = qtyS + qtyM + qtyL + qtyXL + qtyXXL;
  const basePrice = 85000 + (i % 10) * 12000;
  const totalPrice = totalQty * basePrice + qtyXXL * 5000;

  let paymentStatus = 'DP_PAID';
  let paidAmount = Math.round(totalPrice * 0.5);
  if (stage === 'WAITING_DP') {
    paymentStatus = 'UNPAID';
    paidAmount = 0;
  } else if (stage === 'WAITING_SHIPPING' || stage === 'COMPLETED') {
    paymentStatus = 'PAID';
    paidAmount = totalPrice;
  }
  const remainingAmount = Math.max(0, totalPrice - paidAmount);

  const orderDate = offsetDate(TODAY, -((i * 2) % 45));
  const deadline = offsetDate(orderDate, 14 + (i % 12));
  const spkNumber = `SPK-AHG-202612-${pad3(i)}`;
  const orderId = `ord-ahg-202612-${pad3(i)}`;
  const isPastDesign = stageIdx >= 3;

  const payments = [];
  if (paidAmount > 0) {
    payments.push({
      id: `pay-${pad3(i)}-dp`,
      type: 'DP_AWAL',
      title: 'DP 50% Awal Produksi',
      amount: Math.min(paidAmount, Math.round(totalPrice * 0.5)),
      date: orderDate,
      method: i % 2 === 0 ? 'BCA' : 'MANDIRI',
      operatorName: 'Admin & Keuangan Al Hijaz',
    });
  }
  if (paymentStatus === 'PAID') {
    payments.push({
      id: `pay-${pad3(i)}-lunas`,
      type: 'PELUNASAN',
      title: 'Pelunasan Akhir Pesanan',
      amount: totalPrice - Math.round(totalPrice * 0.5),
      date: offsetDate(orderDate, 12),
      method: i % 2 === 0 ? 'BCA' : 'MANDIRI',
      operatorName: 'Admin & Keuangan Al Hijaz',
    });
  }

  const stageTimestamps = {};
  for (let s = 0; s <= stageIdx; s++) {
    stageTimestamps[WORKFLOW_STAGES[s]] = `${offsetDate(orderDate, s)}T09:00:00.000Z`;
  }

  const makloonTasks = [];
  if (stageIdx >= 4 && i % 2 === 0) {
    const isBordir = i % 4 === 0;
    makloonTasks.push({
      id: `mk-${pad3(i)}`,
      orderId,
      spkNumber,
      partnerId: isBordir ? 'prt-bordir-01' : 'prt-sablon-01',
      partnerName: isBordir ? 'Mitra Bordir Komputer Presisi Tajima' : 'Mitra Sablon DTF & Screen Printing Berkah',
      partnerPhone: isBordir ? '081322445566' : '08122334455',
      category: isBordir ? 'BORDIR_KOMPUTER' : 'SABLON_DTF',
      assignedAt: `${offsetDate(orderDate, 4)}T09:00:00.000Z`,
      deadline: offsetDate(orderDate, 9),
      ratePerUnit: isBordir ? 7500 : 14000,
      totalQty,
      totalCost: totalQty * (isBordir ? 7500 : 14000),
      notes: `Pengerjaan ${app} untuk ${spkNumber}`,
      status: stageIdx >= 7 ? 'QC_ACCEPTED' : 'IN_PROGRESS',
      receivedAt: `${offsetDate(orderDate, 5)}T10:00:00.000Z`,
      paymentStatus: stageIdx >= 8 ? 'PAID' : 'UNPAID',
      magicToken: `MKT-AHG-${pad3(i)}`,
    });
  }

  dummyOrders.push({
    id: orderId,
    spkNumber,
    quotationNumber: `QUO-AHG-202612-${pad3(i)}`,
    customerName: custName,
    customerPhone: `0812${String(10000000 + i * 7919).slice(0, 8)}`,
    customerEmail: `order${pad3(i)}@client-alhijaz.id`,
    organization: org,
    productType: product,
    fabricType: fabric,
    fabricColor: color,
    sleeveType: i % 5 === 0 ? 'SHORT' : 'LONG',
    applicationType: app,
    sizes: [
      { size: 'S', qty: qtyS, surcharge: 0 },
      { size: 'M', qty: qtyM, surcharge: 0 },
      { size: 'L', qty: qtyL, surcharge: 0 },
      { size: 'XL', qty: qtyXL, surcharge: 0 },
      { size: 'XXL', qty: qtyXXL, surcharge: 5000 },
    ],
    totalQty,
    basePricePerPcs: basePrice,
    moqSurchargePerPcs: 0,
    totalPrice,
    totalAmount: totalPrice,
    dpAmount: paidAmount,
    paidAmount,
    remainingAmount,
    paymentStatus,
    payments,
    productionStatus: stage,
    designStatus: isPastDesign ? 'APPROVED' : stage === 'WAITING_APPROVAL' ? 'WAITING_APPROVAL' : 'DRAFT',
    isCustomerAcc: isPastDesign,
    spkApprovalStatus: isPastDesign ? 'APPROVED' : 'PENDING',
    spkApprovedAt: isPastDesign ? `${offsetDate(orderDate, 2)}T10:00:00.000Z` : undefined,
    orderDate,
    deadline,
    deadlineDate: deadline,
    scheduleStartDate: offsetDate(orderDate, 3),
    scheduleEndDate: offsetDate(deadline, -1),
    productionPriority: i % 5 === 0 ? 'URGENT' : i % 3 === 0 ? 'HIGH' : 'NORMAL',
    assignedWorkstation: pick(wsFallback, i),
    salesPerson: i % 3 === 0 ? 'Owner Al Hijaz (Pimpinan)' : 'Rizky Pratama (Marketing Executive)',
    orderSource: pick(ORDER_SOURCES, i),
    courier,
    shippingCourier: courier,
    trackingNumber: stageIdx >= 9 ? `JTC20261200${pad3(i)}` : '',
    shippingTrackingNumber: stageIdx >= 9 ? `JTC20261200${pad3(i)}` : '',
    destinationRegion: `${loc.city}, ${loc.prov}`,
    destinationAddress: `${loc.addr} ${20 + i}, ${loc.city}`,
    customerAddress: `${loc.addr} ${20 + i}, ${loc.city}`,
    estimatedWeightKg: Math.max(5, Math.round(totalQty * 0.32)),
    shippingCost: courier === 'Ambil ke Kantor' ? 0 : 75000 + (i % 8) * 25000,
    notes: `Pesanan ${product} (${totalQty} pcs) — ${org}. QC standar ekspor Al Hijaz.`,
    stageTimestamps,
    progressPhotos: stageIdx >= 4
      ? [
          {
            id: `ph-${pad3(i)}-1`,
            stage,
            stageLabel: stage,
            photoUrl: i % 2 === 0
              ? 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&q=80'
              : 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=800&q=80',
            caption: `Bukti progres produksi ${spkNumber} (${product})`,
            timestamp: `${offsetDate(orderDate, Math.min(stageIdx, 8))}T14:00:00.000Z`,
            operatorName: 'Kepala Produksi & Cutting',
          },
        ]
      : [],
    makloonTasks,
  });
}

// ============================================================================
// 3. FINANCIAL TRANSACTIONS — 100+ (120 balanced INCOME & EXPENSE records)
// ============================================================================
const EXPENSE_CATEGORIES = [
  'Bahan Baku Kain & Rib Utama',
  'Aksesoris, Kancing, Resleting & Benang',
  'Maklon Bordir Komputer',
  'Maklon Sablon DTF & Plastisol',
  'Upah Jahit & Borongan Produksi',
  'Upah Cutting & Pola',
  'Upah Finishing, Steam & Packing',
  'Listrik, Air, WiFi & Sewa Workshop',
  'Biaya Iklan & Marketing (Meta/TikTok Ads)',
  'Ongkir & Ekspedisi Pengiriman',
  'Maintenance & Servis Mesin Jahit',
  'Konsumsi, Dapur & Operasional Kantor',
];
const dummyTransactions = [];
for (let i = 1; i <= 60; i++) {
  const ord = dummyOrders[i % dummyOrders.length];
  const isPelunasan = i % 3 === 0;
  const amt = isPelunasan ? Math.round(ord.totalPrice * 0.5) : Math.round(ord.totalPrice * 0.5);
  const dt = offsetDate(TODAY, -(i % 27));
  dummyTransactions.push({
    id: `tx-inc-${pad3(i)}`,
    date: dt,
    type: 'INCOME',
    category: isPelunasan ? 'Pelunasan Pesanan Konveksi' : 'Penerimaan Uang Muka (DP Order)',
    amount: amt,
    description: `${isPelunasan ? 'Pelunasan' : 'DP 50%'} ${ord.spkNumber} — ${ord.organization}`,
    bankAccount: i % 5 === 0 ? 'PETTY_CASH' : i % 2 === 0 ? 'BCA' : 'MANDIRI',
    orderId: ord.id,
    spkNumber: ord.spkNumber,
    operatorName: 'Admin & Keuangan Al Hijaz',
    createdAt: `${dt}T10:00:00.000Z`,
  });
}
for (let i = 1; i <= 60; i++) {
  const ord = dummyOrders[i % dummyOrders.length];
  const cat = pick(EXPENSE_CATEGORIES, i);
  const dt = offsetDate(TODAY, -(i % 27));
  const amt = 450000 + (i % 15) * 650000;
  dummyTransactions.push({
    id: `tx-exp-${pad3(i)}`,
    date: dt,
    type: 'EXPENSE',
    category: cat,
    amount: amt,
    description: `${cat} untuk ${ord.spkNumber} (${pick(SUPPLIERS, i)})`,
    bankAccount: i % 4 === 0 ? 'PETTY_CASH' : i % 2 === 0 ? 'BCA' : 'MANDIRI',
    orderId: ord.id,
    spkNumber: ord.spkNumber,
    operatorName: i % 2 === 0 ? 'Staff Purchasing Bahan Baku' : 'Admin & Keuangan Al Hijaz',
    createdAt: `${dt}T14:00:00.000Z`,
  });
}

// ============================================================================
// 4. INVENTORY — 100 Warehouse Materials
// ============================================================================
const INV_CATS = ['Kain', 'Benang', 'Resleting', 'Kancing', 'Aksesoris', 'Rib', 'Packaging'];
const INV_UNITS = ['Yard', 'Cones', 'Pcs', 'Gross', 'Pack', 'Kg', 'Meter'];
const dummyInventory = [];
for (let i = 1; i <= TARGET_COUNT; i++) {
  const catIdx = (i - 1) % INV_CATS.length;
  const cat = INV_CATS[catIdx];
  const unit = INV_UNITS[catIdx];
  const isFabric = cat === 'Kain';
  const name = isFabric
    ? `Kain ${pick(FABRICS, i)} — Batch ${pad2((i % 12) + 1)}`
    : `${cat} Garment Standar ${pick(COLORS, i).split(' ')[0]} #${pad3(i)}`;
  const totalPurchased = 100 + (i % 10) * 50;
  const isLowStock = i % 7 === 0;
  const minStock = 30 + (i % 5) * 10;
  const remaining = isLowStock ? Math.max(4, minStock - 12) : minStock + 25 + (i % 80);
  const used = Math.max(0, totalPurchased - remaining);
  const unitCost = isFabric ? 22000 + (i % 8) * 3500 : 1500 + (i % 12) * 3000;
  const ord = dummyOrders[i % dummyOrders.length];
  dummyInventory.push({
    id: `inv-${pad3(i)}`,
    sku: `${cat.slice(0, 3).toUpperCase()}-AHG-${pad3(i)}`,
    barcode: `8990010${String(10000 + i)}`,
    name,
    category: cat,
    unit,
    colorName: pick(COLORS, i),
    colorCode: `CLR-${pad3(i)}`,
    purchaseType: isFabric ? 'ROLAN' : 'PACK',
    totalPurchasedQty: totalPurchased,
    usedQty: used,
    remainingQty: remaining,
    stockQty: remaining,
    minStock,
    unitCost,
    totalCost: totalPurchased * unitCost,
    supplierName: pick(SUPPLIERS, i),
    spkNumber: ord.spkNumber,
    orderId: ord.id,
    notes: isLowStock ? 'Stok menipis — segera lakukan PO ulang!' : 'Stok aman di rak gudang utama',
    isReal: true,
    createdAt: `${offsetDate(TODAY, -(i % 25))}T09:00:00.000Z`,
    updatedAt: NOW_ISO,
  });
}

// ============================================================================
// 5. ATTENDANCES — 200 Records (100 IN today + 100 IN/OUT previous working days)
// ============================================================================
const dummyAttendances = [];
const attDates = ['2026-12-26', TODAY];
for (const dStr of attDates) {
  for (let i = 0; i < TARGET_COUNT; i++) {
    const emp = officialEmployees[i];
    const isLate = (i + dStr.charCodeAt(dStr.length - 1)) % 6 === 0;
    const lateMins = isLate ? 15 + (i % 25) : 0;
    dummyAttendances.push({
      id: `att-${dStr}-${emp.id}-in`,
      employeeId: emp.id,
      employeeName: emp.fullName,
      role: emp.position,
      division: emp.division,
      type: 'IN',
      time: isLate ? `08:${pad2(lateMins)}` : `07:${pad2(40 + (i % 18))}`,
      date: dStr,
      coords: { lat: -6.9147, lng: 107.6098 },
      distanceMeters: 8 + (i % 22),
      isLate,
      lateMinutes: lateMins,
      latePenalty: isLate ? 10000 : 0,
      method: 'VERMUK_FACE_ID',
      status: isLate ? 'TERLAMBAT' : 'HADIR',
      notes: isLate ? 'Terlambat macet jalan raya' : 'Hadir tepat waktu',
    });
  }
}

// ============================================================================
// 6. HR REQUESTS — 100 Overtime, 100 Reimburse, 100 Kasbon
// ============================================================================
const dummyOvertimeRequests = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const emp = officialEmployees[idx % officialEmployees.length];
  const ord = dummyOrders[idx % dummyOrders.length];
  const hrs = 1 + (i % 3);
  const rate = 15000 + (i % 3) * 2500;
  const status = pick(['APPROVED', 'APPROVED', 'PENDING', 'REJECTED'], i);
  return {
    id: `ot-${pad3(i)}`,
    employeeId: emp.id,
    employeeName: emp.fullName,
    division: emp.division,
    date: offsetDate(TODAY, -(i % 25)),
    startTime: '17:00',
    endTime: `${17 + hrs}:00`,
    totalHours: hrs,
    ratePerHour: rate,
    totalEstimatedPay: hrs * rate,
    spkNumber: ord.spkNumber,
    reason: `Lembur kejar deadline produksi ${ord.productType} (${ord.spkNumber})`,
    status,
    approvedBy: status === 'APPROVED' ? 'Owner Al Hijaz (Pimpinan)' : undefined,
  };
});

const RMB_CATS = ['BENSIN_TRANSPORT', 'ALAT_JARUM_BENANG', 'KONSUMSI_LEMBUR', 'PACKING_LAKBAN', 'LAINNYA'];
const dummyReimburseRequests = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const emp = officialEmployees[idx % officialEmployees.length];
  const ord = dummyOrders[idx % dummyOrders.length];
  const status = pick(['DISBURSED', 'VERIFIED', 'SUBMITTED', 'REJECTED'], i);
  return {
    id: `rmb-${pad3(i)}`,
    employeeId: emp.id,
    employeeName: emp.fullName,
    division: emp.division,
    date: offsetDate(TODAY, -(i % 25)),
    category: pick(RMB_CATS, i),
    amount: 45000 + (i % 12) * 25000,
    description: `Klaim operasional lapangan & produksi untuk ${ord.spkNumber}`,
    spkNumber: ord.spkNumber,
    bankAccount: `${emp.bankName} ${emp.bankAccount}`,
    status,
    disbursedDate: status === 'DISBURSED' ? offsetDate(TODAY, -(i % 10)) : undefined,
  };
});

const dummyKasbonRequests = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const emp = officialEmployees[idx % officialEmployees.length];
  const amount = 200000 + (i % 8) * 100000;
  const status = pick(['APPROVED', 'PENDING_APPROVAL', 'PAID_OFF', 'REJECTED'], i);
  return {
    id: `ksb-${pad3(i)}`,
    employeeId: emp.id,
    employeeName: emp.fullName,
    division: emp.division,
    date: offsetDate(TODAY, -(i % 26)),
    amount,
    reason: pick(['Kebutuhan keluarga', 'Biaya pendidikan anak', 'Servis kendaraan kerja', 'Keperluan kesehatan darurat'], i),
    installmentType: i % 2 === 0 ? '2X_CICILAN' : '1X_POTONG_BULAN_INI',
    remainingBalance: status === 'PAID_OFF' ? 0 : status === 'APPROVED' ? Math.round(amount / 2) : amount,
    bankAccount: `${emp.bankName} ${emp.bankAccount}`,
    status,
  };
});

// ============================================================================
// 7. FIXED ASSETS (100) & VENDOR PAYABLES (100)
// ============================================================================
const ASSET_TYPES = [
  { name: 'Mesin Jahit High-Speed Juki DDL-8700', cat: 'MESIN', cost: 4800000, life: 60 },
  { name: 'Mesin Obras 4 Benang Siruba 747K', cat: 'MESIN', cost: 6500000, life: 60 },
  { name: 'Mesin Overdeck Pegasus W500', cat: 'MESIN', cost: 9250000, life: 60 },
  { name: 'Mesin Lubang Kancing Brother', cat: 'MESIN', cost: 11000000, life: 60 },
  { name: 'Mesin Potong Kain KM 8 Inch', cat: 'PERALATAN', cost: 4200000, life: 48 },
  { name: 'Setrika Uap Boiler 15L', cat: 'PERALATAN', cost: 3500000, life: 48 },
  { name: 'Meja Potong & Rak Kain Besi', cat: 'PERALATAN', cost: 2800000, life: 60 },
  { name: 'Komputer Desain & Printer Thermal', cat: 'ELEKTRONIK', cost: 7500000, life: 36 },
  { name: 'Kamera CCTV Bardi Smart Workshop', cat: 'ELEKTRONIK', cost: 1200000, life: 36 },
  { name: 'Kendaraan Operasional Box & Motor Kurir', cat: 'KENDARAAN', cost: 24500000, life: 84 },
];
const dummyFixedAssets = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const tpl = pick(ASSET_TYPES, idx);
  return {
    id: `fa-${pad3(i)}`,
    name: `${tpl.name} — Unit #${pad3(i)}`,
    category: tpl.cat,
    acquisitionDate: offsetDate('2025-01-15', (i * 5) % 450),
    acquisitionCost: tpl.cost,
    usefulLifeMonths: tpl.life,
    salvageValue: Math.round(tpl.cost * 0.15),
  };
});

const dummyVendorPayables = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const amt = 1500000 + (i % 12) * 850000;
  const status = pick(['UNPAID', 'PARTIAL', 'PAID'], i);
  const paid = status === 'PAID' ? amt : status === 'PARTIAL' ? Math.round(amt * 0.4) : 0;
  const dt = offsetDate(TODAY, -(i % 25));
  return {
    id: `vp-${pad3(i)}`,
    vendorName: pick(SUPPLIERS, i),
    category: pick(['Bahan Baku Kain', 'Aksesoris & Zipper', 'Maklon Bordir', 'Maklon Sablon', 'Maklon CMT Jahit'], i),
    invoiceNumber: `INV-SUP-202612-${pad3(i)}`,
    date: dt,
    dueDate: offsetDate(dt, 14),
    amount: amt,
    paidAmount: paid,
    status,
    notes: `Tagihan tempo 14 hari pembelian batch #${pad3(i)}`,
  };
});

// ============================================================================
// 8. CUSTOMERS (100), RESELLERS (100), MEMBERS (100), PRICE PROPOSALS (100)
// ============================================================================
const dummyCustomers = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const loc = pick(CITIES, idx);
  return {
    id: `cust-${pad3(i)}`,
    name: fullNameOf(i + 20),
    phone: `0813${String(20000000 + i * 6131).slice(0, 8)}`,
    organization: `${pick(ORGANIZATIONS, idx)} #${pad2((i % 20) + 1)}`,
    address: `${loc.addr} ${15 + i}, ${loc.city}`,
    notes: i % 3 === 0 ? 'Buyer B2B VIP — repeat order bulanan' : 'Klien potensial seragam & modest wear',
    createdAt: `${offsetDate(TODAY, -(i % 90))}T08:00:00.000Z`,
  };
});

const dummyResellerApplications = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const loc = pick(CITIES, idx);
  const name = fullNameOf(i + 30);
  const status = pick(['APPROVED', 'APPROVED', 'PENDING', 'REJECTED'], i);
  const lat = Number((loc.lat + ((i % 7) - 3) * 0.012).toFixed(4));
  const lng = Number((loc.lng + ((i % 9) - 4) * 0.012).toFixed(4));
  return {
    id: `res-${pad3(i)}`,
    fullName: name,
    phone: `0857${String(10000000 + i * 4933).slice(0, 8)}`,
    instagram: `@mitra_alhijaz_${pad3(i)}`,
    email: `reseller${pad3(i)}@alhijaz-partner.id`,
    address: `${loc.addr} ${5 + i}, ${loc.city}, ${loc.prov}`,
    ktpNumber: `327302150592${pad3(i)}1`.slice(0, 16),
    salesExperience: `${1 + (i % 5)} tahun jualan busana muslim & seragam`,
    reason: 'Ingin menjadi mitra resmi pabrik Al Hijaz Garment di wilayah domisili',
    salesOption: pick(['KOMISI', 'HARGA_LEPAS', 'KEDUANYA'], i),
    status,
    username: `reseller_${pad3(i)}`,
    password: 'reseller2026',
    storeName: `Galeri ${name.split(' ')[0]} Modest #${pad2(i % 99)}`,
    tier: pick(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'], i),
    bankName: pick(['BCA', 'Mandiri', 'BRI', 'BSI'], i),
    bankAccountNumber: `522019${String(2000 + i)}`,
    bankAccountHolder: name,
    appliedAt: `${offsetDate(TODAY, -(i % 60))}T09:00:00.000Z`,
    approvedAt: status === 'APPROVED' ? `${offsetDate(TODAY, -(i % 55))}T11:00:00.000Z` : undefined,
    applicantCategory: pick(['BISNIS', 'KOMUNITAS', 'MAHASISWA', 'UMUM'], i),
    targetMarket: `Komunitas & Butik ${loc.city}`,
    estimatedVolume: `${50 + (i % 6) * 50} pcs / bulan`,
    latitude: lat,
    longitude: lng,
    coordinatesFormatted: `${lat}, ${lng}`,
    isOfficialPartner: status === 'APPROVED',
    partnerCode: status === 'APPROVED' ? `AHG-MITRA-${pad3(i)}` : undefined,
    cityName: loc.city,
    provinceName: loc.prov,
  };
});

const dummyMemberApplications = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const status = pick(['APPROVED', 'APPROVED', 'PENDING', 'REJECTED'], i);
  return {
    id: `mem-${pad3(i)}`,
    fullName: fullNameOf(i + 40),
    phone: `0821${String(10000000 + i * 3571).slice(0, 8)}`,
    hasOrderedBefore: `Ya, ${1 + (i % 6)} kali`,
    orderValueHistory: `Rp ${(15 + (i % 20) * 5).toLocaleString('id-ID')}.000.000`,
    email: `member${pad3(i)}@alhijaz-vip.id`,
    organization: pick(ORGANIZATIONS, i),
    reason: 'Mengikuti program loyalitas & akses prioritas antrean produksi Al Hijaz',
    status,
    memberCardNumber: status === 'APPROVED' ? `AHG-VIP-2026-${pad3(i)}` : undefined,
    appliedAt: `${offsetDate(TODAY, -(i % 60))}T08:30:00.000Z`,
    approvedAt: status === 'APPROVED' ? `${offsetDate(TODAY, -(i % 50))}T14:00:00.000Z` : undefined,
  };
});

const dummyResellerPriceProposals = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const res = dummyResellerApplications[idx];
  const cost = 95000 + (i % 8) * 10000;
  const target = cost - 8000;
  const status = pick(['PENDING', 'APPROVED', 'COUNTER_OFFER', 'REJECTED'], i);
  return {
    id: `PROP-202612-${pad3(i)}`,
    resellerId: res.id,
    resellerName: res.fullName,
    resellerStoreName: res.storeName,
    resellerPhone: res.phone,
    productName: pick(PRODUCTS, i),
    fabricName: pick(FABRICS, i),
    sleeveType: i % 4 === 0 ? 'SHORT' : 'LONG',
    applicationName: pick(APPLICATIONS, i),
    qty: 100 + (i % 10) * 50,
    clientTargetBudgetPerPcs: target,
    currentResellerCostPerPcs: cost,
    projectCategory: pick(['KAMPUS_SEKOLAH', 'KOMUNITAS', 'INSTANSI_PEMERINTAH', 'PERUSAHAAN', 'EVENT'], i),
    clientName: pick(ORGANIZATIONS, i + 3),
    notes: `Permohonan harga khusus proyek tender #${pad3(i)}`,
    status,
    adminOfferPricePerPcs: status === 'APPROVED' ? target : status === 'COUNTER_OFFER' ? target + 3000 : undefined,
    adminNotes: status !== 'PENDING' ? 'Evaluasi margin HPP & rekomendasi bahan selesai.' : undefined,
    createdAt: `${offsetDate(TODAY, -(i % 25))}T09:00:00.000Z`,
    updatedAt: NOW_ISO,
  };
});

// ============================================================================
// 9. CHAT (100), HT TRANSMISSIONS (100), PASSWORD REQUESTS (100)
// ============================================================================
const CHANNELS = ['all', 'production', 'marketing_design', 'finance_hrd'];
const dummyChatMessages = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const emp = officialEmployees[idx % 20];
  const ord = dummyOrders[idx % dummyOrders.length];
  return {
    id: `chat-${pad3(i)}`,
    channel: pick(CHANNELS, idx),
    senderRole: emp.division,
    senderName: emp.fullName,
    text: `Update progres #${pad3(i)}: ${ord.spkNumber} (${ord.productType}) berjalan sesuai jadwal di divisi ${emp.division}.`,
    spkMention: ord.spkNumber,
    timestamp: `${pad2(8 + (i % 9))}:${pad2((i * 5) % 60)}`,
    createdAt: NOW_MS - (TARGET_COUNT - i) * 600000,
  };
});

const dummyHtTransmissions = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const emp = officialEmployees[idx % 20];
  const ord = dummyOrders[idx % dummyOrders.length];
  return {
    id: `ht-${pad3(i)}`,
    senderRole: emp.division,
    senderName: emp.fullName,
    channelId: i % 2 === 0 ? 'ch-workshop' : 'ch-logistics',
    channelName: i % 2 === 0 ? 'Channel 1 — Workshop Produksi' : 'Channel 2 — Gudang & Shipping',
    timestamp: `${pad2(8 + (i % 9))}:${pad2((i * 7) % 60)}`,
    durationSeconds: 4 + (i % 10),
    transcriptText: `Monitor tim ${emp.division}, status ${ord.spkNumber} siap lanjut ke meja berikutnya.`,
    createdAt: NOW_MS - (TARGET_COUNT - i) * 900000,
  };
});

const dummyPasswordRequests = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const emp = officialEmployees[idx % officialEmployees.length];
  const resolved = i > 15;
  return {
    id: `pwr-${pad3(i)}`,
    employeeId: emp.id,
    employeeName: emp.fullName,
    division: emp.division,
    username: emp.username,
    requestedAt: NOW_MS - i * 3600000,
    status: resolved ? 'RESOLVED' : 'PENDING',
    resolvedAt: resolved ? NOW_MS - (i - 1) * 3600000 : undefined,
    message: `Permintaan reset password login ERP #${pad3(i)}`,
  };
});

// ============================================================================
// 10. CONTENT PLANNER (100), FIELD GPS (100), MARKETING LEADS (100), SPONSORSHIP (100)
// ============================================================================
const PLATFORMS = ['tiktok', 'reels', 'shorts', 'instagram_feed', 'story'];
const PILLARS = ['behind_the_scenes', 'edukasi_kain', 'testimoni_unboxing', 'promo_diskon', 'tips_desain'];
const CONTENT_STATUSES = ['ide', 'scripting', 'shooting', 'editing', 'terjadwal', 'tayang'];

const dummyContentPlannerItems = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const status = pick(CONTENT_STATUSES, idx);
  const prod = pick(PRODUCTS, idx);
  return {
    id: `cnt-${pad3(i)}`,
    title: `Konten #${pad3(i)} — Proses Produksi & Kualitas ${prod} Al Hijaz`,
    platform: pick(PLATFORMS, idx),
    pillar: pick(PILLARS, idx),
    hook: `Rahasia produksi ${prod} kualitas ekspor dengan HPP hemat hingga 20%!`,
    conceptScript: `Scene 1: Hook visual workshop. Scene 2: Detail kain ${pick(FABRICS, idx)}. Scene 3: CTA konsultasi CMT/FOB.`,
    scheduledDate: offsetDate(TODAY, (i % 30) - 15),
    status,
    contentUrl: status === 'tayang' ? `https://www.instagram.com/reel/alhijaz-${pad3(i)}` : undefined,
    creatorName: 'Nadia Putri (Content Creator)',
    targetAudience: 'Brand Owner Busana Muslim & Reseller',
    hashtags: '#alhijazgarment #pabrikgarment #konveksibandung #busanamuslim',
    callToAction: 'Klik link bio untuk konsultasi produksi sekarang!',
    metrics: status === 'tayang'
      ? { views: 8500 + (i % 20) * 2400, likes: 520 + (i % 15) * 180, comments: 24 + (i % 12) * 9, shares: 45 + (i % 10) * 18, saves: 110 + (i % 14) * 32, leadsWa: 8 + (i % 15) * 2 }
      : undefined,
    ownerRating: status === 'tayang' ? 4 + (i % 2) : undefined,
    ownerNotes: status === 'tayang' ? 'Performa engagement dan konversi WA sangat baik.' : undefined,
    createdAt: `${offsetDate(TODAY, -(i % 28))}T08:00:00.000Z`,
  };
});

const dummyFieldLocations = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const emp = officialEmployees[idx];
  const inside = idx % 3 !== 0;
  const lat = inside ? -6.9147 : Number((-6.9147 + ((i % 7) - 3) * 0.015).toFixed(4));
  const lng = inside ? 107.6098 : Number((107.6098 + ((i % 9) - 4) * 0.018).toFixed(4));
  return {
    id: `loc-${emp.id}`,
    employeeId: emp.id,
    employeeName: emp.fullName,
    division: emp.division,
    position: emp.position,
    latitude: lat,
    longitude: lng,
    accuracy: 10 + (i % 15),
    addressApprox: inside ? 'Workshop Pusat AL HIJAZ GARMENT, Bandung' : `Area Operasional Lapangan #${pad2(i % 20)} Bandung`,
    activityLabel: inside ? `Bertugas di ${emp.position}` : pick(['Belanja Kain Cigondewah', 'Kunjungan Buyer B2B', 'Antar Paket Ekspedisi', 'QC Mitra Maklon'], i),
    timestamp: NOW_ISO,
    updatedAt: NOW_MS - idx * 60000,
    isInsideWorkshop: inside,
    hasLivePing: true,
  };
});

const JABAR_ZONES = ['BANDUNG_RAYA', 'BOGOR_DEPOK', 'BEKASI_KARAWANG', 'PRIANGAN_TIMUR', 'CIREBON_PANTURA'];
const EDU_TYPES = ['KAMPUS', 'SMA_SMK', 'SMP', 'SD', 'INSTANSI_PERUSAHAAN', 'KOMUNITAS'];
const LEAD_STATUSES = ['BELUM_DIKUNJUNGI', 'TERHUBUNG_PIC', 'SAMPEL_TERKIRIM', 'PENAWARAN_HARGA', 'CLOSING_SPK'];

const dummyMarketingLeads = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const loc = pick(CITIES, idx % 9); // West Java cities
  const type = pick(EDU_TYPES, idx);
  const name = `${type === 'KAMPUS' ? 'Universitas' : type === 'SMA_SMK' ? 'SMKN' : type === 'INSTANSI_PERUSAHAAN' ? 'PT' : 'Sekolah'} ${pick(ORGANIZATIONS, idx).split(' ').slice(0, 2).join(' ')} ${loc.city} #${pad2(i)}`;
  return {
    id: `JB-LEAD-${pad3(i)}`,
    name,
    type,
    address: `${loc.addr} ${10 + i}, ${loc.city}`,
    city: loc.city,
    regionZone: pick(JABAR_ZONES, idx),
    subZone: 'KOTA_BANDUNG',
    latitude: Number((loc.lat + ((i % 5) - 2) * 0.01).toFixed(4)),
    longitude: Number((loc.lng + ((i % 5) - 2) * 0.01).toFixed(4)),
    email: `humas${pad3(i)}@instansi-jabar.id`,
    instagram: `@lead_jabar_${pad3(i)}`,
    potentialProducts: `${pick(PRODUCTS, idx)}, ${pick(PRODUCTS, idx + 3)}`,
    estimatedQty: `${100 + (i % 6) * 100} - ${300 + (i % 6) * 100} Pcs`,
    contactPerson: fullNameOf(i + 50),
    contactPhone: `0812${String(30000000 + i * 2819).slice(0, 8)}`,
    status: pick(LEAD_STATUSES, idx),
    lastVisitedBy: 'Rizky Pratama (Marketing Executive)',
    lastVisitedAt: offsetDate(TODAY, -(i % 25)),
    notes: `Prospek canvassing zona ${pick(JABAR_ZONES, idx)} — potensi order rutin.`,
  };
});

const dummySponsorshipProposals = Array.from({ length: TARGET_COUNT }, (_, idx) => {
  const i = idx + 1;
  const status = pick(['PENDING', 'REVIEWING', 'APPROVED', 'CONVERTED', 'REJECTED'], idx);
  const loc = pick(CITIES, idx);
  return {
    id: `SPN-202612-${pad3(i)}`,
    createdAt: `${offsetDate(TODAY, -(i % 27))}T09:00:00.000Z`,
    picName: fullNameOf(i + 60),
    picWhatsapp: `0852${String(10000000 + i * 4127).slice(0, 8)}`,
    institution: `${pick(ORGANIZATIONS, idx)} (${loc.city})`,
    eventName: `${pick(['Islamic Youth Festival', 'Hijrah Run 5K', 'Modest Fashion Expo', 'Seminar Bisnis Syariah', 'Pensi & Bazaar Kreatif'], idx)} 2027 #${pad2(i)}`,
    eventDateLocation: `${offsetDate('2027-01-10', i % 60)} — ${loc.city}`,
    estimatedAudience: `${300 + (i % 8) * 200} Peserta`,
    sponsorshipType: pick(['Official Apparel Partner', 'Barter Kaos Panitia & Booth', 'Diskon Produksi 25%', 'Co-Sponsor Garment'], idx),
    planPanitia: `Ya, ${40 + (i % 8) * 15} Pcs (Kaos / PDH / Jersey)`,
    planMerchandise: `Ya, ${100 + (i % 6) * 50} Pcs (Totebag / Lanyard)`,
    proposalLink: `https://drive.google.com/file/d/alhijaz-spn-${pad3(i)}`,
    benefitNotes: 'Logo di backdrop utama, booth pameran, dan publikasi Instagram.',
    status,
    meetingType: pick(['OFFLINE', 'ONLINE', 'TBD'], idx),
    meetingDate: `${offsetDate(TODAY, (i % 10) + 1)} 14:00 WIB`,
    approvalNotes: status === 'APPROVED' || status === 'CONVERTED' ? 'Disetujui manajemen untuk kemitraan branding.' : undefined,
    handledBy: 'Owner Al Hijaz (Pimpinan)',
  };
});

// ============================================================================
// 11. GARMENT SOP DATA — 100 records for EVERY sub-collection!
// ============================================================================
const sopOrders = [];
const sopSamples = [];
const sopActivities = [];
const sopPraCuttings = [];
const sopHourlyLogs = [];
const sopQcPermaks = [];
const sopFinishingPackings = [];
const sopBuyerProfiles = [];
const sopBrandMasters = [];
const sopSupplierProfiles = [];
const sopArMonitoringItems = [];
const sopQuotationItems = [];
const sopTechnicalHppSheets = [];
const sopCommercialFixOrders = {};

for (let i = 1; i <= TARGET_COUNT; i++) {
  const isCmt = i % 2 === 1;
  const orderId = `sop-ord-${isCmt ? 'cmt' : 'brand'}-${pad3(i)}`;
  const code = `${isCmt ? 'CMT' : 'BRD'}-AHG-2026-${pad3(i)}`;
  const buyer = pick(ORGANIZATIONS, i);
  const prod = pick(PRODUCTS, i);
  const qty = 300 + (i % 10) * 100;
  const hpp = isCmt ? 14000 + (i % 5) * 1500 : 52000 + (i % 8) * 6000;
  const negoPrice = Math.round(hpp * 1.32);
  const dueDate = offsetDate(TODAY, (i % 30) - 5);
  const loc = pick(CITIES, i);
  const cat = pick(['Gamis', 'Jaket', 'Kemeja', 'One set', 'Celana'], i);

  sopOrders.push({
    id: orderId,
    code,
    buyerName: buyer,
    productName: `${prod} Series #${pad2(i)}`,
    orderCategory: i % 2 === 0 ? 'EXISTING' : 'NEW',
    businessModel: isCmt ? 'CMT' : 'BRAND',
    estimatedQty: qty,
    dueDate,
    estManPower: 10 + (i % 8),
    estTargetPerDay: 150 + (i % 5) * 30,
    hppPerPcs: hpp,
    minPricePerPcs: Math.round(hpp * 1.2),
    normalPricePerPcs: Math.round(hpp * 1.4),
    negotiatedPricePerPcs: negoPrice,
    status: pick(['APPROVED_TO_PPIC', 'APPROVED_TO_PPIC', 'OFFERED_TO_BUYER', 'WAITING_OWNER_HPP', 'DRAFT'], i),
    cmtAgreementNo: `PJK-${code}`,
    cmtNotes: `Order ${isCmt ? 'CMT' : 'Brand/FOB'} ${qty} pcs — ${buyer}`,
    buyerFabricReceived: i % 4 !== 0,
    buyerAccessoriesReceived: i % 5 !== 0,
    ppicScheduledDate: offsetDate(TODAY, -(i % 14)),
    createdAt: `${offsetDate(TODAY, -(i % 25))}T08:00:00.000Z`,
  });

  sopSamples.push({
    id: `smp-${pad3(i)}`,
    orderId,
    sampleCode: `SMP-${pad3(i)}-R${i % 3}`,
    patternNotes: `Pola ${prod} telah diverifikasi toleransi jahit 0.5cm.`,
    revisionCount: i % 3,
    salesStatus: pick(['ACC', 'ACC', 'PENDING', 'REVISI'], i),
    buyerStatus: pick(['ACC', 'PENDING', 'ACC', 'REVISI'], i),
    workingHoursPerDay: 8,
    targetOutputPerDay: 180 + (i % 5) * 20,
    selectedLineName: i % 2 === 0 ? 'Line A — Gamis & Dress' : 'Line B — Koko & Kemeja',
    spvProduksiNotes: 'Siap masuk line jahit sesuai line balancing.',
    spvLineBriefingDone: i % 3 !== 0,
    karuPanelPrepared: i % 3 !== 0,
    helperToolsPrepared: i % 3 !== 0,
  });

  sopActivities.push({
    id: `act-${pad3(i)}`,
    orderId,
    operationName: pick(['Pasang Kerah Shanghai', 'Pasang Resleting Busui', 'Obras Bahu & Samping', 'Pasang Lengan & Manset', 'Kelim Bawah Overdeck', 'Lubang & Pasang Kancing'], i),
    machineType: pick(['Jarum 1 (Single Needle)', 'Jarum 1 (Sepatu Sebelah)', 'Obras Benang 4', 'Kam / Overdeck', 'Lubang & Pasang Kancing'], i),
    observedSeconds: 75 + (i % 12) * 12,
    assignedOperator: fullNameOf(i),
  });

  sopPraCuttings.push({
    id: `pracut-${pad3(i)}`,
    orderId,
    panelListText: 'Badan Depan (2), Badan Belakang (1), Lengan (2), Kerah (2), Manset (4)',
    colorVariants: pick(COLORS, i),
    sizePackSpec: 'S, M, L, XL, XXL',
    patternSpreadChecked: true,
    shortageSeverity: i % 10 === 0 ? 'MINOR_INTERNAL' : 'LENGKAP',
    shortageResolution: 'Seluruh panel terverifikasi lengkap di meja cutting.',
    fabricColorQtyMatch: true,
    markerPrintedAndComplete: true,
    rollShadeSeparated: true,
    bundleCount: 12 + (i % 18),
    cuttingOutputQty: qty,
    cuttingRecapNotes: 'Anti-shading lot terpisah per rol kain.',
    bundleNumberingVerified: true,
    loadingShortageReported: '',
    accessoriesSeparatedBySize: true,
    accessoriesRackLocation: `Rak Loading ${pick(['A1', 'A2', 'B1', 'B2', 'C1'], i)}`,
    licinPanelQty: qty,
  });

  sopHourlyLogs.push({
    id: `hl-${pad3(i)}`,
    orderId,
    date: i <= 20 ? TODAY : offsetDate(TODAY, -(i % 7)),
    hourSlot: pick(['08:00 - 09:00', '09:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00', '13:00 - 14:00', '14:00 - 15:00', '15:00 - 16:00'], i),
    lineName: i % 2 === 0 ? 'Line A — Gamis & Dress' : 'Line B — Koko & Kemeja',
    processName: pick(['Pasang Lengan & Manset', 'Pasang Kerah', 'Obras Samping', 'Pasang Resleting', 'Kelim Bawah'], i),
    operatorName: fullNameOf(i),
    targetQty: 25 + (i % 3) * 5,
    actualQty: 22 + (i % 12),
    issueNote: i % 5 === 0 ? 'Ganti benang warna butuh 5 menit' : '',
    coachingAction: i % 5 === 0 ? 'Helper siapkan spool cadangan' : 'Target tercapai stabil',
    operatorReplaced: false,
    escalationTarget: i % 8 === 0 ? 'MEKANIK' : i % 5 === 0 ? 'HELPER' : 'NONE',
    escalationResolved: true,
  });

  sopQcPermaks.push({
    id: `qcp-${pad3(i)}`,
    orderId,
    date: i <= 20 ? TODAY : offsetDate(TODAY, -(i % 10)),
    lineName: i % 2 === 0 ? 'Line A' : 'Line B',
    processName: pick(['Pasang Resleting', 'Pasang Kerah', 'Jahit Manset', 'Obras Ketiak', 'Kelim Bawah'], i),
    operatorName: fullNameOf(i % 25),
    defectType: pick(['Jahitan meleset 2mm', 'Benang kendor', 'Gelombang kain di sambungan', 'Kancing kurang kencang'], i),
    reworkQty: 1 + (i % 5),
    karuTrained: true,
    reworkPassed: i % 6 !== 0,
    notes: 'Rework terkontrol oleh QC In-Line',
  });

  sopFinishingPackings.push({
    id: `fp-${pad3(i)}`,
    orderId,
    businessModel: isCmt ? 'CMT' : 'BRAND',
    accessoriesQty: qty,
    buangBenangQty: Math.round(qty * 0.96),
    setrikaQty: Math.round(qty * 0.92),
    lipatPlastikQty: Math.round(qty * 0.9),
    brandPoBarcode: isCmt ? '' : `PO-DIST-202612-${pad3(i)}`,
    distributorName: isCmt ? '' : `Distributor Al Hijaz ${loc.city}`,
    rackLocation: `Rak ${isCmt ? 'CMT' : 'BRD'}-${pad2((i % 20) + 1)}`,
    sackCode: isCmt ? `KRG-CMT-${pad3(i)}` : '',
    sackBuyerOrDistributor: buyer,
    sackSizeBreakdown: 'S:20%, M:30%, L:30%, XL:20%',
    sackColor: pick(COLORS, i),
    sackTotalQty: Math.round(qty * 0.9),
    readyForShipment: i % 3 !== 0,
  });

  const buyerId = `byr-${pad3(i)}`;
  sopBuyerProfiles.push({
    id: buyerId,
    uniqueCode: `BYR-AHG-${pad3(i)}`,
    ownerName: `${fullNameOf(i + 10)} (${buyer})`,
    ownerPhone: `0812-${String(1000 + i)}-${String(5000 + i)}`,
    picProduksiName: `PIC ${fullNameOf(i + 15)}`,
    picProduksiPhone: `0813-${String(2000 + i)}-${String(6000 + i)}`,
    brands: [`Brand ${buyer.split(' ')[1] || 'AlHijaz'} #${pad2(i)}`],
    paymentSystem: pick(['COD', 'SETIAP_SABTU', 'TEMPO_14_HARI', 'CUSTOM'], i),
    paymentNote: 'Sesuai kesepakatan pembayaran PO komersial',
    address: `${loc.addr} ${10 + i}, ${loc.city}`,
    mapLat: String(loc.lat),
    mapLng: String(loc.lng),
    mapLink: `https://maps.google.com/?q=${loc.lat},${loc.lng}`,
    orderCategories: [cat],
    isPriority: i % 4 === 0,
    lastOrderDate: offsetDate(TODAY, -(i % 30)),
    orderHistory: [
      { id: `hist-${pad3(i)}`, codePo: code, articleName: prod, photoUrl: '', pricePerPcs: negoPrice, qty, totalInvoice: qty * negoPrice, date: offsetDate(TODAY, -(i % 20)) },
    ],
    updatedAt: NOW_ISO,
  });

  sopBrandMasters.push({
    id: `brd-${pad3(i)}`,
    brandCode: `BRD-AHG-${pad3(i)}`,
    brandName: `${pick(['Syariah', 'Nusantara', 'Khadijah', 'Azzahra', 'Madinah', 'Rayya', 'Qonita', 'El-Zahara'], i)} Modest #${pad2(i)}`,
    buyerId,
    buyerName: buyer,
    category: cat,
    country: i % 5 === 0 ? 'Malaysia & Indonesia' : 'Indonesia',
    socialMedia: `@brand_modest_${pad3(i)}`,
    status: i % 15 === 0 ? 'INACTIVE' : 'ACTIVE',
    startDate: offsetDate('2025-01-01', (i * 7) % 600),
    notes: `Brand partner kategori ${cat}`,
    updatedAt: NOW_ISO,
  });

  sopSupplierProfiles.push({
    id: `sup-ahg-${pad3(i)}`,
    uniqueCode: `SUP-AHG-${pad3(i)}`,
    storeName: `${pick(SUPPLIERS, i)} Cabang #${pad2((i % 15) + 1)}`,
    ownerName: fullNameOf(i + 25),
    phone: `0811-${String(2200 + i)}-${String(4400 + i)}`,
    address: `${loc.addr} ${30 + i}, ${loc.city}`,
    suppliedProducts: [
      { id: `sp-${pad3(i)}-1`, productName: pick(FABRICS, i), photoUrl: '', pricePerPcs: 24000 + (i % 8) * 2000, unit: 'Yard' },
      { id: `sp-${pad3(i)}-2`, productName: 'Benang & Resleting YKK', photoUrl: '', pricePerPcs: 4500, unit: 'Pcs' },
    ],
    updatedAt: NOW_ISO,
  });

  const invTotal = qty * negoPrice;
  const arPaid = i % 4 === 0 ? invTotal : i % 3 === 0 ? 0 : Math.round(invTotal * 0.5);
  sopArMonitoringItems.push({
    id: `ar-${pad3(i)}`,
    codePo: code,
    buyerName: buyer,
    brandName: sopBrandMasters[i - 1].brandName,
    invoiceNumber: `INV/AHG/2026/12-${pad3(i)}`,
    totalInvoice: invTotal,
    paidDp: arPaid,
    dueDate: offsetDate(TODAY, (i % 25) - 8),
    collectionTargetDate: offsetDate(TODAY, (i % 20) - 5),
    notes: arPaid >= invTotal ? 'Lunas 100%' : 'Monitoring penagihan termin',
    updatedAt: NOW_ISO,
  });

  sopQuotationItems.push({
    id: `quo-${pad3(i)}`,
    quotationNo: `QUO/AHG/2026/12-${pad3(i)}`,
    orderNature: i % 2 === 0 ? 'REPEAT' : 'NEW',
    ownerApprovalStatus: pick(['WAITING_OWNER', 'APPROVED_OWNER', 'REVISE_PRICE_OWNER', 'DRAFT'], i),
    revisionNo: i % 3,
    validUntil: offsetDate(TODAY, 14),
    businessModel: isCmt ? 'CMT' : 'FOB',
    fabricInHouseDate: offsetDate(TODAY, 3),
    estHppPerPcs: hpp,
    minPricePerPcs: Math.round(hpp * 1.2),
    buyerName: buyer,
    buyerPhone: `0812-${String(8000 + i)}-${String(1000 + i)}`,
    buyerAddress: `${loc.addr} ${20 + i}, ${loc.city}`,
    brandName: sopBrandMasters[i - 1].brandName,
    articleName: `${prod} Art-${pad3(i)}`,
    category: cat,
    estimatedQty: qty,
    sizeBreakdown: { S: Math.round(qty * 0.15), M: Math.round(qty * 0.3), L: Math.round(qty * 0.3), XL: Math.round(qty * 0.15), XXL: Math.round(qty * 0.1) },
    extraArticles: [],
    colorBreakdown: pick(COLORS, i),
    bookingLine: i % 2 === 0 ? 'Line 1' : 'Line 2',
    unitPrice: negoPrice,
    estTurunJob: offsetDate(TODAY, 5),
    targetDeliveryDate: offsetDate(TODAY, 22),
    buyerApproval: pick(['PENDING', 'APPROVED', 'REVISION', 'REJECTED'], i),
    photoUrl: '',
    detailPhotos: [],
    notes: `Quotation penawaran produksi #${pad3(i)}`,
    updatedAt: NOW_ISO,
  });

  sopTechnicalHppSheets.push({
    id: `hpp-${orderId}`,
    orderId,
    sheetCode: `HPP-${code}`,
    articleName: `${prod} Series #${pad2(i)}`,
    buyerName: buyer,
    estQty: qty,
    targetMarginPercent: 25 + (i % 10),
    status: i % 2 === 0 ? 'FINAL_COSTING' : 'DRAFT_PENAWARAN',
    notes: `Analisa teknis HPP #${pad3(i)}`,
    updatedAt: NOW_ISO,
    items: [
      { id: `hi-${pad3(i)}-1`, category: 'BAHAN_BAKU', itemName: pick(FABRICS, i), consumptionPerPcs: isCmt ? 0 : 1.75, unit: 'Yard', unitPrice: isCmt ? 0 : 26000, wastePercent: 3, notes: isCmt ? 'CMT Buyer' : 'FOB Garment' },
      { id: `hi-${pad3(i)}-2`, category: 'AKSESORIS', itemName: 'Benang, Label & Packing', consumptionPerPcs: 1, unit: 'Set', unitPrice: 2200, wastePercent: 2, notes: '' },
      { id: `hi-${pad3(i)}-3`, category: 'JASA_CMT', itemName: 'Cutting + Sewing Line', consumptionPerPcs: 1, unit: 'Pcs', unitPrice: 10500, wastePercent: 0, notes: '' },
      { id: `hi-${pad3(i)}-4`, category: 'FINISHING_PACKING', itemName: 'Steam & Packing', consumptionPerPcs: 1, unit: 'Pcs', unitPrice: 1800, wastePercent: 0, notes: '' },
    ],
  });

  sopCommercialFixOrders[orderId] = {
    orderId,
    updatedAt: NOW_ISO,
    offerStatus: pick(['PENAWARAN_FIX', 'REVISI_NEGOSIASI', 'DRAFT_PENAWARAN'], i),
    offerRevisionNo: i % 3,
    offerRevisionNote: `Fix order ${code}`,
    productDetailPhotos: [],
    conditionalHandlingPoints: [
      { id: `chp-${pad3(i)}-1`, label: 'Kain Utama', handler: isCmt ? 'Buyer' : 'Garment', note: '' },
    ],
    quotationRefNo: `QUO/AHG/2026/12-${pad3(i)}`,
    buyerCode: `BYR-AHG-${pad3(i)}`,
    buyerPhone: `0812-${String(8000 + i)}-${String(1000 + i)}`,
    brandName: sopBrandMasters[i - 1].brandName,
    salesName: 'Rizky Pratama',
    codePo: code,
    internalPoNumber: `PO-INT-202612-${pad3(i)}`,
    customerPoNumber: `CUST-PO-${pad3(i)}`,
    poDate: offsetDate(TODAY, -(i % 20)),
    receivedDate: offsetDate(TODAY, -(i % 20)),
    paymentTerms: 'DP_50',
    incoterm: isCmt ? 'CMT' : 'FOB',
    priority: pick(['NORMAL', 'HIGH', 'URGENT'], i),
    gender: i % 3 === 0 ? 'Men' : 'Women',
    season: 'Ramadhan 2027',
    year: '2026',
    typeOrder: i % 2 === 0 ? 'Repeat' : 'New',
    category: cat,
    datelineMassalOrSample: dueDate,
    priceCmtOrSample: negoPrice,
    taxPercent: 0,
    additionalCost: 0,
    colorSizeMatrix: [
      { id: `csm-${pad3(i)}-1`, colorName: pick(COLORS, i), S: Math.round(qty * 0.15), M: Math.round(qty * 0.3), L: Math.round(qty * 0.3), XL: Math.round(qty * 0.15), XXL: Math.round(qty * 0.1) },
    ],
    targetQty: { S: Math.round(qty * 0.15), M: Math.round(qty * 0.3), L: Math.round(qty * 0.3), XL: Math.round(qty * 0.15), XXL: Math.round(qty * 0.1), allSize: 0 },
    dpAmount: Math.round(invTotal * 0.5),
    dpPaidDate: offsetDate(TODAY, -(i % 15)),
    dpStatus: pick(['DP_MASUK', 'LUNAS', 'BELUM'], i),
    fabricStatus: pick(['LENGKAP', 'PARSIAL', 'BELUM_MASUK'], i),
    fabricInDate: offsetDate(TODAY, -(i % 12)),
    specGuideText: 'Jahitan 12 SPI standar butik, finishing steam rapi.',
    sketchImageUrl: '',
    sketchPins: [],
    accessories: [
      { id: `fa-${pad3(i)}-1`, name: 'Resleting YKK & Kancing', qtyPerPcs: '1 set', handler: isCmt ? 'Buyer' : 'Garment', note: '', photoUrl: '' },
    ],
    criticalAttachments: [],
    processes: ['Full CMT', 'Cutting', 'Sewing', 'Buang Benang', 'Ironing', 'Packing'],
  };
}

const dummyGarmentSopData = {
  orders: sopOrders,
  samples: sopSamples,
  activities: sopActivities,
  praCuttingChecks: sopPraCuttings,
  hourlyLogs: sopHourlyLogs,
  qcPermaks: sopQcPermaks,
  finishingPackings: sopFinishingPackings,
  buyerProfiles: sopBuyerProfiles,
  brandMasters: sopBrandMasters,
  supplierProfiles: sopSupplierProfiles,
  arMonitoringItems: sopArMonitoringItems,
  quotationItems: sopQuotationItems,
  technicalHppSheets: sopTechnicalHppSheets,
  commercialFixOrders: sopCommercialFixOrders,
  updatedAt: NOW_ISO,
};

// ============================================================================
// 12. OPERATIONS DATA — 100 Bookings, 100 Budgets, 100 Accessories, 100 POs
// ============================================================================
const dummyOperationsData = {
  bookings: Array.from({ length: TARGET_COUNT }, (_, idx) => {
    const i = idx + 1;
    return {
      id: `bk-${pad3(i)}`,
      bookingCode: `BKG-202612-${pad3(i)}`,
      clientName: pick(ORGANIZATIONS, idx),
      productName: `${pick(PRODUCTS, idx)} Batch #${pad2(i)}`,
      qtyPcs: 100 + (i % 10) * 50,
      targetLine: i % 2 === 0 ? 'Line 1' : 'Line 2',
      bookingDate: offsetDate(TODAY, -(i % 20)),
      targetDelivery: offsetDate(TODAY, 5 + (i % 25)),
      status: pick(['Confirmed', 'Pending DP', 'Converted to SPK'], idx),
      notes: `Booking slot line produksi #${pad3(i)}`,
    };
  }),
  budgets: Array.from({ length: TARGET_COUNT }, (_, idx) => {
    const i = idx + 1;
    const ord = dummyOrders[idx];
    const fb = Math.round(ord.totalPrice * 0.34);
    const ab = Math.round(ord.totalPrice * 0.06);
    const cb = Math.round(ord.totalPrice * 0.22);
    const ob = Math.round(ord.totalPrice * 0.05);
    const totalB = fb + ab + cb + ob;
    const over = i % 7 === 0;
    return {
      id: `bdg-${pad3(i)}`,
      spkNumber: ord.spkNumber,
      clientName: ord.organization,
      fabricBudget: fb,
      accessoriesBudget: ab,
      cmtBudget: cb,
      overheadBudget: ob,
      actualSpent: over ? Math.round(totalB * 1.07) : Math.round(totalB * 0.92),
      status: over ? 'Over Budget' : i % 2 === 0 ? 'On Budget' : 'Approved',
    };
  }),
  units: (existingDb.operationsData && Array.isArray(existingDb.operationsData.units) && existingDb.operationsData.units.length > 0)
    ? existingDb.operationsData.units
    : [
        { id: 'u-1', code: 'YRD', name: 'Yard', category: 'Kain & Bahan', conversionNote: '1 Yard = 0.9144 Meter', isActive: true },
        { id: 'u-2', code: 'MTR', name: 'Meter', category: 'Kain & Bahan', conversionNote: 'Satuan panjang kain standar', isActive: true },
        { id: 'u-3', code: 'KG', name: 'Kilogram', category: 'Kain & Bahan', conversionNote: 'Satuan berat kain rajut/kaos', isActive: true },
        { id: 'u-4', code: 'ROLL', name: 'Roll / Gulung', category: 'Kain & Bahan', conversionNote: '1 Roll ± 50 - 100 Yard', isActive: true },
        { id: 'u-5', code: 'PCS', name: 'Pieces (Pcs)', category: 'Produksi', conversionNote: 'Satuan satuan baju/komponen', isActive: true },
        { id: 'u-6', code: 'GRS', name: 'Gross', category: 'Aksesoris & Packing', conversionNote: '1 Gross = 144 Pcs (Kancing)', isActive: true },
        { id: 'u-7', code: 'CONE', name: 'Cone', category: 'Aksesoris & Packing', conversionNote: 'Benang jahit 3000 - 5000 yard', isActive: true },
        { id: 'u-8', code: 'PACK', name: 'Pack / Bungkus', category: 'Aksesoris & Packing', conversionNote: '1 Pack = 100 Lbr Polybag/Hangtag', isActive: true },
      ],
  accessories: Array.from({ length: TARGET_COUNT }, (_, idx) => {
    const i = idx + 1;
    const cat = pick(['Kancing', 'Resleting', 'Benang', 'Label & Hangtag', 'Packing', 'Karet & Pita'], idx);
    const minS = 15 + (i % 5) * 10;
    const low = i % 8 === 0;
    return {
      id: `acc-${pad3(i)}`,
      sku: `ACC-${cat.slice(0, 3).toUpperCase()}-${pad3(i)}`,
      name: `${cat} Garment Premium ${pick(COLORS, idx).split(' ')[0]} #${pad3(i)}`,
      category: cat,
      unit: pick(['GRS', 'PCS', 'CONE', 'PACK'], idx),
      stockQty: low ? Math.max(3, minS - 8) : minS + 30 + (i % 90),
      minStock: minS,
      unitPrice: 1200 + (i % 15) * 2500,
      supplier: pick(SUPPLIERS, idx),
    };
  }),
  accessoryOrders: Array.from({ length: TARGET_COUNT }, (_, idx) => {
    const i = idx + 1;
    const ord = dummyOrders[idx];
    const dt = offsetDate(TODAY, -(i % 20));
    return {
      id: `apo-${pad3(i)}`,
      poNumber: `PO-ACC-202612-${pad3(i)}`,
      spkNumber: ord.spkNumber,
      accessoryName: `${pick(['Kancing Mutiara', 'Resleting YKK 50cm', 'Benang Astra 5000Y', 'Label Woven', 'Polybag OPP'], idx)} #${pad3(i)}`,
      supplier: pick(SUPPLIERS, idx),
      qty: 10 + (i % 10) * 10,
      unit: pick(['GRS', 'PCS', 'CONE', 'PACK'], idx),
      unitPrice: 4500 + (i % 8) * 4000,
      orderDate: dt,
      etaDate: offsetDate(dt, 4),
      status: pick(['Ordered', 'Received', 'Draft'], idx),
    };
  }),
  updatedAt: NOW_ISO,
};

// ============================================================================
// 13. ENSURE PRODUCTION ALLOCATIONS & BORONGAN RECORDS >= 100
// ============================================================================
const existingAllocations = Array.isArray(existingDb.productionJobAllocations) ? [...existingDb.productionJobAllocations] : [];
while (existingAllocations.length < TARGET_COUNT) {
  const n = existingAllocations.length + 1;
  const ord = dummyOrders[n % dummyOrders.length];
  existingAllocations.push({
    id: `alloc-seed-${pad3(n)}`,
    orderId: ord.id,
    spkNumber: ord.spkNumber,
    workstationId: (existingDb.productionWorkstations && existingDb.productionWorkstations[n % existingDb.productionWorkstations.length]?.id) || 'dummy-ws-01',
    workstationName: pick(wsFallback, n),
    assignedQty: Math.round(ord.totalQty / 2),
    completedQty: Math.round(ord.totalQty / 3),
    status: n % 3 === 0 ? 'COMPLETED' : 'IN_PROGRESS',
    date: offsetDate(TODAY, -(n % 14)),
    updatedAt: NOW_MS,
  });
}

const existingBorongan = Array.isArray(existingDb.boronganWorkRecords) ? [...existingDb.boronganWorkRecords] : [];
while (existingBorongan.length < TARGET_COUNT) {
  const n = existingBorongan.length + 1;
  const ord = dummyOrders[n % dummyOrders.length];
  const emp = officialEmployees[n % officialEmployees.length];
  const qty = 15 + (n % 20);
  const rate = 12000 + (n % 5) * 2000;
  existingBorongan.push({
    id: `brg-seed-${pad3(n)}`,
    employeeId: emp.id,
    employeeName: emp.fullName,
    spkNumber: ord.spkNumber,
    modelName: ord.productType,
    qtyCompleted: qty,
    ratePerPcs: rate,
    totalPay: qty * rate,
    workDate: offsetDate(TODAY, -(n % 14)),
    saturdayCutoff: '2026-12-26',
    status: 'VERIFIED',
  });
}

// ============================================================================
// 14. MERGE & SAVE TO `.data/alhijaz_erp_database.json`
// ============================================================================
const nextDb = {
  ...existingDb,
  orders: dummyOrders,
  transactions: dummyTransactions,
  inventory: dummyInventory,
  employees: officialEmployees,
  officialEmployees,
  attendances: dummyAttendances,
  overtimeRequests: dummyOvertimeRequests,
  reimburseRequests: dummyReimburseRequests,
  kasbonRequests: dummyKasbonRequests,
  fixedAssets: dummyFixedAssets,
  vendorPayables: dummyVendorPayables,
  customers: dummyCustomers,
  resellerApplications: dummyResellerApplications,
  memberApplications: dummyMemberApplications,
  resellerPriceProposals: dummyResellerPriceProposals,
  chatMessages: dummyChatMessages,
  htTransmissions: dummyHtTransmissions,
  passwordRequests: dummyPasswordRequests,
  contentPlannerItems: dummyContentPlannerItems,
  fieldLocations: dummyFieldLocations,
  marketingLeads: dummyMarketingLeads,
  sponsorshipProposals: dummySponsorshipProposals,
  productionJobAllocations: existingAllocations,
  boronganWorkRecords: existingBorongan,
  garmentSopData: dummyGarmentSopData,
  operationsData: dummyOperationsData,
  deletedOrderIds: [],
  deletedTransactionIds: [],
  version: Date.now(),
};

if (!Array.isArray(nextDb.catalogProductTypes)) delete nextDb.catalogProductTypes;
if (!Array.isArray(nextDb.catalogFabricOptions)) delete nextDb.catalogFabricOptions;

fs.writeFileSync(DB_FILE, JSON.stringify(nextDb, null, 2), 'utf-8');

// ============================================================================
// 15. SEED WEB ANALYTICS — 200 Visits
// ============================================================================
const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const SOURCES = ['instagram', 'tiktok', 'google', 'whatsapp', 'direct', 'facebook'];
const DEVICES = ['mobile', 'mobile', 'mobile', 'desktop', 'tablet'];
const PATHS = ['/', '/katalog', '/pesan', '/proyek', '/reseller', '/track', '/mitra'];

const visits = [];
for (let i = 0; i < 200; i++) {
  const daysAgo = i < 35 ? 0 : Math.floor((i - 35) / 7) + 1;
  const hour = 8 + ((i * 3) % 14);
  const minute = (i * 7) % 60;
  const d = new Date(`2026-12-28T${pad2(hour)}:${pad2(minute)}:00+07:00`);
  d.setDate(d.getDate() - daysAgo);
  const loc = pick(CITIES, i);
  visits.push({
    id: `vis-202612-${pad3(i + 1)}`,
    visitorId: `v-user-${(i % 75) + 1}`,
    timestamp: d.getTime(),
    isoString: d.toISOString(),
    path: PATHS[i % PATHS.length],
    pageTitle: 'AL HIJAZ GARMENT ERP',
    referrerSource: SOURCES[i % SOURCES.length],
    device: DEVICES[i % DEVICES.length],
    browser: i % 3 === 0 ? 'Safari' : 'Chrome',
    os: i % 3 === 0 ? 'iOS' : 'Android',
    city: loc.city,
    country: 'ID',
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    dateStr: d.toISOString().slice(0, 10),
    dayOfWeek: d.getDay(),
    dayName: DAY_NAMES[d.getDay()],
    hour,
    minute,
  });
}

fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(visits, null, 2), 'utf-8');

console.log('================================================================');
console.log('✅ SEED 100 DATA DUMMY AL HIJAZ GARMENT ERP BERHASIL 100%!');
console.log(`📦 Orders (SPK)             : ${dummyOrders.length}`);
console.log(`💰 Transactions (Kas)       : ${dummyTransactions.length}`);
console.log(`🧵 Inventory (Gudang)       : ${dummyInventory.length}`);
console.log(`👥 Employees                : ${officialEmployees.length}`);
console.log(`🕒 Attendances              : ${dummyAttendances.length}`);
console.log(`⏰ Overtime / Reimb / Kasbon: ${dummyOvertimeRequests.length} / ${dummyReimburseRequests.length} / ${dummyKasbonRequests.length}`);
console.log(`🏭 Fixed Assets / Payables  : ${dummyFixedAssets.length} / ${dummyVendorPayables.length}`);
console.log(`🤝 Customers / Resellers    : ${dummyCustomers.length} / ${dummyResellerApplications.length}`);
console.log(`🎫 Members / Proposals      : ${dummyMemberApplications.length} / ${dummyResellerPriceProposals.length}`);
console.log(`💬 Chat / HT / PassReq      : ${dummyChatMessages.length} / ${dummyHtTransmissions.length} / ${dummyPasswordRequests.length}`);
console.log(`📱 Content Planner          : ${dummyContentPlannerItems.length}`);
console.log(`📍 Field GPS / Leads        : ${dummyFieldLocations.length} / ${dummyMarketingLeads.length}`);
console.log(`🎯 Sponsorship Proposals    : ${dummySponsorshipProposals.length}`);
console.log(`📋 Garment SOP (each)       : ${sopOrders.length}`);
console.log(`🗂️  Operations (each)        : ${dummyOperationsData.bookings.length}`);
console.log(`📊 Web Analytics Visits     : ${visits.length}`);
console.log('================================================================');
