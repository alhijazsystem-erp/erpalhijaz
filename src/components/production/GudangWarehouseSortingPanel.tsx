'use client';

import React, { useMemo, useState } from 'react';
import {
  PackageCheck,
  QrCode,
  Tag,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  X,
  Building2,
  Package,
} from 'lucide-react';
import {
  BrandPoScanItem,
  CmtSackLabelItem,
  FinishingPackingRecord,
  GarmentSopOrder,
  OrderBusinessModel,
  PackingResultEntry,
} from '@/lib/garmentSopTypes';

interface SackLabelPrintModalProps {
  labelItem: CmtSackLabelItem | null;
  orderCode: string;
  productName: string;
  onClose: () => void;
}

export const SackLabelPrintModal: React.FC<SackLabelPrintModalProps> = ({
  labelItem,
  orderCode,
  productName,
  onClose,
}) => {
  if (!labelItem) return null;

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 print:p-0 print:bg-white">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden print:shadow-none print:border-2 print:border-slate-900">
        <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200 print:hidden">
          <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Tag className="h-4 w-4 text-orange-600" /> Preview Label Karung CMT
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" /> Cetak Label
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4 text-slate-900">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
            <div>
              <p className="text-base font-black tracking-tight">AL HIJAZ GARMENT</p>
              <p className="text-[11px] font-semibold text-slate-500">LABEL KARUNG PACKING CMT</p>
            </div>
            <span className="px-2.5 py-1 rounded bg-slate-900 text-white font-mono text-xs font-black">
              {labelItem.sackCode}
            </span>
          </div>

          <div className="space-y-2.5 text-sm">
            <div>
              <span className="text-[11px] font-bold uppercase text-slate-500 block">Buyer / Distributor</span>
              <p className="text-lg font-black text-slate-900">{labelItem.buyerOrDistributor}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <span className="text-[11px] font-bold uppercase text-slate-500 block">Ref Order &amp; Artikel</span>
                <p className="font-bold text-xs text-slate-900">{orderCode}</p>
                <p className="text-xs text-slate-600">{productName}</p>
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase text-slate-500 block">Warna Kain</span>
                <p className="font-bold text-sm text-orange-700">{labelItem.colorName}</p>
              </div>
            </div>
            <div className="grid grid-cols-12 gap-3 items-center border-2 border-slate-900 rounded-xl p-3">
              <div className="col-span-8">
                <span className="text-[11px] font-bold uppercase text-slate-500 block">Rincian Size</span>
                <p className="font-bold text-sm text-slate-900">{labelItem.sizeBreakdown}</p>
              </div>
              <div className="col-span-4 text-right border-l border-slate-300 pl-3">
                <span className="text-[11px] font-bold uppercase text-slate-500 block">Total Qty</span>
                <p className="text-2xl font-black text-slate-900">{labelItem.qtyPcs}</p>
                <span className="text-[10px] font-bold text-slate-500 uppercase">Pcs</span>
              </div>
            </div>
            {labelItem.notes && (
              <p className="text-xs text-slate-600">
                <span className="font-bold">Catatan:</span> {labelItem.notes}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface GudangWarehouseSortingPanelProps {
  selectedOrder: GarmentSopOrder;
  record: FinishingPackingRecord;
  onPatchRecord: (patch: Partial<FinishingPackingRecord>, notice?: string) => void;
}

export const GudangWarehouseSortingPanel: React.FC<GudangWarehouseSortingPanelProps> = ({
  selectedOrder,
  record,
  onPatchRecord,
}) => {
  const packingResults = useMemo(() => record.packingResults || [], [record.packingResults]);
  const brandPoScans = useMemo(() => record.brandPoScans || [], [record.brandPoScans]);
  const cmtSacks = useMemo(() => record.cmtSacks || [], [record.cmtSacks]);

  const [printingLabel, setPrintingLabel] = useState<CmtSackLabelItem | null>(null);

  const [newPacking, setNewPacking] = useState({
    boxOrSackCode: `PKG-${selectedOrder.code}-${packingResults.length + 1}`,
    sizeBreakdown: 'S(20), M(40), L(40)',
    colorName: 'Emerald Green',
    qtyPcs: 100,
    checkerName: 'Staff Gudang',
  });

  const [newBrandScan, setNewBrandScan] = useState({
    barcodePo: record.brandPoBarcode || `PO-DST-${Date.now().toString().slice(-4)}`,
    distributorName: record.distributorName || 'Distributor Pusat Jakarta',
    articleName: selectedOrder.productName,
    qtyPcs: 50,
    rackCode: record.rackLocation || 'Rak Brand-1',
  });

  const [newCmtSack, setNewCmtSack] = useState({
    sackCode: `KRG-${selectedOrder.code}-${String(cmtSacks.length + 1).padStart(2, '0')}`,
    buyerOrDistributor: record.sackBuyerOrDistributor || selectedOrder.buyerName,
    sizeBreakdown: record.sackSizeBreakdown || 'M(50), L(50)',
    colorName: record.sackColor || 'Mix',
    qtyPcs: 100,
    notes: '',
  });

  const handleAddPackingResult = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(1, Number(newPacking.qtyPcs) || 1);
    const entry: PackingResultEntry = {
      id: `pkg-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      boxOrSackCode: newPacking.boxOrSackCode.trim() || `PKG-${packingResults.length + 1}`,
      sizeBreakdown: newPacking.sizeBreakdown.trim() || '-',
      colorName: newPacking.colorName.trim() || '-',
      qtyPcs: qty,
      checkerName: newPacking.checkerName.trim() || 'Gudang',
      verified: true,
    };
    const nextResults = [entry, ...packingResults];
    const totalPacked = nextResults.reduce((s, r) => s + r.qtyPcs, 0);
    onPatchRecord(
      {
        packingResults: nextResults,
        sackTotalQty: Math.max(totalPacked, record.sackTotalQty),
        lipatPlastikQty: Math.max(totalPacked, record.lipatPlastikQty),
      },
      `Form Hasil Packing (${entry.boxOrSackCode} • ${qty} pcs) tercatat`
    );
    setNewPacking({
      ...newPacking,
      boxOrSackCode: `PKG-${selectedOrder.code}-${nextResults.length + 1}`,
    });
  };

  const handleAddBrandPoScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandScan.barcodePo.trim() || !newBrandScan.distributorName.trim()) return;
    const item: BrandPoScanItem = {
      id: `bpo-${Date.now()}`,
      scannedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      barcodePo: newBrandScan.barcodePo.trim().toUpperCase(),
      distributorName: newBrandScan.distributorName.trim(),
      articleName: newBrandScan.articleName.trim() || selectedOrder.productName,
      qtyPcs: Math.max(1, Number(newBrandScan.qtyPcs) || 1),
      rackCode: newBrandScan.rackCode.trim() || 'Rak Brand-1',
    };
    const nextScans = [item, ...brandPoScans];
    onPatchRecord(
      {
        brandPoScans: nextScans,
        brandPoBarcode: item.barcodePo,
        distributorName: item.distributorName,
        rackLocation: item.rackCode,
      },
      `Scan Barcode PO Brand ${item.barcodePo} (${item.distributorName}) tersimpan`
    );
    setNewBrandScan({
      ...newBrandScan,
      barcodePo: `PO-DST-${Math.floor(1000 + Math.random() * 9000)}`,
    });
  };

  const handleAddCmtSack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCmtSack.sackCode.trim() || !newCmtSack.buyerOrDistributor.trim()) return;
    const item: CmtSackLabelItem = {
      id: `sack-${Date.now()}`,
      sackCode: newCmtSack.sackCode.trim().toUpperCase(),
      buyerOrDistributor: newCmtSack.buyerOrDistributor.trim(),
      sizeBreakdown: newCmtSack.sizeBreakdown.trim() || '-',
      colorName: newCmtSack.colorName.trim() || '-',
      qtyPcs: Math.max(1, Number(newCmtSack.qtyPcs) || 1),
      notes: newCmtSack.notes.trim() || undefined,
    };
    const nextSacks = [item, ...cmtSacks];
    const totalSacksQty = nextSacks.reduce((s, k) => s + k.qtyPcs, 0);
    onPatchRecord(
      {
        cmtSacks: nextSacks,
        sackCode: item.sackCode,
        sackBuyerOrDistributor: item.buyerOrDistributor,
        sackSizeBreakdown: item.sizeBreakdown,
        sackColor: item.colorName,
        sackTotalQty: Math.max(totalSacksQty, record.sackTotalQty),
      },
      `Karung CMT ${item.sackCode} (${item.qtyPcs} pcs) siap cetak label`
    );
    setNewCmtSack({
      ...newCmtSack,
      sackCode: `KRG-${selectedOrder.code}-${String(nextSacks.length + 1).padStart(2, '0')}`,
      notes: '',
    });
  };

  const distributorTotals = useMemo(() => {
    const map = new Map<string, number>();
    brandPoScans.forEach((b) => {
      map.set(b.distributorName, (map.get(b.distributorName) || 0) + b.qtyPcs);
    });
    return Array.from(map.entries());
  }, [brandPoScans]);

  return (
    <div className="space-y-5">
      {/* 1. FORM HASIL PACKING */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">1. Form Hasil Packing</h4>
              <p className="text-xs text-slate-500">
                Pencatatan fisik hasil lipat &amp; packing per box/karung sebelum dipilah ke jalur Brand atau CMT.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-xs font-bold">
            Total Packing: {packingResults.reduce((s, r) => s + r.qtyPcs, 0)} Pcs
          </span>
        </div>

        <form
          onSubmit={handleAddPackingResult}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs print:hidden"
        >
          <div className="sm:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Kode Box / Karung</label>
            <input
              type="text"
              required
              value={newPacking.boxOrSackCode}
              onChange={(e) => setNewPacking({ ...newPacking, boxOrSackCode: e.target.value })}
              className="erp-input text-xs font-mono font-bold"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Rincian Size</label>
            <input
              type="text"
              value={newPacking.sizeBreakdown}
              onChange={(e) => setNewPacking({ ...newPacking, sizeBreakdown: e.target.value })}
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Warna</label>
            <input
              type="text"
              value={newPacking.colorName}
              onChange={(e) => setNewPacking({ ...newPacking, colorName: e.target.value })}
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block font-semibold text-slate-700 mb-1">Qty</label>
            <input
              type="number"
              min={1}
              value={newPacking.qtyPcs}
              onChange={(e) => setNewPacking({ ...newPacking, qtyPcs: Number(e.target.value) })}
              className="erp-input text-xs font-bold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Petugas Packing</label>
            <input
              type="text"
              value={newPacking.checkerName}
              onChange={(e) => setNewPacking({ ...newPacking, checkerName: e.target.value })}
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
              title="Catat Form Hasil Packing"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                <th className="px-3.5 py-2.5">Tanggal &amp; Kode</th>
                <th className="px-3.5 py-2.5">Rincian Size</th>
                <th className="px-3.5 py-2.5">Warna</th>
                <th className="px-3.5 py-2.5 text-right">Qty</th>
                <th className="px-3.5 py-2.5">Petugas</th>
                <th className="px-3.5 py-2.5 text-right print:hidden">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {packingResults.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2">
                    <span className="font-mono font-bold text-orange-700">{r.boxOrSackCode}</span>
                    <span className="block text-[10px] text-slate-400">{r.date}</span>
                  </td>
                  <td className="px-3.5 py-2 font-semibold text-slate-800">{r.sizeBreakdown}</td>
                  <td className="px-3.5 py-2 text-slate-700">{r.colorName}</td>
                  <td className="px-3.5 py-2 text-right font-black text-slate-900">{r.qtyPcs} pcs</td>
                  <td className="px-3.5 py-2 text-slate-600">{r.checkerName}</td>
                  <td className="px-3.5 py-2 text-right print:hidden">
                    <button
                      type="button"
                      onClick={() =>
                        onPatchRecord({ packingResults: packingResults.filter((x) => x.id !== r.id) })
                      }
                      className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {packingResults.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-4 text-center text-slate-500">
                    Belum ada pencatatan Form Hasil Packing untuk order ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. PEMILAHAN PRODUK BRAND (SCAN BARCODE PO PER DISTRIBUTOR) VS PRODUK CMT (KARUNG + LABEL KARUNG) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              2. Pemilahan Jalur Gudang (Brand vs CMT)
            </span>
            <h4 className="text-sm sm:text-base font-bold text-slate-900">
              Pilih Mode Jalur: Produk Brand (Scan Barcode PO) atau Produk CMT (Karung &amp; Label)
            </h4>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold shrink-0">
            <button
              type="button"
              onClick={() =>
                onPatchRecord({ businessModel: 'BRAND' as OrderBusinessModel }, 'Jalur Gudang diatur ke Produk BRAND')
              }
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                record.businessModel === 'BRAND'
                  ? 'bg-[#2A1810] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Produk BRAND (PO Distributor)
            </button>
            <button
              type="button"
              onClick={() =>
                onPatchRecord({ businessModel: 'CMT' as OrderBusinessModel }, 'Jalur Gudang diatur ke Produk CMT')
              }
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                record.businessModel === 'CMT'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Produk CMT (Karung &amp; Label)
            </button>
          </div>
        </div>

        {/* JALUR A: PRODUK BRAND -> SCAN BARCODE PO PER DISTRIBUTOR */}
        {record.businessModel === 'BRAND' ? (
          <div className="space-y-4">
            {distributorTotals.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {distributorTotals.map(([dist, qty]) => (
                  <span
                    key={dist}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900 text-white text-xs font-bold"
                  >
                    <Building2 className="h-3.5 w-3.5 text-orange-400" />
                    {dist}: {qty} Pcs
                  </span>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddBrandPoScan}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs print:hidden"
            >
              <div className="sm:col-span-3">
                <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <QrCode className="h-3.5 w-3.5 text-orange-600" /> Scan Barcode PO
                </label>
                <input
                  type="text"
                  required
                  value={newBrandScan.barcodePo}
                  onChange={(e) => setNewBrandScan({ ...newBrandScan, barcodePo: e.target.value })}
                  placeholder="Scan / Ketik Barcode PO..."
                  className="erp-input text-xs font-mono font-bold"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-semibold text-slate-700 mb-1">Distributor Tujuan</label>
                <input
                  type="text"
                  required
                  value={newBrandScan.distributorName}
                  onChange={(e) => setNewBrandScan({ ...newBrandScan, distributorName: e.target.value })}
                  className="erp-input text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Rak Brand</label>
                <input
                  type="text"
                  value={newBrandScan.rackCode}
                  onChange={(e) => setNewBrandScan({ ...newBrandScan, rackCode: e.target.value })}
                  className="erp-input text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Qty PO (Pcs)</label>
                <input
                  type="number"
                  min={1}
                  value={newBrandScan.qtyPcs}
                  onChange={(e) => setNewBrandScan({ ...newBrandScan, qtyPcs: Number(e.target.value) })}
                  className="erp-input text-xs font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <QrCode className="h-3.5 w-3.5" /> Scan &amp; Pilah
                </button>
              </div>
            </form>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                    <th className="px-3.5 py-2.5">Barcode PO</th>
                    <th className="px-3.5 py-2.5">Distributor</th>
                    <th className="px-3.5 py-2.5">Artikel</th>
                    <th className="px-3.5 py-2.5">Rak</th>
                    <th className="px-3.5 py-2.5 text-right">Qty</th>
                    <th className="px-3.5 py-2.5">Waktu Scan</th>
                    <th className="px-3.5 py-2.5 text-right print:hidden">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {brandPoScans.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-3.5 py-2 font-mono font-bold text-orange-700">{b.barcodePo}</td>
                      <td className="px-3.5 py-2 font-bold text-slate-900">{b.distributorName}</td>
                      <td className="px-3.5 py-2 text-slate-700">{b.articleName}</td>
                      <td className="px-3.5 py-2 font-semibold text-slate-700">{b.rackCode}</td>
                      <td className="px-3.5 py-2 text-right font-black">{b.qtyPcs} pcs</td>
                      <td className="px-3.5 py-2 font-mono text-slate-500">{b.scannedAt}</td>
                      <td className="px-3.5 py-2 text-right print:hidden">
                        <button
                          type="button"
                          onClick={() =>
                            onPatchRecord({ brandPoScans: brandPoScans.filter((x) => x.id !== b.id) })
                          }
                          className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {brandPoScans.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-5 text-center text-slate-500">
                        Belum ada scan Barcode PO Distributor untuk Produk Brand.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* JALUR B: PRODUK CMT -> PACKING KE KARUNG + CETAK LABEL KARUNG */
          <div className="space-y-4">
            <form
              onSubmit={handleAddCmtSack}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs print:hidden"
            >
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Kode Karung</label>
                <input
                  type="text"
                  required
                  value={newCmtSack.sackCode}
                  onChange={(e) => setNewCmtSack({ ...newCmtSack, sackCode: e.target.value })}
                  className="erp-input text-xs font-mono font-bold"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-semibold text-slate-700 mb-1">Buyer / Distributor</label>
                <input
                  type="text"
                  required
                  value={newCmtSack.buyerOrDistributor}
                  onChange={(e) => setNewCmtSack({ ...newCmtSack, buyerOrDistributor: e.target.value })}
                  className="erp-input text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-semibold text-slate-700 mb-1">Size Breakdown</label>
                <input
                  type="text"
                  value={newCmtSack.sizeBreakdown}
                  onChange={(e) => setNewCmtSack({ ...newCmtSack, sizeBreakdown: e.target.value })}
                  className="erp-input text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Warna</label>
                <input
                  type="text"
                  value={newCmtSack.colorName}
                  onChange={(e) => setNewCmtSack({ ...newCmtSack, colorName: e.target.value })}
                  className="erp-input text-xs"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="block font-semibold text-slate-700 mb-1">Qty</label>
                <input
                  type="number"
                  min={1}
                  value={newCmtSack.qtyPcs}
                  onChange={(e) => setNewCmtSack({ ...newCmtSack, qtyPcs: Number(e.target.value) })}
                  className="erp-input text-xs font-bold"
                />
              </div>
              <div className="sm:col-span-1">
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                  title="Tambah Karung CMT"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </form>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                    <th className="px-3.5 py-2.5">Kode Karung</th>
                    <th className="px-3.5 py-2.5">Buyer / Distributor</th>
                    <th className="px-3.5 py-2.5">Rincian Size</th>
                    <th className="px-3.5 py-2.5">Warna</th>
                    <th className="px-3.5 py-2.5 text-right">Qty</th>
                    <th className="px-3.5 py-2.5 text-right">Label Karung &amp; Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cmtSacks.map((k) => (
                    <tr key={k.id} className="hover:bg-slate-50/70">
                      <td className="px-3.5 py-2 font-mono font-bold text-orange-700">{k.sackCode}</td>
                      <td className="px-3.5 py-2 font-bold text-slate-900">{k.buyerOrDistributor}</td>
                      <td className="px-3.5 py-2 text-slate-700">{k.sizeBreakdown}</td>
                      <td className="px-3.5 py-2 text-slate-700">{k.colorName}</td>
                      <td className="px-3.5 py-2 text-right font-black">{k.qtyPcs} pcs</td>
                      <td className="px-3.5 py-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPrintingLabel(k)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold cursor-pointer"
                          >
                            <Printer className="h-3 w-3" /> Cetak Label Karung
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onPatchRecord({ cmtSacks: cmtSacks.filter((x) => x.id !== k.id) })
                            }
                            className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer print:hidden"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {cmtSacks.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-5 text-center text-slate-500">
                        Belum ada karung packing CMT tercatat. Tambahkan karung di atas untuk mencetak Label Karung resmi.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <SackLabelPrintModal
        labelItem={printingLabel}
        orderCode={selectedOrder.code}
        productName={selectedOrder.productName}
        onClose={() => setPrintingLabel(null)}
      />
    </div>
  );
};
