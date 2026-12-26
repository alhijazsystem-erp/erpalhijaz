'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { BellRing, CheckCircle2, Edit3, XCircle, RefreshCw } from 'lucide-react';
import { GarmentSopStatePayload } from '@/lib/garmentSopTypes';
import {
  createInitialQuotationItems,
  OwnerQuotationApprovalStatus,
  QuotationWaitingListItem,
} from '@/lib/commercialMasterTypes';
import { formatRupiah } from '@/lib/utils';

interface OwnerQuotationApprovalBannerProps {
  onOpenQuotations?: () => void;
}

export const OwnerQuotationApprovalBanner: React.FC<OwnerQuotationApprovalBannerProps> = ({
  onOpenQuotations,
}) => {
  const [sopData, setSopData] = useState<GarmentSopStatePayload | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [actionItemId, setActionItemId] = useState<string | null>(null);
  const [actionMode, setActionMode] = useState<'revise' | 'reject' | null>(null);
  const [revisedPrice, setRevisedPrice] = useState<number>(0);
  const [actionNote, setActionNote] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);

  const fetchSop = () => {
    fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && json?.data) {
          setSopData(json.data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchSop();
    const onRealtime = () => fetchSop();
    window.addEventListener('alhijaz-realtime-event', onRealtime);
    window.addEventListener('focus', onRealtime);
    const timer = setInterval(fetchSop, 25000);
    return () => {
      window.removeEventListener('alhijaz-realtime-event', onRealtime);
      window.removeEventListener('focus', onRealtime);
      clearInterval(timer);
    };
  }, []);

  const waitingQuotations = useMemo(() => {
    const list =
      sopData?.quotationItems && sopData.quotationItems.length > 0
        ? sopData.quotationItems
        : createInitialQuotationItems();
    return list.filter(
      (q) => (q.orderNature || 'NEW') === 'NEW' && q.ownerApprovalStatus === 'WAITING_OWNER'
    );
  }, [sopData]);

  const handleDecision = async (
    q: QuotationWaitingListItem,
    nextStatus: OwnerQuotationApprovalStatus,
    nextPrice?: number,
    noteText?: string
  ) => {
    if (!sopData) return;
    setIsSaving(true);
    const baseQuotations =
      sopData.quotationItems && sopData.quotationItems.length > 0
        ? sopData.quotationItems
        : createInitialQuotationItems();
    const nextQuotations = baseQuotations.map((item) => {
      if (item.id !== q.id) return item;
      return {
        ...item,
        ownerApprovalStatus: nextStatus,
        buyerApproval:
          nextStatus === 'APPROVED_OWNER'
            ? ('APPROVED' as const)
            : nextStatus === 'REJECTED_OWNER'
              ? ('REJECTED' as const)
              : ('REVISION' as const),
        ...(nextPrice !== undefined ? { ownerRevisedPrice: nextPrice, unitPrice: nextPrice } : {}),
        ...(noteText !== undefined ? { ownerApprovalNote: noteText } : {}),
        ownerReviewedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });

    const nextPayload: GarmentSopStatePayload = {
      ...sopData,
      quotationItems: nextQuotations,
      updatedAt: new Date().toISOString(),
    };

    try {
      const res = await fetch('/api/garment-sop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextPayload),
      });
      if (res.ok) {
        setSopData(nextPayload);
        setActionItemId(null);
        setActionMode(null);
        setActionNote('');
        setNotice(
          nextStatus === 'APPROVED_OWNER'
            ? `Quotation ${q.quotationNo} DISETUJUI — Sales dapat lanjut ke Fix Order!`
            : nextStatus === 'REVISE_PRICE_OWNER'
              ? `Revisi harga untuk ${q.quotationNo} terkirim ke Sales!`
              : `Quotation ${q.quotationNo} DITOLAK.`
        );
        setTimeout(() => setNotice(null), 4000);
        window.dispatchEvent(new CustomEvent('alhijaz-realtime-event', { detail: { type: 'GARMENT_SOP_UPDATE' } }));
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (waitingQuotations.length === 0 && !notice) return null;

  return (
    <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-4 sm:p-5 space-y-3 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
            <BellRing className="h-4 w-4 animate-pulse" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Notifikasi Approval Quotation Order Baru ({waitingQuotations.length})
              </h3>
              {isSaving && <RefreshCw className="h-3.5 w-3.5 animate-spin text-orange-600" />}
            </div>
            <p className="text-xs text-slate-600">
              Order baru wajib persetujuan Owner sebelum lanjut ke Fix Order / PO.
            </p>
          </div>
        </div>

        {onOpenQuotations && (
          <button
            type="button"
            onClick={onOpenQuotations}
            className="h-8 px-3 rounded-lg border border-orange-300 bg-white hover:bg-orange-50 text-orange-900 text-xs font-semibold cursor-pointer"
          >
            Buka Daftar Quotation
          </button>
        )}
      </div>

      {notice && (
        <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          {notice}
        </div>
      )}

      <div className="space-y-2.5">
        {waitingQuotations.map((q) => {
          const isEditingThis = actionItemId === q.id;
          return (
            <div
              key={q.id}
              className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">{q.quotationNo}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                      Rev #{q.revisionNo || 1}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-bold">
                      {q.businessModel || 'CMT'} &bull; ORDER BARU
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {q.articleName} &mdash; <span className="font-semibold text-slate-700">{q.buyerName}</span>
                  </div>
                  <div className="text-slate-600">
                    Qty: <b>{q.estimatedQty.toLocaleString('id-ID')} Pcs</b> &bull; Harga Diajukan:{' '}
                    <b className="text-orange-700">{formatRupiah(q.unitPrice)}/pcs</b>
                    {(q.estHppPerPcs || 0) > 0 && (
                      <>
                        {' '}
                        &bull; Est. HPP: <b>{formatRupiah(q.estHppPerPcs || 0)}/pcs</b>
                      </>
                    )}{' '}
                    &bull; Kirim: <b>{q.targetDeliveryDate || '-'}</b>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleDecision(q, 'APPROVED_OWNER')}
                    className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Setujui (ACC)</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      setActionItemId(q.id);
                      setActionMode('revise');
                      setRevisedPrice(q.unitPrice);
                      setActionNote('');
                    }}
                    className="h-8 px-3 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Revisi Harga</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      setActionItemId(q.id);
                      setActionMode('reject');
                      setActionNote('');
                    }}
                    className="h-8 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Tolak</span>
                  </button>
                </div>
              </div>

              {isEditingThis && actionMode === 'revise' && (
                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-end gap-2 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Harga Revisi Owner (Rp/Pcs)
                    </label>
                    <input
                      type="number"
                      value={revisedPrice}
                      onChange={(e) => setRevisedPrice(Number(e.target.value) || 0)}
                      className="w-40 h-8 px-2.5 rounded-lg border border-amber-300 font-mono font-bold"
                    />
                  </div>
                  <div className="flex-1 min-w-[200px]">
                    <label className="block font-semibold text-slate-600 mb-1">
                      Catatan Revisi untuk Sales
                    </label>
                    <input
                      type="text"
                      placeholder="Misal: Naikkan harga jadi Rp 25.000 karena bahan tebal..."
                      value={actionNote}
                      onChange={(e) => setActionNote(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDecision(q, 'REVISE_PRICE_OWNER', revisedPrice, actionNote)}
                    className="h-8 px-3.5 rounded-lg bg-amber-600 text-white font-bold cursor-pointer"
                  >
                    Kirim Revisi Harga
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionItemId(null);
                      setActionMode(null);
                    }}
                    className="h-8 px-3 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              )}

              {isEditingThis && actionMode === 'reject' && (
                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-end gap-2 text-xs">
                  <div className="flex-1 min-w-[220px]">
                    <label className="block font-semibold text-rose-700 mb-1">
                      Alasan Penolakan Owner
                    </label>
                    <input
                      type="text"
                      placeholder="Misal: Kapasitas line penuh / Harga tidak masuk HPP..."
                      value={actionNote}
                      onChange={(e) => setActionNote(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-lg border border-rose-200"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDecision(q, 'REJECTED_OWNER', undefined, actionNote)}
                    className="h-8 px-3.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                  >
                    Konfirmasi Tolak
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionItemId(null);
                      setActionMode(null);
                    }}
                    className="h-8 px-3 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
