export interface PurchasingRabItem {
  id: string;
  name: string;
  spec: string;
  colorCode: string;
  packLabel: string;
  qtyNeeded: number;
  unit: string;
  rabAmount: number;
  purchased: boolean;
  actualSpent: number;
  transactionId?: string;
}

export interface PurchasingRabOrder {
  id: string;
  spkCode: string;
  orderDate: string;
  productName: string;
  customerName: string;
  colorInfo: string;
  qty: number;
  totalRab: number;
  items: PurchasingRabItem[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'alhijaz_purchasing_rab_v1';

export function getStoredPurchasingRabs(): PurchasingRabOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalPurchasingRabs(list: PurchasingRabOrder[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event('alhijaz-purchasing-rab-updated'));
  } catch {}
}

export async function fetchPurchasingRabsFromServer(): Promise<PurchasingRabOrder[]> {
  try {
    const res = await fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return getStoredPurchasingRabs();
    const json = await res.json();
    const payload = json?.data ?? json;
    if (payload && Array.isArray(payload.purchasingRabList)) {
      saveLocalPurchasingRabs(payload.purchasingRabList);
      return payload.purchasingRabList;
    }
  } catch {}
  return getStoredPurchasingRabs();
}

export async function syncPurchasingRabsToServer(nextList: PurchasingRabOrder[]): Promise<boolean> {
  saveLocalPurchasingRabs(nextList);
  try {
    const getRes = await fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' });
    const getJson = getRes.ok ? await getRes.json() : null;
    const currentPayload = getJson?.data ?? getJson ?? {};
    const postRes = await fetch('/api/garment-sop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...currentPayload,
        purchasingRabList: nextList,
      }),
    });
    return postRes.ok;
  } catch {
    return false;
  }
}

export async function upsertPurchasingRabOrder(order: PurchasingRabOrder): Promise<PurchasingRabOrder[]> {
  const current = await fetchPurchasingRabsFromServer();
  const idx = current.findIndex(
    (x) => x.id === order.id || (x.spkCode && order.spkCode && x.spkCode.toLowerCase() === order.spkCode.toLowerCase() && order.spkCode !== 'SIMULASI HPP')
  );
  const next =
    idx >= 0
      ? current.map((x, i) => (i === idx ? { ...order, id: x.id } : x))
      : [order, ...current];
  await syncPurchasingRabsToServer(next);
  return next;
}
