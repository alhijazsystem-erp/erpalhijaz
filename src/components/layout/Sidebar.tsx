'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  BarChart3,
  Layers,
  Shirt,
  ShoppingBag,
  Boxes,
  Wallet,
  Users,
  TrendingUp,
  GitMerge,
  Sparkles,
  Camera,
  FileText,
  Bot,
  Database,
  DollarSign,
  Clock,
  Receipt,
  Award,
  Target,
  QrCode,
  UserCheck,
  Calendar,
  Palette,
  Video,
  Calculator,
  Truck,
  Scissors,
  Compass,
  Building2,
  BellRing,
  ClipboardList,
  Smartphone,
  Table,
  X,
  LogOut,
  Search,
  Tag,
  Scale,
  Settings,
  Factory,
  Monitor,
  ChevronRight,
  CalendarCheck,
  Workflow,
  ScanFace,
  Banknote,
} from 'lucide-react';
import { UserRole } from '@/lib/types';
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
  | 'marketing_sales_hub'
  | 'mkt_dashboard'
  | 'mkt_tracking_calendar'
  | 'mkt_quotation'
  | 'mkt_po_fix_order'
  | 'mkt_buyer_brand'
  | 'mkt_ar_pnl'
  | 'marketing'
  | 'content_creator'
  | 'reseller'
  | 'armey_ai'
  | 'customer_database'
  | 'feedback_center'
  | 'finance_cashflow'
  | 'purchasing_data'
  | 'purchasing_suite'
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
  | 'pre_production_prep'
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

export const TAB_DISPLAY_LABELS: Partial<Record<ActiveTab, string>> = {
  dashboard: 'Dashboard',
  relay: 'Rantai Estafet',
  marketing_sales_hub: 'Gerbang Sales & Marketing',
  mkt_dashboard: 'Dashboard Marketing',
  mkt_tracking_calendar: 'Order Tracking & Delivery',
  mkt_quotation: 'Quotation / Waiting List',
  mkt_po_fix_order: 'PO / Fix Order (Matrix)',
  mkt_buyer_brand: 'Master Buyer & Brand',
  mkt_ar_pnl: 'Monitoring AR & P&L PO',
  marketing: 'Ranking Marketing',
  customer_database: 'Database Buyer & CRM',
  om_order_list: 'Order List',
  om_booking_list: 'Booking List',
  om_budget_list: 'Budget List',
  om_costing_list: 'Costing List',
  om_sample_list: 'Sample List',
  om_production_list: 'Production List',
  om_shipment_list: 'Shipment List',
  garment_sop: 'Alur Persiapan & SOP CMT',
  pre_production_prep: 'Pra-Produksi & Kelengkapan SPK',
  mass_production_forms: 'Form Produksi Massal (14 SOP)',
  ruang_produksi: 'Ruang Produksi & Ongkos',
  production_schedule: 'Timeline & Jadwal Produksi',
  production: 'Tabel Progres SPK',
  production_calendar: 'Kalender Deadline SPK',
  design_studio: 'Studio Tim Desain',
  tracking: 'Tracking Foto Bukti',
  inventory: 'Gudang & Bahan Baku',
  mi_units: 'Satuan (Units)',
  mi_accessories_list: 'Daftar Aksesoris',
  mi_accessories_order: 'Order Aksesoris',
  mitra_produksi: 'Mitra Produksi (CMT)',
  mitra_supplier: 'Mitra Supplier Pabrik',
  purchasing_expenses: 'Belanja Purchasing',
  purchasing_data: 'Data Belanja',
  purchasing_suite: 'Purchasing (PR, PO & Tracking)',
  finance_pnl: 'Laporan Laba Rugi (P&L)',
  finance_utang_piutang: 'Utang & Piutang (AR/AP)',
  finance_spk_costing: 'Laba Rugi per SPK',
  finance_neraca: 'Neraca Keuangan',
  finance_cashflow: 'Cash Flow & Arus Kas',
  finance_accounting: 'Accounting & Buku Kas',
  orders: 'Invoice & Tagihan DP',
  hr_employees: 'Data Karyawan',
  hr_attendance: 'Riwayat Presensi',
  hr_payroll: 'Payroll & Slip Gaji',
  hrd_kpi: 'KPI & Sanksi',
  hr_overtime: 'Pengajuan Lembur',
  hr_reimburse: 'Klaim Reimburse',
  hr_kasbon: 'Kasbon Karyawan',
  employee_calendar: 'Kalender Kerja & Libur',
  vision_mission: 'Visi Misi AL HIJAZ',
  meeting_schedule: 'Meeting & Libur',
  daily_activity: 'Aktivitas & Logbook',
  bardi_cctv: 'CCTV Bardi Pabrik',
  armey_ai: 'Asisten CEO AI 360°',
  owner_commission: 'Komisi Sales & Marketing',
  system_settings: 'Pengaturan Sistem',
  role_update: 'Update Data Divisi',
  factory_role_preview: 'Workspace Divisi Pabrik',
};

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

type TileTone = 'green' | 'blue' | 'purple' | 'orange';

interface RailTileItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: TileTone;
  tab?: ActiveTab;
  onClick?: () => void;
  badge?: string | number;
}

interface RailCategory {
  id: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  directTab?: ActiveTab;
  href?: string;
  badge?: string | number;
  tiles: RailTileItem[];
}

const TILE_BASE_CLASS =
  'group bg-orange-50/75 border-orange-200/80 text-orange-900 hover:bg-orange-100/80 hover:border-orange-300 hover:text-orange-950 hover:shadow-xs';

