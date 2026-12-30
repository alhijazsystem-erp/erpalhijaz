const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Pool } = require('pg');

const HASH_PATTERN = /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/i;
function hashPassword(plainOrHash) {
  const trimmed = String(plainOrHash || '').trim();
  if (!trimmed) return '';
  if (HASH_PATTERN.test(trimmed)) return trimmed;
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(trimmed, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$${salt}$${derivedKey}`;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const PRIMARY_DB_FILE = path.join(DATA_DIR, 'alhijaz_erp_database.json');
const LEGACY_DB_FILE = path.join(DATA_DIR, 'armey_erp_database.json');
const DB_FILE = fs.existsSync(PRIMARY_DB_FILE) ? PRIMARY_DB_FILE : LEGACY_DB_FILE;
const connectionString = process.env.DATABASE_URL || 'postgresql://alhijaz_db_user:AlhijazPgSec2026!@127.0.0.1:5432/alhijaz_erp_db';

const pool = new Pool({
  connectionString,
  connectionTimeoutMillis: 5000,
});

async function runMigration() {
  console.log('[Migration] Menghubungkan ke PostgreSQL...');
  const client = await pool.connect();

  try {
    console.log('[Migration] Memeriksa / membaca file database JSON lama...');
    if (!fs.existsSync(DB_FILE)) {
      console.log('[Migration] File database JSON tidak ditemukan di', DB_FILE);
      return;
    }

    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const state = JSON.parse(raw);

    await client.query('BEGIN');

    // 1. Inisialisasi skema tabel jika belum ada
    await client.query(`
      CREATE TABLE IF NOT EXISTS erp_orders (
        id VARCHAR(100) PRIMARY KEY,
        spk_number VARCHAR(100),
        customer_name VARCHAR(255),
        customer_phone VARCHAR(100),
        production_status VARCHAR(50),
        payment_status VARCHAR(50),
        total_amount NUMERIC(15, 2) DEFAULT 0,
        paid_amount NUMERIC(15, 2) DEFAULT 0,
        remaining_amount NUMERIC(15, 2) DEFAULT 0,
        deadline_date VARCHAR(50),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        data JSONB NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_orders_spk ON erp_orders(spk_number);
      CREATE INDEX IF NOT EXISTS idx_orders_status ON erp_orders(production_status);
      CREATE INDEX IF NOT EXISTS idx_orders_customer ON erp_orders(customer_name);

      CREATE TABLE IF NOT EXISTS erp_transactions (
        id VARCHAR(100) PRIMARY KEY,
        type VARCHAR(20) NOT NULL,
        category VARCHAR(100),
        amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
        date VARCHAR(50),
        description TEXT,
        account_name VARCHAR(100),
        spk_number VARCHAR(100),
        receipt_url TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        data JSONB NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_transactions_type ON erp_transactions(type);
      CREATE INDEX IF NOT EXISTS idx_transactions_date ON erp_transactions(date);
      CREATE INDEX IF NOT EXISTS idx_transactions_spk ON erp_transactions(spk_number);

      CREATE TABLE IF NOT EXISTS erp_inventory (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100),
        stock NUMERIC(15, 2) DEFAULT 0,
        unit VARCHAR(50),
        unit_cost NUMERIC(15, 2) DEFAULT 0,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        data JSONB NOT NULL
      );

      CREATE TABLE IF NOT EXISTS erp_employees (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        username VARCHAR(100),
        division VARCHAR(50),
        role VARCHAR(50),
        is_active BOOLEAN DEFAULT TRUE,
        data JSONB NOT NULL
      );

      CREATE TABLE IF NOT EXISTS erp_attendances (
        id VARCHAR(100) PRIMARY KEY,
        employee_id VARCHAR(100),
        date VARCHAR(50),
        status VARCHAR(50),
        check_in_time VARCHAR(50),
        check_out_time VARCHAR(50),
        data JSONB NOT NULL
      );

      CREATE TABLE IF NOT EXISTS erp_tombstones (
        entity_id VARCHAR(100) PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL,
        deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS erp_system_kv (
        key VARCHAR(100) PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // 2. Migrasi Tombstones (Blacklist ID Order & Transaksi yang Terhapus)
    const delOrders = Array.isArray(state.deletedOrderIds) ? state.deletedOrderIds : [];
    for (const dId of delOrders) {
      if (!dId) continue;
      await client.query(
        `INSERT INTO erp_tombstones (entity_id, entity_type) VALUES ($1, 'ORDER') ON CONFLICT (entity_id) DO NOTHING`,
        [String(dId).toLowerCase().trim()]
      );
    }
    const delTxs = Array.isArray(state.deletedTransactionIds) ? state.deletedTransactionIds : [];
    for (const dId of delTxs) {
      if (!dId) continue;
      await client.query(
        `INSERT INTO erp_tombstones (entity_id, entity_type) VALUES ($1, 'TRANSACTION') ON CONFLICT (entity_id) DO NOTHING`,
        [String(dId).trim()]
      );
    }

    // 3. Migrasi Pesanan (Orders)
    const orders = Array.isArray(state.orders) ? state.orders : [];
    let orderCount = 0;
    for (const o of orders) {
      if (!o || !o.id) continue;
      // Jangan masukkan jika ada di tombstone atau dedi cobuzer
      const oId = String(o.id).toLowerCase().trim();
      const oSpk = String(o.spkNumber || '').toLowerCase().trim();
      const cName = String(o.customerName || '').toLowerCase();
      if (cName.includes('dedi cobuzer')) continue;

      const orderData = { ...o };
      await client.query(
        `INSERT INTO erp_orders (
          id, spk_number, customer_name, customer_phone, production_status, payment_status,
          total_amount, paid_amount, remaining_amount, deadline_date, data, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
        ON CONFLICT (id) DO UPDATE SET
          spk_number = EXCLUDED.spk_number,
          customer_name = EXCLUDED.customer_name,
          customer_phone = EXCLUDED.customer_phone,
          production_status = EXCLUDED.production_status,
          payment_status = EXCLUDED.payment_status,
          total_amount = EXCLUDED.total_amount,
          paid_amount = EXCLUDED.paid_amount,
          remaining_amount = EXCLUDED.remaining_amount,
          deadline_date = EXCLUDED.deadline_date,
          data = EXCLUDED.data,
          updated_at = NOW()`,
        [
          o.id,
          o.spkNumber || '',
          o.customerName || '',
          o.customerPhone || '',
          o.productionStatus || 'PENGAJUAN_MASUK',
          o.paymentStatus || 'BELUM_BAYAR',
          Number(o.totalAmount || 0),
          Number(o.paidAmount || 0),
          Number(o.remainingAmount || 0),
          o.deadlineDate || '',
          JSON.stringify(orderData)
        ]
      );
      orderCount++;
    }

    // 4. Migrasi Transaksi Keuangan (Transactions)
    const txs = Array.isArray(state.transactions) ? state.transactions : [];
    let txCount = 0;
    for (const t of txs) {
      if (!t || !t.id) continue;
      await client.query(
        `INSERT INTO erp_transactions (
          id, type, category, amount, date, description, account_name, spk_number, receipt_url, data
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (id) DO UPDATE SET
          type = EXCLUDED.type,
          category = EXCLUDED.category,
          amount = EXCLUDED.amount,
          date = EXCLUDED.date,
          description = EXCLUDED.description,
          account_name = EXCLUDED.account_name,
          spk_number = EXCLUDED.spk_number,
          receipt_url = EXCLUDED.receipt_url,
          data = EXCLUDED.data`,
        [
          String(t.id),
          t.type || 'EXPENSE',
          t.category || '',
          Number(t.amount || 0),
          t.date || '',
          t.description || '',
          t.accountName || t.account || '',
          t.spkNumber || '',
          t.receiptUrl || t.proofUrl || t.attachmentUrl || '',
          JSON.stringify(t)
        ]
      );
      txCount++;
    }

    // 5. Migrasi Inventaris (Inventory)
    const invList = Array.isArray(state.inventory) ? state.inventory : [];
    let invCount = 0;
    for (const inv of invList) {
      if (!inv || !inv.id) continue;
      await client.query(
        `INSERT INTO erp_inventory (id, name, category, stock, unit, unit_cost, data)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           category = EXCLUDED.category,
           stock = EXCLUDED.stock,
           unit = EXCLUDED.unit,
           unit_cost = EXCLUDED.unit_cost,
           data = EXCLUDED.data`,
        [
          String(inv.id),
          inv.name || 'Item',
          inv.category || '',
          Number(inv.stock || 0),
          inv.unit || 'pcs',
          Number(inv.unitCost || 0),
          JSON.stringify(inv)
        ]
      );
      invCount++;
    }

    // 6. Migrasi Karyawan (Employees) dengan password ter-hash scrypt
    const empList = Array.isArray(state.officialEmployees) && state.officialEmployees.length > 0
      ? state.officialEmployees
      : (Array.isArray(state.employees) ? state.employees : []);
    let empCount = 0;
    for (const emp of empList) {
      if (!emp || !emp.id) continue;
      const safeEmp = {
        ...emp,
        password: emp.password ? hashPassword(emp.password) : hashPassword('alhijaz2026'),
      };
      await client.query(
        `INSERT INTO erp_employees (id, name, username, division, role, data)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           username = EXCLUDED.username,
           division = EXCLUDED.division,
           role = EXCLUDED.role,
           data = EXCLUDED.data`,
        [
          String(safeEmp.id),
          safeEmp.fullName || safeEmp.name || '',
          safeEmp.username || null,
          safeEmp.division || '',
          safeEmp.position || safeEmp.role || '',
          JSON.stringify(safeEmp)
        ]
      );
      empCount++;
    }

    // 7. Migrasi Presensi (Attendances)
    const attList = Array.isArray(state.attendances) ? state.attendances : [];
    let attCount = 0;
    for (const att of attList) {
      if (!att || !att.id) continue;
      await client.query(
        `INSERT INTO erp_attendances (id, employee_id, date, status, check_in_time, check_out_time, data)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET
           employee_id = EXCLUDED.employee_id,
           date = EXCLUDED.date,
           status = EXCLUDED.status,
           check_in_time = EXCLUDED.check_in_time,
           check_out_time = EXCLUDED.check_out_time,
           data = EXCLUDED.data`,
        [
          String(att.id),
          att.employeeId || '',
          att.date || '',
          att.status || '',
          att.checkInTime || '',
          att.checkOutTime || '',
          JSON.stringify(att)
        ]
      );
      attCount++;
    }

    // 8. Simpan Master Settings ke Key-Value Table
    const kvKeys = [
      'hppConfigs',
      'catalogProductTypes',
      'catalogFabricOptions',
      'catalogCustomDetails',
      'whatsappGatewayConfig',
      'customers',
      'garmentSopData',
      'operationsData',
    ];
    for (const k of kvKeys) {
      if (state[k] !== undefined) {
        await client.query(
          `INSERT INTO erp_system_kv (key, value) VALUES ($1, $2)
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
          [k, JSON.stringify(state[k])]
        );
      }
    }

    await client.query('COMMIT');

    console.log('====================================================');
    console.log('✅ MIGRASI JSON KE POSTGRESQL SUKSES 100%!');
    console.log(`📦 Orders Migrated        : ${orderCount}`);
    console.log(`💰 Transactions Migrated  : ${txCount}`);
    console.log(`🧵 Inventory Migrated     : ${invCount}`);
    console.log(`👥 Employees Migrated     : ${empCount}`);
    console.log(`🕒 Attendances Migrated   : ${attCount}`);
    console.log('====================================================');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Migration] Gagal melakukan migrasi:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration().then(() => {
  process.exit(0);
}).catch((e) => {
  console.error(e);
  process.exit(1);
});
