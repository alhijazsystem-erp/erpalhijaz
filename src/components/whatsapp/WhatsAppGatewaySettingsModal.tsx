'use client';

import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  X, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Key, 
  Link as LinkIcon, 
  Settings, 
  Sliders, 
  Radio, 
  Clock, 
  Check,
  Smartphone,
  QrCode
} from 'lucide-react';

import { sendWhatsAppMessageAction } from '@/actions/orders';

interface WhatsAppGatewaySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WhatsAppGatewaySettingsModal: React.FC<WhatsAppGatewaySettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [provider, setProvider] = useState<'FONNTE' | 'WAHA' | 'CUSTOM'>('FONNTE');
  const [apiKey, setApiKey] = useState('ARMEY_DEV_KEY_FONNTE_888');
  const [endpointUrl, setEndpointUrl] = useState('https://api.fonnte.com/send');
  const [senderNumber, setSenderNumber] = useState('081299887766');
  const [autoSendOnRelay, setAutoSendOnRelay] = useState(true);
  const [autoSendOnNewOrder, setAutoSendOnNewOrder] = useState(true);

  // Test Message State
  const [testNumber, setTestNumber] = useState('081299887766');
  const [testMessage, setTestMessage] = useState('Halo selamat pagi/siang/malam Kak! 👋 Ini adalah pesan uji coba resmi dari AL HIJAZ GARMENT ERP (AL HIJAZ GARMENT). Gateway WhatsApp aktif dan siap digunakan 😊🙏');
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testStatus, setTestStatus] = useState<{ success?: boolean; message?: string } | null>(null);

  // Delivery Logs
  const [logs, setLogs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'SETTINGS' | 'LOGS'>('SETTINGS');
  const [isSaved, setIsSaved] = useState(false);

  // Live Device & QR Code State
  const [deviceStatus, setDeviceStatus] = useState<'connect' | 'disconnect' | 'checking'>('checking');
  const [deviceQuota, setDeviceQuota] = useState<string>('');
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [isLoadingQr, setIsLoadingQr] = useState<boolean>(false);
  const [showQrBox, setShowQrBox] = useState<boolean>(false);

  const checkDeviceStatus = async (requestQr = false) => {
    try {
      if (requestQr) setIsLoadingQr(true);
      const res = await fetch(`/api/whatsapp/device?qr=${requestQr ? 'true' : 'false'}`);
      const data = await res.json();
      if (data.success) {
        const isConnect = data.deviceStatus === 'connect';
        setDeviceStatus(isConnect ? 'connect' : 'disconnect');
        setDeviceQuota(data.quota || '');
        if (isConnect) {
          setShowQrBox(false);
        }
        if (data.qrUrl) {
          setQrUrl(data.qrUrl);
        }
      }
    } catch (e) {
      console.warn('Gagal cek status device:', e);
    } finally {
      setIsLoadingQr(false);
    }
  };

  // Fetch initial config & logs
  useEffect(() => {
    if (!isOpen) return;

    fetch('/api/whatsapp/config')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.config) {
          setProvider(data.config.provider || 'FONNTE');
          setApiKey(data.config.apiKey || '');
          setEndpointUrl(data.config.endpointUrl || 'https://api.fonnte.com/send');
          setSenderNumber(data.config.senderNumber || '081299887766');
          setAutoSendOnRelay(data.config.autoSendOnRelay ?? true);
          setAutoSendOnNewOrder(data.config.autoSendOnNewOrder ?? true);
        }
      })
      .catch((err) => console.error('Gagal mengambil config WA:', err));

    fetch('/api/whatsapp/send')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.logs)) {
          setLogs(data.logs);
        }
      })
      .catch((err) => console.error('Gagal mengambil logs WA:', err));

    checkDeviceStatus(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveConfig = async () => {
    try {
      const res = await fetch('/api/whatsapp/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          apiKey,
          endpointUrl,
          senderNumber,
          autoSendOnRelay,
          autoSendOnNewOrder,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2500);
      }
    } catch (error) {
      console.error('Gagal menyimpan config:', error);
    }
  };

  const handleSendTestMessage = async () => {
    if (!testNumber || !testMessage) return;
    setIsSendingTest(true);
    setTestStatus(null);

    try {
      // 1. Jika provider Fonnte & punya apiKey, panggil Fonnte langsung dari browser
      if (provider === 'FONNTE' && apiKey && !apiKey.includes('DEV_KEY')) {
        let cleanTarget = testNumber.replace(/\D/g, '');
        if (cleanTarget.startsWith('0')) cleanTarget = '62' + cleanTarget.slice(1);
        else if (!cleanTarget.startsWith('62')) cleanTarget = '62' + cleanTarget;

        const fonnteRes = await fetch('https://api.fonnte.com/send', {
          method: 'POST',
          headers: {
            'Authorization': apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            target: cleanTarget,
            message: testMessage,
            countryCode: '62',
          }),
        });

        const fonnteData = await fonnteRes.json();
        if (fonnteData.status === true) {
          setTestStatus({
            success: true,
            message: `Pesan sukses terkirim ke WhatsApp +${cleanTarget}! Kuota sisa: ${fonnteData.quota?.[senderNumber]?.remaining ?? 'Tersedia'}`,
          });
        } else {
          setTestStatus({
            success: false,
            message: fonnteData.reason || 'Fonnte menolak pengiriman pesan.',
          });
        }
      } else {
        // 2. Mode simulasi atau server action
        const result = await sendWhatsAppMessageAction({
          target: testNumber,
          message: testMessage,
        });

        setTestStatus({
          success: result?.success ?? true,
          message: result?.message || 'Pesan uji coba berhasil diproses!',
        });
      }

      // Refresh logs
      fetch('/api/whatsapp/send')
        .then((r) => r.json())
        .then((d) => {
          if (d?.success && Array.isArray(d.logs)) setLogs(d.logs);
        })
        .catch(() => {});
    } catch (error: any) {
      setTestStatus({
        success: false,
        message: error.message || 'Koneksi ke gateway gagal',
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200 my-8">
        
        {/* HEADER MODAL */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <span>Otomatisasi WhatsApp Gateway API</span>
                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                  Fonnte / WAHA
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Kirim notifikasi otomatis ke konsumen saat pesanan berpindah tahapan meja kerja.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* TABS SELECTOR */}
        <div className="flex items-center border-b border-slate-200 px-6 bg-white text-xs">
          <button
            onClick={() => setActiveTab('SETTINGS')}
            className={`py-3 px-4 font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'SETTINGS'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>Pengaturan Gateway</span>
          </button>

          <button
            onClick={() => setActiveTab('LOGS')}
            className={`py-3 px-4 font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'LOGS'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Riwayat Pengiriman ({logs.length})</span>
          </button>
        </div>

        {/* CONTENT */}
        <div className="p-6 space-y-5 text-xs max-h-[70vh] overflow-y-auto">
          {activeTab === 'SETTINGS' ? (
            <div className="space-y-4">
              {/* STATUS KONEKSI DEVICE WHATSAPP (FONNTE LIVE MONITOR) */}
              <div className={`p-4 rounded-2xl border transition-all ${
                deviceStatus === 'connect'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-950'
                  : deviceStatus === 'disconnect'
                  ? 'bg-rose-500/10 border-rose-500/40 text-rose-950'
                  : 'bg-slate-100 border-slate-200 text-slate-800'
              }`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-3 h-3 rounded-full shrink-0 ${
                      deviceStatus === 'connect' 
                        ? 'bg-emerald-500 animate-pulse' 
                        : deviceStatus === 'disconnect' 
                        ? 'bg-rose-500' 
                        : 'bg-amber-400'
                    }`} />
                    <div>
                      <p className="font-black text-xs flex items-center gap-1.5">
                        <span>Status WhatsApp Server:</span>
                        {deviceStatus === 'connect' ? (
                          <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-bold">TERHUBUNG (ONLINE)</span>
                        ) : deviceStatus === 'disconnect' ? (
                          <span className="text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full font-bold">TERPUTUS (OFFLINE)</span>
                        ) : (
                          <span className="text-slate-500 font-normal">Memeriksa status...</span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {deviceStatus === 'connect'
                          ? `Nomor CS: ${senderNumber} • Sisa Kuota: ${deviceQuota} pesan. Notifikasi otomatis aktif!`
                          : `WhatsApp belum ditautkan / sesi berakhir. Pindai QR Code untuk mengaktifkan kembali.`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => checkDeviceStatus(false)}
                      className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold transition-all cursor-pointer"
                      title="Cek Status Terkini"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>

                    {deviceStatus === 'disconnect' && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextState = !showQrBox;
                          setShowQrBox(nextState);
                          if (nextState) checkDeviceStatus(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>{showQrBox ? 'Tutup QR' : 'Tampilkan QR Scan'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* QR CODE DISPLAY BOX */}
                {showQrBox && (
                  <div className="mt-4 pt-4 border-t border-rose-200/60 flex flex-col items-center gap-3 animate-in fade-in">
                    <p className="font-black text-xs text-slate-900 text-center">
                      Pindai QR Code ini menggunakan WhatsApp di HP CS ({senderNumber}):
                    </p>
                    <div className="p-3 bg-white rounded-2xl border-2 border-slate-300 shadow-lg">
                      {isLoadingQr ? (
                        <div className="w-48 h-48 flex flex-col items-center justify-center gap-2 text-slate-400">
                          <RefreshCw className="h-6 w-6 animate-spin text-indigo-600" />
                          <span className="text-[10px]">Memuat QR Code...</span>
                        </div>
                      ) : qrUrl ? (
                        <img 
                          src={qrUrl.startsWith('data:') ? qrUrl : `data:image/png;base64,${qrUrl}`} 
                          alt="Scan QR WhatsApp" 
                          className="w-48 h-48 object-contain"
                        />
                      ) : (
                        <div className="w-48 h-48 flex flex-col items-center justify-center gap-2 text-slate-500 p-4 text-center">
                          <AlertCircle className="h-6 w-6 text-amber-500" />
                          <span className="text-[10px]">Gagal memuat QR Code. Pastikan API Key Fonnte valid.</span>
                        </div>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-600 space-y-1 text-center max-w-sm">
                      <p>1. Buka aplikasi <strong>WhatsApp</strong> di HP CS (<strong>{senderNumber}</strong>).</p>
                      <p>2. Ketuk <strong>Titik Tiga ⋮</strong> (Android) atau <strong>Pengaturan ⚙️</strong> (iPhone) ➜ pilih <strong>Perangkat Tertaut (Linked Devices)</strong>.</p>
                      <p>3. Ketuk <strong>Tautkan Perangkat</strong> lalu arahkan kamera ke QR Code di atas.</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => checkDeviceStatus(true)}
                      className="mt-1 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Muat Ulang QR Code Baru</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Pilihan Provider */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Penyedia Gateway WhatsApp (Provider)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'FONNTE', label: 'Fonnte (Resmi)', desc: 'api.fonnte.com' },
                    { id: 'WAHA', label: 'WAHA (Self-Hosted)', desc: 'Docker / Localhost' },
                    { id: 'CUSTOM', label: 'Simulasi / Custom', desc: 'Bebas Token / Dev' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setProvider(p.id as any)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        provider === p.id
                          ? 'border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/30'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-black text-slate-900 block">{p.label}</span>
                      <span className="text-[10px] text-slate-500">{p.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* API Key / Token */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  API Key / Token Otentikasi
                </label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Masukkan Token Fonnte / WAHA..."
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs font-mono"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  *Untuk mode simulasi lokal, token default sudah aktif dan siap langsung dicoba.
                </p>
              </div>

              {/* Endpoint URL */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Webhook / Endpoint URL
                </label>
                <div className="relative">
                  <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={endpointUrl}
                    onChange={(e) => setEndpointUrl(e.target.value)}
                    placeholder="https://api.fonnte.com/send"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Nomor Pengirim CS */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nomor WhatsApp CS Workshop (Sender)
                </label>
                <div className="relative">
                  <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder="081299887766"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              {/* Opsi Otomatisasi (Toggles) */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Pemicu Otomatis (Automation Triggers)
                </span>

                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <span className="font-bold text-slate-800 block">Kirim Otomatis Saat Estafet Divisi Maju</span>
                    <span className="text-[10px] text-slate-500">
                      Mengirim WhatsApp ke konsumen setiap operator mengklik &quot;Oper ke Divisi Selanjutnya&quot;
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoSendOnRelay}
                    onChange={(e) => setAutoSendOnRelay(e.target.checked)}
                    className="h-4 w-4 rounded-md text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer border-t border-slate-200/80 pt-2">
                  <div>
                    <span className="font-bold text-slate-800 block">Kirim Otomatis Saat Ada Pesanan Baru Masuk</span>
                    <span className="text-[10px] text-slate-500">
                      Mengirim notifikasi invoice & SPK langsung ke WhatsApp klien saat pesanan dibuat
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoSendOnNewOrder}
                    onChange={(e) => setAutoSendOnNewOrder(e.target.checked)}
                    className="h-4 w-4 rounded-md text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </label>
              </div>

              {/* Tombol Simpan */}
              <button
                type="button"
                onClick={handleSaveConfig}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5 shadow-md shadow-emerald-700/20 transition-all cursor-pointer"
              >
                {isSaved ? <Check className="h-4 w-4" /> : <Settings className="h-4 w-4" />}
                <span>{isSaved ? 'Konfigurasi Berhasil Disimpan ke Database!' : 'Simpan Konfigurasi Gateway'}</span>
              </button>

              {/* Bagian Uji Coba Kirim Langsung */}
              <div className="border-t border-slate-200 pt-4 space-y-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Uji Coba Pengiriman Pesan Langsung (Test Send)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={testNumber}
                    onChange={(e) => setTestNumber(e.target.value)}
                    placeholder="Nomor Tujuan (08...)"
                    className="col-span-1 rounded-xl border border-slate-300 p-2 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={testMessage}
                    onChange={(e) => setTestMessage(e.target.value)}
                    placeholder="Tulis pesan uji coba..."
                    className="col-span-2 rounded-xl border border-slate-300 p-2 text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSendTestMessage}
                  disabled={isSendingTest}
                  className="flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-bold transition-all disabled:opacity-50"
                >
                  {isSendingTest ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5 text-emerald-600" />}
                  <span>{isSendingTest ? 'Mengirim...' : 'Kirim Pesan Uji Coba'}</span>
                </button>

                {testStatus && (
                  <div
                    className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                      testStatus.success ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' : 'bg-rose-50 text-rose-900 border border-rose-200'
                    }`}
                  >
                    {testStatus.success ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> : <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />}
                    <span>{testStatus.message}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* RIWAYAT PENGIRIMAN LOGS */
            <div className="space-y-2.5">
              {logs.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  Belum ada log pesan yang dikirim melalui gateway.
                </div>
              ) : (
                logs.map((log, index) => (
                  <div
                    key={index}
                    className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-bold text-slate-800 flex items-center gap-1.5">
                        <Smartphone className="h-3.5 w-3.5 text-slate-500" />
                        +{log.target}
                      </span>
                      <span
                        className={`px-2 py-0.2 rounded-full font-bold text-[10px] ${
                          log.status === 'SENT'
                            ? 'bg-emerald-100 text-emerald-800'
                            : log.status === 'SIMULATED'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {log.status} &bull; {log.provider}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">{log.detail}</p>
                    <span className="text-[10px] text-slate-400 block pt-0.5">
                      {new Date(log.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} &bull; ID: {log.messageId}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
