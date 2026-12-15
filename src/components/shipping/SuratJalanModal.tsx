'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  Printer, 
  FileText, 
  Truck, 
  Package, 
  Scissors, 
  Building2, 
  User, 
  Phone, 
  MapPin, 
  Calendar,
  CheckCircle2,
  Download,
  Plus,
  Trash2,
  Edit3,
  Save,
  RotateCcw,
  ListOrdered,
  Layers,
  Search,
  ExternalLink
} from 'lucide-react';
import { MockOrder, getOrderItems } from '@/lib/mockData';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { OFFICIAL_SIGNERS } from '@/lib/officialSignatures';
import { OfficialKopSuratLogo } from '@/components/common/OfficialKopSuratLogo';
import { 
  SuratJalanRecord, 
  SuratJalanItem, 
  getStoredSuratJalans, 
  saveSuratJalanRecord, 
  deleteSuratJalanRecord, 
  generateSuratJalanNumber,
  getDefaultSender
} from '@/lib/suratJalanService';

interface SuratJalanModalProps {
  isOpen: boolean;
  onClose: () => void;
  order?: MockOrder | null;
  mode?: 'MATERIAL_TO_WORKSHOP' | 'PRODUCT_TO_CUSTOMER' | 'CUSTOM_GENERAL';
  initialSuratJalanId?: string;
  allOrders?: MockOrder[];
}

