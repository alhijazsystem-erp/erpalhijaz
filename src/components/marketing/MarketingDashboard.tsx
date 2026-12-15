'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  TrendingUp, 
  Trophy, 
  Target, 
  Award, 
  Plus, 
  Phone, 
  UserPlus, 
  Calendar, 
  Clock, 
  Sparkles,
  ShoppingBag,
  Flame,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  Filter,
  DollarSign,
  Wallet,
  Receipt,
  Layers,
  ChevronRight,
  ExternalLink,
  Search,
  CheckCircle,
  HelpCircle,
  Compass,
  Zap,
  BarChart3,
  User,
  Tag,
  Globe,
  Eye,
  EyeOff,
  Copy,
  Check,
  Trash2,
  Edit3,
  Handshake
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import { getOfficialEmployees } from '@/lib/officialEmployeesData';
import { getRevenueTargetConfig, RevenueTargetConfig } from '@/lib/revenueTargetService';
import { 
  calculateMarginAndCommission, 
  getStoredHppConfigs, 
  getHppForProductType,
  resolveOrderHppAndMargin,
  isSalesPersonMatch
} from '@/lib/hppService';
import { 
  getStoredVouchers, 
  saveVouchersConfig, 
  toggleVoucherActiveState, 
  toggleVoucherWebsiteVisibility, 
  ArmeyVoucher 
} from '@/lib/voucherService';
import { WebsiteVisitorAnalyticsSuite } from '@/components/analytics/WebsiteVisitorAnalyticsSuite';
import { SponsorshipManagementSuite } from './SponsorshipManagementSuite';

export type TimeFilterPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'LAST_MONTH' | 'YEARLY';
export type DashboardTab = 'OVERVIEW' | 'COMMISSION' | 'LEADERBOARD' | 'PROMOS' | 'WEB_ANALYTICS' | 'SPONSORSHIPS';

interface MarketingDashboardProps {
  orders?: MockOrder[];
  transactions?: any[];
  currentRole?: string;
  currentEmployee?: any;
  onSelectOrder?: (order: MockOrder) => void;
  onNavigateToTab?: (tabId: string) => void;
  onOpenPriceSimulator?: () => void;
}

