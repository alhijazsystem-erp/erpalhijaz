'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Layers, 
  Shirt,
  ShoppingBag, 
  Boxes, 
  Wallet, 
  Users, 
  TrendingUp, 
  Share2, 
  GitMerge, 
  Sparkles, 
  Camera, 
  FileText, 
  ChevronDown, 
  ChevronRight, 
  Bot, 
  Database, 
  DollarSign, 
  Clock, 
  Receipt, 
  Award, 
  Target, 
  QrCode, 
  User,
  UserCheck, 
  Calendar, 
  Palette, 
  Video, 
  MessageSquare, 
  Calculator, 
  Handshake, 
  Truck, 
  Scissors, 
  PanelLeftClose, 
  Compass, 
  Building2, 
  BellRing, 
  ClipboardList, 
  Cpu, 
  UserPlus, 
  Smartphone, 
  Radio, 
  Table, 
  X, 
  LogOut, 
  Menu, 
  Globe, 
  Send,
  Search,
  ExternalLink,
  Tag,
  Scale,
  Settings,
  Factory,
  Monitor
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { ArmeyAppLogo } from '@/components/common/ArmeyAppLogo';
import { syncEngine } from '@/lib/syncEngine';
import { FACTORY_ROLE_CONFIGS, FactoryWorkspaceRole, isFactoryWorkspaceRole } from '@/components/production/FactoryRoleWorkspace';