export const SuratJalanModal: React.FC<SuratJalanModalProps> = ({
  isOpen,
  onClose,
  order = null,
  mode: initialMode = 'PRODUCT_TO_CUSTOMER',
  initialSuratJalanId,
  allOrders = [],
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'edit' | 'history'>('preview');

  // Form State
  const [currentId, setCurrentId] = useState<string>('');
  const [suratJalanCode, setSuratJalanCode] = useState<string>('');
  const [docMode, setDocMode] = useState<'MATERIAL_TO_WORKSHOP' | 'PRODUCT_TO_CUSTOMER' | 'CUSTOM_GENERAL'>(initialMode);
  const [spkReference, setSpkReference] = useState<string>('');
  const [tanggalKirim, setTanggalKirim] = useState<string>('');

  // Identitas Pengirim & Penerima
  const [senderName, setSenderName] = useState('AL HIJAZ GARMENT');
  const [senderDept, setSenderDept] = useState('Gudang Ekspedisi & Logistik AL HIJAZ');
  const [senderPhone, setSenderPhone] = useState('0831-7310-3143 / 0821-2563-3154');
  const [senderAddress, setSenderAddress] = useState('Jl. Cigending No. 45, Ujungberung, Kota Bandung');

  const [receiverName, setReceiverName] = useState('');
  const [receiverOrg, setReceiverOrg] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [receiverAddress, setReceiverAddress] = useState('');

  // Ekspedisi / Kurir
  const [driverName, setDriverName] = useState('Kurir Ekspedisi / Logistik');
  const [vehiclePlate, setVehiclePlate] = useState('Armada Logistik AL HIJAZ');
  const [expeditionCourier, setExpeditionCourier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');

  // Daftar Barang
  const [items, setItems] = useState<SuratJalanItem[]>([]);
  const [notes, setNotes] = useState('Kondisi barang/bahan baik, tersegel utuh, dan sesuai spesifikasi pesanan.');

  // Riwayat Surat Jalan
  const [historyList, setHistoryList] = useState<SuratJalanRecord[]>([]);
  const [searchHistory, setSearchHistory] = useState('');
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Inisialisasi Data
  const initializeFromOrder = (targetOrder: MockOrder, modeType: 'MATERIAL_TO_WORKSHOP' | 'PRODUCT_TO_CUSTOMER' | 'CUSTOM_GENERAL') => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const generatedCode = generateSuratJalanNumber(modeType);
    const orderItems = getOrderItems(targetOrder);

    setCurrentId(`sj-${Date.now()}`);
    setSuratJalanCode(generatedCode);
    setDocMode(modeType);
    setSpkReference(targetOrder.spkNumber || targetOrder.id);
    setTanggalKirim(todayStr);

    setSenderName('AL HIJAZ GARMENT');
    setSenderDept(modeType === 'MATERIAL_TO_WORKSHOP' ? 'Divisi Purchasing & Logistik Bahan' : 'Gudang Ekspedisi & Logistik AL HIJAZ');
    setSenderPhone('0831-7310-3143 / 0821-2563-3154');
    setSenderAddress('Jl. Cigending No. 45, Ujungberung, Kota Bandung');

    if (modeType === 'MATERIAL_TO_WORKSHOP') {
      setReceiverName('Kepala Produksi / Meja Potong & Jahit');
      setReceiverOrg('Workshop Konveksi Sentra Produksi AL HIJAZ');
      setReceiverPhone('0821-2563-3154');
      setReceiverAddress('Sentra Produksi Workshop Konveksi AL HIJAZ GARMENT, Cigending, Bandung');

      // Siapkan item bahan
      const matItems: SuratJalanItem[] = orderItems.map((it, idx) => ({
        id: `it-${Date.now()}-${idx}`,
        no: idx + 1,
        namaBarang: `Kain ${it.fabricType || targetOrder.fabricType || 'Bahan Standar'} (${it.fabricColor || 'Warna Sesuai SPK'})`,
        qty: Math.max(1, Math.ceil((it.totalQty || it.quantity || 1) * 0.35)),
        satuan: 'Roll / Kg',
        keterangan: `Untuk SPK ${targetOrder.spkNumber}: ${it.productType} (${it.totalQty || it.quantity} Pcs)`
      }));
      matItems.push({
        id: `it-${Date.now()}-acc`,
        no: matItems.length + 1,
        namaBarang: 'Paket Kancing, Resleting & Label Woven AL HIJAZ',
        qty: 1,
        satuan: 'Paket',
        keterangan: 'Aksesoris & Packaging Polybag Lengkap'
      });
      setItems(matItems);
    } else {
      setReceiverName(targetOrder.customerName || '');
      setReceiverOrg(targetOrder.organization || '');
      setReceiverPhone(targetOrder.customerPhone || '');
      setReceiverAddress(targetOrder.destinationAddress || targetOrder.customerAddress || 'Alamat Penerima sesuai SPK');
      setExpeditionCourier(targetOrder.courier || targetOrder.shippingCourier || 'J&T Cargo');
      setTrackingNumber(targetOrder.trackingNumber || targetOrder.shippingTrackingNumber || '');

      // Siapkan item produk jadi
      const prodItems: SuratJalanItem[] = orderItems.map((it, idx) => {
        const sizesText = (it.sizes || []).filter((s) => s.qty > 0).map((s) => `${s.size}:${s.qty}`).join(', ');
        return {
          id: `it-${Date.now()}-${idx}`,
          no: idx + 1,
          namaBarang: `${it.productType} (${it.fabricType})`,
          qty: it.totalQty || it.quantity || 1,
          satuan: 'Pcs',
          keterangan: sizesText ? `Ukuran: ${sizesText}` : (it.applicationType || 'Lolos QC 100%')
        };
      });
      setItems(prodItems);
    }

    setDriverName('Kurir Ekspedisi / Logistik');
    setVehiclePlate('Armada Logistik AL HIJAZ');
    setNotes('Kondisi barang/bahan baik, tersegel utuh, dan sesuai spesifikasi pemesanan.');
  };

  const initializeBlank = (modeType: 'MATERIAL_TO_WORKSHOP' | 'PRODUCT_TO_CUSTOMER' | 'CUSTOM_GENERAL' = 'CUSTOM_GENERAL') => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    setCurrentId(`sj-${Date.now()}`);
    setSuratJalanCode(generateSuratJalanNumber(modeType));
    setDocMode(modeType);
    setSpkReference('');
    setTanggalKirim(todayStr);

    setSenderName('AL HIJAZ GARMENT');
    setSenderDept('Gudang Ekspedisi & Logistik AL HIJAZ');
    setSenderPhone('0831-7310-3143 / 0821-2563-3154');
    setSenderAddress('Jl. Cigending No. 45, Ujungberung, Kota Bandung');

    setReceiverName('');
    setReceiverOrg('');
    setReceiverPhone('');
    setReceiverAddress('');
    setDriverName('Kurir Ekspedisi / Driver');
    setVehiclePlate('Mobil / Motor Logistik');
    setExpeditionCourier('');
    setTrackingNumber('');

    setItems([
      { id: `it-${Date.now()}-1`, no: 1, namaBarang: 'Kemeja PDH Custom', qty: 24, satuan: 'Pcs', keterangan: 'Ukuran M:10, L:14' },
      { id: `it-${Date.now()}-2`, no: 2, namaBarang: 'Sampel Kain & Katalog', qty: 1, satuan: 'Paket', keterangan: 'Gratis' },
    ]);
    setNotes('Kondisi barang baik, tersegel utuh, dan sesuai kesepakatan pengiriman.');
  };

  // Muat data saat modal dibuka
  useEffect(() => {
    if (isOpen) {
      const stored = getStoredSuratJalans();
      setHistoryList(stored);

      if (initialSuratJalanId) {
        const found = stored.find((s) => s.id === initialSuratJalanId || s.nomorSuratJalan === initialSuratJalanId);
        if (found) {
          loadFromRecord(found);
          setActiveTab('preview');
          return;
        }
      }

      if (order) {
        initializeFromOrder(order, initialMode);
        setActiveTab('preview');
      } else {
        initializeBlank('CUSTOM_GENERAL');
        setActiveTab('edit');
      }
    }
  }, [isOpen, order, initialMode, initialSuratJalanId]);

  const loadFromRecord = (rec: SuratJalanRecord) => {
    setCurrentId(rec.id);
    setSuratJalanCode(rec.nomorSuratJalan);
    setDocMode(rec.mode || 'PRODUCT_TO_CUSTOMER');
    setSpkReference(rec.spkNumber || '');
    setTanggalKirim(rec.tanggalKirim || new Date().toISOString().split('T')[0]);

    setSenderName(rec.pengirim?.nama || 'AL HIJAZ GARMENT');
    setSenderDept(rec.pengirim?.perusahaan || 'Gudang Ekspedisi & Logistik AL HIJAZ');
    setSenderPhone(rec.pengirim?.telepon || '0831-7310-3143');
    setSenderAddress(rec.pengirim?.alamat || 'Jl. Cigending No. 45 Bandung');

    setReceiverName(rec.penerima?.nama || '');
    setReceiverOrg(rec.penerima?.perusahaan || '');
    setReceiverPhone(rec.penerima?.telepon || '');
    setReceiverAddress(rec.penerima?.alamat || '');

    setDriverName(rec.ekspedisi?.namaKurir || '');
    setVehiclePlate(rec.ekspedisi?.noPlatKendaraan || '');
    setExpeditionCourier(rec.ekspedisi?.layananPengiriman || '');
    setTrackingNumber(rec.ekspedisi?.noResi || '');

    setItems(rec.items || []);
    setNotes(rec.catatan || '');
  };

  // Handler: Tambah Baris Barang
  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `it-${Date.now()}-${prev.length + 1}`,
        no: prev.length + 1,
        namaBarang: '',
        qty: 1,
        satuan: 'Pcs',
        keterangan: '',
      },
    ]);
  };

  // Handler: Hapus Baris Barang
  const handleRemoveItem = (index: number) => {
    setItems((prev) => {
      const filtered = prev.filter((_, i) => i !== index);
      return filtered.map((item, idx) => ({ ...item, no: idx + 1 }));
    });
  };

  // Handler: Update Nilai Baris Barang
  const handleItemChange = (index: number, field: keyof SuratJalanItem, value: any) => {
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Total kuantiti keseluruhan
  const totalQuantity = useMemo(() => {
    return items.reduce((acc, it) => acc + (Number(it.qty) || 0), 0);
  }, [items]);

  // Handler: Simpan Surat Jalan
  const handleSaveSuratJalan = () => {
    if (!receiverName.trim()) {
      alert('Mohon isi Nama Penerima pengiriman terlebih dahulu.');
      return;
    }

    const record: SuratJalanRecord = {
      id: currentId || `sj-${Date.now()}`,
      nomorSuratJalan: suratJalanCode.trim() || generateSuratJalanNumber(docMode),
      spkNumber: spkReference.trim() || undefined,
      orderId: order?.id,
      tanggalKirim: tanggalKirim || new Date().toISOString().split('T')[0],
      mode: docMode,
      pengirim: {
        nama: senderName,
        perusahaan: senderDept,
        alamat: senderAddress,
        telepon: senderPhone,
      },
      penerima: {
        nama: receiverName,
        perusahaan: receiverOrg,
        alamat: receiverAddress,
        telepon: receiverPhone,
      },
      ekspedisi: {
        namaKurir: driverName,
        noPlatKendaraan: vehiclePlate,
        layananPengiriman: expeditionCourier,
        noResi: trackingNumber,
      },
      items,
      catatan: notes,
      createdAt: new Date().toISOString(),
    };

    saveSuratJalanRecord(record);
    const updated = getStoredSuratJalans();
    setHistoryList(updated);
    setSaveToast(`Surat Jalan "${record.nomorSuratJalan}" berhasil disimpan!`);
    setTimeout(() => setSaveToast(null), 3000);
    setActiveTab('preview');
  };

  // Handler: Hapus Surat Jalan
  const handleDeleteCurrentSuratJalan = () => {
    if (!confirm(`Yakin ingin MENGHAPUS Surat Jalan "${suratJalanCode}"?`)) return;
    deleteSuratJalanRecord(currentId);
    const updated = getStoredSuratJalans();
    setHistoryList(updated);
    if (updated.length > 0) {
      loadFromRecord(updated[0]);
    } else {
      initializeBlank('CUSTOM_GENERAL');
    }
    setSaveToast('Surat Jalan berhasil dihapus.');
    setTimeout(() => setSaveToast(null), 3000);
  };

  // Format tanggal rapi untuk cetak
  const formattedPrintDate = useMemo(() => {
    if (!tanggalKirim) return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const parts = tanggalKirim.split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    return tanggalKirim;
  }, [tanggalKirim]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-2 sm:p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[96vh]">
        
        {/* Header Modal Toolbar */}
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-4 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-500 text-slate-950 shadow-md">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight text-white flex items-center gap-2">
                <span>Kelola Surat Jalan Resmi Pengiriman</span>
                <span className="rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/40 text-[10px] font-bold px-2 py-0.5">
                  Standar Logistik A4
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Buat surat jalan mandiri tanpa SPK, ubah isi barang, simpan riwayat, atau cetak lembar serah terima sah
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Navigasi Tab */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-1 flex items-center gap-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'preview' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Pratinjau Cetak</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('edit')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'edit' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit / Buat Surat Jalan</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'history' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Riwayat ({historyList.length})</span>
              </button>
            </div>

            {/* Tombol Buat Mandiri Baru */}
            <button
              type="button"
              onClick={() => {
                initializeBlank('CUSTOM_GENERAL');
                setActiveTab('edit');
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20 cursor-pointer"
              title="Buat Surat Jalan baru dari nol tanpa SPK"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Surat Jalan Baru</span>
            </button>

            {/* Tombol Cetak Dokumen A4 */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('preview');
                setTimeout(() => triggerPrintDocument('surat-jalan-printable-area', `Surat_Jalan_${suratJalanCode}`), 100);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-slate-950 font-black text-xs shadow-md transition-all cursor-pointer active:scale-95"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak A4</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Notifikasi Toast */}
        {saveToast && (
          <div className="bg-emerald-600 text-white text-xs font-bold px-4 py-2 flex items-center justify-between shadow-inner">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {saveToast}
            </span>
            <button onClick={() => setSaveToast(null)} className="text-white/80 hover:text-white text-xs font-bold">Tutup</button>
          </div>
        )}

        {/* TAB 1: FORM EDIT / BUAT SURAT JALAN MANDIRI */}
        {activeTab === 'edit' && (
          <div className="flex-1 overflow-y-auto p-6 bg-slate-50 space-y-6">
            {/* Baris Opsi Mode & Rujukan SPK */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                  <FileText className="h-4 w-4 text-indigo-600" />
                  1. Format & Jenis Surat Jalan
                </span>
                
                {/* Mode Selector */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDocMode('MATERIAL_TO_WORKSHOP')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      docMode === 'MATERIAL_TO_WORKSHOP' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Kirim Bahan ke Workshop
                  </button>
                  <button
                    type="button"
                    onClick={() => setDocMode('PRODUCT_TO_CUSTOMER')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      docMode === 'PRODUCT_TO_CUSTOMER' ? 'bg-teal-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Kirim Produk ke Konsumen
                  </button>
                  <button
                    type="button"
                    onClick={() => setDocMode('CUSTOM_GENERAL')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      docMode === 'CUSTOM_GENERAL' ? 'bg-slate-800 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Pengiriman Mandiri / Non-SPK
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nomor Surat Jalan *</label>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={suratJalanCode}
                      onChange={(e) => setSuratJalanCode(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setSuratJalanCode(generateSuratJalanNumber(docMode))}
                      className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-600 text-xs cursor-pointer"
                      title="Generate Nomor Baru"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Pengiriman *</label>
                  <input
                    type="date"
                    value={tanggalKirim}
                    onChange={(e) => setTanggalKirim(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Rujukan No. SPK (Opsional)</label>
                  <input
                    type="text"
                    value={spkReference}
                    onChange={(e) => setSpkReference(e.target.value)}
                    placeholder="Contoh: SPK-202610-001-A12"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Muat Cepat dari SPK</label>
                  <select
                    onChange={(e) => {
                      const selSpk = e.target.value;
                      if (!selSpk) return;
                      const matched = allOrders.find((o) => o.spkNumber === selSpk || o.id === selSpk);
                      if (matched) {
                        initializeFromOrder(matched, docMode);
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 font-semibold focus:border-indigo-600 focus:outline-none bg-slate-50"
                  >
                    <option value="">-- Pilih Rujukan SPK Aktif --</option>
                    {allOrders.map((o) => (
                      <option key={o.id} value={o.spkNumber || o.id}>
                        {o.spkNumber} - {o.customerName} ({o.productType})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Identitas Pengirim & Penerima */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Kolom Pengirim */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
                  <Building2 className="h-4 w-4 text-indigo-600" />
                  Identitas Pengirim (Dispatched By)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Nama Instansi/Perusahaan</label>
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Bagian / Divisi</label>
                    <input
                      type="text"
                      value={senderDept}
                      onChange={(e) => setSenderDept(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Alamat Gudang / Pengirim</label>
                    <input
                      type="text"
                      value={senderAddress}
                      onChange={(e) => setSenderAddress(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Kolom Penerima */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
                  <User className="h-4 w-4 text-teal-600" />
                  Identitas Penerima (Delivered To) *
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Nama Penerima *</label>
                    <input
                      type="text"
                      required
                      value={receiverName}
                      onChange={(e) => setReceiverName(e.target.value)}
                      placeholder="Nama Lengkap Penerima"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Perusahaan / Instansi</label>
                    <input
                      type="text"
                      value={receiverOrg}
                      onChange={(e) => setReceiverOrg(e.target.value)}
                      placeholder="Nama Instansi/Komunitas"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">No. Telepon / WhatsApp</label>
                    <input
                      type="text"
                      value={receiverPhone}
                      onChange={(e) => setReceiverPhone(e.target.value)}
                      placeholder="0812-xxxx-xxxx"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Alamat Tujuan Pengiriman *</label>
                    <input
                      type="text"
                      required
                      value={receiverAddress}
                      onChange={(e) => setReceiverAddress(e.target.value)}
                      placeholder="Alamat Lengkap Kota/Kab"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Ekspedisi & Driver */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
                <Truck className="h-4 w-4 text-indigo-600" />
                Data Sopir, Armada & Ekspedisi
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Nama Kurir / Driver</label>
                  <input
                    type="text"
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    placeholder="Nama Pengemudi / Ekspedisi"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">No. Plat / Armada</label>
                  <input
                    type="text"
                    value={vehiclePlate}
                    onChange={(e) => setVehiclePlate(e.target.value)}
                    placeholder="Contoh: D 1234 ABC"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Ekspedisi / Jasa Pengiriman</label>
                  <input
                    type="text"
                    value={expeditionCourier}
                    onChange={(e) => setExpeditionCourier(e.target.value)}
                    placeholder="J&T Cargo / Lalamove / Ambil Langsung"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">No. Resi Pengiriman</label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="Nomor Resi / AWB"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* TABEL BARANG YANG DIKIRIM (BISA TAMBAH / UBAH / HAPUS) */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="h-4 w-4 text-emerald-600" />
                    Daftar Rincian Barang yang Dikirim ({items.length} Baris)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Bisa tambah barang baru, ubah kuantiti, atau hapus baris sesuai isi muatan fisik
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Baris Barang</span>
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 uppercase font-bold text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="p-2.5 text-center w-12">No</th>
                      <th className="p-2.5">Nama & Deskripsi Barang *</th>
                      <th className="p-2.5 text-center w-28">Kuantiti *</th>
                      <th className="p-2.5 text-center w-28">Satuan</th>
                      <th className="p-2.5">Catatan / Keterangan Ukuran</th>
                      <th className="p-2.5 text-center w-14">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((it, idx) => (
                      <tr key={it.id || idx} className="hover:bg-slate-50/70">
                        <td className="p-2.5 text-center font-bold text-slate-500">{idx + 1}</td>
                        <td className="p-2">
                          <input
                            type="text"
                            required
                            value={it.namaBarang}
                            onChange={(e) => handleItemChange(idx, 'namaBarang', e.target.value)}
                            placeholder="Contoh: Kaos Cotton Combed 24s Hitam"
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-900 font-semibold focus:border-indigo-600 focus:outline-none"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min="1"
                            required
                            value={it.qty || ''}
                            onChange={(e) => handleItemChange(idx, 'qty', parseInt(e.target.value, 10) || 0)}
                            className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs text-center font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
                          />
                        </td>
                        <td className="p-2">
                          <select
                            value={it.satuan || 'Pcs'}
                            onChange={(e) => handleItemChange(idx, 'satuan', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs text-center font-semibold text-slate-800 focus:border-indigo-600 focus:outline-none"
                          >
                            <option value="Pcs">Pcs</option>
                            <option value="Yard">Yard</option>
                            <option value="Meter">Meter</option>
                            <option value="Lusin">Lusin</option>
                            <option value="Gros">Gros</option>
                            <option value="Kodi">Kodi</option>
                            <option value="Rol">Rol</option>
                            <option value="Roll">Roll</option>
                            <option value="Pack">Pack</option>
                            <option value="Kg">Kg</option>
                            <option value="Ons">Ons</option>
                            <option value="Set">Set</option>
                            <option value="Dus">Dus</option>
                            <option value="Paket">Paket</option>
                            {it.satuan && !['Pcs', 'Yard', 'Meter', 'Lusin', 'Gros', 'Kodi', 'Rol', 'Roll', 'Pack', 'Kg', 'Ons', 'Set', 'Dus', 'Paket'].includes(it.satuan) && (
                              <option value={it.satuan}>{it.satuan}</option>
                            )}
                          </select>
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={it.keterangan || ''}
                            onChange={(e) => handleItemChange(idx, 'keterangan', e.target.value)}
                            placeholder="Rincian S, M, L, XL atau packing..."
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 focus:border-indigo-600 focus:outline-none"
                          />
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            disabled={items.length <= 1}
                            className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            title="Hapus baris barang ini"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-xs">
                    <tr>
                      <td colSpan={2} className="p-2.5 text-right font-black uppercase text-slate-700">
                        Total Kuantiti Muatan:
                      </td>
                      <td className="p-2.5 text-center font-black text-indigo-700">
                        {totalQuantity}
                      </td>
                      <td colSpan={3} className="p-2.5 text-slate-500 text-[11px] font-normal">
                        Kondisi barang dicek sebelum keberangkatan
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Catatan Tambahan & Tombol Simpan */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Catatan Khusus Pengiriman / Syarat Serah Terima</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleDeleteCurrentSuratJalan}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-bold transition-all cursor-pointer border border-rose-200"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Hapus Surat Jalan Ini</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('preview')}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-all cursor-pointer"
                  >
                    Batal & Lihat Pratinjau
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveSuratJalan}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md transition-all cursor-pointer active:scale-95"
                  >
                    <Save className="h-4 w-4" />
                    <span>Simpan & Terapkan Perubahan</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRATINJAU CETAK DOKUMEN RESMI A4 */}
        {activeTab === 'preview' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100 flex flex-col items-center">
            {/* Quick action bar */}
            <div className="w-full max-w-[780px] mb-3 flex items-center justify-between gap-2 text-xs bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Format Siap Cetak A4: <b>{suratJalanCode}</b></span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('edit')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold transition-all cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Ubah / Edit Surat Jalan</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerPrintDocument('surat-jalan-printable-area', `Surat_Jalan_${suratJalanCode}`)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-black shadow-sm transition-all cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak A4</span>
                </button>
              </div>
            </div>

            {/* Printable Area - Surat Jalan A4 Standar */}
            <div
              id="surat-jalan-printable-area"
              className="w-full max-w-[780px] bg-white p-8 sm:p-10 shadow-lg border border-slate-200 text-slate-900 font-sans"
              style={{ minHeight: '950px' }}
            >
              {/* Top Accent Stripe Sesuai Panduan Visual Brand */}
              <div 
                className="h-2 w-full bg-gradient-to-r from-violet-950 via-purple-800 to-indigo-950 -mt-2 mb-3 rounded-full" 
                style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
              />

              {/* Kop Surat Resmi AL HIJAZ GARMENT */}
              <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:flex-row print:items-center">
                <div className="flex items-center gap-3.5">
                  <OfficialKopSuratLogo size="md" />
                  <div>
                    <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 leading-none">
                      AL <span className="text-[#8B5CF6]">HIJAZ</span>
                    </h1>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-1">
                      AL HIJAZ GARMENT
                    </p>
                    <p className="text-[9px] text-slate-500 mt-0.5">
                      Jl. Cigending No. 45, Ujungberung, Kota Bandung • WhatsApp: 0831-7310-3143 / 0821-2563-3154 • Web: www.alhijaz-management-system.com
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="inline-block bg-slate-900 text-white font-mono font-black text-sm px-3 py-1 rounded-lg">
                    SURAT JALAN
                  </div>
                  <p className="text-[10px] font-mono font-bold text-slate-600 mt-1">
                    NO: {suratJalanCode}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Tanggal: {formattedPrintDate}
                  </p>
                </div>
              </div>

              {/* Informasi Pengirim & Penerima */}
              <div className="grid grid-cols-2 gap-5 my-5 text-xs">
                {/* Kolom Kiri: PENGIRIM */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                  <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">
                    PENGIRIM (DISPATCHED BY):
                  </span>
                  <p className="font-black text-slate-950 text-sm">
                    {senderName}
                  </p>
                  <p className="text-slate-700 text-[11px] font-medium">
                    {senderDept}
                  </p>
                  <p className="text-slate-600 text-[11px]">
                    Armada / Kurir: <b className="text-slate-900">{driverName}</b> {vehiclePlate ? `(${vehiclePlate})` : ''}
                  </p>
                  {spkReference && (
                    <p className="text-slate-600 text-[11px]">
                      Rujukan SPK: <b className="text-indigo-700 font-mono font-bold">{spkReference}</b>
                    </p>
                  )}
                </div>

                {/* Kolom Kanan: PENERIMA */}
                <div className="rounded-xl border border-slate-200 bg-indigo-50/40 p-3.5 space-y-1">
                  <span className="text-[9px] font-black uppercase tracking-wider text-indigo-700 block">
                    PENERIMA (DELIVERED TO):
                  </span>
                  <p className="font-black text-indigo-950 text-sm">
                    {receiverName} {receiverOrg ? `(${receiverOrg})` : ''}
                  </p>
                  <p className="text-slate-700 font-medium text-[11px]">
                    Telp / WhatsApp: {receiverPhone || '-'}
                  </p>
                  <p className="text-slate-600 text-[11px] leading-tight">
                    Alamat Tujuan: {receiverAddress || '-'}
                  </p>
                  {(expeditionCourier || trackingNumber) && (
                    <p className="text-slate-600 text-[11px]">
                      Ekspedisi: <b className="text-slate-900">{expeditionCourier || 'Kurir Ekspedisi'}</b> {trackingNumber ? `• Resi: ${trackingNumber}` : ''}
                    </p>
                  )}
                </div>
              </div>

              {/* TABEL DAFTAR BARANG YANG DIKIRIM */}
              <div className="border border-slate-900 rounded-xl overflow-hidden mb-5">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-900 text-white font-bold text-[10px] uppercase">
                    <tr>
                      <th className="p-2.5 text-center w-10">No</th>
                      <th className="p-2.5">Nama Barang & Spesifikasi Produk</th>
                      <th className="p-2.5 text-center w-24">Jumlah</th>
                      <th className="p-2.5 text-center w-20">Satuan</th>
                      <th className="p-2.5 text-center">Catatan / Rincian Ukuran</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {items.map((it, idx) => (
                      <tr key={it.id || idx}>
                        <td className="p-2.5 text-center font-bold text-slate-500">{idx + 1}</td>
                        <td className="p-2.5 font-bold text-slate-900">
                          {it.namaBarang}
                        </td>
                        <td className="p-2.5 text-center font-black text-indigo-950">
                          {it.qty}
                        </td>
                        <td className="p-2.5 text-center font-medium text-slate-700">
                          {it.satuan || 'Pcs'}
                        </td>
                        <td className="p-2.5 text-center text-[11px] text-slate-600 font-medium">
                          {it.keterangan || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 font-bold border-t border-slate-900 text-xs">
                    <tr>
                      <td colSpan={2} className="p-2.5 text-right font-black uppercase text-slate-800">
                        Total Kuantiti Muatan:
                      </td>
                      <td className="p-2.5 text-center font-black text-indigo-700">
                        {totalQuantity}
                      </td>
                      <td colSpan={2} className="p-2.5 text-slate-500 text-[10px] font-normal text-right">
                        Barang diperiksa lengkap & kondisi prima
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Catatan Tambahan */}
              <div className="rounded-xl border border-dashed border-slate-300 p-3 text-xs mb-8">
                <span className="font-bold text-slate-700 block mb-0.5">Catatan Khusus Pengiriman:</span>
                <p className="text-[11px] text-slate-600 italic">
                  {notes || 'Barang diterima dalam kondisi baik, tersegel utuh, dan sesuai pesanan.'}
                </p>
              </div>

              {/* Kolom 3 Tanda Tangan Resmi (Logistik, Kurir/Sopir, Penerima) */}
              <div className="grid grid-cols-3 gap-4 text-center text-xs pt-4 border-t border-slate-200">
                <div>
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Petugas Pengirim / Logistik</p>
                  <div className="h-20 flex items-end justify-center">
                    <span className="border-b border-slate-400 w-44 font-bold text-slate-900 pb-1">
                      ( {senderName.includes('AL HIJAZ') ? OFFICIAL_SIGNERS.PURCHASING_SHIPPING.name : senderName} )
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1 font-medium">{OFFICIAL_SIGNERS.PURCHASING_SHIPPING.position}</p>
                  <p className="text-[9px] text-slate-400">Tanggal: {formattedPrintDate}</p>
                </div>

                <div>
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Kurir / Sopir Pengantar</p>
                  <div className="h-20 flex items-end justify-center">
                    <span className="border-b border-slate-400 w-36 font-bold text-slate-900 pb-1">
                      ( {driverName || 'Driver / Kurir'} )
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">{vehiclePlate || '-'}</p>
                </div>

                <div>
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Penerima Barang / Konsumen</p>
                  <div className="h-20 flex items-end justify-center">
                    <span className="border-b border-slate-400 w-36 font-bold text-slate-900 pb-1">
                      ( {receiverName || 'Nama Penerima'} )
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">Tanda Tangan & Nama Terang</p>
                </div>
              </div>

              {/* Footer Surat Jalan */}
              <div className="text-center text-[9px] text-slate-400 pt-8 border-t border-slate-100 mt-6">
                Lembar Asli: Putih (Penerima) &bull; Lembar Copy: Merah (Logistik Pengirim) &bull; Lembar Arsip: Kuning (Keuangan)
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: RIWAYAT SEMUA SURAT JALAN YANG TERSIMPAN */}
        {activeTab === 'history' && (
          <div className="flex-1 overflow-y-auto p-6 bg-slate-50 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchHistory}
                  onChange={(e) => setSearchHistory(e.target.value)}
                  placeholder="Cari berdasarkan nomor surat jalan, penerima, atau SPK..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  initializeBlank('CUSTOM_GENERAL');
                  setActiveTab('edit');
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
              >
                <Plus className="h-4 w-4" />
                <span>+ Buat Surat Jalan Baru</span>
              </button>
            </div>

            {historyList.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-300">
                <Truck className="h-10 w-10 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700">Belum ada surat jalan yang tersimpan</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Klik tombol <b>"+ Buat Surat Jalan Baru"</b> untuk membuat surat jalan mandiri pertama Anda
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {historyList
                  .filter((s) => {
                    if (!searchHistory.trim()) return true;
                    const q = searchHistory.toLowerCase();
                    return (
                      s.nomorSuratJalan.toLowerCase().includes(q) ||
                      (s.penerima?.nama || '').toLowerCase().includes(q) ||
                      (s.penerima?.perusahaan || '').toLowerCase().includes(q) ||
                      (s.spkNumber || '').toLowerCase().includes(q)
                    );
                  })
                  .map((rec) => (
                    <div
                      key={rec.id}
                      className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-indigo-400 transition-all shadow-xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-mono text-xs font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200">
                            {rec.nomorSuratJalan}
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold">
                            {rec.tanggalKirim}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900">
                          {rec.penerima?.nama} {rec.penerima?.perusahaan ? `(${rec.penerima.perusahaan})` : ''}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                          {rec.penerima?.alamat || 'Alamat tidak diisi'}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-2 font-medium">
                          {rec.items?.length || 0} Jenis Barang &bull; Total: {rec.items?.reduce((a, b) => a + (Number(b.qty) || 0), 0)} Pcs
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Hapus Surat Jalan "${rec.nomorSuratJalan}"?`)) {
                              deleteSuratJalanRecord(rec.id);
                              setHistoryList(getStoredSuratJalans());
                            }
                          }}
                          className="text-rose-500 hover:text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              loadFromRecord(rec);
                              setActiveTab('edit');
                            }}
                            className="px-3 py-1 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              loadFromRecord(rec);
                              setActiveTab('preview');
                            }}
                            className="px-3 py-1 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
                          >
                            Cetak
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
