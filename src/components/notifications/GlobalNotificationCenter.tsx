'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Bell, 
  Wallet, 
  Receipt, 
  Clock, 
  ArrowRightLeft, 
  Sparkles, 
  AlertCircle, 
  CheckCheck, 
  CheckCircle2, 
  X, 
  ChevronRight, 
  ShieldCheck, 
  User, 
  Calendar,
  Layers,
  ExternalLink,
  Volume2,
  VolumeX,
  Filter
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { playNotificationSound, isSoundEnabled, toggleSoundEnabled } from '@/lib/audioNotifications';

export type NotificationCategory = 'REIMBURSE' | 'LEMBUR' | 'KASBON' | 'DEADLINE' | 'ESTAFET' | 'ACC_DESAIN';

export interface AppNotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  timestamp: string;
  createdAt: number;
  priority: 'URGENT' | 'HIGH' | 'NORMAL';
  isRead: boolean;
  metadata: {
    spkNumber?: string;
    orderId?: string;
    employeeName?: string;
    employeeId?: string;
    division?: string;
    amount?: number;
    hours?: number;
    targetTab: string;
    statusBadge?: string;
    statusBadgeColor?: 'amber' | 'emerald' | 'rose' | 'blue' | 'purple' | 'indigo';
  };
}

interface GlobalNotificationCenterProps {
  currentRole: UserRole;
  currentEmployee?: ArmeyOfficialEmployee;
  orders?: any[];
  overtimeRequests?: any[];
  kasbonRequests?: any[];
  reimburseRequests?: any[];
  onNavigateToTab?: (tab: string) => void;
  onSelectOrder?: (order: any) => void;
}

// Format waktu relatif ramah bahasa Indonesia
function formatRelativeTime(ms: number): string {
  const diffSec = Math.floor((Date.now() - ms) / 1000);
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDays = Math.floor(diffHour / 24);
  if (diffDays === 1) return 'Kemarin';
  if (diffDays < 7) return `${diffDays} hari lalu`;
  try {
    const d = new Date(ms);
    return `${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getMonth()]}`;
  } catch {
    return 'Beberapa waktu lalu';
  }
}

