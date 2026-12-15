'use client';

import React, { useState, useRef } from 'react';
import { 
  Printer, 
  X, 
  Truck, 
  Package, 
  Barcode as BarcodeIcon, 
  ShieldCheck, 
  Phone, 
  MapPin, 
  Building2, 
  Calendar, 
  Copy, 
  Check, 
  AlertCircle,
  Scissors,
  Umbrella,
  Layers,
  ChevronDown,
  Search
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { CourierOption, ShippingPaymentMethod } from '@/lib/types';
import { triggerPrintDocument } from '@/lib/printPdfHelper';

interface ShippingLabelModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder;
  allOrders?: MockOrder[];
  onSelectOrder?: (order: MockOrder) => void;
  onSaveShippingInfo?: (orderId: string, courier: string, trackingNumber: string, address: string) => void;
}

// Komponen Barcode SVG sederhana dan presisi
function BarcodeSvg({ value, height = 40 }: { value: string; height?: number }) {
  // Hash sederhana untuk menghasilkan pola garis barcode realistis
  const bars: { width: number; isBlack: boolean }[] = [];
  bars.push({ width: 2, isBlack: true });
  bars.push({ width: 1, isBlack: false });
  bars.push({ width: 2, isBlack: true });

  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    const pattern = [(code % 3) + 1, ((code >> 1) % 2) + 1, ((code >> 2) % 3) + 1, 1];
    pattern.forEach((w, idx) => {
      bars.push({ width: w, isBlack: idx % 2 === 0 });
    });
    bars.push({ width: 1, isBlack: false });
  }

  bars.push({ width: 2, isBlack: true });
  bars.push({ width: 1, isBlack: false });
  bars.push({ width: 2, isBlack: true });

  const totalWidth = bars.reduce((acc, b) => acc + b.width, 0) * 2;

  let currentX = 0;
  return (
    <div className="flex flex-col items-center">
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${totalWidth} ${height}`}
        className="w-full max-w-[280px]"
        preserveAspectRatio="none"
      >
        {bars.map((bar, index) => {
          const rect = bar.isBlack ? (
            <rect key={index} x={currentX} y={0} width={bar.width * 2} height={height} fill="#000000" />
          ) : null;
          currentX += bar.width * 2;
          return rect;
        })}
      </svg>
      <span className="font-mono text-[10px] tracking-widest text-black font-bold mt-0.5">
        {value}
      </span>
    </div>
  );
}

export const ShippingLabelModal: React.FC<ShippingLabelModalProps> = ({
  isOpen,
  onClose,
  order: initialOrder,
  allOrders = [],
  onSelectOrder,
  onSaveShippingInfo,
}) => {
  const [activeOrder, setActiveOrder] = useState<MockOrder>(initialOrder);
  const [spkSearch, setSpkSearch] = useState<string>('');

  React.useEffect(() => {
    setActiveOrder(initialOrder);
  }, [initialOrder]);

  const order = activeOrder;

  const [courier, setCourier] = useState<string>(order.shippingCourier || order.courier || 'J&T Cargo');
  const [trackingNumber, setTrackingNumber] = useState<string>(
    order.trackingNumber || order.shippingTrackingNumber || `AL HIJAZ-RESI-${order.spkNumber?.replace('SPK-', '') || '001'}`
  );
  const [koliIndex, setKoliIndex] = useState<number>(1);
  const [totalKoli, setTotalKoli] = useState<number>(1);
  const [destinationAddress, setDestinationAddress] = useState<string>(
    order.destinationAddress || order.customerAddress || 'Gedung / Workshop Mitra, Jl. Pemuda No. 12, Jawa Barat'
  );
  const [destinationRegion, setDestinationRegion] = useState<string>(
    order.destinationRegion || 'Kota Bandung, Jawa Barat'
  );
  const [weightKg, setWeightKg] = useState<number>(
    order.estimatedWeightKg || Math.max(1, Math.round((order.totalQty * 0.25) * 10) / 10)
  );
  const [paymentMethod, setPaymentMethod] = useState<'NON_COD' | 'COD'>('NON_COD');
  const [copied, setCopied] = useState<boolean>(false);

  // Sync state whenever activeOrder changes
  React.useEffect(() => {
    if (!order) return;
    setCourier(order.shippingCourier || order.courier || 'J&T Cargo');
    setTrackingNumber(
      order.trackingNumber || order.shippingTrackingNumber || `AL HIJAZ-RESI-${order.spkNumber?.replace('SPK-', '') || '001'}`
    );
    setDestinationAddress(
      order.destinationAddress || order.customerAddress || 'Gedung / Workshop Mitra, Jl. Pemuda No. 12, Jawa Barat'
    );
    setDestinationRegion(order.destinationRegion || 'Kota Bandung, Jawa Barat');
    setWeightKg(
      order.estimatedWeightKg || Math.max(1, Math.round((order.totalQty * 0.25) * 10) / 10)
    );
  }, [order.id, order.spkNumber]);

  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handlePrint = () => {
    if (onSaveShippingInfo) {
      onSaveShippingInfo(order.id, courier, trackingNumber, destinationAddress);
    }
    const docTitle = `LABEL_RESI_${trackingNumber}_${order.spkNumber}_ARMEY_CUSTOM`;
    triggerPrintDocument('shipping-label-printable', docTitle);
  };

  const handleCopyText = () => {
    const text = `*LABEL PENGIRIMAN AL HIJAZ GARMENT*\n` +
      `No. SPK: ${order.spkNumber}\n` +
      `No. Resi: ${trackingNumber}\n` +
      `Ekspedisi: ${courier}\n` +
      `Penerima: ${order.customerName} (${order.organization || '-'})\n` +
      `No. HP: ${order.customerPhone}\n` +
      `Alamat: ${destinationAddress} - ${destinationRegion}\n` +
      `Isi Paket: ${order.productType} (${order.totalQty} Pcs)\n` +
      `Berat: ${weightKg} Kg | Koli: ${koliIndex}/${totalKoli}`;
    
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSelectNewOrder = (newOrdId: string) => {
    const found = allOrders.find(o => o.id === newOrdId || o.spkNumber === newOrdId);
    if (found) {
      setActiveOrder(found);
      if (onSelectOrder) onSelectOrder(found);
    }
  };

  const filteredOrders = allOrders.filter(o => {
    if (!spkSearch.trim()) return true;
    const q = spkSearch.toLowerCase();
    return (
      o.spkNumber?.toLowerCase().includes(q) ||
      o.customerName?.toLowerCase().includes(q) ||
      o.productType?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden border border-slate-200 my-2 sm:my-8 flex flex-col max-h-[92vh]">
        
        {/* HEADER MODAL - STICKY TOP DENGAN TOMBOL CLOSE SANGAT JELAS */}
        <div className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-6 py-3.5 shadow-xs">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Truck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2 truncate">
                <span>Cetak Label Pengiriman Resi</span>
                <span className="text-[10px] font-bold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full shrink-0">
                  Thermal 10x15
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                SPK: <b className="text-indigo-600 font-mono">{order.spkNumber}</b> &bull; {order.customerName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* TOMBOL CLOSE HEADER JELAS & BESAR DI HP */}
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 font-bold text-xs transition-colors border border-slate-200"
              title="Tutup Menu Resi"
            >
              <X className="h-4 w-4" />
              <span className="inline">Tutup</span>
            </button>
          </div>
        </div>

        {/* BAR PENCARIAN & PEMILIHAN SPK KHUSUS (AGAR BISA PILIH SPK MANA SAJA) */}
        {allOrders.length > 0 && (
          <div className="bg-indigo-50/70 border-b border-indigo-100 px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-indigo-900 font-bold shrink-0">
              <Search className="h-4 w-4 text-indigo-600" />
              <span>Pilih / Cari SPK Lain:</span>
            </div>
            <div className="flex-1 flex items-center gap-2 max-w-md">
              <select
                value={order.id}
                onChange={(e) => handleSelectNewOrder(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 bg-white p-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
              >
                {allOrders.map((ord) => (
                  <option key={ord.id} value={ord.id}>
                    {ord.spkNumber} - {ord.customerName} ({ord.productType} - {ord.totalQty} Pcs)
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* ISI MODAL DENGAN SCROLLABLE BODY */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6 pb-24 sm:pb-6">
          {/* DUA KOLOM: PENGATURAN DI KIRI, PREVIEW DI KANAN */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* KOLOM KIRI: FORM KONTROL LOGISTIK */}
            <div className="lg:col-span-5 space-y-4 text-xs">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <h3 className="font-black text-slate-800 text-xs flex items-center gap-1.5 uppercase tracking-wider">
                  <Truck className="h-4 w-4 text-indigo-600" />
                  <span>Pengaturan Kurir & Resi</span>
                </h3>

                {/* Pilihan Ekspedisi */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Pilihan Ekspedisi / Kurir
                </label>
                <select
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="J&T Cargo">J&T Cargo (Rekomendasi Grosir)</option>
                  <option value="JNE Trucking (JTR)">JNE Trucking (JTR)</option>
                  <option value="SiCepat Gokil">SiCepat Gokil (Cargo)</option>
                  <option value="Indah Logistik Cargo">Indah Logistik Cargo</option>
                  <option value="Lalamove Van/Pick-Up">Lalamove Van / Pick-Up (Lokal)</option>
                  <option value="Baraka Sarana Tama">Baraka Sarana Tama</option>
                  <option value="Dakota Cargo">Dakota Cargo</option>
                  <option value="JNE Reguler">JNE Reguler</option>
                  <option value="Ambil Sendiri di Workshop">Ambil Sendiri di Workshop (Self-Pickup)</option>
                </select>
              </div>

              {/* Nomor Resi */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Nomor Resi Pengiriman
                </label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Contoh: 100293847582"
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Koli & Berat */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Koli Ke / Dari
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={1}
                      value={koliIndex}
                      onChange={(e) => setKoliIndex(Number(e.target.value))}
                      className="w-1/2 rounded-xl border border-slate-300 bg-white p-2 text-center text-xs font-bold"
                    />
                    <span className="text-slate-400">/</span>
                    <input
                      type="number"
                      min={1}
                      value={totalKoli}
                      onChange={(e) => setTotalKoli(Number(e.target.value))}
                      className="w-1/2 rounded-xl border border-slate-300 bg-white p-2 text-center text-xs font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Berat Total (Kg)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0.5}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs font-bold"
                  />
                </div>
              </div>

              {/* Status Ongkir */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Metode Bayar Ongkir
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('NON_COD')}
                    className={`py-2 px-3 rounded-xl font-bold border transition-all text-center ${
                      paymentMethod === 'NON_COD'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    NON-COD (Lunas)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD')}
                    className={`py-2 px-3 rounded-xl font-bold border transition-all text-center ${
                      paymentMethod === 'COD'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    COD (Bayar di Tujuan)
                  </button>
                </div>
              </div>
            </div>

            {/* Alamat Penerima */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <h3 className="font-black text-slate-800 text-xs flex items-center gap-1.5 uppercase tracking-wider">
                <MapPin className="h-4 w-4 text-emerald-600" />
                <span>Alamat Lengkap Penerima</span>
              </h3>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">
                  Alamat Jalan / Gedung / Patokan
                </label>
                <textarea
                  rows={2}
                  value={destinationAddress}
                  onChange={(e) => setDestinationAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">
                  Kota / Kabupaten & Kode Pos
                </label>
                <input
                  type="text"
                  value={destinationRegion}
                  onChange={(e) => setDestinationRegion(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-800"
                />
              </div>
            </div>

            {/* Tombol Aksi Kiri */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyText}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-bold transition-all"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 text-slate-600" />}
                <span>{copied ? 'Tersalin!' : 'Salin Info Pengiriman'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gradient-to-r from-armey-800 to-indigo-700 hover:opacity-95 text-white font-bold shadow-md shadow-indigo-800/20 transition-all"
              >
                <Printer className="h-4 w-4" />
                <span>Cetak Label Thermal</span>
              </button>
            </div>
          </div>

          {/* KOLOM KANAN: PREVIEW THERMAL LABEL 10x15 CM */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-100/80 p-4 rounded-3xl border border-dashed border-slate-300">
            <p className="text-[11px] font-bold text-slate-500 mb-3 flex items-center gap-1.5">
              <span>Preview Cetak Ukuran Standar 10 x 15 cm (Thermal 4x6&quot;)</span>
            </p>

            {/* KANVAS LABEL THERMAL */}
            <div
              ref={printAreaRef}
              id="shipping-label-printable"
              className="w-full max-w-[380px] bg-white text-black p-4 border-2 border-black rounded-lg shadow-lg font-sans space-y-2 select-none print:m-0 print:border-none print:shadow-none print:w-full print:max-w-none"
              style={{ minHeight: '520px' }}
            >
              {/* ROW 1: HEADER EKSPEDISI & LOGO */}
              <div className="flex items-center justify-between border-b-2 border-black pb-2">
                <div>
                  <h1 className="text-xl font-black tracking-tighter uppercase leading-none">
                    {courier}
                  </h1>
                  <span className="text-[10px] font-bold bg-black text-white px-1.5 py-0.2 rounded-xs uppercase tracking-wider mt-1 inline-block">
                    {paymentMethod === 'COD' ? 'LAYANAN COD' : 'STANDARD CARGO'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-base font-black tracking-tight block">
                    AL <span className="text-slate-700">HIJAZ</span>
                  </span>
                  <span className="text-[9px] font-mono text-black font-semibold block">
                    KONVEKSI & GARMENT
                  </span>
                </div>
              </div>

              {/* ROW 2: BARCODE RESI UTAMA */}
              <div className="py-2 border-b-2 border-black text-center">
                <BarcodeSvg value={trackingNumber} height={46} />
              </div>

              {/* ROW 3: NOMOR SPK & KOLI BADGE */}
              <div className="flex items-center justify-between border-b border-black py-1.5 text-xs font-bold">
                <div>
                  <span className="text-[9px] text-slate-700 block uppercase">No. SPK Produksi</span>
                  <span className="font-mono text-sm font-black">{order.spkNumber}</span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] text-slate-700 block uppercase">Jumlah Paket (Koli)</span>
                  <span className="font-black text-sm bg-black text-white px-2 py-0.5 rounded-sm">
                    Koli {koliIndex} / {totalKoli}
                  </span>
                </div>
              </div>

              {/* ROW 4: TUJUAN PENERIMA (BESAR & JELAS) */}
              <div className="border-b-2 border-black py-2 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black uppercase tracking-wider bg-black text-white px-1 py-0.2 rounded-xs">
                    PENERIMA (TO):
                  </span>
                  <span className="font-bold text-xs">{order.customerPhone}</span>
                </div>
                <h2 className="text-sm font-black uppercase text-black leading-tight">
                  {order.customerName}
                </h2>
                {order.organization && (
                  <p className="text-[11px] font-bold text-slate-800 leading-tight">
                    ({order.organization})
                  </p>
                )}
                <p className="text-xs font-semibold leading-snug pt-0.5">
                  {destinationAddress}
                </p>
                <p className="text-xs font-black uppercase tracking-wide pt-0.5">
                  {destinationRegion}
                </p>
              </div>

              {/* ROW 5: PENGIRIM (SENDER) */}
              <div className="border-b border-black py-1.5 text-[11px] leading-tight space-y-0.5">
                <span className="text-[8px] font-bold uppercase tracking-wider block text-slate-700">
                  PENGIRIM (FROM):
                </span>
                <p className="font-black text-black">
                  AL HIJAZ GARMENT
                </p>
                <p className="font-medium text-slate-800">
                  Jl. Apparel Industri No. 88, Jawa Barat &bull; WA: 0812-9988-7766
                </p>
              </div>

              {/* ROW 6: RINCIAN PRODUK & BOBOT */}
              <div className="grid grid-cols-3 gap-2 border-b border-black py-1.5 text-center text-xs">
                <div className="border-r border-black pr-1">
                  <span className="text-[9px] text-slate-700 block uppercase font-bold">Isi Paket</span>
                  <span className="font-bold truncate block">{order.productType}</span>
                </div>
                <div className="border-r border-black px-1">
                  <span className="text-[9px] text-slate-700 block uppercase font-bold">Qty Baju</span>
                  <span className="font-black">{order.totalQty} Pcs</span>
                </div>
                <div className="pl-1">
                  <span className="text-[9px] text-slate-700 block uppercase font-bold">Berat Total</span>
                  <span className="font-black">{weightKg} Kg</span>
                </div>
              </div>

              {/* ROW 7: ICON FRAGILE & SIMBOL HATI-HATI */}
              <div className="pt-2 flex items-center justify-between text-[9px] font-bold uppercase tracking-tight">
                <div className="flex items-center gap-1 text-slate-800">
                  <Umbrella className="h-4 w-4" />
                  <span>Jauhkan Dari Air</span>
                </div>
                <div className="flex items-center gap-1 text-slate-800">
                  <Scissors className="h-4 w-4" />
                  <span>Buka Hati-Hati</span>
                </div>
                <div className="flex items-center gap-1 text-slate-800">
                  <ShieldCheck className="h-4 w-4" />
                  <span>QC Passed</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>

        {/* FOOTER BAR STICKY KHUSUS MOBILE UNTUK TOMBOL CETAK & TUTUP MUDAH */}
        <div className="sticky bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 p-3 sm:hidden flex items-center justify-between gap-2 shadow-lg">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-300"
          >
            <X className="h-4 w-4" />
            <span>Tutup Resi</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak Resi</span>
          </button>
        </div>

      </div>

      {/* PRINT STYLESHEET KHUSUS CETAK THERMAL 10x15 CM */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #shipping-label-printable,
          #shipping-label-printable * {
            visibility: visible;
          }
          #shipping-label-printable {
            position: fixed;
            left: 0;
            top: 0;
            width: 100mm !important;
            min-height: 145mm !important;
            max-width: 100mm !important;
            margin: 0 !important;
            padding: 4mm !important;
            border: 2px solid #000 !important;
            box-shadow: none !important;
            background: white !important;
            color: black !important;
            page-break-after: avoid;
            page-break-inside: avoid;
          }
          @page {
            size: 100mm 150mm;
            margin: 0;
          }
        }
      `}</style>
    </div>
  );
};
