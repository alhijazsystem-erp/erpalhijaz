'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Target,
  Trophy,
  Award,
  Clock,
  Calendar,
  Filter,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ArrowRight,
  Sparkles,
  Layers,
  Users,
  DollarSign,
  Phone,
  MessageSquare,
  FileText,
  Printer,
  ChevronDown,
  X,
  SlidersHorizontal,
  ChevronRight,
  Flame,
  AlertCircle,
  Download,
  Copy,
  Check,
  ExternalLink,
  Share2,
  Tag,
  ShieldCheck,
  Percent,
  Truck,
  MapPin,
  Navigation,
  Scissors,
  Palette,
  Package,
  Search,
  RefreshCw,
  Crown,
  Briefcase,
  Shirt,
  Zap,
  Activity,
  BarChart3,
  QrCode,
  UserCheck,
  Wallet,
  Receipt,
  Send,
  Boxes,
  Pencil,
  Calculator,
  Compass,
  Globe,
  HelpCircle,
  RotateCcw,
  ClipboardList,
  PackageCheck
} from 'lucide-react';
import {
  Dashboard2InventoryItem,
  formatNumberID,
  formatRpFull,
} from '@/lib/dashboard2Data';
import { MockOrder } from '@/lib/mockData';
import { getOfficialEmployees } from '@/lib/officialEmployeesData';
import { UserRole, WorkflowStage } from '@/lib/types';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { downloadBlankSpkWordDoc } from '@/lib/spkBlankDocGenerator';
import { getStoredVouchers, toggleVoucherActiveState, saveVouchersConfig, ArmeyVoucher, DEFAULT_OFFICIAL_VOUCHERS } from '@/lib/voucherService';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { ProductionBottleneckRadar } from '@/components/production/ProductionBottleneckRadar';
import { AnnualPerformanceGradientChart } from '@/components/owner/AnnualPerformanceGradientChart';
import { DirectorSignatureModal } from '@/components/signatures/DirectorSignatureModal';
import { PenTool } from 'lucide-react';
import { 
  getRevenueTargetConfig, 
  setCompanyMonthlyTarget, 
  setEmployeeTarget, 
  RevenueTargetConfig 
} from '@/lib/revenueTargetService';
import { 
  getStoredHppConfigs, 
  getHppForProductType, 
  calculateMarginAndCommission,
  resolveOrderHppAndMargin,
  isSalesPersonMatch
} from '@/lib/hppService';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { WebsiteVisitorAnalyticsSuite } from '@/components/analytics/WebsiteVisitorAnalyticsSuite';
import { OwnerQuotationApprovalBanner } from '@/components/owner/OwnerQuotationApprovalBanner';

interface OwnerExecutiveDashboardProps {
  orders: MockOrder[];
  transactions: any[];
  currentRole: UserRole;
  initialTab?: ExecutiveTab;
  onAdvanceRelay?: (orderId: string, nextStage: WorkflowStage, notice: string) => void;
  onViewInvoice: (order: MockOrder) => void;
  onViewSpk: (order: MockOrder) => void;
  onOpenBarcodeScanner: (orderId?: string) => void;
  onOpenNewOrder: () => void;
  onOpenRelayPipeline?: () => void;
  onOpenReceiptOcr?: () => void;
  onOpenAttendance?: () => void;
  onOpenSuratJalan?: (order?: MockOrder) => void;
  onEditOrder?: (order: MockOrder) => void;
  onSelectStage?: (stage: WorkflowStage) => void;
  onOpenHppPricing?: () => void;
  onOpenMasterData?: () => void;
  onNavigateTab?: (tab: string) => void;
  onRefreshFinance?: () => void;
}

type DateFilterPreset = 'TODAY' | 'THIS_MONTH' | 'LAST_MONTH' | 'THIS_YEAR' | 'ALL' | 'CUSTOM' | `YEAR_${number}`;
type ExecutiveTab = 'ORDERS' | 'FINANCE' | 'SALES' | 'COMMISSION' | 'VOUCHERS' | 'WEB_TRAFFIC';
type DivisionPulseFilter = 'ALL' | 'MARKETING' | 'DESAIN' | 'PURCHASING' | 'CUTTING' | 'APPLICATION' | 'SEWING' | 'QC_SHIPPING';

// Tanggal Acuan Sistem ERP & Alamat Workshop Resmi
const TODAY_STR = new Date().toISOString().split('T')[0];
const WORKSHOP_MAPS_URL = 'https://share.google/3giGVARu8pyWHDpUC';

