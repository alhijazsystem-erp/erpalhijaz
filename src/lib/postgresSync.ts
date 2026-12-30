import { getPgPool, initPostgresTables } from './postgres';
import { DatabaseState } from './dbClient';
import { MockOrder } from './mockData';
import { hashPassword, isPasswordHashed } from './passwordHash';

let isInitialized = false;

/**
 * Pastikan tabel PostgreSQL siap
 */
export async function ensurePostgresReady(): Promise<boolean> {
  if (isInitialized) return true;
  try {
    await initPostgresTables();
    isInitialized = true;
    return true;
  } catch (err) {
    console.warn('[PostgreSQL Sync] Gagal inisialisasi tabel, fallback ke disk JSON:', err);
    return false;
  }
}

/**
 * Muat data terbaru dari tabel-tabel PostgreSQL ke dalam bentuk DatabaseState
 */
export async function loadStateFromPostgres(): Promise<DatabaseState | null> {
  const isReady = await ensurePostgresReady();
  if (!isReady) return null;

  const pool = getPgPool();
  try {
    // 1. Ambil Tombstones
    const tombstonesRes = await pool.query('SELECT entity_id, entity_type FROM erp_tombstones');
    const deletedOrders: string[] = [];
    const deletedTransactions: string[] = [];
    for (const r of tombstonesRes.rows) {
      if (r.entity_type === 'ORDER') deletedOrders.push(r.entity_id);
      else if (r.entity_type === 'TRANSACTION') deletedTransactions.push(r.entity_id);
    }

    // 2. Ambil Orders
    const ordersRes = await pool.query('SELECT data FROM erp_orders ORDER BY created_at DESC');
    const orders: MockOrder[] = ordersRes.rows.map((r) => r.data).filter(Boolean);

    // 3. Ambil Transaksi Keuangan
    const txRes = await pool.query('SELECT data FROM erp_transactions ORDER BY date DESC, created_at DESC');
    const transactions = txRes.rows.map((r) => r.data).filter(Boolean);

    // 4. Ambil Inventaris
    const invRes = await pool.query('SELECT data FROM erp_inventory');
    const inventory = invRes.rows.map((r) => r.data).filter(Boolean);

    // 5. Ambil Karyawan (pastikan password ter-hash)
    const empRes = await pool.query('SELECT data FROM erp_employees');
    const officialEmployees = empRes.rows
      .map((r) => r.data)
      .filter(Boolean)
      .map((emp: any) =>
        emp.password && !isPasswordHashed(emp.password)
          ? { ...emp, password: hashPassword(emp.password) }
          : emp
      );

    // 6. Ambil Presensi
    const attRes = await pool.query('SELECT data FROM erp_attendances ORDER BY date DESC LIMIT 500');
    const attendances = attRes.rows.map((r) => r.data).filter(Boolean);

    // 7. Ambil System KV
    const kvRes = await pool.query('SELECT key, value FROM erp_system_kv');
    const kvMap: Record<string, any> = {};
    for (const r of kvRes.rows) {
      kvMap[r.key] = r.value;
    }

    // Buat DatabaseState komplit
    const state: DatabaseState = {
      version: Date.now(),
      orders,
      transactions,
      inventory,
      employees: officialEmployees,
      officialEmployees,
      attendances,
      deletedOrderIds: deletedOrders,
      deletedTransactionIds: deletedTransactions,
      customers: kvMap.customers || [],
      hppConfigs: kvMap.hppConfigs || [],
      catalogProductTypes: kvMap.catalogProductTypes || [],
      catalogFabricOptions: kvMap.catalogFabricOptions || [],
      catalogCustomDetails: kvMap.catalogCustomDetails || {},
      catalogCustomPrices: kvMap.catalogCustomPrices || {},
      whatsappGatewayConfig: kvMap.whatsappGatewayConfig || {
        provider: 'FONNTE',
        apiKey: 'ARMEY_DEV_KEY_FONNTE_888',
        endpointUrl: 'https://api.fonnte.com/send',
        senderNumber: '081299887766',
        autoSendOnRelay: true,
        autoSendOnNewOrder: true,
      },
      overtimeRequests: kvMap.overtimeRequests || [],
      reimburseRequests: kvMap.reimburseRequests || [],
      kasbonRequests: kvMap.kasbonRequests || [],
      fixedAssets: kvMap.fixedAssets || [],
      vendorPayables: kvMap.vendorPayables || [],
      productionWorkstations: kvMap.productionWorkstations || [],
      deletedWorkstationIds: kvMap.deletedWorkstationIds || [],
      productionJobAllocations: kvMap.productionJobAllocations || [],
      deletedAllocationIds: kvMap.deletedAllocationIds || [],
      boronganWorkRecords: kvMap.boronganWorkRecords || [],
      deletedBoronganIds: kvMap.deletedBoronganIds || [],
      garmentSopData: kvMap.garmentSopData || undefined,
      operationsData: kvMap.operationsData || undefined,
      passwordRequests: [],
      resellerApplications: Array.isArray(kvMap.resellerApplications)
        ? kvMap.resellerApplications.map((a: any) =>
            a?.password && !isPasswordHashed(a.password) ? { ...a, password: hashPassword(a.password) } : a
          )
        : [],
      memberApplications: Array.isArray(kvMap.memberApplications)
        ? kvMap.memberApplications.map((a: any) =>
            a?.password && !isPasswordHashed(a.password) ? { ...a, password: hashPassword(a.password) } : a
          )
        : [],
      chatMessages: [],
      htTransmissions: [],
      presence: {},
    };

    return state;
  } catch (err) {
    console.error('[PostgreSQL Sync] Gagal loadStateFromPostgres:', err);
    return null;
  }
}

