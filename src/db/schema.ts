import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// 1. PENGGUNA & HAK AKSES (7 ROLES)
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone'),
  role: text('role', {
    enum: ['owner', 'admin', 'marketing', 'desain', 'purchasing', 'shipping', 'produksi']
  }).notNull().default('produksi'),
  baseSalary: real('base_salary').default(2500000), // Gaji pokok bulanan
  dailyAllowance: real('daily_allowance').default(50000), // Uang kehadiran harian
  avatarUrl: text('avatar_url'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 2. DATABASE PELANGGAN
export const customers = sqliteTable('customers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  organization: text('organization'), // Brand / Komunitas / Instansi
  phone: text('phone').notNull(), // No. WhatsApp
  address: text('address'),
  instagram: text('instagram'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 3. PESANAN (ORDERS & SPK)
export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(),
  spkNumber: text('spk_number').notNull().unique(), // Contoh: SPK-202609-001
  quotationNumber: text('quotation_number').notNull(), // QTO-202609-001
  customerId: text('customer_id').notNull().references(() => customers.id),
  marketingId: text('marketing_id').references(() => users.id),
  
  // Spesifikasi Produk
  productType: text('product_type').notNull(), // Kaos Oblong, Polo, Kemeja PDH, Hoodie, dll
  fabricType: text('fabric_type').notNull(), // Cotton Combed 24s, Lacoste CVC, Drill, dll
  fabricColor: text('fabric_color').notNull(),
  sleeveType: text('sleeve_type', { enum: ['SHORT', 'LONG'] }).notNull().default('SHORT'),
  
  // Aplikasi Desain
  applicationType: text('application_type'), // Sablon DTF, Plastisol, Bordir Komputer, dll
  applicationNotes: text('application_notes'),
  
  // Finansial & Kalkulasi
  totalQty: integer('total_qty').notNull(),
  basePricePerPcs: real('base_price_per_pcs').notNull(),
  moqSurchargePerPcs: real('moq_surcharge_per_pcs').default(0), // +15.000 jika < 20 pcs
  sleeveSurchargeTotal: real('sleeve_surcharge_total').default(0), // +10.000 per pcs jika lengan panjang
  sizeSurchargeTotal: real('size_surcharge_total').default(0), // +5.000 setiap naik size di atas XL
  totalPrice: real('total_price').notNull(),
  dpAmount: real('dp_amount').default(0),
  remainingAmount: real('remaining_amount').notNull(),
  
  // Status Alur Kerja
  paymentStatus: text('payment_status', {
    enum: ['UNPAID', 'DP_PAID', 'PAID']
  }).notNull().default('UNPAID'),
  
  productionStatus: text('production_status', {
    enum: [
      'QUEUE',          // Antrean / Belum Mulai
      'CUTTING',        // Tahap Pemotongan Bahan
      'APPLICATION',    // Tahap Sablon / Bordir
      'SEWING',         // Tahap Jahit
      'QC_PACKING',     // Finishing, QC, & Packing
      'READY_TO_SHIP',  // Siap Diambil / Dikirim
      'SHIPPED',        // Dalam Pengiriman
      'COMPLETED'       // Pesanan Selesai
    ]
  }).notNull().default('QUEUE'),
  
  designStatus: text('design_status', {
    enum: ['DRAFT', 'WAITING_APPROVAL', 'APPROVED', 'REVISION']
  }).notNull().default('DRAFT'),

  deadline: text('deadline').notNull(),
  shippingCourier: text('shipping_courier'),
  shippingTrackingNumber: text('shipping_tracking_number'),
  notes: text('notes'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 4. BREAKDOWN MATRIX SIZE PESANAN
export const orderSizes = sqliteTable('order_sizes', {
  id: text('id').primaryKey(),
  orderId: text('order_id').notNull().references(() => orders.id),
  size: text('size').notNull(), // S, M, L, XL, XXL, 3XL, 4XL, Custom
  qty: integer('qty').notNull(),
  surchargePerPcs: real('surcharge_per_pcs').default(0), // XXL (+5rb), 3XL (+10rb), dst
});

// 5. MOCKUP DESAIN & APPROVAL
export const orderMockups = sqliteTable('order_mockups', {
  id: text('id').primaryKey(),
  orderId: text('order_id').notNull().references(() => orders.id),
  mockupUrl: text('mockup_url').notNull(),
  version: integer('version').default(1),
  status: text('status', {
    enum: ['PENDING', 'APPROVED', 'REVISION']
  }).default('PENDING'),
  clientFeedback: text('client_feedback'),
  approvedAt: text('approved_at'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 6. INVENTORY BAHAN BAKU & AKSESORIS GUDANG
export const inventoryItems = sqliteTable('inventory_items', {
  id: text('id').primaryKey(),
  sku: text('sku').notNull().unique(),
  barcode: text('barcode').notNull().unique(), // Untuk scan barcode
  name: text('name').notNull(),
  category: text('category').notNull(), // Kain, Benang, Kancing, Zipper, Kerah Rib, Polybag, Tinta
  unit: text('unit').notNull(), // Kg, Meter, Roll, Pcs, Lusin
  stockQty: real('stock_qty').notNull().default(0),
  minStock: real('min_stock').notNull().default(5),
  unitCost: real('unit_cost').default(0),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 7. LOG MUTASI STOK (SCAN BARCODE IN & OUT / CUTTING)
export const inventoryLogs = sqliteTable('inventory_logs', {
  id: text('id').primaryKey(),
  itemId: text('item_id').notNull().references(() => inventoryItems.id),
  type: text('type', { enum: ['IN', 'OUT', 'CUTTING_RESTOCK'] }).notNull(),
  qty: real('qty').notNull(),
  orderId: text('order_id').references(() => orders.id),
  barcodeScanned: text('barcode_scanned'),
  notes: text('notes'),
  createdBy: text('created_by').references(() => users.id),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 8. KEUANGAN & CASHFLOW (PEMASUKAN & PENGELUARAN)
export const financialTransactions = sqliteTable('financial_transactions', {
  id: text('id').primaryKey(),
  type: text('type', { enum: ['INCOME', 'EXPENSE'] }).notNull(),
  category: text('category').notNull(), // DP Order, Pelunasan, Bahan Baku, Operasional, Payroll, Kasbon, Lembur, Reimburse
  amount: real('amount').notNull(),
  description: text('description').notNull(),
  receiptPhotoUrl: text('receipt_photo_url'), // Foto nota / struk belanja (bisa dari OCR)
  orderId: text('order_id').references(() => orders.id),
  createdBy: text('created_by').references(() => users.id),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 9. ABSENSI KARYAWAN (VERMUK + GPS GEOLOKASI)
export const attendances = sqliteTable('attendances', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  date: text('date').notNull(), // YYYY-MM-DD
  
  // Jam Masuk
  checkInTime: text('check_in_time'),
  checkInPhotoUrl: text('check_in_photo_url'), // Foto selfie vermuk masuk
  checkInLat: real('check_in_lat'),
  checkInLng: real('check_in_lng'),
  
  // Jam Pulang
  checkOutTime: text('check_out_time'),
  checkOutPhotoUrl: text('check_out_photo_url'), // Foto selfie vermuk pulang
  checkOutLat: real('check_out_lat'),
  checkOutLng: real('check_out_lng'),
  
  status: text('status', { enum: ['PRESENT', 'LATE', 'ABSENT'] }).default('PRESENT'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 10. LEMBUR (MAX 3 JAM/HARI @ Rp 15.000/JAM)
export const overtimeRequests = sqliteTable('overtime_requests', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  date: text('date').notNull(),
  hours: real('hours').notNull(), // Max 3
  hourlyRate: real('hourly_rate').notNull().default(15000), // Rp 15.000 / jam
  totalPay: real('total_pay').notNull(), // hours * 15000
  reason: text('reason'),
  status: text('status', { enum: ['PENDING', 'APPROVED', 'REJECTED'] }).default('PENDING'),
  approvedBy: text('approved_by').references(() => users.id),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 11. KASBON KARYAWAN
export const cashbonRequests = sqliteTable('cashbon_requests', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  amount: real('amount').notNull(),
  remainingAmount: real('remaining_amount').notNull(),
  reason: text('reason').notNull(),
  status: text('status', { enum: ['PENDING', 'APPROVED', 'REJECTED', 'PAID_OFF'] }).default('PENDING'),
  approvedBy: text('approved_by').references(() => users.id),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 12. PAYROLL & SLIP GAJI
export const payrolls = sqliteTable('payrolls', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  month: integer('month').notNull(), // 1 - 12
  year: integer('year').notNull(),
  workDays: integer('work_days').notNull(), // Jumlah hari kehadiran
  baseSalary: real('base_salary').notNull(),
  overtimePay: real('overtime_pay').default(0), // Akumulasi lembur disetujui
  allowances: real('allowances').default(0), // Bonus / insentif
  cashbonDeduction: real('cashbon_deduction').default(0), // Potongan kasbon
  netSalary: real('net_salary').notNull(), // Total yang diterima
  status: text('status', { enum: ['DRAFT', 'PAID'] }).default('DRAFT'),
  paidAt: text('paid_at'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 13. REIMBURSEMENT
export const reimbursements = sqliteTable('reimbursements', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  amount: real('amount').notNull(),
  reason: text('reason').notNull(),
  proofPhotoUrl: text('proof_photo_url'),
  status: text('status', { enum: ['PENDING', 'APPROVED', 'REJECTED'] }).default('PENDING'),
  approvedBy: text('approved_by').references(() => users.id),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 14. RESELLER & TALENT SCOUTING REKRUTMEN
export const resellers = sqliteTable('resellers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  city: text('city'),
  totalSalesCount: integer('total_sales_count').default(0), // Jumlah order sukses
  totalSalesVolume: real('total_sales_volume').default(0), // Total omset dihasilkan (Rp)
  activeStatus: integer('active_status', { mode: 'boolean' }).default(true),
  isCoreTeamCandidate: integer('is_core_team_candidate', { mode: 'boolean' }).default(false), // Kandidat tim inti AL HIJAZ
  joinedAt: text('joined_at').default(sql`CURRENT_TIMESTAMP`),
});

// 15. MASTER DATA PRODUK & HPP (OWNER ONLY RBAC)
export const productCategories = sqliteTable('product_categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(), // Konveksi, Percetakan, Sublime
  slug: text('slug').notNull().unique(), // konveksi, percetakan, sublime
  description: text('description'),
  active: integer('active', { mode: 'boolean' }).default(true),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const masterProducts = sqliteTable('master_products', {
  id: text('id').primaryKey(),
  categoryId: text('category_id').notNull().references(() => productCategories.id),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  defaultBasePrice: real('default_base_price').notNull(),
  minOrderQty: integer('min_order_qty').default(12),
  unit: text('unit').notNull().default('Pcs'),
  description: text('description'),
  active: integer('active', { mode: 'boolean' }).default(true),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

export const masterRawMaterials = sqliteTable('master_raw_materials', {
  id: text('id').primaryKey(),
  categoryId: text('category_id').notNull().references(() => productCategories.id),
  name: text('name').notNull(),
  type: text('type').notNull(), // FABRIC, PAPER, VINYL, INK, etc.
  unit: text('unit').notNull(), // Kg, Meter, Lembar, Roll
  costPerUnit: real('cost_per_unit').notNull(),
  consumptionPerPcs: real('consumption_per_pcs').default(1),
  notes: text('notes'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

export const masterProductionCosts = sqliteTable('master_production_costs', {
  id: text('id').primaryKey(),
  componentType: text('component_type', {
    enum: ['CUTTING', 'SEWING', 'DECORATION', 'FINISHING', 'ACCESSORY']
  }).notNull(),
  name: text('name').notNull(),
  costPerUnit: real('cost_per_unit').notNull(),
  unit: text('unit').notNull().default('Pcs'),
  calculationType: text('calculation_type').default('PER_PCS'), // PER_PCS, PER_METER, PER_TITIK
  notes: text('notes'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
});
