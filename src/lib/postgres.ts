import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL || 'postgresql://alhijaz_db_user:AlhijazPgSec2026!@127.0.0.1:5432/alhijaz_erp_db';

const globalForPg = globalThis as unknown as {
  __armey_pg_pool?: Pool;
  __armey_pg_init?: boolean;
};

export function getPgPool(): Pool {
  if (!globalForPg.__armey_pg_pool) {
    globalForPg.__armey_pg_pool = new Pool({
      connectionString,
      max: 5, // Maksimum 5 koneksi simultan sangat cukup untuk server
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 3000,
    });

    globalForPg.__armey_pg_pool.on('error', (err) => {
      console.error('[PostgreSQL Pool Error]', err);
    });
  }
  return globalForPg.__armey_pg_pool;
}

/**
 * Inisialisasi skema tabel PostgreSQL jika belum ada.
 * Menggunakan primary key, index pada kolom pencarian cepat, serta JSONB
 * untuk kompatibilitas 100% tanpa mengubah struktur data order/transaksi.
 */
export async function initPostgresTables(): Promise<void> {
  if (globalForPg.__armey_pg_init) return;

  const p = getPgPool();
  const client = await p.connect();
  try {
    await client.query('BEGIN');

    // 1. Tabel Pesanan (Orders)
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
    `);

    // 2. Tabel Transaksi Keuangan (Transactions)
    await client.query(`
      CREATE TABLE IF NOT EXISTS erp_transactions (
        id VARCHAR(100) PRIMARY KEY,
        type VARCHAR(20) NOT NULL, -- INCOME / EXPENSE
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
    `);

    // 3. Tabel Stok & Inventaris (Inventory)
    await client.query(`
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
      CREATE INDEX IF NOT EXISTS idx_inventory_name ON erp_inventory(name);
    `);

    // 4. Tabel Karyawan & Akun (Employees)
    await client.query(`
      CREATE TABLE IF NOT EXISTS erp_employees (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        username VARCHAR(100) UNIQUE,
        division VARCHAR(50),
        role VARCHAR(50),
        is_active BOOLEAN DEFAULT TRUE,
        data JSONB NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_employees_division ON erp_employees(division);
    `);

    // 5. Tabel Presensi & Absensi (Attendances)
    await client.query(`
      CREATE TABLE IF NOT EXISTS erp_attendances (
        id VARCHAR(100) PRIMARY KEY,
        employee_id VARCHAR(100),
        date VARCHAR(50),
        status VARCHAR(50),
        check_in_time VARCHAR(50),
        check_out_time VARCHAR(50),
        data JSONB NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_attendances_emp_date ON erp_attendances(employee_id, date);
    `);

    // 6. Tabel Tombstones (Blacklist ID Order & Transaksi yang Dihapus Permanen)
    await client.query(`
      CREATE TABLE IF NOT EXISTS erp_tombstones (
        entity_id VARCHAR(100) PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL, -- 'ORDER' / 'TRANSACTION'
        deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_tombstones_type ON erp_tombstones(entity_type);
    `);

    // 7. Tabel Key-Value Pengaturan Sistem & Master Data
    await client.query(`
      CREATE TABLE IF NOT EXISTS erp_system_kv (
        key VARCHAR(100) PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query('COMMIT');
    globalForPg.__armey_pg_init = true;
    console.log('[PostgreSQL] Inisialisasi skema tabel ERP berhasil!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[PostgreSQL] Gagal inisialisasi skema tabel:', err);
    throw err;
  } finally {
    client.release();
  }
}
