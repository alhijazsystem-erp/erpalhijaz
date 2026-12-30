const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Pool } = require('pg');

const HASH_PATTERN = /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/i;

function isPasswordHashed(value) {
  return typeof value === 'string' && HASH_PATTERN.test(value.trim());
}

function hashPassword(plainOrHash) {
  const trimmed = String(plainOrHash || '').trim();
  if (!trimmed) return '';
  if (isPasswordHashed(trimmed)) return trimmed;
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(trimmed, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$${salt}$${derivedKey}`;
}

function loadEnvDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  for (const envFile of ['.env.local', '.env']) {
    const fullPath = path.join(process.cwd(), envFile);
    if (!fs.existsSync(fullPath)) continue;
    const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^\s*DATABASE_URL\s*=\s*(.+)\s*$/);
      if (match) {
        return match[1].trim().replace(/^['"]|['"]$/g, '');
      }
    }
  }
  return 'postgresql://alhijaz_db_user:AlhijazPgSec2026!@127.0.0.1:5432/alhijaz_erp_db';
}

async function run() {
  const connectionString = loadEnvDatabaseUrl();
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Migrasi tabel erp_employees
    const empCheck = await client.query(`SELECT to_regclass('public.erp_employees') AS tbl`);
    let empTotal = 0;
    let empMigrated = 0;
    let empAlreadyHashed = 0;

    if (empCheck.rows[0]?.tbl) {
      const empRes = await client.query('SELECT id, data FROM erp_employees');
      empTotal = empRes.rows.length;
      for (const row of empRes.rows) {
        const data = row.data || {};
        if (typeof data.password === 'string' && data.password.trim()) {
          if (isPasswordHashed(data.password)) {
            empAlreadyHashed++;
          } else {
            const updatedData = { ...data, password: hashPassword(data.password) };
            await client.query('UPDATE erp_employees SET data = $2 WHERE id = $1', [
              row.id,
              JSON.stringify(updatedData),
            ]);
            empMigrated++;
          }
        }
      }
    }

    // 2. Migrasi erp_system_kv (resellerApplications & memberApplications)
    const kvCheck = await client.query(`SELECT to_regclass('public.erp_system_kv') AS tbl`);
    const kvMigrated = { resellerApplications: 0, memberApplications: 0 };

    if (kvCheck.rows[0]?.tbl) {
      for (const key of ['resellerApplications', 'memberApplications']) {
        const kvRes = await client.query('SELECT value FROM erp_system_kv WHERE key = $1', [key]);
        if (kvRes.rows.length > 0 && Array.isArray(kvRes.rows[0].value)) {
          let changed = false;
          const updatedList = kvRes.rows[0].value.map((item) => {
            if (item && typeof item.password === 'string' && item.password.trim() && !isPasswordHashed(item.password)) {
              changed = true;
              kvMigrated[key]++;
              return { ...item, password: hashPassword(item.password) };
            }
            return item;
          });
          if (changed) {
            await client.query(
              'UPDATE erp_system_kv SET value = $2, updated_at = NOW() WHERE key = $1',
              [key, JSON.stringify(updatedList)]
            );
          }
        }
      }
    }

    await client.query('COMMIT');
    console.log('=== HASIL MIGRASI HASH PASSWORD POSTGRESQL ===');
    console.log(`erp_employees       : total=${empTotal}, baru_dihash=${empMigrated}, sudah_terhash=${empAlreadyHashed}`);
    console.log(`erp_system_kv       : reseller=${kvMigrated.resellerApplications}, member=${kvMigrated.memberApplications}`);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Gagal migrasi password PostgreSQL:', err.message || err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