export const GlobalNotificationCenter: React.FC<GlobalNotificationCenterProps> = ({
  currentRole,
  currentEmployee,
  orders = [],
  overtimeRequests = [],
  kasbonRequests = [],
  reimburseRequests = [],
  onNavigateToTab,
  onSelectOrder,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'HR' | 'SPK' | 'UNREAD'>('ALL');
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Persistence untuk ID notifikasi yang sudah dibaca per user/role
  const storageKey = useMemo(() => {
    const userIdentifier = currentEmployee?.id || currentEmployee?.username || currentRole;
    return `armey_read_notif_ids_${userIdentifier}`;
  }, [currentEmployee, currentRole]);

  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set();
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  // Sinkronkan state readNotifIds saat user login berganti
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem(storageKey);
      setReadNotifIds(saved ? new Set(JSON.parse(saved)) : new Set());
    } catch {
      setReadNotifIds(new Set());
    }
  }, [storageKey]);

  // Tutup dropdown saat klik di luar area
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Komputasi Notifikasi Berdasarkan Aturan Hak Akses (Role-Based Filtering)
  const allNotifications = useMemo<AppNotificationItem[]>(() => {
    const list: AppNotificationItem[] = [];
    const isAdminOrOwner = currentRole === 'owner' || currentRole === 'admin';
    const myEmpId = currentEmployee?.id;
    const myEmpName = (currentEmployee?.fullName || '').toLowerCase().trim();
    const myUsername = (currentEmployee?.username || '').toLowerCase().trim();

    // 1. NOTIFIKASI PENGAJUAN REIMBURSEMENT (REMBRES)
    reimburseRequests.forEach((r: any) => {
      if (!r || !r.id) return;
      const isMine = (myEmpId && r.employeeId === myEmpId) || 
                     (myEmpName && (r.employeeName || '').toLowerCase().trim() === myEmpName);
      
      // Filter hak akses: Owner & Admin lihat semua; karyawan hanya lihat miliknya sendiri
      if (!isAdminOrOwner && !isMine) return;

      const dateMs = r.date ? new Date(r.date).getTime() : Date.now();
      const createdAt = !isNaN(dateMs) ? dateMs : Date.now();

      if (r.status === 'SUBMITTED' || r.status === 'VERIFIED') {
        list.push({
          id: `reimburse-${r.id}`,
          category: 'REIMBURSE',
          title: isAdminOrOwner ? `Pengajuan Reimburse: ${r.employeeName}` : `Pengajuan Reimburse Terkirim`,
          message: `${r.description || 'Pengeluaran nota'} sebesar ${formatRupiah(r.amount)} ${r.spkNumber ? `(SPK: ${r.spkNumber})` : ''} menunggu approval & pencairan.`,
          timestamp: formatRelativeTime(createdAt),
          createdAt,
          priority: isAdminOrOwner ? 'HIGH' : 'NORMAL',
          isRead: readNotifIds.has(`reimburse-${r.id}`),
          metadata: {
            spkNumber: r.spkNumber,
            employeeName: r.employeeName,
            employeeId: r.employeeId,
            division: r.division,
            amount: r.amount,
            targetTab: 'hr_reimburse',
            statusBadge: r.status === 'VERIFIED' ? 'Terverifikasi' : 'Menunggu Approval',
            statusBadgeColor: 'amber',
          },
        });
      } else if (r.status === 'DISBURSED') {
        list.push({
          id: `reimburse-${r.id}`,
          category: 'REIMBURSE',
          title: `Reimburse Cair: ${formatRupiah(r.amount)}`,
          message: `Klaim reimburse ${r.employeeName} (${r.description}) telah dicairkan ke ${r.bankAccount || 'rekening'}.`,
          timestamp: formatRelativeTime(createdAt),
          createdAt,
          priority: 'NORMAL',
          isRead: readNotifIds.has(`reimburse-${r.id}`),
          metadata: {
            spkNumber: r.spkNumber,
            employeeName: r.employeeName,
            amount: r.amount,
            targetTab: 'hr_reimburse',
            statusBadge: 'Sudah Ditransfer',
            statusBadgeColor: 'emerald',
          },
        });
      } else if (r.status === 'REJECTED') {
        list.push({
          id: `reimburse-${r.id}`,
          category: 'REIMBURSE',
          title: `Pengajuan Reimburse Ditolak`,
          message: `Reimburse ${r.description} (${formatRupiah(r.amount)}) belum disetujui HRD/Manajemen.`,
          timestamp: formatRelativeTime(createdAt),
          createdAt,
          priority: 'NORMAL',
          isRead: readNotifIds.has(`reimburse-${r.id}`),
          metadata: {
            spkNumber: r.spkNumber,
            employeeName: r.employeeName,
            amount: r.amount,
            targetTab: 'hr_reimburse',
            statusBadge: 'Ditolak',
            statusBadgeColor: 'rose',
          },
        });
      }
    });

    // 2. NOTIFIKASI PENGAJUAN LEMBUR
    overtimeRequests.forEach((o: any) => {
      if (!o || !o.id) return;
      const isMine = (myEmpId && o.employeeId === myEmpId) || 
                     (myEmpName && (o.employeeName || '').toLowerCase().trim() === myEmpName);

      if (!isAdminOrOwner && !isMine) return;

      const dateMs = o.date ? new Date(o.date).getTime() : Date.now();
      const createdAt = !isNaN(dateMs) ? dateMs : Date.now();

      if (o.status === 'PENDING') {
        list.push({
          id: `overtime-${o.id}`,
          category: 'LEMBUR',
          title: isAdminOrOwner ? `Pengajuan Lembur: ${o.employeeName} (${o.division || 'Divisi'})` : `Lembur Diajukan`,
          message: `Pengajuan lembur ${o.totalHours || 0} jam (${o.startTime || ''} - ${o.endTime || ''}) untuk ${o.spkNumber || 'pekerjaan workshop'}: "${o.reason || '-'}"`,
          timestamp: formatRelativeTime(createdAt),
          createdAt,
          priority: isAdminOrOwner ? 'HIGH' : 'NORMAL',
          isRead: readNotifIds.has(`overtime-${o.id}`),
          metadata: {
            spkNumber: o.spkNumber,
            employeeName: o.employeeName,
            division: o.division,
            hours: o.totalHours,
            amount: o.totalEstimatedPay,
            targetTab: 'hr_overtime',
            statusBadge: 'Menunggu Approval',
            statusBadgeColor: 'amber',
          },
        });
      } else if (o.status === 'APPROVED') {
        list.push({
          id: `overtime-${o.id}`,
          category: 'LEMBUR',
          title: `Lembur Disetujui: ${o.employeeName}`,
          message: `Lembur ${o.totalHours} jam pada ${formatDateIndo(o.date)} telah disetujui. Estimasi upah: ${formatRupiah(o.totalEstimatedPay)}.`,
          timestamp: formatRelativeTime(createdAt),
          createdAt,
          priority: 'NORMAL',
          isRead: readNotifIds.has(`overtime-${o.id}`),
          metadata: {
            spkNumber: o.spkNumber,
            employeeName: o.employeeName,
            targetTab: 'hr_overtime',
            statusBadge: 'Disetujui',
            statusBadgeColor: 'emerald',
          },
        });
      }
    });

    // 3. NOTIFIKASI PENGAJUAN KASBON
    kasbonRequests.forEach((k: any) => {
      if (!k || !k.id) return;
      const isMine = (myEmpId && k.employeeId === myEmpId) || 
                     (myEmpName && (k.employeeName || '').toLowerCase().trim() === myEmpName);

      if (!isAdminOrOwner && !isMine) return;

      const dateMs = k.date ? new Date(k.date).getTime() : Date.now();
      const createdAt = !isNaN(dateMs) ? dateMs : Date.now();

      if (k.status === 'PENDING_APPROVAL') {
        list.push({
          id: `kasbon-${k.id}`,
          category: 'KASBON',
          title: isAdminOrOwner ? `Pengajuan Kasbon: ${k.employeeName}` : `Pengajuan Kasbon Dalam Proses`,
          message: `${k.employeeName} mengajukan pinjaman kasbon ${formatRupiah(k.amount)} (${k.reason || 'Kebutuhan mendesak'}).`,
          timestamp: formatRelativeTime(createdAt),
          createdAt,
          priority: isAdminOrOwner ? 'HIGH' : 'NORMAL',
          isRead: readNotifIds.has(`kasbon-${k.id}`),
          metadata: {
            employeeName: k.employeeName,
            amount: k.amount,
            targetTab: 'hr_kasbon',
            statusBadge: 'Persetujuan Pimpinan',
            statusBadgeColor: 'amber',
          },
        });
      } else if (k.status === 'APPROVED') {
        list.push({
          id: `kasbon-${k.id}`,
          category: 'KASBON',
          title: `Kasbon Disetujui: ${formatRupiah(k.amount)}`,
          message: `Pengajuan kasbon ${k.employeeName} sebesar ${formatRupiah(k.amount)} telah disetujui & siap dicairkan.`,
          timestamp: formatRelativeTime(createdAt),
          createdAt,
          priority: 'NORMAL',
          isRead: readNotifIds.has(`kasbon-${k.id}`),
          metadata: {
            employeeName: k.employeeName,
            amount: k.amount,
            targetTab: 'hr_kasbon',
            statusBadge: 'Disetujui',
            statusBadgeColor: 'emerald',
          },
        });
      }
    });

    // 4. NOTIFIKASI ACC DESAIN (AC AC AN) & VALIDASI DESAIN RESMI
    orders.forEach((ord: any) => {
      if (!ord || !ord.id) return;
      const spkNum = ord.spkNumber || ord.id;
      const isCompleted = ord.productionStatus === 'COMPLETED';
      if (isCompleted) return;

      const isDesignApproved = ord.designStatus === 'APPROVED' || 
                               ord.designReferenceType === 'FIXED_DESIGN' ||
                               Boolean(ord.isDesignApproved);

      const isWaitingApproval = ord.designStatus === 'WAITING_APPROVAL' || 
                                ord.productionStatus === 'WAITING_APPROVAL';

      // Cek apakah user divisi berhak menerima notif desain SPK ini
      const isSalesOfThisOrder = (ord.salesPerson || '').toLowerCase().includes(myEmpName) ||
                                 (ord.salesPerson || '').toLowerCase().includes(myUsername);
      const isDesignDept = currentRole === 'desain';
      const isCuttingDept = ['potong', 'cutting', 'produksi'].includes(currentRole);

      // Desain di-ACC Resmi
      if (isDesignApproved) {
        if (isAdminOrOwner || isDesignDept || isSalesOfThisOrder || isCuttingDept) {
          const createdAt = ord.createdAt ? new Date(ord.createdAt).getTime() : Date.now();
          list.push({
            id: `acc-design-${ord.id}`,
            category: 'ACC_DESAIN',
            title: `Desain ACC Resmi: ${spkNum}`,
            message: `Desain ${ord.customerName} (${ord.productType || 'Pakaian'}) telah valid & ACC Resmi. Siap potong kain & produksi!`,
            timestamp: formatRelativeTime(createdAt),
            createdAt,
            priority: 'HIGH',
            isRead: readNotifIds.has(`acc-design-${ord.id}`),
            metadata: {
              spkNumber: spkNum,
              orderId: ord.id,
              employeeName: ord.customerName,
              targetTab: 'design_studio',
              statusBadge: 'ACC RESMI',
              statusBadgeColor: 'purple',
            },
          });
        }
      } else if (isWaitingApproval) {
        if (isAdminOrOwner || isDesignDept || isSalesOfThisOrder) {
          const createdAt = ord.createdAt ? new Date(ord.createdAt).getTime() : Date.now();
          list.push({
            id: `wait-acc-${ord.id}`,
            category: 'ACC_DESAIN',
            title: `Menunggu ACC Desain: ${spkNum}`,
            message: `Mockup desain untuk ${ord.customerName} sedang menunggu konfirmasi/ACC dari konsumen.`,
            timestamp: formatRelativeTime(createdAt),
            createdAt,
            priority: 'NORMAL',
            isRead: readNotifIds.has(`wait-acc-${ord.id}`),
            metadata: {
              spkNumber: spkNum,
              orderId: ord.id,
              employeeName: ord.customerName,
              targetTab: 'design_studio',
              statusBadge: 'Menunggu ACC Klien',
              statusBadgeColor: 'amber',
            },
          });
        }
      }

      // 5. NOTIFIKASI PROSES PENGERJAAN ESTAFET (RELAY ORDER)
      const stage = (ord.productionStatus || '').toUpperCase();
      let roleMatchesStage = false;
      let stageLabel = 'Estafet Produksi';

      if (['WAITING_DESIGN', 'DESIGN'].includes(stage)) {
        roleMatchesStage = currentRole === 'desain';
        stageLabel = 'Studio Desain';
      } else if (['CUTTING', 'POTONG'].includes(stage)) {
        roleMatchesStage = ['potong', 'cutting', 'produksi'].includes(currentRole);
        stageLabel = 'Meja Potong (Cutting)';
      } else if (['SABLON', 'APPLICATION', 'BORDIR'].includes(stage)) {
        roleMatchesStage = ['sablon', 'bordir', 'produksi'].includes(currentRole);
        stageLabel = 'Sablon & Bordir';
      } else if (['SEWING', 'JAHIT'].includes(stage)) {
        roleMatchesStage = ['jahit', 'sewing', 'produksi'].includes(currentRole);
        stageLabel = 'Operator Jahit (Sewing)';
      } else if (['QC_PACKING', 'FINISHING'].includes(stage)) {
        roleMatchesStage = ['finishing', 'packing', 'produksi'].includes(currentRole);
        stageLabel = 'Finishing & QC Packing';
      } else if (['WAITING_SHIPPING', 'SHIPPING'].includes(stage)) {
        roleMatchesStage = ['shipping', 'purchasing', 'marketing'].includes(currentRole);
        stageLabel = 'Pengiriman Ekspedisi';
      }

      if (isAdminOrOwner || roleMatchesStage) {
        const createdAt = ord.createdAt ? new Date(ord.createdAt).getTime() : Date.now();
        list.push({
          id: `relay-task-${ord.id}-${stage}`,
          category: 'ESTAFET',
          title: `Estafet SPK: ${spkNum} (${stageLabel})`,
          message: `SPK ${ord.customerName} (${ord.totalQty || ord.quantity || 1} pcs) kini berada di tahap ${stageLabel}.`,
          timestamp: formatRelativeTime(createdAt),
          createdAt,
          priority: roleMatchesStage ? 'HIGH' : 'NORMAL',
          isRead: readNotifIds.has(`relay-task-${ord.id}-${stage}`),
          metadata: {
            spkNumber: spkNum,
            orderId: ord.id,
            employeeName: ord.customerName,
            targetTab: 'relay',
            statusBadge: stageLabel,
            statusBadgeColor: 'indigo',
          },
        });
      }

      // 6. NOTIFIKASI DEADLINE SPK (MENDEKATI JATUH TEMPO / OVERDUE)
      if (ord.deadline) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const deadlineDate = new Date(`${ord.deadline}T00:00:00`);
        
        if (!isNaN(deadlineDate.getTime())) {
          const diffDays = Math.round((deadlineDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          // Notifikasi jika deadline <= 3 hari atau sudah lewat (overdue)
          if (diffDays <= 3) {
            // Filter: Owner & Admin lihat semua deadline; divisi hanya lihat jika order di tahapnya
            if (isAdminOrOwner || roleMatchesStage || isSalesOfThisOrder) {
              const isOverdue = diffDays < 0;
              const isToday = diffDays === 0;

              list.push({
                id: `deadline-warn-${ord.id}`,
                category: 'DEADLINE',
                title: isOverdue 
                  ? `SPK Terlambat / Overdue: ${spkNum}` 
                  : isToday 
                  ? `Deadline HARI INI: ${spkNum}` 
                  : `Mendekati Deadline (H-${diffDays}): ${spkNum}`,
                message: `SPK ${ord.customerName} (${ord.totalQty || ord.quantity || 1} pcs) jatuh tempo ${ord.deadline}. Tahap saat ini: ${stageLabel}.`,
                timestamp: isOverdue ? `${Math.abs(diffDays)} hari lewat` : isToday ? 'Hari Ini' : `${diffDays} hari lagi`,
                createdAt: deadlineDate.getTime(),
                priority: isOverdue || isToday ? 'URGENT' : 'HIGH',
                isRead: readNotifIds.has(`deadline-warn-${ord.id}`),
                metadata: {
                  spkNumber: spkNum,
                  orderId: ord.id,
                  employeeName: ord.customerName,
                  targetTab: 'relay',
                  statusBadge: isOverdue ? 'OVERDUE' : isToday ? 'DEADLINE HARI INI' : `H-${diffDays}`,
                  statusBadgeColor: isOverdue || isToday ? 'rose' : 'amber',
                },
              });
            }
          }
        }
      }
    });

    // Urutkan dari notifikasi terbaru ke terlama
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }, [
    orders,
    overtimeRequests,
    kasbonRequests,
    reimburseRequests,
    currentRole,
    currentEmployee,
    readNotifIds,
  ]);

  // Filter notifikasi sesuai tab aktif di dropdown
  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'HR') {
      return allNotifications.filter((n) => ['REIMBURSE', 'LEMBUR', 'KASBON'].includes(n.category));
    }
    if (activeFilter === 'SPK') {
      return allNotifications.filter((n) => ['ESTAFET', 'ACC_DESAIN', 'DEADLINE'].includes(n.category));
    }
    if (activeFilter === 'UNREAD') {
      return allNotifications.filter((n) => !n.isRead);
    }
    return allNotifications;
  }, [allNotifications, activeFilter]);

  // Hitung jumlah notifikasi belum dibaca
  const unreadCount = useMemo(() => {
    return allNotifications.filter((n) => !n.isRead).length;
  }, [allNotifications]);

  // Hitung jumlah per kategori
  const hrCount = useMemo(() => {
    return allNotifications.filter((n) => ['REIMBURSE', 'LEMBUR', 'KASBON'].includes(n.category)).length;
  }, [allNotifications]);

  const spkCount = useMemo(() => {
    return allNotifications.filter((n) => ['ESTAFET', 'ACC_DESAIN', 'DEADLINE'].includes(n.category)).length;
  }, [allNotifications]);

  // Tandai 1 notifikasi sebagai sudah dibaca
  const markAsRead = (id: string) => {
    const updated = new Set(readNotifIds);
    updated.add(id);
    setReadNotifIds(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKey, JSON.stringify(Array.from(updated)));
      } catch {}
    }
  };

  // Tandai semua notifikasi saat ini sebagai sudah dibaca
  const markAllAsRead = () => {
    const updated = new Set(readNotifIds);
    filteredNotifications.forEach((n) => updated.add(n.id));
    setReadNotifIds(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKey, JSON.stringify(Array.from(updated)));
      } catch {}
    }
  };

  // Handler klik kartu notifikasi: navigasi ke tab & tandai dibaca
  const handleNotificationClick = (item: AppNotificationItem) => {
    markAsRead(item.id);
    setIsOpen(false);

    if (item.metadata.targetTab && onNavigateToTab) {
      onNavigateToTab(item.metadata.targetTab);
    }

    if (item.metadata.orderId && onSelectOrder) {
      const targetOrder = orders.find((o) => o.id === item.metadata.orderId || o.spkNumber === item.metadata.spkNumber);
      if (targetOrder) {
        onSelectOrder(targetOrder);
      }
    }
  };

  // Toggle suara notifikasi
  const handleToggleSound = () => {
    const next = toggleSoundEnabled();
    setSoundOn(next);
    if (next) {
      playNotificationSound('order', 0.8);
    }
  };

  const isAdminOrOwner = currentRole === 'owner' || currentRole === 'admin';

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Tombol Lonceng Notifikasi di Pojok Kanan Atas */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-all cursor-pointer select-none ${
          isOpen
            ? 'bg-slate-900 border-slate-900 text-white shadow-sm ring-2 ring-slate-200'
            : unreadCount > 0
            ? 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-300'
            : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50'
        }`}
        title="Pusat Notifikasi & Antrean Kerja AL HIJAZ"
      >
        <Bell className={`h-4 w-4 ${isOpen ? 'text-white' : unreadCount > 0 ? 'text-slate-800' : ''}`} />

        {/* Badge Angka Notifikasi Baru (Pulsing Ping) */}
        {unreadCount > 0 && (
          <>
            <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-black text-white shadow-xs border-2 border-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
            <span className="absolute -top-1 -right-1 h-4.5 min-w-[18px] rounded-full bg-rose-400 opacity-60 animate-ping pointer-events-none" />
          </>
        )}
      </button>

      {/* Flyout Popover Notifikasi B2B Enterprise */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-[340px] sm:w-[420px] rounded-2xl border border-slate-200/90 bg-white shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Header Panel */}
          <div className="p-3.5 bg-slate-900 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-indigo-600 text-white shadow-2xs">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold tracking-tight">Pusat Notifikasi</span>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.2">
                        {unreadCount} Baru
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-300 flex items-center gap-1">
                    {isAdminOrOwner ? (
                      <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                        <ShieldCheck className="h-3 w-3" /> Akses Penuh: Owner & Admin
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-indigo-300 font-medium">
                        <User className="h-3 w-3" /> {currentEmployee?.fullName || currentRole} &bull; Divisi {currentRole.toUpperCase()}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Actions Header */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleToggleSound}
                  className={`p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer ${
                    soundOn ? 'text-indigo-400' : 'text-slate-500'
                  }`}
                  title={soundOn ? 'Suara notifikasi aktif. Klik untuk hening.' : 'Suara notifikasi hening. Klik untuk bunyikan.'}
                >
                  {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Tutup Notifikasi"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Filter Tabs & Tandai Semua Dibaca */}
            <div className="flex items-center justify-between gap-1.5 mt-3 pt-2.5 border-t border-slate-800/80 text-xs">
              <div className="flex items-center gap-1 overflow-x-auto py-0.5 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setActiveFilter('ALL')}
                  className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer shrink-0 ${
                    activeFilter === 'ALL'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  Semua ({allNotifications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilter('HR')}
                  className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer shrink-0 ${
                    activeFilter === 'HR'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  HRD ({hrCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilter('SPK')}
                  className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer shrink-0 ${
                    activeFilter === 'SPK'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  SPK & Estafet ({spkCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilter('UNREAD')}
                  className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer shrink-0 ${
                    activeFilter === 'UNREAD'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  Belum Dibaca ({unreadCount})
                </button>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="flex items-center gap-1 text-[11px] text-indigo-300 hover:text-white font-semibold transition-colors cursor-pointer shrink-0"
                  title="Tandai seluruh notifikasi yang tampil sebagai sudah dibaca"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Tandai Dibaca</span>
                </button>
              )}
            </div>
          </div>

          {/* List Item Notifikasi (Scrollable) */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100 bg-slate-50/50">
            {filteredNotifications.length === 0 ? (
              <div className="py-12 px-4 text-center">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 mb-3 shadow-2xs">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h4 className="text-xs font-bold text-slate-800">Tidak Ada Notifikasi</h4>
                <p className="text-[11px] text-slate-500 mt-1 max-w-[260px] mx-auto">
                  {activeFilter === 'UNREAD' 
                    ? 'Semua notifikasi sudah dibaca. Kerja bagus!'
                    : 'Seluruh pengajuan, lembur, kasbon, dan progres SPK saat ini dalam status aman.'}
                </p>
              </div>
            ) : (
              filteredNotifications.map((item) => {
                const isUrgent = item.priority === 'URGENT';
                const isHigh = item.priority === 'HIGH';

                return (
                  <div
                    key={item.id}
                    onClick={() => handleNotificationClick(item)}
                    className={`p-3 transition-colors cursor-pointer relative flex items-start gap-3 hover:bg-white ${
                      !item.isRead ? 'bg-indigo-50/40' : 'bg-transparent'
                    }`}
                  >
                    {/* Ikon Kategori dengan Warna Presisi */}
                    <div className="shrink-0 mt-0.5">
                      {item.category === 'REIMBURSE' ? (
                        <div className="w-8 h-8 rounded-xl bg-blue-100 border border-blue-200 text-blue-700 flex items-center justify-center shadow-2xs">
                          <Receipt className="h-4 w-4" />
                        </div>
                      ) : item.category === 'LEMBUR' ? (
                        <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center shadow-2xs">
                          <Clock className="h-4 w-4" />
                        </div>
                      ) : item.category === 'KASBON' ? (
                        <div className="w-8 h-8 rounded-xl bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shadow-2xs">
                          <Wallet className="h-4 w-4" />
                        </div>
                      ) : item.category === 'ACC_DESAIN' ? (
                        <div className="w-8 h-8 rounded-xl bg-purple-100 border border-purple-200 text-purple-700 flex items-center justify-center shadow-2xs">
                          <Sparkles className="h-4 w-4" />
                        </div>
                      ) : item.category === 'DEADLINE' ? (
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-2xs border ${
                          isUrgent 
                            ? 'bg-rose-100 border-rose-300 text-rose-700 animate-pulse'
                            : 'bg-amber-100 border-amber-200 text-amber-700'
                        }`}>
                          <AlertCircle className="h-4 w-4" />
                        </div>
                      ) : (
                        <div className="w-8 h-8 rounded-xl bg-indigo-100 border border-indigo-200 text-indigo-700 flex items-center justify-center shadow-2xs">
                          <ArrowRightLeft className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    {/* Konten Notifikasi */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className={`text-xs truncate ${!item.isRead ? 'font-black text-slate-900' : 'font-bold text-slate-700'}`}>
                          {item.title}
                        </h4>
                        <span className="text-[10px] text-slate-400 shrink-0 font-medium">
                          {item.timestamp}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>

                      {/* Metadata Badge */}
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        {item.metadata.statusBadge && (
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                            item.metadata.statusBadgeColor === 'emerald'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : item.metadata.statusBadgeColor === 'amber'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : item.metadata.statusBadgeColor === 'purple'
                              ? 'bg-purple-50 text-purple-800 border-purple-200'
                              : item.metadata.statusBadgeColor === 'rose'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                          }`}>
                            {item.metadata.statusBadge}
                          </span>
                        )}

                        {item.metadata.spkNumber && (
                          <span className="text-[9px] font-mono font-bold text-slate-600 bg-slate-100 border border-slate-200 px-1 py-0.2 rounded">
                            {item.metadata.spkNumber}
                          </span>
                        )}

                        {item.metadata.amount !== undefined && item.metadata.amount > 0 && (
                          <span className="text-[10px] font-mono font-black text-emerald-700">
                            {formatRupiah(item.metadata.amount)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Indikator Belum Dibaca (Titik Biru) & Chevron */}
                    <div className="shrink-0 flex items-center gap-1 self-center">
                      {!item.isRead && (
                        <span className="h-2 w-2 rounded-full bg-indigo-600 shrink-0" />
                      )}
                      <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Popover */}
          <div className="p-2.5 bg-white border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Notifikasi sinkron otomatis
            </span>
            <span className="text-[10px] text-slate-400">
              {isAdminOrOwner ? 'Owner & Admin Mode' : `Divisi ${currentRole.toUpperCase()}`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