let isSyncInProgress = false;
let queuedState: DatabaseState | null = null;

/**
 * Sinkronisasi data state ke tabel-tabel PostgreSQL secara asinkron (ACID safe)
 * Menggunakan Single-Flight Mutex agar tidak pernah membanjiri pool koneksi PostgreSQL.
 */
export async function syncStateToPostgres(state: DatabaseState): Promise<void> {
  if (!state) return;

  if (isSyncInProgress) {
    queuedState = state;
    return;
  }

  isSyncInProgress = true;
  queuedState = null;

  try {
    const isReady = await ensurePostgresReady();
    if (!isReady) return;

    const pool = getPgPool();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

    // 1. Simpan Tombstones
    if (Array.isArray(state.deletedOrderIds)) {
      for (const dId of state.deletedOrderIds) {
        if (!dId) continue;
        await client.query(
          `INSERT INTO erp_tombstones (entity_id, entity_type) VALUES ($1, 'ORDER') ON CONFLICT (entity_id) DO NOTHING`,
          [String(dId).toLowerCase().trim()]
        );
      }
    }
    if (Array.isArray(state.deletedTransactionIds)) {
      for (const dId of state.deletedTransactionIds) {
        if (!dId) continue;
        await client.query(
          `INSERT INTO erp_tombstones (entity_id, entity_type) VALUES ($1, 'TRANSACTION') ON CONFLICT (entity_id) DO NOTHING`,
          [String(dId).trim()]
        );
      }
    }

    // 2. Simpan Orders
    if (Array.isArray(state.orders)) {
      for (const o of state.orders) {
        if (!o || !o.id) continue;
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
            JSON.stringify(o)
          ]
        );
      }
    }

    // 3. Simpan Transaksi Keuangan
    if (Array.isArray(state.transactions)) {
      for (const t of state.transactions) {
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
      }
    }

    // 4. Simpan Inventaris
    if (Array.isArray(state.inventory)) {
      for (const inv of state.inventory) {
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
      }
    }

    // 4b. Simpan Karyawan (Employees) dengan password ter-hash scrypt
    const empList = Array.isArray(state.officialEmployees) && state.officialEmployees.length > 0
      ? state.officialEmployees
      : (Array.isArray(state.employees) ? state.employees : []);
    for (const emp of empList) {
      if (!emp || !emp.id) continue;
      const safeEmp = {
        ...emp,
        password: emp.password ? hashPassword(emp.password) : hashPassword('alhijaz2026'),
      };
      await client.query(
        `INSERT INTO erp_employees (id, name, username, division, role, is_active, data)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           username = EXCLUDED.username,
           division = EXCLUDED.division,
           role = EXCLUDED.role,
           is_active = EXCLUDED.is_active,
           data = EXCLUDED.data`,
        [
          String(safeEmp.id),
          safeEmp.fullName || safeEmp.name || '',
          safeEmp.username || null,
          safeEmp.division || '',
          safeEmp.position || safeEmp.role || '',
          safeEmp.status !== 'NONAKTIF',
          JSON.stringify(safeEmp)
        ]
      );
    }

    // 5. Simpan System KV
    const kvKeys = [
      'hppConfigs', 
      'catalogProductTypes', 
      'catalogFabricOptions', 
      'catalogCustomDetails', 
      'whatsappGatewayConfig', 
      'customers', 
      'overtimeRequests', 
      'reimburseRequests', 
      'kasbonRequests',
      'fixedAssets',
      'vendorPayables',
      'productionWorkstations',
      'deletedWorkstationIds',
      'productionJobAllocations',
      'deletedAllocationIds',
      'boronganWorkRecords',
      'deletedBoronganIds',
      'garmentSopData',
      'operationsData',
      'resellerApplications',
      'memberApplications'
    ];
    for (const k of kvKeys) {
      if ((state as any)[k] !== undefined) {
        let val = (state as any)[k];
        if ((k === 'resellerApplications' || k === 'memberApplications') && Array.isArray(val)) {
          val = val.map((item: any) =>
            item?.password && !isPasswordHashed(item.password)
              ? { ...item, password: hashPassword(item.password) }
              : item
          );
        }
        await client.query(
          `INSERT INTO erp_system_kv (key, value) VALUES ($1, $2)
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
          [k, JSON.stringify(val)]
        );
      }
    }

    await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('[PostgreSQL Sync] Gagal syncStateToPostgres:', err);
    } finally {
      client.release();
    }
  } catch (outerErr) {
    console.error('[PostgreSQL Sync] Pool connect error:', outerErr);
  } finally {
    isSyncInProgress = false;
    if (queuedState) {
      const next = queuedState;
      queuedState = null;
      syncStateToPostgres(next).catch(() => {});
    }
  }
}
