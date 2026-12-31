'use server';

import { getTransactions, addTransaction, updateTransaction, deleteTransaction, syncMultipleTransactions } from '@/lib/dbClient';
import { ROLE_GROUPS } from '@/lib/serverAuth';
import { requireServerActionSession } from '@/lib/serverActionAuth';

export async function fetchFinancialRecords(): Promise<any[]> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.FINANCE);
    if (auth.error) return [];
    return getTransactions();
  } catch (error) {
    console.error('[Action fetchFinancialRecords] Gagal:', error);
    return [];
  }
}

export async function createFinancialTransaction(tx: {
  id?: string;
  date?: string;
  type: 'INCOME' | 'EXPENSE';
  category: string;
  amount: number;
  description: string;
  bankAccount?: 'BCA' | 'MANDIRI' | 'PETTY_CASH';
  orderId?: string;
  spkNumber?: string;
  receiptUrl?: string;
  proofUrl?: string;
  attachmentUrl?: string;
  attachment_url?: string;
  createdAt?: string;
  [key: string]: any;
}): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.FINANCE);
    if (auth.error) return { success: false, error: auth.error };
    const item = addTransaction(tx);
    return { success: true, data: item };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateFinancialTransaction(
  id: string,
  updates: any
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.FINANCE);
    if (auth.error) return { success: false, error: auth.error };
    const item = updateTransaction(id, updates);
    return { success: true, data: item };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteFinancialTransaction(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.FINANCE);
    if (auth.error) return { success: false, error: auth.error };
    const deleted = deleteTransaction(id);
    return { success: deleted };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function syncMultipleFinancialTransactions(
  txList: any[]
): Promise<{ success: boolean; count: number }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.FINANCE);
    if (auth.error) return { success: false, count: 0 };
    const saved = syncMultipleTransactions(txList);
    return { success: true, count: saved.length };
  } catch (error) {
    console.error('[Action syncMultipleFinancialTransactions] Gagal:', error);
    return { success: false, count: 0 };
  }
}