export type ActiveTab = 
  | 'dashboard'
  | 'relay'
  | 'web_analytics'
  | 'wa_blast'
  | 'vision_mission'
  | 'meeting_schedule'
  | 'armey_branches'
  | 'daily_activity'
  | 'production'
  | 'production_schedule'
  | 'production_calendar'
  | 'design_studio'
  | 'tracking'
  | 'orders'
  | 'inventory'
  | 'mitra_produksi'
  | 'mitra_supplier'
  | 'finance'
  | 'finance_pnl'
  | 'hr_employees'
  | 'hr_payroll'
  | 'hrd_kpi'
  | 'hr_recruitment'
  | 'employee_calendar'
  | 'marketing'
  | 'content_creator'
  | 'reseller'
  | 'armey_ai'
  | 'customer_database'
  | 'feedback_center'
  | 'finance_cashflow'
  | 'finance_accounting'
  | 'finance_neraca'
  | 'finance_neraca_saldo'
  | 'finance_utang_piutang'
  | 'finance_spk_costing'
  | 'finance_aset_tetap'
  | 'finance_invoice'
  | 'hr_overtime'
  | 'hr_reimburse'
  | 'hr_kasbon'
  | 'hr_attendance'
  | 'enterprise_workflows'
  | 'field_radar'
  | 'marketing_canvassing'
  | 'tabel_produk'
  | 'system_settings'
  | 'sponsorship_proposals'
  | 'bardi_cctv'
  | 'owner_commission'
  | 'purchasing_expenses'
  | 'ruang_produksi'
  | 'garment_sop'
  | 'mass_production_forms'
  | 'role_update'
  | 'factory_role_preview'
  | 'om_order_list'
  | 'om_booking_list'
  | 'om_budget_list'
  | 'om_costing_list'
  | 'om_sample_list'
  | 'om_production_list'
  | 'om_shipment_list'
  | 'mi_units'
  | 'mi_accessories_list'
  | 'mi_accessories_order';

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  currentRole: UserRole;
  pendingRelayCount?: number;
  onOpenAttendance?: () => void;
  onOpenSedekah?: () => void;
  onOpenBarcodeScanner?: () => void;
  onOpenFabricCalc?: () => void;
  onOpenMasterData?: () => void;
  onOpenSuratJalan?: () => void;
  onOpenReceiptOcr?: () => void;
  onOpenShippingLabel?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onLogout?: () => void;
  selectedFactoryRole?: FactoryWorkspaceRole | null;
  onSelectFactoryRole?: (role: FactoryWorkspaceRole) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange: rawOnTabChange,
  currentRole,
  pendingRelayCount = 0,
  onOpenAttendance,
  onOpenSedekah,
  onOpenBarcodeScanner,
  onOpenFabricCalc,
  onOpenMasterData,
  onOpenSuratJalan,
  onOpenReceiptOcr,
  onOpenShippingLabel,
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
  onLogout,
  selectedFactoryRole = null,
  onSelectFactoryRole,
}) => {
  const onTabChange = (tab: ActiveTab) => {
    rawOnTabChange(tab);
    if (onCloseMobile) onCloseMobile();
  };

  // Quick Search Filter State
  const [searchQuery, setSearchQuery] = useState('');

  // Accordion State untuk Setiap Grup Menu
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    operational: true,
    owner: false,
    orderManagement: false,
    manageInventory: false,
    production: true,
    factoryUsers: false,
    marketing: true,
    finance: false,
    hr: false,
    informationBoard: false,
    employeeRequests: false,
    partners: false,
    purchasingLogistics: false,
    selfService: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Otomatis buka accordion jika tab aktif berada di dalam grup terkait
  useEffect(() => {
    if (['bardi_cctv', 'armey_ai', 'owner_commission', 'field_radar', 'customer_database'].includes(activeTab)) {
      setOpenSections((prev) => (prev.owner ? prev : { ...prev, owner: true }));
    }
    if (['production', 'production_calendar', 'design_studio', 'tracking', 'inventory', 'tabel_produk', 'mitra_produksi', 'mitra_supplier'].includes(activeTab)) {
      setOpenSections((prev) => (prev.production ? prev : { ...prev, production: true }));
    }
    if (activeTab === 'factory_role_preview') {
      setOpenSections((prev) => (prev.factoryUsers ? prev : { ...prev, factoryUsers: true }));
    }
    if (['om_order_list', 'om_booking_list', 'om_budget_list', 'om_costing_list', 'om_sample_list', 'om_production_list', 'om_shipment_list'].includes(activeTab)) {
      setOpenSections((prev) => (prev.orderManagement ? prev : { ...prev, orderManagement: true }));
    }
    if (['mi_units', 'mi_accessories_list', 'mi_accessories_order'].includes(activeTab)) {
      setOpenSections((prev) => (prev.manageInventory ? prev : { ...prev, manageInventory: true }));
    }
    if (['web_analytics', 'wa_blast', 'content_creator', 'marketing_canvassing', 'sponsorship_proposals', 'reseller', 'marketing', 'armey_branches'].includes(activeTab)) {
      setOpenSections((prev) => (prev.marketing ? prev : { ...prev, marketing: true }));
    }
    if (['finance_pnl', 'finance_utang_piutang', 'finance_spk_costing', 'finance_neraca', 'finance_cashflow', 'finance_accounting', 'orders'].includes(activeTab)) {
      setOpenSections((prev) => (prev.finance ? prev : { ...prev, finance: true }));
    }
    if (['hr_employees', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'hr_attendance', 'hr_payroll', 'hrd_kpi', 'employee_calendar'].includes(activeTab)) {
      setOpenSections((prev) => (prev.hr ? prev : { ...prev, hr: true }));
    }
    if (['vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center'].includes(activeTab)) {
      setOpenSections((prev) => (prev.informationBoard ? prev : { ...prev, informationBoard: true }));
    }
    if (['purchasing_expenses', 'inventory'].includes(activeTab)) {
      setOpenSections((prev) => (prev.purchasingLogistics ? prev : { ...prev, purchasingLogistics: true }));
    }
    if (['hr_overtime', 'hr_reimburse', 'hr_kasbon'].includes(activeTab)) {
      setOpenSections((prev) => (prev.selfService ? prev : { ...prev, selfService: true }));
    }
  }, [activeTab]);

  const isOwner = currentRole === 'owner';
  const isAdminOrOwner = ['owner', 'admin'].includes(currentRole);

  // Pending Employee Requests Count (Lembur, Reimburse, Kasbon)
  const [pendingRequestsCount, setPendingRequestsCount] = useState<number>(0);

  useEffect(() => {
    const calculatePending = () => {
      try {
        const otRaw = localStorage.getItem('armey_overtime_requests');
        const rmbRaw = localStorage.getItem('armey_reimburse_requests');
        const ksbRaw = localStorage.getItem('armey_kasbon_requests');
        const otList = otRaw ? JSON.parse(otRaw) : [];
        const rmbList = rmbRaw ? JSON.parse(rmbRaw) : [];
        const ksbList = ksbRaw ? JSON.parse(ksbRaw) : [];

        const count = 
          (Array.isArray(otList) ? otList.filter((o: any) => o.status === 'PENDING').length : 0) +
          (Array.isArray(rmbList) ? rmbList.filter((r: any) => r.status === 'SUBMITTED').length : 0) +
          (Array.isArray(ksbList) ? ksbList.filter((k: any) => k.status === 'PENDING_APPROVAL').length : 0);

        setPendingRequestsCount(count);
      } catch {}
    };

    calculatePending();
    const unregisterSync = syncEngine.registerTask('sidebar_pending_calc', calculatePending, 2);
    window.addEventListener('storage', calculatePending);
    window.addEventListener('armey_hr_requests_updated', calculatePending);

    return () => {
      unregisterSync();
      window.removeEventListener('storage', calculatePending);
      window.removeEventListener('armey_hr_requests_updated', calculatePending);
    };
  }, []);

  // Standardized Menu Item Renderer (Executive Enterprise Style)
  const renderMenuItem = ({
    tab,
    label,
    icon: Icon,
    badge,
    badgeType = 'default',
    badgePulse = false,
    onClick,
  }: {
    tab?: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number | React.ReactNode;
    badgeType?: 'default' | 'live' | 'rose' | 'amber' | 'emerald' | 'purple' | 'orange';
    badgePulse?: boolean;
    onClick?: () => void;
  }) => {
    const isActive = tab && activeTab === tab;
    const handleClick = onClick
      ? () => {
          onClick();
          if (onCloseMobile) onCloseMobile();
        }
      : (tab ? () => onTabChange(tab) : undefined);

    return (
      <button
        type="button"
        onClick={handleClick}
        className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-3 md:py-2.5 text-[15.5px] md:text-[14px] leading-snug transition-all cursor-pointer select-none ${
          isActive
            ? 'bg-gradient-to-r from-[#C7603E] via-[#CE6B49] to-[#C7603E]/85 text-white font-bold shadow-sm border border-white/15'
            : 'text-white/90 hover:text-white hover:bg-white/[0.08] border border-transparent hover:border-white/[0.06] font-normal'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Icon className={`h-[18px] w-[18px] shrink-0 transition-colors ${
            isActive ? 'text-white' : 'text-white/65 group-hover:text-white'
          }`} />
          <span className="truncate">{label}</span>
        </div>

        {badge !== undefined && badge !== 0 && (
          <span className={`shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
            isActive
              ? 'bg-white/20 text-white'
              : badgeType === 'live'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 flex items-center gap-1 font-mono'
                : badgeType === 'rose'
                  ? 'bg-rose-500/25 text-rose-100 border border-rose-400/30'
                  : badgeType === 'purple' || badgeType === 'orange'
                    ? 'bg-orange-500/25 text-orange-100 border border-orange-400/35'
                    : badgeType === 'amber'
                      ? 'bg-amber-500/20 text-amber-100 border border-amber-400/30'
                      : badgeType === 'emerald'
                        ? 'bg-emerald-500/20 text-emerald-100 border border-emerald-400/30'
                        : 'bg-white/10 text-white/90 border border-white/15'
          } ${badgePulse ? 'animate-pulse' : ''}`}>
            {badge}
          </span>
        )}
      </button>
    );
  };

  // Reusable Dropdown Accordion Group (Clean Borderless Tree-Line Style)
  const renderAccordionGroup = ({
    id,
    label,
    icon: Icon,
    badge,
    badgeType = 'default',
    badgePulse = false,
    childTabs = [],
    isNested = false,
    children,
  }: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number | React.ReactNode;
    badgeType?: 'default' | 'rose' | 'amber' | 'purple' | 'emerald' | 'orange';
    badgePulse?: boolean;
    childTabs?: ActiveTab[];
    isNested?: boolean;
    children: React.ReactNode;
  }) => {
    const isOpen = !!openSections[id];
    const hasActiveChild = childTabs.includes(activeTab);

    return (
      <div className="space-y-0.5">
        <button
          type="button"
          onClick={() => toggleSection(id)}
          className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-3 md:py-2.5 text-[15.5px] md:text-[14px] leading-snug transition-all cursor-pointer select-none ${
            isOpen || hasActiveChild
              ? 'text-white bg-white/[0.08] font-bold'
              : 'text-white/90 hover:text-white hover:bg-white/[0.07] font-normal'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <Icon className={`h-[18px] w-[18px] shrink-0 transition-colors ${
              hasActiveChild || isOpen ? 'text-orange-300' : 'text-white/65 group-hover:text-white'
            }`} />
            <span className="truncate">{label}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {badge !== undefined && badge !== 0 && (
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                badgeType === 'rose'
                  ? 'bg-rose-500/25 text-rose-100 border border-rose-400/30'
                  : badgeType === 'purple' || badgeType === 'orange'
                    ? 'bg-orange-500/25 text-orange-100 border border-orange-400/35'
                    : badgeType === 'amber'
                      ? 'bg-amber-500/20 text-amber-100 border border-amber-400/30'
                      : 'bg-white/10 text-white/90 border border-white/15'
              } ${badgePulse ? 'animate-pulse' : ''}`}>
                {badge}
              </span>
            )}
            <ChevronDown className={`h-3.5 w-3.5 text-white/50 group-hover:text-white transition-transform duration-200 ${isOpen ? 'rotate-0' : '-rotate-90'}`} />
          </div>
        </button>

        {isOpen && (
          <div className={`${isNested ? 'ml-4 pl-2' : 'ml-4 pl-2.5'} my-1 border-l border-white/15 space-y-0.5 animate-in fade-in duration-150`}>
            {children}
          </div>
        )}
      </div>
    );
  };

  // List of all items for Quick Search
  const searchableItems = useMemo(() => {
    const list: Array<{
      label: string;
      category: string;
      tab?: ActiveTab;
      action?: () => void;
      icon: React.ComponentType<{ className?: string }>;
    }> = [
      { label: 'Dashboard Overview', category: 'Operasional', tab: 'dashboard', icon: LayoutDashboard },
      { label: 'Rantai Estafet', category: 'Operasional', tab: 'relay', icon: GitMerge },
      { label: 'Reseller & Kemitraan', category: 'Marketing', tab: 'reseller', icon: Share2 },
      { label: 'Cabang AL HIJAZ Nasional', category: 'Marketing', tab: 'armey_branches', icon: Building2 },
      { label: 'Ranking Marketing', category: 'Marketing', tab: 'marketing', icon: Award },
      { label: 'SOP Pabrik & Line Balancing (CMT)', category: 'Produksi', tab: 'garment_sop', icon: Factory },
      { label: 'Form Produksi Massal (14 SOP)', category: 'Produksi', tab: 'mass_production_forms', icon: ClipboardList },
      { label: 'Ruang Produksi (Alokasi & Ongkos)', category: 'Produksi', tab: 'ruang_produksi', icon: Shirt },
      { label: 'Timeline & Jadwal Produksi', category: 'Produksi', tab: 'production_schedule', icon: Clock },
      { label: 'Tabel Progres SPK', category: 'Produksi', tab: 'production', icon: Table },
      { label: 'Kalender Deadline SPK', category: 'Produksi', tab: 'production_calendar', icon: Calendar },
      { label: 'Studio Tim Desain', category: 'Produksi', tab: 'design_studio', icon: Palette },
      { label: 'Tracking Foto Bukti (5 Lini)', category: 'Produksi', tab: 'tracking', icon: Camera },
      { label: 'Gudang & Bahan Baku', category: 'Produksi', tab: 'inventory', icon: Boxes },
      { label: 'Pengeluaran Belanja Purchasing', category: 'Purchasing', tab: 'purchasing_expenses', icon: ShoppingBag },
      { label: 'Bikin Surat Jalan (A4)', category: 'Produksi', action: onOpenSuratJalan, icon: FileText },
      { label: 'Cetak Label Resi (Thermal)', category: 'Produksi', action: onOpenShippingLabel, icon: Truck },
      { label: 'Hitung Kebutuhan Kain (AI Yield)', category: 'Produksi', action: onOpenFabricCalc, icon: Calculator },
      { label: 'Scan Barcode Gudang', category: 'Produksi', action: onOpenBarcodeScanner, icon: QrCode },
      { label: 'Mitra Produksi CMT', category: 'Produksi', tab: 'mitra_produksi', icon: Scissors },
      { label: 'Mitra Supplier Pabrik', category: 'Produksi', tab: 'mitra_supplier', icon: Truck },
      { label: 'Monitor TV Line (Andon)', category: 'Produksi', action: () => window.open('/andon', '_blank'), icon: Monitor },
      { label: 'Asisten CEO AI 360°', category: 'VIP Owner', tab: 'armey_ai', icon: Bot },
      { label: 'Komisi Sales & Marketing', category: 'VIP Owner', tab: 'owner_commission', icon: DollarSign },
            { label: 'Database Konsumen CRM', category: 'VIP Owner', tab: 'customer_database', icon: Database },
      { label: 'Master Data & HPP', category: 'VIP Owner', action: onOpenMasterData, icon: Layers },
      { label: 'Pusat Pengaturan Sistem (Settings)', category: 'VIP Owner', tab: 'system_settings', icon: Settings },
      { label: 'Laporan Laba Rugi (P&L)', category: 'Keuangan', tab: 'finance_pnl', icon: FileText },
      { label: 'Buku Utang & Piutang (AR/AP)', category: 'Keuangan', tab: 'finance_utang_piutang', icon: Wallet },
      { label: 'Laba Rugi per SPK (Costing)', category: 'Keuangan', tab: 'finance_spk_costing', icon: Scale },
      { label: 'Neraca Keuangan', category: 'Keuangan', tab: 'finance_neraca', icon: Building2 },
      { label: 'Cash Flow & Arus Kas', category: 'Keuangan', tab: 'finance_cashflow', icon: DollarSign },
      { label: 'Accounting & Buku Kas', category: 'Keuangan', tab: 'finance_accounting', icon: Receipt },
      { label: 'Invoice & Tagihan DP', category: 'Keuangan', tab: 'orders', icon: ShoppingBag },
      { label: 'Scan AI OCR Nota', category: 'Keuangan', action: onOpenReceiptOcr, icon: Sparkles },
      { label: 'Data Karyawan', category: 'HRD', tab: 'hr_employees', icon: Users },
      { label: 'Pengajuan Lembur', category: 'HRD', tab: 'hr_overtime', icon: Clock },
      { label: 'Klaim Reimburse', category: 'HRD', tab: 'hr_reimburse', icon: Receipt },
      { label: 'Kasbon Karyawan', category: 'HRD', tab: 'hr_kasbon', icon: Wallet },
      { label: 'Absensi Face ID (50m Maps)', category: 'HRD', action: onOpenAttendance, icon: UserCheck },
      { label: 'Riwayat & Denda Presensi', category: 'HRD', tab: 'hr_attendance', icon: UserCheck },
      { label: 'Payroll & Slip Gaji', category: 'HRD', tab: 'hr_payroll', icon: Wallet },
      { label: 'Penilaian KPI & Sanksi', category: 'HRD', tab: 'hrd_kpi', icon: Target },
      { label: 'Kalender Kerja & Libur', category: 'HRD', tab: 'employee_calendar', icon: Calendar },
      { label: 'Sedekah Rutin Team', category: 'Sosial', action: onOpenSedekah, icon: Sparkles },
      { label: 'VISI MISI AL HIJAZ', category: 'Papan Info', tab: 'vision_mission', icon: Compass },
      { label: 'Meeting & Libur', category: 'Papan Info', tab: 'meeting_schedule', icon: BellRing },
      { label: 'Aktivitas & Logbook', category: 'Papan Info', tab: 'daily_activity', icon: ClipboardList },
      { label: 'Kotak Aduan & Saran', category: 'Papan Info', tab: 'feedback_center', icon: MessageSquare },
      { label: 'Order List', category: 'Order Management', tab: 'om_order_list', icon: ShoppingBag },
      { label: 'Booking List', category: 'Order Management', tab: 'om_booking_list', icon: Calendar },
      { label: 'Budget List', category: 'Order Management', tab: 'om_budget_list', icon: Wallet },
      { label: 'Costing List', category: 'Order Management', tab: 'om_costing_list', icon: Calculator },
      { label: 'Sample List', category: 'Order Management', tab: 'om_sample_list', icon: Scissors },
      { label: 'Production List', category: 'Order Management', tab: 'om_production_list', icon: Factory },
      { label: 'Shipment List', category: 'Order Management', tab: 'om_shipment_list', icon: Truck },
      { label: 'Units', category: 'Manage Inventory', tab: 'mi_units', icon: Scale },
      { label: 'Accessories List', category: 'Manage Inventory', tab: 'mi_accessories_list', icon: Tag },
      { label: 'Accessories Order', category: 'Manage Inventory', tab: 'mi_accessories_order', icon: ShoppingBag },
      ...(onSelectFactoryRole
        ? Object.values(FACTORY_ROLE_CONFIGS).map((cfg) => ({
            label: `User Produksi: ${cfg.shortName}`,
            category: 'User Produksi',
            action: () => onSelectFactoryRole(cfg.role),
            icon: cfg.icon,
          }))
        : []),
    ];
    return list;
  }, [
    onOpenSuratJalan,
    onOpenShippingLabel,
    onOpenFabricCalc,
    onOpenBarcodeScanner,
    onOpenMasterData,
    onOpenReceiptOcr,
    onOpenAttendance,
    onOpenSedekah
  ]);

  const filteredSearchItems = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return searchableItems.filter(item => 
      item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  }, [searchQuery, searchableItems]);

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs md:hidden animate-in fade-in duration-200"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`border-r border-[#4A2B1D]/80 bg-[#22120B] bg-gradient-to-b from-[#3B2014]/95 via-[#2A1810]/95 to-[#1B0E09]/95 backdrop-blur-xl text-[#F5EDE8] flex flex-col justify-between overflow-y-auto overflow-x-hidden transition-all duration-300 ease-in-out select-none shrink-0
          ${isMobileOpen 
            ? 'fixed inset-y-0 left-0 z-[60] w-[85vw] max-w-[320px] p-4 pb-28 shadow-2xl flex md:hidden h-[100dvh] max-h-[100dvh] overscroll-contain animate-in slide-in-from-left duration-250' 
            : 'hidden md:flex sticky top-16 z-20 h-[calc(100vh-4rem)] self-start'
          }
          ${isCollapsed
            ? 'md:w-0 md:min-w-0 md:p-0 md:border-r-0 md:opacity-0 md:-translate-x-full md:pointer-events-none overflow-hidden'
            : 'md:w-[272px] md:min-w-[17rem] md:p-3.5 md:opacity-100 md:translate-x-0'
          }
        `}
      >
        {/* Efek Gradien Transparan Halus & Ornamen Geometris Garment Al Hijaz */}
        <div className="pointer-events-none sticky top-0 left-0 right-0 h-0 z-0" aria-hidden="true">
          <div className="relative h-[calc(100vh-4rem)] w-full overflow-hidden">
            {/* Ambient translucent palette glows */}
            <div className="absolute -top-16 -right-14 h-56 w-56 rounded-full bg-[#C7603E]/20 blur-3xl" />
            <div className="absolute top-1/3 -left-16 h-48 w-48 rounded-full bg-[#663300]/25 blur-3xl" />
            <div className="absolute -bottom-16 -right-12 h-56 w-56 rounded-full bg-[#A85287]/15 blur-3xl" />
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.04] via-transparent to-black/20" />

            {/* Ornamen Garis Geometris & Jahitan Halus (Ultra-Subtle 6% Opacity) */}
            <svg
              className="absolute top-2 right-0 w-44 h-44 text-[#FCEFE7] opacity-[0.06]"
              viewBox="0 0 180 180"
              fill="none"
            >
              <circle cx="150" cy="30" r="68" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
              <circle cx="150" cy="30" r="46" stroke="currentColor" strokeWidth="0.9" />
              <path d="M115 10 L170 65 M130 5 L175 50" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 5" />
              <polygon points="150,12 162,24 150,36 138,24" stroke="currentColor" strokeWidth="0.9" />
            </svg>

            <svg
              className="absolute bottom-6 -left-4 w-48 h-48 text-[#F9E2D0] opacity-[0.05]"
              viewBox="0 0 200 200"
              fill="none"
            >
              <path d="M20 180 C20 120 75 95 120 95 C155 95 180 125 180 180" stroke="currentColor" strokeWidth="1.1" strokeDasharray="5 5" />
              <path d="M40 180 C40 135 80 115 120 115 C148 115 162 140 162 180" stroke="currentColor" strokeWidth="0.8" />
              <polygon points="78,148 92,162 78,176 64,162" stroke="currentColor" strokeWidth="0.9" />
            </svg>
          </div>
        </div>

        <div className="space-y-3 relative z-10">
          {/* Header Khusus Mobile: Logo Resmi ALHIJAZ + Close Button */}
          <div className="flex md:hidden items-center justify-between pb-3 mb-1 border-b border-[#3E2418]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="bg-white rounded-xl px-2.5 py-1.5 inline-flex items-center shadow-xs shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/alhijaz-logo.png"
                  alt="ALHIJAZ — Menebarkan Keanggunan"
                  className="h-7 w-auto object-contain shrink-0"
                />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-600 text-white shrink-0">
                ERP
              </span>
            </div>
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-xl text-[#C8B8AF] hover:text-white hover:bg-[#3A2218] active:scale-95 transition-all cursor-pointer"
                title="Tutup Menu"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Header Profil User Executive (Bersih, Tanpa Tombol Collapse Ganda) */}
          <div className="px-3 py-2 bg-white/[0.06] border border-white/10 flex items-center justify-between rounded-xl">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 ring-4 ring-emerald-400/20" />
              <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-white">
                <User className="h-3.5 w-3.5 text-orange-300 shrink-0" />
                <span>{isOwner ? 'DIREKTUR / OWNER' : currentRole === 'admin' ? 'ADMINISTRATOR' : currentRole.toUpperCase()}</span>
              </div>
            </div>
          </div>

          {/* Quick Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-white/45 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu & fitur..."
              className="w-full pl-9 pr-7 py-2 text-[13px] bg-white/[0.06] border border-white/10 rounded-xl placeholder:text-white/45 font-normal text-white focus:outline-hidden focus:bg-white/[0.1] focus:border-orange-500 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-[#C8B8AF] hover:text-white text-[10px] font-bold cursor-pointer"
                title="Hapus pencarian"
              >
                ✕
              </button>
            )}
          </div>

          {/* JIKA SEDANG MENCARI: TAMPILKAN HASIL PENCARIAN CEPAT */}
          {searchQuery.trim() !== '' ? (
            <div className="space-y-1 pt-1">
              <p className="px-2 text-[10px] font-bold text-[#A89184] uppercase tracking-wider">
                Hasil Pencarian ({filteredSearchItems.length})
              </p>
              {filteredSearchItems.length === 0 ? (
                <div className="p-4 text-center text-xs text-[#A89184] italic bg-[#20120C] rounded-xl border border-[#3E2418]">
                  Tidak ada menu &quot;{searchQuery}&quot;
                </div>
              ) : (
                filteredSearchItems.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (item.action) {
                        if (onCloseMobile) onCloseMobile();
                        item.action();
                      } else if (item.tab) {
                        onTabChange(item.tab);
                      }
                      setSearchQuery('');
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                      item.tab && activeTab === item.tab
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'text-[#EAE0DA] hover:bg-[#3A2218] hover:text-white border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <item.icon className="h-4 w-4 text-orange-300" />
                      <span>{item.label}</span>
                    </div>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#3A2218] text-orange-200 border border-[#523325]">
                      {item.category}
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : (
            /* JIKA TIDAK MENCARI: TAMPILKAN MENU TERSTRUKTUR RAPI BERKELOMPOK */
            <>
              {/* JIKA BUKAN ADMIN ATAU OWNER: MENU ISOLASI DIVISI */}
              {!isAdminOrOwner ? (
                <div className="space-y-1">
                  <div className="px-2.5 py-1.5 mb-1 rounded-lg bg-[#382117] border border-[#523325] flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-orange-200">
                      Divisi: {currentRole.toUpperCase()}
                    </span>
                    <span className="text-[9px] bg-orange-600 text-white font-bold px-1.5 py-0.5 rounded">
                      Terisolasi
                    </span>
                  </div>

                  {renderMenuItem({
                    tab: currentRole === 'marketing' ? 'marketing' : 'dashboard',
                    label: (currentRole === 'purchasing' || currentRole === 'shipping') ? 'Dashboard Purchasing & Shipping' :
                           currentRole === 'desain' ? 'Dashboard Desain' :
                           currentRole === 'marketing' ? 'Dashboard Marketing' :
                           currentRole === 'digital_marketing' ? 'Dashboard Digital Marketing' :
                           currentRole === 'content' ? 'Studio Konten Kreator' :
                           isFactoryWorkspaceRole(currentRole) ? FACTORY_ROLE_CONFIGS[currentRole].dashboardTitle :
                           currentRole === 'produksi' ? 'Dashboard Kepala Produksi' : 'Dashboard Divisi',
                    icon: LayoutDashboard,
                  })}

                  {isFactoryWorkspaceRole(currentRole) && renderMenuItem({
                    tab: 'role_update',
                    label: FACTORY_ROLE_CONFIGS[currentRole].updateMenuLabel,
                    icon: FACTORY_ROLE_CONFIGS[currentRole].icon,
                  })}

                  {renderMenuItem({
                    tab: 'relay',
                    label: `Rantai Estafet ${currentRole.toUpperCase()}`,
                    icon: GitMerge,
                    badge: pendingRelayCount > 0 ? pendingRelayCount : undefined,
                    badgeType: 'rose',
                    badgePulse: pendingRelayCount > 0
                  })}

                  {/* Modul Khusus Divisi Terkait */}
                  {currentRole === 'desain' && (
                    <div className="pt-2 space-y-1">
                      <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#A89184]">Studio & Desain</p>
                      {renderMenuItem({ tab: 'design_studio', label: 'Studio Mockup 3D', icon: Palette })}
                    </div>
                  )}

                  {(currentRole === 'produksi' || ['cutting', 'sewing', 'cutting_sewing', 'lobang_kancing', 'steam', 'packing', 'buang_benang', 'finishing', 'potong', 'jahit', 'ppic', 'admin_ppic', 'sample_maker', 'admin_produksi', 'spv_cutting', 'loading', 'spv_produksi', 'spv_line', 'karu', 'helper', 'qc_inline', 'gudang'].includes(currentRole) || currentRole?.toLowerCase().includes('jahit') || currentRole?.toLowerCase().includes('cutting')) && (
                    <div className="pt-2 space-y-1">
                      <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#A89184]">Komando Produksi</p>
                      {renderMenuItem({ tab: 'garment_sop', label: 'SOP Pabrik & Line (CMT)', icon: Factory })}
                      {renderMenuItem({ tab: 'mass_production_forms', label: 'Form Produksi Massal (14 SOP)', icon: ClipboardList })}
                      {renderMenuItem({ tab: 'ruang_produksi', label: 'Ruang Produksi & Ongkos', icon: Shirt })}
                      {renderMenuItem({ tab: 'production_schedule', label: 'Timeline & Jadwal Produksi', icon: Clock })}
                      {renderMenuItem({ tab: 'production_calendar', label: 'Kalender Deadline SPK', icon: Calendar })}
                      {renderMenuItem({ tab: 'tracking', label: 'Tracking Foto Bukti', icon: Camera })}
                      {renderMenuItem({ tab: 'inventory', label: 'Gudang & Bahan Baku', icon: Boxes })}
                      {renderMenuItem({ tab: 'orders', label: 'Daftar SPK Pabrik A4', icon: FileText })}
                    </div>
                  )}

                  {['marketing', 'digital_marketing'].includes(currentRole) && (
                    <div className="pt-2 space-y-1">
                      <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#A89184]">Sales &amp; Marketing</p>
                      {renderMenuItem({ tab: 'customer_database', label: 'Database Pelanggan CRM', icon: Users })}

                      {/* Akses Terbuka Khusus Marketing: Tabel Produksi & Kalender Produksi */}
                      <div className="pt-2 border-t border-[#3E2418] space-y-1">
                        <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#A89184]">Akses Operasional Khusus</p>
                        {renderMenuItem({ tab: 'production', label: 'Tabel Produksi', icon: Table })}
                        {renderMenuItem({ tab: 'production_calendar', label: 'Kalender Produksi', icon: Calendar })}
                      </div>
                    </div>
                  )}

                  {(currentRole === 'purchasing' || currentRole === 'shipping') && (
                    <div className="pt-1">
                      {renderAccordionGroup({
                        id: 'purchasingLogistics',
                        label: 'Logistik & Belanja Bahan',
                        icon: Truck,
                        childTabs: ['purchasing_expenses', 'inventory'],
                        children: (
                          <>
                            {renderMenuItem({
                              tab: 'purchasing_expenses',
                              label: 'Pengeluaran Belanja Purchasing',
                              icon: ShoppingBag,
                            })}
                            {renderMenuItem({
                              tab: 'inventory',
                              label: 'Stok Gudang Bahan Baku',
                              icon: Boxes,
                            })}
                            {onOpenFabricCalc && renderMenuItem({ label: 'Hitung Yard/Kg Kain', icon: Calculator, onClick: onOpenFabricCalc })}
                            {onOpenBarcodeScanner && renderMenuItem({ label: 'Scan Barcode Gudang', icon: QrCode, onClick: onOpenBarcodeScanner })}
                            {onOpenShippingLabel && renderMenuItem({ label: 'Cetak Label Resi', icon: Truck, onClick: onOpenShippingLabel })}
                            {onOpenSuratJalan && renderMenuItem({ label: 'Bikin Surat Jalan', icon: FileText, onClick: onOpenSuratJalan })}
                            {onOpenReceiptOcr && renderMenuItem({ label: 'Scan AI & Catat Nota', icon: Receipt, onClick: onOpenReceiptOcr })}
                          </>
                        ),
                      })}
                    </div>
                  )}

                  {/* Papan Informasi untuk Seluruh Divisi (Desain, Marketing, Konten, dll) */}
                  <div className="pt-1">
                    {renderAccordionGroup({
                      id: 'informationBoard',
                      label: 'Papan Informasi',
                      icon: Compass,
                      childTabs: ['vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center'],
                      children: (
                        <>
                          {renderMenuItem({ tab: 'vision_mission', label: 'Visi Misi AL HIJAZ', icon: Compass })}
                          {renderMenuItem({ tab: 'meeting_schedule', label: 'Meeting & Libur', icon: BellRing })}
                          {renderMenuItem({ tab: 'daily_activity', label: 'Aktivitas & Logbook', icon: ClipboardList })}
                          {renderMenuItem({ tab: 'feedback_center', label: 'Kotak Aduan & Saran', icon: MessageSquare })}
                        </>
                      ),
                    })}
                  </div>

                  {/* Menu Pengajuan Mandiri Karyawan (Semua Role Karyawan) */}
                  <div className="pt-1">
                    {renderAccordionGroup({
                      id: 'selfService',
                      label: 'Pengajuan Mandiri',
                      icon: UserCheck,
                      badge: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
                      badgeType: 'purple',
                      badgePulse: pendingRequestsCount > 0,
                      childTabs: ['hr_overtime', 'hr_reimburse', 'hr_kasbon'],
                      children: (
                        <>
                          {renderMenuItem({ tab: 'hr_overtime', label: 'Pengajuan Lembur', icon: Clock })}
                          {renderMenuItem({ tab: 'hr_reimburse', label: 'Klaim Reimburse', icon: Receipt })}
                          {renderMenuItem({ tab: 'hr_kasbon', label: 'Kasbon Karyawan', icon: Wallet })}
                          {onOpenSedekah && renderMenuItem({ label: 'Sedekah Rutin Team', icon: Sparkles, onClick: onOpenSedekah })}
                          {onOpenAttendance && renderMenuItem({ label: 'Absen Face ID (Maps)', icon: UserCheck, onClick: onOpenAttendance })}
                        </>
                      ),
                    })}
                  </div>
                </div>
              ) : (
                /* MENU LENGKAP UNTUK OWNER & ADMIN (STRUKTUR EXECUTIVE SAAS) */
                <div className="space-y-4">
                  
                  {/* SEKSI 1: OPERASIONAL */}
                  <div className="space-y-0.5">
                    <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                      Operasional
                    </p>

                    {renderMenuItem({
                      tab: 'dashboard',
                      label: 'Dashboard Overview',
                      icon: LayoutDashboard,
                    })}

                    {renderMenuItem({
                      tab: 'relay',
                      label: 'Rantai Estafet',
                      icon: GitMerge,
                      badge: pendingRelayCount > 0 ? pendingRelayCount : undefined,
                      badgeType: pendingRelayCount > 0 ? 'rose' : undefined,
                      badgePulse: pendingRelayCount > 0
                    })}

                    {renderAccordionGroup({
                      id: 'informationBoard',
                      label: 'Papan Informasi',
                      icon: Compass,
                      childTabs: ['vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center'],
                      children: (
                        <>
                          {renderMenuItem({ tab: 'vision_mission', label: 'Visi Misi AL HIJAZ', icon: Compass })}
                          {renderMenuItem({ tab: 'meeting_schedule', label: 'Meeting & Libur', icon: BellRing })}
                          {renderMenuItem({ tab: 'daily_activity', label: 'Aktivitas & Logbook', icon: ClipboardList })}
                          {renderMenuItem({ tab: 'feedback_center', label: 'Kotak Aduan & Saran', icon: MessageSquare })}
                        </>
                      ),
                    })}
                  </div>

                  {/* SEKSI 2: ALUR PRODUKSI & GUDANG */}
                  <div className="space-y-0.5">
                    <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                      Alur Produksi &amp; Gudang
                    </p>

                    {renderAccordionGroup({
                      id: 'orderManagement',
                      label: 'Order Management',
                      icon: ShoppingBag,
                      childTabs: [
                        'om_order_list',
                        'om_booking_list',
                        'om_budget_list',
                        'om_costing_list',
                        'om_sample_list',
                        'om_production_list',
                        'om_shipment_list',
                      ],
                      children: (
                        <>
                          {renderMenuItem({ tab: 'om_order_list', label: 'Order List', icon: ShoppingBag })}
                          {renderMenuItem({ tab: 'om_booking_list', label: 'Booking List', icon: Calendar })}
                          {renderMenuItem({ tab: 'om_budget_list', label: 'Budget List', icon: Wallet })}
                          {renderMenuItem({ tab: 'om_costing_list', label: 'Costing List', icon: Calculator })}
                          {renderMenuItem({ tab: 'om_sample_list', label: 'Sample List', icon: Scissors })}
                          {renderMenuItem({ tab: 'om_production_list', label: 'Production List', icon: Factory })}
                          {renderMenuItem({ tab: 'om_shipment_list', label: 'Shipment List', icon: Truck })}
                        </>
                      ),
                    })}

                    {renderAccordionGroup({
                      id: 'production',
                      label: 'Produksi & Logistik',
                      icon: Layers,
                      childTabs: ['garment_sop', 'mass_production_forms', 'ruang_produksi', 'production_schedule', 'production', 'production_calendar', 'design_studio', 'tracking', 'inventory', 'mitra_produksi', 'mitra_supplier'],
                      children: (
                        <>
                          {renderMenuItem({ tab: 'garment_sop', label: 'SOP Pabrik & Line (CMT)', icon: Factory })}
                          {renderMenuItem({ tab: 'mass_production_forms', label: 'Form Produksi Massal (14 SOP)', icon: ClipboardList })}
                          {renderMenuItem({ label: 'Monitor TV Line (Andon)', icon: Monitor, onClick: () => window.open('/andon', '_blank') })}
                          {renderMenuItem({ tab: 'ruang_produksi', label: 'Ruang Produksi & Ongkos', icon: Shirt })}
                          {renderMenuItem({ tab: 'production_schedule', label: 'Timeline & Jadwal Produksi', icon: Clock })}
                          {renderMenuItem({ tab: 'production', label: 'Tabel Progres SPK', icon: Table })}
                          {renderMenuItem({ tab: 'production_calendar', label: 'Kalender Deadline SPK', icon: Calendar })}
                          {renderMenuItem({ tab: 'design_studio', label: 'Studio Tim Desain', icon: Palette })}
                          {renderMenuItem({ tab: 'tracking', label: 'Tracking Foto Bukti', icon: Camera })}
                          {onOpenSuratJalan && renderMenuItem({ label: 'Bikin Surat Jalan', icon: FileText, onClick: onOpenSuratJalan })}
                          {onOpenShippingLabel && renderMenuItem({ label: 'Cetak Label Resi', icon: Truck, onClick: onOpenShippingLabel })}
                          {renderMenuItem({ tab: 'inventory', label: 'Gudang & Bahan Baku', icon: Boxes })}
                          {onOpenFabricCalc && renderMenuItem({ label: 'Hitung Kebutuhan Kain', icon: Calculator, onClick: onOpenFabricCalc })}
                          {onOpenBarcodeScanner && renderMenuItem({ label: 'Scan Barcode Gudang', icon: QrCode, onClick: onOpenBarcodeScanner })}
                          {renderMenuItem({ tab: 'mitra_produksi', label: 'Mitra Produksi (CMT)', icon: Scissors })}
                          {renderMenuItem({ tab: 'mitra_supplier', label: 'Mitra Supplier Pabrik', icon: Truck })}
                        </>
                      ),
                    })}

                    {renderAccordionGroup({
                      id: 'manageInventory',
                      label: 'Manage Inventory',
                      icon: Boxes,
                      childTabs: ['mi_units', 'mi_accessories_list', 'mi_accessories_order'],
                      children: (
                        <>
                          {renderMenuItem({ tab: 'mi_units', label: 'Units', icon: Scale })}
                          {renderMenuItem({ tab: 'mi_accessories_list', label: 'Accessories List', icon: Tag })}
                          {renderMenuItem({ tab: 'mi_accessories_order', label: 'Accessories Order', icon: ShoppingBag })}
                        </>
                      ),
                    })}

                    {renderAccordionGroup({
                      id: 'factoryUsers',
                      label: 'User Produksi',
                      icon: Factory,
                      badge: '12',
                      childTabs: ['factory_role_preview'],
                      children: (
                        <>
                          {Object.values(FACTORY_ROLE_CONFIGS).map((cfg) => {
                            const Icon = cfg.icon;
                            const isActive = activeTab === 'factory_role_preview' && selectedFactoryRole === cfg.role;
                            return (
                              <button
                                key={cfg.role}
                                type="button"
                                onClick={() => {
                                  if (onSelectFactoryRole) {
                                    onSelectFactoryRole(cfg.role);
                                  } else {
                                    onTabChange('factory_role_preview');
                                  }
                                  if (onCloseMobile) onCloseMobile();
                                }}
                                className={`w-full flex items-center justify-between px-3.5 py-2.5 md:py-2 rounded-lg text-[15px] md:text-[13.5px] transition-all cursor-pointer group ${
                                  isActive
                                    ? 'bg-orange-600 text-white font-bold shadow-sm'
                                    : 'text-[#D6C7BE] hover:bg-white/[0.08] hover:text-white font-normal'
                                }`}
                              >
                                <span className="flex items-center gap-3 truncate">
                                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-[#A89184] group-hover:text-orange-300'}`} />
                                  <span className="truncate">{cfg.shortName}</span>
                                </span>
                              </button>
                            );
                          })}
                        </>
                      ),
                    })}
                  </div>

                  {/* SEKSI 3: BISNIS, KEUANGAN & HRD */}
                  <div className="space-y-0.5">
                    <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                      Bisnis, Keuangan &amp; HRD
                    </p>

                    {renderAccordionGroup({
                      id: 'marketing',
                      label: 'Marketing & Sales',
                      icon: TrendingUp,
                      childTabs: ['reseller', 'marketing', 'armey_branches'],
                      children: (
                        <>
                          {renderMenuItem({ tab: 'reseller', label: 'Reseller & Kemitraan', icon: Share2 })}
                          {renderMenuItem({ tab: 'marketing', label: 'Ranking Tim Marketing', icon: Award })}
                          {renderMenuItem({ tab: 'armey_branches', label: 'Cabang AL HIJAZ Nasional', icon: Building2 })}
                        </>
                      ),
                    })}

                    {renderAccordionGroup({
                      id: 'finance',
                      label: 'Keuangan & Kas',
                      icon: Wallet,
                      childTabs: ['finance_pnl', 'finance_utang_piutang', 'finance_spk_costing', 'finance_neraca', 'finance_cashflow', 'finance_accounting', 'orders'],
                      children: (
                        <>
                          {renderMenuItem({ tab: 'finance_pnl', label: 'Laporan Laba Rugi (P&L)', icon: FileText })}
                          {renderMenuItem({ tab: 'finance_utang_piutang', label: 'Buku Utang & Piutang (AR/AP)', icon: Wallet })}
                          {renderMenuItem({ tab: 'finance_spk_costing', label: 'Laba Rugi per SPK (Costing)', icon: Scale })}
                          {renderMenuItem({ tab: 'finance_neraca', label: 'Neraca Keuangan', icon: Building2 })}
                          {renderMenuItem({ tab: 'finance_cashflow', label: 'Cash Flow & Arus Kas', icon: DollarSign })}
                          {renderMenuItem({ tab: 'finance_accounting', label: 'Accounting & Buku Kas', icon: Receipt })}
                          {renderMenuItem({ tab: 'orders', label: 'Invoice & Tagihan DP', icon: ShoppingBag })}
                          {onOpenReceiptOcr && renderMenuItem({ label: 'AI Scan OCR Nota', icon: Sparkles, onClick: onOpenReceiptOcr })}
                        </>
                      ),
                    })}

                    {renderAccordionGroup({
                      id: 'hr',
                      label: 'HRD & Karyawan',
                      icon: Users,
                      badge: pendingRequestsCount > 0 ? `${pendingRequestsCount}` : undefined,
                      badgeType: 'purple',
                      badgePulse: pendingRequestsCount > 0,
                      childTabs: ['hr_employees', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'hr_attendance', 'hr_payroll', 'hrd_kpi', 'employee_calendar'],
                      children: (
                        <>
                          {renderMenuItem({ tab: 'hr_employees', label: 'Data Karyawan', icon: Users })}
                          {/* Sub-accordion: Pengajuan Karyawan */}
                          {renderAccordionGroup({
                            id: 'employeeRequests',
                            label: 'Pengajuan Karyawan',
                            icon: Receipt,
                            badge: pendingRequestsCount > 0 ? `${pendingRequestsCount}` : undefined,
                            badgeType: 'rose',
                            badgePulse: pendingRequestsCount > 0,
                            childTabs: ['hr_overtime', 'hr_reimburse', 'hr_kasbon'],
                            isNested: true,
                            children: (
                              <>
                                {renderMenuItem({ tab: 'hr_overtime', label: 'Pengajuan Lembur', icon: Clock })}
                                {renderMenuItem({ tab: 'hr_reimburse', label: 'Klaim Reimburse', icon: Receipt })}
                                {renderMenuItem({ tab: 'hr_kasbon', label: 'Kasbon Karyawan', icon: Wallet })}
                              </>
                            ),
                          })}
                          {onOpenAttendance && renderMenuItem({ label: 'Absensi Face ID (Maps)', icon: UserCheck, onClick: onOpenAttendance })}
                          {renderMenuItem({ tab: 'hr_attendance', label: 'Riwayat & Denda Presensi', icon: UserCheck })}
                          {renderMenuItem({ tab: 'hr_payroll', label: 'Payroll & Slip Gaji', icon: Wallet })}
                          {renderMenuItem({ tab: 'hrd_kpi', label: 'Penilaian KPI & Sanksi', icon: Target })}
                          {renderMenuItem({ tab: 'employee_calendar', label: 'Kalender Kerja & Libur', icon: Calendar })}
                          {onOpenSedekah && renderMenuItem({ label: 'Sedekah Rutin Team', icon: Sparkles, onClick: onOpenSedekah })}
                        </>
                      ),
                    })}

                    {renderAccordionGroup({
                      id: 'owner',
                      label: isOwner ? 'Eksklusif CEO / Owner' : 'Eksklusif Manajemen',
                      icon: Sparkles,
                      childTabs: ['bardi_cctv', 'armey_ai', 'owner_commission', 'field_radar', 'customer_database'],
                      children: (
                        <>
                          {isOwner && renderMenuItem({
                            tab: 'bardi_cctv',
                            label: 'CCTV Bardi Pabrik',
                            icon: Video,
                          })}
                          {isOwner && renderMenuItem({
                            tab: 'armey_ai',
                            label: 'Asisten CEO AI 360°',
                            icon: Bot,
                          })}
                          {isOwner && renderMenuItem({
                            tab: 'owner_commission',
                            label: 'Komisi Sales & Marketing',
                            icon: DollarSign,
                          })}
                          {renderMenuItem({
                            tab: 'customer_database',
                            label: 'Database Konsumen CRM',
                            icon: Database,
                          })}
                          {isOwner && onOpenMasterData && renderMenuItem({
                            label: 'Master Data & HPP',
                            icon: Layers,
                            onClick: onOpenMasterData,
                          })}
                        </>
                      ),
                    })}
                  </div>

                </div>
              )}
            </>
          )}
        </div>

        {/* Quick Action Footer: Aplikasi Mobile, Pengaturan Sistem & Logout (Clean Whitespace) */}
        <div className="space-y-1 pt-3 mt-4 border-t border-white/10 relative z-10">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('armey_open_pwa_modal'));
              }
            }}
            className="group flex w-full items-center justify-between rounded-xl px-3.5 py-3 md:py-2.5 text-[15.5px] md:text-[14px] transition-all cursor-pointer select-none text-white/90 hover:text-white hover:bg-white/[0.08] font-normal"
            title="Pasang Aplikasi ALHIJAZ ERP di HP Android / iPhone"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Smartphone className="h-[18px] w-[18px] shrink-0 text-white/65 group-hover:text-white" />
              <span>Pasang Aplikasi HP</span>
            </div>
          </button>

          {isAdminOrOwner && renderMenuItem({
            tab: 'system_settings',
            label: 'Pengaturan Sistem ERP',
            icon: Settings,
          })}

          {/* Tombol Logout Akun */}
          <button
            type="button"
            onClick={() => {
              if (confirm('Apakah Anda yakin ingin keluar (Logout) dari akun ini?')) {
                if (onLogout) {
                  onLogout();
                } else if (typeof window !== 'undefined') {
                  localStorage.removeItem('armey_is_user_authenticated');
                  localStorage.removeItem('armey_authenticated_employee_id');
                  localStorage.removeItem('armey_auth_division');
                  document.cookie = 'armey_is_user_authenticated=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict';
                  window.location.reload();
                }
              }
            }}
            className="flex w-full items-center justify-between rounded-xl px-3.5 py-3 md:py-2.5 text-[15.5px] md:text-[14px] font-bold text-rose-200 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/25 transition-all cursor-pointer text-left group mt-2"
            title="Keluar dari akun aplikasi ALHIJAZ ERP"
          >
            <span className="flex items-center gap-2.5">
              <LogOut className="h-4 w-4 text-rose-300 shrink-0 group-hover:-translate-x-0.5 transition-transform" />
              <span>Logout Akun</span>
            </span>
          </button>
        </div>
      </aside>
    </>
  );
};
