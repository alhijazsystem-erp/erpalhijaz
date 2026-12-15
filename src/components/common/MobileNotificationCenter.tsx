'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Bell, 
  BellOff, 
  MessageSquare, 
  ShoppingBag, 
  ArrowRightLeft, 
  X, 
  ChevronRight, 
  Volume2, 
  VolumeX, 
  Sparkles,
  Zap,
  CheckCircle2,
  Smartphone
} from 'lucide-react';
import { 
  playNotificationSound, 
  triggerMobileVibration, 
  isSoundEnabled, 
  toggleSoundEnabled,
  getAudioContext,
} from '@/lib/audioNotifications';
import { registerServiceWorkerAndPush, triggerTestServerPush } from '@/lib/webPushClient';

export interface MobileNotificationPayload {
  id: string;
  type: 'order' | 'chat' | 'relay';
  title: string;
  message: string;
  timestamp: string;
  badge?: string;
  orderId?: string;
  fromStageLabel?: string;
  toStageLabel?: string;
}

export const MobileNotificationCenter: React.FC = () => {
  const [activeNotification, setActiveNotification] = useState<MobileNotificationPayload | null>(null);
  const [soundActive, setSoundActive] = useState<boolean>(true);
  const [permissionState, setPermissionState] = useState<NotificationPermission>('default');
  const [isDeniedDismissed, setIsDeniedDismissed] = useState<boolean>(false);
  const [showPushBanner, setShowPushBanner] = useState<boolean>(false);
  const [showTroubleshootModal, setShowTroubleshootModal] = useState<boolean>(false);
  const [isSubscribingPush, setIsSubscribingPush] = useState<boolean>(false);
  const [isTestingPush, setIsTestingPush] = useState<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const recentNotificationsRef = useRef<Map<string, number>>(new Map());

  // Web Audio auto-unlock pada gestur sentuh pertama di HP
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const unlockAudio = () => {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      window.removeEventListener('touchstart', unlockAudio);
      window.removeEventListener('click', unlockAudio);
    };

    window.addEventListener('touchstart', unlockAudio, { passive: true });
    window.addEventListener('click', unlockAudio, { passive: true });

    return () => {
      window.removeEventListener('touchstart', unlockAudio);
      window.removeEventListener('click', unlockAudio);
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const dismissed = localStorage.getItem('armey_push_denied_dismissed') === 'true';
        setIsDeniedDismissed(dismissed);
      } catch {}

      setSoundActive(isSoundEnabled());
      if ('Notification' in window) {
        setPermissionState(Notification.permission);
        
        // 1. Jika sudah diizinkan, sync subscription push ke server satu kali per sesi
        if (Notification.permission === 'granted') {
          const alreadySyncedSession = sessionStorage.getItem('armey_push_synced_session');
          if (!alreadySyncedSession) {
            sessionStorage.setItem('armey_push_synced_session', 'true');
            registerServiceWorkerAndPush().catch(() => {});
          }
        } else if (Notification.permission === 'default') {
          // Tampilkan prompt aktivasi jika belum di-snooze di sesi browser saat ini
          const snoozed = sessionStorage.getItem('armey_push_prompt_snoozed');
          if (!snoozed) {
            setShowPushBanner(true);
          }
        }
      }
    }
  }, []);

  useEffect(() => {
    const handleSoundSettingChange = (e: any) => {
      if (e.detail && typeof e.detail.enabled === 'boolean') {
        setSoundActive(e.detail.enabled);
      } else {
        setSoundActive(isSoundEnabled());
      }
    };

    const handleOpenTroubleshoot = () => {
      setShowTroubleshootModal(true);
    };

    const handleDirectPushRequest = () => {
      handleEnablePush();
    };

    window.addEventListener('armey_sound_setting_changed', handleSoundSettingChange);
    window.addEventListener('armey_open_notification_settings', handleOpenTroubleshoot);
    window.addEventListener('armey_request_push_permission', handleDirectPushRequest);
    return () => {
      window.removeEventListener('armey_sound_setting_changed', handleSoundSettingChange);
      window.removeEventListener('armey_open_notification_settings', handleOpenTroubleshoot);
      window.removeEventListener('armey_request_push_permission', handleDirectPushRequest);
    };
  }, []);

  const handleDismissDeniedPill = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsDeniedDismissed(true);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_push_denied_dismissed', 'true');
      } catch {}
    }
  };

  const handleRecheckPermission = () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const current = Notification.permission;
      setPermissionState(current);
      if (current === 'granted') {
        setIsDeniedDismissed(true);
        setShowTroubleshootModal(false);
        registerServiceWorkerAndPush().catch(() => {});
        alert('✅ Alhamdulillah! Notifikasi HP Berhasil Aktif!\nPonsel Anda kini akan menerima notifikasi status bar dan suara.');
      } else if (current === 'default') {
        handleEnablePush();
      } else {
        alert('⚠️ Izin notifikasi masih berstatus DIBLOKIR di browser ini.\n\nCara Membuka:\n1. Ketuk ikon Gembok 🔒 di samping link alamat web browser (paling atas).\n2. Pilih Izin Situs (Permissions) ➔ Notifikasi ➔ Ubah menjadi Izinkan (Allow).\n3. Kemudian refresh halaman.');
      }
    }
  };

  const handleEnablePush = async () => {
    setIsSubscribingPush(true);
    try {
      const res = await registerServiceWorkerAndPush();
      if (typeof window !== 'undefined' && 'Notification' in window) {
        setPermissionState(Notification.permission);
      }
      if (res.success) {
        setShowPushBanner(false);
        playNotificationSound('order', 0.9);
        triggerMobileVibration('order');
        showNotification({
          id: `push-enabled-${Date.now()}`,
          type: 'relay',
          title: 'Notifikasi HP Berhasil Aktif! 🚀',
          message: 'Ponsel Anda akan menerima notifikasi status bar dan suara saat aplikasi sedang tidak dibuka.',
          timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          badge: 'BACKGROUND AKTIF',
        });
      } else {
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'denied') {
          setShowTroubleshootModal(true);
        } else {
          alert(res.message);
        }
      }
    } finally {
      setIsSubscribingPush(false);
    }
  };

  const handleTestNotification = async () => {
    setIsTestingPush(true);
    try {
      playNotificationSound('order', 0.95);
      triggerMobileVibration('order');
      showNotification({
        id: `test-instant-${Date.now()}`,
        type: 'order',
        title: 'Tes Notifikasi HP Al Hijaz System 🎉',
        message: 'Suara, getaran HP, dan notifikasi status bar berfungsi dengan sempurna!',
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        badge: 'TES SUKSES',
      });

      // Kirim juga tes push background via server
      await triggerTestServerPush('relay');
    } finally {
      setIsTestingPush(false);
    }
  };

  const handleDismissPushBanner = () => {
    setShowPushBanner(false);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('armey_push_prompt_snoozed', 'true');
      try {
        localStorage.removeItem('armey_push_banner_dismissed');
      } catch {}
    }
  };

  const showNotification = (payload: MobileNotificationPayload) => {
    // Anti-Duplikasi Notifikasi: Cegah notifikasi yang sama muncul berulang dalam 4 detik
    const dedupKey = `${payload.type}_${payload.orderId || ''}_${payload.title}_${payload.message}`;
    const now = Date.now();
    const lastFired = recentNotificationsRef.current.get(dedupKey) || 0;
    if (now - lastFired < 4000) {
      return;
    }
    recentNotificationsRef.current.set(dedupKey, now);

    // Bersihkan cache lama jika sudah terlalu banyak
    if (recentNotificationsRef.current.size > 30) {
      for (const [k, t] of recentNotificationsRef.current.entries()) {
        if (now - t > 15000) recentNotificationsRef.current.delete(k);
      }
    }

    setActiveNotification(payload);

    // 1. Audio Alert (Web Audio Synthesizer)
    playNotificationSound(payload.type, 0.9);

    // 2. Mobile Device Vibration (HP Getar)
    triggerMobileVibration(payload.type);

    // 3. Native System Notification (Status Bar & Lockscreen Android / iOS PWA)
    // Di Android Chrome, new Notification() wajib menggunakan reg.showNotification() via Service Worker!
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      const notifOptions: any = {
        body: payload.message,
        icon: '/icon-192.png',
        badge: '/badge-96.png',
        vibrate: [250, 100, 250, 100, 350],
        tag: payload.id || `armey-notif-${Date.now()}`,
        renotify: true,
        data: {
          url: payload.type === 'chat' ? '/?openChat=true' : payload.type === 'relay' ? '/?tab=relay' : '/?tab=orders',
          orderId: payload.orderId,
          type: payload.type,
        },
      };

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then((reg) => {
          reg.showNotification(payload.title, notifOptions);
        }).catch(() => {
          try {
            new Notification(payload.title, notifOptions);
          } catch {}
        });
      } else {
        try {
          new Notification(payload.title, notifOptions);
        } catch {}
      }
    }

    // 4. Auto dismiss setelah 6.5 detik
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setActiveNotification(null);
    }, 6500);
  };

  useEffect(() => {
    // 1. Notifikasi Order Baru Masuk
    const handleOrderNotification = (e: any) => {
      const detail = e.detail || {};
      showNotification({
        id: `order-notif-${Date.now()}`,
        type: 'order',
        title: detail.title || 'Pesanan Baru Masuk! 🎉',
        message: detail.message || 'Terdapat pesanan baru yang berhasil masuk ke sistem.',
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        badge: detail.badge || 'ORDER BARU',
        orderId: detail.orderId,
      });
    };

    // 2. Notifikasi Chat Tim Workshop Masuk
    const handleChatNotification = (e: any) => {
      const detail = e.detail || {};
      showNotification({
        id: `chat-notif-${Date.now()}`,
        type: 'chat',
        title: detail.title || `Pesan: ${detail.senderName || 'Divisi Workshop'} (${detail.senderRole || 'Chat'})`,
        message: detail.text || detail.message || 'Mengirim pesan baru...',
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        badge: 'CHAT TIM',
      });
    };

    // 3. Notifikasi Setiap Perpindahan Estafet Workflow
    const handleRelayNotification = (e: any) => {
      const detail = e.detail || {};
      const spk = detail.spkNumber || 'SPK';
      const customer = detail.customerName || 'Konsumen';
      const toLabel = detail.toStageLabel || detail.toStage || 'Tahap Berikutnya';

      showNotification({
        id: `relay-notif-${Date.now()}`,
        type: 'relay',
        title: `Estafet Bergeser: ${spk}! ⚡`,
        message: `${customer} • Masuk ke Meja [${toLabel}]${detail.notice ? ` - "${detail.notice}"` : ''}`,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        badge: 'ESTAFET WORKSHOP',
        orderId: detail.orderId,
        fromStageLabel: detail.fromStageLabel,
        toStageLabel: toLabel,
      });
    };

    // 4. Trigger Tes Notifikasi
    const handleTestNotification = (e: any) => {
      const detail = e.detail || {};
      const testType = detail.type || 'order';
      if (testType === 'chat') {
        showNotification({
          id: `test-chat-${Date.now()}`,
          type: 'chat',
          title: 'Tes Notifikasi: Chat Tim Workshop 💬',
          message: 'Fariz Arsy (Desain): Mockup visual SPK-2026-0012 siap di-review!',
          timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          badge: 'CHAT TIM',
        });
      } else if (testType === 'relay') {
        showNotification({
          id: `test-relay-${Date.now()}`,
          type: 'relay',
          title: 'Tes Notifikasi: Estafet Bergeser ⚡',
          message: 'PT Maju Bersama • Masuk ke Meja [Meja Potong (Cutting)]',
          timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          badge: 'ESTAFET WORKSHOP',
        });
      } else {
        showNotification({
          id: `test-order-${Date.now()}`,
          type: 'order',
          title: 'Tes Notifikasi: Order Baru Masuk! 🎉',
          message: 'PT Maju Bersama - Polo Shirt Lacoste CVC (120 Pcs)',
          timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          badge: 'ORDER BARU',
        });
      }
    };

    window.addEventListener('armey_mobile_order_notification', handleOrderNotification);
    window.addEventListener('armey_mobile_chat_notification', handleChatNotification);
    window.addEventListener('armey_mobile_relay_notification', handleRelayNotification);
    window.addEventListener('armey_test_notification', handleTestNotification);

    return () => {
      window.removeEventListener('armey_mobile_order_notification', handleOrderNotification);
      window.removeEventListener('armey_mobile_chat_notification', handleChatNotification);
      window.removeEventListener('armey_mobile_relay_notification', handleRelayNotification);
      window.removeEventListener('armey_test_notification', handleTestNotification);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleToggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = toggleSoundEnabled();
    setSoundActive(next);
  };

  const handleCardClick = () => {
    if (!activeNotification) return;

    if (activeNotification.type === 'chat') {
      window.dispatchEvent(new CustomEvent('armey_open_chat'));
    } else if (activeNotification.type === 'relay') {
      window.dispatchEvent(new CustomEvent('armey_open_relay_tab', { 
        detail: { orderId: activeNotification.orderId } 
      }));
    } else if (activeNotification.type === 'order') {
      window.dispatchEvent(new CustomEvent('armey_open_orders_tab', { 
        detail: { orderId: activeNotification.orderId } 
      }));
    }

    setActiveNotification(null);
  };

  return (
    <>
      {/* 1. BANNER AKTIVASI BACKGROUND NOTIFIKASI DI HP (JIKA BELUM DIIZINKAN) */}
      {/* 1. MODAL/BANNER AKTIVASI BACKGROUND NOTIFIKASI DI HP (JIKA BELUM DIIZINKAN) */}
      {showPushBanner && permissionState === 'default' && (
        <div className="fixed inset-0 sm:inset-auto sm:bottom-6 sm:right-6 sm:max-w-md z-[99990] flex items-end sm:items-center justify-center p-4 bg-slate-950/70 sm:bg-transparent backdrop-blur-sm sm:backdrop-blur-none animate-in fade-in duration-300">
          <div className="w-full bg-slate-900 border-2 border-amber-500/60 rounded-3xl p-5 text-white shadow-2xl backdrop-blur-xl animate-in slide-in-from-bottom-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
                  <Smartphone className="h-6 w-6 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-black text-sm sm:text-base text-white leading-tight">
                      Aktifkan Notifikasi HP Al Hijaz System
                    </h4>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-400 text-slate-950 uppercase tracking-wider">
                      Wajib
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed mt-1.5">
                    Notifikasi order baru, chat, & estafet workshop akan <b className="text-amber-300">tetap masuk & berbunyi di HP Anda</b> walaupun aplikasi sedang <b>TIDAK DIBUKA</b> atau HP dikunci.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDismissPushBanner}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                title="Tutup sementara"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={handleTestNotification}
                disabled={isTestingPush}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-amber-300 hover:text-amber-200 bg-amber-500/10 hover:bg-amber-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
                title="Coba tes bunyi lonceng & getar di HP ini"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>{isTestingPush ? 'Mencoba...' : 'Tes Suara'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDismissPushBanner}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Nanti
                </button>
                <button
                  type="button"
                  onClick={handleEnablePush}
                  disabled={isSubscribingPush}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg active:scale-95 transition-all cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  <span>{isSubscribingPush ? 'Mengaktifkan...' : 'Izinkan Sekarang 🚀'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1b. PILL PERINGATAN JIKA IZIN NOTIFIKASI DIBLOKIR DI PENGATURAN HP */}
      {permissionState === 'denied' && !isDeniedDismissed && (
        <div className="fixed bottom-20 left-4 right-4 sm:bottom-6 sm:left-auto sm:right-6 sm:max-w-sm z-[9980] animate-in slide-in-from-bottom-3 fade-in">
          <div 
            onClick={() => setShowTroubleshootModal(true)}
            className="group bg-rose-950/95 border-2 border-rose-500/70 rounded-2xl p-3 text-white shadow-xl backdrop-blur-xl flex items-center justify-between gap-3 cursor-pointer hover:bg-rose-900/90 transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/40 shrink-0">
                <BellOff className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-xs text-white leading-tight">
                  Notifikasi HP Terblokir
                </p>
                <p className="text-[10px] text-rose-200 truncate mt-0.5">
                  Ketuk untuk panduan buka blokir
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] text-rose-300 font-semibold underline hidden sm:inline">Panduan</span>
              <button
                type="button"
                onClick={handleDismissDeniedPill}
                title="Tutup & sembunyikan peringatan ini"
                className="p-1.5 rounded-xl bg-rose-900/60 hover:bg-rose-600 text-rose-200 hover:text-white transition-colors cursor-pointer border border-rose-700/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PANDUAN & PENGATURAN NOTIFIKASI DI HP */}
      {showTroubleshootModal && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border-2 border-amber-500/50 p-6 shadow-2xl space-y-4 text-white max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowTroubleshootModal(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400">
                <Bell className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">
                  Panduan Notifikasi HP Al Hijaz System
                </h3>
                <p className="text-xs text-slate-400">
                  Status Saat Ini: <b className={permissionState === 'granted' ? 'text-emerald-400' : permissionState === 'denied' ? 'text-rose-400' : 'text-amber-400'}>
                    {permissionState === 'granted' ? 'AKTIF (Diizinkan)' : permissionState === 'denied' ? 'DIBLOKIR DI PENGATURAN HP' : 'BELUM DIIZINKAN'}
                  </b>
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-2">
                <p className="font-bold text-amber-300 flex items-center gap-1.5 text-sm">
                  <span>📱</span> Untuk HP Android (Chrome / Aplikasi):
                </p>
                <ol className="list-decimal list-inside space-y-1.5 leading-relaxed text-slate-300">
                  <li>Ketuk ikon <b>Gembok 🔒</b> di sebelah kiri alamat web browser (paling atas).</li>
                  <li>Pilih <b>Izin Situs (Permissions) &rarr; Notifikasi &rarr; Izinkan (Allow)</b>.</li>
                  <li>Atau buka <b>Setelan HP &rarr; Aplikasi &rarr; Kelola Aplikasi &rarr; Chrome / Al Hijaz System &rarr; Notifikasi: Aktifkan Semua</b>.</li>
                  <li>Setelah itu, ketuk tombol <b>"Periksa Ulang Izin"</b> di bawah ini.</li>
                </ol>
                <div className="mt-2.5 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200">
                  ⚡ <b>Penting (Xiaomi/Oppo/Vivo/Samsung):</b> Buka Info Aplikasi Al Hijaz System &rarr; <b>Penghemat Baterai &rarr; Pilih "Tidak Ada Pembatasan" (Unrestricted)</b> agar Android tidak mematikan notifikasi saat HP standby/terkunci.
                </div>
              </div>

              <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-2">
                <p className="font-bold text-cyan-300 flex items-center gap-1.5 text-sm">
                  <span>🍎</span> Untuk Pengguna iPhone (iOS 16.4+):
                </p>
                <ol className="list-decimal list-inside space-y-1.5 leading-relaxed text-slate-300">
                  <li>Buka website di Safari, ketuk tombol <b>Bagikan (Share) 📤</b>.</li>
                  <li>Pilih menu <b>"Tambah ke Layar Utama" (Add to Home Screen)</b>.</li>
                  <li>Buka Al Hijaz System dari ikon di Layar Utama iPhone, lalu ketuk <b>"Izinkan Notifikasi"</b>.</li>
                </ol>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={handleTestNotification}
                disabled={isTestingPush}
                className="w-full sm:flex-1 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
              >
                <Zap className="h-4 w-4 text-amber-300" />
                <span>{isTestingPush ? 'Menguji...' : 'Tes Bunyi & Getar'}</span>
              </button>

              <button
                type="button"
                onClick={handleRecheckPermission}
                className="w-full sm:flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Periksa Ulang Izin 🔄</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleDismissDeniedPill();
                  setShowTroubleshootModal(false);
                }}
                className="w-full sm:w-auto py-2.5 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white font-medium text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Tutup & Jangan Ingatkan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. FLOATING HEADS-UP NOTIFICATION (MELAYANG DARI ATAS LAYAR HP) */}
      {activeNotification && (
        <div className="fixed top-3 left-3 right-3 sm:top-5 sm:right-6 sm:left-auto sm:max-w-md z-[9999] animate-in slide-in-from-top-6 fade-in duration-300">
          <div 
            onClick={handleCardClick}
            className={`rounded-2xl p-4 text-white shadow-2xl border backdrop-blur-xl cursor-pointer transition-all transform hover:scale-[1.02] active:scale-95 ${
              activeNotification.type === 'order'
                ? 'bg-gradient-to-r from-emerald-950/95 via-teal-950/95 to-slate-950/95 border-emerald-400/60 ring-2 ring-emerald-500/40 shadow-emerald-950/50'
                : activeNotification.type === 'relay'
                ? 'bg-gradient-to-r from-amber-950/95 via-slate-950/95 to-cyan-950/95 border-amber-400/60 ring-2 ring-amber-500/40 shadow-amber-950/50'
                : 'bg-gradient-to-r from-indigo-950/95 via-purple-950/95 to-slate-950/95 border-purple-400/60 ring-2 ring-purple-500/40 shadow-purple-950/50'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {/* Icon Avatar */}
                <div className={`p-2.5 rounded-xl shrink-0 shadow-lg flex items-center justify-center ${
                  activeNotification.type === 'order' 
                    ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 shadow-emerald-500/20 animate-pulse' 
                    : activeNotification.type === 'relay'
                    ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950 shadow-amber-500/20'
                    : 'bg-gradient-to-br from-purple-400 to-indigo-500 text-white shadow-purple-500/20'
                }`}>
                  {activeNotification.type === 'order' ? (
                    <ShoppingBag className="h-5 w-5" />
                  ) : activeNotification.type === 'relay' ? (
                    <ArrowRightLeft className="h-5 w-5" />
                  ) : (
                    <MessageSquare className="h-5 w-5" />
                  )}
                </div>

                {/* Info Konten */}
                <div className="space-y-1 pr-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full flex items-center gap-1 ${
                      activeNotification.type === 'order'
                        ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/40'
                        : activeNotification.type === 'relay'
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                        : 'bg-purple-400/20 text-purple-300 border border-purple-400/40'
                    }`}>
                      {activeNotification.type === 'order' && <Sparkles className="h-2.5 w-2.5" />}
                      {activeNotification.type === 'relay' && <Zap className="h-2.5 w-2.5" />}
                      {activeNotification.badge}
                    </span>
                    <span className="text-[10px] text-slate-300 font-mono">
                      {activeNotification.timestamp}
                    </span>
                  </div>

                  <h4 className="font-black text-xs sm:text-sm text-white leading-tight">
                    {activeNotification.title}
                  </h4>
                  <p className="text-xs text-slate-200/90 leading-snug line-clamp-2">
                    {activeNotification.message}
                  </p>
                </div>
              </div>

              {/* Action Buttons (Mute / Close) */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleSound}
                  title={soundActive ? 'Suara Aktif (Klik untuk Senyap)' : 'Suara Senyap (Klik untuk Bunyikan)'}
                  className={`p-1.5 rounded-lg transition-colors ${
                    soundActive 
                      ? 'text-amber-300 hover:bg-white/10' 
                      : 'text-slate-500 hover:bg-white/10'
                  }`}
                >
                  {soundActive ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveNotification(null);
                  }}
                  title="Tutup Notifikasi"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Footer Quick Action Pill */}
            <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-bold text-slate-300">
              <span className="flex items-center gap-1.5">
                {activeNotification.type === 'chat' && 'Ketuk untuk balas chat 💬'}
                {activeNotification.type === 'relay' && 'Ketuk untuk lihat papan estafet ⚡'}
                {activeNotification.type === 'order' && 'Ketuk untuk lihat rincian pesanan 🛍️'}
              </span>
              <div className="flex items-center gap-1 text-slate-300">
                <span>Buka</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
