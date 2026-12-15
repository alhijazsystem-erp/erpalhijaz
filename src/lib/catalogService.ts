'use client';

import { ALL_MASTER_PRODUCTS, OFFICIAL_MASTER_PRODUCT_NAMES } from './masterProductsCatalog';
import { ALL_MASTER_MATERIALS, OFFICIAL_MASTER_MATERIAL_NAMES } from './masterMaterialsCatalog';

// Master Official Products (56 Konveksi Products)
export const DEFAULT_PRODUCT_TYPES = ALL_MASTER_PRODUCTS
  .filter((p) => p.categoryId === 'KONVEKSI')
  .map((p) => p.name)
  .concat(['Opsi Sendiri']);

// Master Official Fabrics (50 Official Fabrics)
export const DEFAULT_FABRIC_OPTIONS = ALL_MASTER_MATERIALS
  .filter((m) => m.materialType === 'FABRIC')
  .map((m) => m.name)
  .concat(['Opsi Bahan Sendiri']);


export function getStoredProductTypes(): string[] {
  if (typeof window === 'undefined') return DEFAULT_PRODUCT_TYPES;
  try {
    const raw = localStorage.getItem('armey_custom_product_types');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Filter ketat hanya produk master resmi atau 'Opsi Sendiri'
        const filtered = parsed.filter(
          (name: string) => name === 'Opsi Sendiri' || OFFICIAL_MASTER_PRODUCT_NAMES.has(name.toLowerCase().trim())
        );
        if (filtered.length > 0) return filtered;
      }
    }
  } catch {}
  return DEFAULT_PRODUCT_TYPES;
}

export function saveStoredProductTypes(list: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('armey_custom_product_types', JSON.stringify(list));
    window.dispatchEvent(new Event('armey_catalog_updated'));
    window.dispatchEvent(new Event('storage'));
    
    // Simpan ke Server DB Disk secara persisten
    fetch('/api/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ products: list }),
    }).catch((e) => console.warn('[CatalogService] Gagal sync produk ke server:', e));
  } catch (e) {
    console.error('Failed saving product types:', e);
  }
}

export function getStoredFabricOptions(): string[] {
  if (typeof window === 'undefined') return DEFAULT_FABRIC_OPTIONS;
  try {
    const raw = localStorage.getItem('armey_custom_fabric_options');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Filter ketat hanya bahan resmi atau 'Opsi Bahan Sendiri'
        const filtered = parsed.filter(
          (name: string) => name === 'Opsi Bahan Sendiri' || OFFICIAL_MASTER_MATERIAL_NAMES.has(name.toLowerCase().trim())
        );
        if (filtered.length > 0) return filtered;
      }
    }
  } catch {}
  return DEFAULT_FABRIC_OPTIONS;
}

export function saveStoredFabricOptions(list: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('armey_custom_fabric_options', JSON.stringify(list));
    window.dispatchEvent(new Event('armey_catalog_updated'));
    window.dispatchEvent(new Event('storage'));

    // Simpan ke Server DB Disk secara persisten
    fetch('/api/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fabrics: list }),
    }).catch((e) => console.warn('[CatalogService] Gagal sync bahan ke server:', e));
  } catch (e) {
    console.error('Failed saving fabric options:', e);
  }
}

export function getStoredCatalogDetails(): Record<string, any> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem('armey_catalog_custom_details');
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

export function saveStoredCatalogDetails(details: Record<string, any>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('armey_catalog_custom_details', JSON.stringify(details));
    window.dispatchEvent(new Event('armey_catalog_updated'));
    window.dispatchEvent(new Event('storage'));

    fetch('/api/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customDetails: details }),
    }).catch((e) => console.warn('[CatalogService] Gagal sync custom details ke server:', e));
  } catch (e) {
    console.error('Failed saving catalog details:', e);
  }
}

export function getStoredCatalogPrices(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem('armey_catalog_custom_prices');
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

export function saveStoredCatalogPrices(prices: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('armey_catalog_custom_prices', JSON.stringify(prices));
    window.dispatchEvent(new Event('armey_catalog_prices_updated'));
    window.dispatchEvent(new Event('armey_catalog_updated'));
    window.dispatchEvent(new Event('storage'));

    fetch('/api/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customPrices: prices }),
    }).catch((e) => console.warn('[CatalogService] Gagal sync custom prices ke server:', e));
  } catch (e) {
    console.error('Failed saving catalog prices:', e);
  }
}

/**
 * Sinkronisasi data master produk & kain dari server cloud ke penyimpanan lokal browser
 */
export async function syncCatalogFromServer(): Promise<{
  products: string[];
  fabrics: string[];
  customDetails?: Record<string, any>;
  customPrices?: Record<string, string>;
}> {
  if (typeof window === 'undefined') {
    return { products: DEFAULT_PRODUCT_TYPES, fabrics: DEFAULT_FABRIC_OPTIONS, customDetails: {}, customPrices: {} };
  }
  try {
    const res = await fetch(`/api/catalog?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        let changed = false;
        if (Array.isArray(data.products) && data.products.length > 0) {
          const currentProds = localStorage.getItem('armey_custom_product_types');
          const newProdsStr = JSON.stringify(data.products);
          if (currentProds !== newProdsStr) {
            localStorage.setItem('armey_custom_product_types', newProdsStr);
            changed = true;
          }
        }
        if (Array.isArray(data.fabrics) && data.fabrics.length > 0) {
          const currentFabrics = localStorage.getItem('armey_custom_fabric_options');
          const newFabricsStr = JSON.stringify(data.fabrics);
          if (currentFabrics !== newFabricsStr) {
            localStorage.setItem('armey_custom_fabric_options', newFabricsStr);
            changed = true;
          }
        }
        if (data.customDetails && typeof data.customDetails === 'object') {
          const currentDetails = localStorage.getItem('armey_catalog_custom_details');
          const newDetailsStr = JSON.stringify(data.customDetails);
          if (currentDetails !== newDetailsStr) {
            localStorage.setItem('armey_catalog_custom_details', newDetailsStr);
            changed = true;
          }
        }
        if (data.customPrices && typeof data.customPrices === 'object') {
          const currentPrices = localStorage.getItem('armey_catalog_custom_prices');
          const newPricesStr = JSON.stringify(data.customPrices);
          if (currentPrices !== newPricesStr) {
            localStorage.setItem('armey_catalog_custom_prices', newPricesStr);
            changed = true;
          }
        }
        if (changed) {
          window.dispatchEvent(new Event('armey_catalog_updated'));
          window.dispatchEvent(new Event('armey_catalog_prices_updated'));
          window.dispatchEvent(new Event('storage'));
        }
        return {
          products: getStoredProductTypes(),
          fabrics: getStoredFabricOptions(),
          customDetails: getStoredCatalogDetails(),
          customPrices: getStoredCatalogPrices(),
        };
      }
    }
  } catch (err) {
    console.warn('[CatalogService] Offline/gagal fetch dari server:', err);
  }
  return {
    products: getStoredProductTypes(),
    fabrics: getStoredFabricOptions(),
    customDetails: getStoredCatalogDetails(),
    customPrices: getStoredCatalogPrices(),
  };
}
