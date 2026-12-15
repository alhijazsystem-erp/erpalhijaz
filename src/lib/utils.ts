import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { MemberSizeItem } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatDateIndo(dateStr: string | Date): string {
  if (!dateStr) return '-';
  if (typeof dateStr === 'string') {
    const trimmed = dateStr.trim();
    if (!trimmed || trimmed === '-' || trimmed === 'Belum Ada SPK') return trimmed;
    if (trimmed.includes('WIB') || trimmed.includes('WITA') || trimmed.includes('WIT')) return trimmed;
  }
  try {
    const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    if (!date || isNaN(date.getTime())) {
      return typeof dateStr === 'string' ? dateStr : '-';
    }
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch (e) {
    return typeof dateStr === 'string' ? dateStr : '-';
  }
}

export function generateUniqueSpkCode(length = 4): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Menghitung nomor urut SPK berikutnya secara akurat berdasarkan bulan berjalan (YYYYMM).
 * Menginspeksi seluruh pesanan yang ada, mencari nomor urut angka tertinggi pada bulan tersebut,
 * dan menghasilkan nomor urut berikutnya (maxSeq + 1). Tidak akan pernah loncat atau dobel.
 */
export function getNextSpkSequence(
  existingOrders?: Array<{ spkNumber?: string; id?: string }> | null,
  targetDate = new Date()
): number {
  const ym = `${targetDate.getFullYear()}${String(targetDate.getMonth() + 1).padStart(2, '0')}`;
  let maxSeq = 0;
  if (Array.isArray(existingOrders)) {
    for (const o of existingOrders) {
      if (!o || !o.spkNumber) continue;
      // Format SPK: SPK-YYYYMM-XXX atau SPK-YYYYMM-XXX-CODE
      const match = String(o.spkNumber).match(/^SPK-(\d{6})-(\d{3})/i);
      if (match) {
        const orderYm = match[1];
        const orderSeq = parseInt(match[2], 10);
        if (orderYm === ym && !isNaN(orderSeq)) {
          if (orderSeq > maxSeq) {
            maxSeq = orderSeq;
          }
        }
      }
    }
  }
  return maxSeq + 1;
}

export function generateSpkNumber(sequenceOrOrders: number | Array<{ spkNumber?: string; id?: string }>): string {
  const date = new Date();
  const yearMonth = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
  const uniqueCode = generateUniqueSpkCode(4);
  const sequence = typeof sequenceOrOrders === 'number'
    ? sequenceOrOrders
    : getNextSpkSequence(sequenceOrOrders, date);
  return `SPK-${yearMonth}-${String(sequence).padStart(3, '0')}-${uniqueCode}`;
}

export function generateQuotationNumber(sequenceOrOrders: number | Array<{ spkNumber?: string; id?: string }>): string {
  const date = new Date();
  const yearMonth = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
  const uniqueCode = generateUniqueSpkCode(4);
  const sequence = typeof sequenceOrOrders === 'number'
    ? sequenceOrOrders
    : getNextSpkSequence(sequenceOrOrders, date);
  return `QTO-${yearMonth}-${String(sequence).padStart(3, '0')}-${uniqueCode}`;
}

/**
 * Standard Garment Size Ranking for Apparel (S -> M -> L -> XL -> 2XL -> 3XL etc.)
 */
export function getSizeSortRank(sizeStr?: string | null): number {
  if (!sizeStr) return 999;
  let s = String(sizeStr).trim().toUpperCase();

  // Normalize punctuation and spacing (e.g. "2-XL", "2 XL" -> "2XL")
  s = s.replace(/[\s\-_]+/g, '');

  const rankMap: Record<string, number> = {
    '5XS': 2,
    'XXXXXS': 2,
    '4XS': 5,
    'XXXXS': 5,
    '3XS': 8,
    'XXXS': 8,
    '2XS': 12,
    'XXS': 12,
    'XS': 15,
    'S': 20,
    'M': 30,
    'L': 40,
    'XL': 50,
    '2XL': 60,
    'XXL': 60,
    '3XL': 70,
    'XXXL': 70,
    '4XL': 80,
    'XXXXL': 80,
    '5XL': 90,
    'XXXXXL': 90,
    '6XL': 100,
    'XXXXXXL': 100,
    '7XL': 110,
    'XXXXXXXL': 110,
    '8XL': 120,
    '9XL': 130,
    '10XL': 140,
    'ALLSIZE': 200,
    'FREESIZE': 201,
    'JUMBO': 250,
    'CUSTOM': 300,
  };

  if (rankMap[s] !== undefined) return rankMap[s];

  // Regex check for N-XL or NXL (e.g. 2XL, 3XL, 4XL, 5XL)
  const xMatch = s.match(/^(\d+)X+L$/i);
  if (xMatch) {
    const num = parseInt(xMatch[1], 10);
    return 50 + (num - 1) * 10;
  }

  // Pure numeric sizes (e.g. pants/shoes or kids)
  const numVal = parseFloat(s);
  if (!isNaN(numVal)) {
    return 400 + numVal;
  }

  return 500;
}

/**
 * Sorts an array of size objects { size: string, qty: number, ... } sequentially by apparel size
 */
export function sortSizes<T extends { size?: string }>(sizes: T[]): T[] {
  if (!Array.isArray(sizes)) return [];
  return [...sizes].sort((a, b) => {
    const rankA = getSizeSortRank(a.size);
    const rankB = getSizeSortRank(b.size);
    if (rankA !== rankB) return rankA - rankB;
    return (a.size || '').localeCompare(b.size || '');
  });
}

/**
 * Sorts a member roster sequentially by size (S -> M -> L -> XL -> 2XL -> 3XL etc.)
 * Preserves all member data (name, notes, role, etc.) and re-indexes `no` sequentially from 1 to N.
 */
export function sortMemberRoster(roster: MemberSizeItem[]): MemberSizeItem[];
export function sortMemberRoster<T extends Record<string, any>>(roster: T[]): (T & { no: number })[];
export function sortMemberRoster(roster: any[]): any[] {
  if (!Array.isArray(roster)) return [];
  return [...roster]
    .sort((a, b) => {
      const rankA = getSizeSortRank(a.ukuran || a.size);
      const rankB = getSizeSortRank(b.ukuran || b.size);
      if (rankA !== rankB) return rankA - rankB;
      return String(a.nama || '').localeCompare(String(b.nama || ''));
    })
    .map((item, idx) => ({
      ...item,
      no: idx + 1,
    }));
}