const TILE_ACTIVE_CLASS =
  'group bg-orange-600 border-orange-600 text-white shadow-sm';

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange: rawOnTabChange,
  currentRole,
  pendingRelayCount = 0,
  onOpenAttendance,
  onOpenBarcodeScanner,
  onOpenFabricCalc,
  onOpenMasterData,
  onOpenSuratJalan,
  onOpenReceiptOcr,
  onOpenShippingLabel,
  isCollapsed = false,
  isMobileOpen = false,
  onCloseMobile,
  onLogout,
  selectedFactoryRole = null,
  onSelectFactoryRole,
}) => {
  const [openFlyoutId, setOpenFlyoutId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const [hoveredTooltip, setHoveredTooltip] = useState<{
    title: string;
    subtitle?: string;
    shortcut?: string;
    hasSubmenu?: boolean;
    top: number;
  } | null>(null);

  const pathname = usePathname();
  const router = useRouter();
  const navScrollRef = useRef<HTMLDivElement | null>(null);

  const isOwner = currentRole === 'owner';
  const isAdminOrOwner = currentRole === 'owner' || currentRole === 'admin';
  const isFactoryRole = isFactoryWorkspaceRole(currentRole);

  // Deteksi apakah daftar menu di tengah bisa di-scroll ke bawah (untuk gradasi tepi bawah)
  const updateScrollFade = useCallback(() => {
    const el = navScrollRef.current;
    if (!el) return;
    const remaining = el.scrollHeight - el.scrollTop - el.clientHeight;
    setCanScrollDown(remaining > 4);
  }, []);

  useEffect(() => {
    updateScrollFade();
    window.addEventListener('resize', updateScrollFade);
    return () => window.removeEventListener('resize', updateScrollFade);
  }, [updateScrollFade, currentRole, isCollapsed]);

  useEffect(() => {
    if (isCollapsed) {
      setOpenFlyoutId(null);
      setSearchOpen(false);
      setHoveredTooltip(null);
    }
  }, [isCollapsed]);

  // Pintasan keyboard Ctrl+K / Cmd+K untuk buka Quick Search & Escape untuk tutup pop-up / drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpenFlyoutId(null);
        setHoveredTooltip(null);
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (logoutConfirmOpen) {
          setLogoutConfirmOpen(false);
        } else if (searchOpen) {
          setSearchOpen(false);
        } else if (openFlyoutId) {
          setOpenFlyoutId(null);
        } else if (isMobileOpen && onCloseMobile) {
          onCloseMobile();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [logoutConfirmOpen, searchOpen, openFlyoutId, isMobileOpen, onCloseMobile]);

  const showRailTooltip = (
    e: React.MouseEvent<HTMLElement>,
    data: { title: string; subtitle?: string; shortcut?: string; hasSubmenu?: boolean }
  ) => {
    if (openFlyoutId || searchOpen) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredTooltip({
      ...data,
      top: rect.top + rect.height / 2,
    });
  };

  const hideRailTooltip = () => setHoveredTooltip(null);

  useEffect(() => {
    if (!isAdminOrOwner) return;
    let active = true;
    const fetchPending = async () => {
      try {
        const res = await fetch('/api/hr/requests');
        if (res.ok && active) {
          const data = await res.json();
          if (data.success && Array.isArray(data.requests)) {
            setPendingRequestsCount(
              data.requests.filter((r: { status?: string }) => r.status === 'PENDING').length
            );
          }
        }
      } catch {
        // ignore network error
      }
    };
    fetchPending();
    const timer = setInterval(fetchPending, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [isAdminOrOwner]);

  const handleSelectTab = (tab: ActiveTab) => {
    rawOnTabChange(tab);
    setOpenFlyoutId(null);
    setSearchOpen(false);
    if (onCloseMobile) onCloseMobile();
  };

  const handleNavigateHref = (href: string) => {
    setOpenFlyoutId(null);
    setSearchOpen(false);
    if (onCloseMobile) onCloseMobile();
    router.push(href);
  };

  const handleRunAction = (fn?: () => void) => {
    setOpenFlyoutId(null);
    setSearchOpen(false);
    if (onCloseMobile) onCloseMobile();
    if (fn) fn();
  };

  const categories: RailCategory[] = useMemo(() => {
    if (isFactoryRole) {
      return [
        {
          id: 'dashboard',
          shortLabel: 'Beranda',
          title: 'Dashboard Divisi',
          subtitle: 'Ringkasan kerja harian',
          icon: LayoutDashboard,
          directTab: 'dashboard',
          tiles: [],
        },
        {
          id: 'role_update',
          shortLabel: 'Update',
          title: 'Update Data Produksi',
          subtitle: 'Input progres & QC divisi',
          icon: Factory,
          directTab: 'role_update',
          tiles: [],
        },
        {
          id: 'relay',
          shortLabel: 'Estafet',
          title: 'Rantai Estafet',
          subtitle: 'Antrean pekerjaan masuk',
          icon: GitMerge,
          directTab: 'relay',
          badge: pendingRelayCount > 0 ? pendingRelayCount : undefined,
          tiles: [],
        },
        {
          id: 'produksi_sop',
          shortLabel: 'SOP',
          title: 'SOP & Form Produksi',
          subtitle: 'Alur Persiapan & 14 Form SOP',
          icon: ClipboardList,
          tiles: [
            { id: 'prep', label: 'Pra-Produksi & Kelengkapan SPK', icon: ClipboardList, tab: 'pre_production_prep', tone: 'orange' },
            { id: 'sop', label: 'Alur Persiapan & SOP CMT', icon: Factory, tab: 'garment_sop', tone: 'green' },
            { id: 'f14', label: 'Form Produksi Massal (14 SOP)', icon: ClipboardList, tab: 'mass_production_forms', tone: 'blue' },
            { id: 'andon', label: 'Monitor TV Line (Andon)', icon: Monitor, onClick: () => window.open('/andon', '_blank'), tone: 'purple' },
          ],
        },
        {
          id: 'info_hr',
          shortLabel: 'Karyawan',
          title: 'Informasi & Pengajuan',
          subtitle: 'Absensi, lembur & jadwal',
          icon: Users,
          tiles: [
            ...(onOpenAttendance ? [{ id: 'absen', label: 'Absen Face ID (Maps)', icon: UserCheck, onClick: onOpenAttendance, tone: 'green' as TileTone }] : []),
            { id: 'lembur', label: 'Pengajuan Lembur', icon: Clock, tab: 'hr_overtime', tone: 'green' },
            { id: 'reimb', label: 'Klaim Reimburse', icon: Receipt, tab: 'hr_reimburse', tone: 'green' },
            { id: 'kasbon', label: 'Kasbon Karyawan', icon: Wallet, tab: 'hr_kasbon', tone: 'green' },
            { id: 'visi', label: 'Visi Misi AL HIJAZ', icon: Compass, tab: 'vision_mission', tone: 'blue' },
            { id: 'meet', label: 'Meeting & Libur', icon: BellRing, tab: 'meeting_schedule', tone: 'blue' },
            { id: 'log', label: 'Aktivitas & Logbook', icon: ClipboardList, tab: 'daily_activity', tone: 'purple' },
          ],
        },
      ];
    }

    if (!isAdminOrOwner) {
      const roleCats: RailCategory[] = [
        {
          id: 'dashboard',
          shortLabel: 'Beranda',
          title: 'Dashboard Divisi',
          subtitle: 'Ringkasan kerja',
          icon: LayoutDashboard,
          directTab: 'dashboard',
          tiles: [],
        },
        {
          id: 'relay',
          shortLabel: 'Estafet',
          title: 'Rantai Estafet',
          subtitle: 'Tugas lintas divisi',
          icon: GitMerge,
          directTab: 'relay',
          badge: pendingRelayCount > 0 ? pendingRelayCount : undefined,
          tiles: [],
        },
      ];

      if (currentRole === 'marketing' || currentRole === 'digital_marketing') {
        roleCats.push({
          id: 'marketing',
          shortLabel: 'Marketing',
          title: 'Gerbang Sales & Marketing',
          subtitle: 'Quotation CMT, PO Matrix, Master Buyer/Brand & AR',
          icon: TrendingUp,
          tiles: [
            { id: 'm_dash', label: 'Dashboard Marketing', icon: LayoutDashboard, tab: 'mkt_dashboard', tone: 'orange' },
            { id: 'm_byr', label: '1. Master Buyer & Brand', icon: Users, tab: 'mkt_buyer_brand', tone: 'blue' },
            { id: 'm_quo', label: '2. Quotation / Waiting List', icon: ClipboardList, tab: 'mkt_quotation', tone: 'green' },
            { id: 'm_po', label: '3. PO / Fix Order (Matrix)', icon: FileText, tab: 'mkt_po_fix_order', tone: 'green' },
            { id: 'm_smp', label: '4. List Sampel', icon: Scissors, tab: 'om_sample_list', tone: 'green' },
            { id: 'm_book', label: '5. Booking List', icon: Calendar, tab: 'om_booking_list', tone: 'green' },
            { id: 'm_ord', label: '6. Order List', icon: ShoppingBag, tab: 'om_order_list', tone: 'green' },
            { id: 'm_trk', label: '7. Order Tracking & Delivery', icon: Calendar, tab: 'mkt_tracking_calendar', tone: 'purple' },
            { id: 'm_ar', label: '8. Monitoring AR & P&L PO', icon: Wallet, tab: 'mkt_ar_pnl', tone: 'orange' },
            { id: 'm_rank', label: '9. Ranking Tim Marketing', icon: Award, tab: 'marketing', tone: 'purple' },
            { id: 'm_sop', label: 'Alur Persiapan & SOP CMT', icon: Factory, tab: 'garment_sop', tone: 'orange' },
          ],
        });
      }

      if (currentRole === 'desain') {
        roleCats.push({
          id: 'desain',
          shortLabel: 'Desain',
          title: 'Studio Tim Desain',
          subtitle: 'Mockup & Approval SPK',
          icon: Palette,
          directTab: 'design_studio',
          tiles: [],
        });
      }

      if (currentRole === 'purchasing' || currentRole === 'shipping') {
        roleCats.push({
          id: 'gudang',
          shortLabel: 'Gudang',
          title: 'Logistik & Belanja Bahan',
          subtitle: 'Stok, barcode & surat jalan',
          icon: Boxes,
          tiles: [
            { id: 'pur_suite', label: 'Purchasing (PR, PO & Tracking)', icon: FileText, tab: 'purchasing_suite', tone: 'orange' },
            { id: 'pur_data', label: 'Data Belanja', icon: ClipboardList, tab: 'purchasing_data', tone: 'blue' },
            { id: 'pur', label: 'Pengeluaran Belanja', icon: ShoppingBag, tab: 'purchasing_expenses', tone: 'green' },
            { id: 'inv', label: 'Gudang & Bahan Baku', icon: Boxes, tab: 'inventory', tone: 'blue' },
            ...(onOpenFabricCalc ? [{ id: 'calc', label: 'Hitung Kebutuhan Kain', icon: Calculator, onClick: onOpenFabricCalc, tone: 'purple' as TileTone }] : []),
            ...(onOpenBarcodeScanner ? [{ id: 'qr', label: 'Scan Barcode Gudang', icon: QrCode, onClick: onOpenBarcodeScanner, tone: 'green' as TileTone }] : []),
            ...(onOpenSuratJalan ? [{ id: 'sj', label: 'Bikin Surat Jalan', icon: FileText, onClick: onOpenSuratJalan, tone: 'green' as TileTone }] : []),
            ...(onOpenShippingLabel ? [{ id: 'resi', label: 'Cetak Label Resi', icon: Truck, onClick: onOpenShippingLabel, tone: 'orange' as TileTone }] : []),
          ],
        });
      }

      roleCats.push({
        id: 'self_service',
        shortLabel: 'Mandiri',
        title: 'Informasi & Pengajuan',
        subtitle: 'Absensi, lembur & info',
        icon: Users,
        tiles: [
          ...(onOpenAttendance ? [{ id: 'absen', label: 'Absen Face ID (Maps)', icon: UserCheck, onClick: onOpenAttendance, tone: 'green' as TileTone }] : []),
          { id: 'lembur', label: 'Pengajuan Lembur', icon: Clock, tab: 'hr_overtime', tone: 'green' },
          { id: 'reimb', label: 'Klaim Reimburse', icon: Receipt, tab: 'hr_reimburse', tone: 'green' },
          { id: 'kasbon', label: 'Kasbon Karyawan', icon: Wallet, tab: 'hr_kasbon', tone: 'green' },
          { id: 'visi', label: 'Visi Misi AL HIJAZ', icon: Compass, tab: 'vision_mission', tone: 'blue' },
          { id: 'meet', label: 'Meeting & Libur', icon: BellRing, tab: 'meeting_schedule', tone: 'blue' },
        ],
      });

      return roleCats;
    }

    // OWNER & ADMIN: ACCURATE-STYLE MODULAR RAIL CATEGORIES
    return [
      {
        id: 'dashboard',
        shortLabel: 'Dashboard',
        title: 'Dashboard Overview',
        subtitle: 'Ringkasan eksekutif real-time',
        icon: LayoutDashboard,
        directTab: 'dashboard',
        tiles: [],
      },
      {
        id: 'relay',
        shortLabel: 'Estafet',
        title: 'Rantai Estafet',
        subtitle: 'Monitoring alur lintas divisi',
        icon: GitMerge,
        directTab: 'relay',
        badge: pendingRelayCount > 0 ? pendingRelayCount : undefined,
        tiles: [],
      },
      {
        id: 'marketing',
        shortLabel: 'Marketing',
        title: 'Gerbang Sales & Marketing',
        subtitle: 'Quotation CMT, PO Matrix, Master Buyer/Brand & AR',
        icon: TrendingUp,
        tiles: [
          { id: 'm_dash', label: 'Dashboard Marketing', icon: LayoutDashboard, tab: 'mkt_dashboard', tone: 'orange' },
          { id: 'm_byr', label: '1. Master Buyer & Brand', icon: Users, tab: 'mkt_buyer_brand', tone: 'blue' },
          { id: 'm_quo', label: '2. Quotation / Waiting List', icon: ClipboardList, tab: 'mkt_quotation', tone: 'green' },
          { id: 'm_po', label: '3. PO / Fix Order (Matrix)', icon: FileText, tab: 'mkt_po_fix_order', tone: 'green' },
          { id: 'm_smp', label: '4. List Sampel', icon: Scissors, tab: 'om_sample_list', tone: 'green' },
          { id: 'm_book', label: '5. Booking List', icon: Calendar, tab: 'om_booking_list', tone: 'green' },
          { id: 'm_ord', label: '6. Order List', icon: ShoppingBag, tab: 'om_order_list', tone: 'green' },
          { id: 'm_trk', label: '7. Order Tracking & Delivery', icon: Truck, tab: 'mkt_tracking_calendar', tone: 'purple' },
          { id: 'm_ar', label: '8. Monitoring AR & P&L PO', icon: Wallet, tab: 'mkt_ar_pnl', tone: 'orange' },
          { id: 'm_rank', label: '9. Ranking Tim Marketing', icon: Award, tab: 'marketing', tone: 'purple' },
        ],
      },
      {
        id: 'ppic',
        shortLabel: 'Order & PPIC',
        title: 'Persiapan, Costing & PPIC',
        subtitle: 'Alur Persiapan, BOM, Budget, Jadwal & Produksi',
        icon: ShoppingBag,
        tiles: [
          { id: 'p_prep', label: '0. Pra-Produksi & Kelengkapan SPK', icon: ClipboardList, tab: 'pre_production_prep', tone: 'orange' },
          { id: 'p_sop', label: '1. Alur Persiapan & SOP CMT', icon: Workflow, tab: 'garment_sop', tone: 'orange' },
          { id: 'p_cos', label: '2. Costing List & HPP', icon: Calculator, tab: 'om_costing_list', tone: 'green' },
          { id: 'p_bud', label: '3. Budget List (RAB)', icon: Wallet, tab: 'om_budget_list', tone: 'green' },
          { id: 'p_smp', label: '4. Sample List', icon: Scissors, tab: 'om_sample_list', tone: 'green' },
          { id: 'p_sch', label: '5. Timeline & Jadwal Line', icon: Clock, tab: 'production_schedule', tone: 'blue' },
          { id: 'p_cal', label: '6. Kalender Deadline SPK', icon: Calendar, tab: 'production_calendar', tone: 'blue' },
          { id: 'p_prd', label: '7. Production List', icon: Factory, tab: 'om_production_list', tone: 'purple' },
          { id: 'p_shp', label: '8. Shipment List', icon: Truck, tab: 'om_shipment_list', tone: 'purple' },
        ],
      },
      {
        id: 'produksi',
        shortLabel: 'Produksi',
        title: 'Lantai Produksi, QC & Desain',
        subtitle: 'Form 14 SOP, Andon TV, Foto Bukti & 12 Role',
        icon: Factory,
        tiles: [
          { id: 'pr_14', label: 'Form Produksi Massal (14 SOP)', icon: ClipboardList, tab: 'mass_production_forms', tone: 'green' },
          { id: 'pr_rg', label: 'Ruang Produksi & Ongkos', icon: Shirt, tab: 'ruang_produksi', tone: 'green' },
          { id: 'pr_tb', label: 'Tabel Progres SPK', icon: Table, tab: 'production', tone: 'purple' },
          { id: 'pr_ds', label: 'Studio Tim Desain', icon: Palette, tab: 'design_studio', tone: 'blue' },
          { id: 'pr_ft', label: 'Tracking Foto Bukti', icon: Camera, tab: 'tracking', tone: 'purple' },
          { id: 'pr_tv', label: 'Monitor TV Line (Andon)', icon: Monitor, onClick: () => window.open('/andon', '_blank'), tone: 'orange' },
          ...(onSelectFactoryRole
            ? Object.values(FACTORY_ROLE_CONFIGS).map((cfg) => ({
                id: `role_${cfg.role}`,
                label: `Role: ${cfg.shortName}`,
                icon: cfg.icon,
                onClick: () => onSelectFactoryRole(cfg.role),
                tone: 'blue' as TileTone,
              }))
            : []),
        ],
      },
      {
        id: 'gudang',
        shortLabel: 'Logistik',
        title: 'Logistik & Belanja Bahan',
        subtitle: 'Data belanja RAB, kas keluar, stok bahan & kirim',
        icon: Boxes,
        tiles: [
          { id: 'g_pur_suite', label: 'Purchasing (PR, PO & Tracking)', icon: FileText, tab: 'purchasing_suite', tone: 'orange' },
          { id: 'g_data_belanja', label: 'Data Belanja', icon: ClipboardList, tab: 'purchasing_data', tone: 'blue' },
          { id: 'g_exp', label: 'Pengeluaran Belanja', icon: ShoppingBag, tab: 'purchasing_expenses', tone: 'green' },
          { id: 'g_inv', label: 'Gudang & Bahan Baku', icon: Boxes, tab: 'inventory', tone: 'green' },
          { id: 'g_aco', label: 'Accessories Order', icon: ShoppingBag, tab: 'mi_accessories_order', tone: 'green' },
          { id: 'g_acl', label: 'Accessories List', icon: Tag, tab: 'mi_accessories_list', tone: 'blue' },
          { id: 'g_uni', label: 'Units / Satuan Barang', icon: Scale, tab: 'mi_units', tone: 'blue' },
          { id: 'g_cmt', label: 'Mitra Produksi (CMT)', icon: Scissors, tab: 'mitra_produksi', tone: 'blue' },
          { id: 'g_sup', label: 'Mitra Supplier Pabrik', icon: Building2, tab: 'mitra_supplier', tone: 'blue' },
          ...(onOpenFabricCalc ? [{ id: 'g_calc', label: 'Hitung Kebutuhan Kain', icon: Calculator, onClick: onOpenFabricCalc, tone: 'purple' as TileTone }] : []),
          ...(onOpenBarcodeScanner ? [{ id: 'g_qr', label: 'Scan Barcode Gudang', icon: QrCode, onClick: onOpenBarcodeScanner, tone: 'green' as TileTone }] : []),
          ...(onOpenSuratJalan ? [{ id: 'g_sj', label: 'Bikin Surat Jalan', icon: FileText, onClick: onOpenSuratJalan, tone: 'purple' as TileTone }] : []),
          ...(onOpenShippingLabel ? [{ id: 'g_resi', label: 'Cetak Label Resi', icon: Truck, onClick: onOpenShippingLabel, tone: 'purple' as TileTone }] : []),
        ],
      },
      {
        id: 'keuangan',
        shortLabel: 'Keuangan',
        title: 'Keuangan, Kas & Akuntansi',
        subtitle: 'P&L, AR/AP, Cash Flow, Neraca & Invoice',
        icon: Wallet,
        tiles: [
          { id: 'f_ord', label: 'Invoice & Tagihan DP', icon: ShoppingBag, tab: 'orders', tone: 'green' },
          { id: 'f_cf', label: 'Cash Flow & Arus Kas', icon: DollarSign, tab: 'finance_cashflow', tone: 'green' },
          { id: 'f_acc', label: 'Accounting & Buku Kas', icon: Receipt, tab: 'finance_accounting', tone: 'green' },
          { id: 'f_ar', label: 'Utang & Piutang (AR/AP)', icon: Wallet, tab: 'finance_utang_piutang', tone: 'blue' },
          { id: 'f_pnl', label: 'Laporan Laba Rugi (P&L)', icon: FileText, tab: 'finance_pnl', tone: 'purple' },
          { id: 'f_spk', label: 'Laba Rugi per SPK', icon: Scale, tab: 'finance_spk_costing', tone: 'purple' },
          { id: 'f_ner', label: 'Neraca Keuangan', icon: Building2, tab: 'finance_neraca', tone: 'purple' },
          ...(onOpenReceiptOcr ? [{ id: 'f_ocr', label: 'AI Scan OCR Nota', icon: Sparkles, onClick: onOpenReceiptOcr, tone: 'orange' as TileTone }] : []),
        ],
      },
      {
        id: 'hrd',
        shortLabel: 'HRD',
        title: 'HRD, Absensi & Payroll',
        subtitle: 'Karyawan, lembur, gaji & KPI',
        icon: Users,
        badge: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
        tiles: [
          { id: 'h_emp', label: 'Data Karyawan', icon: Users, tab: 'hr_employees', tone: 'blue' },
          { id: 'h_cal', label: 'Kalender Kerja & Libur', icon: Calendar, tab: 'employee_calendar', tone: 'blue' },
          ...(onOpenAttendance ? [{ id: 'h_face', label: 'Absensi Face ID (Maps)', icon: ScanFace, onClick: onOpenAttendance, tone: 'green' as TileTone }] : []),
          { id: 'h_att', label: 'Riwayat & Denda Presensi', icon: UserCheck, tab: 'hr_attendance', tone: 'purple' },
          { id: 'h_pay', label: 'Payroll & Slip Gaji', icon: Banknote, tab: 'hr_payroll', tone: 'green' },
          { id: 'h_kpi', label: 'Penilaian KPI & Sanksi', icon: Target, tab: 'hrd_kpi', tone: 'purple' },
          { id: 'h_ot', label: 'Pengajuan Lembur', icon: Clock, tab: 'hr_overtime', tone: 'orange' },
          { id: 'h_rm', label: 'Klaim Reimburse', icon: Receipt, tab: 'hr_reimburse', tone: 'orange' },
          { id: 'h_kb', label: 'Kasbon Karyawan', icon: Wallet, tab: 'hr_kasbon', tone: 'orange' },
        ],
      },
      {
        id: 'ceo_info',
        shortLabel: 'CEO & Info',
        title: 'Eksklusif CEO, Info & Sistem',
        subtitle: 'AI, CCTV, Master HPP & Pengaturan',
        icon: Sparkles,
        tiles: [
          ...(isOwner ? [{ id: 'c_ai', label: 'Asisten CEO AI 360°', icon: Bot, tab: 'armey_ai' as ActiveTab, tone: 'orange' as TileTone }] : []),
          ...(isOwner ? [{ id: 'c_cctv', label: 'CCTV Bardi Pabrik', icon: Video, tab: 'bardi_cctv' as ActiveTab, tone: 'purple' as TileTone }] : []),
          ...(isOwner ? [{ id: 'c_kom', label: 'Komisi Sales & Marketing', icon: DollarSign, tab: 'owner_commission' as ActiveTab, tone: 'purple' as TileTone }] : []),
          ...(isOwner && onOpenMasterData ? [{ id: 'c_hpp', label: 'Master Data & HPP', icon: Layers, onClick: onOpenMasterData, tone: 'blue' as TileTone }] : []),
          { id: 'c_vis', label: 'Visi Misi AL HIJAZ', icon: Compass, tab: 'vision_mission', tone: 'blue' },
          { id: 'c_mt', label: 'Meeting & Libur', icon: BellRing, tab: 'meeting_schedule', tone: 'blue' },
          { id: 'c_log', label: 'Aktivitas & Logbook', icon: ClipboardList, tab: 'daily_activity', tone: 'green' },
          { id: 'c_pwa', label: 'Pasang Aplikasi HP', icon: Smartphone, onClick: () => window.dispatchEvent(new CustomEvent('armey_open_pwa_modal')), tone: 'green' },
          { id: 'c_set', label: 'Pengaturan Sistem ERP', icon: Settings, tab: 'system_settings', tone: 'purple' },
        ],
      },
    ];
  }, [
    isFactoryRole,
    isAdminOrOwner,
    isOwner,
    currentRole,
    pendingRelayCount,
    pendingRequestsCount,
    onOpenAttendance,
    onOpenBarcodeScanner,
    onOpenFabricCalc,
    onOpenMasterData,
    onOpenSuratJalan,
    onOpenReceiptOcr,
    onOpenShippingLabel,
    onSelectFactoryRole,
  ]);

  const activeCategory = useMemo(
    () => categories.find((cat) => cat.id === openFlyoutId) || null,
    [categories, openFlyoutId]
  );

  const allSearchTiles = useMemo(() => {
    const out: RailTileItem[] = [];
    categories.forEach((cat) => {
      if (cat.href) {
        out.push({
          id: `href_${cat.id}`,
          label: cat.title,
          icon: cat.icon,
          onClick: () => handleNavigateHref(cat.href!),
          tone: 'orange',
        });
      } else if (cat.directTab) {
        out.push({
          id: `dir_${cat.id}`,
          label: cat.title,
          icon: cat.icon,
          tab: cat.directTab,
          tone: 'orange',
        });
      }
      cat.tiles.forEach((t) => out.push(t));
    });
    return out;
  }, [categories]);

  const filteredSearchTiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allSearchTiles.filter((t) => t.label.toLowerCase().includes(q));
  }, [allSearchTiles, searchQuery]);

  const isCategoryActive = (cat: RailCategory) => {
    if (cat.href) return pathname === cat.href;
    if (pathname === '/dashboard-2') return false;
    if (cat.directTab && activeTab === cat.directTab) return true;
    return cat.tiles.some((t) => t.tab && t.tab === activeTab);
  };

  const handleLogoutClick = () => {
    setHoveredTooltip(null);
    setOpenFlyoutId(null);
    setSearchOpen(false);
    setLogoutConfirmOpen(true);
  };

  const executeLogout = () => {
    setLogoutConfirmOpen(false);
    if (onLogout) {
      onLogout();
    } else if (typeof window !== 'undefined') {
      localStorage.removeItem('armey_is_user_authenticated');
      localStorage.removeItem('armey_authenticated_employee_id');
      localStorage.removeItem('armey_auth_division');
      document.cookie = 'armey_is_user_authenticated=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict';
      window.location.reload();
    }
  };

  return (
    <>
      {/* Backdrop klik luar untuk menutup Flyout Accurate */}
      {(openFlyoutId || searchOpen) && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/20 backdrop-blur-[1px] hidden md:block"
          onClick={() => {
            setOpenFlyoutId(null);
            setSearchOpen(false);
          }}
        />
      )}

      {/* Mobile Backdrop (Animasi Fade Halus Buka & Tutup) */}
      <div
        aria-hidden={!isMobileOpen}
        onClick={onCloseMobile}
        className={`fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] md:hidden transition-opacity duration-300 ease-out ${
          isMobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* DESKTOP COMPACT ICON RAIL (ANIMASI BUKA & TUTUP HALUS) */}
      <aside
        aria-hidden={isCollapsed}
        className={`hidden md:flex flex-col sticky top-16 z-40 h-[calc(100vh-4rem)] shrink-0 overflow-hidden bg-gradient-to-b from-[#3B2014] via-[#2A1810] to-[#1B0E09] text-[#F5EDE8] select-none transition-[width,opacity,transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width,transform,opacity] ${
          isCollapsed
            ? 'w-0 opacity-0 -translate-x-3 border-r-0 pointer-events-none'
            : 'w-[86px] opacity-100 translate-x-0 border-r border-[#4A2B1D]/80'
        }`}
      >
        <div className="flex flex-col h-full w-[86px] py-2 px-1.5">
          {/* Top Fixed: Tombol Quick Search (di luar kontainer scroll) */}
          <div className="shrink-0 pb-1.5 mb-1 border-b border-white/10">
            <button
              type="button"
              onClick={() => {
                setHoveredTooltip(null);
                setSearchOpen((prev) => !prev);
                setOpenFlyoutId(null);
              }}
              onMouseEnter={(e) =>
                showRailTooltip(e, {
                  title: 'Cari Menu Cepat',
                  subtitle: 'Temukan modul atau fitur ERP',
                  shortcut: 'Ctrl+K',
                })
              }
              onMouseLeave={hideRailTooltip}
              className={`w-full flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl transition-all duration-150 cursor-pointer active:scale-[0.97] ${
                searchOpen
                  ? 'bg-orange-600 text-white shadow-md ring-1 ring-orange-300/40'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
              aria-label="Cari Menu Cepat (Ctrl+K)"
            >
              <Search className="h-5 w-5 shrink-0" />
              <span className="text-[10.5px] font-medium leading-tight tracking-[0.01em]">Cari</span>
            </button>
          </div>

          {/* Middle Scrollable Area: Daftar Menu Kategori + Gradasi Halus di Tepi Bawah */}
          <div className="relative flex-1 min-h-0">
            <nav
              ref={navScrollRef}
              onScroll={updateScrollFade}
              aria-label="Navigasi Utama"
              className="h-full space-y-0.5 overflow-y-auto no-scrollbar pb-2"
            >
              {categories.map((cat) => {
                const Icon = cat.icon;
                const isOpen = openFlyoutId === cat.id;
                const isActive = isCategoryActive(cat);
                const hasSubmenu = !cat.directTab && !cat.href && cat.tiles.length > 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setHoveredTooltip(null);
                      setSearchOpen(false);
                      if (cat.href) {
                        handleNavigateHref(cat.href);
                      } else if (cat.directTab) {
                        handleSelectTab(cat.directTab);
                      } else {
                        setOpenFlyoutId((prev) => (prev === cat.id ? null : cat.id));
                      }
                    }}
                    onMouseEnter={(e) =>
                      showRailTooltip(e, {
                        title: cat.title,
                        subtitle: cat.subtitle,
                        hasSubmenu,
                      })
                    }
                    onMouseLeave={hideRailTooltip}
                    className={`relative w-full flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl transition-all duration-150 cursor-pointer active:scale-[0.97] group ${
                      isOpen
                        ? 'bg-orange-600 text-white shadow-lg ring-2 ring-orange-300/40'
                        : isActive
                          ? 'bg-white/15 text-orange-200'
                          : 'text-white/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {/* Indikator aktif tipis di sisi kiri */}
                    {isActive && !isOpen && (
                      <span className="absolute left-0.5 top-1/2 -translate-y-1/2 h-5 w-1 rounded-full bg-orange-400" />
                    )}
                    <Icon className="h-5 w-5 shrink-0 transition-transform duration-150 group-hover:scale-105" />
                    <span
                      className={`text-[10.5px] leading-tight text-center line-clamp-1 w-full tracking-[0.01em] ${
                        isActive || isOpen ? 'font-semibold' : 'font-medium'
                      }`}
                    >
                      {cat.shortLabel}
                    </span>
                    {cat.badge !== undefined && (
                      <span className="absolute top-1 right-1 min-w-[16px] px-1 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold leading-none text-center shadow-xs">
                        {cat.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Gradasi halus di tepi bawah saat daftar menu terpotong di layar pendek */}
            {canScrollDown && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-[#1E100A] via-[#1E100A]/80 to-transparent"
              />
            )}
          </div>

          {/* Bottom Fixed: Setelan (hanya untuk Admin & Owner) */}
          {isAdminOrOwner && (
            <div className="shrink-0 pt-1.5 mt-1 border-t border-white/10 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setHoveredTooltip(null);
                  handleSelectTab('system_settings');
                }}
                onMouseEnter={(e) =>
                  showRailTooltip(e, {
                    title: 'Pengaturan Sistem',
                    subtitle: 'Konfigurasi ERP, akses & integrasi',
                  })
                }
                onMouseLeave={hideRailTooltip}
                className={`relative w-full flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl transition-all duration-150 cursor-pointer active:scale-[0.97] group ${
                  activeTab === 'system_settings'
                    ? 'bg-white/15 text-orange-200'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                {activeTab === 'system_settings' && (
                  <span className="absolute left-0.5 top-1/2 -translate-y-1/2 h-5 w-1 rounded-full bg-orange-400" />
                )}
                <Settings className="h-5 w-5 shrink-0 transition-transform duration-150 group-hover:scale-105" />
                <span
                  className={`text-[10.5px] leading-tight tracking-[0.01em] ${
                    activeTab === 'system_settings' ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  Setelan
                </span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* FLOATING HOVER TOOLTIP UNTUK RAIL DESKTOP (TIDAK TERPOTONG OVERFLOW) */}
      {hoveredTooltip && !openFlyoutId && !searchOpen && !isCollapsed && (
        <div
          role="tooltip"
          style={{ top: hoveredTooltip.top }}
          className="hidden md:flex fixed left-[94px] -translate-y-1/2 z-50 pointer-events-none items-center gap-2.5 px-3 py-2 rounded-xl bg-[#24140D]/95 text-[#F5EDE8] border border-white/15 shadow-xl backdrop-blur-sm max-w-[260px]"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white leading-tight truncate">
                {hoveredTooltip.title}
              </span>
              {hoveredTooltip.shortcut && (
                <kbd className="shrink-0 px-1.5 py-0.5 rounded-md bg-white/10 border border-white/20 text-[10px] font-mono font-semibold text-orange-200 leading-none">
                  {hoveredTooltip.shortcut}
                </kbd>
              )}
            </div>
            {hoveredTooltip.subtitle && (
              <p className="text-[10.5px] text-white/65 leading-snug mt-0.5 line-clamp-2">
                {hoveredTooltip.subtitle}
              </p>
            )}
          </div>
          {hoveredTooltip.hasSubmenu && (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-orange-300/80" />
          )}
        </div>
      )}

      {/* FLYOUT POP-UP GRID TILE PANEL */}
      {activeCategory && !isCollapsed && (() => {
        const CategoryIcon = activeCategory.icon;
        return (
          <div className="hidden md:block fixed left-[94px] top-[72px] z-50 w-[560px] max-w-[calc(100vw-110px)] max-h-[calc(100vh-92px)] overflow-y-auto bg-white border border-slate-200/90 rounded-2xl shadow-[0_20px_50px_-12px_rgba(15,23,42,0.16)] p-5 animate-in fade-in slide-in-from-left-2 duration-150">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5 mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 border border-orange-200/80 text-orange-600">
                  <CategoryIcon className="h-[18px] w-[18px]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-bold tracking-tight text-slate-900 truncate">
                    {activeCategory.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {activeCategory.subtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenFlyoutId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                aria-label="Tutup menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {activeCategory.tiles.map((tile) => {
                const Icon = tile.icon;
                const isTileActive = Boolean(tile.tab && tile.tab === activeTab);
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => {
                      if (tile.tab) {
                        handleSelectTab(tile.tab);
                      } else if (tile.onClick) {
                        handleRunAction(tile.onClick);
                      }
                    }}
                    className={`flex flex-col items-center justify-center text-center gap-2.5 p-3 rounded-xl border transition-all duration-150 cursor-pointer active:scale-[0.98] min-h-[96px] ${
                      isTileActive ? TILE_ACTIVE_CLASS : TILE_BASE_CLASS
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shrink-0 ${
                        isTileActive
                          ? 'bg-white/15 border-white/25 text-white'
                          : 'bg-white border-orange-200/80 text-orange-600 group-hover:bg-orange-600 group-hover:border-orange-600 group-hover:text-white'
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="text-[11.5px] font-semibold leading-snug line-clamp-2">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* QUICK SEARCH POP-UP */}
      {searchOpen && !isCollapsed && (
        <div className="hidden md:block fixed left-[94px] top-[72px] z-50 w-[440px] max-h-[75vh] overflow-y-auto bg-white border border-slate-200/90 rounded-2xl shadow-[0_20px_50px_-12px_rgba(15,23,42,0.16)] p-4 space-y-3">
          <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus-within:bg-white focus-within:border-slate-300 transition-colors">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ketik nama menu (misal: Quotation, Gudang, Laba Rugi)..."
              className="flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden"
            />
            {searchQuery ? (
              <button type="button" onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="px-1.5 py-0.5 rounded bg-slate-200/80 text-[10px] font-mono font-semibold text-slate-500">
                ESC
              </kbd>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(searchQuery.trim() ? filteredSearchTiles : allSearchTiles.slice(0, 8)).map((tile) => {
              const Icon = tile.icon;
              const isTileActive = Boolean(tile.tab && tile.tab === activeTab);
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => (tile.tab ? handleSelectTab(tile.tab) : handleRunAction(tile.onClick))}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                    isTileActive ? TILE_ACTIVE_CLASS : TILE_BASE_CLASS
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors shrink-0 ${
                      isTileActive
                        ? 'bg-white/15 border-white/25 text-white'
                        : 'bg-white border-orange-200/80 text-orange-600 group-hover:bg-orange-600 group-hover:border-orange-600 group-hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-[11.5px] font-semibold leading-tight line-clamp-2">{tile.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MOBILE DRAWER (ANIMASI SLIDE-IN / SLIDE-OUT HALUS) */}
      <aside
        aria-hidden={!isMobileOpen}
        className={`fixed inset-y-0 left-0 z-[60] w-[88vw] max-w-[360px] bg-white text-slate-900 flex flex-col justify-between overflow-y-auto p-4 pb-24 shadow-2xl md:hidden transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
          isMobileOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none'
        }`}
      >
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/alhijaz-logo.png" alt="ALHIJAZ" className="h-7 w-auto object-contain" />
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-600 text-white">ERP</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {categories.map((cat) => {
              const Icon = cat.icon;
              if (cat.href || cat.directTab) {
                const isDirectActive = isCategoryActive(cat);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      cat.href ? handleNavigateHref(cat.href) : handleSelectTab(cat.directTab!)
                    }
                    className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl border font-bold text-xs ${
                      isDirectActive
                        ? 'bg-orange-600 text-white border-orange-600'
                        : 'bg-slate-50 text-slate-800 border-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      <span>{cat.title}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-60" />
                  </button>
                );
              }
              return (
                <div key={cat.id} className="space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 px-1">
                    {cat.title}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {cat.tiles.map((tile) => {
                      const TIcon = tile.icon;
                      const isTileActive = Boolean(tile.tab && tile.tab === activeTab);
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          onClick={() => (tile.tab ? handleSelectTab(tile.tab) : handleRunAction(tile.onClick))}
                          className={`flex flex-col items-center justify-center text-center gap-1.5 p-2.5 rounded-xl border transition-all min-h-[78px] ${
                            isTileActive ? TILE_ACTIVE_CLASS : TILE_BASE_CLASS
                          }`}
                        >
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-lg border shrink-0 ${
                              isTileActive
                                ? 'bg-white/15 border-white/25 text-white'
                                : 'bg-white border-orange-200/80 text-orange-600'
                            }`}
                          >
                            <TIcon className="h-4 w-4" />
                          </span>
                          <span className="text-[10.5px] font-semibold leading-tight line-clamp-2">{tile.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
    </>
  );
};
