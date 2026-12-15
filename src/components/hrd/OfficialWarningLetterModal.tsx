'use client';

import React, { useState } from 'react';
import { 
  AlertTriangle, 
  ShieldAlert, 
  FileText, 
  Printer, 
  Send, 
  X, 
  CheckCircle2, 
  Award, 
  Calendar, 
  Clock, 
  User, 
  Building,
  AlertCircle,
  HelpCircle
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { getOfficialEmployees, ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';

export type WarningLevel = 'SP1' | 'SP2' | 'SP3';

export interface WarningLetterEmployeeData {
  id: string;
  name: string;
  role: string;
  phone?: string;
  nik?: string;
  address?: string;
  joinDate?: string;
  contractDuration?: string;
  lateMinutes?: number;
  lateCount?: number;
  alphaDays?: number;
  sickWithoutCertDays?: number;
  notes?: string;
}

interface OfficialWarningLetterModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: WarningLetterEmployeeData;
  initialWarningLevel?: WarningLevel;
  onSaveStatus?: (newStatus: WarningLevel) => void;
}

export const OfficialWarningLetterModal: React.FC<OfficialWarningLetterModalProps> = ({
  isOpen,
  onClose,
  employee,
  initialWarningLevel = 'SP1',
  onSaveStatus,
}) => {
  const [warningLevel, setWarningLevel] = useState<WarningLevel>(initialWarningLevel);
  const [customViolations, setCustomViolations] = useState<string>('');

  if (!isOpen) return null;

  // Temukan data resmi karyawan jika NIK/Alamat belum ada
  const officialList = getOfficialEmployees();
  const officialEmp = officialList.find(
    (e) => e.id === employee.id || e.fullName.toLowerCase().includes(employee.name.toLowerCase())
  );

  const nik = employee.nik || officialEmp?.nik || '3217150808990001';
  const address = employee.address || officialEmp?.address || 'Kota Bandung, Jawa Barat';
  const contractDuration = employee.contractDuration || officialEmp?.contractDuration || 'PKWT (Perjanjian Kerja Waktu Tertentu)';
  const phone = employee.phone || officialEmp?.phone || '0821-2563-3154';
  const position = employee.role || officialEmp?.position || 'Staf Operasional';

  // Waktu dan Nomor Surat Resmi
  const now = new Date();
  const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const romanMonth = romanMonths[now.getMonth()];
  const currentYear = now.getFullYear();
  const cleanId = employee.id.replace(/[^0-9]/g, '') || '001';
  
  const spLevelNumber = warningLevel === 'SP1' ? '01' : warningLevel === 'SP2' ? '02' : '03';
  const letterNumber = `SP-${spLevelNumber}/ARM-HRD/${romanMonth}/${currentYear}/${cleanId.padStart(3, '0')}`;
  
  const issueDateStr = `${now.getDate()} ${new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(now)}`;
  
  // Berlaku 6 Bulan sesuai UU Ketenagakerjaan Pasal 161
  const expiryDate = new Date(now);
  expiryDate.setMonth(expiryDate.getMonth() + 6);
  const expiryDateStr = `${expiryDate.getDate()} ${new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(expiryDate)}`;

  // Judul dan Konteks SP
  const getLevelConfig = () => {
    switch (warningLevel) {
      case 'SP1':
        return {
          title: 'SURAT PERINGATAN PERTAMA (SP - 1)',
          badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
          headerBg: 'from-amber-600 via-amber-700 to-amber-900',
          severityText: 'Peringatan Tingkat Pertama (Ringan / Awal)',
          defaultReasons: [
            employee.lateMinutes && employee.lateMinutes > 0
              ? `Tercatat akumulasi keterlambatan masuk kerja melebihi batas toleransi (pukul 08:15 WIB) sebanyak ${employee.lateCount || 'beberapa'} kali pertemuan dengan akumulasi ${employee.lateMinutes} menit.`
              : 'Tercatat keterlambatan berulang masuk kerja melebihi jam operasional workshop 08:00 WIB tanpa pemberitahuan sah.',
            employee.alphaDays && employee.alphaDays > 0
              ? `Tercatat tidak hadir bekerja tanpa keterangan sah (Mangkir / Alpa) sebanyak ${employee.alphaDays} hari kerja dalam periode berjalan.`
              : 'Ketidakhadiran tanpa izin resmi tertulis (alpa) yang menghambat alur rantai estafet produksi konveksi.',
            'Kurang optimal dalam mematuhi Standard Operating Procedure (SOP) pengerjaan dan disiplin waktu kerja.'
          ],
          consequence: 'Surat Peringatan Pertama ini berlaku selama 6 (enam) bulan terhitung sejak tanggal diterbitkan. Selama masa berlakunya SP-1, hak perolehan bonus prestasi/KPI bulan berjalan ditangguhkan/ditiadakan. Apabila dalam tenggang waktu 6 bulan Saudara/i kembali melakukan pelanggaran disiplin kerja yang sama atau pelanggaran lainnya, Perusahaan akan menerbitkan Surat Peringatan Kedua (SP-2).'
        };
      case 'SP2':
        return {
          title: 'SURAT PERINGATAN KEDUA (SP - 2)',
          badgeColor: 'bg-orange-100 text-orange-900 border-orange-300',
          headerBg: 'from-orange-600 via-orange-700 to-orange-900',
          severityText: 'Peringatan Tingkat Kedua (Sedang / Berulang)',
          defaultReasons: [
            'Masih melakukan pelanggaran kedisiplinan kerja dan mengabaikan pembinaan yang telah diberikan pada Surat Peringatan Pertama (SP-1).',
            employee.lateMinutes && employee.lateMinutes > 0
              ? `Mengulangi keterlambatan kerja dengan total ${employee.lateMinutes} menit yang secara langsung menunda jadwal estafet potong/sablon/jahit.`
              : 'Mengulangi keterlambatan kerja secara berturut-turut tanpa perubahan etos kerja yang nyata.',
            employee.alphaDays && employee.alphaDays > 0
              ? `Akumulasi alpa / mangkir mencapai ${employee.alphaDays} hari kerja tanpa surat izin dokter atau persetujuan tertulis manajemen.`
              : 'Mangkir dari tugas operasional workshop yang mengakibatkan terganggunya target pesanan SPK konsumen.'
          ],
          consequence: 'Surat Peringatan Kedua ini berlaku selama 6 (enam) bulan ke depan. Selama masa berlakunya SP-2, Saudara/i tidak berhak mengajukan fasilitas pinjaman kasbon darurat baru serta seluruh insentif kedisiplinan dicabut. Apabila Saudara/i kembali melakukan pelanggaran kerja dalam masa berlaku SP-2 ini, Perusahaan akan menerbitkan Surat Peringatan Ketiga (SP-3) sebagai peringatan terakhir sebelum Pemutusan Hubungan Kerja (PHK).'
        };
      case 'SP3':
        return {
          title: 'SURAT PERINGATAN KETIGA / TERAKHIR (SP - 3)',
          badgeColor: 'bg-rose-100 text-rose-900 border-rose-300',
          headerBg: 'from-rose-700 via-rose-800 to-rose-950',
          severityText: 'Peringatan Terakhir (Berat / Final Menuju PHK)',
          defaultReasons: [
            'Tidak menunjukkan iktikad baik dan perbaikan kinerja setelah diterbitkannya Surat Peringatan Pertama dan Kedua.',
            employee.alphaDays && employee.alphaDays >= 2
              ? `Melakukan pengabaian tugas kerja (alpa) berulang sebanyak ${employee.alphaDays} hari kerja yang menyebabkan kerugian jadwal rilis SPK konveksi.`
              : 'Melakukan pelanggaran berat terhadap tata tertib kerja dan SOP keamanan workshop AL HIJAZ GARMENT.',
            'Tindakan insubordinasi atau kelalaian fatal dalam menjalankan instruksi pimpinan kerja konveksi.'
          ],
          consequence: 'Surat Peringatan Ketiga (SP-3) ini merupakan PERINGATAN TERAKHIR dan berlaku selama 6 (enam) bulan. Apabila Saudara/i terbukti kembali melakukan 1 (satu) kali saja pelanggaran disiplin kerja, ketidakhadiran tanpa izin sah, atau kelalaian SOP dalam masa berlaku surat ini, maka AL HIJAZ GARMENT berhak langsung melakukan PEMUTUSAN HUBUNGAN KERJA (PHK) sepihak sesuai ketentuan Pasal 161 UU Ketenagakerjaan No. 13/2003 Jo. UU No. 6/2023 tanpa kewajiban memberikan uang pesangon selain hak normatif yang berlaku.'
        };
    }
  };

  const config = getLevelConfig();

  const handlePrint = () => {
    const docTitle = `Surat_Peringatan_${warningLevel}_${employee.name.replace(/[^a-zA-Z0-9]/g, '_')}_${currentYear}`;
    triggerPrintDocument('printable-warning-letter', docTitle);
  };

  const handleSendWhatsApp = () => {
    const message = 
`*AL HIJAZ GARMENT - HRD & LEGAL*
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
*PEMBERITAHUAN RESMI: ${config.title}*
Nomor: *${letterNumber}*

Kepada Yth.
*${employee.name}* (${position})
NIK: ${nik}

Dengan hormat,
Berdasarkan hasil rekapitulasi presensi & kepatuhan SOP workshop periode berjalan, Manajemen HRD menerbitkan *${config.title}* kepada Saudara/i atas pelanggaran kedisiplinan kerja:

📋 *Fakta & Pelanggaran*:
• Akumulasi Keterlambatan: ${employee.lateMinutes || 0} Menit
• Alpa / Mangkir Kerja: ${employee.alphaDays || 0} Hari
${customViolations ? `• Catatan Khusus: ${customViolations}\n` : ''}
⚖️ *Ketetapan Sanksi*:
Surat Peringatan ini berlaku selama *6 (enam) bulan* (s/d ${expiryDateStr}). Bonus KPI & insentif periode ini ditiadakan.

Mohon segera temui Bagian HRD (Dinda Andani, SE / Ardiansyah Saputra, S.E) untuk menandatangani lembar komitmen perbaikan kerja fisik di Workshop.

_Dokumen fisik resmi tersimpan pada arsip legal perusahaan._
Bandung, ${issueDateStr}
*HRD & Direksi AL HIJAZ GARMENT*`;

    const url = createWhatsAppDirectLink(phone, message);
    window.open(url, '_blank');
  };

  const handleApplyStatus = () => {
    if (onSaveStatus) {
      onSaveStatus(warningLevel);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/80 p-2 sm:p-6 backdrop-blur-xs overflow-y-auto print:p-0 print:m-0 print:bg-transparent print:static print:overflow-visible print:block print:w-full select-none">
      <div className="relative w-full max-w-4xl rounded-3xl bg-white shadow-2xl border border-slate-200 my-4 sm:my-8 overflow-hidden print:m-0 print:p-0 print:border-none print:shadow-none print:rounded-none print:max-w-none print:w-full">
        
        {/* ================================================================= */}
        {/* TOP BAR / CONTROL CONTROLS (Hidden saat Cetak PDF)                 */}
        {/* ================================================================= */}
        <div className="sticky top-0 z-30 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900 px-6 py-4 text-white print:hidden border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${config.headerBg} shadow-md`}>
              <ShieldAlert className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-400">
                  Format Hukum Ketenagakerjaan
                </span>
                <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700 text-slate-300">
                  Pasal 161 UU No. 13/2003
                </span>
              </div>
              <h2 className="text-base font-black text-white">
                Penerbitan Surat Peringatan (SP) Resmi
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Tab Pilihan Tingkat SP */}
            <div className="flex items-center bg-slate-800/90 rounded-2xl p-1 border border-slate-700">
              {(['SP1', 'SP2', 'SP3'] as WarningLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setWarningLevel(lvl)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    warningLevel === lvl
                      ? lvl === 'SP1'
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : lvl === 'SP2'
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'bg-rose-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl === 'SP1' ? 'SP 1' : lvl === 'SP2' ? 'SP 2' : 'SP 3 (PHK)'}
                </button>
              ))}
            </div>

            {/* Tombol Cetak PDF */}
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white transition-all cursor-pointer shadow-md shadow-indigo-600/30 active:scale-95"
              title="Cetak format kertas A4 resmi atau simpan ke PDF"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak / PDF A4</span>
            </button>

            {/* Tombol Kirim WhatsApp */}
            <button
              type="button"
              onClick={handleSendWhatsApp}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white transition-all cursor-pointer shadow-md shadow-emerald-600/30 active:scale-95"
              title="Kirim surat peringatan ini langsung ke WhatsApp karyawan"
            >
              <Send className="h-4 w-4" />
              <span>Kirim WA</span>
            </button>

            {/* Tombol Tutup */}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* EDITABLE VIOLATION NOTES BAR (Hidden saat Cetak PDF)              */}
        {/* ================================================================= */}
        <div className="bg-amber-50/70 border-b border-amber-200 px-6 py-3 print:hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex-1 w-full">
            <label className="block text-[11px] font-bold text-amber-950 mb-1">
              Tambahkan Rincian Kronologi / Catatan Khusus Pelanggaran (Opsional):
            </label>
            <input
              type="text"
              value={customViolations}
              onChange={(e) => setCustomViolations(e.target.value)}
              placeholder="Contoh: Mengabaikan instruksi atasan mengenai tata cara potong bahan drill & terlambat 4 kali berturut-turut..."
              className="w-full rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-amber-600"
            />
          </div>
          {onSaveStatus && (
            <button
              type="button"
              onClick={handleApplyStatus}
              className="shrink-0 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all cursor-pointer"
            >
              Terapkan Status {warningLevel} ke KPI
            </button>
          )}
        </div>

        {/* ================================================================= */}
        {/* PRINTABLE WARNING LETTER BODY (A4 DOCUMENT)                       */}
        {/* ================================================================= */}
        <div
          id="printable-warning-letter"
          className="p-8 sm:p-12 space-y-6 text-slate-800 bg-white print:p-8 print:m-0 font-sans"
          style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
        >
          {/* 1. KOP SURAT RESMI PERUSAHAAN */}
          <div className="flex items-center justify-between pb-4 border-b-2 border-slate-900">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-slate-900 via-indigo-950 to-purple-900 text-white font-black text-2xl shadow-md border border-slate-700">
                A
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight text-slate-900 leading-none">
                  AL HIJAZ GARMENT
                </h1>
                <p className="text-xs font-black text-indigo-700 uppercase tracking-widest mt-1">
                  AL HIJAZ GARMENT &bull; Konveksi & Apparel Manufacturing
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Jl. Kp. Baru No. 38, RT 003/005, Cigending, Kec. Ujungberung, Kota Bandung, Jawa Barat 40611
                </p>
                <p className="text-[10px] text-slate-500">
                  Website: www.alhijaz-management-system.com &bull; Email: legal@www.alhijaz-management-system.com &bull; Hotline HRD: 0821-2563-3154
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className={`inline-block px-3 py-1 rounded-lg text-xs font-black border ${config.badgeColor}`}>
                {config.severityText}
              </span>
              <p className="text-[10px] text-slate-400 mt-1">
                Ref. Dokumen: {letterNumber}
              </p>
            </div>
          </div>
          {/* Garis Ganda Kop Surat Resmi */}
          <div className="h-0.5 bg-slate-900 -mt-5 mb-4" />

          {/* 2. NOMOR SURAT & PERIHAL */}
          <div className="text-center space-y-1 pt-2">
            <h2 className="text-base font-black text-slate-900 tracking-wide uppercase underline decoration-2 underline-offset-4">
              {config.title}
            </h2>
            <p className="font-mono text-xs font-bold text-slate-700">
              NOMOR: {letterNumber}
            </p>
          </div>

          {/* 3. PARAGRAF PEMBUKA */}
          <div className="text-xs text-slate-700 leading-relaxed text-justify">
            <p>
              Surat Peringatan ini diterbitkan oleh Manajemen Sumber Daya Manusia (HRD) & Legal AL HIJAZ GARMENT, berdasarkan evaluasi catatan kehadiran, kedisiplinan kerja, serta pemenuhan Standar Operasional Prosedur (SOP) workshop. Surat ini secara resmi ditujukan kepada:
            </p>
          </div>

          {/* 4. IDENTITAS KARYAWAN */}
          <div className="rounded-2xl border border-slate-300 bg-slate-50/60 p-4 text-xs">
            <table className="w-full text-left border-collapse">
              <tbody>
                <tr className="border-b border-slate-200/60">
                  <td className="py-1.5 font-bold text-slate-600 w-48">Nama Lengkap</td>
                  <td className="py-1.5 font-black text-slate-900">: {employee.name}</td>
                </tr>
                <tr className="border-b border-slate-200/60">
                  <td className="py-1.5 font-bold text-slate-600">Nomor Induk Kependudukan (NIK)</td>
                  <td className="py-1.5 font-mono font-bold text-slate-800">: {nik}</td>
                </tr>
                <tr className="border-b border-slate-200/60">
                  <td className="py-1.5 font-bold text-slate-600">Jabatan / Divisi Kerja</td>
                  <td className="py-1.5 font-bold text-indigo-900">: {position}</td>
                </tr>
                <tr className="border-b border-slate-200/60">
                  <td className="py-1.5 font-bold text-slate-600">Status Hubungan Kerja</td>
                  <td className="py-1.5 text-slate-800">: {contractDuration}</td>
                </tr>
                <tr>
                  <td className="py-1.5 font-bold text-slate-600">Alamat Domisili</td>
                  <td className="py-1.5 text-slate-800">: {address}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 5. LANDASAN HUKUM & ATURAN PERUSAHAAN */}
          <div className="text-xs text-slate-700 leading-relaxed text-justify space-y-1.5">
            <p className="font-bold text-slate-900">
              A. DASAR PENERBITAN SURAT PERINGATAN:
            </p>
            <ol className="list-decimal pl-5 space-y-1 text-slate-700">
              <li>Pasal 161 Undang-Undang Republik Indonesia Nomor 13 Tahun 2003 tentang Ketenagakerjaan Jo. Undang-Undang Nomor 6 Tahun 2023.</li>
              <li>Peraturan Perusahaan AL HIJAZ GARMENT Bab Kedisiplinan Kerja dan Tata Tertib Produksi Workshop.</li>
              <li>Surat Perjanjian Kerja Waktu Tertentu (PKWT) yang telah disepakati dan ditandatangani oleh kedua belah pihak.</li>
            </ol>
          </div>

          {/* 6. RINCIAN FAKTA & PELANGGARAN KERJA */}
          <div className="text-xs text-slate-700 leading-relaxed space-y-2">
            <p className="font-bold text-slate-900">
              B. RINCIAN BUKTI & FAKTA PELANGGARAN KEDISIPLINAN:
            </p>
            <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3 space-y-1.5">
              <p className="text-slate-800 font-medium">
                Berdasarkan data sistem presensi elektronik dan evaluasi atasan langsung, Saudara/i telah melakukan pelanggaran berupa:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-rose-950 font-medium">
                {config.defaultReasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
                {customViolations && (
                  <li className="font-bold">{customViolations}</li>
                )}
              </ul>
            </div>
          </div>

          {/* 7. KETETAPAN SANKSI & MASA BERLAKU */}
          <div className="text-xs text-slate-700 leading-relaxed space-y-2 text-justify">
            <p className="font-bold text-slate-900">
              C. KETETAPAN SANKSI, MASA BERLAKU & KONSEKUENSI HUKUM:
            </p>
            <p>
              {config.consequence}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Tanggal Mulai Berlaku</span>
                <span className="text-xs font-black text-slate-900">{issueDateStr}</span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Masa Berlaku Berakhir</span>
                <span className="text-xs font-black text-rose-700">{expiryDateStr} (6 Bulan)</span>
              </div>
            </div>
          </div>

          {/* 8. PENUTUP */}
          <div className="text-xs text-slate-700 leading-relaxed text-justify">
            <p>
              Demikian Surat Peringatan ini diterbitkan untuk diperhatikan dengan saksama dan dijadikan pedoman bagi Saudara/i dalam memperbaiki kedisiplinan dan tanggung jawab kerja demi tercapainya kelancaran operasional seluruh tim workshop AL HIJAZ GARMENT.
            </p>
          </div>

          {/* 9. LEMBAR PENGESAHAN & TANDA TANGAN RESMI */}
          <div className="pt-6 border-t border-slate-200">
            <div className="flex justify-between items-center text-xs text-slate-600 mb-4">
              <span>Ditetapkan di: <b>Bandung</b></span>
              <span>Pada Tanggal: <b>{issueDateStr}</b></span>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center text-xs">
              {/* Pihak 1: Karyawan */}
              <div className="space-y-1">
                <p className="font-bold text-slate-600">Penerima Peringatan,</p>
                <p className="text-[10px] text-slate-400">Karyawan Bersangkutan</p>
                <div className="h-20 flex items-center justify-center">
                  <span className="text-[10px] text-slate-300 italic border border-dashed border-slate-300 px-3 py-1 rounded">
                    (Tanda Tangan & Nama Terang)
                  </span>
                </div>
                <p className="font-black text-slate-900 underline decoration-slate-400 underline-offset-2">
                  {employee.name}
                </p>
                <p className="text-[10px] text-slate-500">{position}</p>
              </div>

              {/* Pihak 2: HRD & Keuangan */}
              <div className="space-y-1">
                <p className="font-bold text-slate-600">Dibuat Oleh,</p>
                <p className="text-[10px] text-slate-400">HRD & Admin Keuangan</p>
                <div className="h-20 flex items-center justify-center">
                  <div className="inline-block px-3 py-1 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-[10px] font-mono font-bold">
                    VERIFIED HRD
                  </div>
                </div>
                <p className="font-black text-slate-900 underline decoration-slate-400 underline-offset-2">
                  Dinda Andani, SE
                </p>
                <p className="text-[10px] text-slate-500">Admin Keuangan & HRD</p>
              </div>

              {/* Pihak 3: Direktur Utama & Cap Stempel Resmi */}
              <div className="space-y-1 relative">
                <p className="font-bold text-slate-600">Mengetahui & Menyetujui,</p>
                <p className="text-[10px] text-slate-400">Direktur Utama</p>
                
                {/* Visual Cap Stempel Digital Resmi */}
                <div className="h-20 flex items-center justify-center relative">
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-85 -rotate-6">
                    <div className="w-24 h-24 rounded-full border-2 border-indigo-700/80 flex flex-col items-center justify-center text-center p-1 bg-white/20">
                      <div className="w-20 h-20 rounded-full border border-dashed border-indigo-600/80 flex flex-col items-center justify-center p-0.5">
                        <span className="text-[7px] font-black tracking-tight text-indigo-900 uppercase">
                          CV AL HIJAZ GARMENT INDONESIA
                        </span>
                        <span className="text-[8px] font-black text-indigo-700 my-0.5">
                          NUSANTARA
                        </span>
                        <div className="h-px w-12 bg-indigo-500/50 my-0.2" />
                        <span className="text-[6px] font-bold text-indigo-800 tracking-wider">
                          LEGAL & HRD
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-indigo-950 font-bold bg-indigo-50/80 px-2 py-0.5 rounded border border-indigo-200 z-10">
                    APPROVED
                  </span>
                </div>

                <p className="font-black text-slate-900 underline decoration-slate-400 underline-offset-2">
                  Ardiansyah Saputra, S.E
                </p>
                <p className="text-[10px] text-slate-500">Owner & Direktur Utama</p>
              </div>
            </div>

            {/* Catatan Kaki Legal */}
            <div className="mt-8 pt-3 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-400 font-mono">
              <span>DOC-ID: {letterNumber} &bull; SISTEM ERP AL HIJAZ GARMENT VERSI 2.0</span>
              <span>BERKAS RESMI INTERNAL AL HIJAZ GARMENT</span>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* BOTTOM CONTROL BAR (Hidden saat Cetak PDF)                         */}
        {/* ================================================================= */}
        <div className="flex items-center justify-between bg-slate-50 px-6 py-4 border-t border-slate-200 print:hidden">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <AlertCircle className="h-4 w-4 text-slate-400" />
            <span>Dokumen ini sesuai UU Ketenagakerjaan Pasal 161 (Masa berlaku 6 bulan).</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-xs font-black text-white shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak / Simpan PDF A4</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