export const MarketingDashboard: React.FC<MarketingDashboardProps> = ({ 
  orders = [],
  transactions = [],
  currentRole = 'owner',
  currentEmployee,
  onSelectOrder,
  onNavigateToTab,
  onOpenPriceSimulator
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('OVERVIEW');
  const [revenueConfig, setRevenueConfig] = useState<RevenueTargetConfig>(() => getRevenueTargetConfig());

  // Sinkronisasi target saat ada perubahan setting
  useEffect(() => {
    const handleTargetUpdate = () => {
      setRevenueConfig(getRevenueTargetConfig());
    };
    window.addEventListener('armey_target_updated', handleTargetUpdate);
    window.addEventListener('storage', handleTargetUpdate);
    return () => {
      window.removeEventListener('armey_target_updated', handleTargetUpdate);
      window.removeEventListener('storage', handleTargetUpdate);
    };
  }, []);

  // Helper nomor WA autentik sales
  const getSalesPhone = (name: string, defaultPhone?: string): string => {
    const n = (name || '').toLowerCase();
    if (n.includes('sandi')) return '0813-9977-166';
    if (n.includes('rapi')) return '0831-7310-3143';
    if (n.includes('ardiansyah') || n.includes('owner') || n.includes('direktur')) return '0821-2563-3154';
    if (n.includes('lutfhi') || n.includes('fauzan')) return '0821-2563-3154';
    if (defaultPhone && defaultPhone !== '081122334455' && defaultPhone !== '08123456789') return defaultPhone;
    return '0821-2563-3154';
  };

  // Tim Sales Resmi dari Database Karyawan AL HIJAZ (Mencakup Marketing, Owner, dan Personel yang Closing Order)
  const [salesTeam, setSalesTeam] = useState(() => {
    const official = getOfficialEmployees();
    const salesPersonsInOrders = (orders || []).map((o) => (o.salesPerson || o.createdBy || '').toLowerCase().trim()).filter(Boolean);

    const relevant = official.filter((e) => {
      const isSalesDiv = e.division === 'marketing' || e.division === 'digital_marketing' || e.division === 'owner';
      const hasClosed = salesPersonsInOrders.some((sp) => isSalesPersonMatch(sp, e.fullName));
      return isSalesDiv || hasClosed;
    });

    const targetList = relevant.length > 0 ? relevant : official.filter(e => e.division === 'marketing' || e.division === 'owner');
    return targetList.map((e, idx) => ({
      id: e.id,
      name: e.fullName,
      monthlyTarget: e.division === 'owner' ? 100000000 : 35000000,
      currentSales: 0,
      totalOrders: 0,
      rank: idx + 1,
      phone: getSalesPhone(e.fullName, e.phone),
      division: e.division,
    }));
  });

  // Sinkronisasi otomatis tim sales saat orders berubah (termasuk personel non-marketing yang closing order)
  useEffect(() => {
    const official = getOfficialEmployees();
    const salesPersonsInOrders = (orders || []).map((o) => (o.salesPerson || o.createdBy || '').trim()).filter(Boolean);

    const relevant = official.filter((e) => {
      const isSalesDiv = e.division === 'marketing' || e.division === 'digital_marketing' || e.division === 'owner';
      const hasClosed = salesPersonsInOrders.some((sp) => isSalesPersonMatch(sp, e.fullName));
      return isSalesDiv || hasClosed;
    });

    const targetList = relevant.length > 0 ? relevant : official.filter(e => e.division === 'marketing' || e.division === 'owner');

    const extraPersonnel: Array<{ id: string; name: string; monthlyTarget: number; phone: string; division: UserRole }> = [];
    salesPersonsInOrders.forEach((sp) => {
      const isAlreadyIncluded = targetList.some(e => isSalesPersonMatch(sp, e.fullName)) || extraPersonnel.some(x => isSalesPersonMatch(sp, x.name));
      if (!isAlreadyIncluded) {
        extraPersonnel.push({
          id: `sp-${sp.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
          name: sp,
          monthlyTarget: 35000000,
          phone: getSalesPhone(sp),
          division: 'marketing' as UserRole,
        });
      }
    });

    setSalesTeam([
      ...targetList.map((e, idx) => ({
        id: e.id,
        name: e.fullName,
        monthlyTarget: e.division === 'owner' ? 100000000 : 35000000,
        currentSales: 0,
        totalOrders: 0,
        rank: idx + 1,
        phone: getSalesPhone(e.fullName, e.phone),
        division: e.division,
      })),
      ...extraPersonnel.map((x, idx) => ({
        id: x.id,
        name: x.name,
        monthlyTarget: x.monthlyTarget,
        currentSales: 0,
        totalOrders: 0,
        rank: targetList.length + idx + 1,
        phone: x.phone,
        division: x.division,
      }))
    ]);
  }, [orders]);

  const [timeFilter, setTimeFilter] = useState<TimeFilterPeriod>('MONTHLY');
  const [rankingSortBy, setRankingSortBy] = useState<'REVENUE' | 'ORDERS'>('REVENUE');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newSalesName, setNewSalesName] = useState('');
  const [newSalesPhone, setNewSalesPhone] = useState('');
  const [newSalesTarget, setNewSalesTarget] = useState<number>(35000000);

  // Filter Khusus Tab Komisi
  const currentDate = new Date();
  const [commissionYear, setCommissionYear] = useState<number>(currentDate.getFullYear());
  const [commissionMonth, setCommissionMonth] = useState<number>(currentDate.getMonth() + 1); // 1-12, or 0 for ALL
  const [commissionSalesFilter, setCommissionSalesFilter] = useState<string>('ALL');
  const [commissionSearch, setCommissionSearch] = useState<string>('');

  // State Khusus Tab Promo & Banner Web
  const [promosList, setPromosList] = useState<ArmeyVoucher[]>(() => getStoredVouchers());
  const [isAddPromoModalOpen, setIsAddPromoModalOpen] = useState(false);
  const [promoFilterStatus, setPromoFilterStatus] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [promoSearch, setPromoSearch] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Form State Tambah Promo Baru
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoName, setNewPromoName] = useState('');
  const [newPromoType, setNewPromoType] = useState<'PERCENT_DISCOUNT' | 'FIXED_DISCOUNT' | 'FREE_SHIPPING'>('PERCENT_DISCOUNT');
  const [newPromoPercent, setNewPromoPercent] = useState<number>(5);
  const [newPromoAmount, setNewPromoAmount] = useState<number>(0);
  const [newPromoMinOrder, setNewPromoMinOrder] = useState<number>(12);
  const [newPromoValidUntil, setNewPromoValidUntil] = useState('31 Des 2026');
  const [newPromoTerms, setNewPromoTerms] = useState('Minimal pemesanan sesuai ketentuan.');
  const [newPromoDesc, setNewPromoDesc] = useState('');
  const [newPromoBadge, setNewPromoBadge] = useState('DISKON 5%');
  const [newPromoColor, setNewPromoColor] = useState('purple');
  const [newPromoShowWeb, setNewPromoShowWeb] = useState(true);

  // Sinkronisasi Promo & Voucher saat ada perubahan di sistem
  useEffect(() => {
    const handleVoucherUpdate = () => {
      setPromosList(getStoredVouchers());
    };
    window.addEventListener('armey-vouchers-updated', handleVoucherUpdate);
    window.addEventListener('storage', handleVoucherUpdate);
    return () => {
      window.removeEventListener('armey-vouchers-updated', handleVoucherUpdate);
      window.removeEventListener('storage', handleVoucherUpdate);
    };
  }, []);

  const handleTogglePromoActive = (code: string, currentState: boolean) => {
    const updated = toggleVoucherActiveState(code, !currentState);
    setPromosList(updated);
  };

  const handleTogglePromoWeb = (code: string, currentWebState: boolean) => {
    const updated = toggleVoucherWebsiteVisibility(code, !currentWebState);
    setPromosList(updated);
  };

  const handleDeletePromo = (code: string) => {
    if (confirm(`Yakin ingin menghapus promo dengan kode "${code}"?`)) {
      const updated = promosList.filter(p => p.code !== code);
      saveVouchersConfig(updated);
      setPromosList(updated);
    }
  };

  const handleCopyCode = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    }
  };

  const handleCreatePromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoCode.trim() || !newPromoName.trim()) return;

    const formattedCode = newPromoCode.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');

    const newPromo: ArmeyVoucher = {
      code: formattedCode,
      name: newPromoName.trim(),
      type: newPromoType,
      discountPercent: newPromoType === 'PERCENT_DISCOUNT' ? newPromoPercent : 0,
      discountAmount: newPromoType === 'FIXED_DISCOUNT' ? newPromoAmount : 0,
      minOrderPcs: newPromoMinOrder,
      validUntil: newPromoValidUntil,
      terms: newPromoTerms,
      description: newPromoDesc.trim() || `Promo potongan ${newPromoType === 'PERCENT_DISCOUNT' ? `${newPromoPercent}%` : newPromoType === 'FIXED_DISCOUNT' ? formatRupiah(newPromoAmount) : 'Gratis Ongkir'} untuk pelanggan AL HIJAZ.`,
      badge: newPromoBadge.trim() || (newPromoType === 'FREE_SHIPPING' ? 'GRATIS ONGKIR' : newPromoType === 'PERCENT_DISCOUNT' ? `DISKON ${newPromoPercent}%` : `CASHBACK`),
      badgeColor: newPromoColor,
      icon: newPromoType === 'FREE_SHIPPING' ? 'truck' : newPromoType === 'PERCENT_DISCOUNT' ? 'percent' : 'flame',
      isActive: true,
      showOnWebsite: newPromoShowWeb,
      isFeatured: true
    };

    const exists = promosList.find(p => p.code === formattedCode);
    const updated = exists 
      ? promosList.map(p => p.code === formattedCode ? newPromo : p)
      : [newPromo, ...promosList];

    saveVouchersConfig(updated);
    setPromosList(updated);
    setIsAddPromoModalOpen(false);

    setNewPromoCode('');
    setNewPromoName('');
    setNewPromoDesc('');
  };

  // Label & Periode Waktu Aktif Dinamis
  const periodDetails = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const currentMonthName = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const lastDayCurrentMonth = new Date(year, month + 1, 0).getDate();
    const currentMonthRange = `01 ${now.toLocaleDateString('id-ID', { month: 'short' })} - ${lastDayCurrentMonth} ${now.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}`;

    const lastMonthDate = new Date(year, month - 1, 1);
    const lastMonthName = lastMonthDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const lastDayLastMonth = new Date(year, month, 0).getDate();
    const lastMonthRange = `01 ${lastMonthDate.toLocaleDateString('id-ID', { month: 'short' })} - ${lastDayLastMonth} ${lastMonthDate.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}`;

    const todayStr = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    const weeklyRange = `${sevenDaysAgo.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} - ${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`;

    switch (timeFilter) {
      case 'DAILY':
        return {
          title: `Harian (${todayStr})`,
          dateRange: todayStr,
          badge: '⚡ Realtime Hari Ini',
          targetMultiplier: 1 / 25,
        };
      case 'WEEKLY':
        return {
          title: 'Mingguan (7 Hari Terakhir)',
          dateRange: weeklyRange,
          badge: '📅 Minggu Ini',
          targetMultiplier: 0.25,
        };
      case 'MONTHLY':
        return {
          title: `Bulanan (${currentMonthName})`,
          dateRange: currentMonthRange,
          badge: '🗓️ Bulan Berjalan',
          targetMultiplier: 1.0,
        };
      case 'LAST_MONTH':
        return {
          title: `Bulan Lalu (${lastMonthName})`,
          dateRange: lastMonthRange,
          badge: '⏮️ Bulan Lalu',
          targetMultiplier: 1.0,
        };
      case 'YEARLY':
        return {
          title: `Tahunan (Tahun ${year})`,
          dateRange: `01 Jan - 31 Des ${year}`,
          badge: `📊 Tahun ${year}`,
          targetMultiplier: 12.0,
        };
    }
  }, [timeFilter]);

  // Filter Orders Berdasarkan Periode Waktu Overview
  const periodFilteredOrders = useMemo(() => {
    return (orders || []).filter((o) => {
      const dateStr = o.orderDate || o.deadline;
      if (!dateStr) return true;
      const od = new Date(dateStr);
      const now = new Date();
      if (timeFilter === 'DAILY') {
        return dateStr.startsWith(now.toISOString().split('T')[0]);
      } else if (timeFilter === 'WEEKLY') {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return od >= sevenDaysAgo;
      } else if (timeFilter === 'MONTHLY') {
        return od.getFullYear() === now.getFullYear() && od.getMonth() === now.getMonth();
      } else if (timeFilter === 'LAST_MONTH') {
        const lastMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
        const lastMonthYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
        return od.getFullYear() === lastMonthYear && od.getMonth() === lastMonth;
      } else if (timeFilter === 'YEARLY') {
        return od.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [orders, timeFilter]);

  // Kalkulasi Target & Realisasi Sales per Staf
  const filteredSalesData = useMemo(() => {
    return salesTeam.map((member) => {
      const configuredTarget = revenueConfig.individualTargets[member.id] 
        ?? revenueConfig.individualTargets[member.name] 
        ?? (member.name.toLowerCase().includes('owner') || member.division === 'owner' ? 100000000 : 35000000);

      const target = Math.round(configuredTarget * periodDetails.targetMultiplier);

      let sales = 0;
      let ordersCount = 0;
      let totalPcs = 0;

      if (periodFilteredOrders && periodFilteredOrders.length > 0) {
        const matchingOrders = periodFilteredOrders.filter((o) => {
          const sp = o.salesPerson || o.createdBy;
          return isSalesPersonMatch(sp, member.name);
        });

        ordersCount = matchingOrders.length;
        sales = matchingOrders.reduce((sum, o) => sum + (o.totalPrice || o.pricing?.totalPrice || 0), 0);
        totalPcs = matchingOrders.reduce((sum, o) => sum + (o.totalQty || 0), 0);
      }

      const achievement = target > 0 ? Math.round((sales / target) * 100) : 0;

      return {
        ...member,
        monthlyTarget: configuredTarget,
        periodTarget: target,
        periodSales: sales,
        periodOrders: ordersCount,
        periodPcs: totalPcs,
        achievement,
      };
    }).sort((a, b) => {
      if (rankingSortBy === 'ORDERS') {
        return b.periodOrders - a.periodOrders || b.periodSales - a.periodSales;
      }
      return b.periodSales - a.periodSales || b.periodOrders - a.periodOrders;
    });
  }, [salesTeam, periodDetails, periodFilteredOrders, revenueConfig, rankingSortBy]);

  // Total Target Perusahaan
  const totalPeriodTarget = useMemo(() => {
    const companyTarget = revenueConfig.monthlyCompanyTarget || 180000000;
    return Math.round(companyTarget * periodDetails.targetMultiplier);
  }, [revenueConfig, periodDetails]);

  const totalPeriodSales = useMemo(() => {
    return periodFilteredOrders.reduce((sum, o) => sum + (o.totalPrice || o.pricing?.totalPrice || 0), 0);
  }, [periodFilteredOrders]);

  const totalPeriodOrders = useMemo(() => {
    return periodFilteredOrders.length;
  }, [periodFilteredOrders]);

  const totalAchievementPercentage = totalPeriodTarget > 0 
    ? Math.round((totalPeriodSales / totalPeriodTarget) * 100) 
    : 0;

  const topSalesPerson = filteredSalesData.length > 0 ? filteredSalesData[0] : null;

  // Leaderboard Realtime Siapa yang Paling Banyak Memperoleh Order (Sinkron dengan Periode Aktif)
  const realTimeAcquisitionRanking = useMemo(() => {
    return filteredSalesData.map((item) => ({
      name: item.name,
      count: item.periodOrders,
      totalPcs: item.periodPcs || 0,
      totalRevenue: item.periodSales,
      achievement: item.achievement,
      phone: item.phone,
    }));
  }, [filteredSalesData]);

  // Handler: Tambah Sales Baru
  const handleAddSales = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSalesName) return;

    const newMember = {
      id: `mkt-${Date.now()}`,
      name: newSalesName,
      monthlyTarget: newSalesTarget,
      currentSales: 0,
      totalOrders: 0,
      rank: salesTeam.length + 1,
      phone: newSalesPhone || '08123456789',
      division: 'marketing' as UserRole,
    };

    setSalesTeam([...salesTeam, newMember]);
    setIsAddModalOpen(false);
    setNewSalesName('');
    setNewSalesPhone('');
  };

  // ==========================================
  // FITUR: ESTIMASI KOMISI & INSENTIF SALES
  // ==========================================
  const commissionAnalysis = useMemo(() => {
    const configs = getStoredHppConfigs();

    // 1. Filter orders berdasarkan Tahun & Bulan
    const filtered = (orders || []).filter((o) => {
      if (!o.totalPrice || o.totalPrice <= 0) return false;
      const orderDateStr = (o.orderDate || o.deadline || '').split('T')[0];
      if (!orderDateStr) return true;

      const [yStr, mStr] = orderDateStr.split('-');
      const y = parseInt(yStr, 10);
      const m = parseInt(mStr, 10);

      if (commissionYear && y !== commissionYear) return false;
      if (commissionMonth !== 0 && m !== commissionMonth) return false;

      // Filter Sales Person
      if (commissionSalesFilter !== 'ALL') {
        const sp = (o.salesPerson || o.createdBy || '').toLowerCase();
        const targetSp = commissionSalesFilter.toLowerCase();
        if (!sp.includes(targetSp) && !targetSp.includes(sp)) return false;
      }

      // Filter Search
      if (commissionSearch.trim()) {
        const q = commissionSearch.toLowerCase();
        const matchSpk = (o.spkNumber || o.id || '').toLowerCase().includes(q);
        const matchCustomer = (o.customerName || '').toLowerCase().includes(q);
        const matchSales = (o.salesPerson || '').toLowerCase().includes(q);
        const matchProduct = (o.productType || '').toLowerCase().includes(q);
        if (!matchSpk && !matchCustomer && !matchSales && !matchProduct) return false;
      }

      return true;
    });

    // 2. Kalkulasi komisi per order
    let totalRevenue = 0;
    let totalCommission = 0;
    let readyToPayCommission = 0;
    let pendingCommission = 0;

    const list = filtered.map((o) => {
      const { effectiveHpp: estHpp, marginPercent, commissionPercent, commissionAmount } = resolveOrderHppAndMargin(o, transactions, configs);
      const totalPrice = o.totalPrice || o.pricing?.totalPrice || 0;

      // Status pencairan komisi:
      // Lunas (PAID / COMPLETED / Sisa 0) -> Siap Cair
      // DP (DP_PAID / ON_PROGRESS) -> Menunggu Pelunasan
      const isPaidFull = o.paymentStatus === 'PAID' || (o.paymentStatus as any) === 'PAID_FULL' || (o.remainingAmount !== undefined && o.remainingAmount <= 0) || o.productionStatus === 'COMPLETED';
      const isDpPaid = o.paymentStatus === 'DP_PAID' || o.productionStatus !== 'WAITING_DP';

      const payoutStatus = isPaidFull 
        ? 'READY' 
        : isDpPaid 
        ? 'PENDING_FINAL_PAYMENT' 
        : 'WAITING_DP';

      totalRevenue += totalPrice;
      totalCommission += commissionAmount;
      if (isPaidFull) {
        readyToPayCommission += commissionAmount;
      } else {
        pendingCommission += commissionAmount;
      }

      return {
        order: o,
        orderId: o.id,
        spkNumber: o.spkNumber || o.id,
        orderDate: (o.orderDate || o.deadline || '-').split('T')[0],
        customerName: o.customerName || 'Konsumen',
        salesPerson: o.salesPerson || o.createdBy || 'Sales AL HIJAZ',
        productType: o.productType || 'Custom Apparel',
        totalQty: o.totalQty || 1,
        totalRevenue: totalPrice,
        estimatedHpp: estHpp,
        marginPercent,
        commissionPercent,
        commissionAmount,
        payoutStatus,
        paymentStatus: o.paymentStatus || 'UNPAID',
        productionStatus: o.productionStatus || 'PENDING'
      };
    });

    return {
      list,
      totalOrders: list.length,
      totalRevenue,
      totalCommission,
      readyToPayCommission,
      pendingCommission
    };
  }, [orders, transactions, commissionYear, commissionMonth, commissionSalesFilter, commissionSearch]);

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  return (
    <div className="space-y-6">
      {/* 1. Header Utama & Navigasi Tab Command Center */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                All-in-One Marketing Command Center
              </span>
              <span className="text-xs font-semibold text-slate-500">
                • AL HIJAZ GARMENT ERP
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-slate-900 mt-1.5 tracking-tight">
              Dashboard Marketing & Estimasi Komisi Penjualan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pantau target omzet tim, performa closing individual, estimasi komisi transparan terhubung langsung dengan pesanan Owner & Admin.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {onOpenPriceSimulator && (
              <button
                type="button"
                onClick={onOpenPriceSimulator}
                className="flex items-center gap-2 rounded-xl border border-amber-400 bg-gradient-to-r from-amber-500 via-amber-400 to-orange-400 px-3.5 py-2 text-xs font-black text-slate-950 hover:opacity-95 transition-all shadow-xs active:scale-95 cursor-pointer"
                title="Kalkulator Penentuan Harga Jual Marketing (HPP Tersembunyi/Sensor)"
              >
                <Zap className="h-4 w-4 text-slate-950 fill-slate-950" />
                <span>Hitung Harga Jual</span>
              </button>
            )}
            {onNavigateToTab && (
              <button
                onClick={() => onNavigateToTab('marketing_canvassing')}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-xs"
                title="Buka Peta Radar Canvassing Sekolah & Kampus Jawa Barat"
              >
                <Compass className="h-4 w-4 text-indigo-600" />
                <span>Radar Canvassing</span>
              </button>
            )}
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-bold text-white shadow-sm transition-all active:scale-95"
            >
              <UserPlus className="h-4 w-4 text-indigo-300" />
              <span>Tambah Sales</span>
            </button>
          </div>
        </div>

        {/* Tab Switcher: Overview vs Estimasi Komisi vs Leaderboard */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-slate-100">
          <div className="flex items-center gap-1 bg-slate-100/90 p-1.5 rounded-xl border border-slate-200/80">
            <button
              onClick={() => setActiveTab('OVERVIEW')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'OVERVIEW'
                  ? 'bg-white text-slate-950 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5 text-indigo-600" />
              <span>Ringkasan Omzet</span>
            </button>

            <button
              onClick={() => setActiveTab('COMMISSION')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'COMMISSION'
                  ? 'bg-white text-emerald-950 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
              <span>Estimasi Komisi</span>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold px-1.5 py-0.2 rounded-full">
                Realtime
              </span>
            </button>

            <button
              onClick={() => setActiveTab('LEADERBOARD')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'LEADERBOARD'
                  ? 'bg-white text-amber-950 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              <span>Leaderboard Sales</span>
            </button>

            <button
              onClick={() => setActiveTab('PROMOS')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'PROMOS'
                  ? 'bg-white text-purple-950 shadow-xs border border-purple-300'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-purple-600" />
              <span>Promo & Banner Web</span>
              <span className="text-[10px] bg-purple-50 text-purple-700 border border-purple-200 font-bold px-1.5 py-0.2 rounded-full">
                {promosList.filter(p => p.isActive).length} Aktif
              </span>
            </button>

            <button
              onClick={() => setActiveTab('WEB_ANALYTICS')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'WEB_ANALYTICS'
                  ? 'bg-white text-cyan-900 shadow-xs border border-cyan-400 ring-1 ring-cyan-500/20'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="h-3.5 w-3.5 text-cyan-600" />
              <span>Trafik Web (Live)</span>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </button>

            <button
              onClick={() => setActiveTab('SPONSORSHIPS')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'SPONSORSHIPS'
                  ? 'bg-white text-violet-950 shadow-xs border border-violet-400 ring-1 ring-violet-500/20'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Handshake className="h-3.5 w-3.5 text-violet-600" />
              <span>Sponsorship & Event</span>
              <span className="text-[10px] bg-violet-100 text-violet-800 border border-violet-200 font-bold px-1.5 py-0.2 rounded-full">
                Website
              </span>
            </button>
          </div>

          {/* Filter Waktu hanya ditampilkan saat tab OVERVIEW / LEADERBOARD */}
          {activeTab !== 'COMMISSION' && activeTab !== 'PROMOS' && activeTab !== 'WEB_ANALYTICS' && activeTab !== 'SPONSORSHIPS' && (
            <div className="flex flex-wrap items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80">
              <button
                onClick={() => setTimeFilter('DAILY')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  timeFilter === 'DAILY' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Zap className="h-3 w-3 text-amber-500" />
                <span>Harian</span>
              </button>
              <button
                onClick={() => setTimeFilter('WEEKLY')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  timeFilter === 'WEEKLY' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="h-3 w-3 text-indigo-500" />
                <span>Mingguan</span>
              </button>
              <button
                onClick={() => setTimeFilter('MONTHLY')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  timeFilter === 'MONTHLY' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="h-3 w-3 text-indigo-500" />
                <span>Bulan Ini</span>
              </button>
              <button
                onClick={() => setTimeFilter('LAST_MONTH')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  timeFilter === 'LAST_MONTH' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Clock className="h-3 w-3 text-slate-500" />
                <span>Bulan Lalu</span>
              </button>
              <button
                onClick={() => setTimeFilter('YEARLY')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  timeFilter === 'YEARLY' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="h-3 w-3 text-emerald-500" />
                <span>Tahunan</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: RINGKASAN OMZET & TARGET TIM                       */}
      {/* ========================================================= */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* Grid 4 Kartu KPI Marketing (Fresh Modern FinTech Bento Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: TOTAL REALISASI OMSET */}
            <div className="rounded-2xl border border-emerald-200/90 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/40 p-5 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all group">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                  Realisasi Omset ({timeFilter})
                </span>
                <div className="rounded-xl bg-emerald-600 p-2.5 text-white shadow-xs group-hover:scale-105 transition-transform">
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
              <h3 className="text-2xl font-black text-emerald-950 mt-2 font-mono tracking-tight">
                {formatRupiah(totalPeriodSales)}
              </h3>
              <p className="text-[11px] text-emerald-700 font-bold mt-1.5 flex items-center gap-1.5">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Total {totalPeriodOrders} Pesanan Closing Terverifikasi</span>
              </p>
            </div>

            {/* KPI 2: TARGET KUOTA SALES */}
            <div className="rounded-2xl border border-indigo-200/90 bg-gradient-to-br from-indigo-50/70 via-white to-blue-50/40 p-5 shadow-xs hover:shadow-md hover:border-indigo-300 transition-all group">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider">
                  Target Kuota Tim
                </span>
                <div className="rounded-xl bg-indigo-600 p-2.5 text-white shadow-xs group-hover:scale-105 transition-transform">
                  <Target className="h-4 w-4" />
                </div>
              </div>
              <h3 className="text-2xl font-black text-indigo-950 mt-2 font-mono tracking-tight">
                {formatRupiah(totalPeriodTarget)}
              </h3>
              <p className="text-[11px] text-indigo-700 font-bold mt-1.5">
                Sisa: {formatRupiah(Math.max(0, totalPeriodTarget - totalPeriodSales))}
              </p>
            </div>

            {/* KPI 3: TINGKAT PENCAPAIAN % */}
            <div className="rounded-2xl border border-cyan-200/90 bg-gradient-to-br from-cyan-50/70 via-white to-sky-50/40 p-5 shadow-xs hover:shadow-md hover:border-cyan-300 transition-all group">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-cyan-800 uppercase tracking-wider">
                  Capaian Target (%)
                </span>
                <div className="rounded-xl bg-cyan-600 p-2.5 text-white shadow-xs group-hover:scale-105 transition-transform">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <h3 className="text-2xl font-black text-cyan-950 mt-2 font-mono tracking-tight">
                {totalAchievementPercentage}%
              </h3>
              <p className="text-[11px] text-cyan-800 font-bold mt-1.5 flex items-center gap-1.5">
                <span className={`inline-block w-2 h-2 rounded-full ${totalAchievementPercentage >= 100 ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                <span>{totalAchievementPercentage >= 100 ? 'Target Terlampaui Optimal' : 'On Track Pacing Target'}</span>
              </p>
            </div>

            {/* KPI 4: TOP PERFORMER PERIODE INI */}
            <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/70 via-white to-orange-50/40 p-5 shadow-xs hover:shadow-md hover:border-amber-300 transition-all group">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
                  Top Sales Periode Ini
                </span>
                <div className="rounded-xl bg-amber-500 p-2.5 text-white shadow-xs group-hover:scale-105 transition-transform">
                  <Trophy className="h-4 w-4" />
                </div>
              </div>
              <h3 className="text-base font-black text-amber-950 mt-2 truncate">
                {topSalesPerson ? topSalesPerson.name : '-'}
              </h3>
              <p className="text-[11px] text-amber-800 font-bold mt-1.5 font-mono">
                {topSalesPerson ? `${formatRupiah(topSalesPerson.periodSales)} (${topSalesPerson.achievement}%)` : '-'}
              </p>
            </div>
          </div>

          {/* Progress Bar & Pacing Target Card (Executive Obsidian Card) */}
          <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-6 text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  Progress Realisasi Target Tim ({periodDetails.title})
                </span>
                <div className="flex items-baseline gap-3 mt-1.5">
                  <h3 className="text-2xl md:text-3xl font-black font-mono tracking-tight">{formatRupiah(totalPeriodSales)}</h3>
                  <span className="text-xs text-slate-400">dari kuota {formatRupiah(totalPeriodTarget)}</span>
                </div>
              </div>
              <div className="rounded-xl bg-white/10 backdrop-blur-md px-4 py-2 border border-white/10 text-right">
                <span className="text-[11px] text-slate-300 block">Tingkat Capaian</span>
                <span className="text-2xl font-black text-emerald-400 font-mono">{totalAchievementPercentage}%</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-800/80 rounded-full h-3.5 overflow-hidden p-0.5 border border-white/10">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  totalAchievementPercentage >= 100
                    ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400'
                    : 'bg-gradient-to-r from-amber-400 via-indigo-500 to-emerald-400'
                }`}
                style={{ width: `${Math.min(100, totalAchievementPercentage)}%` }}
              />
            </div>
          </div>

          {/* Feed Closing Pesanan Realtime Terakhir */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Flame className="h-4 w-4 text-orange-500" />
                  <span>Aktivitas Closing SPK Terkini (Live Sync Database Owner & Admin)</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Pesanan yang berhasil di-closing oleh tim marketing dan terverifikasi di lini produksi.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                Menampilkan {Math.min(5, periodFilteredOrders.length)} Transaksi Terakhir
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {periodFilteredOrders.slice(0, 5).map((o) => (
                <div key={o.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 rounded-xl px-2 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs shrink-0">
                      SPK
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">{o.customerName || 'Konsumen'}</span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-mono font-medium">
                          {o.spkNumber || o.id}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {o.productType || 'Custom'} • {o.totalQty || 1} pcs • Sales: <b className="text-indigo-800">{o.salesPerson || o.createdBy || 'Sales AL HIJAZ'}</b>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-right">
                      <span className="font-mono font-bold text-xs text-emerald-800 block">
                        {formatRupiah(o.totalPrice || o.pricing?.totalPrice || 0)}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${
                        o.paymentStatus === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {o.paymentStatus === 'PAID' ? 'LUNAS' : o.paymentStatus === 'DP_PAID' ? 'DP DIBAYAR' : 'MENUNGGU DP'}
                      </span>
                    </div>

                    {onSelectOrder && (
                      <button
                        onClick={() => onSelectOrder(o)}
                        className="rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 p-1.5 transition-colors"
                        title="Lihat Detail Pesanan"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {periodFilteredOrders.length === 0 && (
                <div className="py-8 text-center text-slate-400 text-xs">
                  Belum ada transaksi closing pada rentang waktu ini.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: ESTIMASI KOMISI & INSENTIF SALES (PERMINTAAN USER) */}
      {/* ========================================================= */}
      {activeTab === 'COMMISSION' && (
        <div className="space-y-6">
          {/* Filter Bar Khusus Komisi: Bulan, Tahun, dan Nama Sales */}
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50/70 via-white to-teal-50/40 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <span>Estimasi Komisi & Insentif Closing Sales</span>
                    <span className="text-[10px] bg-emerald-600 text-white font-bold px-2 py-0.5 rounded-full">
                      Formula Resmi HPP
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Transparansi perhitungan komisi per pesanan SPK berdasarkan margin profit (2% - 3%) dan status pelunasan pembayaran.
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-bold text-slate-500">Periode Terpilih:</span>
                <p className="text-xs font-black text-emerald-950 font-mono">
                  {commissionMonth === 0 ? 'Semua Bulan' : monthNames[commissionMonth - 1]} {commissionYear}
                </p>
              </div>
            </div>

            {/* Bilah Input Filter Komisi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-emerald-100">
              {/* Filter Bulan */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Filter Bulan:</label>
                <select
                  value={commissionMonth}
                  onChange={(e) => setCommissionMonth(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-600 focus:outline-none"
                >
                  <option value={0}>📅 Semua Bulan (Akumulasi)</option>
                  {monthNames.map((m, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      Bulan {idx + 1} - {m}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter Tahun */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Filter Tahun:</label>
                <select
                  value={commissionYear}
                  onChange={(e) => setCommissionYear(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-600 focus:outline-none"
                >
                  <option value={2027}>Tahun 2027</option>
                  <option value={2026}>Tahun 2026</option>
                  <option value={2025}>Tahun 2025</option>
                  <option value={2024}>Tahun 2024</option>
                </select>
              </div>

              {/* Filter Sales Person */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Staf Sales / Personel:</label>
                <select
                  value={commissionSalesFilter}
                  onChange={(e) => setCommissionSalesFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-600 focus:outline-none"
                >
                  <option value="ALL">👥 Semua Tim Sales</option>
                  {salesTeam.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Search SPK / Konsumen */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Cari SPK / Konsumen:</label>
                <div className="relative">
                  <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={commissionSearch}
                    onChange={(e) => setCommissionSearch(e.target.value)}
                    placeholder="No. SPK, nama konsumen..."
                    className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 4 Kartu KPI Komisi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Estimasi Komisi */}
            <div className="rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-emerald-100/40 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-emerald-800 uppercase tracking-wider">
                  Total Estimasi Komisi
                </span>
                <div className="rounded-xl bg-emerald-200 p-2 text-emerald-800">
                  <DollarSign className="h-4 w-4" />
                </div>
              </div>
              <h3 className="text-xl md:text-2xl font-black text-emerald-950 mt-2 font-mono tracking-tight">
                {formatRupiah(commissionAnalysis.totalCommission)}
              </h3>
              <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                Dari {commissionAnalysis.totalOrders} Pesanan SPK
              </p>
            </div>

            {/* Komisi Siap Cair (LUNAS) */}
            <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 via-white to-teal-50/30 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-teal-800 uppercase tracking-wider">
                  🟢 Komisi Siap Cair
                </span>
                <div className="rounded-xl bg-teal-100 p-2 text-teal-700">
                  <CheckCircle className="h-4 w-4" />
                </div>
              </div>
              <h3 className="text-xl md:text-2xl font-black text-teal-950 mt-2 font-mono tracking-tight">
                {formatRupiah(commissionAnalysis.readyToPayCommission)}
              </h3>
              <p className="text-[11px] text-teal-700 font-semibold mt-1">
                Pesanan Sudah Lunas 100%
              </p>
            </div>

            {/* Komisi Pending (DP / Produksi) */}
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-amber-50/30 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-amber-800 uppercase tracking-wider">
                  🟡 Pending Pelunasan
                </span>
                <div className="rounded-xl bg-amber-100 p-2 text-amber-700">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <h3 className="text-xl md:text-2xl font-black text-amber-950 mt-2 font-mono tracking-tight">
                {formatRupiah(commissionAnalysis.pendingCommission)}
              </h3>
              <p className="text-[11px] text-amber-700 font-semibold mt-1">
                Menunggu Selesai & Lunas
              </p>
            </div>

            {/* Total Omzet Terhitung */}
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-slate-50/50 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider">
                  Total Nilai Omzet SPK
                </span>
                <div className="rounded-xl bg-slate-200 p-2 text-slate-700">
                  <Receipt className="h-4 w-4" />
                </div>
              </div>
              <h3 className="text-xl md:text-2xl font-black text-slate-900 mt-2 font-mono tracking-tight">
                {formatRupiah(commissionAnalysis.totalRevenue)}
              </h3>
              <p className="text-[11px] text-slate-500 font-semibold mt-1">
                Basis Perhitungan Komisi
              </p>
            </div>
          </div>

          {/* Kotak Info Aturan Komisi AL HIJAZ GARMENT */}
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <HelpCircle className="h-5 w-5 text-indigo-600 shrink-0" />
              <div className="text-xs text-indigo-950">
                <span className="font-bold">Standar Skema Komisi Resmi AL HIJAZ GARMENT: </span>
                <span>Margin Laba ≥ 30% ➜ <b>Komisi 3.0%</b> • Margin Laba 25% - 29% ➜ <b>Komisi 2.5%</b> • Margin Laba 20% - 24% ➜ <b>Komisi 2.0%</b></span>
              </div>
            </div>
            <span className="text-[11px] font-bold bg-white text-indigo-900 border border-indigo-200 px-3 py-1 rounded-xl shrink-0">
              Otomatis & Transparan
            </span>
          </div>

          {/* Tabel Rincian Komisi per SPK */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-emerald-600" />
                  <span>Rincian Komisi per Pesanan SPK ({commissionAnalysis.list.length} Pesanan)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daftar transaksi terhubung langsung dengan database pesanan Owner & Admin.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                  Siap Cair: <b className="text-teal-700">{formatRupiah(commissionAnalysis.readyToPayCommission)}</b>
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-3">No. SPK & Tanggal</th>
                    <th className="p-3">Konsumen & Produk</th>
                    <th className="p-3">Sales Person</th>
                    <th className="p-3 font-mono text-right">Nilai SPK (Omzet)</th>
                    <th className="p-3 text-center">Margin</th>
                    <th className="p-3 text-center">Rate</th>
                    <th className="p-3 font-mono text-right">Estimasi Komisi</th>
                    <th className="p-3 text-center">Status Pencairan</th>
                    <th className="p-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {commissionAnalysis.list.map((item) => (
                    <tr key={item.orderId} className="hover:bg-slate-50/70 transition-colors">
                      {/* SPK & Tanggal */}
                      <td className="p-3">
                        <div className="font-mono font-bold text-indigo-950">{item.spkNumber}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{item.orderDate}</div>
                      </td>

                      {/* Konsumen & Produk */}
                      <td className="p-3">
                        <div className="font-bold text-slate-800">{item.customerName}</div>
                        <div className="text-[10px] text-slate-500">
                          {item.productType} • <b>{item.totalQty} pcs</b>
                        </div>
                      </td>

                      {/* Sales Person */}
                      <td className="p-3">
                        <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md text-[11px]">
                          {item.salesPerson}
                        </span>
                      </td>

                      {/* Nilai SPK */}
                      <td className="p-3 font-mono font-bold text-slate-900 text-right">
                        {formatRupiah(item.totalRevenue)}
                      </td>

                      {/* Margin % */}
                      <td className="p-3 text-center">
                        <span className="font-mono font-semibold text-slate-700">
                          {item.marginPercent}%
                        </span>
                      </td>

                      {/* Rate Komisi % */}
                      <td className="p-3 text-center">
                        <span className="font-bold px-2 py-0.5 rounded-full text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {item.commissionPercent}%
                        </span>
                      </td>

                      {/* Nominal Komisi */}
                      <td className="p-3 font-mono font-black text-emerald-700 text-right text-sm">
                        {formatRupiah(item.commissionAmount)}
                      </td>

                      {/* Status Pencairan */}
                      <td className="p-3 text-center">
                        {item.payoutStatus === 'READY' ? (
                          <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-1 text-[10px] font-black uppercase inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            Siap Cair
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-1 text-[10px] font-black uppercase inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Pending Pelunasan
                          </span>
                        )}
                      </td>

                      {/* Tombol Aksi */}
                      <td className="p-3 text-center">
                        {onSelectOrder ? (
                          <button
                            onClick={() => onSelectOrder(item.order)}
                            className="rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-2.5 py-1 text-[11px] transition-colors border border-indigo-200"
                          >
                            Buka SPK
                          </button>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {commissionAnalysis.list.length === 0 && (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400">
                        Tidak ada transaksi pesanan yang sesuai dengan filter periode atau pencarian ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: LEADERBOARD & JUARA CLOSING                        */}
      {/* ========================================================= */}
      {activeTab === 'LEADERBOARD' && (
        <div className="space-y-6">
          {/* Rekap Juara Closing Terbanyak */}
          <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50/90 via-white to-amber-50/30 p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow-xs">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <span>Podium Juara Sales (Lead & Closing)</span>
                    <span className="text-[10px] bg-indigo-600 text-white font-bold px-2 py-0.5 rounded-full">
                      Periode: {periodDetails.title}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {rankingSortBy === 'REVENUE' 
                      ? 'Peringkat dan podium diurutkan berdasarkan akumulasi omzet penjualan tertinggi' 
                      : 'Peringkat dan podium diurutkan berdasarkan jumlah transaksi SPK closing terbanyak'}
                  </p>
                </div>
              </div>

              {/* Kontrol Pengurutan & Filter Sinkron */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setRankingSortBy('REVENUE')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                      rankingSortBy === 'REVENUE'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <DollarSign className="h-3.5 w-3.5" />
                    <span>Urutkan Omzet (Rp)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRankingSortBy('ORDERS')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                      rankingSortBy === 'ORDERS'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>Urutkan Order (SPK)</span>
                  </button>
                </div>

                <span className="text-xs font-black text-indigo-900 bg-white border border-indigo-200 px-3 py-1 rounded-xl">
                  Total {periodFilteredOrders.length} Pesanan Masuk ({periodDetails.title})
                </span>
              </div>
            </div>

            {/* Podium Cards: Sinkron 100% dengan filterSalesData */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-1">
              {filteredSalesData.map((item, idx) => {
                const isChampion = idx === 0;
                const isRunnerUp = idx === 1;
                const isThird = idx === 2;

                return (
                  <div
                    key={item.id || item.name}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isChampion
                        ? 'bg-amber-50/90 border-amber-300 shadow-xs ring-1 ring-amber-300'
                        : isRunnerUp
                        ? 'bg-slate-50 border-slate-300 shadow-xs'
                        : isThird
                        ? 'bg-amber-50/40 border-amber-200 shadow-xs'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                          isChampion
                            ? 'bg-amber-400 text-slate-950'
                            : isRunnerUp
                            ? 'bg-slate-200 text-slate-800'
                            : isThird
                            ? 'bg-amber-200 text-amber-900'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isChampion ? (
                          <>
                            <Trophy className="h-3 w-3" />
                            <span>JUARA 1</span>
                          </>
                        ) : isRunnerUp ? (
                          <>
                            <Award className="h-3 w-3" />
                            <span>JUARA 2</span>
                          </>
                        ) : isThird ? (
                          <>
                            <Award className="h-3 w-3" />
                            <span>JUARA 3</span>
                          </>
                        ) : (
                          <span>RANK #{idx + 1}</span>
                        )}
                      </span>
                      <span className="font-mono font-black text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                        {item.periodOrders} Pesanan
                      </span>
                    </div>

                    <h4 className="font-black text-sm text-slate-900 mt-2 truncate" title={item.name}>
                      {item.name}
                    </h4>

                    <div className="mt-2 space-y-1 text-xs">
                      <div className="flex items-center justify-between text-slate-500">
                        <span>Total Omzet:</span>
                        <span className="font-mono font-bold text-slate-900">
                          {formatRupiah(item.periodSales)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>Total Apparel:</span>
                        <span className="font-bold text-slate-700 font-mono">
                          {item.periodPcs || 0} Pcs
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                        <span>Capaian Target:</span>
                        <span
                          className={`font-black ${
                            item.achievement >= 100
                              ? 'text-emerald-600'
                              : item.achievement >= 70
                              ? 'text-indigo-600'
                              : 'text-amber-600'
                          }`}
                        >
                          {item.achievement}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tabel Leaderboard Lengkap Berdasarkan Periode Waktu */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  <span>Leaderboard Sales - Periode: {periodDetails.title}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {rankingSortBy === 'REVENUE'
                    ? `Urutan peringkat dihitung otomatis dari akumulasi omzet tertinggi selama periode ${periodDetails.title.toLowerCase()}`
                    : `Urutan peringkat dihitung otomatis dari jumlah SPK closing terbanyak selama periode ${periodDetails.title.toLowerCase()}`}
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                Total {filteredSalesData.length} Staf Sales Aktif
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-3">Rank</th>
                    <th className="p-3">Nama Sales</th>
                    <th className="p-3">Target ({timeFilter})</th>
                    <th className="p-3">Realisasi Omset</th>
                    <th className="p-3 text-center">Total Order</th>
                    <th className="p-3 text-center">Total Pcs</th>
                    <th className="p-3 text-center">Capaian (%)</th>
                    <th className="p-3 text-right">Status & Evaluasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSalesData.map((sales, index) => {
                    const isTop = index === 0;
                    const isLowest = index === filteredSalesData.length - 1 && filteredSalesData.length > 2;

                    return (
                      <tr key={sales.id || sales.name} className="hover:bg-slate-50/60 transition-colors">
                        <td className="p-3 font-bold">
                          {index === 0 && (
                            <span className="inline-flex items-center gap-1 font-black text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                              <Trophy className="h-3 w-3" />
                              #1
                            </span>
                          )}
                          {index === 1 && (
                            <span className="inline-flex items-center gap-1 font-black text-slate-700 bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-lg">
                              <Award className="h-3 w-3" />
                              #2
                            </span>
                          )}
                          {index === 2 && (
                            <span className="inline-flex items-center gap-1 font-black text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-lg">
                              <Award className="h-3 w-3" />
                              #3
                            </span>
                          )}
                          {index > 2 && (
                            <span className="inline-flex items-center justify-center font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-lg">
                              #{index + 1}
                            </span>
                          )}
                        </td>

                        <td className="p-3 font-bold text-slate-800">
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-900">{sales.name}</span>
                            {isTop && (
                              <span className="rounded-md bg-amber-100 text-amber-900 px-1.5 py-0.5 text-[9px] font-black uppercase">
                                Juara
                              </span>
                            )}
                          </div>
                          <a
                            href={`https://wa.me/${(sales.phone || '082125633154').replace(/[^0-9]/g, '').replace(/^0/, '62')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] font-normal text-slate-400 font-mono hover:text-emerald-700 flex items-center gap-1 mt-0.5"
                          >
                            <Phone className="h-3 w-3 text-emerald-600" />
                            <span>{sales.phone || '0821-2563-3154'}</span>
                          </a>
                        </td>

                        <td className="p-3 font-mono text-slate-600">{formatRupiah(sales.periodTarget)}</td>
                        <td className="p-3 font-mono font-bold text-armey-900">{formatRupiah(sales.periodSales)}</td>
                        <td className="p-3 text-center font-bold text-indigo-700">{sales.periodOrders} Order</td>
                        <td className="p-3 text-center font-mono font-bold text-slate-700">{sales.periodPcs || 0} Pcs</td>

                        <td className="p-3 text-center">
                          <span
                            className={`font-bold px-2 py-0.5 rounded-full text-xs ${
                              sales.achievement >= 100
                                ? 'bg-emerald-100 text-emerald-800'
                                : sales.achievement >= 70
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {sales.achievement}%
                          </span>
                        </td>

                        <td className="p-3 text-right">
                          {isTop && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 px-2.5 py-0.5 text-[10px] font-black uppercase">
                              <Sparkles className="h-3 w-3 text-amber-500" />
                              Top Performer
                            </span>
                          )}
                          {isLowest && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 px-2.5 py-0.5 text-[10px] font-black uppercase">
                              <AlertCircle className="h-3 w-3 text-rose-500" />
                              Perlu Booster
                            </span>
                          )}
                          {!isTop && !isLowest && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-600 px-2.5 py-0.5 text-[10px] font-medium">
                              <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                              On Track
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: MANAJEMEN PROMO & BANNER WEBSITE (FITUR MARKETING) */}
      {/* ========================================================= */}
      {activeTab === 'PROMOS' && (
        <div className="space-y-6">
          {/* Bento KPI Cards Promo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Promo Aktif</p>
                <h4 className="text-2xl font-black text-slate-900 mt-1">
                  {promosList.filter(p => p.isActive).length} <span className="text-xs text-slate-400 font-semibold">Kupon</span>
                </h4>
                <p className="text-[11px] text-emerald-600 font-semibold mt-0.5 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Siap digunakan konsumen
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
                <Sparkles className="w-6 h-6" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tayang di Website</p>
                <h4 className="text-2xl font-black text-indigo-600 mt-1">
                  {promosList.filter(p => p.isActive && p.showOnWebsite !== false).length} <span className="text-xs text-slate-400 font-semibold">Banner</span>
                </h4>
                <p className="text-[11px] text-indigo-500 font-semibold mt-0.5 flex items-center gap-1">
                  <Globe className="w-3 h-3" />
                  Live di www.alhijaz-management-system.com
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                <Globe className="w-6 h-6" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Kode Kupon</p>
                <h4 className="text-2xl font-black text-slate-900 mt-1">
                  {promosList.length} <span className="text-xs text-slate-400 font-semibold">Voucher</span>
                </h4>
                <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
                  Tersimpan di master database
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                <Tag className="w-6 h-6" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Potongan Maksimal</p>
                <h4 className="text-2xl font-black text-emerald-600 mt-1">
                  Rp 500.000
                </h4>
                <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                  Cashback Mega Rombongan
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Filter Bar & Tombol Tambah */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={promoSearch}
                  onChange={(e) => setPromoSearch(e.target.value)}
                  placeholder="Cari kode atau nama promo..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setPromoFilterStatus('ALL')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                    promoFilterStatus === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua ({promosList.length})
                </button>
                <button
                  onClick={() => setPromoFilterStatus('ACTIVE')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                    promoFilterStatus === 'ACTIVE' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Aktif ({promosList.filter(p => p.isActive).length})
                </button>
                <button
                  onClick={() => setPromoFilterStatus('INACTIVE')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                    promoFilterStatus === 'INACTIVE' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Nonaktif ({promosList.filter(p => !p.isActive).length})
                </button>
              </div>
            </div>

            <button
              onClick={() => setIsAddPromoModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold transition flex items-center justify-center gap-1.5 shadow-sm shadow-purple-600/30 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Promo Baru</span>
            </button>
          </div>

          {/* Grid Kartu Promo */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {promosList
              .filter(p => {
                if (promoFilterStatus === 'ACTIVE') return p.isActive;
                if (promoFilterStatus === 'INACTIVE') return !p.isActive;
                return true;
              })
              .filter(p => {
                if (!promoSearch) return true;
                const q = promoSearch.toLowerCase();
                return p.code.toLowerCase().includes(q) || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
              })
              .map(promo => {
                return (
                  <div
                    key={promo.code}
                    className={`rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between shadow-xs ${
                      promo.isActive
                        ? 'bg-white border-slate-200/90 hover:border-purple-300 hover:shadow-md'
                        : 'bg-slate-50/80 border-slate-200 opacity-60'
                    }`}
                  >
                    <div>
                      {/* Top Header Card */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-purple-50 text-purple-700 border border-purple-200">
                          {promo.badge || 'PROMO'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {promo.showOnWebsite !== false ? (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200" title="Ditampilkan di Website">
                              <Globe className="w-3 h-3" />
                              <span>Live Web</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200" title="Hanya di ERP">
                              Internal ERP
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Code Pill with 1-click Copy */}
                      <div className="flex items-center justify-between bg-slate-950 p-2 rounded-xl my-2.5">
                        <span className="font-mono font-extrabold text-amber-300 text-xs tracking-wider">
                          {promo.code}
                        </span>
                        <button
                          onClick={() => handleCopyCode(promo.code)}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer"
                        >
                          {copiedCode === promo.code ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Salin</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Title & Desc */}
                      <h4 className="text-sm font-extrabold text-slate-900 mb-1">
                        {promo.name}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed mb-3">
                        {promo.description}
                      </p>

                      {/* Details specs */}
                      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-[11px] text-slate-600 space-y-1 mb-4">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Minimal Order:</span>
                          <span className="font-bold text-slate-800">{promo.minOrderPcs ? `${promo.minOrderPcs} Pcs` : 'Tanpa Minimal'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Masa Berlaku:</span>
                          <span className="font-bold text-slate-800">{promo.validUntil || 'Selamanya'}</span>
                        </div>
                        {promo.terms && (
                          <div className="pt-1 border-t border-slate-200/60 text-[10px] text-slate-500 italic">
                            * {promo.terms}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Controls (Toggles & Action) */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {/* Toggle Aktif / Nonaktif */}
                        <button
                          onClick={() => handleTogglePromoActive(promo.code, promo.isActive)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                            promo.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                          }`}
                          title="Klik untuk menyalakan/mematikan promo"
                        >
                          <span className={`w-2 h-2 rounded-full ${promo.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                          <span>{promo.isActive ? 'Aktif' : 'Nonaktif'}</span>
                        </button>

                        {/* Toggle Tampil di Web */}
                        <button
                          onClick={() => handleTogglePromoWeb(promo.code, promo.showOnWebsite !== false)}
                          className={`p-1.5 rounded-lg text-xs font-bold transition border cursor-pointer ${
                            promo.showOnWebsite !== false
                              ? 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                              : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
                          }`}
                          title={promo.showOnWebsite !== false ? 'Sedang tayang di website www.alhijaz-management-system.com' : 'Tidak ditayangkan di website'}
                        >
                          {promo.showOnWebsite !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      {/* Delete */}
                      <button
                        onClick={() => handleDeletePromo(promo.code)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition border border-transparent hover:border-rose-200 cursor-pointer"
                        title="Hapus Promo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------- */}
      {/* TAB 5: TRAFIK WEBSITE LIVE & ANALISIS PENGUNJUNG                    */}
      {/* ------------------------------------------------------------------- */}
      {activeTab === 'WEB_ANALYTICS' && (
        <WebsiteVisitorAnalyticsSuite roleScope="MARKETING" />
      )}

      {/* ------------------------------------------------------------------- */}
      {/* TAB 6: PENGAJUAN SPONSORSHIP & KEMITRAAN EVENT                      */}
      {/* ------------------------------------------------------------------- */}
      {activeTab === 'SPONSORSHIPS' && (
        <SponsorshipManagementSuite />
      )}

      {/* Modal Tambah Promo & Voucher Baru */}
      {isAddPromoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  <span>Buat Promo / Kupon Diskon Baru</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Promo akan langsung tersimpan di sistem ERP dan otomatis tayang di website www.alhijaz-management-system.com
                </p>
              </div>
              <button
                onClick={() => setIsAddPromoModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePromo} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kode Promo / Kupon (Wajib Huruf Besar)</label>
                <input
                  type="text"
                  required
                  value={newPromoCode}
                  onChange={(e) => setNewPromoCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''))}
                  placeholder="Contoh: ARMEYDISKON10"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono font-bold uppercase focus:border-purple-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama / Judul Promo</label>
                <input
                  type="text"
                  required
                  value={newPromoName}
                  onChange={(e) => setNewPromoName(e.target.value)}
                  placeholder="Contoh: Promo Dies Natalis Kampus Diskon 10%"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipe Diskon</label>
                  <select
                    value={newPromoType}
                    onChange={(e: any) => setNewPromoType(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none bg-white font-medium"
                  >
                    <option value="PERCENT_DISCOUNT">Diskon Persen (%)</option>
                    <option value="FIXED_DISCOUNT">Potongan Nominal (Rp)</option>
                    <option value="FREE_SHIPPING">Gratis Ongkir 100%</option>
                  </select>
                </div>

                {newPromoType === 'PERCENT_DISCOUNT' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Persentase Diskon (%)</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={newPromoPercent}
                      onChange={(e) => setNewPromoPercent(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:border-purple-600 focus:outline-none"
                    />
                  </div>
                )}

                {newPromoType === 'FIXED_DISCOUNT' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nominal Potongan (Rp)</label>
                    <input
                      type="number"
                      step="50000"
                      value={newPromoAmount}
                      onChange={(e) => setNewPromoAmount(Number(e.target.value))}
                      placeholder="Contoh: 250000"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:border-purple-600 focus:outline-none"
                    />
                  </div>
                )}

                {newPromoType === 'FREE_SHIPPING' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Cakupan Ongkir</label>
                    <input
                      type="text"
                      disabled
                      value="100% Bebas Ongkir Se-Indonesia"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 font-medium"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Minimal Order (Pcs)</label>
                  <input
                    type="number"
                    min="1"
                    value={newPromoMinOrder}
                    onChange={(e) => setNewPromoMinOrder(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:border-purple-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Masa Berlaku</label>
                  <input
                    type="text"
                    value={newPromoValidUntil}
                    onChange={(e) => setNewPromoValidUntil(e.target.value)}
                    placeholder="Contoh: 31 Des 2026"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi Promo</label>
                <textarea
                  rows={2}
                  value={newPromoDesc}
                  onChange={(e) => setNewPromoDesc(e.target.value)}
                  placeholder="Deskripsi singkat yang tampil pada kartu voucher..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Syarat & Ketentuan</label>
                <input
                  type="text"
                  value={newPromoTerms}
                  onChange={(e) => setNewPromoTerms(e.target.value)}
                  placeholder="Contoh: Berlaku untuk minimal pemesanan 24 pcs semua bahan."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-200/60 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-purple-950 block">Tayangkan di Website</span>
                  <span className="text-[11px] text-purple-700">Tampilkan voucher ini di landing page www.alhijaz-management-system.com</span>
                </div>
                <input
                  type="checkbox"
                  checked={newPromoShowWeb}
                  onChange={(e) => setNewPromoShowWeb(e.target.checked)}
                  className="w-4 h-4 text-purple-600 rounded cursor-pointer accent-purple-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddPromoModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-purple-600 hover:bg-purple-700 px-5 py-2 text-xs font-extrabold text-white shadow-md shadow-purple-600/30 cursor-pointer"
                >
                  Simpan & Tayangkan Promo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Sales Baru */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-base font-bold text-slate-900">Daftarkan Anggota Sales Baru</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSales} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Sales</label>
                <input
                  type="text"
                  required
                  value={newSalesName}
                  onChange={(e) => setNewSalesName(e.target.value)}
                  placeholder="Contoh: Riko Hermawan"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-armey-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor WhatsApp</label>
                <input
                  type="text"
                  value={newSalesPhone}
                  onChange={(e) => setNewSalesPhone(e.target.value)}
                  placeholder="081234567890"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-armey-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Penjualan Bulanan (Rp)</label>
                <input
                  type="number"
                  required
                  value={newSalesTarget}
                  onChange={(e) => setNewSalesTarget(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-800 focus:border-armey-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-armey-800 px-4 py-1.5 text-xs font-bold text-white shadow-xs"
                >
                  Simpan Sales
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
