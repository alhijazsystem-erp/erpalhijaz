import { MasterDataArchitectureState } from './masterDataTypes';
import { INITIAL_MASTER_DATA_STATE, OFFICIAL_MASTER_MATERIAL_NAMES } from './masterDataInitial';

const STORAGE_KEY = 'armey_convection_master_data_v2';

export function getStoredMasterData(): MasterDataArchitectureState {
  if (typeof window === 'undefined') {
    return INITIAL_MASTER_DATA_STATE;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveStoredMasterData(INITIAL_MASTER_DATA_STATE);
      return INITIAL_MASTER_DATA_STATE;
    }
    const parsed = JSON.parse(raw);

    // Smart merge products agar 121 produk baru otomatis tersedia di pengguna
    const storedProducts = Array.isArray(parsed.products) ? parsed.products : [];
    const mergedProducts = [...storedProducts];
    INITIAL_MASTER_DATA_STATE.products.forEach((initProd) => {
      const exists = mergedProducts.some(
        (p: any) => p.sku === initProd.sku || p.name.toLowerCase().trim() === initProd.name.toLowerCase().trim()
      );
      if (!exists) {
        mergedProducts.push(initProd);
      }
    });

    // Smart merge materials: HANYA pertahankan bahan yang resmi terdaftar di Master Data Katalog
    const storedMaterials = Array.isArray(parsed.materials) ? parsed.materials : [];
    // Hapus bahan lama yang tidak ada di Master Data resmi
    const validStoredMaterials = storedMaterials.filter(
      (m: any) => m && m.name && OFFICIAL_MASTER_MATERIAL_NAMES.has(m.name.toLowerCase().trim())
    );
    const mergedMaterials = [...validStoredMaterials];
    INITIAL_MASTER_DATA_STATE.materials.forEach((initMat) => {
      const exists = mergedMaterials.some(
        (m: any) => m.name.toLowerCase().trim() === initMat.name.toLowerCase().trim()
      );
      if (!exists) {
        mergedMaterials.push(initMat);
      }
    });

    const finalState: MasterDataArchitectureState = {
      categories: parsed.categories || INITIAL_MASTER_DATA_STATE.categories,
      products: mergedProducts.length > 0 ? mergedProducts : INITIAL_MASTER_DATA_STATE.products,
      materials: mergedMaterials.length > 0 ? mergedMaterials : INITIAL_MASTER_DATA_STATE.materials,
      suppliers: parsed.suppliers && parsed.suppliers.length > 0 ? parsed.suppliers : INITIAL_MASTER_DATA_STATE.suppliers,
      serviceRates: parsed.serviceRates && parsed.serviceRates.length > 0 ? parsed.serviceRates : INITIAL_MASTER_DATA_STATE.serviceRates,
      customers: parsed.customers && parsed.customers.length > 0 ? parsed.customers : INITIAL_MASTER_DATA_STATE.customers,
      laborEmployees: parsed.laborEmployees && parsed.laborEmployees.length > 0 ? parsed.laborEmployees : INITIAL_MASTER_DATA_STATE.laborEmployees,
      laborRates: parsed.laborRates && parsed.laborRates.length > 0 ? parsed.laborRates : INITIAL_MASTER_DATA_STATE.laborRates,

      rawMaterials: mergedMaterials.filter((m: any) => m.materialType === 'FABRIC'),
      accessories: mergedMaterials.filter((m: any) => m.materialType === 'ACCESSORY'),
      cuttings: parsed.cuttings || [],
      sewings: parsed.sewings || [],
      decorations: parsed.decorations || [],
      finishings: parsed.finishings || [],

      lastUpdated: parsed.lastUpdated || new Date().toISOString(),
      version: Math.max(parsed.version || 2, 3),
    };

    // Jika ada produk baru yang dimerge atau bahan lama dibersihkan, perbarui localStorage
    if (mergedProducts.length > storedProducts.length || mergedMaterials.length !== storedMaterials.length) {
      saveStoredMasterData(finalState);
    }

    return finalState;
  } catch (err) {
    console.warn('Gagal membaca master data dari localStorage:', err);
    return INITIAL_MASTER_DATA_STATE;
  }
}

export function saveStoredMasterData(state: MasterDataArchitectureState) {
  if (typeof window === 'undefined') return;
  try {
    const payload = {
      ...state,
      lastUpdated: new Date().toISOString(),
      version: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    window.dispatchEvent(new CustomEvent('armey_master_data_updated', { detail: payload }));
  } catch (err) {
    console.error('Gagal menyimpan master data ke localStorage:', err);
  }
}

export function resetMasterDataToDefault(): MasterDataArchitectureState {
  saveStoredMasterData(INITIAL_MASTER_DATA_STATE);
  saveMasterDataToServer(INITIAL_MASTER_DATA_STATE).catch(() => {});
  return INITIAL_MASTER_DATA_STATE;
}

export async function fetchMasterDataFromServer(): Promise<MasterDataArchitectureState> {
  try {
    const res = await fetch('/api/master-data?t=' + Date.now(), {
      headers: { 'Cache-Control': 'no-cache' }
    });
    if (!res.ok) throw new Error('Network error');
    const json = await res.json();
    if (json.success && json.data) {
      saveStoredMasterData(json.data);
      return json.data;
    }
  } catch (err) {
    console.warn('Gagal memuat master data dari API server, fallback ke local state:', err);
  }
  return getStoredMasterData();
}

export async function saveMasterDataToServer(state: MasterDataArchitectureState): Promise<boolean> {
  saveStoredMasterData(state);
  try {
    const res = await fetch('/api/master-data', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-user-role': 'owner',
      },
      body: JSON.stringify({ action: 'save_all', state }),
    });
    return res.ok;
  } catch (err) {
    console.error('Gagal sinkron master data ke server:', err);
    return false;
  }
}
