'use client';

import React, { useMemo, useState } from 'react';
import {
  Tag,
  Scissors,
  Flame,
  Package,
  Clock,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  ArrowRight,
  Truck,
} from 'lucide-react';
import {
  FinishingHourlyLogItem,
  FinishingPackingRecord,
  GarmentSopOrder,
} from '@/lib/garmentSopTypes';
import { GudangWarehouseSortingPanel } from './GudangWarehouseSortingPanel';

const HOUR_SLOTS = [
  '08:00 - 09:00',
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '13:00 - 14:00',
  '14:00 - 15:00',
  '15:00 - 16:00',
  '16:00 - 17:00',
];

interface FinishingFourStageWorkbenchProps {
  selectedOrder: GarmentSopOrder;
  record: FinishingPackingRecord;
  onPatchRecord: (patch: Partial<FinishingPackingRecord>, notice?: string) => void;
}

export const FinishingFourStageWorkbench: React.FC<FinishingFourStageWorkbenchProps> = ({
  selectedOrder,
  record,
  onPatchRecord,
}) => {
  const hourlyLogs = useMemo(() => record.finishingHourlyLogs || [], [record.finishingHourlyLogs]);
  const estQty = Math.max(1, selectedOrder.estimatedQty || 1);

  const [newLog, setNewLog] = useState({
    stage: 'BUANG_BENANG' as FinishingHourlyLogItem['stage'],
    hourSlot: HOUR_SLOTS[0],
    operatorName: '',
    targetPerHour: 40,
    actualQty: 40,
    notes: '',
  });

  const pct = (val: number) => Math.min(100, Math.round((Math.max(0, val) / estQty) * 100));

  const handleAddFinishingLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLog.operatorName.trim()) return;

    const item: FinishingHourlyLogItem = {
      id: `fhl-${Date.now()}`,
      stage: newLog.stage,
      date: new Date().toISOString().slice(0, 10),
      hourSlot: newLog.hourSlot,
      operatorName: newLog.operatorName.trim(),
      targetPerHour: Math.max(1, Number(newLog.targetPerHour) || 1),
      actualQty: Math.max(0, Number(newLog.actualQty) || 0),
      notes: newLog.notes.trim(),
    };

    const nextLogs = [item, ...hourlyLogs];
    const sumBuangBenang = nextLogs
      .filter((l) => l.stage === 'BUANG_BENANG')
      .reduce((s, l) => s + l.actualQty, 0);
    const sumSetrika = nextLogs
      .filter((l) => l.stage === 'SETRIKA')
      .reduce((s, l) => s + l.actualQty, 0);

    onPatchRecord(
      {
        finishingHourlyLogs: nextLogs,
        ...(newLog.stage === 'BUANG_BENANG'
          ? { buangBenangQty: Math.max(sumBuangBenang, record.buangBenangQty + item.actualQty) }
          : { setrikaQty: Math.max(sumSetrika, record.setrikaQty + item.actualQty) }),
      },
      `Log Target/Jam ${newLog.stage === 'BUANG_BENANG' ? 'Buang Benang' : 'Setrika'} (${item.actualQty}/${item.targetPerHour} pcs) disimpan`
    );
    setNewLog({ ...newLog, notes: '' });
  };

  const handleDeleteLog = (id: string) => {
    const nextLogs = hourlyLogs.filter((l) => l.id !== id);
    onPatchRecord({ finishingHourlyLogs: nextLogs });
  };

  const stageStats = useMemo(() => {
    const bbLogs = hourlyLogs.filter((l) => l.stage === 'BUANG_BENANG');
    const stLogs = hourlyLogs.filter((l) => l.stage === 'SETRIKA');
    const bbTarget = bbLogs.reduce((s, l) => s + l.targetPerHour, 0);
    const bbActual = bbLogs.reduce((s, l) => s + l.actualQty, 0);
    const stTarget = stLogs.reduce((s, l) => s + l.targetPerHour, 0);
    const stActual = stLogs.reduce((s, l) => s + l.actualQty, 0);
    return {
      bbRate: bbTarget > 0 ? Math.round((bbActual / bbTarget) * 100) : 0,
      stRate: stTarget > 0 ? Math.round((stActual / stTarget) * 100) : 0,
      bbCount: bbLogs.length,
      stCount: stLogs.length,
    };
  }, [hourlyLogs]);

  return (
    <div className="space-y-5">
      {/* HEADER PIPELINE 4 STASIUN BERJENJANG */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              Custom SOP Finishing 4 Tahap Berjenjang &bull; {selectedOrder.code}
            </span>
            <h4 className="text-sm sm:text-base font-bold text-slate-900">
              Alur Stasiun: Pemasangan Aksesoris &rarr; Buang Benang &rarr; Setrika &rarr; Lipat &amp; Packing
            </h4>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer print:hidden"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Form Finishing 4 Tahap
          </button>
        </div>

        {/* Visual 4 Stations Sequential Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* TAHAP 1: PEMASANGAN AKSESORIS */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-black text-orange-700 uppercase">
                <Tag className="h-3.5 w-3.5" /> Tahap 1
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 hidden lg:inline" />
            </div>
            <p className="text-xs font-bold text-slate-900">Pemasangan Aksesoris</p>
            <input
              type="number"
              min={0}
              value={record.accessoriesQty}
              onChange={(e) =>
                onPatchRecord({ accessoriesQty: Number(e.target.value) || 0 }, 'Output Tahap 1 disimpan')
              }
              className="erp-input text-xs font-mono font-bold py-1.5"
            />
            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-600 mb-0.5">
                <span>
                  {record.accessoriesQty} / {estQty} Pcs
                </span>
                <span>{pct(record.accessoriesQty)}%</span>
              </div>
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-orange-600 rounded-full" style={{ width: `${pct(record.accessoriesQty)}%` }} />
              </div>
            </div>
          </div>

          {/* TAHAP 2: BUANG BENANG (TARGET/JAM) */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-black text-orange-700 uppercase">
                <Scissors className="h-3.5 w-3.5" /> Tahap 2
              </span>
              <span className="text-[10px] font-bold text-slate-500">Target/Jam</span>
            </div>
            <p className="text-xs font-bold text-slate-900">Buang Benang (Trimming)</p>
            <input
              type="number"
              min={0}
              value={record.buangBenangQty}
              onChange={(e) =>
                onPatchRecord({ buangBenangQty: Number(e.target.value) || 0 }, 'Output Tahap 2 disimpan')
              }
              className="erp-input text-xs font-mono font-bold py-1.5"
            />
            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-600 mb-0.5">
                <span>
                  {record.buangBenangQty} / {estQty} Pcs
                </span>
                <span>{pct(record.buangBenangQty)}%</span>
              </div>
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-orange-600 rounded-full" style={{ width: `${pct(record.buangBenangQty)}%` }} />
              </div>
            </div>
          </div>

          {/* TAHAP 3: SETRIKA (TARGET/JAM) */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-black text-orange-700 uppercase">
                <Flame className="h-3.5 w-3.5" /> Tahap 3
              </span>
              <span className="text-[10px] font-bold text-slate-500">Target/Jam</span>
            </div>
            <p className="text-xs font-bold text-slate-900">Setrika / Steam Uap</p>
            <input
              type="number"
              min={0}
              value={record.setrikaQty}
              onChange={(e) =>
                onPatchRecord({ setrikaQty: Number(e.target.value) || 0 }, 'Output Tahap 3 disimpan')
              }
              className="erp-input text-xs font-mono font-bold py-1.5"
            />
            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-600 mb-0.5">
                <span>
                  {record.setrikaQty} / {estQty} Pcs
                </span>
                <span>{pct(record.setrikaQty)}%</span>
              </div>
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-orange-600 rounded-full" style={{ width: `${pct(record.setrikaQty)}%` }} />
              </div>
            </div>
          </div>

          {/* TAHAP 4: LIPAT & PACKING */}
          <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-700 uppercase">
                <Package className="h-3.5 w-3.5" /> Tahap 4
              </span>
              <span className="text-[10px] font-bold text-emerald-700">Final</span>
            </div>
            <p className="text-xs font-bold text-slate-900">Lipat Plastik &amp; Packing</p>
            <input
              type="number"
              min={0}
              value={record.lipatPlastikQty}
              onChange={(e) =>
                onPatchRecord({ lipatPlastikQty: Number(e.target.value) || 0 }, 'Output Tahap 4 disimpan')
              }
              className="erp-input text-xs font-mono font-bold py-1.5 bg-white"
            />
            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-700 mb-0.5">
                <span>
                  {record.lipatPlastikQty} / {estQty} Pcs
                </span>
                <span>{pct(record.lipatPlastikQty)}%</span>
              </div>
              <div className="h-1.5 w-full bg-emerald-200 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct(record.lipatPlastikQty)}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LOG TARGET PER JAM KHUSUS BUANG BENANG & SETRIKA */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Pencatatan Target/Jam Stasiun Buang Benang &amp; Setrika
              </h4>
              <p className="text-xs text-slate-500">
                Pantau produktivitas per jam agar laju Buang Benang dan Setrika seimbang menuju Packing.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold">
              Buang Benang: {stageStats.bbCount > 0 ? `${stageStats.bbRate}% Target` : 'Belum Log'}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold">
              Setrika: {stageStats.stCount > 0 ? `${stageStats.stRate}% Target` : 'Belum Log'}
            </span>
          </div>
        </div>

        <form
          onSubmit={handleAddFinishingLog}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs print:hidden"
        >
          <div className="sm:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Stasiun Finishing</label>
            <select
              value={newLog.stage}
              onChange={(e) =>
                setNewLog({ ...newLog, stage: e.target.value as FinishingHourlyLogItem['stage'] })
              }
              className="erp-input text-xs font-bold"
            >
              <option value="BUANG_BENANG">Tahap 2: Buang Benang (Target/Jam)</option>
              <option value="SETRIKA">Tahap 3: Setrika / Steam (Target/Jam)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Slot Jam</label>
            <select
              value={newLog.hourSlot}
              onChange={(e) => setNewLog({ ...newLog, hourSlot: e.target.value })}
              className="erp-input text-xs font-mono font-bold"
            >
              {HOUR_SLOTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Petugas</label>
            <input
              type="text"
              required
              value={newLog.operatorName}
              onChange={(e) => setNewLog({ ...newLog, operatorName: e.target.value })}
              placeholder="Nama..."
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Target / Aktual</label>
            <div className="flex gap-1.5">
              <input
                type="number"
                min={1}
                value={newLog.targetPerHour}
                onChange={(e) => setNewLog({ ...newLog, targetPerHour: Number(e.target.value) })}
                className="erp-input text-xs"
                title="Target/Jam"
              />
              <input
                type="number"
                min={0}
                value={newLog.actualQty}
                onChange={(e) => setNewLog({ ...newLog, actualQty: Number(e.target.value) })}
                className="erp-input text-xs font-bold text-orange-700"
                title="Aktual Pcs"
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Catatan</label>
            <input
              type="text"
              value={newLog.notes}
              onChange={(e) => setNewLog({ ...newLog, notes: e.target.value })}
              placeholder="Opsional..."
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
              title="Catat Log Finishing"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                <th className="px-3.5 py-2.5">Stasiun</th>
                <th className="px-3.5 py-2.5">Jam</th>
                <th className="px-3.5 py-2.5">Petugas</th>
                <th className="px-3.5 py-2.5 text-right">Target / Jam</th>
                <th className="px-3.5 py-2.5 text-right">Aktual</th>
                <th className="px-3.5 py-2.5">Capaian</th>
                <th className="px-3.5 py-2.5 text-right print:hidden">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {hourlyLogs.map((log) => {
                const ratio = log.targetPerHour > 0 ? Math.round((log.actualQty / log.targetPerHour) * 100) : 0;
                return (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-2 font-bold text-slate-800">
                      {log.stage === 'BUANG_BENANG' ? 'Buang Benang' : 'Setrika / Steam'}
                    </td>
                    <td className="px-3.5 py-2 font-mono font-semibold text-orange-700">{log.hourSlot}</td>
                    <td className="px-3.5 py-2 font-semibold text-slate-900">{log.operatorName}</td>
                    <td className="px-3.5 py-2 text-right text-slate-600">{log.targetPerHour}</td>
                    <td className="px-3.5 py-2 text-right font-black text-slate-900">{log.actualQty}</td>
                    <td className="px-3.5 py-2">
                      <span
                        className={`px-2 py-0.5 rounded font-bold border ${
                          ratio >= 100
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {ratio}%
                      </span>
                    </td>
                    <td className="px-3.5 py-2 text-right print:hidden">
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(log.id)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {hourlyLogs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-4 text-center text-slate-500">
                    Belum ada log Target/Jam Buang Benang &amp; Setrika.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <GudangWarehouseSortingPanel
        selectedOrder={selectedOrder}
        record={record}
        onPatchRecord={onPatchRecord}
      />

      {/* PANEL PACKING KARUNG, RAK GUDANG & SIAP KIRIM (SINKRON SHIPMENT LIST) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Truck className="h-4 w-4 text-orange-600" />
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Data Gudang, Packing Karung &amp; Kesiapan Shipment
            </h4>
            <p className="text-xs text-slate-500">
              Data ini langsung tersinkron ke <strong>Order Management &rarr; Shipment List</strong> untuk cetak Surat Jalan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs sm:text-sm">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {record.businessModel === 'BRAND' ? 'Barcode PO Brand' : 'Kode Karung Packing CMT'}
            </label>
            <input
              type="text"
              value={record.businessModel === 'BRAND' ? record.brandPoBarcode : record.sackCode}
              onChange={(e) =>
                onPatchRecord(
                  record.businessModel === 'BRAND'
                    ? { brandPoBarcode: e.target.value }
                    : { sackCode: e.target.value },
                  'Kode gudang/karung disimpan'
                )
              }
              className="erp-input font-mono font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Lokasi Rak Barang Jadi</label>
            <input
              type="text"
              value={record.rackLocation}
              onChange={(e) => onPatchRecord({ rackLocation: e.target.value }, 'Lokasi rak barang jadi disimpan')}
              placeholder="Rak B-2"
              className="erp-input"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Total Qty Terpacking (Pcs)</label>
            <input
              type="number"
              min={0}
              value={record.sackTotalQty}
              onChange={(e) =>
                onPatchRecord({ sackTotalQty: Number(e.target.value) || 0 }, 'Qty terpacking disimpan')
              }
              className="erp-input font-mono font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Rincian Size di Karung</label>
            <input
              type="text"
              value={record.sackSizeBreakdown}
              onChange={(e) => onPatchRecord({ sackSizeBreakdown: e.target.value })}
              placeholder="S(20), M(40), L(40)..."
              className="erp-input text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Warna di Karung</label>
            <input
              type="text"
              value={record.sackColor}
              onChange={(e) => onPatchRecord({ sackColor: e.target.value })}
              className="erp-input text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Penerima / Buyer / Distributor</label>
            <input
              type="text"
              value={record.sackBuyerOrDistributor || selectedOrder.buyerName}
              onChange={(e) => onPatchRecord({ sackBuyerOrDistributor: e.target.value })}
              className="erp-input text-xs"
            />
          </div>
        </div>

        <label className="flex items-center justify-between p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 cursor-pointer">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <div>
              <span className="font-bold text-slate-900 block text-sm">
                Status Gudang: Siap Dilakukan Pengiriman (Ready for Shipment)
              </span>
              <span className="text-xs text-slate-600">
                Centang jika Finishing 4 Tahap &amp; Packing sudah tuntas — otomatis muncul Siap Kirim di Shipment List.
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={record.readyForShipment}
            onChange={(e) =>
              onPatchRecord({ readyForShipment: e.target.checked }, 'Status siap kirim diperbarui')
            }
            className="h-5 w-5 accent-emerald-600"
          />
        </label>
      </div>
    </div>
  );
};