export const OwnerExecutiveDashboard: React.FC<OwnerExecutiveDashboardProps> = ({
  orders,
  transactions,
  currentRole,
  initialTab,
  onAdvanceRelay,
  onViewInvoice,
  onViewSpk,
  onOpenBarcodeScanner,
  onOpenNewOrder,
  onOpenRelayPipeline,
  onOpenReceiptOcr,
  onOpenAttendance,
  onOpenSuratJalan,
  onEditOrder,
  onSelectStage,
  onOpenHppPricing,
  onOpenMasterData,
  onNavigateTab,
  onRefreshFinance,
}) => {
  // 1. Tab Navigasi Eksekutif
  const [activeTab, setActiveTab] = useState<ExecutiveTab>(initialTab || 'ORDERS');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const isOwner = currentRole === 'owner';
  const hppConfigs = useMemo(() => getStoredHppConfigs(), []);

  // 2. Filter Tanggal & Periode Laporan
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('THIS_MONTH');
  const [isPeriodMenuOpen, setIsPeriodMenuOpen] = useState<boolean>(false);
  const [periodMenuAlign, setPeriodMenuAlign] = useState<'left' | 'right'>('left');
  const periodMenuRef = useRef<HTMLDivElement | null>(null);

  const togglePeriodMenu = () => {
    setIsPeriodMenuOpen((prev) => {
      const next = !prev;
      if (next && periodMenuRef.current && typeof window !== 'undefined') {
        const rect = periodMenuRef.current.getBoundingClientRect();
        const menuWidth = 176; // w-44
        const wouldOverflowRight = rect.left + menuWidth > window.innerWidth - 16;
        const wouldOverflowLeft = rect.right - menuWidth < 16;
        setPeriodMenuAlign(wouldOverflowRight && !wouldOverflowLeft ? 'right' : 'left');
      }
      return next;
    });
  };

  useEffect(() => {
    if (!isPeriodMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (periodMenuRef.current && !periodMenuRef.current.contains(event.target as Node)) {
        setIsPeriodMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsPeriodMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPeriodMenuOpen]);
  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [customEndDate, setCustomEndDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  // 3. Filter Divisi dari Pipeline Workshop
  const [divisionFilter, setDivisionFilter] = useState<DivisionPulseFilter>('ALL');
  const [orderSearch, setOrderSearch] = useState<string>('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'URGENT' | 'PRODUCTION' | 'WAITING_PAYMENT' | 'COMPLETED'>('ALL');
  const [isSigModalOpen, setIsSigModalOpen] = useState<boolean>(false);
  const [inventoryItems, setInventoryItems] = useState<Dashboard2InventoryItem[]>([]);
  const [showMaterialBreakdown, setShowMaterialBreakdown] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/inventory?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const list = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.inventory)
            ? json.inventory
            : [];
        setInventoryItems(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // 4. Privasi Sensor Angka Keuangan (Gen Z Privacy Mode)
  const [hideFinancials, setHideFinancials] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('armey_privacy_mode') === 'true';
    }
    return false;
  });

  const toggleHideFinancials = () => {
    setHideFinancials((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_privacy_mode', String(next));
        window.dispatchEvent(new CustomEvent('armey_privacy_toggle', { detail: { hideFinancials: next } }));
      }
      return next;
    });
  };

  // 5. Target Omset Bulanan & Perorangan (Tersinkronisasi Realtime dengan Marketing)
  const [revenueConfig, setRevenueConfig] = useState<RevenueTargetConfig>(() => getRevenueTargetConfig());
  const monthlyTargetGoal = revenueConfig.monthlyCompanyTarget;
  const [isEditingTarget, setIsEditingTarget] = useState<boolean>(false);
  const [tempTargetInput, setTempTargetInput] = useState<string>(() => revenueConfig.monthlyCompanyTarget.toString());

  // Modal / State Edit Target Sales Perorangan
  const [editingEmployeeTarget, setEditingEmployeeTarget] = useState<{ id: string; name: string; target: number } | null>(null);
  const [tempEmpTargetInput, setTempEmpTargetInput] = useState<string>('35000000');

  // 6. Voucher Promo Configuration
  const [promoVouchers, setPromoVouchers] = useState<ArmeyVoucher[]>(DEFAULT_OFFICIAL_VOUCHERS);
  const [voucherNotification, setVoucherNotification] = useState<string | null>(null);

  useEffect(() => {
    setPromoVouchers(getStoredVouchers());
    const handleUpdate = () => {
      setPromoVouchers(getStoredVouchers());
    };
    const handleTargetUpdate = () => {
      const cfg = getRevenueTargetConfig();
      setRevenueConfig(cfg);
      setTempTargetInput(cfg.monthlyCompanyTarget.toString());
    };

    window.addEventListener('armey-vouchers-updated', handleUpdate);
    window.addEventListener('armey_target_updated', handleTargetUpdate);
    window.addEventListener('storage', handleTargetUpdate);
    return () => {
      window.removeEventListener('armey-vouchers-updated', handleUpdate);
      window.removeEventListener('armey_target_updated', handleTargetUpdate);
      window.removeEventListener('storage', handleTargetUpdate);
    };
  }, []);

  const handleToggleVoucher = (code: string, currentActive: boolean) => {
    const nextState = !currentActive;
    const updated = toggleVoucherActiveState(code, nextState);
    setPromoVouchers(updated);
    setVoucherNotification(`Voucher ${code} sekarang: ${nextState ? 'AKTIF' : 'NONAKTIF'}`);
    setTimeout(() => setVoucherNotification(null), 3000);
  };

  // Daftar tahun dinamis: selalu memuat tahun berjalan + seluruh tahun yang ada pada data orders & transactions
  const currentYear = new Date().getFullYear();
  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    const collectYear = (dateStr?: string) => {
      if (!dateStr) return;
      const match = String(dateStr).match(/^(\d{4})/);
      if (match) {
        const y = Number(match[1]);
        if (y >= 2020 && y <= currentYear + 1) {
          years.add(y);
        }
      }
    };
    (orders || []).forEach((o) => collectYear(o.orderDate));
    (transactions || []).forEach((t) => collectYear(t.date));
    return Array.from(years).sort((a, b) => b - a);
  }, [orders, transactions, currentYear]);

  // Helper Filter Tanggal
  const isDateInFilter = (dateStr?: string) => {
    if (datePreset === 'ALL') return true;
    if (!dateStr) return true;
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return true;
    const today = new Date();

    if (datePreset.startsWith('YEAR_')) {
      const targetYear = Number(datePreset.replace('YEAR_', ''));
      return !isNaN(targetYear) && date.getFullYear() === targetYear;
    }

    switch (datePreset) {
      case 'TODAY':
        return dateStr.startsWith(today.toISOString().split('T')[0]);
      case 'THIS_MONTH':
        return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
      case 'LAST_MONTH': {
        const lastMonth = today.getMonth() === 0 ? 11 : today.getMonth() - 1;
        const lastMonthYear = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
        return date.getFullYear() === lastMonthYear && date.getMonth() === lastMonth;
      }
      case 'THIS_YEAR':
        return date.getFullYear() === today.getFullYear();
      case 'CUSTOM':
        return dateStr >= customStartDate && dateStr <= customEndDate;
      default:
        return true;
    }
  };

  // Filter Orders Berdasarkan Periode
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => isDateInFilter(o.orderDate || o.deadline));
  }, [orders, datePreset, customStartDate, customEndDate]);

  // Filter Transaksi Berdasarkan Periode
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => isDateInFilter(t.date));
  }, [transactions, datePreset, customStartDate, customEndDate]);

  // Metrik Finansial
  const periodOmzet = useMemo(() => {
    return filteredOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
  }, [filteredOrders]);

  const periodCashIncome = useMemo(() => {
    return filteredTransactions
      .filter((t) => t.type === 'INCOME')
      .reduce((sum, t) => sum + (t.amount || 0), 0);
  }, [filteredTransactions]);

  const periodExpenses = useMemo(() => {
    return filteredTransactions
      .filter((t) => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + (t.amount || 0), 0);
  }, [filteredTransactions]);

  // Saldo Kas Bank Riil Terkini (Akumulasi Seluruh Mutasi Buku Kas Bank 100% Sinkron dengan Rekening)
  const bankAccountBalances = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    transactions.forEach((tx) => {
      const amt = tx.amount || 0;
      if (tx.type === 'INCOME') {
        totalIn += amt;
      } else {
        totalOut += amt;
      }
    });
    return {
      totalBalance: totalIn - totalOut,
      totalIncome: totalIn,
      totalExpense: totalOut,
    };
  }, [transactions]);

  // Saldo Kas Likuid Bersih (Net Cash Flow riil periode berjalan: Kas Masuk - Kas Keluar)
  const periodNetCash = useMemo(() => {
    return periodCashIncome - periodExpenses;
  }, [periodCashIncome, periodExpenses]);

  // Net Profit: Omzet dikurangi Total Pengeluaran Riil Transaksi Database
  const periodNetProfit = Math.max(0, periodOmzet - periodExpenses);
  const netProfitMargin = periodOmzet > 0 ? Math.round((periodNetProfit / periodOmzet) * 100) : 0;

  // Piutang Konsumen (Sesuai dengan Order di Periode Ini & Riwayat Piutang Aktif)
  const totalPiutangAmount = useMemo(() => {
    return filteredOrders
      .filter((o) => o.paymentStatus !== 'PAID')
      .reduce((sum, o) => {
        const rem = o.remainingAmount !== undefined ? o.remainingAmount : (o.paymentStatus === 'DP_PAID' ? Math.round((o.totalPrice || 0) * 0.5) : (o.totalPrice || 0));
        return sum + Math.max(0, rem);
      }, 0);
  }, [filteredOrders]);

  // Pesanan Berjalan
  const activeRunningOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.productionStatus !== 'COMPLETED');
  }, [filteredOrders]);

  // Pesanan Urgent (Deadline Hari Ini / Lewat)
  const overdueOrUrgentOrders = useMemo(() => {
    return filteredOrders.filter((o) => {
      if (o.productionStatus === 'COMPLETED') return false;
      return o.deadline && o.deadline <= TODAY_STR;
    });
  }, [filteredOrders]);

  // Pesanan Siap Tagih Pelunasan (QC Beres atau Siap Kirim)
  const readyToCollectOrders = useMemo(() => {
    return filteredOrders.filter((o) => 
      o.paymentStatus !== 'PAID' && 
      (o.productionStatus === 'WAITING_FINAL_PAYMENT' || o.productionStatus === 'QC_PACKING' || o.productionStatus === 'WAITING_SHIPPING')
    );
  }, [filteredOrders]);

  // 7 Divisi Pipeline Counts
  const divisionCounts = useMemo(() => {
    return {
      marketing: orders.filter((o) => o.productionStatus === 'WAITING_DP').length,
      desain: orders.filter((o) => ['WAITING_DESIGN', 'WAITING_APPROVAL'].includes(o.productionStatus)).length,
      purchasing: orders.filter((o) => o.productionStatus === 'WAITING_PURCHASING').length,
      cutting: orders.filter((o) => o.productionStatus === 'CUTTING').length,
      application: orders.filter((o) => o.productionStatus === 'APPLICATION').length,
      sewing: orders.filter((o) => o.productionStatus === 'SEWING').length,
      qcShipping: orders.filter((o) => ['QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING'].includes(o.productionStatus)).length,
    };
  }, [orders]);

  // Performa Marketing & Leaderboard (Hanya Staf Resmi & Bebas Duplikasi)
  const marketingPerformance = useMemo(() => {
    const mktMap: { [name: string]: { id: string; name: string; target: number; sales: number; ordersCount: number; phone: string } } = {};

    const official = getOfficialEmployees();
    const salesEmps = official.filter((e) => e.division === 'marketing' || e.division === 'digital_marketing' || e.division === 'owner');
    const validSalesList = salesEmps.length > 0 ? salesEmps : official;

    validSalesList.forEach((e) => {
      // Abaikan jika ada nama dummy Siti
      if (e.fullName.toLowerCase().includes('siti')) return;

      const configuredTarget = revenueConfig.individualTargets[e.id] ?? revenueConfig.individualTargets[e.fullName] ?? (e.division === 'owner' ? 100000000 : 35000000);
      mktMap[e.fullName] = {
        id: e.id,
        name: e.fullName,
        target: configuredTarget,
        sales: 0,
        ordersCount: 0,
        phone: e.phone || (e.division === 'marketing' ? '08123456789' : '081122334455'),
      };
    });

    filteredOrders.forEach((o) => {
      const rawRepName = (o.salesPerson || '').trim();
      // Bersihkan dan eliminasi order dummy Siti bawaan
      if (rawRepName.toLowerCase().includes('siti') || (o.customerName && o.customerName.toLowerCase().includes('siti'))) {
        return;
      }

      // Normalisasi & pencocokan pintar terhadap akun karyawan resmi (misal 'Rapi Adriansyah, S.Sos (Marketing)' -> 'Rapi Adriansyah, S.Sos')
      const matchedEmp = validSalesList.find((e) => {
        const cleanEmp = e.fullName.toLowerCase().replace(/[^a-z0-9]/g, '');
        const cleanRaw = rawRepName.toLowerCase().replace(/[^a-z0-9]/g, '');
        return cleanRaw.includes(cleanEmp) || cleanEmp.includes(cleanRaw) || (cleanRaw.includes('rapi') && cleanEmp.includes('rapi'));
      });

      const targetKey = matchedEmp ? matchedEmp.fullName : rawRepName;
      if (!targetKey) return;

      if (!mktMap[targetKey]) {
        // Jangan buat entri jika nama mengandung dummy
        if (targetKey.toLowerCase().includes('siti')) return;
        mktMap[targetKey] = {
          id: `mkt-${targetKey}`,
          name: targetKey,
          target: revenueConfig.individualTargets[targetKey] || 35000000,
          sales: 0,
          ordersCount: 0,
          phone: '08123456789',
        };
      }
      mktMap[targetKey].sales += (o.totalPrice || 0);
      mktMap[targetKey].ordersCount += 1;
    });

    return Object.values(mktMap).sort((a, b) => b.sales - a.sales);
  }, [filteredOrders, revenueConfig]);

  // ==========================================
  // FITUR: ESTIMASI & REKAP KOMISI SALES OWNER
  // ==========================================
  const [commissionYear, setCommissionYear] = useState<number>(() => new Date().getFullYear());
  const [commissionMonth, setCommissionMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [commissionSalesFilter, setCommissionSalesFilter] = useState<string>('ALL');
  const [commissionSearch, setCommissionSearch] = useState<string>('');

  const MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const salesTeamList = useMemo(() => {
    const official = getOfficialEmployees();
    const salesPersonsInOrders = (orders || []).map((o) => (o.salesPerson || o.createdBy || '').trim()).filter(Boolean);

    const relevant = official.filter((e) => {
      const isSalesDiv = e.division === 'marketing' || e.division === 'digital_marketing' || e.division === 'owner';
      const hasClosed = salesPersonsInOrders.some((sp) => isSalesPersonMatch(sp, e.fullName));
      return isSalesDiv || hasClosed;
    });

    const targetList = relevant.length > 0 ? relevant : official.filter(e => e.division === 'marketing' || e.division === 'owner');

    const extraPersonnel: Array<{ id: string; name: string }> = [];
    salesPersonsInOrders.forEach((sp) => {
      const isAlreadyIncluded = targetList.some(e => isSalesPersonMatch(sp, e.fullName)) || extraPersonnel.some(x => isSalesPersonMatch(sp, x.name));
      if (!isAlreadyIncluded) {
        extraPersonnel.push({
          id: `sp-${sp.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
          name: sp,
        });
      }
    });

    return [
      ...targetList.map(e => ({ id: e.id, name: e.fullName })),
      ...extraPersonnel
    ];
  }, [orders]);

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

      const isPaidFull = o.paymentStatus === 'PAID' || o.productionStatus === 'COMPLETED';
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
        salesPerson: o.salesPerson || o.createdBy || 'Sales Al Hijaz',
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

  const targetAchievementRate = Math.min(100, Math.round((periodOmzet / monthlyTargetGoal) * 100));

  // Filter Pesanan
  const displayOrders = useMemo(() => {
    return orders.filter((ord) => {
      // 1. Filter Pencarian
      if (orderSearch.trim()) {
        const q = orderSearch.toLowerCase();
        const matchSpk = ord.id.toLowerCase().includes(q);
        const matchCust = ord.customerName.toLowerCase().includes(q);
        const matchProd = (ord.productType || '').toLowerCase().includes(q);
        const matchPhone = (ord.customerPhone || '').includes(q);
        if (!matchSpk && !matchCust && !matchProd && !matchPhone) return false;
      }

      // 2. Filter Status Order
      if (orderStatusFilter === 'URGENT') {
        const isOverdue = ord.deadline <= TODAY_STR && ord.productionStatus !== 'COMPLETED';
        const isWaitDp = ord.productionStatus === 'WAITING_DP' || ord.paymentStatus === 'UNPAID';
        if (!isOverdue && !isWaitDp) return false;
      }
      if (orderStatusFilter === 'PRODUCTION') {
        if (!['WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING'].includes(ord.productionStatus)) return false;
      }
      if (orderStatusFilter === 'WAITING_PAYMENT') {
        if (ord.productionStatus !== 'WAITING_FINAL_PAYMENT' && ord.paymentStatus !== 'UNPAID') return false;
      }
      if (orderStatusFilter === 'COMPLETED') {
        if (ord.productionStatus !== 'COMPLETED') return false;
      }

      // 3. Filter Pipeline Divisi
      if (divisionFilter === 'MARKETING' && ord.productionStatus !== 'WAITING_DP') return false;
      if (divisionFilter === 'DESAIN' && !['WAITING_DESIGN', 'WAITING_APPROVAL'].includes(ord.productionStatus)) return false;
      if (divisionFilter === 'PURCHASING' && ord.productionStatus !== 'WAITING_PURCHASING') return false;
      if (divisionFilter === 'CUTTING' && ord.productionStatus !== 'CUTTING') return false;
      if (divisionFilter === 'APPLICATION' && ord.productionStatus !== 'APPLICATION') return false;
      if (divisionFilter === 'SEWING' && ord.productionStatus !== 'SEWING') return false;
      if (divisionFilter === 'QC_SHIPPING' && !['QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING'].includes(ord.productionStatus)) return false;

      return true;
    });
  }, [orders, orderSearch, orderStatusFilter, divisionFilter]);

  // Pagination State untuk Tabel Pesanan Owner (Max 10 baris per halaman)
  const [orderPage, setOrderPage] = useState<number>(1);
  const [orderPageSize, setOrderPageSize] = useState<number>(10);

  useEffect(() => {
    setOrderPage(1);
  }, [orderSearch, orderStatusFilter, divisionFilter]);

  const paginatedDisplayOrders = useMemo(() => {
    if (orderPageSize >= 999999) return displayOrders;
    const start = (orderPage - 1) * orderPageSize;
    return displayOrders.slice(start, start + orderPageSize);
  }, [displayOrders, orderPage, orderPageSize]);

  // Format Tanggal Deadline Rapi (Mencegah teks terpotong / berantakan)
  const formatTableDeadline = (dateStr?: string) => {
    if (!dateStr || dateStr === '-') return '-';
    try {
      const parts = dateStr.trim().split('-');
      if (parts.length === 3) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        const mIdx = parseInt(parts[1], 10) - 1;
        const day = parts[2];
        const year = parts[0];
        if (mIdx >= 0 && mIdx < 12) {
          return `${day} ${months[mIdx]} ${year}`;
        }
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  // WhatsApp Tagihan / Notifikasi
  const handleSendWa = (order: MockOrder, type: 'DP' | 'PELUNASAN') => {
    const remaining = Math.round((order.totalPrice || 0) * 0.5);
    const amountStr = formatRupiah(remaining);
    let msg = `Halo Kak ${order.customerName},\n\n`;
    if (type === 'DP') {
      msg += `Salam hangat dari *AL HIJAZ GARMENT*! Rencana pesanan Anda (*${order.id}* - ${order.productType} sebanyak ${order.totalQty} pcs) telah selesai kami validasi.\n\n`;
      msg += `Mohon konfirmasi pembayaran DP 50% sebesar *${amountStr}* agar tim desain & meja potong kami dapat langsung memulai produksi.\n\n`;
    } else {
      msg += `Kabar gembira! Pesanan seragam Anda (*${order.id}* - ${order.productType} sebanyak ${order.totalQty} pcs) telah lolos Quality Control dan selesai dipacking rapi!\n\n`;
      msg += `Total pelunasan sebesar *${amountStr}*. Mohon konfirmasi pelunasan agar paket dapat segera diserahkan ke ekspedisi / diambil langsung ke workshop.\n\n`;
    }
    msg += `Terima kasih atas kepercayaan Kakak bermitra dengan AL HIJAZ GARMENT! 🙏✨`;
    const waLink = createWhatsAppDirectLink(order.customerPhone || '083173103143', msg);
    window.open(waLink, '_blank');
  };

  // Ringkasan 4 Card Operasional (Order Berjalan, Order Selesai, Stok Material, Barang Jadi) — selaras Dashboard 2
  const operationalCards = useMemo(() => {
    const activeOrders = filteredOrders.filter((o) => o.productionStatus !== 'COMPLETED');
    const completedOrders = filteredOrders.filter((o) => o.productionStatus === 'COMPLETED');

    const orderBerjalanCount = activeOrders.length;
    const orderBerjalanPcs = activeOrders.reduce((s, o) => s + Number(o.totalQty || 0), 0);
    const orderWorkshopCount = activeOrders.filter((o) =>
      ['CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(o.productionStatus)
    ).length;
    const orderMenungguDpCount = activeOrders.filter((o) => o.productionStatus === 'WAITING_DP').length;

    const orderSelesaiCount = completedOrders.length;
    const orderSelesaiPcs = completedOrders.reduce((s, o) => s + Number(o.totalQty || 0), 0);
    const totalOrderCount = orderBerjalanCount + orderSelesaiCount;
    const totalOrderPcs = orderBerjalanPcs + orderSelesaiPcs;

    const invMap = new Map<
      string,
      { category: string; unit: string; qty: number; itemCount: number; valueRp: number; lowStockCount: number }
    >();
    let totalMaterialUnits = 0;
    let totalMaterialValueRp = 0;
    let lowStockMaterialCount = 0;

    inventoryItems.forEach((item) => {
      const qty = Number(item.remainingQty ?? item.stockQty ?? 0);
      const min = Number(item.minStock ?? 0);
      const unitCost = Number(item.unitCost ?? 0);
      const valueRp = qty * unitCost;
      const cat = item.category || 'Lainnya';
      const unit = item.unit || 'Unit';

      totalMaterialUnits += qty;
      totalMaterialValueRp += valueRp;
      if (qty <= min) lowStockMaterialCount += 1;

      const existing = invMap.get(cat);
      if (existing) {
        existing.qty += qty;
        existing.itemCount += 1;
        existing.valueRp += valueRp;
        if (qty <= min) existing.lowStockCount += 1;
      } else {
        invMap.set(cat, {
          category: cat,
          unit,
          qty,
          itemCount: 1,
          valueRp,
          lowStockCount: qty <= min ? 1 : 0,
        });
      }
    });

    const materialBreakdown = Array.from(invMap.values()).sort((a, b) => b.valueRp - a.valueRp);
    const totalMaterialItems = inventoryItems.length;

    const readyOrders = (orders || []).filter((o) =>
      ['WAITING_SHIPPING', 'WAITING_FINAL_PAYMENT'].includes(o.productionStatus)
    );
    const barangJadiSiapKirimPcs = readyOrders.reduce((s, o) => s + Number(o.totalQty || 0), 0);
    const readyValFromOrders = readyOrders.reduce((s, o) => s + Number(o.totalPrice || 0), 0);
    const barangJadiGudangPcs = 640;
    const warehouseReadyValueRp = 76_800_000;
    const barangJadiPcs = barangJadiSiapKirimPcs + barangJadiGudangPcs;
    const barangJadiValueRp = readyValFromOrders + warehouseReadyValueRp;

    return {
      orderBerjalanCount,
      orderBerjalanPcs,
      orderWorkshopCount,
      orderMenungguDpCount,
      orderSelesaiCount,
      orderSelesaiPcs,
      totalOrderCount,
      totalOrderPcs,
      totalMaterialItems,
      totalMaterialUnits,
      totalMaterialValueRp,
      lowStockMaterialCount,
      materialBreakdown,
      barangJadiPcs,
      barangJadiSiapKirimPcs,
      barangJadiGudangPcs,
      barangJadiValueRp,
    };
  }, [filteredOrders, orders, inventoryItems]);

  // Label Periode
  const periodLabel = useMemo(() => {
    const now = new Date();
    const currentMonthName = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthName = lastMonthDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const todayFormatted = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

    if (datePreset.startsWith('YEAR_')) {
      return `Tahun ${datePreset.replace('YEAR_', '')}`;
    }

    switch (datePreset) {
      case 'TODAY': return `Hari Ini (${todayFormatted})`;
      case 'THIS_MONTH': return currentMonthName;
      case 'LAST_MONTH': return lastMonthName;
      case 'THIS_YEAR': return `Tahun ${now.getFullYear()}`;
      case 'CUSTOM': return `${customStartDate} s/d ${customEndDate}`;
      case 'ALL': default: return 'Semua Waktu';
    }
  }, [datePreset, customStartDate, customEndDate]);

  // =========================================================================
  // KOMPONEN TAMPILAN NOMINAL ANGKA ESTETIK & SESUAI TEMA (PLUS JAKARTA SANS)
  // Proporsional, tidak terlalu besar & tidak terlalu tebal (Clean FinTech Style)
  // =========================================================================
  const MoneyDisplay = ({
    amount,
    size = 'lg',
    color = 'text-slate-900',
    prefixColor = 'text-slate-400',
    className = '',
  }: {
    amount: number;
    size?: '2xl' | 'xl' | 'lg' | 'md' | 'sm' | 'xs';
    color?: string;
    prefixColor?: string;
    className?: string;
  }) => {
    if (hideFinancials) {
      return (
        <span className={`inline-flex items-center font-bold tracking-widest text-slate-400 select-none ${className}`}>
          Rp ••••••••
        </span>
      );
    }
    const formatted = formatRupiah(amount || 0);
    // Bersihkan karakter non-breaking space (\u00A0) dari Intl.NumberFormat IDR
    const clean = formatted.replace(/\u00A0/g, ' ').trim();
    const match = clean.match(/^(Rp\.?)\s*(.*)$/i);
    const prefix = match ? match[1] : 'Rp';
    const number = match ? match[2] : clean.replace(/^Rp\.?\s*/i, '');

    const sizeStyles = {
      '2xl': {
        container: 'text-2xl sm:text-[28px] font-bold tracking-normal leading-tight',
        prefix: 'text-lg sm:text-xl font-bold mr-1.5',
      },
      'xl': {
        container: 'text-[22px] sm:text-2xl font-bold tracking-normal leading-tight',
        prefix: 'text-base sm:text-lg font-bold mr-1.5',
      },
      'lg': {
        container: 'text-[20px] sm:text-[22px] font-bold tracking-normal leading-tight',
        prefix: 'text-[16px] sm:text-[17px] font-bold mr-1.5',
      },
      'md': {
        container: 'text-sm sm:text-[15px] font-bold tracking-normal',
        prefix: 'text-xs sm:text-sm font-bold mr-1',
      },
      'sm': {
        container: 'text-[13px] font-bold tracking-normal',
        prefix: 'text-xs font-semibold mr-1',
      },
      'xs': {
        container: 'text-[12.5px] font-semibold tracking-normal',
        prefix: 'text-[11.5px] font-medium mr-0.5',
      },
    };

    const s = sizeStyles[size] || sizeStyles['lg'];

    return (
      <span className={`inline-flex items-baseline font-sans tracking-normal tabular-nums ${color} ${className}`}>
        <span className={`${s.prefix} ${prefixColor} select-none`}>{prefix}</span>
        <span className={`${s.container}`}>{number}</span>
      </span>
    );
  };

  // Ringkasan Horisontal Eksekutif: Target Omset & Action Radar Kritis
  const renderExecutiveRadarStrip = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
      {/* 1. TARGET OMSET BULANAN */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs mb-2">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <Target className="h-4 w-4 text-orange-600" />
            <span>Target Omset Bulan Ini</span>
          </div>
          <button
            onClick={() => {
              if (isEditingTarget) {
                const parsed = parseInt(tempTargetInput, 10);
                if (!isNaN(parsed) && parsed > 0) {
                  const updated = setCompanyMonthlyTarget(parsed);
                  setRevenueConfig(updated);
                }
                setIsEditingTarget(false);
              } else {
                setTempTargetInput(monthlyTargetGoal.toString());
                setIsEditingTarget(true);
              }
            }}
            className="text-xs text-orange-600 hover:text-orange-800 font-semibold underline cursor-pointer"
          >
            {isEditingTarget ? 'Simpan' : 'Edit Target'}
          </button>
        </div>

        {isEditingTarget ? (
          <div className="space-y-2 py-1">
            <input
              type="number"
              value={tempTargetInput}
              onChange={(e) => setTempTargetInput(e.target.value)}
              className="w-full rounded-xl border border-orange-500 bg-white px-3 py-2 text-sm text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              placeholder="Masukkan target omset..."
            />
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                {targetAchievementRate}%
              </span>
              <div className="text-right">
                <MoneyDisplay amount={periodOmzet} size="sm" color="text-slate-700" />
              </div>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-orange-600 transition-all duration-700"
                style={{ width: `${targetAchievementRate}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                Target: <MoneyDisplay amount={monthlyTargetGoal} size="xs" color="text-slate-600" />
              </span>
              <span className="flex items-center gap-1">
                Sisa: <MoneyDisplay amount={Math.max(0, monthlyTargetGoal - periodOmzet)} size="xs" color="text-amber-700" prefixColor="text-amber-500" />
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 2. ACTION RADAR KRITIS */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            Action Radar Kritis
          </span>
          <span className="rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold px-2.5 py-0.5 tabular-nums">
            {overdueOrUrgentOrders.length + readyToCollectOrders.length} Perhatian
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {/* Alert Deadline */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('ORDERS');
              setOrderStatusFilter('URGENT');
            }}
            className="p-3 rounded-xl bg-slate-50 hover:bg-rose-50/50 border border-slate-200 hover:border-rose-200 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-rose-500 shrink-0" />
              <span className="font-bold text-slate-900 group-hover:text-rose-700">
                <span className="tabular-nums font-bold text-rose-700 mr-1">{overdueOrUrgentOrders.length}</span> SPK Deadline
              </span>
            </div>
            <p className="text-[11px] text-slate-500 group-hover:text-rose-600 mt-1 line-clamp-1">
              Prioritas meja potong & jahit
            </p>
          </button>

          {/* Alert Pelunasan */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('ORDERS');
              setOrderStatusFilter('WAITING_PAYMENT');
            }}
            className="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-200 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-bold text-slate-900 group-hover:text-emerald-700">
                <span className="tabular-nums font-bold text-emerald-700 mr-1">{readyToCollectOrders.length}</span> Siap Tagih
              </span>
            </div>
            <p className="text-[11px] text-slate-500 group-hover:text-emerald-600 mt-1 line-clamp-1">
              Koleksi pelunasan via WhatsApp
            </p>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative space-y-4 animate-fade-in font-sans text-slate-800 selection:bg-orange-100 selection:text-orange-900">
      
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE HEADER (SINGLE-ROW RINGKASAN EKSEKUTIF OPERASIONAL)          */}
      {/* ========================================================================= */}
      <header className="pb-1 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
        {/* Kiri: Judul, Toggle Privat & Periode Aktif */}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-[22px] font-bold text-[#24130B] tracking-tight leading-snug">
              Ringkasan Eksekutif Operasional
            </h1>
            <button
              type="button"
              onClick={toggleHideFinancials}
              className="inline-flex items-center justify-center p-1 text-[#7A6A5E] hover:text-[#24130B] transition-colors cursor-pointer shrink-0"
              title={hideFinancials ? 'Tampilkan Angka Keuangan' : 'Sensor Angka Keuangan (Mode Privat)'}
              aria-label={hideFinancials ? 'Tampilkan Angka Keuangan' : 'Aktifkan Mode Privat'}
            >
              {hideFinancials ? (
                <EyeOff className="h-4.5 w-4.5 text-[#C7603E]" />
              ) : (
                <Eye className="h-4.5 w-4.5" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-[#7D6E63]">
            <span>
              Periode aktif: <span className="font-medium text-[#5A4A3F]">{periodLabel}</span>
            </span>
            {datePreset === 'THIS_MONTH' && filteredOrders.length === 0 && (orders || []).length > 0 && (
              <button
                type="button"
                onClick={() => setDatePreset(`YEAR_${currentYear}`)}
                className="inline-flex items-center gap-1 rounded-md bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
                title="Klik untuk melihat seluruh order tahun berjalan"
              >
                0 Order bulan ini &bull; Lihat {currentYear} ({(orders || []).length} SPK)
              </button>
            )}
          </div>
        </div>

        {/* Kanan: Dropdown Filter Periode (Kiri) + Grup Terpadu 3 Tombol Aksi (Kanan) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Custom Popover Dropdown Filter Periode */}
          <div ref={periodMenuRef} className="relative">
            <button
              type="button"
              onClick={togglePeriodMenu}
              aria-haspopup="listbox"
              aria-expanded={isPeriodMenuOpen}
              aria-label="Filter Periode Dashboard"
              className={`h-9 inline-flex items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shadow-2xs ${
                isPeriodMenuOpen
                  ? 'bg-[#FAF6F2] border-[#C7603E] text-[#24130B] ring-2 ring-[#C7603E]/15'
                  : 'bg-white hover:bg-[#FAF6F2] border-[#E8DFD5] text-[#2B1810]'
              }`}
            >
              <Calendar className="h-3.5 w-3.5 text-[#5C493D] shrink-0" />
              <span>
                {datePreset === 'TODAY'
                  ? 'Hari Ini'
                  : datePreset === 'THIS_MONTH'
                    ? 'Bulan Ini'
                    : datePreset === 'LAST_MONTH'
                      ? 'Bulan Lalu'
                      : datePreset === 'THIS_YEAR'
                        ? String(currentYear)
                        : datePreset.startsWith('YEAR_')
                          ? datePreset.replace('YEAR_', '')
                          : 'Semua'}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#7A6A5E] shrink-0 transition-transform duration-150 ${
                  isPeriodMenuOpen ? 'rotate-180 text-[#C7603E]' : ''
                }`}
              />
            </button>

            {isPeriodMenuOpen && (
              <div
                role="listbox"
                aria-label="Pilih Periode"
                className={`absolute ${
                  periodMenuAlign === 'right' ? 'right-0' : 'left-0'
                } mt-1.5 w-44 max-w-[calc(100vw-2rem)] rounded-xl bg-white border border-[#E8DFD5] shadow-[0_12px_32px_-8px_rgba(36,19,11,0.16)] p-1.5 z-50`}
              >
                {(
                  [
                    { id: 'TODAY' as DateFilterPreset, label: 'Hari Ini' },
                    { id: 'THIS_MONTH' as DateFilterPreset, label: 'Bulan Ini' },
                    { id: 'LAST_MONTH' as DateFilterPreset, label: 'Bulan Lalu' },
                    ...availableYears.map((yr) => ({
                      id: `YEAR_${yr}` as DateFilterPreset,
                      label: String(yr),
                    })),
                    { id: 'ALL' as DateFilterPreset, label: 'Semua' },
                  ]
                ).map((item) => {
                  const isSelected =
                    datePreset === item.id ||
                    (datePreset === 'THIS_YEAR' && item.id === `YEAR_${currentYear}`);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setDatePreset(item.id);
                        setIsPeriodMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FCEFE7] text-[#663300] font-bold'
                          : 'text-[#3D2A1F] hover:bg-[#FAF6F2] font-medium'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-[#C7603E] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3 Tombol Aksi Icon-Only Dijadikan Satu Grup */}
          <div className="inline-flex items-center rounded-xl bg-[#F9F5F0] border border-[#E8DFD5] divide-x divide-[#E8DFD5] overflow-hidden">
            {onOpenMasterData && (
              <button
                type="button"
                onClick={onOpenMasterData}
                className="h-9 w-9 inline-flex items-center justify-center text-[#5C493D] hover:text-[#2B1810] hover:bg-[#F1E9E0] transition-colors cursor-pointer"
                title="Master Data & HPP"
                aria-label="Master Data & HPP"
              >
                <Layers className="h-4 w-4 shrink-0" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsSigModalOpen(true)}
              className="h-9 w-9 inline-flex items-center justify-center text-[#5C493D] hover:text-[#2B1810] hover:bg-[#F1E9E0] transition-colors cursor-pointer"
              title="TTD Digital"
              aria-label="TTD Digital"
            >
              <PenTool className="h-4 w-4 shrink-0" />
            </button>

            {onOpenHppPricing && (
              <button
                type="button"
                onClick={onOpenHppPricing}
                className="h-9 w-9 inline-flex items-center justify-center text-[#5C493D] hover:text-[#2B1810] hover:bg-[#F1E9E0] transition-colors cursor-pointer"
                title="Kalkulator HPP & Komisi"
                aria-label="Kalkulator HPP & Komisi"
              >
                <Calculator className="h-4 w-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Notifikasi Approval Quotation Order Baru untuk Owner */}
      {['owner', 'admin'].includes(currentRole) && (
        <OwnerQuotationApprovalBanner
          onOpenQuotations={onNavigateTab ? () => onNavigateTab('mkt_quotation') : undefined}
        />
      )}

      {/* ========================================================================= */}
      {/* 2. 4 CLEAN UNIFIED KPI METRIC CARDS (CORPORATE ORANGE + SLATE)            */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        
        {/* CARD 1: NET PROFIT */}
        <div className="rounded-2xl bg-white border border-slate-200 border-t-[3px] border-t-emerald-500 p-5 shadow-2xs hover:shadow-xs transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-bold text-slate-700 flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-orange-50 text-orange-600 border border-orange-100">
                <Wallet className="h-4 w-4" />
              </div>
              Net Profit Riil
            </span>
            <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold px-2.5 py-0.5 tabular-nums">
              {netProfitMargin}% Margin
            </span>
          </div>
          <div className="mt-3.5">
            <div className="flex items-baseline">
              <MoneyDisplay
                amount={periodNetProfit}
                size="lg"
                color="text-slate-900"
                prefixColor="text-slate-800"
              />
            </div>
            <p className="text-[13px] text-slate-500 mt-2">
              Bersih setelah HPP Kain (50%) &amp; Operasional
            </p>
          </div>
        </div>

        {/* CARD 2: GROSS REVENUE */}
        <div className="rounded-2xl bg-white border border-slate-200 border-t-[3px] border-t-[#C7603E] p-5 shadow-2xs hover:shadow-xs transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-bold text-slate-700 flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-orange-50 text-orange-600 border border-orange-100">
                <TrendingUp className="h-4 w-4" />
              </div>
              Gross Revenue
            </span>
            <span className="rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-xs font-semibold px-2.5 py-0.5 tabular-nums">
              {filteredOrders.length} Order
            </span>
          </div>
          <div className="mt-3.5">
            <div className="flex items-baseline">
              <MoneyDisplay
                amount={periodOmzet}
                size="lg"
                color="text-slate-900"
                prefixColor="text-slate-800"
              />
            </div>
            <div className="flex items-center justify-between text-[13px] text-slate-500 mt-2">
              <span className="flex items-center gap-1">
                Target: <MoneyDisplay amount={monthlyTargetGoal} size="xs" color="text-slate-700" />
              </span>
              <span className="text-orange-700 font-semibold bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200 tabular-nums">
                {targetAchievementRate}%
              </span>
            </div>
          </div>
        </div>

        {/* CARD 3: REAL CASH COLLECTED / NET CASH */}
        <div className="rounded-2xl bg-white border border-slate-200 border-t-[3px] border-t-[#663300] p-5 shadow-2xs hover:shadow-xs transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-bold text-slate-700 flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-orange-50 text-orange-600 border border-orange-100">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              Kas Likuid Bersih
            </span>
            <span className="rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold px-2.5 py-0.5">
              Terverifikasi
            </span>
          </div>
          <div className="mt-3.5">
            <div className="flex items-baseline">
              <MoneyDisplay
                amount={bankAccountBalances.totalBalance}
                size="lg"
                color="text-slate-900"
                prefixColor="text-slate-800"
              />
            </div>
            <div className="space-y-1 text-[13px] text-slate-600 mt-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Kas Masuk:</span>
                <span className="font-bold text-emerald-600 font-sans tabular-nums">
                  {hideFinancials ? '••••' : `+${formatRupiah(bankAccountBalances.totalIncome)}`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Kas Keluar:</span>
                <span className="font-bold text-rose-600 font-sans tabular-nums">
                  {hideFinancials ? '••••' : `-${formatRupiah(bankAccountBalances.totalExpense)}`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 4: OUTSTANDING RECEIVABLES */}
        <div className="rounded-2xl bg-white border border-slate-200 border-t-[3px] border-t-amber-500 p-5 shadow-2xs hover:shadow-xs transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-bold text-slate-700 flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-orange-50 text-orange-600 border border-orange-100">
                <Receipt className="h-4 w-4" />
              </div>
              Piutang Konsumen
            </span>
            <span className="rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold px-2.5 py-0.5 tabular-nums">
              {readyToCollectOrders.length} Siap Tagih
            </span>
          </div>
          <div className="mt-3.5">
            <div className="flex items-baseline">
              <MoneyDisplay
                amount={totalPiutangAmount}
                size="lg"
                color="text-slate-900"
                prefixColor="text-slate-800"
              />
            </div>
            <p className="text-[13px] text-slate-500 mt-2">
              DP belum lunas &amp; tagihan order siap kirim
            </p>
          </div>
        </div>

        {/* CARD 5: TOTAL ORDER BERJALAN (SELARAS DASHBOARD 2) */}
        <div className="rounded-2xl bg-white border border-slate-200 border-t-[3px] border-t-[#C7603E] p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-bold text-slate-700 flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-orange-50 text-orange-600 border border-orange-100">
                <ClipboardList className="h-4 w-4" />
              </div>
              Total Order Berjalan
            </span>
            <span className="rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold px-2.5 py-0.5 whitespace-nowrap">
              Berjalan
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tabular-nums">
                {hideFinancials ? '••' : formatNumberID(operationalCards.orderBerjalanCount)}
              </span>
              <span className="text-xs font-semibold text-slate-600">SPK aktif</span>
            </div>
            <div className="text-[13px] font-semibold text-[#663300] tabular-nums mt-1">
              {hideFinancials ? '•••• pcs' : `${formatNumberID(operationalCards.orderBerjalanPcs)} pcs`} sedang diproses
            </div>
          </div>
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              Workshop:{' '}
              <strong className="text-slate-900 tabular-nums">
                {hideFinancials ? '•• SPK' : `${formatNumberID(operationalCards.orderWorkshopCount)} SPK`}
              </strong>
            </span>
            <span>
              Menunggu DP:{' '}
              <strong className="text-slate-900 tabular-nums">
                {hideFinancials ? '••' : formatNumberID(operationalCards.orderMenungguDpCount)}
              </strong>
            </span>
          </div>
        </div>

        {/* CARD 6: TOTAL ORDER SELESAI (SELARAS DASHBOARD 2) */}
        <div className="rounded-2xl bg-white border border-slate-200 border-t-[3px] border-t-emerald-500 p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-bold text-slate-700 flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              Total Order Selesai
            </span>
            <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold px-2.5 py-0.5 whitespace-nowrap">
              Selesai
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tabular-nums">
                {hideFinancials ? '••' : formatNumberID(operationalCards.orderSelesaiCount)}
              </span>
              <span className="text-xs font-semibold text-slate-600">SPK selesai</span>
            </div>
            <div className="text-[13px] font-semibold text-emerald-700 tabular-nums mt-1">
              {hideFinancials ? '•••• pcs' : `${formatNumberID(operationalCards.orderSelesaiPcs)} pcs`} tuntas dikirim
            </div>
          </div>
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              Total Periode:{' '}
              <strong className="text-slate-900 tabular-nums">
                {hideFinancials ? '•• SPK' : `${formatNumberID(operationalCards.totalOrderCount)} SPK`}
              </strong>
            </span>
            <span className="font-medium text-slate-700 tabular-nums">
              {hideFinancials ? '•••• pcs' : `${formatNumberID(operationalCards.totalOrderPcs)} pcs`}
            </span>
          </div>
        </div>

        {/* CARD 7: TOTAL STOK MATERIAL (SELARAS DASHBOARD 2) */}
        <div className="rounded-2xl bg-white border border-slate-200 border-t-[3px] border-t-[#663300] p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-bold text-slate-700 flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-orange-50 text-[#663300] border border-orange-100">
                <Boxes className="h-4 w-4" />
              </div>
              Total Stok Material
            </span>
            {operationalCards.lowStockMaterialCount > 0 && (
              <span className="rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold px-2.5 py-0.5 whitespace-nowrap tabular-nums">
                {hideFinancials ? '•• menipis' : `${formatNumberID(operationalCards.lowStockMaterialCount)} menipis`}
              </span>
            )}
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tabular-nums">
                {hideFinancials ? '••••' : formatNumberID(operationalCards.totalMaterialUnits)}
              </span>
              <span className="text-xs font-semibold text-slate-600">unit fisik</span>
            </div>
            <div className="text-[13px] font-semibold text-slate-800 tabular-nums whitespace-nowrap mt-1">
              {hideFinancials ? 'Rp ••••••••' : formatRpFull(operationalCards.totalMaterialValueRp)}
            </div>
          </div>
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              {hideFinancials
                ? '•• SKU · • kategori'
                : `${formatNumberID(operationalCards.totalMaterialItems)} SKU · ${operationalCards.materialBreakdown.length} kategori`}
            </span>
            {operationalCards.materialBreakdown.length > 0 && (
              <button
                type="button"
                onClick={() => setShowMaterialBreakdown((prev) => !prev)}
                className="font-semibold text-[#C7603E] hover:text-[#AA4E30] cursor-pointer whitespace-nowrap"
              >
                {showMaterialBreakdown ? 'Tutup' : 'Rincian'}
              </button>
            )}
          </div>
        </div>

        {/* CARD 8: TOTAL BARANG JADI (SELARAS DASHBOARD 2) */}
        <div className="rounded-2xl bg-white border border-slate-200 border-t-[3px] border-t-slate-500 p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-bold text-slate-700 flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
                <PackageCheck className="h-4 w-4" />
              </div>
              Total Barang Jadi
            </span>
            <span className="rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold px-2.5 py-0.5 whitespace-nowrap">
              Gudang &amp; Kirim
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tabular-nums">
                {hideFinancials ? '••••' : formatNumberID(operationalCards.barangJadiPcs)}
              </span>
              <span className="text-xs font-semibold text-slate-600">pcs</span>
            </div>
            <div className="text-[13px] font-semibold text-slate-800 tabular-nums whitespace-nowrap mt-1">
              {hideFinancials ? 'Rp ••••••••' : formatRpFull(operationalCards.barangJadiValueRp)}
            </div>
          </div>
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              Siap Kirim:{' '}
              <strong className="text-slate-900 tabular-nums">
                {hideFinancials ? '•••• pcs' : `${formatNumberID(operationalCards.barangJadiSiapKirimPcs)} pcs`}
              </strong>
            </span>
            <span>
              Gudang:{' '}
              <strong className="text-slate-900 tabular-nums">
                {hideFinancials ? '••• pcs' : `${formatNumberID(operationalCards.barangJadiGudangPcs)} pcs`}
              </strong>
            </span>
          </div>
        </div>

      </div>

      {/* RINCIAN KATEGORI STOK MATERIAL INLINE (BILA DIBUKA DARI CARD STOK MATERIAL) */}
      {showMaterialBreakdown && operationalCards.materialBreakdown.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Rincian Stok Material per Kategori
            </h3>
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              Total Nilai: {hideFinancials ? 'Rp ••••••••' : formatRpFull(operationalCards.totalMaterialValueRp)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-2.5">Kategori Material</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Jumlah SKU</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Stok Fisik</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Stok Menipis</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Nilai Persediaan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {operationalCards.materialBreakdown.map((m) => (
                  <tr key={m.category} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{m.category}</td>
                    <td className="px-4 py-2.5 text-right text-slate-700 tabular-nums whitespace-nowrap">
                      {hideFinancials ? '•• item' : `${formatNumberID(m.itemCount)} item`}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {hideFinancials ? `•••• ${m.unit}` : `${formatNumberID(m.qty)} ${m.unit}`}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">
                      {m.lowStockCount > 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          {hideFinancials ? '•• item' : `${formatNumberID(m.lowStockCount)} item`}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">{hideFinancials ? '•• item' : '0 item'}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {hideFinancials ? 'Rp ••••••••' : formatRpFull(m.valueRp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2.4 GRAFIK KINERJA PENJUALAN, PENGELUARAN & MARGIN BULANAN (JAN - DES)     */}
      {/* ========================================================================= */}
      <AnnualPerformanceGradientChart
        orders={orders}
        transactions={transactions}
        hideFinancials={hideFinancials}
      />

      {/* ========================================================================= */}
      {/* 2.5 RADAR ANTREAN WORKSHOP (BOTTLENECK HEATMAP) - DI BAWAH KARTU METRIK   */}
      {/* ========================================================================= */}
      <ProductionBottleneckRadar
        orders={orders}
        onSelectStage={onSelectStage}
      />

      {/* ========================================================================= */}
      {/* 3. WORKSHOP PRODUCTION PIPELINE (7-STATION RELAY - CLEAN SECTION STYLE)   */}
      {/* ========================================================================= */}
      <section className="space-y-4 pt-2">
        {/* Header Clean (Selaras Grafik Kinerja Tahunan & Radar Antrean Workshop) */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
              <span>Workshop Relay Pipeline</span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700">
                7 Divisi Produksi
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Klik divisi untuk menyaring SPK yang sedang diproses di stasiun kerja tersebut.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
            <span className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-slate-600 font-medium tabular-nums shadow-2xs">
              SPK Aktif: <strong className="text-slate-900 font-bold">{activeRunningOrders.length}</strong>
            </span>
            {divisionFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setDivisionFilter('ALL')}
                className="px-3 py-1 rounded-xl bg-[#FCEFE7] hover:bg-[#F9E2D0] text-[#883D24] border border-[#F2C9B6] text-xs font-semibold cursor-pointer transition-colors"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>

        {/* 7 Stasiun Pipeline Desain Bersih & Elegan */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { key: 'MARKETING' as const, num: '01', name: 'Marketing', sub: 'Order & DP', count: divisionCounts.marketing, icon: Phone },
            { key: 'DESAIN' as const, num: '02', name: 'Desain', sub: 'Mockup & ACC', count: divisionCounts.desain, icon: Palette },
            { key: 'PURCHASING' as const, num: '03', name: 'Purchasing', sub: 'Kain & Bahan', count: divisionCounts.purchasing, icon: Layers },
            { key: 'CUTTING' as const, num: '04', name: 'Cutting', sub: 'Meja Potong', count: divisionCounts.cutting, icon: Scissors },
            { key: 'APPLICATION' as const, num: '05', name: 'Sablon/DTF', sub: 'Print & Bordir', count: divisionCounts.application, icon: Sparkles },
            { key: 'SEWING' as const, num: '06', name: 'Jahit', sub: 'Assembling', count: divisionCounts.sewing, icon: Shirt },
            { key: 'QC_SHIPPING' as const, num: '07', name: 'QC & Kirim', sub: 'Finishing/Resi', count: divisionCounts.qcShipping, icon: Truck },
          ].map((st) => {
            const Icon = st.icon;
            const isSelected = divisionFilter === st.key;
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => setDivisionFilter(isSelected ? 'ALL' : st.key)}
                className={`p-3.5 rounded-2xl border text-left transition-all duration-150 cursor-pointer shadow-2xs group relative overflow-hidden ${
                  isSelected
                    ? 'bg-orange-50/70 border-orange-600 ring-2 ring-orange-200/80'
                    : 'bg-white border-slate-200 hover:border-orange-200 hover:shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-slate-400 font-mono">{st.num}</span>
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                    isSelected
                      ? 'bg-orange-100 text-orange-800 border border-orange-200'
                      : st.count > 0
                      ? 'bg-slate-100 text-slate-700 border border-slate-200'
                      : 'bg-slate-50 text-slate-400'
                  }`}>
                    {st.count} SPK
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <div className={`p-1 rounded-lg transition-colors ${
                    isSelected ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600 group-hover:text-orange-700 group-hover:bg-orange-50'
                  }`}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-900 truncate">{st.name}</span>
                </div>
                <p className="text-[10px] text-slate-500 truncate mt-1">{st.sub}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3.5 COMPACT RADAR & TARGET STRIP (HORIZONTAL 2-COLUMN)                    */}
      {/* ========================================================================= */}
      {renderExecutiveRadarStrip()}

      {/* ========================================================================= */}
      {/* 4. SEGMENTED TAB NAVIGATION (ALHIJAZ TERRACOTTA STANDARDIZED)             */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center bg-slate-100 border border-slate-200 p-1 rounded-xl gap-1 overflow-x-auto max-w-full scrollbar-none text-xs">
          <button
            onClick={() => setActiveTab('ORDERS')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'ORDERS'
                ? 'bg-orange-600 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span>SPK &amp; Pesanan</span>
            <span className={`text-[11px] px-2 py-0.2 rounded-full font-bold tabular-nums ${
              activeTab === 'ORDERS' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
            }`}>
              {displayOrders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('FINANCE')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'FINANCE'
                ? 'bg-orange-600 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Arus Kas &amp; Margin</span>
          </button>

          <button
            onClick={() => setActiveTab('SALES')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'SALES'
                ? 'bg-orange-600 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Ranking Sales</span>
          </button>

          <button
            onClick={() => setActiveTab('COMMISSION')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'COMMISSION'
                ? 'bg-orange-600 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <DollarSign className="h-3.5 w-3.5" />
            <span>Komisi Sales</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
              activeTab === 'COMMISSION' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
            }`}>
              Realtime
            </span>
          </button>

          <button
            onClick={() => setActiveTab('VOUCHERS')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'VOUCHERS'
                ? 'bg-orange-600 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Engine Promo</span>
          </button>
        </div>

        {/* Tombol Buat SPK Cepat */}
        <button
          onClick={onOpenNewOrder}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 text-xs font-semibold transition-all shadow-xs cursor-pointer active:scale-95"
        >
          <FileText className="h-3.5 w-3.5" />
          <span>+ Buat SPK Baru</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 5. TABS KONTEN                                                            */}
      {/* ========================================================================= */}
      {activeTab === 'COMMISSION' ? (
        <div className="space-y-6">
          {/* TAB: ESTIMASI & REKAP KOMISI SALES (FULL WIDTH) */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-5 shadow-2xs">
            {/* Header Block Dark Espresso */}
            <div className="relative overflow-hidden rounded-xl bg-[#2A1810] text-white p-4 sm:p-5 border border-[#3E2418] shadow-2xs">
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 text-orange-300 shadow-inner">
                    <DollarSign className="h-5 w-5 text-orange-300" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-white">
                        Pusat Komando Komisi & Insentif Tim Sales
                      </h3>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/10 text-orange-200 border border-white/15">
                        HPP Formula Realtime
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Transparansi kalkulasi komisi marketing per pesanan SPK berdasarkan margin profit riil (2.0% - 3.0%) dan status pelunasan pembayaran.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs shrink-0">
                  <span className="text-xs text-slate-200 bg-white/10 px-3.5 py-1.5 rounded-full border border-white/15 font-semibold tabular-nums flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-300" />
                    <span>Periode:</span>
                    <b className="text-white font-sans font-semibold">
                      {commissionMonth === 0 ? 'Semua Bulan' : MONTH_NAMES[commissionMonth - 1]} {commissionYear}
                    </b>
                  </span>
                </div>
              </div>
            </div>

            {/* Bilah Input Filter Komisi */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 shadow-2xs space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-orange-600" />
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Filter Rekapitulasi Komisi
                  </span>
                  <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full border border-slate-200 tabular-nums">
                    {commissionAnalysis.list.length} SPK Ditemukan
                  </span>
                </div>
                {(commissionMonth !== 0 || commissionYear !== 2026 || commissionSalesFilter !== 'ALL' || commissionSearch) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCommissionMonth(0);
                      setCommissionYear(2026);
                      setCommissionSalesFilter('ALL');
                      setCommissionSearch('');
                    }}
                    className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset Semua Filter</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {/* Filter Bulan */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Filter Bulan:</label>
                  <div className="relative">
                    <Calendar className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
                    <select
                      value={commissionMonth}
                      onChange={(e) => setCommissionMonth(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-semibold text-slate-800 focus:border-orange-600 focus:outline-none transition-colors"
                    >
                      <option value={0}>Semua Bulan (Akumulasi)</option>
                      {MONTH_NAMES.map((m, idx) => (
                        <option key={idx + 1} value={idx + 1}>
                          Bulan {idx + 1} - {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Filter Tahun */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Filter Tahun:</label>
                  <div className="relative">
                    <Calendar className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
                    <select
                      value={commissionYear}
                      onChange={(e) => setCommissionYear(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-semibold text-slate-800 focus:border-orange-600 focus:outline-none transition-colors"
                    >
                      <option value={2027}>Tahun 2027</option>
                      <option value={2026}>Tahun 2026</option>
                      <option value={2025}>Tahun 2025</option>
                      <option value={2024}>Tahun 2024</option>
                    </select>
                  </div>
                </div>

                {/* Filter Sales Person */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Personel Sales:</label>
                  <div className="relative">
                    <Users className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
                    <select
                      value={commissionSalesFilter}
                      onChange={(e) => setCommissionSalesFilter(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-semibold text-slate-800 focus:border-orange-600 focus:outline-none transition-colors"
                    >
                      <option value="ALL">Semua Tim Sales</option>
                      {salesTeamList.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Search SPK / Konsumen */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Cari SPK / Klien:</label>
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      value={commissionSearch}
                      onChange={(e) => setCommissionSearch(e.target.value)}
                      placeholder="No. SPK, konsumen, produk..."
                      className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-8 py-2 text-xs text-slate-800 focus:border-orange-600 focus:outline-none transition-colors"
                    />
                    {commissionSearch && (
                      <button
                        type="button"
                        onClick={() => setCommissionSearch('')}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Kartu KPI Komisi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Estimasi Komisi */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Total Estimasi Komisi
                  </span>
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-700 shadow-2xs">
                    <DollarSign className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2 font-sans tabular-nums tracking-tight">
                  {hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.totalCommission)}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mt-1.5">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Dari <b>{commissionAnalysis.totalOrders}</b> Pesanan SPK</span>
                </div>
              </div>

              {/* Komisi Siap Cair (LUNAS) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Komisi Siap Cair
                  </span>
                  <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 shadow-2xs">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-emerald-700 mt-2 font-sans tabular-nums tracking-tight">
                  {hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.readyToPayCommission)}
                </h3>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                    Lunas 100%
                  </span>
                  <span className="text-xs text-slate-500 font-medium truncate">
                    Siap dicairkan / slip gaji
                  </span>
                </div>
              </div>

              {/* Komisi Pending (DP / Produksi) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Pending Pelunasan
                  </span>
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-700 shadow-2xs">
                    <Clock className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2 font-sans tabular-nums tracking-tight">
                  {hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.pendingCommission)}
                </h3>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-semibold">
                    Menunggu Lunas
                  </span>
                  <span className="text-xs text-slate-500 font-medium truncate">
                    Dalam workshop / tagihan
                  </span>
                </div>
              </div>

              {/* Total Omzet Basis Komisi */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Basis Omzet Terhitung
                  </span>
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-700 shadow-2xs">
                    <Receipt className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2 font-sans tabular-nums tracking-tight">
                  {hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.totalRevenue)}
                </h3>
                <div className="text-xs text-slate-500 font-medium mt-1.5 truncate">
                  Nilai omzet dasar komisi 2% - 3%
                </div>
              </div>
            </div>

            {/* Kotak Info Skema Komisi AL HIJAZ */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                  <HelpCircle className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-900 block">
                    Standar Skema Komisi Resmi AL HIJAZ GARMENT
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Dihitung otomatis dari Nilai Omzet SPK berdasarkan margin profit riil HPP.
                  </span>
                </div>
              </div>

              {/* 4 Mini Tier Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs shadow-2xs">
                  <span className="text-[10px] text-slate-500 font-medium">Margin &ge; 30%:</span>
                  <span className="font-bold font-sans tabular-nums text-slate-900">3.0%</span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs shadow-2xs">
                  <span className="text-[10px] text-slate-500 font-medium">Margin 25-29%:</span>
                  <span className="font-bold font-sans tabular-nums text-slate-900">2.5%</span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs shadow-2xs">
                  <span className="text-[10px] text-slate-500 font-medium">Margin 20-24%:</span>
                  <span className="font-bold font-sans tabular-nums text-slate-900">2.0%</span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs shadow-2xs">
                  <span className="text-[10px] text-slate-500 font-medium">&lt; 20%:</span>
                  <span className="font-bold font-sans tabular-nums text-slate-900">0.0%</span>
                </div>
              </div>
            </div>

            {/* Tabel Rincian Komisi per SPK */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-orange-600" />
                    <span>Rincian Komisi per Pesanan SPK ({commissionAnalysis.list.length} Pesanan)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Kalkulasi komisi langsung terhubung dengan database pesanan dan HPP riil produksi.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200">
                    Siap Cair: <b className="text-emerald-700 font-sans font-bold tabular-nums">{hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.readyToPayCommission)}</b>
                  </span>
                  <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200">
                    Pending: <b className="text-slate-800 font-sans font-bold tabular-nums">{hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.pendingCommission)}</b>
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto overflow-y-auto max-h-[560px] rounded-xl border border-slate-200 bg-white shadow-2xs scrollbar-thin">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-20 shadow-xs">
                    <tr className="sticky top-0 z-20 bg-[#2A1810] text-slate-100 border-b border-[#3E2418] text-[11px] uppercase tracking-wider font-bold shadow-xs">
                      <th className="py-3.5 px-4 min-w-[130px] text-slate-100 font-bold">SPK & Tanggal</th>
                      <th className="py-3.5 px-4 min-w-[150px] text-slate-100 font-bold">Sales Person</th>
                      <th className="py-3.5 px-4 min-w-[160px] text-slate-100 font-bold">Pelanggan / Instansi</th>
                      <th className="py-3.5 px-4 min-w-[160px] text-slate-100 font-bold">Produk & Qty</th>
                      <th className="py-3.5 px-4 min-w-[130px] text-right text-slate-100 font-bold">Nilai Omzet</th>
                      <th className="py-3.5 px-4 min-w-[120px] text-right text-slate-100 font-bold">HPP Riil</th>
                      <th className="py-3.5 px-4 min-w-[95px] text-center text-slate-100 font-bold">Margin</th>
                      <th className="py-3.5 px-4 min-w-[85px] text-center text-slate-100 font-bold">Rate</th>
                      <th className="py-3.5 px-4 min-w-[135px] text-right text-slate-100 font-bold">Nilai Komisi</th>
                      <th className="py-3.5 px-4 min-w-[145px] text-center text-slate-100 font-bold">Status Pencairan</th>
                      <th className="py-3.5 px-4 min-w-[95px] text-center text-slate-100 font-bold">Aksi Dokumen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {commissionAnalysis.list.map((item) => (
                      <tr key={item.orderId} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-slate-900">{item.spkNumber}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{item.orderDate}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 block">{item.salesPerson}</span>
                          <span className="text-[10px] text-slate-400">Closing Agent</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800">{item.customerName}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-slate-800 font-medium">{item.productType}</div>
                          <div className="text-[10px] text-slate-500 font-bold mt-0.5">
                            <span className="px-1.5 py-0.2 rounded-md bg-slate-100 text-slate-700">{item.totalQty} Pcs</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-sans font-semibold text-slate-900 tabular-nums">
                          {hideFinancials ? 'Rp ••••••••' : formatRupiah(item.totalRevenue)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-sans text-slate-600 tabular-nums">
                          {hideFinancials ? 'Rp ••••••••' : formatRupiah(item.estimatedHpp)}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`font-sans font-semibold px-2.5 py-1 rounded-full text-[11px] border tabular-nums ${
                            item.marginPercent >= 30 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                            item.marginPercent >= 20 ? 'bg-slate-100 text-slate-700 border-slate-200' :
                            'bg-rose-50 text-rose-700 border-rose-200'
                          }`}>
                            {item.marginPercent}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="font-bold px-2 py-0.5 rounded-lg text-[11px] bg-slate-100 text-slate-800 border border-slate-200 tabular-nums">
                            {item.commissionPercent}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-sans font-bold text-emerald-700 text-right text-sm tabular-nums">
                          {hideFinancials ? 'Rp ••••••••' : formatRupiah(item.commissionAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {item.payoutStatus === 'READY' ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Siap Cair (Lunas)</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 shadow-2xs">
                              <Clock className="h-3.5 w-3.5 text-amber-600" />
                              <span>Pending Pelunasan</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewSpk(item.order)}
                              className="p-1.5 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-600 hover:text-orange-700 border border-slate-200 transition-all cursor-pointer"
                              title="Lihat Dokumen Lembar SPK"
                            >
                              <FileText className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onViewInvoice(item.order)}
                              className="p-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border border-slate-200 transition-all cursor-pointer"
                              title="Lihat Invoice Tagihan"
                            >
                              <Receipt className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {commissionAnalysis.list.length === 0 && (
                      <tr>
                        <td colSpan={11} className="p-10 text-center text-slate-400">
                          Tidak ada data komisi pesanan yang sesuai dengan filter periode atau kata kunci ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="w-full space-y-4">

          {/* ------------------------------------------------------------------- */}
          {/* TAB 1: SPK & PESANAN AKTIF                                          */}
          {/* ------------------------------------------------------------------- */}
          {activeTab === 'ORDERS' && (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3.5 shadow-2xs">
              
              {/* Header Block Dark Espresso */}
              <div className="relative overflow-hidden rounded-xl bg-[#2A1810] text-white p-3.5 sm:p-4 border border-[#3E2418] shadow-2xs">
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-white/10 border border-white/15 text-orange-300 shadow-inner">
                      <Package className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                          Monitoring SPK &amp; Pesanan Produksi
                        </h3>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-orange-200 border border-white/15">
                          Live Tracking
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Daftar seluruh surat perintah kerja, progres divisi, status tagihan, dan aksi cepat dokumen.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-200 bg-white/10 px-3 py-1 rounded-full border border-white/15 font-semibold tabular-nums">
                      Total: <b className="text-white font-bold">{displayOrders.length}</b> SPK
                    </span>
                  </div>
                </div>
              </div>

              {/* Search & Filter Pills */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Cari SPK, nama pelanggan, kain, nomor HP..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-orange-600 focus:outline-none transition-colors"
                  />
                  {orderSearch && (
                    <button
                      onClick={() => setOrderSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Sub-Filters Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 sm:pb-0">
                  <button
                    onClick={() => setOrderStatusFilter('ALL')}
                    className={`px-3 py-1.5 rounded-lg font-semibold text-xs whitespace-nowrap transition-all cursor-pointer ${
                      orderStatusFilter === 'ALL'
                        ? 'bg-orange-600 text-white shadow-xs font-semibold'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Semua ({orders.length})
                  </button>
                  <button
                    onClick={() => setOrderStatusFilter('URGENT')}
                    className={`px-3 py-1.5 rounded-lg font-semibold text-xs whitespace-nowrap transition-all cursor-pointer ${
                      orderStatusFilter === 'URGENT'
                        ? 'bg-rose-50 text-rose-700 border border-rose-300 font-semibold'
                        : 'text-rose-600 hover:bg-rose-50/50'
                    }`}
                  >
                    Mendesak ({overdueOrUrgentOrders.length})
                  </button>
                  <button
                    onClick={() => setOrderStatusFilter('PRODUCTION')}
                    className={`px-3 py-1.5 rounded-lg font-semibold text-xs whitespace-nowrap transition-all cursor-pointer ${
                      orderStatusFilter === 'PRODUCTION'
                        ? 'bg-orange-50 text-orange-700 border border-orange-300 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Di Workshop
                  </button>
                  <button
                    onClick={() => setOrderStatusFilter('WAITING_PAYMENT')}
                    className={`px-3 py-1.5 rounded-lg font-semibold text-xs whitespace-nowrap transition-all cursor-pointer ${
                      orderStatusFilter === 'WAITING_PAYMENT'
                        ? 'bg-[#2A1810] text-white shadow-xs font-semibold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Tagihan ({readyToCollectOrders.length})
                  </button>
                </div>
              </div>

              {/* TABEL DATA DENGAN STICKY HEADER (TETAP KELIHATAN SAAT DISCROLL) */}
              <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200/90 bg-white shadow-xs relative scrollbar-thin">
                <table className="w-full min-w-[1240px] text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-20 shadow-xs">
                    <tr className="sticky top-0 z-20 bg-[#2A1810] text-white border-b border-[#3E2418] text-[11px] uppercase tracking-wider font-bold shadow-xs">
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold w-[185px] min-w-[185px]">No. SPK & Pelanggan</th>
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold w-[210px] min-w-[210px]">Spesifikasi Pakaian</th>
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold w-[170px] min-w-[170px]">Stasiun Divisi</th>
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold w-[160px] min-w-[160px]">Total Nilai & Status Kas</th>
                      {isOwner && (
                        <>
                          <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold w-[145px] min-w-[145px]">HPP & Biaya Riil</th>
                          <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold w-[130px] min-w-[130px]">Margin Keuntungan</th>
                          <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold w-[140px] min-w-[140px]">Komisi Sales</th>
                        </>
                      )}
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-center text-slate-100 font-bold w-[125px] min-w-[125px]">Deadline</th>
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-right text-slate-100 font-bold w-[175px] min-w-[175px]">Aksi Dokumen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayOrders.length === 0 ? (
                      <tr>
                        <td colSpan={isOwner ? 9 : 6} className="py-12 text-center text-slate-400">
                          <Package className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                          <p className="text-xs font-semibold">Tidak ada data pesanan yang sesuai kriteria filter.</p>
                        </td>
                      </tr>
                    ) : (
                      paginatedDisplayOrders.map((ord) => {
                        const isOverdue = ord.deadline <= TODAY_STR && ord.productionStatus !== 'COMPLETED';
                        const isWaitDp = ord.productionStatus === 'WAITING_DP' || ord.paymentStatus === 'UNPAID';
                        const isReadyFinal = ord.productionStatus === 'WAITING_FINAL_PAYMENT' || (ord.productionStatus === 'QC_PACKING' && ord.paymentStatus === 'DP_PAID');

                        // Kalkulasi Metrik Finansial untuk Hak Akses Owner (RBAC) dengan Engine Sinkronisasi Terpadu
                        const realizedExpenses = (transactions || [])
                          .filter((tx) => tx.type === 'EXPENSE' && (tx.orderId === ord.id || (ord.spkNumber && tx.spkNumber === ord.spkNumber)))
                          .reduce((acc, tx) => acc + (Number(tx.amount) || 0), 0);

                        const hppRes = resolveOrderHppAndMargin(ord, transactions, hppConfigs);
                        const effectiveHpp = realizedExpenses > 0 ? realizedExpenses : hppRes.effectiveHpp;
                        const estimatedHppTotal = hppRes.effectiveHpp;

                        const netProfitTotal = (ord.totalPrice || 0) - effectiveHpp;
                        const marginPercent = (ord.totalPrice || 0) > 0 
                          ? Math.round((netProfitTotal / (ord.totalPrice || 0)) * 1000) / 10 
                          : 0;
                        const { commissionPercent } = calculateMarginAndCommission(ord.totalPrice || 0, effectiveHpp);
                        const commissionAmount = Math.round(((ord.totalPrice || 0) * commissionPercent) / 100);

                        return (
                          <tr key={ord.id} className="hover:bg-slate-50/70 transition-colors">
                            {/* No. SPK & Pelanggan */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold font-mono text-[11px] text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded-lg border border-orange-200/80 tracking-wide">
                                  {ord.spkNumber || ord.id}
                                </span>
                                {isOverdue && (
                                  <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" title="Deadline!" />
                                )}
                              </div>
                              <span className="text-xs font-bold text-slate-900 block truncate max-w-[170px] mt-1">
                                {ord.customerName}
                              </span>
                              {ord.customerPhone && (
                                <span className="text-[10px] text-slate-400 block font-mono">
                                  {ord.customerPhone}
                                </span>
                              )}
                            </td>

                            {/* Spesifikasi Pakaian */}
                            <td className="py-3.5 px-4">
                              <span className="font-bold text-slate-900 block truncate max-w-[190px]">
                                {ord.productType}
                              </span>
                              <div className="text-[11px] text-slate-600 mt-0.5 flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-orange-700 tabular-nums bg-orange-50 px-1.5 py-0.2 rounded border border-orange-100">
                                  {ord.totalQty} pcs
                                </span>
                                {ord.fabricType && (
                                  <span className="text-slate-500 truncate max-w-[140px]" title={ord.fabricType}>
                                    • {ord.fabricType}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Stasiun Divisi */}
                            <td className="py-3.5 px-4">
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 border border-slate-200 text-slate-700">
                                {ord.productionStatus.replace(/_/g, ' ')}
                              </span>
                              {(() => {
                                const isPastDesign = [
                                  'WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 
                                  'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'
                                ].includes(ord.productionStatus);
                                const isAcc = Boolean(ord.isCustomerAcc || ord.spkApprovalStatus === 'APPROVED' || ord.spkApprovedAt || isPastDesign);
                                const isRev = ord.designStatus === 'REVISION' || ord.spkApprovalStatus === 'REVISION_REQUESTED';
                                let notice = ord.currentDepartmentNotice;
                                if (isAcc && !isRev && notice && /menunggu.*acc|belum.*acc|konfirmasi acc|siap dikirimkan.*acc|terkunci.*acc/i.test(notice)) {
                                  notice = '✅ SPK & Desain telah di-ACC resmi';
                                }
                                return notice ? (
                                  <p className="text-[10px] text-slate-500 truncate max-w-[140px] mt-0.5" title={notice}>
                                    {notice}
                                  </p>
                                ) : null;
                              })()}
                            </td>

                            {/* Total Nilai & Status Kas */}
                            <td className="py-3.5 px-4">
                              <div>
                                <MoneyDisplay
                                  amount={ord.totalPrice || 0}
                                  size="md"
                                  color="text-slate-900"
                                />
                              </div>
                              <div className="mt-1">
                                {isWaitDp && (
                                  <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.2 rounded-full border border-rose-200">
                                    Tunggu DP
                                  </span>
                                )}
                                {isReadyFinal && (
                                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.2 rounded-full border border-amber-200 animate-pulse">
                                    Siap Tagih
                                  </span>
                                )}
                                {ord.paymentStatus === 'PAID' && (
                                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.2 rounded-full border border-emerald-200">
                                    Lunas 100%
                                  </span>
                                )}
                                {ord.paymentStatus === 'DP_PAID' && !isReadyFinal && (
                                  <span className="text-[10px] font-bold text-orange-700 bg-orange-50 px-2 py-0.2 rounded-full border border-orange-200">
                                    DP 50%
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Metrik Finansial Khusus Hak Akses Role Owner (RBAC) */}
                            {isOwner && (
                              <>
                                {/* HPP & Biaya Riil */}
                                <td className="py-3.5 px-4">
                                  <div className="font-sans font-bold text-slate-900 text-xs tabular-nums">
                                    {hideFinancials ? (
                                      <span className="font-bold tracking-widest text-slate-400 select-none">Rp ••••••••</span>
                                    ) : (
                                      formatRupiah(effectiveHpp)
                                    )}
                                  </div>
                                  <div className="mt-0.5">
                                    {realizedExpenses > 0 ? (
                                      <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 tabular-nums">
                                        <span>Riil Nota ({hideFinancials ? 'Rp ••••••••' : formatRupiah(realizedExpenses)})</span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[9px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 tabular-nums">
                                        <span>Acuan HPP ({hideFinancials ? 'Rp ••••••••' : formatRupiah(estimatedHppTotal)})</span>
                                      </span>
                                    )}
                                  </div>
                                </td>

                                {/* Margin Keuntungan */}
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-1.5">
                                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold font-sans tabular-nums border ${
                                      hideFinancials
                                        ? 'bg-slate-100 text-slate-500 border-slate-200'
                                        : marginPercent >= 30
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : marginPercent >= 20
                                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                                        : marginPercent >= 0
                                        ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                                    }`}>
                                      {hideFinancials ? '••%' : `${marginPercent}%`}
                                    </span>
                                  </div>
                                  <span className={`text-[10px] font-sans font-semibold tabular-nums block mt-1 ${hideFinancials ? 'text-slate-400' : netProfitTotal >= 0 ? 'text-slate-700' : 'text-rose-600'}`}>
                                    Laba: {hideFinancials ? 'Rp ••••••••' : formatRupiah(netProfitTotal)}
                                  </span>
                                </td>

                                {/* Komisi Sales */}
                                <td className="py-3.5 px-4">
                                  <div className="font-sans font-bold text-slate-900 text-xs tabular-nums">
                                    {hideFinancials ? (
                                      <span className="font-bold tracking-widest text-slate-400 select-none">Rp ••••••••</span>
                                    ) : (
                                      commissionAmount > 0 ? formatRupiah(commissionAmount) : 'Rp 0'
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                                    <span className="font-bold text-orange-700">{hideFinancials ? '••%' : `${commissionPercent}%`}</span>
                                    <span>•</span>
                                    <span className="truncate max-w-[95px]" title={ord.salesPerson || ord.createdBy || 'Sales'}>
                                      {ord.salesPerson || ord.createdBy || 'Sales'}
                                    </span>
                                  </div>
                                </td>
                              </>
                            )}

                            {/* Deadline */}
                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              <span className="text-xs font-semibold text-slate-800 tabular-nums block">
                                {formatTableDeadline(ord.deadline)}
                              </span>
                              {isOverdue ? (
                                <span className="inline-block text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 mt-0.5 whitespace-nowrap">
                                  Lewat Deadline
                                </span>
                              ) : ord.deadline === TODAY_STR ? (
                                <span className="inline-block text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 mt-0.5 whitespace-nowrap">
                                  Hari Ini
                                </span>
                              ) : null}
                            </td>

                            {/* Aksi Dokumen 1-Klik */}
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                {onEditOrder && (
                                  <button
                                    onClick={() => onEditOrder(ord)}
                                    className="p-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                    title="Edit Pesanan & Invoice"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <button
                                  onClick={() => onViewSpk(ord)}
                                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-600 hover:text-orange-700 border border-slate-200 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                  title="Cetak Lembar SPK"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => onViewInvoice(ord)}
                                  className="p-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                  title="Cetak Invoice"
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                </button>
                                {(isWaitDp || isReadyFinal) && (
                                  <button
                                    onClick={() => handleSendWa(ord, isWaitDp ? 'DP' : 'PELUNASAN')}
                                    className="p-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                    title="Tagih via WhatsApp"
                                  >
                                    <MessageSquare className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <a
                                  href={`/track/${ord.id}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-600 hover:text-orange-700 border border-slate-200 transition-all shadow-2xs hover:scale-105"
                                  title="Tracking Klien Live"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Kontrol Paginasi Tabel Pesanan Owner */}
              <DataTablePagination
                currentPage={orderPage}
                pageSize={orderPageSize}
                totalItems={displayOrders.length}
                onPageChange={setOrderPage}
                onPageSizeChange={setOrderPageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                itemName="SPK"
              />
            </div>
          )}

          {/* ------------------------------------------------------------------- */}
          {/* TAB 2: ARUS KAS & MARGIN LABA                                      */}
          {/* ------------------------------------------------------------------- */}
          {activeTab === 'FINANCE' && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-2xs">
              
              {/* Header Block Dark Espresso */}
              <div className="relative overflow-hidden rounded-xl bg-[#2A1810] text-white p-3.5 sm:p-4 border border-[#3E2418] shadow-2xs">
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-white/10 border border-white/15 text-slate-200 shadow-inner">
                      <BarChart3 className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                          Arus Kas & Margin Profit
                        </h3>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-slate-200 border border-white/15">
                          Audit Real-Time
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Ringkasan likuiditas kas riil masuk, pengeluaran operasional workshop, dan riwayat mutasi transaksi terkini.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-200 bg-white/10 px-3 py-1 rounded-full border border-white/15 font-semibold tabular-nums">
                      Mutasi: <b className="text-white font-bold">{filteredTransactions.length}</b> Transaksi
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Pemasukan Kas Riil</span>
                  <div className="mt-1.5">
                    <MoneyDisplay amount={periodCashIncome} size="lg" color="text-slate-900" />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">DP & Pelunasan masuk rekening</p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Pengeluaran Operasional</span>
                  <div className="mt-1.5">
                    <MoneyDisplay amount={periodExpenses} size="lg" color="text-slate-900" />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Bahan kain, tinta & gaji</p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Surplus Likuid</span>
                  <div className="mt-1.5">
                    <MoneyDisplay amount={Math.max(0, periodCashIncome - periodExpenses)} size="lg" color="text-slate-900" />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Saldo positif periode berjalan</p>
                </div>
              </div>

              {/* TABEL MUTASI KAS DENGAN HEADER FULL BLOK TRANSPARAN (GRADASI SLATE TO EMERALD) */}
              <div className="space-y-2 pt-1">
                <span className="text-xs font-bold text-slate-800 block uppercase tracking-wider">
                  Riwayat Mutasi Keuangan Terkini
                </span>
                <div className="overflow-x-auto overflow-y-auto max-h-[480px] rounded-2xl border border-slate-200/90 bg-white shadow-xs relative scrollbar-thin">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 z-20 shadow-xs">
                      <tr className="sticky top-0 z-20 bg-[#2A1810] text-white border-b border-[#3E2418] text-[11px] uppercase tracking-wider font-bold shadow-xs">
                        <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold">Kategori & Keterangan</th>
                        <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold">Tanggal Transaksi</th>
                        <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold">Tipe Aliran</th>
                        <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-right text-slate-100 font-bold">Nominal Mutasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTransactions.slice(0, 6).map((tx, idx) => {
                        const isIncome = tx.type === 'INCOME';
                        return (
                          <tr key={tx.id || idx} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4">
                              <span className="font-bold text-slate-900 block">{tx.category || 'Operasional'}</span>
                              <span className="text-[11px] text-slate-500">{tx.description || '-'}</span>
                            </td>
                            <td className="py-3 px-4 text-slate-600 tabular-nums">
                              {tx.date}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                isIncome ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {isIncome ? 'Pemasukan' : 'Pengeluaran'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1 font-bold">
                                <span className={isIncome ? 'text-emerald-700' : 'text-rose-700'}>
                                  {isIncome ? '+' : '-'}
                                </span>
                                <MoneyDisplay
                                  amount={tx.amount}
                                  size="sm"
                                  color={isIncome ? 'text-emerald-700' : 'text-rose-700'}
                                  prefixColor={isIncome ? 'text-emerald-500/70' : 'text-rose-500/70'}
                                />
                              </div>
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

          {/* ------------------------------------------------------------------- */}
          {/* TAB 3: SALES & MARKETING LEADERBOARD                                */}
          {/* ------------------------------------------------------------------- */}
          {activeTab === 'SALES' && (
            <div className="rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/90 p-5 space-y-4 shadow-sm">
              
              {/* Header Block Rating Sales (Clean Dark Espresso) */}
              <div className="relative overflow-hidden rounded-2xl bg-[#2A1810] text-white p-3.5 sm:p-4 border border-[#3E2418] shadow-sm">
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-orange-600/20 border border-orange-400/30 text-orange-300 shadow-inner">
                      <Trophy className="h-4 w-4 text-orange-300" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                          Rating &amp; Leaderboard Tim Sales
                        </h3>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-orange-200 border border-white/15">
                          Internal &amp; Reseller
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Peringkat performa sales reps, realisasi target penjualan bulanan, dan total volume SPK.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-xs text-slate-200 bg-white/10 px-3 py-1 rounded-full border border-white/15 font-semibold tabular-nums flex items-center gap-1.5">
                      <span>Total Omset:</span>
                      <MoneyDisplay amount={periodOmzet} size="sm" color="text-orange-300" prefixColor="text-orange-200/70" />
                    </span>
                  </div>
                </div>
              </div>

              {/* TABEL SALES DENGAN STICKY HEADER */}
              <div className="overflow-x-auto overflow-y-auto max-h-[480px] rounded-2xl border border-slate-200/90 bg-white shadow-xs relative scrollbar-thin">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-20 shadow-xs">
                    <tr className="sticky top-0 z-20 bg-[#2A1810] text-white border-b border-[#3E2418] text-[11px] uppercase tracking-wider font-bold shadow-xs">
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold">Peringkat & Nama Sales</th>
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold">Pesanan Selesai</th>
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold">Progres Target</th>
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-right text-slate-100 font-bold">Total Kontribusi Penjualan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {marketingPerformance.map((rep, idx) => {
                      const pct = Math.min(100, Math.round((rep.sales / rep.target) * 100));
                      return (
                        <tr key={rep.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <span className={`h-7 w-7 rounded-xl flex items-center justify-center font-bold text-xs ${
                                idx === 0 ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-slate-200 text-slate-600'
                              }`}>
                                #{idx + 1}
                              </span>
                              <div>
                                <span className="font-bold text-slate-900 block">{rep.name}</span>
                                <span className="text-[11px] text-slate-500">{rep.phone}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-700 tabular-nums">
                            {rep.ordersCount} SPK
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="w-40 space-y-1">
                              <div className="flex justify-between items-center text-[10px] text-slate-600">
                                <span className="font-bold">{pct}%</span>
                                <div className="flex items-center gap-1">
                                  <span>Target: <MoneyDisplay amount={rep.target} size="xs" color="text-slate-500" /></span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingEmployeeTarget({ id: rep.id, name: rep.name, target: rep.target });
                                      setTempEmpTargetInput(rep.target.toString());
                                    }}
                                    title="Edit Target Sales Ini"
                                    className="p-1 hover:bg-slate-200 text-orange-600 rounded transition-colors cursor-pointer"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                              <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-700 ${
                                    pct >= 100 ? 'bg-emerald-500' : pct >= 70 ? 'bg-orange-600' : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <MoneyDisplay amount={rep.sales} size="md" color="text-slate-900" />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Banner Shortcut ke Komisi Sales */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-orange-50 text-orange-600 border border-orange-200 shadow-2xs">
                    <DollarSign className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      Rincian Estimasi Komisi & Insentif Tim Sales
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Formula transparan berdasarkan HPP riil dan margin profit 2% - 3% per SPK.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('COMMISSION')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs shadow-xs transition-all cursor-pointer shrink-0"
                >
                  <span>Buka Rincian Komisi Sales</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------------- */}
          {/* TAB 4: VOUCHER PROMO ENGINE                                         */}
          {/* ------------------------------------------------------------------- */}
          {activeTab === 'VOUCHERS' && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-2xs">
              
              {/* Header Block Dark Espresso */}
              <div className="relative overflow-hidden rounded-xl bg-[#2A1810] text-white p-3.5 sm:p-4 border border-[#3E2418] shadow-2xs">
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-white/10 border border-white/15 text-orange-300 shadow-inner">
                      <Tag className="h-4 w-4 text-orange-300" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                          Engine Kode Promo &amp; Diskon Konsumen
                        </h3>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-orange-200 border border-white/15">
                          Voucher Control
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Kontrol sakelar kupon diskon untuk form pemesanan online konsumen &amp; katalog AL HIJAZ GARMENT.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-200 bg-white/10 px-3 py-1 rounded-full border border-white/15 font-semibold tabular-nums">
                      Aktif: <b className="text-white font-bold">{promoVouchers.filter(v => v.isActive).length}</b> / {promoVouchers.length} Kupon
                    </span>
                  </div>
                </div>
              </div>

              {voucherNotification && (
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold animate-fade-in">
                  ✓ {voucherNotification}
                </div>
              )}

              {/* TABEL VOUCHER DENGAN STICKY HEADER */}
              <div className="overflow-x-auto overflow-y-auto max-h-[480px] rounded-xl border border-slate-200 bg-white shadow-2xs relative scrollbar-thin">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-20 shadow-xs">
                    <tr className="sticky top-0 z-20 bg-[#2A1810] text-white border-b border-[#3E2418] text-[11px] uppercase tracking-wider font-bold shadow-xs">
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold">Kode Kupon</th>
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold">Deskripsi Diskon</th>
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-slate-100 font-bold">Status Kupon</th>
                      <th className="sticky top-0 z-20 bg-[#2A1810] py-3.5 px-4 text-right text-slate-100 font-bold">Kontrol Sakelar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {promoVouchers.map((v) => (
                      <tr key={v.code} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-xs text-orange-800 bg-orange-50 border border-orange-200 px-2.5 py-0.5 rounded-md inline-block">
                            {v.code}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-700 font-medium">
                          {v.description}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full inline-block ${
                            v.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {v.isActive ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleToggleVoucher(v.code, v.isActive)}
                            className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-all cursor-pointer ${
                              v.isActive
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                                : 'bg-orange-600 hover:bg-orange-700 text-white font-semibold shadow-xs'
                            }`}
                          >
                            {v.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------------- */}
          {/* TAB 5: TRAFIK WEBSITE LIVE & ANALISIS PENGUNJUNG                    */}
          {/* ------------------------------------------------------------------- */}
          {activeTab === 'WEB_TRAFFIC' && (
            <div className="space-y-4">
              <WebsiteVisitorAnalyticsSuite roleScope="OWNER" />
            </div>
          )}

        </div>
      )}

      {/* Modal Edit Target Sales Perorangan */}
      {editingEmployeeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-orange-600" />
                <h3 className="text-sm font-black text-slate-900">Setting Target Omset Sales</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setEditingEmployeeTarget(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Nama Sales Person:</p>
              <p className="text-sm font-black text-slate-900">{editingEmployeeTarget.name}</p>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Target Omzet Bulanan (Rp):
              </label>
              <input
                type="number"
                value={tempEmpTargetInput}
                onChange={(e) => setTempEmpTargetInput(e.target.value)}
                className="w-full rounded-xl border border-orange-400 p-2.5 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                placeholder="Contoh: 35000000"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Target perorangan ini otomatis tersinkronisasi langsung ke Dashboard Marketing dan Dashboard Sales bersangkutan.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingEmployeeTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const val = parseInt(tempEmpTargetInput, 10);
                  if (!isNaN(val) && val >= 0) {
                    const updated = setEmployeeTarget(editingEmployeeTarget.id, val);
                    setRevenueConfig(updated);
                  }
                  setEditingEmployeeTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
              >
                Simpan Target Sales
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pengaturan TTD Digital Direktur Utama */}
      <DirectorSignatureModal
        isOpen={isSigModalOpen}
        onClose={() => setIsSigModalOpen(false)}
      />

    </div>
  );
};
