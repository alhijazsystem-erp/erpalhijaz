'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { 
  DollarSign, 
  TrendingUp, 
  ShoppingBag, 
  AlertTriangle, 
  Clock, 
  Layers, 
  Boxes, 
  Wallet, 
  Users, 
  Share2, 
  FileText, 
  Plus, 
  Search, 
  Scan, 
  UserCheck, 
  CheckCircle2, 
  Sparkles, 
  ArrowUpRight, 
  ArrowDownRight, 
  Eye, 
  Send, 
  GitMerge, 
  ArrowRight, 
  BellRing, 
  Lock,
  Target,
  Filter,
  Download,
  Copy,
  Check,
  Truck,
  LayoutDashboard,
  Calendar,
  Menu,
  Edit3,
  Trash2,
  Package,
  Camera,
  Scissors,
  X,
  Coins
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar, ActiveTab, TAB_DISPLAY_LABELS } from '@/components/layout/Sidebar';
import { Footer } from '@/components/layout/Footer';
import { KanbanBoard } from '@/components/production/KanbanBoard';
import { DepartmentRelayPipeline, RELAY_STAGE_ORDER_MAP } from '@/components/workflow/DepartmentRelayPipeline';
import { DepartmentActionCommandCenter } from '@/components/workflow/DepartmentActionCommandCenter';
import { 
  calculateEmployeeCommissionForOrders, 
  getHppForProductType, 
  calculateMarginAndCommission, 
  getStoredHppConfigs 
} from '@/lib/hppService';
import { calculateDesignerBonus } from '@/lib/designBonusService';
import { calculatePurchasingBonusSummary } from '@/lib/pressBonusService';
import { calculateOfficialLatePenalty, calculateProratedBaseSalary } from '@/lib/attendancePenaltyHelper';
import { OwnerExecutiveDashboard } from '@/components/owner/OwnerExecutiveDashboard';
import { AdminFinanceDashboard } from '@/components/admin/AdminFinanceDashboard';
import { MarketingSalesHubView } from '@/components/marketing/MarketingSalesHubView';
import { getRevenueTargetConfig, RevenueTargetConfig } from '@/lib/revenueTargetService';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { syncEngine } from '@/lib/syncEngine';
import dynamic from 'next/dynamic';

// =========================================================================
// ULTRA-FAST DYNAMIC LAZY LOADING UNTUK MODAL & VIEW BERAT (HEMAT RAM HP)
// =========================================================================
const OrderFormModal = dynamic(() => import('@/components/orders/OrderFormModal').then(m => m.OrderFormModal), { ssr: false });
const ShopFloorQrScannerModal = dynamic(() => import('@/components/production/ShopFloorQrScannerModal').then(m => m.ShopFloorQrScannerModal), { ssr: false });
const AttendanceModal = dynamic(() => import('@/components/attendance/AttendanceModal').then(m => m.AttendanceModal), { ssr: false });
const ReceiptOCRModal = dynamic(() => import('@/components/finance/ReceiptOCRModal').then(m => m.ReceiptOCRModal), { ssr: false });
const PayslipModal = dynamic(() => import('@/components/payroll/PayslipModal').then(m => m.PayslipModal), { ssr: false });
const QuotationPrintModal = dynamic(() => import('@/components/orders/QuotationPrintModal').then(m => m.QuotationPrintModal), { ssr: false });
const SpkPrintModal = dynamic(() => import('@/components/orders/SpkPrintModal').then(m => m.SpkPrintModal), { ssr: false });
const OrderEditModal = dynamic(() => import('@/components/orders/OrderEditModal').then(m => m.OrderEditModal), { ssr: false });
const ShippingLabelModal = dynamic(() => import('@/components/shipping/ShippingLabelModal').then(m => m.ShippingLabelModal), { ssr: false });
const SuratJalanModal = dynamic(() => import('@/components/shipping/SuratJalanModal').then(m => m.SuratJalanModal), { ssr: false });
const WhatsAppGatewaySettingsModal = dynamic(() => import('@/components/whatsapp/WhatsAppGatewaySettingsModal').then(m => m.WhatsAppGatewaySettingsModal), { ssr: false });
const MarketingDashboard = dynamic(() => import('@/components/marketing/MarketingDashboard').then(m => m.MarketingDashboard), { ssr: false });
const ResellerDashboard = dynamic(() => import('@/components/reseller/ResellerDashboard').then(m => m.ResellerDashboard), { ssr: false });
const OrderTrackingInspector = dynamic(() => import('@/components/tracking/OrderTrackingInspector').then(m => m.OrderTrackingInspector), { ssr: false });
const CustomerDatabaseView = dynamic(() => import('@/components/consumer/CustomerDatabaseView').then(m => m.CustomerDatabaseView), { ssr: false });
const ArmeyAiExecutiveAssistant = dynamic(() => import('@/components/ai/ArmeyAiExecutiveAssistant').then(m => m.ArmeyAiExecutiveAssistant), { ssr: false });
const ProductionCalendarView = dynamic(() => import('@/components/production/ProductionCalendarView').then(m => m.ProductionCalendarView), { ssr: false });
const CharityDonationModal = dynamic(() => import('@/components/spiritual/CharityDonationModal').then(m => m.CharityDonationModal), { ssr: false });
const InterDepartmentChatDrawer = dynamic(() => import('@/components/chat/InterDepartmentChatDrawer').then(m => m.InterDepartmentChatDrawer), { ssr: false });
const MobileNotificationCenter = dynamic(() => import('@/components/common/MobileNotificationCenter').then(m => m.MobileNotificationCenter), { ssr: false });
const FabricYieldCalculatorModal = dynamic(() => import('@/components/inventory/FabricYieldCalculatorModal').then(m => m.FabricYieldCalculatorModal), { ssr: false });
const ProductionBottleneckRadar = dynamic(() => import('@/components/production/ProductionBottleneckRadar').then(m => m.ProductionBottleneckRadar), { ssr: false });
const HppPricingCalculatorModal = dynamic(() => import('@/components/finance/HppPricingCalculatorModal').then(m => m.HppPricingCalculatorModal), { ssr: false });
const MarketingPriceSimulatorModal = dynamic(() => import('@/components/pricing/MarketingPriceSimulatorModal').then(m => m.MarketingPriceSimulatorModal), { ssr: false });
const CatalogManagerModal = dynamic(() => import('@/components/inventory/CatalogManagerModal').then(m => m.CatalogManagerModal), { ssr: false });
const MasterDataManagementModal = dynamic(() => import('@/components/owner/MasterDataManagementModal').then(m => m.MasterDataManagementModal), { ssr: false });
const DesignWorkspaceView = dynamic(() => import('@/components/design/DesignWorkspaceView').then(m => m.DesignWorkspaceView), { ssr: false });
const HrdKpiDashboardView = dynamic(() => import('@/components/hrd/HrdKpiDashboardView').then(m => m.HrdKpiDashboardView), { ssr: false });
const EmployeeCalendarView = dynamic(() => import('@/components/calendar/EmployeeCalendarView').then(m => m.EmployeeCalendarView), { ssr: false });
const CompanyFeedbackView = dynamic(() => import('@/components/feedback/CompanyFeedbackView').then(m => m.CompanyFeedbackView), { ssr: false });
const ContentCreatorStudioView = dynamic(() => import('@/components/marketing/ContentCreatorStudioView').then(m => m.ContentCreatorStudioView), { ssr: false });
const ProductionPartnersView = dynamic(() => import('@/components/partners/ProductionPartnersView').then(m => m.ProductionPartnersView), { ssr: false });
const SupplierPartnersView = dynamic(() => import('@/components/partners/SupplierPartnersView').then(m => m.SupplierPartnersView), { ssr: false });
const CompanyVisionMissionView = dynamic(() => import('@/components/company/CompanyVisionMissionView').then(m => m.CompanyVisionMissionView), { ssr: false });
const MeetingScheduleNotificationView = dynamic(() => import('@/components/meeting/MeetingScheduleNotificationView').then(m => m.MeetingScheduleNotificationView), { ssr: false });
const ArmeyBranchManagementView = dynamic(() => import('@/components/branch/ArmeyBranchManagementView').then(m => m.ArmeyBranchManagementView), { ssr: false });
const DailyActivityLogbookView = dynamic(() => import('@/components/activity/DailyActivityLogbookView').then(m => m.DailyActivityLogbookView), { ssr: false });
const ProfitAndLossStatementView = dynamic(() => import('@/components/finance/ProfitAndLossStatementView').then(m => m.ProfitAndLossStatementView), { ssr: false });
const ComprehensiveFinanceSuite = dynamic(() => import('@/components/finance/ComprehensiveFinanceSuite').then(m => m.ComprehensiveFinanceSuite), { ssr: false });
const HrdCompleteSuiteView = dynamic(() => import('@/components/hrd/HrdCompleteSuiteView').then(m => m.HrdCompleteSuiteView), { ssr: false });
const EmployeeAttendanceHistoryView = dynamic(() => import('@/components/hrd/EmployeeAttendanceHistoryView').then(m => m.EmployeeAttendanceHistoryView), { ssr: false });
const EnterpriseAdvancedWorkflows = dynamic(() => import('@/components/enterprise/EnterpriseAdvancedWorkflows').then(m => m.EnterpriseAdvancedWorkflows), { ssr: false });
const OfficialEmployeeDatabaseView = dynamic(() => import('@/components/hrd/OfficialEmployeeDatabaseView').then(m => m.OfficialEmployeeDatabaseView), { ssr: false });
const EmployeeRequestsSuite = dynamic(() => import('@/components/hrd/EmployeeRequestsSuite').then(m => m.EmployeeRequestsSuite), { ssr: false });
const ProductionSpreadsheetTable = dynamic(() => import('@/components/production/ProductionSpreadsheetTable').then(m => m.ProductionSpreadsheetTable), { ssr: false });
const ProductionScheduleKanban = dynamic(() => import('@/components/production/ProductionScheduleKanban').then(m => m.ProductionScheduleKanban), { ssr: false });
const ProductionFloorCommandView = dynamic(() => import('@/components/production/ProductionFloorCommandView').then(m => m.ProductionFloorCommandView), { ssr: false });
const GarmentSopSuiteView = dynamic(() => import('@/components/production/GarmentSopSuiteView').then(m => m.GarmentSopSuiteView), { ssr: false });
const FactoryRoleWorkspace = dynamic(() => import('@/components/production/FactoryRoleWorkspace').then(m => m.FactoryRoleWorkspace), { ssr: false });
import { FactoryWorkspaceRole, isFactoryWorkspaceRole } from '@/components/production/FactoryRoleWorkspace';
const OrderManagementSuiteView = dynamic(() => import('@/components/orders/OrderManagementSuiteView').then(m => m.OrderManagementSuiteView), { ssr: false });
import type { OrderManagementTab } from '@/components/orders/OrderManagementSuiteView';
const ManageInventorySuiteView = dynamic(() => import('@/components/inventory/ManageInventorySuiteView').then(m => m.ManageInventorySuiteView), { ssr: false });
import type { ManageInventoryTab } from '@/components/inventory/ManageInventorySuiteView';
const PwaInstallModal = dynamic(() => import('@/components/common/PwaInstallModal').then(m => m.PwaInstallModal), { ssr: false });
const IosInstallBanner = dynamic(() => import('@/components/common/IosInstallBanner').then(m => m.IosInstallBanner), { ssr: false });
const OwnerFieldRadarView = dynamic(() => import('@/components/owner/OwnerFieldRadarView').then(m => m.OwnerFieldRadarView), { ssr: false });
const MarketingCanvassingHunterView = dynamic(() => import('@/components/marketing/MarketingCanvassingHunterView').then(m => m.MarketingCanvassingHunterView), { ssr: false });
const SilentGpsTracker = dynamic(() => import('@/components/common/SilentGpsTracker').then(m => m.SilentGpsTracker), { ssr: false });
const InventoryWarehouseView = dynamic(() => import('@/components/inventory/InventoryWarehouseView').then(m => m.InventoryWarehouseView), { ssr: false });
const DataBelanjaRabView = dynamic(() => import('@/components/inventory/DataBelanjaRabView').then(m => m.DataBelanjaRabView), { ssr: false });
const PurchasingSuiteView = dynamic(() => import('@/components/inventory/PurchasingSuiteView').then(m => m.PurchasingSuiteView), { ssr: false });
const PreProductionChecklistView = dynamic(() => import('@/components/production/PreProductionChecklistView').then(m => m.PreProductionChecklistView), { ssr: false });
const SystemSettingsSuite = dynamic(() => import('@/components/settings/SystemSettingsSuite').then(m => m.SystemSettingsSuite), { ssr: false });
const SponsorshipManagementSuite = dynamic(() => import('@/components/marketing/SponsorshipManagementSuite').then(m => m.SponsorshipManagementSuite), { ssr: false });
const BardiCctvWorkshopView = dynamic(() => import('@/components/cctv/BardiCctvWorkshopView').then(m => m.BardiCctvWorkshopView), { ssr: false });

const DailyGreetingCompanion = dynamic(
  () => import('@/components/common/DailyGreetingCompanion').then((mod) => mod.DailyGreetingCompanion),
  { ssr: false }
);

import { downloadBlankSpkWordDoc } from '@/lib/spkBlankDocGenerator';
import { DepartmentDedicatedDashboards } from '@/components/dashboard/DepartmentDedicatedDashboards';
import { HeadOfProductionDashboard } from '@/components/dashboard/HeadOfProductionDashboard';
import { MarketingDedicatedDashboard } from '@/components/dashboard/MarketingDedicatedDashboard';
import { DesignDedicatedDashboard } from '@/components/dashboard/DesignDedicatedDashboard';
import { PurchasingShippingDedicatedDashboard } from '@/components/dashboard/PurchasingShippingDedicatedDashboard';
import { ContentCreatorDedicatedDashboard } from '@/components/dashboard/ContentCreatorDedicatedDashboard';
import { DigitalMarketingDedicatedDashboard } from '@/components/dashboard/DigitalMarketingDedicatedDashboard';
import { WebsiteVisitorAnalyticsSuite } from '@/components/analytics/WebsiteVisitorAnalyticsSuite';
import { WhatsAppBlastMarketingSuite } from '@/components/whatsapp/WhatsAppBlastMarketingSuite';
import { 
  ArmeyOfficialEmployee, 
  getCurrentLoggedInEmployee, 
  setCurrentLoggedInEmployee, 
  clearCurrentLoggedInEmployee,
  getOfficialEmployees,
  INITIAL_OFFICIAL_EMPLOYEES,
  startRealtimeEmployeeSync,
  syncOfficialEmployeesFromServer
} from '@/lib/officialEmployeesData';
import { 
  getBoronganWorkRecords, 
  saveBoronganWorkRecord, 
  deleteBoronganWorkRecord, 
  calculateWeeklyBoronganSummary, 
  getRecentSaturdayOptions, 
  getSaturdayOfWeek, 
  formatSaturdayDisplay, 
  MODEL_PIECE_RATE_PRESETS, 
  BoronganWorkRecord 
} from '@/lib/boronganPieceRateService';
import { syncProductionFloorFromServer } from '@/lib/productionFloorService';
import { MandatoryLoginGate } from '@/components/auth/MandatoryLoginGate';
import { ProductCatalogTable } from '@/components/products/ProductCatalogTable';

import { 
  initialOrders, 
  initialInventory, 
  initialTransactions, 
  initialEmployees, 
  MockOrder 
} from '@/lib/mockData';
import { UserRole, WorkflowStage, ProductionPhotoProof } from '@/lib/types';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { 
  fetchOrders, 
  updateOrderStatus, 
  createNewOrder, 
  updateFullOrder, 
  saveOrderProgressPhotos,
  deleteOrderAction,
  clearAllOrdersAction,
  deleteCustomerOrdersAction
} from '@/actions/orders';
import { fetchInventory, recordStockMutation } from '@/actions/inventory';
import { 
  fetchFinancialRecords, 
  createFinancialTransaction, 
  updateFinancialTransaction, 
  deleteFinancialTransaction, 
  syncMultipleFinancialTransactions 
} from '@/actions/finance';
import { reconcileOrderTransactions, extractImageSignature, normalizeExpenseText } from '@/lib/orderFinanceReconciler';
import { useRealtimeSync } from '@/lib/useRealtimeSync';
import { mergeOrderPhotoProofs } from '@/lib/trackingPhotoUtils';
import { getProductionCategory } from '@/lib/productCategory';

const WORKFLOW_STAGE_SHORT_LABELS: Record<string, string> = {
  WAITING_DP: 'Marketing & DP',
  WAITING_DESIGN: 'Studio Desain',
  WAITING_APPROVAL: 'ACC Desain',
  WAITING_PURCHASING: 'Purchasing (Bahan)',
  CUTTING: 'Meja Potong (Cutting)',
  APPLICATION: 'Sablon / Bordir',
  SEWING: 'Operator Jahit',
  QC_PACKING: 'QC & Packaging',
  WAITING_FINAL_PAYMENT: 'Siap Pelunasan',
  WAITING_SHIPPING: 'Ekspedisi & Shipping',
  COMPLETED: 'Pesanan Selesai',
};

const renderStageBadge = (stage: string, category?: string) => {
  if (category === 'PERCETAKAN') {
    const percetakanStageMap: Record<string, { label: string; dot: string; isCompleted?: boolean }> = {
      WAITING_DP: { label: '01. Marketing & DP', dot: 'bg-slate-400' },
      WAITING_DESIGN: { label: '02. Desain Grafis', dot: 'bg-purple-500' },
      WAITING_APPROVAL: { label: '02. Tunggu ACC', dot: 'bg-amber-500' },
      APPLICATION: { label: '03. Proses Produksi', dot: 'bg-indigo-600' },
      WAITING_PURCHASING: { label: '03. Proses Produksi', dot: 'bg-indigo-600' },
      CUTTING: { label: '03. Proses Produksi', dot: 'bg-indigo-600' },
      SEWING: { label: '03. Proses Produksi', dot: 'bg-indigo-600' },
      QC_PACKING: { label: '03. Proses Produksi', dot: 'bg-indigo-600' },
      WAITING_FINAL_PAYMENT: { label: '04. Pelunasan', dot: 'bg-amber-500' },
      WAITING_SHIPPING: { label: '05. Ekspedisi', dot: 'bg-purple-500' },
      COMPLETED: { label: '06. Selesai', dot: 'bg-emerald-500', isCompleted: true },
    };
    const info = percetakanStageMap[stage] || { label: stage || 'Proses Produksi', dot: 'bg-indigo-600' };
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 text-[11px] font-semibold border ${
        info.isCompleted
          ? 'bg-emerald-50/80 text-emerald-800 border-emerald-200/80'
          : 'bg-slate-50 text-slate-700 border-slate-200/80'
      }`}>
        <span className={`w-1.5 h-1.5 rounded-full ${info.dot} ${stage === 'COMPLETED' ? '' : 'animate-pulse'}`} />
        <span>{info.label}</span>
      </span>
    );
  }

  const stageMap: Record<string, { label: string; dot: string; isCompleted?: boolean }> = {
    WAITING_DP: { label: '01. Marketing & DP', dot: 'bg-slate-400' },
    WAITING_DESIGN: { label: '02. Desain Grafis', dot: 'bg-purple-500' },
    WAITING_APPROVAL: { label: '02. Tunggu ACC', dot: 'bg-amber-500' },
    WAITING_PURCHASING: { label: '03. Purchasing', dot: 'bg-purple-500' },
    CUTTING: { label: '04. Meja Potong', dot: 'bg-purple-600' },
    APPLICATION: { label: '05. Sablon / Bordir', dot: 'bg-purple-600' },
    SEWING: { label: '06. Operator Jahit', dot: 'bg-purple-600' },
    QC_PACKING: { label: '07. QC & Finishing', dot: 'bg-purple-500' },
    WAITING_FINAL_PAYMENT: { label: '08. Pelunasan', dot: 'bg-amber-500' },
    WAITING_SHIPPING: { label: '09. Ekspedisi', dot: 'bg-purple-500' },
    COMPLETED: { label: '10. Selesai', dot: 'bg-emerald-500', isCompleted: true },
  };
  const info = stageMap[stage] || { label: stage || 'Dalam Pengerjaan', dot: 'bg-slate-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 text-[11px] font-semibold border ${
      info.isCompleted
        ? 'bg-emerald-50/80 text-emerald-800 border-emerald-200/80'
        : 'bg-slate-50 text-slate-700 border-slate-200/80'
    }`}>
      <span className={`w-1.5 h-1.5 rounded-full ${info.dot} ${stage === 'COMPLETED' ? '' : 'animate-pulse'}`} />
      <span>{info.label}</span>
    </span>
  );
};

export default function ArmeyErpMainPage() {
  // Navigation & Role State
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [openTabs, setOpenTabs] = useState<ActiveTab[]>(['dashboard']);
  useEffect(() => {
    setOpenTabs((prev) => (prev.includes(activeTab) ? prev : [...prev, activeTab]));
  }, [activeTab]);
  const handleCloseOpenTab = (tabToClose: ActiveTab, e: React.MouseEvent) => {
    e.stopPropagation();
    if (tabToClose === 'dashboard') return;
    setOpenTabs((prev) => {
      const next = prev.filter((t) => t !== tabToClose);
      if (activeTab === tabToClose) {
        setActiveTab(next[next.length - 1] || 'dashboard');
      }
      return next;
    });
  };
  const [currentRole, setCurrentRole] = useState<UserRole>('owner');
  const [currentEmployee, setCurrentEmployee] = useState<ArmeyOfficialEmployee>(INITIAL_OFFICIAL_EMPLOYEES[0]);
  const [payrollSelectedMonth, setPayrollSelectedMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  
  // Ref pelacak order & status untuk notifikasi suara + banner mengambang realtime
  const knownOrdersMapRef = useRef<Map<string, { status: string; spk: string; name: string }>>(new Map());
  const isInitialLoadDoneRef = useRef<boolean>(false);
  const lastLoadTimeRef = useRef<number>(0);
  const syncedTransactionIdsRef = useRef<Set<string>>(new Set());

  // Mandatory Login Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isPwaModalOpen, setIsPwaModalOpen] = useState<boolean>(false);

  // Role Change Handler with Synchronized Official Employee
  const handleRoleChange = (newRole: UserRole) => {
    setCurrentRole(newRole);
    const emps = getOfficialEmployees();
    const match = emps.find((e) => e.division === newRole);
    if (match) {
      setCurrentEmployee(match);
      setCurrentLoggedInEmployee(match);
    }

    // Auto redirect non-admin/owner if current tab is restricted
    if (!['owner', 'admin'].includes(newRole)) {
      const allowed = [
        'dashboard',
        'relay',
        'vision_mission',
        'meeting_schedule',
        'daily_activity',
        'hr_overtime',
        'hr_reimburse',
        'hr_kasbon',
        'feedback_center',
        newRole === 'desain' ? 'design_studio' : '',
        ...( ['marketing', 'digital_marketing'].includes(newRole) ? ['marketing', 'production', 'tracking', 'reseller', 'customer_database', 'orders'] : [] ),
        newRole === 'content' ? 'content_creator' : '',
        ...( ['purchasing', 'shipping'].includes(newRole) ? ['inventory', 'mitra_supplier', 'production', 'tracking', 'orders', 'purchasing_suite', 'purchasing_data', 'purchasing_expenses'] : [] ),
        ...(newRole === 'produksi' ? ['ruang_produksi', 'production', 'production_calendar', 'tracking', 'inventory', 'orders'] : []),
      ];
      if (!allowed.includes(activeTab)) {
        setActiveTab('dashboard');
      }
    }
  };

  const handleSelectEmployee = (emp: ArmeyOfficialEmployee) => {
    setCurrentEmployee(emp);
    setCurrentLoggedInEmployee(emp);
    setCurrentRole(emp.division);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_user_role', emp.division);
        localStorage.setItem('armey_current_user_name', emp.fullName);
        import('@/lib/webPushClient').then(m => m.registerServiceWorkerAndPush().catch(() => {}));
      } catch (e) {}
    }
    if (!['owner', 'admin'].includes(emp.division)) {
      const allowed = [
        'dashboard',
        'relay',
        'vision_mission',
        'meeting_schedule',
        'daily_activity',
        'hr_overtime',
        'hr_reimburse',
        'hr_kasbon',
        'feedback_center',
        emp.division === 'desain' ? 'design_studio' : '',
        ...( ['marketing', 'digital_marketing'].includes(emp.division) ? ['marketing', 'production', 'tracking', 'reseller', 'customer_database', 'orders'] : [] ),
        emp.division === 'content' ? 'content_creator' : '',
        ...( ['purchasing', 'shipping'].includes(emp.division) ? ['inventory', 'mitra_supplier', 'production', 'tracking', 'orders', 'purchasing_suite', 'purchasing_data', 'purchasing_expenses'] : [] ),
        ...(emp.division === 'produksi' || ['cutting', 'sewing', 'cutting_sewing', 'lobang_kancing', 'steam', 'packing', 'buang_benang', 'finishing', 'potong', 'jahit'].includes(emp.division) || emp.division?.toLowerCase().includes('jahit') || emp.division?.toLowerCase().includes('cutting') ? ['ruang_produksi', 'production', 'production_calendar', 'tracking', 'inventory', 'orders'] : []),
      ];
      if (!allowed.includes(activeTab)) {
        setActiveTab('dashboard');
      }
    }
  };

  // Login handler
  const handleLoginSuccess = (emp: ArmeyOfficialEmployee) => {
    setIsAuthenticated(true);
    setCurrentEmployee(emp);
    setCurrentRole(emp.division);
    setCurrentLoggedInEmployee(emp);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('armey_user_role', emp.division);
        localStorage.setItem('armey_current_user_name', emp.fullName);
        import('@/lib/webPushClient').then(m => m.registerServiceWorkerAndPush().catch(() => {}));
      } catch (e) {}
    }
    if (emp.division === 'desain') {
      setActiveTab('design_studio');
    } else if (emp.division === 'marketing') {
      setActiveTab('marketing');
    } else if (emp.division === 'content') {
      setActiveTab('content_creator');
    } else if (emp.division === 'purchasing' || emp.division === 'shipping') {
      setActiveTab('inventory');
    } else if (emp.division === 'produksi' || ['cutting', 'sewing', 'cutting_sewing', 'lobang_kancing', 'steam', 'packing', 'buang_benang', 'finishing', 'potong', 'jahit'].includes(emp.division) || emp.division?.toLowerCase().includes('jahit') || emp.division?.toLowerCase().includes('cutting')) {
      setActiveTab('ruang_produksi');
    } else {
      setActiveTab('dashboard');
    }
  };

  // Logout handler
  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
      try {
        sessionStorage.removeItem('armey_session_authenticated');
        sessionStorage.removeItem('armey_authenticated_employee_id');
        sessionStorage.removeItem('armey_auth_division');
        localStorage.removeItem('armey_is_user_authenticated');
        localStorage.removeItem('armey_authenticated_employee_id');
        localStorage.removeItem('armey_auth_division');
        document.cookie = 'armey_is_user_authenticated=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict';
      } catch (e) {
        console.warn('Storage clear error:', e);
      }
    }
    clearCurrentLoggedInEmployee();
    setIsAuthenticated(false);
  };

  // State untuk preview & akses langsung 12 role User Produksi dari Sidebar Owner/Admin
  const [selectedFactoryRole, setSelectedFactoryRole] = useState<FactoryWorkspaceRole>('ppic');
  const [factoryPreviewMode, setFactoryPreviewMode] = useState<'dashboard' | 'update'>('dashboard');

  // Check if current tab is allowed for current role (Strict RBAC Guard)
  const isAllowedTab = useMemo(() => {
    if (['owner', 'admin'].includes(currentRole)) return true;
    const universal: ActiveTab[] = [
      'dashboard',
      'relay',
      'wa_blast',
      'vision_mission',
      'meeting_schedule',
      'daily_activity',
      'hr_overtime',
      'hr_reimburse',
      'hr_kasbon',
      'hr_attendance',
      'feedback_center',
      'tabel_produk',
    ];
    if (universal.includes(activeTab)) return true;
    if (currentRole === 'desain' && ['design_studio', 'content_creator'].includes(activeTab)) return true;
    if (['marketing', 'digital_marketing'].includes(currentRole) && ['marketing_sales_hub', 'mkt_dashboard', 'mkt_tracking_calendar', 'mkt_quotation', 'mkt_po_fix_order', 'mkt_buyer_brand', 'mkt_ar_pnl', 'om_order_list', 'om_booking_list', 'om_sample_list', 'garment_sop', 'mass_production_forms', 'production', 'production_calendar', 'content_creator', 'tracking', 'marketing', 'reseller', 'customer_database', 'orders', 'marketing_canvassing', 'sponsorship_proposals'].includes(activeTab)) return true;
    if (currentRole === 'content' && activeTab === 'content_creator') return true;
    if (['purchasing', 'shipping'].includes(currentRole) && ['inventory', 'mitra_supplier', 'production', 'tracking', 'orders', 'purchasing_suite', 'purchasing_data', 'purchasing_expenses'].includes(activeTab)) return true;
    if (['produksi', 'ppic', 'admin_ppic', 'sample_maker', 'admin_produksi', 'spv_cutting', 'loading', 'spv_produksi', 'spv_line', 'karu', 'helper', 'qc_inline', 'gudang', 'cutting', 'sewing', 'finishing', 'packing', 'buang_benang'].includes(currentRole) && ['pre_production_prep', 'garment_sop', 'mass_production_forms', 'role_update', 'ruang_produksi', 'production', 'production_calendar', 'tracking', 'inventory', 'orders'].includes(activeTab)) return true;
    return false;
  }, [currentRole, activeTab]);

  // Penyekatan Hak Akses Finansial: Hanya Owner, Admin & Marketing yang boleh melihat Invoice & Harga
  const canSeeInvoice = ['owner', 'admin', 'marketing'].includes(currentRole);

  // Pulihkan Sesi Login Karyawan & Verifikasi Kredensial Kriptografis Server
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    try {
      localStorage.removeItem('armey_is_user_authenticated');

      const isSessionAuth = sessionStorage.getItem('armey_session_authenticated') === 'true';
      const storedEmpId = sessionStorage.getItem('armey_authenticated_employee_id');
      const emps = getOfficialEmployees();

      if (isSessionAuth && storedEmpId) {
        fetch(`/api/auth/session?t=${Date.now()}`, { cache: 'no-store' })
          .then((res) => (res.ok ? res.json() : null))
          .then((json) => {
            if (!active) return;
            if (json?.success && json?.authenticated && json?.employee) {
              const verifiedEmp = json.employee;
              setIsAuthenticated(true);
              setCurrentEmployee(verifiedEmp);
              setCurrentRole(verifiedEmp.division);
              localStorage.setItem('armey_user_role', verifiedEmp.division);
              localStorage.setItem('armey_current_user_name', verifiedEmp.fullName);
              import('@/lib/webPushClient').then((m) => m.registerServiceWorkerAndPush().catch(() => {}));
            } else {
              sessionStorage.removeItem('armey_session_authenticated');
              sessionStorage.removeItem('armey_authenticated_employee_id');
              sessionStorage.removeItem('armey_auth_division');
              setIsAuthenticated(false);
            }
          })
          .catch(() => {
            const found = emps.find((e) => e.id === storedEmpId);
            if (active && found) {
              setIsAuthenticated(true);
              setCurrentEmployee(found);
              setCurrentRole(found.division);
            }
          });
      } else {
        setIsAuthenticated(false);
        document.cookie = 'armey_is_user_authenticated=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict';
      }

      const params = new URLSearchParams(window.location.search);
      const requestedTab = params.get('tab') as ActiveTab;
      if (requestedTab) {
        setActiveTab(requestedTab);
      }
    } catch (err) {
      console.warn('Restore session error:', err);
    }
    return () => {
      active = false;
    };
  }, []);

  // Listener untuk membuka panduan Pasang Aplikasi Mobile (PWA) dari menu Sidebar
  useEffect(() => {
    const handleOpenPwa = () => setIsPwaModalOpen(true);
    window.addEventListener('armey_open_pwa_modal', handleOpenPwa);
    return () => window.removeEventListener('armey_open_pwa_modal', handleOpenPwa);
  }, []);

  // Application Data States
  const [orders, setOrders] = useState<MockOrder[]>(initialOrders);
  const [inventory, setInventory] = useState(initialInventory);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [employees, setEmployees] = useState(initialEmployees);
  const [officialEmployeesList, setOfficialEmployeesList] = useState<ArmeyOfficialEmployee[]>(() => {
    return typeof window !== 'undefined' ? getOfficialEmployees() : INITIAL_OFFICIAL_EMPLOYEES;
  });
  const [recentAttendances, setRecentAttendances] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_recent_attendances');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) {
        console.warn(e);
      }
    }
    return [];
  });

  // Sinkronisasi data presensi dari API Database Server & Event Reactive
  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchAttendances = async () => {
      try {
        const res = await fetch('/api/attendances');
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && json.data.length > 0) {
            setRecentAttendances(json.data);
            if (typeof window !== 'undefined') {
              localStorage.setItem('armey_recent_attendances', JSON.stringify(json.data));
            }
          }
        }
      } catch (err) {
        console.warn('Gagal fetch data absensi awal:', err);
      }
    };
    fetchAttendances();

    const handleAttendanceUpdate = (e: any) => {
      if (e?.detail && Array.isArray(e.detail)) {
        setRecentAttendances(e.detail);
      } else {
        fetchAttendances();
      }
    };
    const handleStorageUpdate = (e: StorageEvent) => {
      if (e.key === 'armey_recent_attendances' || e.key === 'armey_attendance_history') {
        try {
          if (e.newValue) {
            setRecentAttendances(JSON.parse(e.newValue));
          }
        } catch {}
      }
    };

    window.addEventListener('armey_attendance_updated', handleAttendanceUpdate);
    window.addEventListener('storage', handleStorageUpdate);
    return () => {
      window.removeEventListener('armey_attendance_updated', handleAttendanceUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
    };
  }, [isAuthenticated]);

  // States Pengajuan HR Terverifikasi (Lembur, Kasbon, Reimbursement)
  const [overtimeRequests, setOvertimeRequests] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_overtime_requests');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) {
        console.warn(e);
      }
    }
    return [];
  });
  const [kasbonRequests, setKasbonRequests] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_kasbon_requests');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) {
        console.warn(e);
      }
    }
    return [];
  });
  const [reimburseRequests, setReimburseRequests] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_reimburse_requests');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) {
        console.warn(e);
      }
    }
    return [];
  });

  const fetchHrRequests = useCallback(async () => {
    try {
      const res = await fetch('/api/hr/requests?t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          if (Array.isArray(json.overtimeRequests)) {
            setOvertimeRequests(json.overtimeRequests);
            if (typeof window !== 'undefined') {
              localStorage.setItem('armey_overtime_requests', JSON.stringify(json.overtimeRequests));
            }
          }
          if (Array.isArray(json.kasbonRequests)) {
            setKasbonRequests(json.kasbonRequests);
            if (typeof window !== 'undefined') {
              localStorage.setItem('armey_kasbon_requests', JSON.stringify(json.kasbonRequests));
            }
          }
          if (Array.isArray(json.reimburseRequests)) {
            setReimburseRequests(json.reimburseRequests);
            if (typeof window !== 'undefined') {
              localStorage.setItem('armey_reimburse_requests', JSON.stringify(json.reimburseRequests));
            }
          }
        }
      }
    } catch (err) {
      console.warn('Gagal fetch data pengajuan HR:', err);
    }
  }, []);

  useEffect(() => {
    fetchHrRequests();

    const handleHrUpdate = () => {
      fetchHrRequests();
    };
    const handleStorageUpdate = (e: StorageEvent) => {
      if (['armey_overtime_requests', 'armey_kasbon_requests', 'armey_reimburse_requests'].includes(e.key || '')) {
        fetchHrRequests();
      }
    };

    window.addEventListener('armey_hr_requests_updated', handleHrUpdate);
    window.addEventListener('storage', handleStorageUpdate);
    return () => {
      window.removeEventListener('armey_hr_requests_updated', handleHrUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
    };
  }, [fetchHrRequests]);

  useEffect(() => {
    if (['hr_payroll', 'hr_overtime', 'hr_kasbon', 'hr_reimburse'].includes(activeTab)) {
      fetchHrRequests();
    }
  }, [activeTab, fetchHrRequests]);

  // Modal States
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);
  const [barcodeTargetOrderId, setBarcodeTargetOrderId] = useState<string | undefined>(undefined);
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
  const [isReceiptOcrModalOpen, setIsReceiptOcrModalOpen] = useState(false);
  const [ocrPrefillOrder, setOcrPrefillOrder] = useState<{ orderId?: string; spkNumber?: string } | null>(null);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<MockOrder | null>(null);
  const [selectedSpkOrder, setSelectedSpkOrder] = useState<MockOrder | null>(null);
  const [selectedPayslipEmp, setSelectedPayslipEmp] = useState<any | null>(null);
  const [editingOrder, setEditingOrder] = useState<MockOrder | null>(null);
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [ordersA4Page, setOrdersA4Page] = useState<number>(1);
  const [ordersA4PageSize, setOrdersA4PageSize] = useState<number>(10);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSedekahModalOpen, setIsSedekahModalOpen] = useState(false);
  const [isFabricCalcModalOpen, setIsFabricCalcModalOpen] = useState(false);
  const [isHppModalOpen, setIsHppModalOpen] = useState(false);
  const [isMarketingPriceSimulatorOpen, setIsMarketingPriceSimulatorOpen] = useState(false);
  const [isMasterDataModalOpen, setIsMasterDataModalOpen] = useState(false);
  const [isCatalogManagerModalOpen, setIsCatalogManagerModalOpen] = useState(false);
  const [selectedShippingOrder, setSelectedShippingOrder] = useState<MockOrder | null>(null);
  const [isSuratJalanModalOpen, setIsSuratJalanModalOpen] = useState(false);
  const [selectedSuratJalanOrder, setSelectedSuratJalanOrder] = useState<MockOrder | null>(null);
  const [isWhatsAppGatewayModalOpen, setIsWhatsAppGatewayModalOpen] = useState(false);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('br-bandung');

  // Sub-tab switcher untuk menu HR & Payroll (Gaji Bulanan Staf vs Upah Borongan Sabtuan)
  const [payrollSubTab, setPayrollSubTab] = useState<'MONTHLY' | 'BORONGAN_WEEKLY'>('MONTHLY');
  const [selectedSaturdayDate, setSelectedSaturdayDate] = useState<string>(() => getSaturdayOfWeek(new Date()));
  const [boronganRecords, setBoronganRecords] = useState<BoronganWorkRecord[]>(() => {
    return typeof window !== 'undefined' ? getBoronganWorkRecords() : [];
  });
  const [isBoronganModalOpen, setIsBoronganModalOpen] = useState<boolean>(false);
  const [editingBoronganRecord, setEditingBoronganRecord] = useState<BoronganWorkRecord | null>(null);
  const [boronganWorkerFilter, setBoronganWorkerFilter] = useState<string>('ALL');
  const [boronganForm, setBoronganForm] = useState({
    employeeName: 'Pak Engkas',
    spkNumber: '',
    customerName: '',
    itemModel: 'Kemeja PDH / PDL / Korsa Seragam',
    workType: 'JAHIT' as 'JAHIT' | 'CUTTING',
    workTypeLabel: 'Jahit Rakit Kemeja (Full)',
    qtyPcs: 10,
    ratePerPcs: 15000,
    notes: '',
    workDate: new Date().toISOString().slice(0, 10),
  });

  const refreshBoronganRecords = useCallback(() => {
    if (typeof window !== 'undefined') {
      setBoronganRecords(getBoronganWorkRecords());
    }
  }, []);

  useEffect(() => {
    const handleBoronganUpdate = () => refreshBoronganRecords();
    window.addEventListener('armey_borongan_records_updated', handleBoronganUpdate);
    return () => window.removeEventListener('armey_borongan_records_updated', handleBoronganUpdate);
  }, [refreshBoronganRecords]);

  // Rekapitulasi Data Borongan Sabtuan
  const currentSaturdayRecords = useMemo(() => {
    return boronganRecords.filter((r) => r.saturdayPeriodDate === selectedSaturdayDate);
  }, [boronganRecords, selectedSaturdayDate]);

  const filteredSaturdayRecords = useMemo(() => {
    if (boronganWorkerFilter === 'ALL') return currentSaturdayRecords;
    return currentSaturdayRecords.filter((r) => r.employeeName === boronganWorkerFilter);
  }, [currentSaturdayRecords, boronganWorkerFilter]);

  // Helper penentu apakah karyawan merupakan tenaga kerja borongan (penjahit, meja potong, finishing)
  const isBoronganWorker = (emp: any): boolean => {
    if (!emp) return false;
    if (emp.salaryType === 'BORONGAN' || emp.employeeStatus === 'BORONGAN' || emp.isBorongan === true) {
      return true;
    }
    const name = (emp.fullName || '').toLowerCase().trim();
    if (name.includes('engkas')) return true;

    const div = (emp.division || '').toLowerCase().trim();
    const pos = (emp.position || '').toLowerCase().trim();

    if (pos.includes('kepala produksi') || div.includes('kepala produksi')) {
      return false;
    }

    const boronganKeywords = [
      'borongan', 'jahit', 'sewing', 'cutting', 'potong', 
      'lobang kancing', 'lobang', 'steam', 'packing', 
      'buang benang', 'buang_benang'
    ];
    return boronganKeywords.some((kw) => div.includes(kw) || pos.includes(kw));
  };

  // 1. Daftar Karyawan Gaji Bulanan & Harian (Staf & Manajemen) - Khusus kantor, non-borongan
  const monthlyEmployeesList = useMemo(() => {
    return officialEmployeesList.filter((emp) => !isBoronganWorker(emp));
  }, [officialEmployeesList]);

  // 2. Daftar Karyawan Upah Borongan Sabtuan (Tukang Jahit & Operator Meja Potong)
  const boronganWorkersList = useMemo(() => {
    const fromOfficial = officialEmployeesList.filter((emp) => isBoronganWorker(emp));
    const names = new Set(fromOfficial.map((e) => e.fullName));
    currentSaturdayRecords.forEach((r) => {
      if (!names.has(r.employeeName)) {
        names.add(r.employeeName);
        fromOfficial.push({
          id: `ARM-BOR-${Date.now()}`,
          fullName: r.employeeName,
          phone: '-',
          division: 'sewing',
          position: r.workType === 'CUTTING' ? 'Operator Meja Potong' : 'Penjahit Borongan',
          role: 'produksi',
          salaryType: 'BORONGAN',
          baseSalary: 0,
          mealAllowancePerDay: 0,
          joinDate: new Date().toISOString().slice(0, 10),
          workDuration: 'Borongan',
          contractDuration: 'Borongan Sabtuan',
          employeeStatus: 'BORONGAN',
          bankName: 'BCA',
          bankAccount: '-',
          bankHolder: r.employeeName,
        } as any);
      }
    });
    return fromOfficial;
  }, [officialEmployeesList, currentSaturdayRecords]);

  // Ringkasan KPI Mingguan Sabtuan (Akumulasi Pcs, Upah Pcs, Uang Makan 50k, Kasbon, Net)
  const boronganSaturdayKpi = useMemo(() => {
    const totalPcs = currentSaturdayRecords.reduce((sum, r) => sum + r.qtyPcs, 0);
    const uniqueSpk = new Set(currentSaturdayRecords.map((r) => r.spkNumber).filter(Boolean)).size;
    let totalPieceWage = 0;
    let totalMealAllowance = 0;
    let totalGross = 0;
    let totalKasbon = 0;
    let totalNet = 0;

    boronganWorkersList.forEach((w) => {
      const summary = calculateWeeklyBoronganSummary(w.fullName, selectedSaturdayDate, kasbonRequests, w.id);
      totalPieceWage += summary.totalPieceRateWage;
      totalMealAllowance += summary.weeklyMealAllowance;
      totalGross += summary.totalGrossWage;
      totalKasbon += summary.totalKasbonDeduction;
      totalNet += summary.netWage;
    });

    return {
      totalPcs,
      uniqueSpk,
      totalPieceWage,
      totalMealAllowance,
      totalGross,
      totalKasbon,
      totalNet,
      activeWorkersCount: boronganWorkersList.length,
    };
  }, [currentSaturdayRecords, selectedSaturdayDate, boronganWorkersList, kasbonRequests]);

  // State Sidebar Collapsible (Slide ke Kiri untuk Memperluas Layar di Desktop)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  // State Mobile Drawer (HP / Smartphone)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // Kunci scroll background saat Mobile Sidebar dibuka agar tidak meloncat ke atas
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isMobileSidebarOpen) {
      const scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      return () => {
        const top = document.body.style.top;
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        if (top) {
          const parsedY = parseInt(top || '0', 10) * -1;
          window.scrollTo(0, parsedY);
        }
      };
    }
  }, [isMobileSidebarOpen]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('armey_sidebar_collapsed');
      if (saved !== null) {
        setIsSidebarCollapsed(saved === 'true');
      }
    }
  }, []);

  // Otomatis meminta & mengaktifkan izin GPS di latar belakang saat aplikasi pertama kali dibuka
  useEffect(() => {
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          try {
            sessionStorage.setItem(
              'armey_last_known_gps',
              JSON.stringify({
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                accuracy: Math.round(pos.coords.accuracy || 10),
                timestamp: Date.now(),
              })
            );
          } catch (e) {}
        },
        (err) => {
          console.warn('[GPS Init] Lokasi awal aplikasi:', err?.message);
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
      );
    }
  }, []);

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_sidebar_collapsed', String(next));
      }
      return next;
    });
  };

  const loadDbGenRef = useRef<number>(0);
  const lastOrdersVersionRef = useRef<number>(0);
  const lastTxVersionRef = useRef<number>(0);

  // Sync pesanan mandiri konsumen & status approval dari link tracking (/track/[id])
  // Sync data awal dari Database Server D1 / SQLite lokal & localStorage
  const loadDataFromDb = useCallback(async (includeAuxiliary: boolean = false) => {
    const now = Date.now();
    // Anti-thrashing: Cegah request beruntun dalam rentang 2 detik
    if (!includeAuxiliary && now - lastLoadTimeRef.current < 2000) {
      return;
    }
    lastLoadTimeRef.current = now;
    const myGen = ++loadDbGenRef.current;

    try {
        if (includeAuxiliary || activeTab === 'ruang_produksi') {
          void syncProductionFloorFromServer().catch(() => false);
        }

        const ordersSince = !includeAuxiliary && lastOrdersVersionRef.current > 0 ? `&since=${lastOrdersVersionRef.current}` : '';
        const txSince = !includeAuxiliary && lastTxVersionRef.current > 0 ? `&since=${lastTxVersionRef.current}` : '';

        const fetchPromises: Promise<any>[] = [
          fetch(`/api/orders?t=${Date.now()}${ordersSince}`, { 
            cache: 'no-store',
            headers: { 'Cache-Control': 'no-cache' }
          }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) })).catch(() => null),
          fetch(`/api/transactions?t=${Date.now()}${txSince}`, { 
            cache: 'no-store',
            headers: { 'Cache-Control': 'no-cache' }
          }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        ];
        if (includeAuxiliary || activeTab === 'inventory') {
          fetchPromises.push(fetchInventory().catch(() => []));
        }

        const [ordersFetch, txsRes, dbInventory] = await Promise.all(fetchPromises);

        // Abaikan response usang jika sudah ada sync yang lebih baru berjalan
        if (myGen !== loadDbGenRef.current) {
          return;
        }

        // Jika belum login / sesi kedaluwarsa (401), jangan overwrite state atau fallback server action
        if (ordersFetch?.status === 401) {
          return;
        }

        const ordersRes = ordersFetch?.body;
        const ordersUnchanged = Boolean(ordersRes && ordersRes.success && ordersRes.unchanged);
        let dbOrders: MockOrder[] = [];
        let serverDeletedIds: string[] = [];
        let hasValidOrderResponse = false;

        if (ordersUnchanged) {
          hasValidOrderResponse = true;
        } else if (ordersRes && ordersRes.success && Array.isArray(ordersRes.data)) {
          dbOrders = ordersRes.data;
          hasValidOrderResponse = true;
          if (ordersRes.version) {
            lastOrdersVersionRef.current = Number(ordersRes.version) || 0;
          }
          if (Array.isArray(ordersRes.deletedOrderIds)) {
            serverDeletedIds = ordersRes.deletedOrderIds;
          }
        } else {
          dbOrders = await fetchOrders();
          if (Array.isArray(dbOrders) && dbOrders.length > 0) {
            hasValidOrderResponse = true;
          }
        }

        if (myGen !== loadDbGenRef.current || !hasValidOrderResponse) {
          return;
        }

        let cleanDbOrders: MockOrder[] = [];

        if (!ordersUnchanged && Array.isArray(dbOrders)) {
          // Ambil daftar hitam pesanan yang telah dihapus permanen (Tombstone List)
          const deletedIdsRaw = typeof window !== 'undefined' ? localStorage.getItem('armey_deleted_order_ids') : null;
          let parsedDeleted: string[] = [];
          if (deletedIdsRaw) {
            try {
              parsedDeleted = JSON.parse(deletedIdsRaw);
            } catch (e) {}
          }

          // Gabungkan blacklist server dan lokal, pastikan ord-1791452212439 a.n. Mr Dedi Cobuzer selalu terhapus
          const combinedDeleted = Array.from(new Set([
            ...parsedDeleted,
            ...serverDeletedIds,
            'ord-1791452212439',
            'ord-1793672243619',
            'ord-1793672520296',
            'spk-202611-038-sc8b',
            'spk-202611-038-bm5y',
          ].map((s) => String(s).toLowerCase().trim()))).filter(Boolean);

          // PENTING: Jangan masukkan ID atau SPK pesanan aktif dari database ke dalam deletedIds
          const activeDbIds = new Set(dbOrders.map((o) => (o.id || '').toLowerCase().trim()));
          const activeDbSpks = new Set(dbOrders.map((o) => (o.spkNumber || '').toLowerCase().trim()));
          const cleanDeleted = combinedDeleted.filter((d) => !activeDbIds.has(d) && !activeDbSpks.has(d));

          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('armey_deleted_order_ids', JSON.stringify(cleanDeleted));
            } catch {}
          }
          const deletedIdsSet = new Set<string>(cleanDeleted);

          // Filter dbOrders agar pesanan yang telah dihapus atau dummy tidak pernah muncul lagi
          cleanDbOrders = dbOrders.filter((o) => {
            const oId = (o.id || '').toLowerCase().trim();
            const oSpk = (o.spkNumber || '').toLowerCase().trim();
            const cn = (o.customerName || '').toLowerCase();
            if (cn.includes('dedi cobuzer')) return false;
            return !deletedIdsSet.has(oId) && (!oSpk || !deletedIdsSet.has(oSpk));
          });

          // Bersihkan status override di localStorage yang sudah tersinkron penuh dengan server
          if (typeof window !== 'undefined') {
            try {
              const overridesRaw = localStorage.getItem('armey_orders_status_override');
              if (overridesRaw) {
                const ovMap = JSON.parse(overridesRaw);
                let changed = false;
                cleanDbOrders.forEach((so) => {
                  const serverStageIdx = RELAY_STAGE_ORDER_MAP[so.productionStatus] ?? 0;
                  const ovEntry = ovMap[so.id] || (so.spkNumber ? ovMap[so.spkNumber] : null);
                  if (ovEntry) {
                    const ovStageIdx = ovEntry.productionStatus ? (RELAY_STAGE_ORDER_MAP[ovEntry.productionStatus] ?? -1) : -1;
                    
                    // Bersihkan override jika pesanan sudah di-ACC konsumen tetapi override masih tertinggal di WAITING_APPROVAL
                    const isAcc = Boolean(so.isCustomerAcc || ovEntry.isCustomerAcc || so.spkApprovedAt || ovEntry.spkApprovedAt);
                    const isRevision = so.designStatus === 'REVISION' || so.spkApprovalStatus === 'REVISION_REQUESTED' || ovEntry.designStatus === 'REVISION' || ovEntry.spkApprovalStatus === 'REVISION_REQUESTED';
                    if (isAcc && !isRevision && (ovEntry.productionStatus === 'WAITING_APPROVAL' || ovEntry.productionStatus === 'WAITING_DESIGN')) {
                      if (ovMap[so.id]) { delete ovMap[so.id]; changed = true; }
                      if (so.spkNumber && ovMap[so.spkNumber]) { delete ovMap[so.spkNumber]; changed = true; }
                      return;
                    }

                    // Hapus override jika server sudah sama atau LEBIH MAJU dari override lokal
                    if (serverStageIdx >= ovStageIdx) {
                      if (ovMap[so.id]) { delete ovMap[so.id]; changed = true; }
                      if (so.spkNumber && ovMap[so.spkNumber]) { delete ovMap[so.spkNumber]; changed = true; }
                    }
                  }
                });
                if (changed) {
                  localStorage.setItem('armey_orders_status_override', JSON.stringify(ovMap));
                }
              }
            } catch (e) {}
          }

          // Single Source of Truth: Gabungkan data server dengan pesanan lokal tanpa menghapus pesanan atau foto yang ada
          setOrders((prev) => {
            const orderMap = new Map<string, MockOrder>();
            cleanDbOrders.forEach((so) => {
              const prevOrder = prev.find((p) => p.id === so.id || (p.spkNumber && p.spkNumber === so.spkNumber));

              // Baca override lokal jika ada untuk pesanan ini
              let ovEntry: any = null;
              if (typeof window !== 'undefined') {
                try {
                  const ovRaw = localStorage.getItem('armey_orders_status_override');
                  if (ovRaw) {
                    const ovMap = JSON.parse(ovRaw);
                    ovEntry = ovMap[so.id] || (so.spkNumber ? ovMap[so.spkNumber] : null);
                  }
                } catch {}
              }

              // GABUNGKAN FOTO SECARA MUTLAK: Foto dari Server, State Sebelumnya, dan LocalStorage Overrides
              const combinedPhotos = mergeOrderPhotoProofs(
                ovEntry?.progressPhotos,
                ovEntry?.productionPhotos,
                prevOrder?.progressPhotos,
                prevOrder?.productionPhotos,
                so.progressPhotos,
                so.productionPhotos,
                so.deletedPhotoUrls,
                ovEntry?.deletedPhotoUrls
              );

              const combinedTimestamps = {
                ...(so.stageTimestamps || {}),
                ...(prevOrder?.stageTimestamps || {}),
                ...(ovEntry?.stageTimestamps || {}),
              };

              if (prevOrder) {
                const prevIdx = RELAY_STAGE_ORDER_MAP[prevOrder.productionStatus] ?? 0;
                const serverIdx = RELAY_STAGE_ORDER_MAP[so.productionStatus] ?? 0;
                const isExplicitRevision = prevOrder.designStatus === 'REVISION' || prevOrder.spkApprovalStatus === 'REVISION_REQUESTED';
                const prevAdvanceTime = (prevOrder as any)._localAdvanceTime || 0;

                // KUNCI PENCEGAHAN REGRESI STATUS (PRINSIP MONOTONIK ESTAFET):
                // Hanya pertahankan jika ada pemajuan lokal TERBARU (< 15 detik) yang sedang menunggu konfirmasi server
                const isRecentLocalAdvance = prevAdvanceTime > 0 && (Date.now() - prevAdvanceTime < 15000);
                if (prevIdx > serverIdx && !isExplicitRevision && isRecentLocalAdvance) {
                  let prevNotice = prevOrder.currentDepartmentNotice || so.currentDepartmentNotice;
                  const isPastOrAcc = prevIdx >= 3 || prevOrder.isCustomerAcc || so.isCustomerAcc || prevOrder.spkApprovalStatus === 'APPROVED';
                  if (isPastOrAcc && !isExplicitRevision && prevNotice && /menunggu.*acc|belum.*acc|konfirmasi acc|siap dikirimkan.*acc|terkunci.*acc/i.test(prevNotice)) {
                    prevNotice = '✅ SPK & Desain telah di-ACC resmi. Pesanan dalam proses produksi.';
                  }
                  orderMap.set(so.id, {
                    ...so,
                    productionStatus: prevOrder.productionStatus,
                    currentDepartmentNotice: prevNotice,
                    stageTimestamps: combinedTimestamps,
                    progressPhotos: combinedPhotos,
                    productionPhotos: combinedPhotos,
                    paymentStatus: prevOrder.paymentStatus || so.paymentStatus,
                    remainingAmount: prevOrder.remainingAmount ?? so.remainingAmount,
                    _localAdvanceTime: prevAdvanceTime,
                    isCustomerAcc: prevOrder.isCustomerAcc || so.isCustomerAcc,
                    spkApprovalStatus: prevOrder.spkApprovalStatus || so.spkApprovalStatus,
                  } as any);
                  return;
                }
              }

              // Cek juga apakah localStorage armey_orders_status_override memiliki tahapan yang lebih maju
              // HANYA jika baru saja disimpan (< 15 detik) untuk mencegah looping maju-mundur status
              if (ovEntry && ovEntry.productionStatus) {
                const ovIdx = RELAY_STAGE_ORDER_MAP[ovEntry.productionStatus] ?? -1;
                const serverIdx = RELAY_STAGE_ORDER_MAP[so.productionStatus] ?? 0;
                const ovSavedAt = ovEntry._savedAt || 0;
                const isRecentOverride = ovSavedAt > 0 && (Date.now() - ovSavedAt < 15000);
                if (ovIdx > serverIdx && ovEntry.designStatus !== 'REVISION' && isRecentOverride) {
                  orderMap.set(so.id, {
                    ...so,
                    ...ovEntry,
                    stageTimestamps: combinedTimestamps,
                    progressPhotos: combinedPhotos,
                    productionPhotos: combinedPhotos,
                  });
                  return;
                }
              }

              // Pertahankan foto dan timestamps gabungan agar tidak pernah ter-reset oleh server polling
              // Auto-Healing: Hanya anggap pesanan di-ACC jika diverifikasi oleh server atau sudah berada di tahap workshop
              const isOrderAcc = Boolean(
                so.isCustomerAcc === true || 
                so.spkApprovalStatus === 'APPROVED' || 
                Boolean(so.spkApprovedAt) ||
                (RELAY_STAGE_ORDER_MAP[so.productionStatus] ?? 0) >= 3
              );
              const isOrderRev = so.designStatus === 'REVISION' || so.spkApprovalStatus === 'REVISION_REQUESTED';
              let effectiveProductionStatus = so.productionStatus;
              if (isOrderAcc && !isOrderRev && (effectiveProductionStatus === 'WAITING_APPROVAL' || effectiveProductionStatus === 'WAITING_DESIGN')) {
                effectiveProductionStatus = 'WAITING_PURCHASING';
              }

              let effectiveNotice = so.currentDepartmentNotice || prevOrder?.currentDepartmentNotice;
              if (isOrderAcc && !isOrderRev && effectiveNotice && /menunggu.*acc|belum.*acc|konfirmasi acc|siap dikirimkan.*acc|terkunci.*acc/i.test(effectiveNotice)) {
                if (effectiveProductionStatus === 'WAITING_PURCHASING') {
                  effectiveNotice = '✅ SPK & Desain telah di-ACC resmi. Pesanan masuk antrean Tim Purchasing & Bahan.';
                } else if (effectiveProductionStatus === 'CUTTING') {
                  effectiveNotice = '✂️ Bahan kain siap dihamparkan dan dipotong di Meja Cutting Workshop.';
                } else if (effectiveProductionStatus === 'APPLICATION') {
                  effectiveNotice = '🎨 Proses cetak grafis sablon / bordir pakaian sedang dikerjakan.';
                } else if (effectiveProductionStatus === 'SEWING') {
                  effectiveNotice = '🧵 Pengerjaan jahit rakit potongan pakaian sedang berlangsung.';
                } else if (effectiveProductionStatus === 'QC_PACKING') {
                  effectiveNotice = '🔍 Quality control & packaging akhir produk.';
                } else {
                  effectiveNotice = '✅ SPK & Desain telah di-ACC resmi. Pesanan dalam proses produksi bengkel AL HIJAZ.';
                }
              }

              orderMap.set(so.id, {
                ...so,
                productionStatus: effectiveProductionStatus,
                currentDepartmentNotice: effectiveNotice,
                isCustomerAcc: isOrderAcc || so.isCustomerAcc,
                spkApprovalStatus: (isOrderAcc && !isOrderRev) ? 'APPROVED' : so.spkApprovalStatus,
                designStatus: (isOrderAcc && !isOrderRev) ? 'APPROVED' : so.designStatus,
                stageTimestamps: combinedTimestamps,
                progressPhotos: combinedPhotos,
                productionPhotos: combinedPhotos,
              });
            });

            // PENTING: Baca order yang baru disubmit dari localStorage (armey_client_submitted_orders)
            // agar SPK yang baru dibuat TIDAK PERNAH HILANG saat refresh, reload, atau server delay!
            if (typeof window !== 'undefined') {
              try {
                const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
                if (clientOrdersRaw) {
                  const clientOrders: MockOrder[] = JSON.parse(clientOrdersRaw);
                  const stillUnsynced: MockOrder[] = [];

                  clientOrders.forEach((co) => {
                    const coId = (co.id || '').toLowerCase().trim();
                    const coSpk = (co.spkNumber || '').toLowerCase().trim();
                    if (deletedIdsSet.has(coId) || (coSpk && deletedIdsSet.has(coSpk))) {
                      return; // Pesanan memang telah dihapus oleh pengguna
                    }

                    // 1. FILTER ORDER KEDALUWARSA / DRAF LAMA (> 24 JAM):
                    // Pesanan lokal yang sudah lebih dari 24 jam dan belum pernah ada di server
                    // adalah draf lama / percobaan input yang sudah ditinggalkan. Jangan dibangkitkan!
                    const createdTime = co.createdAt ? new Date(co.createdAt).getTime() : 0;
                    const isStaleDraft = createdTime > 0 && (Date.now() - createdTime > 24 * 60 * 60 * 1000);
                    if (isStaleDraft) {
                      return;
                    }

                    // 2. FILTER DUPLIKASI TERHADAP SPK AKTIF:
                    // Jika pesanan dengan nomor SPK serupa (misal SPK-202611-038) atau konsumen + qty yang sama
                    // sudah ada di server dan tahapannya sudah maju (misal di SEWING, CUTTING, dsb),
                    // maka draf lokal ini adalah duplikat lama yang tidak boleh di-sync!
                    const coSpkPrefix = coSpk.replace(/-[a-z0-9]{4}$/i, '');
                    const duplicateActive = Array.from(orderMap.values()).some((existing) => {
                      const exSpk = (existing.spkNumber || '').toLowerCase().trim();
                      const exPrefix = exSpk.replace(/-[a-z0-9]{4}$/i, '');
                      const samePrefix = Boolean(coSpkPrefix && coSpkPrefix.length > 10 && coSpkPrefix === exPrefix);
                      const sameCustomerAndQty = (existing.customerName || '').toLowerCase().trim() === (co.customerName || '').toLowerCase().trim() &&
                        Number(existing.totalQty || 0) === Number(co.totalQty || 0) &&
                        Number(existing.totalQty || 0) > 0;
                      return samePrefix || sameCustomerAndQty;
                    });
                    if (duplicateActive) {
                      return;
                    }

                    const inServer = orderMap.has(co.id) || (co.spkNumber && Array.from(orderMap.values()).some((o) => o.spkNumber === co.spkNumber));
                    if (!inServer) {
                      // Masukkan ke orderMap secara permanen tanpa batas waktu
                      orderMap.set(co.id, co);
                      stillUnsynced.push(co);
                    }
                  });

                  // Perbarui list unsynced di localStorage (hanya simpan yang benar-benar belum di server)
                  if (stillUnsynced.length !== clientOrders.length) {
                    localStorage.setItem('armey_client_submitted_orders', JSON.stringify(stillUnsynced));
                  }

                  // Auto-retry sync di background untuk pesanan yang belum tersimpan di server
                  if (stillUnsynced.length > 0) {
                    stillUnsynced.forEach((unOrder) => {
                      fetch('/api/orders', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(unOrder),
                      }).catch((e) => console.warn('[AutoSync] Retry sync order gagal:', e));
                    });
                  }
                }
              } catch (storageErr) {
                console.warn('[loadDataFromDb] Gagal sinkron armey_client_submitted_orders:', storageErr);
              }
            }

            // Pertahankan order lokal dari state sebelumnya HANYA jika baru saja dibuat (< 60 detik) dan belum sempat masuk server
            prev.forEach((po) => {
              if (po.id && !orderMap.has(po.id)) {
                const poId = (po.id || '').toLowerCase().trim();
                const poSpk = (po.spkNumber || '').toLowerCase().trim();
                if (!deletedIdsSet.has(poId) && (!poSpk || !deletedIdsSet.has(poSpk))) {
                  const createdTime = po.createdAt ? new Date(po.createdAt).getTime() : 0;
                  const isFreshLocalOrder = createdTime > 0 && (Date.now() - createdTime < 60 * 1000);
                  if (isFreshLocalOrder) {
                    orderMap.set(po.id, po);
                  }
                }
              }
            });

            return Array.from(orderMap.values());
          });

          // Pantau Perubahan Real-Time Lintas Perangkat untuk Notifikasi Suara & Melayang
          if (typeof window !== 'undefined' && Array.isArray(cleanDbOrders)) {
            if (!isInitialLoadDoneRef.current) {
              cleanDbOrders.forEach((o) => {
                const entry = {
                  status: o.productionStatus,
                  spk: o.spkNumber,
                  name: o.customerName,
                };
                knownOrdersMapRef.current.set(o.id, entry);
                if (o.spkNumber) {
                  knownOrdersMapRef.current.set(o.spkNumber, entry);
                }
              });
              isInitialLoadDoneRef.current = true;
            } else {
              cleanDbOrders.forEach((so) => {
                const prevKnown = knownOrdersMapRef.current.get(so.id) || (so.spkNumber ? knownOrdersMapRef.current.get(so.spkNumber) : undefined);
                if (!prevKnown) {
                  // ORDER BARU MASUK DARI REMOTE / CLIENT FORM (Hanya jika belum tercatat di snapshot)
                  window.dispatchEvent(new CustomEvent('armey_mobile_order_notification', {
                    detail: {
                      title: `Order Baru: ${so.spkNumber}! 🎉`,
                      message: `${so.customerName} - ${so.productType || 'Pakaian Custom'} (${so.totalQty || 1} Pcs)`,
                      badge: 'ORDER BARU',
                      orderId: so.id,
                    }
                  }));
                } else if (prevKnown.status !== so.productionStatus) {
                  // PERPINDAHAN ESTAFET DARI REMOTE
                  const fromLbl = WORKFLOW_STAGE_SHORT_LABELS[prevKnown.status] || prevKnown.status;
                  const toLbl = WORKFLOW_STAGE_SHORT_LABELS[so.productionStatus] || so.productionStatus;
                  window.dispatchEvent(new CustomEvent('armey_mobile_relay_notification', {
                    detail: {
                      orderId: so.id,
                      spkNumber: so.spkNumber,
                      customerName: so.customerName,
                      fromStage: prevKnown.status,
                      fromStageLabel: fromLbl,
                      toStage: so.productionStatus,
                      toStageLabel: toLbl,
                      notice: so.currentDepartmentNotice,
                    }
                  }));
                }
              });

              // Perbarui snapshot cache untuk ID dan SPK Number
              cleanDbOrders.forEach((o) => {
                const entry = {
                  status: o.productionStatus,
                  spk: o.spkNumber,
                  name: o.customerName,
                };
                knownOrdersMapRef.current.set(o.id, entry);
                if (o.spkNumber) {
                  knownOrdersMapRef.current.set(o.spkNumber, entry);
                }
              });
            }
          }
        }

        if (Array.isArray(dbInventory) && dbInventory.length > 0) {
          const deletedSpkSet = new Set<string>();
          if (typeof window !== 'undefined') {
            try {
              const rawDel = localStorage.getItem('armey_deleted_order_ids');
              if (rawDel) {
                JSON.parse(rawDel).forEach((x: string) => {
                  const c = String(x).toLowerCase().trim();
                  if (c) {
                    deletedSpkSet.add(c);
                    deletedSpkSet.add(c.replace(/[^a-z0-9]/g, ''));
                  }
                });
              }
            } catch {}
          }
          if (Array.isArray(ordersRes?.deletedOrderIds)) {
            ordersRes.deletedOrderIds.forEach((x: string) => {
              const c = String(x).toLowerCase().trim();
              if (c) {
                deletedSpkSet.add(c);
                deletedSpkSet.add(c.replace(/[^a-z0-9]/g, ''));
              }
            });
          }

          setInventory(
            dbInventory
              .filter((i: any) => {
                const s = (i.spkNumber || '').toLowerCase().trim();
                const sNorm = s.replace(/[^a-z0-9]/g, '');
                const o = (i.orderId || '').toLowerCase().trim();
                const oNorm = o.replace(/[^a-z0-9]/g, '');
                if (s && (deletedSpkSet.has(s) || deletedSpkSet.has(sNorm))) return false;
                if (o && (deletedSpkSet.has(o) || deletedSpkSet.has(oNorm))) return false;
                return true;
              })
              .map((i: any) => ({ ...i, unitCost: i.unitCost || 0, isReal: true }))
          );
        }

        // Ambil data transaksi dari API (Hanya timpa state jika respons server valid & berubah)
        if (txsRes && txsRes.success && txsRes.unchanged) {
          return;
        }

        let dbTransactions: any[] = [];
        let serverDeletedTxIds: string[] = [];
        let hasValidTxResponse = false;
        if (txsRes && txsRes.success && Array.isArray(txsRes.data)) {
          dbTransactions = txsRes.data;
          hasValidTxResponse = true;
          if (txsRes.version) {
            lastTxVersionRef.current = Number(txsRes.version) || 0;
          }
          if (Array.isArray(txsRes.deletedIds)) {
            serverDeletedTxIds = txsRes.deletedIds;
          }
        } else if (Array.isArray(txsRes)) {
          dbTransactions = txsRes;
          hasValidTxResponse = true;
        }

        if (!hasValidTxResponse) {
          return;
        }

        // Ambil daftar hitam transaksi yang telah dihapus permanen (Tombstone List)
        let localDeletedTxIds: string[] = [];
        if (typeof window !== 'undefined') {
          try {
            const raw = localStorage.getItem('armey_deleted_transaction_ids');
            if (raw) localDeletedTxIds = JSON.parse(raw);
          } catch (e) {}
        }

        const combinedDeletedTxIds = Array.from(new Set([
          ...localDeletedTxIds,
          ...serverDeletedTxIds,
        ].map((s: any) => String(s).trim()))).filter(Boolean);

        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('armey_deleted_transaction_ids', JSON.stringify(combinedDeletedTxIds));
          } catch (e) {}
        }
        const allDeletedTxSet = new Set<string>(combinedDeletedTxIds);

        // Filter dbTransactions agar transaksi yang telah dihapus tidak pernah masuk
        let effectiveTxs: any[] = (Array.isArray(dbTransactions) ? dbTransactions : [])
          .filter((t: any) => t && t.id && !allDeletedTxSet.has(String(t.id).trim()));

        if (typeof window !== 'undefined') {
          const cachedTxsRaw = localStorage.getItem('armey_finance_transactions');
          if (cachedTxsRaw) {
            try {
              const cachedTxs = JSON.parse(cachedTxsRaw);
              if (Array.isArray(cachedTxs)) {
                // Bersihkan cache lokal dari transaksi yang telah dihapus atau invalid/phantom
                const purgedCachedTxs = cachedTxs.filter((t: any) => {
                  if (!t || !t.id) return false;
                  if (allDeletedTxSet.has(String(t.id).trim())) return false;
                  const amt = Number(t.amount || 0);
                  if (amt < 1000) return false;
                  if (!t.category || String(t.category).trim() === '') return false;
                  if (!t.description || String(t.description).trim() === '' || String(t.description).trim() === '-') return false;
                  return true;
                });
                // Server adalah Single Source of Truth: sinkronkan cache lokal langsung dengan data server terbaru
                // (tidak lagi mengunggah ulang transaksi lama dari localStorage agar data terhapus/diedit tidak kembali).
                if (purgedCachedTxs.length !== cachedTxs.length) {
                  localStorage.setItem('armey_finance_transactions', JSON.stringify(purgedCachedTxs));
                }
              }
            } catch (e) {}
          }
        }

        // Jalankan rekonsiliasi otomatis order & kas DP / pelunasan dengan tombstone & deduplikasi semantik
        const activeOrdersForReconciliation = cleanDbOrders.length > 0 ? cleanDbOrders : dbOrders;
        const { reconciledTransactions, newTransactions, prunedDuplicateIds } = reconcileOrderTransactions(
          activeOrdersForReconciliation,
          effectiveTxs,
          allDeletedTxSet
        );
        if (Array.isArray(prunedDuplicateIds) && prunedDuplicateIds.length > 0) {
          prunedDuplicateIds.forEach((pid) => allDeletedTxSet.add(pid));
          if (typeof window !== 'undefined') {
            try {
              const curDelRaw = localStorage.getItem('armey_deleted_transaction_ids');
              const curDel = curDelRaw ? JSON.parse(curDelRaw) : [];
              const merged = Array.from(new Set([...curDel, ...prunedDuplicateIds]));
              localStorage.setItem('armey_deleted_transaction_ids', JSON.stringify(merged));
            } catch (e) {}
          }
        }
        const finalTxs = reconciledTransactions.filter((t: any) => t && t.id && !allDeletedTxSet.has(String(t.id).trim()));
        setTransactions(finalTxs);
        if (typeof window !== 'undefined') {
          localStorage.setItem('armey_finance_transactions', JSON.stringify(finalTxs));
        }
        if (newTransactions.length > 0) {
          const reallyNew = newTransactions.filter((t) => t && t.id && !syncedTransactionIdsRef.current.has(String(t.id).trim()));
          if (reallyNew.length > 0) {
            reallyNew.forEach((t) => syncedTransactionIdsRef.current.add(String(t.id).trim()));
            syncMultipleFinancialTransactions(reallyNew).catch((err) => {
              console.warn('Gagal sync transaksi baru ke server:', err);
            });
          }
        }
      } catch (err) {
        console.warn('Gagal memuat data dari database server, menggunakan data cache lokal:', err);
      }
    }, []);

    // 0. SINKRONISASI REAL-TIME ZERO-DELAY (<100ms) VIA SERVER-SENT EVENTS & MOBILE AUTO-WAKEUP
    const { status: realtimeStatus, isManualSyncing, forceFastSync } = useRealtimeSync({
      onSyncTrigger: (isFull?: boolean) => loadDataFromDb(isFull),
      enabled: isAuthenticated,
    });

    useEffect(() => {
      if (!isAuthenticated) return;
      loadDataFromDb(true);

    const syncOrdersFromStorage = () => {
      if (typeof window === 'undefined') return;
      try {
        const deletedIdsRaw = localStorage.getItem('armey_deleted_order_ids');
        let parsedDeleted: string[] = [];
        if (deletedIdsRaw) {
          try {
            parsedDeleted = JSON.parse(deletedIdsRaw);
          } catch (e) {}
        }
        const combined = Array.from(new Set([
          ...parsedDeleted,
          'ord-1791452212439',
          '1791452212439',
        ].map((s) => String(s).toLowerCase().trim()))).filter(Boolean);
        const deletedIdsSet = new Set<string>(combined);

        setOrders((prev) => {
          return prev.filter((o) => {
            const oId = (o.id || '').toLowerCase().trim();
            const oSpk = (o.spkNumber || '').toLowerCase().trim();
            const sp = (o.salesPerson || '').toLowerCase();
            const cn = (o.customerName || '').toLowerCase();
            if (sp.includes('siti') || cn.includes('siti') || o.totalPrice === 24275000) return false;
            if (cn.includes('dedi cobuzer')) return false;
            return !deletedIdsSet.has(oId) && (!oSpk || !deletedIdsSet.has(oSpk));
          });
        });
      } catch (e) {
        console.error('Error in syncOrdersFromStorage:', e);
      }
    };

    syncOrdersFromStorage();
    loadDataFromDb(true); // Load semua data awal (orders, inventory, finance)

    // 1. Sinkronisasi Data Karyawan Real-Time Cloud (Laptop & HP otomatis sync tiap 5 detik)
    const stopEmployeeSync = startRealtimeEmployeeSync(5000);

    // 2. Sinkronisasi Data Lintas Perangkat Real-Time via Unified Sync Engine (1 Detak Koordinasi Terpusat)
    const unregisterSync = syncEngine.registerTask('page_orders_sync', (tick: number, versionChanged: boolean) => {
      if (versionChanged || tick % 3 === 0) {
        loadDataFromDb(false);
      }
    }, 1);

    const handleWindowFocus = () => {
      syncOrdersFromStorage();
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        syncOrdersFromStorage();
      }
    };

    const handleEmployeeUpdated = () => {
      const emps = getOfficialEmployees();
      setOfficialEmployeesList(emps);
      const cur = getCurrentLoggedInEmployee();
      if (cur) {
        const match = emps.find((e) => e.id === cur.id);
        if (match) setCurrentEmployee(match);
      }
    };

    // 3. BroadcastChannel: Instant Cross-tab / Window Relay Sync (0ms delay)
    let broadcastChannel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        broadcastChannel = new BroadcastChannel('armey_relay_sync');
        broadcastChannel.onmessage = (event) => {
          if (event.data?.type === 'ORDER_DELETED' && Array.isArray(event.data.purgeList)) {
            const pSet = new Set(event.data.purgeList.map((s: string) => String(s).toLowerCase().trim()));
            setOrders((prev) => prev.filter((o) => {
              const oId = (o.id || '').toLowerCase().trim();
              const oSpk = (o.spkNumber || '').toLowerCase().trim();
              const oQuot = (o.quotationNumber || '').toLowerCase().trim();
              return !pSet.has(oId) && !pSet.has(oSpk) && !pSet.has(oQuot);
            }));
            setTransactions((prev) => prev.filter((t) => {
              const tOrderId = (t.orderId || '').toLowerCase().trim();
              const tSpk = (t.spkNumber || '').toLowerCase().trim();
              if (tOrderId && pSet.has(tOrderId)) return false;
              if (tSpk && pSet.has(tSpk)) return false;
              if (t.id?.startsWith('tx-dp-') || t.id?.startsWith('tx-pelunasan-')) {
                const extracted = t.id.replace('tx-dp-', '').replace('tx-pelunasan-', '').toLowerCase().trim();
                if (pSet.has(extracted)) return false;
              }
              return true;
            }));
          }
          if (event.data?.type === 'ORDER_SYNC' && event.data.orderId) {
            const syncOrderId = event.data.orderId;
            const nextStatus = event.data.productionStatus;
            const prevEntry = knownOrdersMapRef.current.get(syncOrderId);
            if (prevEntry && prevEntry.status !== nextStatus) {
              const fromLbl = WORKFLOW_STAGE_SHORT_LABELS[prevEntry.status] || prevEntry.status;
              const toLbl = WORKFLOW_STAGE_SHORT_LABELS[nextStatus] || nextStatus;
              window.dispatchEvent(new CustomEvent('armey_mobile_relay_notification', {
                detail: {
                  orderId: syncOrderId,
                  spkNumber: event.data.spkNumber || prevEntry.spk,
                  customerName: prevEntry.name || 'Konsumen',
                  fromStage: prevEntry.status,
                  fromStageLabel: fromLbl,
                  toStage: nextStatus,
                  toStageLabel: toLbl,
                  notice: event.data.currentDepartmentNotice,
                }
              }));
              knownOrdersMapRef.current.set(syncOrderId, {
                status: nextStatus,
                spk: event.data.spkNumber || prevEntry.spk,
                name: prevEntry.name,
              });
            }
            setOrders((prev) => prev.map((o) => {
              if (o.id === event.data.orderId || o.spkNumber === event.data.spkNumber || (o.spkNumber && o.spkNumber === event.data.orderId)) {
                return {
                  ...o,
                  productionStatus: event.data.productionStatus,
                  currentDepartmentNotice: event.data.currentDepartmentNotice || o.currentDepartmentNotice,
                  stageTimestamps: { ...(o.stageTimestamps || {}), ...(event.data.stageTimestamps || {}) },
                  progressPhotos: (event.data.photos && event.data.photos.length > 0) ? event.data.photos : (o.progressPhotos || []),
                  productionPhotos: (event.data.photos && event.data.photos.length > 0) ? event.data.photos : (o.productionPhotos || []),
                };
              }
              return o;
            }));
          }
          if (event.data?.type === 'PHOTO_DELETED' && event.data.orderId) {
            const { orderId, photoId, photoUrl } = event.data;
            setOrders((prev) => prev.map((o) => {
              if (o.id === orderId || o.spkNumber === orderId) {
                const photoFilter = (pList?: any[]) => (pList || []).filter((p: any) => {
                  if (photoId && p.id === photoId) return false;
                  if (photoUrl && (p.photoUrl === photoUrl || p.url === photoUrl)) return false;
                  return true;
                });
                return {
                  ...o,
                  progressPhotos: photoFilter(o.progressPhotos),
                  productionPhotos: photoFilter(o.productionPhotos),
                };
              }
              return o;
            }));
          }
          if (event.data?.type === 'TRANSACTION_DELETED' && event.data.id) {
            const delTxId = String(event.data.id).trim();
            setTransactions((prev) => prev.filter((t) => String(t.id).trim() !== delTxId));
            if (typeof window !== 'undefined') {
              try {
                const raw = localStorage.getItem('armey_deleted_transaction_ids');
                const list = raw ? JSON.parse(raw) : [];
                if (!list.includes(delTxId)) {
                  list.push(delTxId);
                  localStorage.setItem('armey_deleted_transaction_ids', JSON.stringify(list));
                }
                const txRaw = localStorage.getItem('armey_finance_transactions');
                if (txRaw) {
                  const txs = JSON.parse(txRaw);
                  if (Array.isArray(txs)) {
                    localStorage.setItem('armey_finance_transactions', JSON.stringify(txs.filter((t: any) => String(t.id).trim() !== delTxId)));
                  }
                }
              } catch (e) {}
            }
          }
          syncOrdersFromStorage();
          loadDataFromDb();
        };
      } catch {}
    }

    const handleOrdersForceSync = () => {
      loadDataFromDb();
      syncOrdersFromStorage();
    };

    const handleOpenRelayTab = () => {
      setActiveTab('relay');
    };
    const handleOpenOrdersTab = (e: any) => {
      setActiveTab('orders');
      if (e.detail?.orderId) {
        const target = unifiedOrders.find((o) => o.id === e.detail.orderId || o.spkNumber === e.detail.orderId);
        if (target) setSelectedSpkOrder(target);
      }
    };

    window.addEventListener('storage', syncOrdersFromStorage);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('visibilitychange', handleVisibility);
    const handleTransactionsUpdated = (e: any) => {
      if (Array.isArray(e.detail)) {
        setTransactions(e.detail);
      }
    };
    window.addEventListener('armey_transactions_updated', handleTransactionsUpdated);

    const handlePhotoDeleted = (e: any) => {
      const { orderId, photoId, photoUrl } = e.detail || {};
      if (!orderId) return;
      setOrders((prev) => prev.map((o) => {
        if (o.id === orderId || o.spkNumber === orderId) {
          const photoFilter = (pList?: any[]) => (pList || []).filter((p: any) => {
            if (photoId && p.id === photoId) return false;
            if (photoUrl && (p.photoUrl === photoUrl || p.url === photoUrl)) return false;
            return true;
          });
          return {
            ...o,
            progressPhotos: photoFilter(o.progressPhotos),
            productionPhotos: photoFilter(o.productionPhotos),
          };
        }
        return o;
      }));
    };
    window.addEventListener('armey_photo_deleted', handlePhotoDeleted);
    window.addEventListener('armey_order_updated', syncOrdersFromStorage);
    window.addEventListener('armey_orders_updated', handleOrdersForceSync);
    window.addEventListener('armey_relay_updated', handleOrdersForceSync);
    const handleInventoryUpdated = async () => {
      try {
        const res = await fetch(`/api/inventory?t=${Date.now()}`);
        const data = await res.json();
        const items = Array.isArray(data?.data) ? data.data : (Array.isArray(data?.inventory) ? data.inventory : []);
        if (items.length > 0 || data?.success) {
          const deletedSpkSet = new Set<string>();
          if (typeof window !== 'undefined') {
            try {
              const rawDel = localStorage.getItem('armey_deleted_order_ids');
              if (rawDel) {
                JSON.parse(rawDel).forEach((x: string) => {
                  const c = String(x).toLowerCase().trim();
                  if (c) {
                    deletedSpkSet.add(c);
                    deletedSpkSet.add(c.replace(/[^a-z0-9]/g, ''));
                  }
                });
              }
            } catch {}
          }
          setInventory(
            items
              .filter((i: any) => {
                const s = (i.spkNumber || '').toLowerCase().trim();
                const sNorm = s.replace(/[^a-z0-9]/g, '');
                const o = (i.orderId || '').toLowerCase().trim();
                const oNorm = o.replace(/[^a-z0-9]/g, '');
                if (s && (deletedSpkSet.has(s) || deletedSpkSet.has(sNorm))) return false;
                if (o && (deletedSpkSet.has(o) || deletedSpkSet.has(oNorm))) return false;
                return true;
              })
              .map((i: any) => ({ ...i, unitCost: Number(i.unitCost || 0), isReal: true }))
          );
        }
      } catch (e) {}
    };
    window.addEventListener('armey_inventory_updated', handleInventoryUpdated);
    window.addEventListener('armey-employees-updated', handleEmployeeUpdated);
    window.addEventListener('armey_open_relay_tab', handleOpenRelayTab);
    window.addEventListener('armey_open_orders_tab', handleOpenOrdersTab);

    return () => {
      unregisterSync();
      stopEmployeeSync();
      if (broadcastChannel) {
        broadcastChannel.close();
      }
      window.removeEventListener('storage', syncOrdersFromStorage);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('armey_transactions_updated', handleTransactionsUpdated);
      window.removeEventListener('armey_order_updated', syncOrdersFromStorage);
      window.removeEventListener('armey_photo_deleted', handlePhotoDeleted);
      window.removeEventListener('armey_orders_updated', handleOrdersForceSync);
      window.removeEventListener('armey_relay_updated', handleOrdersForceSync);
      window.removeEventListener('armey_inventory_updated', handleInventoryUpdated);
      window.removeEventListener('armey-employees-updated', handleEmployeeUpdated);
      window.removeEventListener('armey_open_relay_tab', handleOpenRelayTab);
      window.removeEventListener('armey_open_orders_tab', handleOpenOrdersTab);
    };
  }, [isAuthenticated]);

  const handleCopyClientLink = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/pesan`;
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleShareClientLinkWa = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/pesan`;
      const msg = encodeURIComponent(
        `Halo Kak! Silakan isi rincian pesanan konveksi Anda secara mandiri melalui link portal AL HIJAZ GARMENT berikut:\n\n🔗 ${url}\n\nSetelah diisi, estimasi harga dan Surat Perintah Kerja (SPK) akan terbit otomatis secara akurat. Terima kasih! 🙏`
      );
      window.open(`https://wa.me/?text=${msg}`, '_blank');
    }
  };

  // Target Omzet & Filter Waktu Khusus Dashboard Marketing (Tersinkron dengan Pengaturan Owner)
  const [revenueConfig, setRevenueConfig] = useState<RevenueTargetConfig>(() => getRevenueTargetConfig());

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

  // Single Source of Truth: Data pesanan yang selalu tersinkronisasi 100% antar-divisi & role
  const unifiedOrders = useMemo(() => {
    return orders;
  }, [orders]);

  const [marketingTimeFilter, setMarketingTimeFilter] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'LAST_MONTH' | 'YEARLY'>('MONTHLY');

  const marketingFilteredOrders = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const thisMonthStr = todayStr.slice(0, 7);
    const thisYearStr = todayStr.slice(0, 4);
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthStr = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;

    return unifiedOrders.filter((o) => {
      const d = o.orderDate || o.deadline;
      if (!d) return true;
      if (marketingTimeFilter === 'DAILY') {
        return d.startsWith(todayStr);
      }
      if (marketingTimeFilter === 'WEEKLY') {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        return d >= sevenDaysAgo;
      }
      if (marketingTimeFilter === 'MONTHLY') {
        return d.startsWith(thisMonthStr);
      }
      if (marketingTimeFilter === 'LAST_MONTH') {
        return d.startsWith(lastMonthStr);
      }
      if (marketingTimeFilter === 'YEARLY') {
        return d.startsWith(thisYearStr);
      }
      return true;
    });
  }, [unifiedOrders, marketingTimeFilter]);

  const marketingFilteredTransactions = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const thisMonthStr = todayStr.slice(0, 7);
    const thisYearStr = todayStr.slice(0, 4);
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthStr = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;

    return transactions.filter((t) => {
      const d = t.date;
      if (!d) return true;
      if (marketingTimeFilter === 'DAILY') {
        return d.startsWith(todayStr);
      }
      if (marketingTimeFilter === 'WEEKLY') {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        return d >= sevenDaysAgo;
      }
      if (marketingTimeFilter === 'MONTHLY') {
        return d.startsWith(thisMonthStr);
      }
      if (marketingTimeFilter === 'LAST_MONTH') {
        return d.startsWith(lastMonthStr);
      }
      if (marketingTimeFilter === 'YEARLY') {
        return d.startsWith(thisYearStr);
      }
      return true;
    });
  }, [transactions, marketingTimeFilter]);

  const marketingPeriodOmzet = useMemo(() => {
    return marketingFilteredOrders.reduce((acc, o) => acc + o.totalPrice, 0);
  }, [marketingFilteredOrders]);

  const marketingPeriodCashIncome = useMemo(() => {
    return marketingFilteredTransactions
      .filter((t) => t.type === 'INCOME')
      .reduce((acc, t) => acc + t.amount, 0);
  }, [marketingFilteredTransactions]);

  const marketingPeriodPiutang = useMemo(() => {
    return marketingFilteredOrders
      .filter((o) => o.paymentStatus !== 'PAID')
      .reduce((acc, o) => acc + o.remainingAmount, 0);
  }, [marketingFilteredOrders]);

  const marketingPeriodTarget = useMemo(() => {
    const monthly = revenueConfig.monthlyCompanyTarget || 180000000;
    switch (marketingTimeFilter) {
      case 'DAILY': return Math.round(monthly / 25);
      case 'WEEKLY': return Math.round(monthly / 4);
      case 'MONTHLY': return monthly;
      case 'LAST_MONTH': return monthly;
      case 'YEARLY': return monthly * 12;
    }
  }, [marketingTimeFilter, revenueConfig]);

  const marketingTargetPercent = marketingPeriodTarget > 0 
    ? Math.round((marketingPeriodOmzet / marketingPeriodTarget) * 100)
    : 0;

  const marketingPeriodLabel = useMemo(() => {
    const now = new Date();
    const currentMonthName = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthName = lastMonthDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    switch (marketingTimeFilter) {
      case 'DAILY': return `Hari Ini (${now.toLocaleDateString('id-ID')})`;
      case 'WEEKLY': return '7 Hari Terakhir (Mingguan)';
      case 'MONTHLY': return `Bulan Ini (${currentMonthName})`;
      case 'LAST_MONTH': return `Bulan Lalu (${lastMonthName})`;
      case 'YEARLY': return `Tahun Ini (${now.getFullYear()})`;
    }
  }, [marketingTimeFilter]);

  // Perhitungan Jumlah Tugas yang Menunggu Tindakan untuk Role Saat Ini
  const getPendingTasksForRole = (role: UserRole) => {
    return unifiedOrders.filter((o) => {
      if (o.productionStatus === 'COMPLETED') return false;
      if (role === 'owner' || role === 'admin') return true;
      if (role === 'marketing') {
        return o.productionStatus === 'WAITING_DP' || o.productionStatus === 'WAITING_FINAL_PAYMENT';
      }
      if (role === 'desain') return o.productionStatus === 'WAITING_DESIGN';
      if (role === 'purchasing') return o.productionStatus === 'WAITING_PURCHASING';
      if (role === 'shipping') return o.productionStatus === 'WAITING_SHIPPING';
      if (role === 'produksi') {
        return ['CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(o.productionStatus);
      }
      if (role === 'potong') return o.productionStatus === 'CUTTING';
      if (role === 'sablon' || role === 'bordir') return o.productionStatus === 'APPLICATION';
      if (role === 'jahit') return o.productionStatus === 'SEWING';
      if (role === 'finishing') return o.productionStatus === 'QC_PACKING';
      return false;
    }).length;
  };

  const currentRolePendingTasks = getPendingTasksForRole(currentRole);

  // Finansial Metrics Calculation
  const totalIncome = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((acc, t) => acc + t.amount, 0);

  const netProfit = totalIncome - totalExpense;

  const totalPiutang = unifiedOrders
    .filter((o) => o.paymentStatus !== 'PAID')
    .reduce((acc, o) => acc + o.remainingAmount, 0);

  const activeOrdersCount = unifiedOrders.filter((o) => o.productionStatus !== 'COMPLETED').length;

  // Handler: Advance Relay Pipeline (Estafet Antar-Divisi) & Rekam Waktu Serah Terima + Foto Bukti
  const handleAdvanceRelay = (
    orderId: string, 
    nextStage: WorkflowStage, 
    notice: string = '',
    photos?: ProductionPhotoProof[],
    additionalUpdates?: Partial<MockOrder>
  ) => {
    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

    let finalTimestamps: Record<string, string> = {};
    let finalPhotos: ProductionPhotoProof[] = [];

    const targetOrder = unifiedOrders.find((o) => o.id === orderId || o.spkNumber === orderId);
    const isPercetakanTarget = getProductionCategory(targetOrder) === 'PERCETAKAN';

    // GATE CHECK KETAT: Oper ke Purchasing atau Produksi hanya boleh jika konsumen sudah ACC atau SPK disetujui resmi
    if (nextStage === 'WAITING_PURCHASING' || (isPercetakanTarget && nextStage === 'APPLICATION' && (targetOrder?.productionStatus === 'WAITING_DESIGN' || targetOrder?.productionStatus === 'WAITING_APPROVAL'))) {
      const isAcc = 
        targetOrder?.isCustomerAcc === true || 
        targetOrder?.spkApprovalStatus === 'APPROVED' || 
        additionalUpdates?.isCustomerAcc === true || 
        additionalUpdates?.spkApprovalStatus === 'APPROVED';
      if (!isAcc) {
        alert(
          `⛔ ESTAFET TERKUNCI:\n\nSPK ${targetOrder?.spkNumber || orderId} (${targetOrder?.customerName || 'Konsumen'}) BELUM disetujui (ACC) oleh konsumen via link tracking!\n\nSesuai SOP ketat AL HIJAZ GARMENT, pesanan TIDAK DAPAT diteruskan ke tahap berikutnya sebelum konsumen melakukan persetujuan resmi melalui nomor WhatsApp terdaftar di halaman tracking.`
        );
        return;
      }
    }

    let resolvedPayment = additionalUpdates?.paymentStatus || targetOrder?.paymentStatus || 'UNPAID';
    if (nextStage === 'WAITING_DESIGN' && resolvedPayment === 'UNPAID') {
      resolvedPayment = 'DP_PAID';
    } else if (['WAITING_SHIPPING', 'COMPLETED'].includes(nextStage)) {
      resolvedPayment = 'PAID';
    } else if (targetOrder?.productionStatus === 'WAITING_DP' && nextStage !== 'WAITING_DP') {
      if (resolvedPayment !== 'PAID') resolvedPayment = 'DP_PAID';
    }

    const updatedRemaining = additionalUpdates?.remainingAmount !== undefined
      ? additionalUpdates.remainingAmount
      : (resolvedPayment === 'PAID' ? 0 : (targetOrder?.remainingAmount ?? 0));

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId || (o.spkNumber && o.spkNumber === orderId)) {
          // Rekam riwayat waktu estafet
          const existingTimestamps = o.stageTimestamps || {};
          const updatedTimestamps = {
            ...existingTimestamps,
            [o.productionStatus]: existingTimestamps[o.productionStatus] || formattedTimestamp,
            [nextStage]: formattedTimestamp,
            ...(additionalUpdates?.stageTimestamps || {}),
          };
          finalTimestamps = updatedTimestamps;

          const existingPhotos = o.progressPhotos || o.productionPhotos || [];
          let updatedPhotos = existingPhotos;
          if (photos && photos.length > 0) {
            const newStageKeys = new Set(photos.map((p) => p.stage));
            const preserved = existingPhotos.filter((p) => !newStageKeys.has(p.stage));
            updatedPhotos = [...photos, ...preserved];

            // Sinkronkan stageTimestamps dengan foto bukti fisik aktual
            photos.forEach((p) => {
              if (p.stage && p.timestamp) {
                updatedTimestamps[p.stage] = p.timestamp;
              }
            });
          }
          finalPhotos = updatedPhotos;

          return {
            ...o,
            ...(additionalUpdates || {}),
            productionStatus: nextStage,
            currentDepartmentNotice: notice,
            paymentStatus: resolvedPayment,
            remainingAmount: updatedRemaining,
            stageTimestamps: updatedTimestamps,
            progressPhotos: updatedPhotos,
            productionPhotos: updatedPhotos,
            lastUpdatedAt: formattedTimestamp,
            _localAdvanceTime: Date.now(),
          } as any;
        }
        return o;
      })
    );

    // Otomatis sinkronkan transaksi DP atau Pelunasan ke modul Keuangan
    if (targetOrder) {
      const simulatedOrder: MockOrder = {
        ...targetOrder,
        ...(additionalUpdates || {}),
        productionStatus: nextStage,
        paymentStatus: resolvedPayment,
        remainingAmount: updatedRemaining,
      };
      setTransactions((prevTxs) => {
        const { reconciledTransactions, newTransactions } = reconcileOrderTransactions([simulatedOrder], prevTxs);
        if (newTransactions.length > 0) {
          if (typeof window !== 'undefined') {
            localStorage.setItem('armey_finance_transactions', JSON.stringify(reconciledTransactions));
          }
          syncMultipleFinancialTransactions(newTransactions).catch(() => {});
        }
        return reconciledTransactions;
      });
    }

    // Simpan ke localStorage agar halaman tracking order otomatis membaca bukti foto setiap divisi estafet
    if (typeof window !== 'undefined') {
      try {
        const overridesRaw = localStorage.getItem('armey_orders_status_override') || '{}';
        const overrides = JSON.parse(overridesRaw);
        overrides[orderId] = {
          ...(overrides[orderId] || {}),
          ...(additionalUpdates || {}),
          _savedAt: Date.now(),
          productionStatus: nextStage,
          currentDepartmentNotice: notice,
          paymentStatus: resolvedPayment,
          remainingAmount: updatedRemaining,
          stageTimestamps: finalTimestamps,
          progressPhotos: finalPhotos,
          productionPhotos: finalPhotos,
          lastUpdatedAt: formattedTimestamp,
        };
        if (targetOrder?.spkNumber) {
          overrides[targetOrder.spkNumber] = overrides[orderId];
        }
        if (targetOrder?.id) {
          overrides[targetOrder.id] = overrides[orderId];
        }
        localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));

        const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
        if (clientOrdersRaw) {
          const clientOrders = JSON.parse(clientOrdersRaw);
          const idx = clientOrders.findIndex((co: any) => co.id === orderId || co.spkNumber === orderId);
          if (idx !== -1) {
            clientOrders[idx] = {
              ...clientOrders[idx],
              ...(additionalUpdates || {}),
              _savedAt: Date.now(),
              productionStatus: nextStage,
              currentDepartmentNotice: notice,
              paymentStatus: resolvedPayment,
              remainingAmount: updatedRemaining,
              stageTimestamps: finalTimestamps,
              progressPhotos: finalPhotos,
              productionPhotos: finalPhotos,
              lastUpdatedAt: formattedTimestamp,
            };
            localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
          }
        }

        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));

        // Notifikasi Suara & Melayang untuk Perpindahan Estafet Lokal
        if (targetOrder) {
          const fromLbl = WORKFLOW_STAGE_SHORT_LABELS[targetOrder.productionStatus] || targetOrder.productionStatus;
          const toLbl = WORKFLOW_STAGE_SHORT_LABELS[nextStage] || nextStage;
          const spkNum = targetOrder.spkNumber || orderId;
          const custName = targetOrder.customerName || 'Konsumen';

          const entry = {
            status: nextStage,
            spk: spkNum,
            name: custName,
          };
          knownOrdersMapRef.current.set(orderId, entry);
          if (targetOrder.id) {
            knownOrdersMapRef.current.set(targetOrder.id, entry);
          }
          if (spkNum) {
            knownOrdersMapRef.current.set(spkNum, entry);
          }

          window.dispatchEvent(new CustomEvent('armey_mobile_relay_notification', {
            detail: {
              orderId,
              spkNumber: spkNum,
              customerName: custName,
              fromStage: targetOrder.productionStatus,
              fromStageLabel: fromLbl,
              toStage: nextStage,
              toStageLabel: toLbl,
              notice: notice,
            }
          }));
        }

        if ('BroadcastChannel' in window) {
          try {
            const ch = new BroadcastChannel('armey_relay_sync');
            ch.postMessage({
              type: 'ORDER_SYNC',
              orderId,
              productionStatus: nextStage,
              timestamp: Date.now(),
            });
            ch.close();
          } catch {}
        }
      } catch (err) {
        console.warn('LocalStorage sync error:', err);
      }
    }

    // Simpan perubahan tahapan alur kerja & timestamps + foto bukti + field pelengkap ke database server
    const WORKSHOP_STAGES_BEYOND_DESIGN = [
      'WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'
    ];
    const isBeyondDesign = WORKSHOP_STAGES_BEYOND_DESIGN.includes(nextStage);

    const serverPayload: Partial<MockOrder> = {
      paymentStatus: resolvedPayment,
      remainingAmount: updatedRemaining,
      lastUpdatedAt: formattedTimestamp,
      ...(isBeyondDesign ? {
        isCustomerAcc: true,
        spkApprovalStatus: 'APPROVED',
      } : {}),
      ...(additionalUpdates || {}),
    };

    const persistRelayUpdate = async () => {
      let saved = false;
      let lastErrorMessage = '';
      try {
        const actionRes = await updateOrderStatus(orderId, nextStage, notice, finalTimestamps, finalPhotos, serverPayload);
        if (actionRes && actionRes.success) {
          saved = true;
        } else if (actionRes && actionRes.error) {
          lastErrorMessage = actionRes.error;
        }
      } catch (err: any) {
        console.warn('[handleAdvanceRelay] Server action failed, trying REST API fallback:', err);
        lastErrorMessage = err?.message || '';
      }

      // Selalu jalankan REST API PATCH jika Server Action gagal atau belum tersimpan
      if (!saved) {
        try {
          const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              productionStatus: nextStage,
              currentDepartmentNotice: notice,
              stageTimestamps: finalTimestamps,
              progressPhotos: finalPhotos,
              productionPhotos: finalPhotos,
              ...serverPayload,
            }),
          });
          const json = await res.json();
          if (json && json.success) {
            saved = true;
          } else if (json && json.message) {
            lastErrorMessage = json.message;
          }
        } catch (fetchErr: any) {
          console.error('[handleAdvanceRelay] Fallback REST API PATCH juga gagal:', fetchErr);
        }
      }

      // JIKA DITOLAK EKSPLISIT OLEH VALIDATION GUARD SERVER (Misal: Ditolak Guard Validasi ACC Konsumen):
      const isExplicitGuardRejection = lastErrorMessage && (
        lastErrorMessage.includes('BELUM DI-ACC') || 
        lastErrorMessage.includes('REVISI DESAIN') || 
        lastErrorMessage.includes('VALIDATION GUARD')
      );

      if (!saved && isExplicitGuardRejection && targetOrder) {
        console.warn('[handleAdvanceRelay] Reverting optimistic update due to explicit business guard rejection:', lastErrorMessage);
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId || o.spkNumber === orderId ? targetOrder : o))
        );
        try {
          const ovRaw = localStorage.getItem('armey_orders_status_override') || '{}';
          const ov = JSON.parse(ovRaw);
          if (ov[orderId]) {
            // Kembalikan status produksi tetapi pertahankan foto bukti yang sudah diunggah
            ov[orderId].productionStatus = targetOrder.productionStatus;
            ov[orderId].isCustomerAcc = targetOrder.isCustomerAcc;
            ov[orderId].spkApprovalStatus = targetOrder.spkApprovalStatus;
            ov[orderId]._savedAt = Date.now();
          }
          if (targetOrder.spkNumber && ov[targetOrder.spkNumber]) {
            ov[targetOrder.spkNumber].productionStatus = targetOrder.productionStatus;
            ov[targetOrder.spkNumber].isCustomerAcc = targetOrder.isCustomerAcc;
            ov[targetOrder.spkNumber].spkApprovalStatus = targetOrder.spkApprovalStatus;
            ov[targetOrder.spkNumber]._savedAt = Date.now();
          }
          localStorage.setItem('armey_orders_status_override', JSON.stringify(ov));
          window.dispatchEvent(new Event('storage'));
          window.dispatchEvent(new Event('armey_order_updated'));
        } catch {}

        alert(lastErrorMessage);
      }
    };

    persistRelayUpdate();
  };

  // Handler: Simpan Foto Bukti Pengerjaan Estafet (Sinkron ke DB & State)
  const handleSaveProgressPhotos = (orderId: string, photos: ProductionPhotoProof[]) => {
    const cleanPhotos = (photos || []).filter((p) => p && p.photoUrl && !p.photoUrl.startsWith('blob:'));
    const targetOrder = orders.find((o) => o.id === orderId || o.spkNumber === orderId);

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId || (o.spkNumber && o.spkNumber === orderId)) {
          const merged = mergeOrderPhotoProofs(cleanPhotos, o.progressPhotos, o.productionPhotos, o.deletedPhotoUrls);
          return {
            ...o,
            progressPhotos: merged,
            productionPhotos: merged,
          };
        }
        return o;
      })
    );

    if (typeof window !== 'undefined') {
      try {
        const overridesRaw = localStorage.getItem('armey_orders_status_override') || '{}';
        const overrides = JSON.parse(overridesRaw);
        overrides[orderId] = {
          ...(overrides[orderId] || {}),
          progressPhotos: cleanPhotos,
          productionPhotos: cleanPhotos,
        };
        if (targetOrder?.spkNumber) {
          overrides[targetOrder.spkNumber] = overrides[orderId];
        }
        if (targetOrder?.id) {
          overrides[targetOrder.id] = overrides[orderId];
        }
        localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));

        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));
      } catch (err) {
        console.warn('LocalStorage save photos error:', err);
      }
    }

    const persistPhotosToServer = async () => {
      let saved = false;
      try {
        const res = await saveOrderProgressPhotos(orderId, cleanPhotos);
        if (res && res.success) saved = true;
      } catch (err) {
        console.warn('[handleSaveProgressPhotos] Server action error, attempting REST API fallback:', err);
      }

      if (!saved) {
        try {
          await fetch(`/api/orders/${encodeURIComponent(orderId)}/photos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ photos: cleanPhotos }),
          });
        } catch (fetchErr) {
          console.error('[handleSaveProgressPhotos] REST API fallback error:', fetchErr);
        }
      }
    };
    persistPhotosToServer();
  };

  // Handler: Tambah / Edit Foto Bukti Pengerjaan Manual
  const handleAddProgressPhoto = (orderId: string, newPhoto: ProductionPhotoProof) => {
    if (!newPhoto || !newPhoto.photoUrl || newPhoto.photoUrl.startsWith('blob:')) return;
    let updatedPhotosList: ProductionPhotoProof[] = [];
    const targetOrder = orders.find((o) => o.id === orderId || o.spkNumber === orderId);

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId || (o.spkNumber && o.spkNumber === orderId)) {
          const existingPhotos = (o.progressPhotos || o.productionPhotos || []) as ProductionPhotoProof[];
          const exists = existingPhotos.some((p) => p.id === newPhoto.id || p.photoUrl === newPhoto.photoUrl);
          const updated = exists
            ? existingPhotos.map((p) => (p.id === newPhoto.id || p.photoUrl === newPhoto.photoUrl ? newPhoto : p))
            : [newPhoto, ...existingPhotos.filter((p) => p.photoUrl !== newPhoto.photoUrl)];
          updatedPhotosList = updated;
          return {
            ...o,
            progressPhotos: updated,
            productionPhotos: updated,
          };
        }
        return o;
      })
    );

    if (typeof window !== 'undefined') {
      try {
        const overridesRaw = localStorage.getItem('armey_orders_status_override') || '{}';
        const overrides = JSON.parse(overridesRaw);
        overrides[orderId] = {
          ...(overrides[orderId] || {}),
          progressPhotos: updatedPhotosList,
          productionPhotos: updatedPhotosList,
        };
        if (targetOrder?.spkNumber) {
          overrides[targetOrder.spkNumber] = overrides[orderId];
        }
        if (targetOrder?.id) {
          overrides[targetOrder.id] = overrides[orderId];
        }
        localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));

        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));

        if ('BroadcastChannel' in window) {
          try {
            const ch = new BroadcastChannel('armey_relay_sync');
            ch.postMessage({
              type: 'PHOTO_UPDATED',
              orderId,
              photos: updatedPhotosList,
              timestamp: Date.now(),
            });
            ch.close();
          } catch {}
        }
      } catch (err) {
        console.warn('LocalStorage save photo error:', err);
      }
    }

    if (updatedPhotosList.length > 0) {
      const persistAdd = async () => {
        let saved = false;
        try {
          const res = await saveOrderProgressPhotos(orderId, updatedPhotosList);
          if (res && res.success) saved = true;
        } catch (err) {
          console.warn('[handleAddProgressPhoto] Server action error, trying REST API:', err);
        }

        if (!saved) {
          try {
            await fetch(`/api/orders/${encodeURIComponent(orderId)}/photos`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ photos: updatedPhotosList }),
            });
          } catch {}
        }
      };
      persistAdd();
    }
  };

  // Handler: Add New Order
  const handleSaveNewOrder = (newOrder: MockOrder) => {
    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

    const initializedOrder: MockOrder = {
      ...newOrder,
      productionStatus: 'WAITING_DP',
      currentDepartmentNotice: 'Tugas Marketing / Keuangan: Buat penawaran quotation & verifikasi penerimaan DP 50%.',
      stageTimestamps: {
        ...(newOrder.stageTimestamps || {}),
        WAITING_DP: formattedTimestamp,
      },
      lastUpdatedAt: formattedTimestamp,
    };

    // Pastikan ID dan SPK pesanan baru tidak ada di dalam armey_deleted_order_ids
    if (typeof window !== 'undefined') {
      try {
        const deletedRaw = localStorage.getItem('armey_deleted_order_ids');
        if (deletedRaw) {
          const parsedDel: string[] = JSON.parse(deletedRaw);
          const oId = (initializedOrder.id || '').toLowerCase().trim();
          const oSpk = (initializedOrder.spkNumber || '').toLowerCase().trim();
          const cleanDel = parsedDel.filter((d) => {
            const dl = String(d).toLowerCase().trim();
            return dl !== oId && dl !== oSpk;
          });
          localStorage.setItem('armey_deleted_order_ids', JSON.stringify(cleanDel));
        }
      } catch (e) {}
    }

    setOrders((prev) => [initializedOrder, ...prev]);

    // Simpan ke localStorage agar sinkron permanen saat refresh atau reload tab
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_client_submitted_orders');
        const list: MockOrder[] = stored ? JSON.parse(stored) : [];
        const exists = list.some((o) => o.id === initializedOrder.id || o.spkNumber === initializedOrder.spkNumber);
        if (!exists) {
          list.unshift(initializedOrder);
          try {
            localStorage.setItem('armey_client_submitted_orders', JSON.stringify(list));
          } catch (storageErr) {
            console.warn('LocalStorage quota hampir penuh, menyimpan 20 order terbaru...');
            try {
              localStorage.setItem('armey_client_submitted_orders', JSON.stringify(list.slice(0, 20)));
            } catch (trimErr) {
              console.warn('Gagal simpan ke localStorage:', trimErr);
            }
          }
        }
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));
        const newOrderEntry = {
          status: initializedOrder.productionStatus,
          spk: initializedOrder.spkNumber,
          name: initializedOrder.customerName,
        };
        knownOrdersMapRef.current.set(initializedOrder.id, newOrderEntry);
        if (initializedOrder.spkNumber) {
          knownOrdersMapRef.current.set(initializedOrder.spkNumber, newOrderEntry);
        }
        window.dispatchEvent(new CustomEvent('armey_mobile_order_notification', {
          detail: {
            title: `Order Baru: ${initializedOrder.spkNumber}! 🎉`,
            message: `${initializedOrder.customerName} - ${initializedOrder.productType} (${initializedOrder.totalQty} Pcs)`,
            badge: 'ORDER BARU',
            orderId: initializedOrder.id,
          }
        }));
      } catch (err) {
        console.warn('LocalStorage save error:', err);
      }
    }

    // Simpan pesanan baru ke database server dengan fallback API
    const savePromise = (async () => {
      try {
        const res = await createNewOrder(initializedOrder);
        if (!res.success) {
          console.warn('Server action createNewOrder gagal, mencoba via API POST /api/orders...');
          const apiRes = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(initializedOrder),
          });
          const apiJson = await apiRes.json();
          console.log('Pesanan tersimpan via fallback API:', apiJson);
        } else {
          console.log('Pesanan baru tersimpan di database server:', res);
        }
      } catch (err) {
        console.warn('Gagal simpan server action, fallback ke API POST /api/orders:', err);
        try {
          await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(initializedOrder),
          });
        } catch (apiErr) {
          console.error('Semua jalur simpan order gagal:', apiErr);
        }
      } finally {
        loadDataFromDb(false);
      }
    })();

    // Hanya catat transaksi kas masuk jika pembayaran DP telah diverifikasi dan memiliki bukti pembayaran nyata.
    // Pesanan baru yang berstatus UNPAID / belum diverifikasi bukti bayar tidak boleh membuat transaksi DP fiktif di Buku Kas.
    const isActuallyPaid = (initializedOrder.paymentStatus === 'DP_PAID' || initializedOrder.paymentStatus === 'PAID') && Boolean(initializedOrder.paymentProofUrl);
    const effectiveDp = Number(initializedOrder.dpAmount || initializedOrder.downPaymentAmount || 0);
    if (isActuallyPaid && effectiveDp > 0) {
      const incomeTx = {
        id: `tx-dp-${initializedOrder.id}`,
        date: new Date().toISOString().split('T')[0],
        type: 'INCOME' as const,
        category: 'Penerimaan Uang Muka (DP Order)',
        amount: effectiveDp,
        description: `Penerimaan DP ${initializedOrder.spkNumber} - ${initializedOrder.customerName} (${initializedOrder.productType || 'Pesanan Custom'})`,
        bankAccount: 'BCA' as const,
        orderId: initializedOrder.id,
        spkNumber: initializedOrder.spkNumber,
        receiptUrl: initializedOrder.paymentProofUrl || undefined,
        createdAt: new Date().toISOString(),
      };
      setTransactions((prev) => {
        const next = [incomeTx, ...prev.filter((t) => t.id !== incomeTx.id)];
        if (typeof window !== 'undefined') {
          localStorage.setItem('armey_finance_transactions', JSON.stringify(next));
        }
        return next;
      });
      createFinancialTransaction({
        id: incomeTx.id,
        date: incomeTx.date,
        type: 'INCOME',
        category: incomeTx.category,
        amount: incomeTx.amount,
        description: incomeTx.description,
        bankAccount: 'BCA',
        orderId: initializedOrder.id,
        spkNumber: initializedOrder.spkNumber,
        receiptUrl: incomeTx.receiptUrl,
      }).catch((e) => console.warn(e));
    }
  };

  // Handler: Update / Edit Existing Order & Invoice
  const handleUpdateOrder = (updatedOrder: MockOrder) => {
    setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id || (o.spkNumber && o.spkNumber === updatedOrder.spkNumber) ? { ...o, ...updatedOrder } : o)));
    if (selectedInvoiceOrder && (selectedInvoiceOrder.id === updatedOrder.id || (selectedInvoiceOrder.spkNumber && selectedInvoiceOrder.spkNumber === updatedOrder.spkNumber))) {
      setSelectedInvoiceOrder(updatedOrder);
    }
    if (selectedSpkOrder && (selectedSpkOrder.id === updatedOrder.id || (selectedSpkOrder.spkNumber && selectedSpkOrder.spkNumber === updatedOrder.spkNumber))) {
      setSelectedSpkOrder(updatedOrder);
    }

    // Update localStorage cache & trigger events
    try {
      const overridesRaw = localStorage.getItem('armey_orders_status_override') || '{}';
      const overrides = JSON.parse(overridesRaw);
      overrides[updatedOrder.id] = {
        ...(overrides[updatedOrder.id] || {}),
        ...updatedOrder,
        _savedAt: Date.now(),
      };
      if (updatedOrder.spkNumber) {
        overrides[updatedOrder.spkNumber] = overrides[updatedOrder.id];
      }
      localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));

      const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
      if (clientOrdersRaw) {
        const clientOrders = JSON.parse(clientOrdersRaw);
        const idx = clientOrders.findIndex((co: any) => co.id === updatedOrder.id || co.spkNumber === updatedOrder.spkNumber);
        if (idx !== -1) {
          clientOrders[idx] = { ...clientOrders[idx], ...updatedOrder };
          localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
        }
      }

      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));

      if ('BroadcastChannel' in window) {
        try {
          const ch = new BroadcastChannel('armey_relay_sync');
          ch.postMessage({
            type: 'ORDER_SYNC',
            orderId: updatedOrder.id,
            productionStatus: updatedOrder.productionStatus,
            updatedOrder,
            timestamp: Date.now(),
          });
          ch.close();
        } catch {}
      }
    } catch (e) {
      console.error('Failed saving override to localStorage:', e);
    }

    // Simpan pembaruan ke database riil via Server Action & Fallback API
    updateFullOrder(updatedOrder.id, updatedOrder).catch((err) => {
      console.warn('Gagal simpan pembaruan order via server action, mencoba POST /api/orders:', err);
      fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedOrder),
      }).catch((apiErr) => console.error('Gagal fallback API simpan order:', apiErr));
    });

    // Sinkronisasi otomatis ke modul Keuangan jika status DP atau Pelunasan berubah
    setTransactions((prevTxs) => {
      const { reconciledTransactions, newTransactions } = reconcileOrderTransactions([updatedOrder], prevTxs);
      if (newTransactions.length > 0) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('armey_finance_transactions', JSON.stringify(reconciledTransactions));
        }
        syncMultipleFinancialTransactions(newTransactions).catch(() => {});
      }
      return reconciledTransactions;
    });
  };

  // Handler: Hapus Permanen SPK / Pesanan & Seluruh Data Terkait (Keuangan, SPK, Invoice, Resi)
  const handleDeleteOrder = (orderId: string, spkNumber?: string) => {
    const cleanId = (orderId || '').trim();
    const cleanSpk = (spkNumber || '').trim();

    // 1. Temukan data pesanan di unifiedOrders untuk mendapatkan semua rujukan (ID, SPK, Quotation)
    const targetOrder = unifiedOrders.find((o) => 
      o.id === cleanId || 
      (cleanSpk && o.spkNumber === cleanSpk) ||
      o.spkNumber === cleanId ||
      o.quotationNumber === cleanId
    );

    const actualId = targetOrder?.id || cleanId;
    const actualSpk = targetOrder?.spkNumber || cleanSpk;
    const actualQuot = targetOrder?.quotationNumber || '';

    const purgeList = Array.from(new Set([actualId, actualSpk, actualQuot, cleanId, cleanSpk].filter(Boolean)));
    const purgeSet = new Set(purgeList.map((s) => s.toLowerCase().trim()));

    // 2. Hapus dari State Orders
    setOrders((prev) => prev.filter((o) => {
      const oId = (o.id || '').toLowerCase().trim();
      const oSpk = (o.spkNumber || '').toLowerCase().trim();
      const oQuot = (o.quotationNumber || '').toLowerCase().trim();
      return !purgeSet.has(oId) && !purgeSet.has(oSpk) && !purgeSet.has(oQuot);
    }));

    // 3. Hapus seluruh Transaksi Keuangan (DP, Pelunasan, Cashflow, Laba Rugi, Invoice) terkait SPK ini
    setTransactions((prev) => {
      const purgedTxIds: string[] = [];
      const filtered = prev.filter((t) => {
        const tOrderId = (t.orderId || '').toLowerCase().trim();
        const tSpk = (t.spkNumber || '').toLowerCase().trim();
        let shouldPurge = false;
        if (tOrderId && purgeSet.has(tOrderId)) shouldPurge = true;
        if (tSpk && purgeSet.has(tSpk)) shouldPurge = true;
        if (t.id?.startsWith('tx-dp-') || t.id?.startsWith('tx-pelunasan-')) {
          const extractedId = t.id.replace('tx-dp-', '').replace('tx-pelunasan-', '').toLowerCase().trim();
          if (purgeSet.has(extractedId)) shouldPurge = true;
        }
        if (t.description) {
          const descLower = t.description.toLowerCase();
          for (const p of purgeList) {
            if (p.length >= 4 && descLower.includes(p.toLowerCase())) {
              shouldPurge = true;
              break;
            }
          }
        }
        if (shouldPurge) {
          if (t.id) purgedTxIds.push(t.id);
          return false;
        }
        return true;
      });

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('armey_finance_transactions', JSON.stringify(filtered));
          if (purgedTxIds.length > 0) {
            const raw = localStorage.getItem('armey_deleted_transaction_ids');
            const curList: string[] = raw ? JSON.parse(raw) : [];
            const merged = Array.from(new Set([...curList, ...purgedTxIds]));
            localStorage.setItem('armey_deleted_transaction_ids', JSON.stringify(merged));
          }
        } catch {}
      }

      if (purgedTxIds.length > 0) {
        purgedTxIds.forEach((pId) => {
          fetch(`/api/transactions?id=${encodeURIComponent(pId)}`, { method: 'DELETE' }).catch(() => {});
          deleteFinancialTransaction(pId).catch(() => {});
        });
      }

      return filtered;
    });

    // 3b. Hapus seluruh Stok Gudang (Bahan Baku & Aksesoris) terkait SPK / Order ini
    setInventory((prev) => {
      const filtered = prev.filter((item) => {
        const iSpk = (item.spkNumber || '').toLowerCase().trim();
        const iOrderId = (item.orderId || '').toLowerCase().trim();
        if (iSpk && purgeSet.has(iSpk)) return false;
        if (iOrderId && purgeSet.has(iOrderId)) return false;
        if (item.notes) {
          const notesLower = item.notes.toLowerCase();
          for (const p of purgeList) {
            if (p.length >= 6 && notesLower.includes(p.toLowerCase())) return false;
          }
        }
        return true;
      });
      return filtered;
    });

    // 4. Tutup semua modal aktif yang mungkin sedang menampilkan pesanan / dokumen ini
    if (selectedInvoiceOrder) {
      const invId = (selectedInvoiceOrder.id || '').toLowerCase().trim();
      const invSpk = (selectedInvoiceOrder.spkNumber || '').toLowerCase().trim();
      if (purgeSet.has(invId) || purgeSet.has(invSpk)) setSelectedInvoiceOrder(null);
    }
    if (selectedSpkOrder) {
      const spkId = (selectedSpkOrder.id || '').toLowerCase().trim();
      const spkSpk = (selectedSpkOrder.spkNumber || '').toLowerCase().trim();
      if (purgeSet.has(spkId) || purgeSet.has(spkSpk)) setSelectedSpkOrder(null);
    }
    if (selectedShippingOrder) {
      const shipId = (selectedShippingOrder.id || '').toLowerCase().trim();
      const shipSpk = (selectedShippingOrder.spkNumber || '').toLowerCase().trim();
      if (purgeSet.has(shipId) || purgeSet.has(shipSpk)) setSelectedShippingOrder(null);
    }
    if (editingOrder) {
      const editId = (editingOrder.id || '').toLowerCase().trim();
      const editSpk = (editingOrder.spkNumber || '').toLowerCase().trim();
      if (purgeSet.has(editId) || purgeSet.has(editSpk)) setEditingOrder(null);
    }

    // 5. Bersihkan cache browser localStorage & simpan ke Blacklist (Tombstone List)
    if (typeof window !== 'undefined') {
      try {
        // Hapus dari armey_client_submitted_orders
        const stored = localStorage.getItem('armey_client_submitted_orders');
        if (stored) {
          const list: MockOrder[] = JSON.parse(stored);
          const filtered = list.filter((o) => {
            const oId = (o.id || '').toLowerCase().trim();
            const oSpk = (o.spkNumber || '').toLowerCase().trim();
            const oQuot = (o.quotationNumber || '').toLowerCase().trim();
            return !purgeSet.has(oId) && !purgeSet.has(oSpk) && !purgeSet.has(oQuot);
          });
          localStorage.setItem('armey_client_submitted_orders', JSON.stringify(filtered));
        }

        // Hapus dari overrides
        const overridesRaw = localStorage.getItem('armey_orders_status_override') || '{}';
        const overrides = JSON.parse(overridesRaw);
        purgeList.forEach((key) => {
          delete overrides[key];
        });
        localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));

        // Tambahkan ke armey_deleted_order_ids agar tidak pernah dibangkitkan lagi
        const deletedRaw = localStorage.getItem('armey_deleted_order_ids') || '[]';
        const deletedList: string[] = JSON.parse(deletedRaw);
        const updatedDeletedList = Array.from(new Set([...deletedList, ...purgeList])).slice(-500);
        localStorage.setItem('armey_deleted_order_ids', JSON.stringify(updatedDeletedList));

        // Broadcast ke semua tab/jendela browser lain seketika
        try {
          const bc = new BroadcastChannel('armey_relay_sync');
          bc.postMessage({
            type: 'ORDER_DELETED',
            purgeList,
            timestamp: Date.now(),
          });
          bc.close();
        } catch {}

        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));
        window.dispatchEvent(new CustomEvent('armey_inventory_updated'));
      } catch (e) {
        console.error('Failed deleting order from localStorage:', e);
      }
    }

    // 6. Eksekusi penghapusan di database server (Orders + Transactions)
    fetch(`/api/orders?id=${encodeURIComponent(actualId)}`, { method: 'DELETE' }).catch(() => {});
    if (actualSpk && actualSpk !== actualId) {
      fetch(`/api/orders?id=${encodeURIComponent(actualSpk)}`, { method: 'DELETE' }).catch(() => {});
    }
    deleteOrderAction(actualId).catch(() => {});
    if (actualSpk && actualSpk !== actualId) {
      deleteOrderAction(actualSpk).catch(() => {});
    }
  };

  // Handler: Hapus Konsumen & Seluruh Riwayat Pesanan + Keuangan Terkait
  const handleDeleteCustomer = (customerKey: string) => {
    const normalizedKey = customerKey.replace(/[^0-9]/g, '').trim().toLowerCase();

    // Temukan ID pesanan milik konsumen ini
    const customerOrders = unifiedOrders.filter((o) => {
      const phoneNorm = (o.customerPhone || '').replace(/[^0-9]/g, '');
      const nameNorm = (o.customerName || '').trim().toLowerCase();
      return phoneNorm === normalizedKey || nameNorm === customerKey.trim().toLowerCase();
    });

    const purgeList: string[] = [];
    customerOrders.forEach((o) => {
      if (o.id) purgeList.push(o.id);
      if (o.spkNumber) purgeList.push(o.spkNumber);
      if (o.quotationNumber) purgeList.push(o.quotationNumber);
    });
    const purgeSet = new Set(purgeList.map((s) => s.toLowerCase().trim()));

    setOrders((prev) => prev.filter((o) => {
      const oId = (o.id || '').toLowerCase().trim();
      const oSpk = (o.spkNumber || '').toLowerCase().trim();
      return !purgeSet.has(oId) && !purgeSet.has(oSpk);
    }));

    // Hapus seluruh transaksi keuangan pesanan konsumen tersebut
    setTransactions((prev) => {
      const purgedTxIds: string[] = [];
      const filtered = prev.filter((t) => {
        const tOrderId = (t.orderId || '').toLowerCase().trim();
        const tSpk = (t.spkNumber || '').toLowerCase().trim();
        if ((tOrderId && purgeSet.has(tOrderId)) || (tSpk && purgeSet.has(tSpk))) {
          if (t.id) purgedTxIds.push(t.id);
          return false;
        }
        return true;
      });
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('armey_finance_transactions', JSON.stringify(filtered));
          if (purgedTxIds.length > 0) {
            const raw = localStorage.getItem('armey_deleted_transaction_ids');
            const curList: string[] = raw ? JSON.parse(raw) : [];
            const merged = Array.from(new Set([...curList, ...purgedTxIds]));
            localStorage.setItem('armey_deleted_transaction_ids', JSON.stringify(merged));
          }
        } catch {}
      }
      if (purgedTxIds.length > 0) {
        purgedTxIds.forEach((pId) => {
          fetch(`/api/transactions?id=${encodeURIComponent(pId)}`, { method: 'DELETE' }).catch(() => {});
          deleteFinancialTransaction(pId).catch(() => {});
        });
      }
      return filtered;
    });

    // Hapus juga stok gudang terkait pesanan konsumen tersebut
    setInventory((prev) => {
      return prev.filter((item) => {
        const iSpk = (item.spkNumber || '').toLowerCase().trim();
        const iOrderId = (item.orderId || '').toLowerCase().trim();
        if (iSpk && purgeSet.has(iSpk)) return false;
        if (iOrderId && purgeSet.has(iOrderId)) return false;
        return true;
      });
    });

    // Bersihkan dari localStorage & catat ke deletedOrderIds
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_client_submitted_orders');
        if (stored) {
          const list: MockOrder[] = JSON.parse(stored);
          const filtered = list.filter((o) => {
            const oId = (o.id || '').toLowerCase().trim();
            const oSpk = (o.spkNumber || '').toLowerCase().trim();
            return !purgeSet.has(oId) && !purgeSet.has(oSpk);
          });
          localStorage.setItem('armey_client_submitted_orders', JSON.stringify(filtered));
        }

        const overridesRaw = localStorage.getItem('armey_orders_status_override') || '{}';
        const overrides = JSON.parse(overridesRaw);
        purgeList.forEach((key) => delete overrides[key]);
        localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));

        const deletedRaw = localStorage.getItem('armey_deleted_order_ids') || '[]';
        const deletedList: string[] = JSON.parse(deletedRaw);
        const updatedDeletedList = Array.from(new Set([...deletedList, ...purgeList])).slice(-500);
        localStorage.setItem('armey_deleted_order_ids', JSON.stringify(updatedDeletedList));

        try {
          const bc = new BroadcastChannel('armey_relay_sync');
          bc.postMessage({
            type: 'ORDER_DELETED',
            purgeList,
            timestamp: Date.now(),
          });
          bc.close();
        } catch {}

        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));
        window.dispatchEvent(new CustomEvent('armey_inventory_updated'));
      } catch (e) {
        console.error('Failed deleting customer orders from localStorage:', e);
      }
    }

    // Eksekusi penghapusan di database server
    deleteCustomerOrdersAction(customerKey).catch(() => {});
  };

  // Handler: Update Identitas Konsumen (Nama, No WA, Instansi) di Seluruh Riwayat Pesanan
  const handleUpdateCustomerIdentity = (
    oldKey: string,
    updates: { name: string; phone: string; organization: string }
  ) => {
    const normalizedKey = oldKey.replace(/[^0-9]/g, '').trim().toLowerCase();

    setOrders((prev) =>
      prev.map((o) => {
        const phoneNorm = (o.customerPhone || '').replace(/[^0-9]/g, '');
        const nameNorm = (o.customerName || '').trim().toLowerCase();
        const isMatch = phoneNorm === normalizedKey || nameNorm === oldKey.trim().toLowerCase();

        if (isMatch) {
          return {
            ...o,
            customerName: updates.name.trim(),
            customerPhone: updates.phone.trim(),
            customerSchoolOrCompany: updates.organization.trim(),
          };
        }
        return o;
      })
    );

    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_client_submitted_orders');
        if (stored) {
          const list: MockOrder[] = JSON.parse(stored);
          const updatedList = list.map((o) => {
            const phoneNorm = (o.customerPhone || '').replace(/[^0-9]/g, '');
            const nameNorm = (o.customerName || '').trim().toLowerCase();
            const isMatch = phoneNorm === normalizedKey || nameNorm === oldKey.trim().toLowerCase();
            if (isMatch) {
              return {
                ...o,
                customerName: updates.name.trim(),
                customerPhone: updates.phone.trim(),
                customerSchoolOrCompany: updates.organization.trim(),
              };
            }
            return o;
          });
          localStorage.setItem('armey_client_submitted_orders', JSON.stringify(updatedList));
        }
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));
        window.dispatchEvent(new CustomEvent('armey_inventory_updated'));
      } catch (e) {
        console.error('Failed updating customer identity in localStorage:', e);
      }
    }
  };

  // Handler: Master Clean Slate (Hapus Seluruh Data Bawaan ERP)
  const handleMasterCleanSlate = async () => {
    if (confirm('⚠️ PERINGATAN MASTER RESET:\n\nApakah Anda yakin ingin MENGHAPUS SEMUA DATA BAWAAN (Semua SPK, Pesanan, Transaksi Keuangan, Riwayat Absensi)?\n\nSetelah ini aplikasi akan bersih 100% dan siap diisi data operasional baru.')) {
      setOrders([]);
      setTransactions([]);
      setRecentAttendances([]);

      if (typeof window !== 'undefined') {
        localStorage.removeItem('armey_client_submitted_orders');
        localStorage.removeItem('armey_orders_status_override');
        localStorage.removeItem('armey_recent_attendances');
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));
      }

      try {
        await clearAllOrdersAction();
        alert('✓ Seluruh data bawaan berhasil dibersihkan! Sistem siap digunakan untuk data baru.');
      } catch (e) {
        console.error('Master reset error:', e);
      }
    }
  };

  // Handler: Barcode Logged
  const handleBarcodeLogged = (log: { barcode: string; itemName: string; qty: number; type: string }) => {
    setInventory((prev) =>
      prev.map((item) => {
        if (item.barcode === log.barcode) {
          const delta = log.type === 'IN' ? log.qty : -log.qty;
          return { ...item, stockQty: Math.max(0, item.stockQty + delta) };
        }
        return item;
      })
    );

    const targetItem = inventory.find((i) => i.barcode === log.barcode);
    if (targetItem) {
      recordStockMutation({
        itemId: targetItem.id,
        type: log.type as any,
        qty: log.qty,
        notes: `Mutasi ${log.type} via Barcode Scanner (${log.barcode})`,
      }).catch((err) => {
        console.warn('Gagal catat mutasi stok ke database server:', err);
      });
    }
  };

  // Handler: Add Expense Transaction
  const handleAddExpense = (tx: any) => {
    const item = {
      id: tx.id || `tx-${Date.now()}`,
      date: tx.date || new Date().toISOString().split('T')[0],
      bankAccount: tx.bankAccount || 'BCA',
      ...tx,
    };
    setTransactions((prev) => {
      const next = [item, ...prev];
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_finance_transactions', JSON.stringify(next));
      }
      return next;
    });

    const payload = {
      id: item.id,
      date: item.date,
      type: item.type,
      category: item.category,
      amount: item.amount,
      description: item.description || 'Pengeluaran Operasional',
      bankAccount: item.bankAccount,
      orderId: item.orderId,
      spkNumber: item.spkNumber,
      receiptUrl: item.receiptUrl || item.proofUrl || item.attachmentUrl || item.attachment_url,
      operatorRole: item.operatorRole,
      operatorName: item.operatorName,
      createdAt: item.createdAt || new Date().toISOString(),
    };

    fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {
      createFinancialTransaction(payload).catch((err) => {
        console.warn('Gagal catat transaksi finansial ke database server:', err);
      });
    });
  };

  // Handler: Update / Edit Transaction (Perbaikan Nominal, Kategori, atau Keterangan)
  const handleUpdateTransaction = (updatedTx: any) => {
    setTransactions((prev) => {
      const next = prev.map((t) => (t.id === updatedTx.id ? { ...t, ...updatedTx } : t));
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_finance_transactions', JSON.stringify(next));
      }
      return next;
    });

    updateFinancialTransaction(updatedTx.id, updatedTx).catch((err) => {
      console.warn('Gagal update transaksi ke database server:', err);
    });
  };

  // Handler: Hapus Transaksi Finansial
  const handleDeleteTransaction = (txId: string) => {
    if (!txId) return;
    const cleanId = String(txId).trim();

    // 1. Simpan ke tombstone localStorage agar tidak pernah dibangkitkan lagi oleh sinkronisasi offline
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('armey_deleted_transaction_ids');
        const list: string[] = raw ? JSON.parse(raw) : [];
        if (!list.includes(cleanId)) {
          list.push(cleanId);
          localStorage.setItem('armey_deleted_transaction_ids', JSON.stringify(list));
        }
      } catch (e) {}
    }

    // 2. Bersihkan seketika dari state transaksi & localStorage
    setTransactions((prev) => {
      const next = prev.filter((t) => String(t.id).trim() !== cleanId);
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_finance_transactions', JSON.stringify(next));
      }
      return next;
    });

    // 3. Panggil API DELETE & Server Action untuk menghapus permanen di server
    fetch(`/api/transactions?id=${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
    }).catch((err) => {
      console.warn('Gagal panggil DELETE /api/transactions:', err);
    });

    deleteFinancialTransaction(cleanId).catch((err) => {
      console.warn('Gagal hapus transaksi dari database server:', err);
    });

    // 4. Broadcast ke tab lain via BroadcastChannel
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const channel = new BroadcastChannel('armey_relay_sync');
        channel.postMessage({ type: 'TRANSACTION_DELETED', id: cleanId });
        channel.close();
      }
    } catch (e) {}
  };

  // Handler: Mark Payroll as Paid
  const handleMarkPayrollPaid = (empId: string, totalAmount: number) => {
    const emp = employees.find((e) => e.id === empId);

    // Tentukan tanggal transaksi berdasarkan payrollSelectedMonth agar sinkron ke Laporan Laba Rugi
    let txDate = new Date().toISOString().split('T')[0];
    let periodKey = '';
    let periodLabel = payrollSelectedMonth || '';
    if (payrollSelectedMonth) {
      const m = payrollSelectedMonth.match(/^(\d{4})[-/.](\d{1,2})/);
      if (m) {
        const y = parseInt(m[1], 10);
        const mo = parseInt(m[2], 10);
        const lastDay = new Date(y, mo, 0).getDate();
        const mmStr = String(mo).padStart(2, '0');
        const ddStr = String(lastDay).padStart(2, '0');
        txDate = `${y}-${mmStr}-${ddStr}`;
        periodKey = `${y}${mmStr}`;
        const dt = new Date(y, mo - 1, 1);
        periodLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(dt);
      }
    }
    if (!periodKey) {
      periodKey = txDate.replace(/-/g, '').slice(0, 6);
    }

    const cleanEmpId = (empId || emp?.id || emp?.name || 'emp').replace(/[^a-zA-Z0-9]/g, '');
    const txId = `tx-salary-${cleanEmpId}-${periodKey}`;

    // Cek apakah transaksi sudah dicatat oleh PayslipModal
    const curStored = typeof window !== 'undefined' ? localStorage.getItem('armey_finance_transactions') : null;
    let curList: any[] = [];
    if (curStored) {
      try { curList = JSON.parse(curStored); } catch (e) {}
    }
    const alreadyRecorded = curList.some((t: any) => 
      t.id === txId || 
      (t.category?.toLowerCase().includes('gaji') && (t.description || '').toLowerCase().includes((emp?.name || '').toLowerCase()) && t.date?.slice(0, 7) === txDate.slice(0, 7))
    );

    if (!alreadyRecorded && totalAmount > 0) {
      const isDesain = emp?.role?.toLowerCase().includes('desain') || (emp as any)?.division === 'desain' || emp?.name === 'Fariz Arsy';
      const isPurchasing = emp?.role?.toLowerCase().includes('purchasing') || (emp as any)?.division === 'purchasing' || emp?.name === 'Faisal Akbar';
      const isCutting = emp?.role?.toLowerCase().includes('cutting') || emp?.role?.toLowerCase().includes('potong');
      const isFinishing = emp?.role?.toLowerCase().includes('finishing');
      const isJahit = emp?.role?.toLowerCase().includes('jahit') || emp?.role?.toLowerCase().includes('sewing');
      const isBorongan = emp?.isBorongan || (emp as any)?.salaryType === 'BORONGAN' || isCutting || isJahit || isFinishing;

      let payrollCategory = 'Gaji Staf Kantor & Manajemen';
      if (isCutting) payrollCategory = 'Upah Cutting';
      else if (isFinishing) payrollCategory = 'Upah Finishing';
      else if (isJahit || isBorongan) payrollCategory = 'Upah Jahit';

      const payrollTx = {
        id: txId,
        type: 'EXPENSE' as const,
        category: payrollCategory,
        amount: totalAmount,
        description: isCutting
          ? `Upah Borongan Cutting (Meja Potong) ${emp?.name || 'Pekerja'} - Periode ${periodLabel || txDate.slice(0, 7)}`
          : isFinishing
          ? `Upah Borongan Finishing & Packing ${emp?.name || 'Pekerja'} - Periode ${periodLabel || txDate.slice(0, 7)}`
          : isJahit || isBorongan
          ? `Upah Borongan Jahit & CMT ${emp?.name || 'Penjahit'} - Periode ${periodLabel || txDate.slice(0, 7)}`
          : `Gaji Staf & Manajemen - ${emp?.name || 'Karyawan'} (${emp?.role || 'Staff'}) - Periode ${periodLabel || txDate.slice(0, 7)} (Ref: ARM-PAY/${periodKey}/${cleanEmpId})`,
        date: txDate,
        bankAccount: 'BCA' as const,
      };

      setTransactions((prev) => {
        const next = [payrollTx, ...prev.filter(t => t.id !== txId)];
        if (typeof window !== 'undefined') {
          localStorage.setItem('armey_finance_transactions', JSON.stringify(next));
          window.dispatchEvent(new CustomEvent('armey_transactions_updated', { detail: next }));
        }
        return next;
      });

      createFinancialTransaction(payrollTx).catch((err) => {
        console.warn('Gagal catat payroll ke database server:', err);
      });
      fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payrollTx),
      }).catch(() => {});
    } else {
      if (curList.length > 0) {
        setTransactions(curList);
      }
    }

    setEmployees((prev) =>
      prev.map((e) => (e.id === empId ? { ...e, cashbon: 0 } : e))
    );
  };

  // Handler: Attendance Logged dengan Aturan Baru (Toleransi 08:15, Denda Rp 3.000/5 menit, & Suara AI)
  const handleAttendanceSuccess = async (record: any) => {
    const now = new Date();
    const timeStr = record.time || now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
    const { evaluateAttendance, speakAttendanceVoice } = await import('@/lib/attendanceAudio');
    const evalResult = evaluateAttendance(timeStr, record.type || 'IN');

    const enhancedRecord = {
      id: record.id || `att-${Date.now()}`,
      employeeId: record.employeeId,
      employeeName: record.employeeName,
      role: record.role,
      division: record.division,
      type: record.type || 'IN',
      date: record.date || now.toISOString().split('T')[0],
      time: timeStr,
      isLate: evalResult.isLate,
      lateMinutes: evalResult.lateMinutes,
      latePenalty: evalResult.latePenalty,
      status: record.type === 'OUT' ? 'HADIR' : (evalResult.isLate ? 'TERLAMBAT' : 'HADIR'),
      category: evalResult.category,
      method: record.method || 'VERMUK_FACE_ID',
      coords: record.coords,
      photo: record.photo,
      distanceMeters: record.distanceMeters || 15,
      ...record,
    };

    setRecentAttendances((prev) => [enhancedRecord, ...prev.filter((p) => p.id !== enhancedRecord.id)]);

    // 1. Bunyikan Suara Otomatis Sesuai Kategori
    speakAttendanceVoice(evalResult.voiceText, evalResult.category);

    // 2. Simpan ke database server via API
    try {
      await fetch('/api/attendances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enhancedRecord),
      });
    } catch (err) {
      console.error('Gagal simpan absensi ke DB:', err);
    }

    // 3. Simpan ke localStorage & broadcast custom event
    if (typeof window !== 'undefined') {
      try {
        const stored = JSON.parse(localStorage.getItem('armey_recent_attendances') || '[]');
        const updated = [enhancedRecord, ...stored.filter((a: any) => a.id !== enhancedRecord.id)];
        localStorage.setItem('armey_recent_attendances', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('armey_attendance_updated', { detail: enhancedRecord }));
      } catch (e) {
        console.warn('Gagal sync localStorage attendance:', e);
      }
    }

    const msg = enhancedRecord.type === 'OUT'
      ? `✅ Presensi Pulang ${enhancedRecord.employeeName} berhasil dicatat (${enhancedRecord.time} WIB). Hati-hati di jalan!`
      : evalResult.isLate 
        ? `⚠️ ${evalResult.voiceText}\n\nPresensi ${enhancedRecord.employeeName} tercatat TERLAMBAT ${evalResult.lateMinutes} menit (Denda: ${formatRupiah(evalResult.latePenalty)}).`
        : `🎉 ${evalResult.voiceText}\n\nPresensi Masuk ${enhancedRecord.employeeName} tepat waktu (${enhancedRecord.time} WIB - Bebas Denda).`;
    alert(msg);
  };

  // =========================================================================
  // EKSEKUTIF PAYROLL SUMMARY (6 METRIK UTAMA SLIP GAJI & PEMBAYARAN WORKSHOP)
  // =========================================================================
  const payrollSummary = useMemo(() => {
    const currentYearMonth = payrollSelectedMonth;
    let totalBaseSalary = 0;
    let totalMealAllowance = 0;
    let totalBonusCair = 0;
    let totalBonusPending = 0;
    let totalOvertimePay = 0;
    let totalOvertimeHours = 0;
    let totalLateDeductions = 0;
    let totalLateMinutes = 0;
    let totalKasbonDeduction = 0;
    let totalReimburseUnpaid = 0;
    let totalNetTransfer = 0;

    let savedEvaluationsMap = new Map<string, any>();
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_hrd_employee_kpi_v2');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            parsed.forEach((item: any) => {
              if (item && item.id) savedEvaluationsMap.set(item.id, item);
            });
          }
        }
      } catch {}
    }

    monthlyEmployeesList.forEach((emp) => {
      const isEmpMatch = (targetId?: string, targetName?: string) => {
        if (targetId && emp.id && targetId.trim().toLowerCase() === emp.id.trim().toLowerCase()) return true;
        if (!targetName || !emp.fullName) return false;
        const n1 = targetName.toLowerCase().replace(/[^a-z0-9]/g, '');
        const n2 = emp.fullName.toLowerCase().replace(/[^a-z0-9]/g, '');
        return n1 === n2 || n1.includes(n2) || n2.includes(n1);
      };

      const empAttendances = (recentAttendances || []).filter((att) => {
        if (!isEmpMatch(att.employeeId, att.employeeName)) return false;
        const d = String(att.date || '');
        return !d || d.startsWith(currentYearMonth);
      });

      const attendancesByDate = new Map<string, any[]>();
      empAttendances.forEach((att) => {
        const dt = att.date || 'default';
        if (!attendancesByDate.has(dt)) attendancesByDate.set(dt, []);
        attendancesByDate.get(dt)!.push(att);
      });

      const workDays = attendancesByDate.size || empAttendances.filter((att) => att.type !== 'OUT').length;
      const mealTotal = (emp.mealAllowancePerDay || 8500) * workDays;
      const { computedBaseSalary: baseSalary } = calculateProratedBaseSalary(
        emp.baseSalary,
        workDays,
        payrollSelectedMonth,
        emp.isDaily,
        emp.dailyRate || 85000
      );

      let empLateMinutes = 0;
      let empLateDeduction = 0;
      attendancesByDate.forEach((dayAtts) => {
        const inAtt = dayAtts.find((a) => a.type === 'IN') || dayAtts[0];
        if (inAtt && inAtt.type !== 'OUT') {
          const directPenalty = typeof inAtt.latePenalty === 'number' ? inAtt.latePenalty : undefined;
          const directMinutes = typeof inAtt.lateMinutes === 'number' ? inAtt.lateMinutes : undefined;

          if (directPenalty !== undefined) {
            const isLate = inAtt.isLate ?? (directPenalty > 0 || (directMinutes && directMinutes > 0));
            if (isLate) {
              empLateMinutes += (directMinutes !== undefined ? directMinutes : (inAtt.time ? calculateOfficialLatePenalty(inAtt.time, 'IN').lateMinutes : 0));
              empLateDeduction += directPenalty;
            }
          } else {
            const penaltyRes = calculateOfficialLatePenalty(inAtt.time || '08:00', 'IN');
            if (penaltyRes.isLate) {
              empLateMinutes += penaltyRes.lateMinutes;
              empLateDeduction += penaltyRes.fineAmount;
            }
          }
        }
      });

      const alphaDays = empAttendances.filter((att) => att.status === 'ALFA').length;
      const izinDays = empAttendances.filter((att) => att.status === 'IZIN').length;
      const sickWithoutCertDays = empAttendances.filter((att) => att.status === 'SAKIT_TANPA_SKD').length;
      const empTotalDeductions = empLateDeduction + (alphaDays * 70000) + (izinDays * 50000) + (sickWithoutCertDays * 30000);

      // Lembur
      const empApprovedOvertimes = (overtimeRequests || []).filter((r: any) => {
        if (!['APPROVED', 'VERIFIED', 'DISBURSED'].includes(r.status)) return false;
        if (!isEmpMatch(r.employeeId, r.employeeName)) return false;
        const rDate = String(r.date || r.createdAt || '');
        return !rDate || rDate.startsWith(currentYearMonth);
      });
      const overtimeHours = Number(
        empApprovedOvertimes.reduce((sum: number, r: any) => sum + (Number(r.totalHours) || 0), 0).toFixed(1)
      );
      const overtimePay = empApprovedOvertimes.reduce((sum: number, r: any) => {
        const est = Number(r.totalEstimatedPay);
        if (!isNaN(est) && est > 0) return sum + est;
        const hrs = Number(r.totalHours) || 0;
        const rate = Number(r.ratePerHour) || 15000;
        return sum + (hrs * rate);
      }, 0);

      // Kasbon
      const empApprovedKasbons = (kasbonRequests || []).filter((k: any) => {
        if (!['APPROVED', 'VERIFIED'].includes(k.status)) return false;
        return isEmpMatch(k.employeeId, k.employeeName);
      });
      const kasbonAmount = empApprovedKasbons.reduce((sum: number, k: any) => {
        const rem = Number(k.remainingBalance !== undefined ? k.remainingBalance : k.amount);
        return sum + (isNaN(rem) ? 0 : rem);
      }, 0);

      // Reimburse Belum Dicairkan (Semua pengajuan yang belum dicairkan terpisah: status !== 'DISBURSED' dan !== 'REJECTED')
      const empApprovedReimburse = (reimburseRequests || []).filter((rmb: any) => {
        if (rmb.status === 'DISBURSED' || rmb.status === 'REJECTED') return false;
        if (!isEmpMatch(rmb.employeeId, rmb.employeeName)) return false;
        const rDate = String(rmb.date || rmb.createdAt || '');
        return !rDate || rDate.startsWith(currentYearMonth);
      });
      const reimburseAmount = empApprovedReimburse.reduce((sum: number, rmb: any) => sum + (Number(rmb.amount) || 0), 0);

      // Komisi Marketing SPK Lunas & Pending
      const commissionResult = calculateEmployeeCommissionForOrders(
        emp.fullName,
        unifiedOrders,
        transactions,
        'THIS_MONTH',
        payrollSelectedMonth
      );
      const commissionAmount = commissionResult.paidCommission;
      const commissionPendingAmount = commissionResult.pendingCommission;

      // Bonus Desain Mockup ACC
      const isDesigner = emp.division === 'desain' || emp.fullName === 'Fariz Arsy' || emp.id === 'ARM-EMP-002';
      const designerBonusResult = isDesigner ? calculateDesignerBonus(unifiedOrders, emp.fullName, payrollSelectedMonth) : null;
      const designBonusAmount = designerBonusResult ? designerBonusResult.totalBonus : 0;

      // Bonus Press Heat Kaos/Syal/Totebag
      const isPurchasing = emp.division === 'purchasing' || emp.fullName === 'Faisal Akbar' || emp.id === 'ARM-EMP-243354';
      const purchasingBonusResult = isPurchasing ? calculatePurchasingBonusSummary(emp.fullName, payrollSelectedMonth) : null;
      const pressBonusAmount = purchasingBonusResult ? purchasingBonusResult.grandTotalApproved : 0;

      // Bonus KPI Teladan
      const customKpi = savedEvaluationsMap.get(emp.id);
      let kpiBonus = 0;
      if (customKpi && customKpi.kpiScore) {
        if (customKpi.kpiScore >= 95 || customKpi.isModelEmployee) kpiBonus = 350000;
        else if (customKpi.kpiScore >= 90) kpiBonus = 200000;
        else if (customKpi.kpiScore >= 80) kpiBonus = 50000;
      }

      // Reward Disiplin & Presensi Sempurna (+Rp 100.000)
      // Syarat: Ada hari masuk > 0, 0 menit telat (denda Rp 0), dan tanpa alpa / izin
      const isPerfectAttendance = workDays > 0 && empLateMinutes === 0 && empLateDeduction === 0 && alphaDays === 0 && izinDays === 0;
      const disciplineReward = isPerfectAttendance ? 100000 : 0;

      const empBonusCair = commissionAmount + designBonusAmount + pressBonusAmount + kpiBonus + disciplineReward;

      const net = Math.max(
        0,
        baseSalary + overtimePay + mealTotal + empBonusCair + reimburseAmount - empTotalDeductions - kasbonAmount
      );

      totalBaseSalary += baseSalary;
      totalMealAllowance += mealTotal;
      totalBonusCair += empBonusCair;
      totalBonusPending += commissionPendingAmount;
      totalOvertimePay += overtimePay;
      totalOvertimeHours += overtimeHours;
      totalLateDeductions += empTotalDeductions;
      totalLateMinutes += empLateMinutes;
      totalKasbonDeduction += kasbonAmount;
      totalReimburseUnpaid += reimburseAmount;
      totalNetTransfer += net;
    });

    return {
      totalBaseSalary,
      totalMealAllowance,
      totalGajiPokokDanMakan: totalBaseSalary + totalMealAllowance,
      totalBonusCair,
      totalBonusPending,
      totalOvertimePay,
      totalOvertimeHours: Number(totalOvertimeHours.toFixed(1)),
      totalLateDeductions,
      totalLateMinutes,
      totalKasbonDeduction,
      totalReimburseUnpaid,
      totalNetTransfer,
      totalEmployeesCount: monthlyEmployeesList.length,
    };
  }, [monthlyEmployeesList, recentAttendances, overtimeRequests, kasbonRequests, reimburseRequests, unifiedOrders, transactions, payrollSelectedMonth]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F1F5F9] flex flex-col font-sans">
        <MandatoryLoginGate
          onLoginSuccess={handleLoginSuccess}
          onOpenPwaModal={() => setIsPwaModalOpen(true)}
        />
        <PwaInstallModal
          isOpen={isPwaModalOpen}
          onClose={() => setIsPwaModalOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Pelacak GPS Senyap Latar Belakang (Khusus Tim Lapangan: Produksi, Purchasing, Kurir) */}
      <SilentGpsTracker currentEmployee={currentEmployee} currentRole={currentRole} />

      {/* Top Navbar */}
      <Navbar
        currentRole={currentRole}
        onRoleChange={handleRoleChange}
        currentEmployee={currentEmployee}
        onSelectEmployee={handleSelectEmployee}
        onOpenNewOrder={() => setIsOrderModalOpen(true)}
        onOpenBarcodeScanner={() => {
          setBarcodeTargetOrderId(undefined);
          setIsBarcodeModalOpen(true);
        }}
        onOpenAttendance={() => setIsAttendanceModalOpen(true)}
        onOpenSedekah={() => setIsSedekahModalOpen(true)}
        onOpenFabricCalc={() => setIsFabricCalcModalOpen(true)}
        onOpenShippingLabel={['owner', 'admin', 'purchasing', 'shipping'].includes(currentRole) ? () => {
          if (unifiedOrders.length > 0) {
            setSelectedShippingOrder(unifiedOrders[0]);
          }
        } : undefined}
        onOpenWhatsAppGateway={() => setIsWhatsAppGatewayModalOpen(true)}
        pendingTasksCount={currentRolePendingTasks}
        onOpenRelayPipeline={() => setActiveTab('relay')}
        onToggleSidebar={handleToggleSidebar}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleMobileMenu={() => setIsMobileSidebarOpen((prev) => !prev)}
        onLogout={handleLogout}
        realtimeStatus={realtimeStatus}
        isManualSyncing={isManualSyncing}
        onFastSync={forceFastSync}
        orders={unifiedOrders}
        overtimeRequests={overtimeRequests}
        kasbonRequests={kasbonRequests}
        reimburseRequests={reimburseRequests}
        onNavigateToTab={(tab: string) => setActiveTab(tab as any)}
        onSelectOrder={(order: any) => {
          if (order) setEditingOrder(order);
        }}
      />

      <div className="flex flex-1 print:hidden print-shell-wrapper min-w-0 items-start">
        {/* Sidebar Navigation (Desktop & Mobile Drawer) */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          currentRole={currentRole}
          pendingRelayCount={currentRolePendingTasks}
          onOpenAttendance={() => setIsAttendanceModalOpen(true)}
          onOpenSedekah={() => setIsSedekahModalOpen(true)}
          onOpenBarcodeScanner={() => {
            setBarcodeTargetOrderId(undefined);
            setIsBarcodeModalOpen(true);
          }}
          onOpenFabricCalc={() => setIsFabricCalcModalOpen(true)}
          onOpenMasterData={() => setIsMasterDataModalOpen(true)}
          onOpenSuratJalan={() => {
            setSelectedSuratJalanOrder(null);
            setIsSuratJalanModalOpen(true);
          }}
          onOpenReceiptOcr={() => setIsReceiptOcrModalOpen(true)}
          onOpenShippingLabel={['owner', 'admin', 'purchasing', 'shipping'].includes(currentRole) ? () => {
            if (unifiedOrders.length > 0) {
              setSelectedShippingOrder(unifiedOrders[0]);
            }
          } : undefined}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebar}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onLogout={handleLogout}
          selectedFactoryRole={selectedFactoryRole}
          onSelectFactoryRole={(role) => {
            setSelectedFactoryRole(role);
            setFactoryPreviewMode('dashboard');
            setActiveTab('factory_role_preview');
          }}
        />

        {/* Main Content Area (Fluid Full-Width Modern ERP Canvas) */}
        <div className="flex-1 min-w-0 flex flex-col min-h-[calc(100vh-4rem)]">
        <main className="flex-1 min-w-0 p-3.5 sm:p-5 md:p-6 lg:p-7 pb-10 transition-all duration-300 overflow-x-hidden">
          {/* Accurate-Style Open Tabs Strip */}
          {openTabs.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-3 border-b border-slate-200/80 no-scrollbar">
              {openTabs.map((tabItem) => {
                const isCurr = activeTab === tabItem;
                const label = TAB_DISPLAY_LABELS[tabItem] || tabItem;
                return (
                  <div
                    key={tabItem}
                    onClick={() => setActiveTab(tabItem)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all border shrink-0 ${
                      isCurr
                        ? 'bg-[#2A1810] text-white border-[#2A1810] shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span>{label}</span>
                    {tabItem !== 'dashboard' && (
                      <button
                        type="button"
                        onClick={(e) => handleCloseOpenTab(tabItem, e)}
                        className={`rounded-full p-0.5 transition-colors cursor-pointer ${
                          isCurr ? 'hover:bg-white/20 text-orange-200' : 'hover:bg-slate-200 text-slate-400'
                        }`}
                        title="Tutup Tab"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <div className="w-full max-w-full space-y-5 md:space-y-6">
          {/* Strict RBAC Guard: Jika Tab Tidak Diizinkan untuk Role Ini */}
          {!isAllowedTab && (
            <div className="rounded-3xl border border-amber-300 bg-amber-50/80 p-8 text-center space-y-4 max-w-xl mx-auto my-8 shadow-md">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800 shadow-xs">
                <Lock className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900">
                  Akses Terisolasi: Khusus Manajemen Admin & Pak CEO
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
                  Anda saat ini aktif sebagai <b>{currentEmployee?.fullName || currentRole}</b> dari <b>Divisi {currentRole.toUpperCase()}</b>.
                  Modul ini bersifat rahasia/eksekutif dan telah disekat demi kepatuhan operasional AL HIJAZ GARMENT.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('dashboard')}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-xs cursor-pointer transition-all"
                >
                  Ke Dashboard Divisi Saya
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('relay')}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer transition-all"
                >
                  Ke Rantai Estafet Antrean
                </button>
              </div>
            </div>
          )}

          {/* Radar Antrean & Bottleneck Heatmap Workshop (Untuk Admin & Produksi di atas) */}
          {['admin', 'produksi'].includes(currentRole) && isAllowedTab && (
            <ProductionBottleneckRadar
              orders={unifiedOrders}
              onSelectStage={() => setActiveTab('production_calendar')}
            />
          )}

          {/* TAB: CCTV BARDI WORKSHOP & PABRIK (HANYA KHUSUS OWNER SAJA) */}
          {activeTab === 'bardi_cctv' && (
            <BardiCctvWorkshopView currentRole={currentRole} />
          )}

          {/* TAB: AL HIJAZ AI (KHUSUS OWNER) */}
          {activeTab === 'armey_ai' && isAllowedTab && (
            <ArmeyAiExecutiveAssistant
              orders={unifiedOrders}
              transactions={transactions}
              inventory={inventory}
              employees={employees}
              recentAttendances={recentAttendances}
              currentRole={currentRole}
            />
          )}

          {/* TAB: DATABASE KONSUMEN (OWNER SEMUA, MARKETING KHUSUS CLOSING SENDIRI) */}
          {activeTab === 'customer_database' && isAllowedTab && (
            <CustomerDatabaseView
              orders={unifiedOrders}
              currentRole={currentRole}
              currentEmployee={currentEmployee}
              onSelectOrder={(ord) => setSelectedSpkOrder(ord)}
              onDeleteCustomer={handleDeleteCustomer}
              onUpdateCustomerIdentity={handleUpdateCustomerIdentity}
            />
          )}

          {/* TAB: PUSAT PENGATURAN SISTEM MASTER ERP (OWNER & ADMIN ONLY) */}
          {activeTab === 'system_settings' && ['owner', 'admin'].includes(currentRole) && isAllowedTab && (
            <SystemSettingsSuite currentRole={currentRole} />
          )}

          {/* TAB: PENGAJUAN SPONSORSHIP & KEMITRAAN EVENT */}
          {activeTab === 'sponsorship_proposals' && isAllowedTab && (
            <SponsorshipManagementSuite />
          )}

          {/* TAB: WHATSAPP MARKETING & BROADCAST SUITE (ANTI-BANNED) */}
          {activeTab === 'wa_blast' && (
            <div className="space-y-4">
              <WhatsAppBlastMarketingSuite />
            </div>
          )}

          {/* TAB 1: DASHBOARD OVERVIEW */}
          {(activeTab === 'dashboard' || activeTab === 'owner_commission') && (
            currentRole === 'admin' ? (
              <AdminFinanceDashboard
                orders={unifiedOrders}
                transactions={transactions}
                currentRole={currentRole}
                employees={employees}
                recentAttendances={recentAttendances}
                onAdvanceRelay={handleAdvanceRelay}
                onViewInvoice={(ord) => setSelectedInvoiceOrder(ord)}
                onViewSpk={(ord) => setSelectedSpkOrder(ord)}
                onOpenBarcodeScanner={(orderId) => {
                  setBarcodeTargetOrderId(orderId);
                  setIsBarcodeModalOpen(true);
                }}
                onOpenNewOrder={() => setIsOrderModalOpen(true)}
                onOpenRelayPipeline={() => setActiveTab('relay')}
                onOpenReceiptOcr={() => setIsReceiptOcrModalOpen(true)}
                onOpenAttendance={() => setIsAttendanceModalOpen(true)}
                onOpenSuratJalan={(ord) => {
                  setSelectedSuratJalanOrder(ord || null);
                  setIsSuratJalanModalOpen(true);
                }}
                onEditOrder={(ord) => setEditingOrder(ord)}
                onNavigateTab={(tab: string) => setActiveTab(tab as any)}
                onRefreshFinance={() => loadDataFromDb(true)}
              />
            ) : currentRole === 'owner' ? (
              <OwnerExecutiveDashboard
                orders={unifiedOrders}
                transactions={transactions}
                currentRole={currentRole}
                initialTab={(activeTab as string) === 'owner_commission' ? 'COMMISSION' : undefined}
                onAdvanceRelay={handleAdvanceRelay}
                onViewInvoice={(ord) => setSelectedInvoiceOrder(ord)}
                onViewSpk={(ord) => setSelectedSpkOrder(ord)}
                onOpenBarcodeScanner={(orderId) => {
                  setBarcodeTargetOrderId(orderId);
                  setIsBarcodeModalOpen(true);
                }}
                onOpenNewOrder={() => setIsOrderModalOpen(true)}
                onOpenRelayPipeline={() => setActiveTab('relay')}
                onOpenReceiptOcr={() => setIsReceiptOcrModalOpen(true)}
                onOpenAttendance={() => setIsAttendanceModalOpen(true)}
                onOpenSuratJalan={(ord) => {
                  setSelectedSuratJalanOrder(ord || null);
                  setIsSuratJalanModalOpen(true);
                }}
                onEditOrder={(ord) => setEditingOrder(ord)}
                onSelectStage={() => setActiveTab('production_calendar')}
                onOpenHppPricing={() => setIsHppModalOpen(true)}
                onOpenMasterData={() => setIsMasterDataModalOpen(true)}
                onNavigateTab={(tab: string) => setActiveTab(tab as any)}
                onRefreshFinance={() => loadDataFromDb(true)}
              />
            ) : currentRole === 'produksi' ? (
              <HeadOfProductionDashboard
                orders={unifiedOrders}
                onAdvanceRelay={handleAdvanceRelay}
                onViewSpk={(ord) => setSelectedSpkOrder(ord)}
                onOpenBarcodeScanner={(orderId) => {
                  setBarcodeTargetOrderId(orderId);
                  setIsBarcodeModalOpen(true);
                }}
                onOpenRelayPipeline={() => setActiveTab('relay')}
                onUpdateResi={(orderId, courier, tracking) => {
                  const target = unifiedOrders.find((o) => o.id === orderId);
                  if (target) {
                    handleUpdateOrder({
                      ...target,
                      courier,
                      shippingCourier: courier as any,
                      trackingNumber: tracking,
                      shippingTrackingNumber: tracking,
                      productionStatus: tracking ? 'COMPLETED' : target.productionStatus,
                    });
                  }
                }}
                onOpenNewOrder={() => setIsOrderModalOpen(true)}
                onOpenCalendar={() => setActiveTab('production_calendar')}
                onOpenReceiptOcr={() => setIsReceiptOcrModalOpen(true)}
              />
            ) : ['marketing', 'digital_marketing'].includes(currentRole) ? (
              <MarketingDedicatedDashboard
                orders={unifiedOrders}
                onOpenNewOrder={() => setIsOrderModalOpen(true)}
                onViewSpk={(ord) => setSelectedSpkOrder(ord)}
                onViewInvoice={(ord) => setSelectedInvoiceOrder(ord)}
                onEditOrder={(ord) => setEditingOrder(ord)}
                onOpenRelayPipeline={() => setActiveTab('relay')}
                onOpenProductionTable={() => setActiveTab('production')}
                onOpenTracking={() => setActiveTab('tracking')}
                onOpenCalendar={() => setActiveTab('production_calendar')}
                onOpenContentCreator={() => setActiveTab('content_creator')}
                onNavigateTab={(tab) => setActiveTab(tab as any)}
              />
            ) : currentRole === 'desain' ? (
              <DesignDedicatedDashboard
                orders={unifiedOrders}
                onAdvanceRelay={handleAdvanceRelay}
                onViewSpk={(ord) => setSelectedSpkOrder(ord)}
                onOpenRelayPipeline={() => setActiveTab('relay')}
                onOpenDesignStudio={() => setActiveTab('design_studio')}
                onOpenContentCreator={() => setActiveTab('content_creator')}
                onOpenProductCatalog={() => setActiveTab('tabel_produk')}
                onOpenInformationBoard={() => setActiveTab('vision_mission')}
              />
            ) : ['purchasing', 'shipping'].includes(currentRole) ? (
              <PurchasingShippingDedicatedDashboard
                orders={unifiedOrders}
                transactions={transactions}
                onAddTransaction={handleAddExpense}
                onUpdateTransaction={handleUpdateTransaction}
                onDeleteTransaction={handleDeleteTransaction}
                initialMainTab="OPERASIONAL"
                activeDashboardTab={activeTab}
                currentRole={currentRole}
                onAdvanceRelay={handleAdvanceRelay}
                onViewSpk={(ord) => setSelectedSpkOrder(ord)}
                onOpenBarcodeScanner={(orderId) => {
                  setBarcodeTargetOrderId(orderId);
                  setIsBarcodeModalOpen(true);
                }}
                onOpenFabricCalc={() => setIsFabricCalcModalOpen(true)}
                onOpenShippingLabel={['owner', 'admin', 'purchasing', 'shipping'].includes(currentRole) ? (order) => {
                  if (order) setSelectedShippingOrder(order);
                  else if (unifiedOrders.length > 0) setSelectedShippingOrder(unifiedOrders[0]);
                } : undefined}
                onOpenSuratJalan={(order) => {
                  setSelectedSuratJalanOrder(order || null);
                  setIsSuratJalanModalOpen(true);
                }}
                onOpenRelayPipeline={() => setActiveTab('relay')}
                onOpenReceiptOcr={(prefill) => {
                  if (prefill) {
                    setOcrPrefillOrder(prefill);
                  } else {
                    setOcrPrefillOrder(null);
                  }
                  setIsReceiptOcrModalOpen(true);
                }}
                onTabChange={setActiveTab}
              />
            ) : currentRole === 'content' ? (
              <ContentCreatorDedicatedDashboard />
            ) : currentRole === 'digital_marketing' ? (
              <DigitalMarketingDedicatedDashboard />
            ) : ['potong', 'sablon', 'bordir', 'jahit', 'finishing'].includes(currentRole) ? (
              <DepartmentDedicatedDashboards
                currentRole={currentRole}
                orders={unifiedOrders}
                onAdvanceRelay={handleAdvanceRelay}
                onViewSpk={(ord) => setSelectedSpkOrder(ord)}
                onOpenBarcodeScanner={(orderId) => {
                  setBarcodeTargetOrderId(orderId);
                  setIsBarcodeModalOpen(true);
                }}
              />
            ) : isFactoryWorkspaceRole(currentRole) ? (
              <FactoryRoleWorkspace
                currentRole={currentRole}
                mode="dashboard"
                operatorName={currentEmployee?.fullName || currentRole}
                orders={unifiedOrders}
                onSwitchMode={(m) => setActiveTab(m === 'update' ? 'role_update' : 'dashboard')}
                onOpenFullSop={() => setActiveTab('garment_sop')}
                onOpenRelay={() => setActiveTab('relay')}
              />
            ) : (
            <div className="space-y-6">

              {/* BILAH FILTER WAKTU KHUSUS ROLE MARKETING: HARIAN / MINGGUAN / BULANAN / TAHUNAN */}
              {(currentRole as string) === 'marketing' && (
                <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-purple-700 text-white shadow-xs">
                        <Filter className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">
                          Filter Periode Penjualan Marketing
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Periode Aktif: <b className="text-purple-900">{marketingPeriodLabel}</b>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                      <button
                        onClick={() => setMarketingTimeFilter('DAILY')}
                        className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                          marketingTimeFilter === 'DAILY'
                            ? 'bg-purple-700 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <span>Harian</span>
                      </button>

                      <button
                        onClick={() => setMarketingTimeFilter('WEEKLY')}
                        className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                          marketingTimeFilter === 'WEEKLY'
                            ? 'bg-purple-700 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <span>Mingguan</span>
                      </button>

                      <button
                        onClick={() => setMarketingTimeFilter('MONTHLY')}
                        className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                          marketingTimeFilter === 'MONTHLY'
                            ? 'bg-purple-700 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <span>Bulan Ini</span>
                      </button>

                      <button
                        onClick={() => setMarketingTimeFilter('LAST_MONTH')}
                        className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                          marketingTimeFilter === 'LAST_MONTH'
                            ? 'bg-purple-700 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <span>Bulan Lalu</span>
                      </button>

                      <button
                        onClick={() => setMarketingTimeFilter('YEARLY')}
                        className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                          marketingTimeFilter === 'YEARLY'
                            ? 'bg-purple-700 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <span>Tahunan</span>
                      </button>
                    </div>
                  </div>

                  {/* Target Pacing Progress Bar */}
                  <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 text-white space-y-2 shadow-xs">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[11px] font-bold text-purple-300 uppercase tracking-wider block">
                          Target Kuota Sales ({marketingTimeFilter})
                        </span>
                        <div className="flex items-baseline gap-2 mt-0.5">
                          <span className="text-xl font-bold text-white font-mono">{formatRupiah(marketingPeriodOmzet)}</span>
                          <span className="text-xs text-slate-400 font-mono">dari {formatRupiah(marketingPeriodTarget)}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block">Capaian</span>
                        <span className="text-lg font-bold text-emerald-400 font-mono">{marketingTargetPercent}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-purple-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, marketingTargetPercent)}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* KPI Cards Grid (HANYA DITAMPILKAN JIKA MEMILIKI HAK AKSES KEUANGAN) */}
              {canSeeInvoice ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* 1. Total Pemasukan / Omset Sesuai Filter */}
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-slate-300">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        {(currentRole as string) === 'marketing' ? `Omset (${marketingTimeFilter})` : 'Total Pemasukan (Omset)'}
                      </span>
                      <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600 border border-emerald-100">
                        <ArrowUpRight className="h-4 w-4" />
                      </div>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1.5 tabular-nums tracking-tight">
                      {formatRupiah((currentRole as string) === 'marketing' ? marketingPeriodOmzet : totalIncome)}
                    </h3>
                    <p className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                      <span>•</span>
                      <span>{(currentRole as string) === 'marketing' ? `${marketingFilteredOrders.length} Pesanan Closing` : 'DP & Pelunasan Pesanan Aktif'}</span>
                    </p>
                  </div>

                  {/* 2. Kas Masuk / DP Terverifikasi (Laba Bersih Dirahasiakan untuk Non-Owner) */}
                  <div className="rounded-2xl border border-purple-200/80 bg-purple-50/30 p-5 shadow-xs transition-all hover:border-purple-300">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-purple-900 uppercase tracking-wider">
                        Kas Masuk (DP & Pelunasan)
                      </span>
                      <div className="rounded-xl bg-purple-100/80 p-2 text-purple-700 border border-purple-200">
                        <Sparkles className="h-4 w-4" />
                      </div>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-purple-950 mt-1.5 tabular-nums tracking-tight">
                      {formatRupiah((currentRole as string) === 'marketing' ? marketingPeriodCashIncome : totalIncome)}
                    </h3>
                    <p className="text-[11px] text-purple-800 font-semibold mt-1 flex items-center gap-1">
                      <span>•</span>
                      <span>Pembayaran masuk tervalidasi</span>
                    </p>
                  </div>

                  {/* 3. Piutang Pelanggan */}
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-slate-300">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Piutang Pelanggan (Sisa DP)
                      </span>
                      <div className="rounded-xl bg-amber-50 p-2 text-amber-600 border border-amber-100">
                        <Clock className="h-4 w-4" />
                      </div>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-amber-950 mt-1.5 tabular-nums tracking-tight">
                      {formatRupiah((currentRole as string) === 'marketing' ? marketingPeriodPiutang : totalPiutang)}
                    </h3>
                    <p className="text-[11px] text-amber-700 font-semibold mt-1 flex items-center gap-1">
                      <span>•</span>
                      <span>Wajib lunas sebelum pengiriman</span>
                    </p>
                  </div>

                  {/* 4. SPK Produksi Aktif */}
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-slate-300">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        {(currentRole as string) === 'marketing' ? 'Order Periode Ini' : 'Total Pesanan Aktif'}
                      </span>
                      <div className="rounded-xl bg-slate-100 p-2 text-slate-700 border border-slate-200">
                        <Layers className="h-4 w-4" />
                      </div>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1.5 tabular-nums tracking-tight">
                      {(currentRole as string) === 'marketing' ? `${marketingFilteredOrders.length} Order` : `${activeOrdersCount} Order`}
                    </h3>
                    <p className="text-[11px] text-slate-600 font-medium mt-1 flex items-center gap-1">
                      <span>•</span>
                      <span>{(currentRole as string) === 'marketing' ? `Aktif pada periode ${marketingTimeFilter.toLowerCase()}` : 'Sedang berjalan di alur estafet'}</span>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Lock className="h-4 w-4 text-slate-400" />
                    <span>Metrik Finansial (Omset & Piutang) hanya ditampilkan untuk <b>Owner, Keuangan & Marketing</b>. Data Laba Bersih dirahasiakan khusus <b>Owner</b>.</span>
                  </div>
                  <span className="font-bold text-indigo-700">SPK Aktif: {activeOrdersCount} Pesanan</span>
                </div>
              )}

              {/* PUSAT PERINTAH & NOTIFIKASI TUGAS OTOMATIS SESUAI ROLE */}
              <DepartmentActionCommandCenter
                orders={unifiedOrders}
                currentRole={currentRole}
                onAdvanceRelay={handleAdvanceRelay}
                onViewInvoice={(ord) => setSelectedInvoiceOrder(ord)}
                onViewSpk={(ord) => setSelectedSpkOrder(ord)}
                onOpenBarcodeScanner={(orderId) => {
                  setBarcodeTargetOrderId(orderId);
                  setIsBarcodeModalOpen(true);
                }}
              />

              {/* Recent Orders List Table */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Pesanan Masuk Terbaru</h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    {canSeeInvoice && (
                      <button
                        onClick={() => setIsOrderModalOpen(true)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-800 px-3 py-1.5 rounded-xl shadow-xs transition-all active:scale-[0.99] cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Buat Order Baru</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/90 text-slate-700 uppercase tracking-wider border-b border-slate-200 text-[11px] font-bold">
                      <tr>
                        <th className="p-3">No. SPK</th>
                        <th className="p-3">Klien / Brand</th>
                        <th className="p-3">Item Produk</th>
                        <th className="p-3 text-center">Qty</th>
                        {canSeeInvoice && <th className="p-3 text-right">Nilai Order</th>}
                        <th className="p-3 text-center">Posisi Estafet</th>
                        <th className="p-3 text-right">Dokumen A4</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {unifiedOrders.slice(0, 6).map((ord) => (
                        <tr key={ord.id} className="hover:bg-slate-50/60">
                          <td className="p-3 font-mono font-bold text-armey-900">{ord.spkNumber}</td>
                          <td className="p-3 font-semibold text-slate-800">
                            {ord.customerName}
                            <span className="block text-[11px] text-slate-400 font-normal">
                              {ord.organization || 'Pribadi'}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600">
                            {ord.productType}
                            <span className="block text-[10px] text-slate-400">
                              {ord.fabricType} ({ord.fabricColor})
                            </span>
                          </td>
                          <td className="p-3 text-center font-bold">{ord.totalQty} pcs</td>
                          {canSeeInvoice && (
                            <td className="p-3 text-right font-mono font-bold text-slate-900">
                              {formatRupiah(ord.totalPrice)}
                            </td>
                          )}
                          <td className="p-3 text-center">
                            {renderStageBadge(ord.productionStatus, getProductionCategory(ord))}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setSelectedSpkOrder(ord)}
                                className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-2.5 py-1 text-[11px] font-semibold transition-colors shadow-2xs flex items-center gap-1 cursor-pointer"
                                title="Download / Print SPK Workshop Format A4"
                              >
                                <FileText className="h-3 w-3" />
                                <span>SPK A4</span>
                              </button>
                              {['owner', 'admin', 'purchasing', 'shipping'].includes(currentRole) && (
                                <button
                                  onClick={() => setSelectedShippingOrder(ord)}
                                  className="rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 px-2 py-1 text-[11px] font-semibold transition-colors shadow-2xs flex items-center gap-1 cursor-pointer"
                                  title="Cetak Label Resi Thermal 10x15cm"
                                >
                                  <Truck className="h-3 w-3" />
                                  <span>Resi</span>
                                </button>
                              )}
                              {canSeeInvoice && (
                                <button
                                  onClick={() => setSelectedInvoiceOrder(ord)}
                                  className="rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 px-2 py-1 text-[11px] font-semibold transition-colors shadow-2xs flex items-center gap-1 cursor-pointer"
                                >
                                  Invoice
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            )
          )}

          {/* TAB 2: RANTAI ESTAFET DIVISI (THE PIPELINE) */}
          {activeTab === 'relay' && (
            <DepartmentRelayPipeline
              orders={unifiedOrders}
              currentRole={currentRole}
              inventory={inventory as any}
              onAdvanceRelay={handleAdvanceRelay}
              onSaveProgressPhotos={handleSaveProgressPhotos}
              onViewInvoice={(ord) => setSelectedInvoiceOrder(ord)}
              onViewSpk={(ord) => setSelectedSpkOrder(ord)}
              onOpenBarcodeScanner={(orderId) => {
                setBarcodeTargetOrderId(orderId);
                setIsBarcodeModalOpen(true);
              }}
              onOpenEditOrder={(ord) => setEditingOrder(ord)}
            />
          )}

          {/* TAB KHUSUS PRA-PRODUKSI & KELENGKAPAN SPK */}
          {activeTab === 'pre_production_prep' && isAllowedTab && (
            <PreProductionChecklistView
              operatorName={currentEmployee?.fullName || currentRole}
              onNavigateTab={(t) => setActiveTab(t as any)}
            />
          )}

          {/* TAB SOP PABRIK GARMENT, LINE BALANCING & CMT (SESUAI 22 FLOWCHART PDF) */}
          {(activeTab === 'garment_sop' || activeTab === 'mass_production_forms') && isAllowedTab && (
            <GarmentSopSuiteView
              currentRole={currentRole}
              operatorName={currentEmployee?.fullName || currentRole}
              initialTab={activeTab === 'mass_production_forms' ? 'mass_production_forms' : 'style_master_ppic'}
              standaloneMassProd={activeTab === 'mass_production_forms'}
              onOpenMassProductionForms={() => setActiveTab('mass_production_forms')}
            />
          )}

          {/* TAB UPDATE DATA KHUSUS ROLE PABRIK */}
          {activeTab === 'role_update' && isAllowedTab && isFactoryWorkspaceRole(currentRole) && (
            <FactoryRoleWorkspace
              currentRole={currentRole}
              mode="update"
              operatorName={currentEmployee?.fullName || currentRole}
              orders={unifiedOrders}
              onSwitchMode={(m) => setActiveTab(m === 'update' ? 'role_update' : 'dashboard')}
              onOpenFullSop={() => setActiveTab('garment_sop')}
              onOpenRelay={() => setActiveTab('relay')}
            />
          )}

          {/* TAB PREVIEW & AKSES LANGSUNG 12 USER PRODUKSI DARI SIDEBAR OWNER/ADMIN */}
          {activeTab === 'factory_role_preview' && isAllowedTab && (
            <FactoryRoleWorkspace
              currentRole={selectedFactoryRole}
              mode={factoryPreviewMode}
              operatorName={`${currentEmployee?.fullName || currentRole} (${selectedFactoryRole.toUpperCase()})`}
              orders={unifiedOrders}
              onSwitchMode={(m) => setFactoryPreviewMode(m)}
              onOpenFullSop={() => setActiveTab('garment_sop')}
              onOpenRelay={() => setActiveTab('relay')}
            />
          )}

          {/* TAB ORDER MANAGEMENT (ORDER, BOOKING, BUDGET, COSTING, SAMPLE, PRODUCTION, SHIPMENT LIST) */}
          {['om_order_list', 'om_booking_list', 'om_budget_list', 'om_costing_list', 'om_sample_list', 'om_production_list', 'om_shipment_list'].includes(activeTab) && isAllowedTab && (
            <OrderManagementSuiteView
              activeSection={activeTab as OrderManagementTab}
              onChangeSection={(tab) => setActiveTab(tab)}
              orders={unifiedOrders}
              onCreateNewOrder={() => setIsOrderModalOpen(true)}
              onViewOrderDetail={(ord) => setSelectedSpkOrder(ord)}
              onOpenSuratJalan={(ord) => {
                setSelectedSuratJalanOrder(ord || null);
                setIsSuratJalanModalOpen(true);
              }}
            />
          )}

          {/* TAB MANAGE INVENTORY (UNITS, ACCESSORIES LIST, ACCESSORIES ORDER) */}
          {['mi_units', 'mi_accessories_list', 'mi_accessories_order'].includes(activeTab) && isAllowedTab && (
            <ManageInventorySuiteView
              activeSection={activeTab as ManageInventoryTab}
              onChangeSection={(tab) => setActiveTab(tab)}
              orders={unifiedOrders}
            />
          )}

          {/* TAB RUANG PRODUKSI (ALOKASI SPK, TUKANG, TARGET HARI & ONGKOS SINKRON SABTUAN) */}
          {activeTab === 'ruang_produksi' && (
            <ProductionFloorCommandView
              orders={unifiedOrders}
              currentRole={currentRole}
              onNavigateToPayroll={() => {
                setActiveTab('hr_payroll');
                setPayrollSubTab('BORONGAN_WEEKLY');
              }}
              onOpenWorkerPayslip={(workerName, saturdayDate) => {
                const satDate = saturdayDate || selectedSaturdayDate;
                const summary = calculateWeeklyBoronganSummary(workerName, satDate);
                const officialList = getOfficialEmployees();
                const matchedEmp = officialList.find(e => e.fullName.toLowerCase() === workerName.toLowerCase());
                
                setSelectedPayslipEmp({
                  id: matchedEmp?.id || `ARM-BOR-${Date.now()}`,
                  name: workerName,
                  role: matchedEmp?.position || 'Penjahit & Meja Potong Borongan',
                  division: matchedEmp?.division || 'produksi',
                  phone: matchedEmp?.phone || '-',
                  address: matchedEmp?.address || 'Bandung, Jawa Barat',
                  nik: matchedEmp?.nik || '-',
                  bankName: matchedEmp?.bankName || 'BCA',
                  bankAccount: matchedEmp?.bankAccount || '-',
                  bankHolder: matchedEmp?.bankHolder || workerName,
                  contractDuration: matchedEmp?.contractDuration || 'Tenaga Borongan Sabtuan',
                  baseSalary: 0,
                  salaryType: 'BORONGAN',
                  isBorongan: true,
                  saturdayPeriodDate: satDate,
                  workDays: summary.records.length > 0 ? 6 : 0,
                  mealAllowancePerDay: 0,
                  overtimeHours: 0,
                  overtimePay: 0,
                  cashbon: summary.totalKasbonDeduction,
                  notes: `Upah Borongan Sabtuan Periode ${formatSaturdayDisplay(satDate)}. Total: ${summary.totalPcs} Pcs dari ${summary.totalSpkCount} SPK.`,
                });
              }}
              onSelectOrder={(ord) => setSelectedSpkOrder(ord)}
            />
          )}

          {/* TAB: TABEL PROGRES PRODUKSI (NOTION SPREADSHEET STYLE - BACKGROUND PUTIH) */}
          {activeTab === 'production' && (
            <ProductionSpreadsheetTable
              orders={unifiedOrders}
              onViewSpk={(ord) => setSelectedSpkOrder(ord)}
              onAdvanceRelay={handleAdvanceRelay}
              onUpdateResi={(orderId, courier, tracking) => {
                const target = unifiedOrders.find((o) => o.id === orderId);
                if (target) {
                  handleUpdateOrder({
                    ...target,
                    courier,
                    shippingCourier: courier as any,
                    trackingNumber: tracking,
                    shippingTrackingNumber: tracking,
                    productionStatus: tracking ? 'COMPLETED' : target.productionStatus,
                  });
                }
              }}
              onOpenNewOrder={() => setIsOrderModalOpen(true)}
              onOpenRelay={() => setActiveTab('relay')}
              onOpenCalendar={() => setActiveTab('production_calendar')}
            />
          )}

          {/* TAB: KANBAN JADWAL & ANTREAN PRODUKSI */}
          {activeTab === 'production_schedule' && (
            <ProductionScheduleKanban
              orders={unifiedOrders}
              currentRole={currentRole}
              onUpdateOrder={handleUpdateOrder}
              onSaveNewOrder={handleSaveNewOrder}
              onOpenNewOrder={() => setIsOrderModalOpen(true)}
              onViewSpk={(ord) => setSelectedSpkOrder(ord)}
              onViewInvoice={(ord) => setSelectedInvoiceOrder(ord)}
              onOpenRelay={() => setActiveTab('relay')}
              onOpenCalendar={() => setActiveTab('production_calendar')}
              onOpenCommandFloor={() => setActiveTab('ruang_produksi')}
            />
          )}

          {/* TAB 3: KALENDER DEADLINE PRODUKSI */}
          {activeTab === 'production_calendar' && (
            <ProductionCalendarView
              orders={unifiedOrders}
              currentRole={currentRole}
              onViewSpk={(ord) => setSelectedSpkOrder(ord)}
              onViewInvoice={(ord) => setSelectedInvoiceOrder(ord)}
              onOpenRelay={() => setActiveTab('relay')}
            />
          )}

          {/* TAB: STUDIO TIM DESAIN (PANTAU KERJAAN & TASK NON-MOCKUP) */}
          {activeTab === 'design_studio' && (
            <DesignWorkspaceView
              orders={unifiedOrders}
              currentRole={currentRole}
              onViewSpk={(ord) => setSelectedSpkOrder(ord)}
              onOpenRelay={() => setActiveTab('relay')}
            />
          )}

          {/* TAB 4: LIVE TRACKING KONSUMEN & FOTO BUKTI PRODUKSI */}
          {activeTab === 'tracking' && (
            <OrderTrackingInspector
              orders={unifiedOrders}
              onAddProgressPhoto={handleAddProgressPhoto}
            />
          )}

          {/* TAB 5: PESANAN & INVOICE */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black tracking-tight text-slate-900">
                    Daftar Pesanan & Dokumen A4 (SPK & Invoice)
                  </h2>
                  <p className="text-xs text-slate-500">
                    {canSeeInvoice
                      ? 'Kelola pemesanan, unduh Invoice DP dan SPK produksi dalam format cetak standar A4'
                      : 'Data Surat Perintah Kerja (SPK) teknis untuk kebutuhan lantai workshop konveksi'}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Salin Link Form Order Mandiri Konsumen */}
                  <button
                    onClick={handleCopyClientLink}
                    className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 px-3 py-2 text-xs font-bold shadow-xs transition-all"
                    title="Salin tautan formulir pemesanan mandiri untuk diberikan kepada klien"
                  >
                    {copiedLink ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 text-indigo-600" />}
                    <span>{copiedLink ? 'Link Tersalin!' : 'Salin Link Konsumen'}</span>
                  </button>

                  {/* Share Link via WhatsApp (Hanya Owner, Admin, Marketing) */}
                  {['owner', 'admin', 'marketing'].includes(currentRole) && (
                    <button
                      onClick={handleShareClientLinkWa}
                      className="flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-3 py-2 text-xs font-bold shadow-xs transition-all cursor-pointer"
                      title="Buka WhatsApp & bagikan link form order ke pelanggan"
                    >
                      <Share2 className="h-4 w-4 text-emerald-600" />
                      <span>Kirim Link WA</span>
                    </button>
                  )}

                  {/* Tombol Unduh Backup Database (Hanya Owner & Admin) */}
                  {['owner', 'admin'].includes(currentRole) && (
                    <a
                      href="/api/backup?token=ARMEY_OWNER_SECURE_KEY_2026"
                      download
                      className="flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 px-3 py-2 text-xs font-bold shadow-xs transition-all cursor-pointer"
                      title="Unduh seluruh data cadangan database (JSON snapshot) ke komputer"
                    >
                      <Download className="h-4 w-4 text-sky-600" />
                      <span>Backup Data</span>
                    </a>
                  )}

                  {/* Tombol Master Bersihkan Data Bawaan (Hanya Owner) */}
                  {currentRole === 'owner' && unifiedOrders.length > 0 && (
                    <button
                      type="button"
                      onClick={handleMasterCleanSlate}
                      className="flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 px-3 py-2 text-xs font-bold shadow-xs transition-all cursor-pointer"
                      title="Hapus seluruh data bawaan dan mulai dari nol"
                    >
                      <Trash2 className="h-4 w-4 text-rose-600" />
                      <span>Kosongkan Semua Data</span>
                    </button>
                  )}

                  {/* Tombol Input Order Internal */}
                  {canSeeInvoice && (
                    <button
                      onClick={() => setIsOrderModalOpen(true)}
                      className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-armey-800 to-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Order Baru (Kalkulator Otomatis)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Search & Filter */}
              <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-200">
                <Search className="h-4 w-4 text-slate-400 ml-2" />
                <input
                  type="text"
                  placeholder="Cari berdasarkan nama customer, nomor SPK, atau jenis kain..."
                  value={orderSearchQuery}
                  onChange={(e) => setOrderSearchQuery(e.target.value)}
                  className="w-full text-xs bg-transparent focus:outline-none text-slate-800"
                />
              </div>

              {/* Orders Table dengan Sticky Header */}
              <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
                <div className="overflow-x-auto overflow-y-auto max-h-[580px] relative scrollbar-thin">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 z-20 shadow-xs">
                      <tr className="sticky top-0 z-20 bg-indigo-100 text-indigo-950 uppercase tracking-wider border-b border-indigo-200 font-bold">
                        <th className="sticky top-0 z-20 bg-indigo-100 p-3">No. SPK & Ref</th>
                        <th className="sticky top-0 z-20 bg-indigo-100 p-3">Nama Pelanggan</th>
                        <th className="sticky top-0 z-20 bg-indigo-100 p-3">Produk & Bahan</th>
                        <th className="sticky top-0 z-20 bg-indigo-100 p-3 text-center">Matrix Qty</th>
                        {canSeeInvoice && <th className="sticky top-0 z-20 bg-indigo-100 p-3 text-right">Total & DP</th>}
                        {currentRole === 'owner' && (
                          <>
                            <th className="sticky top-0 z-20 bg-indigo-100 p-3 text-right">HPP & Biaya Riil</th>
                            <th className="sticky top-0 z-20 bg-indigo-100 p-3 text-center">Margin</th>
                            <th className="sticky top-0 z-20 bg-indigo-100 p-3 text-right">Komisi Sales</th>
                          </>
                        )}
                        <th className="sticky top-0 z-20 bg-indigo-100 p-3 text-center">Posisi Alur</th>
                        <th className="sticky top-0 z-20 bg-indigo-100 p-3 text-center">Tenggat Waktu</th>
                        <th className="sticky top-0 z-20 bg-indigo-100 p-3 text-right">Dokumen A4</th>
                      </tr>
                    </thead>
                  <tbody className="divide-y divide-slate-100">
                    {unifiedOrders.length === 0 ? (
                      <tr>
                        <td colSpan={currentRole === 'owner' ? (canSeeInvoice ? 11 : 10) : (canSeeInvoice ? 8 : 7)} className="text-center py-12">
                          <div className="max-w-md mx-auto space-y-2">
                            <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
                              <CheckCircle2 className="h-6 w-6" />
                            </div>
                            <p className="text-sm font-bold text-slate-800">Database Bersih & Siap Digunakan</p>
                            <p className="text-xs text-slate-500">
                              Belum ada data pesanan/SPK aktif. Klik tombol <b className="text-indigo-600 font-bold">&quot;Order Baru&quot;</b> di kanan atas untuk mulai menginput data produksi nyata Anda.
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (() => {
                      const filteredList = unifiedOrders.filter(
                        (o) =>
                          o.customerName.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                          o.spkNumber.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                          o.productType.toLowerCase().includes(orderSearchQuery.toLowerCase())
                      );

                      if (filteredList.length === 0) {
                        return (
                          <tr>
                            <td colSpan={currentRole === 'owner' ? (canSeeInvoice ? 11 : 10) : (canSeeInvoice ? 8 : 7)} className="text-center py-8 text-slate-400">
                              Tidak ditemukan pesanan dengan kata kunci &quot;{orderSearchQuery}&quot;
                            </td>
                          </tr>
                        );
                      }

                      const start = (ordersA4Page - 1) * ordersA4PageSize;
                      const paginatedList = ordersA4PageSize >= 999999 ? filteredList : filteredList.slice(start, start + ordersA4PageSize);

                      return paginatedList.map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-50/60">
                          <td className="p-3">
                            <span className="font-mono font-bold text-armey-900 block">{ord.spkNumber}</span>
                            <span className="font-mono text-[10px] text-slate-400">{ord.quotationNumber}</span>
                          </td>
                          <td className="p-3">
                            <span className="font-bold text-slate-900 block">{ord.customerName}</span>
                            {(ord.customerSchoolOrCompany || ord.organization) && (ord.customerSchoolOrCompany !== '-' && ord.organization !== '-') && (
                              <span className="text-[10px] text-slate-500 font-semibold block leading-tight">
                                {ord.customerSchoolOrCompany || ord.organization}
                              </span>
                            )}
                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                              {ord.orderSource && (
                                <span className="rounded bg-sky-50 text-sky-700 px-1.5 py-0.5 text-[9px] font-bold border border-sky-200">
                                  {ord.orderSource}
                                </span>
                              )}
                              {ord.voucherCode && (
                                <span className="rounded bg-emerald-50 text-emerald-700 px-1.5 py-0.5 text-[9px] font-bold border border-emerald-200">
                                  Voucher 5%
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="font-semibold text-slate-800 block">{ord.productType}</span>
                            <span className="text-[11px] text-slate-500 block">
                              {ord.fabricType} ({ord.sleeveType === 'LONG' ? 'Panjang' : 'Pendek'})
                              {ord.cuttingType ? ` • Cutingan: ${ord.cuttingType}` : ''}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span className="font-bold text-indigo-700 block">{ord.totalQty} Pcs</span>
                          </td>
                          {canSeeInvoice && (
                            <td className="p-3 text-right">
                              <span className="font-mono font-black text-slate-900 block">
                                {formatRupiah(ord.totalPrice)}
                              </span>
                              <span className="text-[10px] text-emerald-600 font-semibold block">
                                DP: {formatRupiah(ord.dpAmount)}
                              </span>
                            </td>
                          )}
                          {currentRole === 'owner' && (() => {
                            const realized = transactions
                              .filter((t: any) => t.type === 'EXPENSE' && (t.orderId === ord.id || (ord.spkNumber && t.spkNumber === ord.spkNumber)))
                              .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
                            const baseHpp = getHppForProductType(ord.productType);
                            const estHpp = baseHpp * (ord.totalQty || 1);
                            const effectiveHpp = realized > 0 ? realized : estHpp;
                            const { marginPercent, commissionPercent } = calculateMarginAndCommission(ord.totalPrice || 0, effectiveHpp);
                            const commAmt = Math.round(((ord.totalPrice || 0) * commissionPercent) / 100);

                            return (
                              <>
                                <td className="p-3 text-right">
                                  <span className="font-mono font-bold text-slate-900 block text-xs">
                                    {formatRupiah(effectiveHpp)}
                                  </span>
                                  <span className="text-[9px] text-slate-500 block">
                                    {realized > 0 ? `Riil Nota` : `Acuan Master`}
                                  </span>
                                </td>
                                <td className="p-3 text-center">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black font-mono border ${
                                    marginPercent >= 25 ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                                    marginPercent >= 20 ? 'bg-blue-50 text-blue-800 border-blue-200' :
                                    'bg-rose-50 text-rose-800 border-rose-200'
                                  }`}>
                                    {marginPercent}%
                                  </span>
                                </td>
                                <td className="p-3 text-right">
                                  <span className="font-mono font-bold text-slate-900 block text-xs">
                                    {commAmt > 0 ? formatRupiah(commAmt) : 'Rp 0'}
                                  </span>
                                  <span className="text-[9px] text-slate-500 block">
                                    {commissionPercent}% ({ord.salesPerson || ord.createdBy || 'Sales'})
                                  </span>
                                </td>
                              </>
                            );
                          })()}
                          <td className="p-3 text-center">
                            {renderStageBadge(ord.productionStatus, getProductionCategory(ord))}
                          </td>
                          <td className="p-3 text-center font-medium text-slate-600">
                            {ord.deadline}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Download / Print SPK A4 (Bisa diakses SEMUA) */}
                              <button
                                onClick={() => setSelectedSpkOrder(ord)}
                                className="rounded-lg bg-amber-400 hover:bg-amber-500 border border-amber-500 px-2.5 py-1 text-[11px] font-black text-slate-950 transition-colors shadow-2xs flex items-center gap-1"
                                title="Download / Print SPK Workshop Format A4"
                              >
                                <FileText className="h-3 w-3" />
                                <span>Download SPK</span>
                              </button>

                              {/* Cetak Label Resi Thermal 10x15cm (Khusus Owner, Admin, Purchasing, Shipping) */}
                              {['owner', 'admin', 'purchasing', 'shipping'].includes(currentRole) && (
                                <button
                                  onClick={() => setSelectedShippingOrder(ord)}
                                  className="rounded-lg bg-teal-500 hover:bg-teal-600 text-white px-2.5 py-1 text-[11px] font-bold transition-colors shadow-2xs flex items-center gap-1"
                                  title="Cetak Label Resi Thermal 10x15cm"
                                >
                                  <Truck className="h-3 w-3" />
                                  <span>Label Resi</span>
                                </button>
                              )}

                              {/* Invoice A4 (HANYA jika canSeeInvoice) */}
                              {canSeeInvoice && (
                                <button
                                  onClick={() => setSelectedInvoiceOrder(ord)}
                                  className="rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100"
                                >
                                  Invoice A4
                                </button>
                              )}

                              <a
                                href={`/track/${ord.id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                                title="Buka Live Tracking"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </a>

                              {['owner', 'admin'].includes(currentRole) && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setEditingOrder(ord)}
                                    className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                                    title="Edit Rincian atau Hapus SPK"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (confirm(`Yakin ingin MENGHAPUS PERMANEN SPK & Pesanan "${ord.spkNumber || ord.id}" (${ord.customerName})?\n\nPerhatian: Seluruh data SPK, Invoice, dan Laporan Keuangan (DP & Pelunasan Kas) terkait pesanan ini akan ikut terhapus permanen.`)) {
                                        handleDeleteOrder(ord.id, ord.spkNumber);
                                      }
                                    }}
                                    className="rounded-lg border border-red-200 p-1 text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                                    title="Hapus Permanen SPK & Seluruh Data Terkait"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>

              {/* Kontrol Paginasi Tabel SPK A4 */}
              {unifiedOrders.length > 0 && (
                <DataTablePagination
                  currentPage={ordersA4Page}
                  pageSize={ordersA4PageSize}
                  totalItems={unifiedOrders.filter(
                    (o) =>
                      o.customerName.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                      o.spkNumber.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                      o.productType.toLowerCase().includes(orderSearchQuery.toLowerCase())
                  ).length}
                  onPageChange={setOrdersA4Page}
                  onPageSizeChange={setOrdersA4PageSize}
                  pageSizeOptions={[10, 25, 50, 100]}
                  itemName="SPK"
                  className="rounded-2xl border border-slate-200 mt-2"
                />
              )}
            </div>
          )}

          {/* TAB 5: GUDANG & BAHAN BAKU */}
          {activeTab === 'inventory' && isAllowedTab && (
            <InventoryWarehouseView
              inventory={inventory as any}
              orders={unifiedOrders}
              onOpenCatalogManager={() => setIsCatalogManagerModalOpen(true)}
              onOpenReceiptOcr={() => setIsReceiptOcrModalOpen(true)}
              onOpenFabricCalc={() => setIsFabricCalcModalOpen(true)}
              onOpenBarcodeScanner={(orderId) => {
                setBarcodeTargetOrderId(orderId);
                setIsBarcodeModalOpen(true);
              }}
              onViewSpk={(ord) => {
                setSelectedSpkOrder(ord);
              }}
              onRefreshData={() => {
                loadDataFromDb(true);
              }}
            />
          )}

          {/* TAB: PURCHASING SUITE (PR, COMPARISON, PO SUPPLIER, APPROVAL, TRACKING) */}
          {activeTab === 'purchasing_suite' && (
            <PurchasingSuiteView
              currentRole={currentRole}
              operatorName={currentEmployee?.fullName || currentRole}
              onNavigateTab={(t) => setActiveTab(t as any)}
            />
          )}

          {/* TAB: DATA BELANJA & PATOKAN RAB BAHAN */}
          {activeTab === 'purchasing_data' && (
            <DataBelanjaRabView
              orders={unifiedOrders}
              transactions={transactions}
              onAddTransaction={handleAddExpense}
              onNavigateTab={(t) => setActiveTab(t)}
              onOpenBarcodeScanner={() => setIsBarcodeModalOpen(true)}
              onOpenFabricCalc={() => setIsFabricCalcModalOpen(true)}
              onOpenShippingLabel={() => {
                if (unifiedOrders.length > 0) setSelectedShippingOrder(unifiedOrders[0]);
              }}
              onOpenSuratJalan={() => {
                setSelectedSuratJalanOrder(null);
                setIsSuratJalanModalOpen(true);
              }}
            />
          )}

          {/* TAB: PENGELUARAN BELANJA PURCHASING */}
          {activeTab === 'purchasing_expenses' && (
            <PurchasingShippingDedicatedDashboard
              orders={unifiedOrders}
              transactions={transactions}
              onAddTransaction={handleAddExpense}
              onUpdateTransaction={handleUpdateTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              initialMainTab="EXPENSES"
              activeDashboardTab={activeTab}
              currentRole={currentRole}
              onAdvanceRelay={handleAdvanceRelay}
              onViewSpk={(ord) => setSelectedSpkOrder(ord)}
              onOpenBarcodeScanner={(orderId) => {
                setBarcodeTargetOrderId(orderId);
                setIsBarcodeModalOpen(true);
              }}
              onOpenFabricCalc={() => setIsFabricCalcModalOpen(true)}
              onOpenShippingLabel={['owner', 'admin', 'purchasing', 'shipping'].includes(currentRole) ? (order) => {
                if (order) setSelectedShippingOrder(order);
                else if (unifiedOrders.length > 0) setSelectedShippingOrder(unifiedOrders[0]);
              } : undefined}
              onOpenSuratJalan={(order) => {
                setSelectedSuratJalanOrder(order || null);
                setIsSuratJalanModalOpen(true);
              }}
              onOpenRelayPipeline={() => setActiveTab('relay')}
              onOpenReceiptOcr={(prefill) => {
                if (prefill) {
                  setOcrPrefillOrder(prefill);
                } else {
                  setOcrPrefillOrder(null);
                }
                setIsReceiptOcrModalOpen(true);
              }}
              onTabChange={setActiveTab}
            />
          )}

          {/* TAB MITRA AL HIJAZ: MITRA PRODUKSI */}
          {activeTab === 'mitra_produksi' && isAllowedTab && (
            <ProductionPartnersView />
          )}

          {/* TAB MITRA AL HIJAZ: MITRA SUPPLIER */}
          {activeTab === 'mitra_supplier' && isAllowedTab && (
            <SupplierPartnersView />
          )}

          {/* TAB 6: KEUANGAN, KAS BANK & ARUS KAS (Termasuk Sub-Menu Cash Flow, Accounting, Neraca, Utang Piutang & Job Costing SPK) */}
          {(['finance', 'finance_cashflow', 'finance_accounting', 'finance_neraca', 'finance_neraca_saldo', 'finance_utang_piutang', 'finance_aset_tetap', 'finance_spk_costing'].includes(activeTab)) && isAllowedTab && (
            <div className="space-y-4">
              {['owner', 'admin', 'marketing'].includes(currentRole) && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-gradient-to-r from-amber-500/15 via-indigo-50/50 to-emerald-50/30 rounded-2xl border border-amber-300 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-500 text-slate-950 font-black rounded-xl shadow-xs">
                      <Target className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-slate-900">Kalkulator HPP, Margin 20% & Laporan Komisi Marketing</h4>
                      <p className="text-xs text-slate-600">Simulasi profit margin otomatis dengan batas aman 20%, komisi sales bertingkat, dan konfigurasi master HPP konveksi.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsMarketingPriceSimulatorOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-orange-400 hover:opacity-95 text-slate-950 font-black text-xs shadow-sm transition-all cursor-pointer active:scale-95"
                    >
                      Hitung Harga Jual
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsHppModalOpen(true)}
                      className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all cursor-pointer active:scale-95"
                    >
                      Buka Kalkulator & Master HPP
                    </button>
                  </div>
                </div>
              )}
              <ComprehensiveFinanceSuite
                currentRole={currentRole}
                transactions={transactions}
                orders={unifiedOrders}
                inventory={inventory}
                onAddTransaction={handleAddExpense}
                onUpdateTransaction={handleUpdateTransaction}
                onDeleteTransaction={handleDeleteTransaction}
                onOpenReceiptOcr={() => setIsReceiptOcrModalOpen(true)}
                onRefreshTransactions={loadDataFromDb}
                initialTab={
                  activeTab === 'finance_cashflow' ? 'cash_flow' : 
                  activeTab === 'finance_accounting' ? 'accounting' : 
                  activeTab === 'finance_neraca' ? 'neraca' :
                  activeTab === 'finance_neraca_saldo' ? 'neraca_saldo' :
                  activeTab === 'finance_utang_piutang' ? 'utang_piutang' :
                  activeTab === 'finance_aset_tetap' ? 'aset_tetap' :
                  activeTab === 'finance_spk_costing' ? 'spk_costing' :
                  'buku_kas'
                }
              />
            </div>
          )}

          {/* TAB: PENGAJUAN LEMBUR, REIMBURSE & KASBON (UNIVERSAL SEMUA KARYAWAN) */}
          {['hr_overtime', 'hr_reimburse', 'hr_kasbon'].includes(activeTab) && isAllowedTab && (
            <EmployeeRequestsSuite
              currentRole={currentRole}
              currentEmployee={currentEmployee}
              initialTab={activeTab === 'hr_overtime' ? 'overtime' : activeTab === 'hr_reimburse' ? 'reimburse' : 'kasbon'}
              orders={unifiedOrders}
            />
          )}

          {/* TAB 7: SDM, PRESENSI VERMUK & PAYROLL SLIP GAJI (KHUSUS ADMIN & OWNER) */}
          {activeTab === 'hr_payroll' && ['owner', 'admin'].includes(currentRole) && isAllowedTab && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black tracking-tight text-slate-900">
                    SDM, Presensi Vermuk & Payroll Slip Gaji
                  </h2>
                  <p className="text-xs text-slate-500">
                    Sistem penggajian bulanan staf kantor dan upah borongan sabtuan tukang jahit & meja potong
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsAttendanceModalOpen(true)}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
                  >
                    <UserCheck className="h-4 w-4 text-emerald-600" />
                    <span>Absensi Vermuk & GPS</span>
                  </button>
                </div>
              </div>

              {/* SUB-TAB SWITCHER: GAJI BULANAN STAF VS UPAH BORONGAN SABTUAN */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
                <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setPayrollSubTab('MONTHLY')}
                    className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                      payrollSubTab === 'MONTHLY'
                        ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Users className="h-4 w-4 text-indigo-600" />
                    <span>Gaji Bulanan & Harian (Staf & Manajemen)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayrollSubTab('BORONGAN_WEEKLY')}
                    className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                      payrollSubTab === 'BORONGAN_WEEKLY'
                        ? 'bg-white text-indigo-900 shadow-xs ring-1 ring-indigo-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Scissors className="h-4 w-4 text-indigo-600" />
                    <span>Upah Borongan Sabtuan (Tukang Jahit & Meja Potong)</span>
                    <span className="rounded-full bg-indigo-100 text-indigo-800 text-[10px] px-2 py-0.5 font-bold">
                      Sabtuan
                    </span>
                  </button>
                </div>

                {payrollSubTab === 'BORONGAN_WEEKLY' && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBoronganRecord(null);
                      setBoronganForm({
                        employeeName: boronganWorkersList[0]?.fullName || 'Pak Engkas',
                        spkNumber: unifiedOrders[0]?.spkNumber || '',
                        customerName: unifiedOrders[0]?.customerName || '',
                        itemModel: unifiedOrders[0]?.itemModel || 'Kemeja PDH / PDL / Korsa Seragam',
                        workType: 'JAHIT',
                        workTypeLabel: 'Jahit Rakit Kemeja (Full)',
                        qtyPcs: unifiedOrders[0]?.totalQuantity || 10,
                        ratePerPcs: 15000,
                        notes: '',
                        workDate: new Date().toISOString().slice(0, 10),
                      });
                      setIsBoronganModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>+ Catat Hasil Jahit / Cutting</span>
                  </button>
                )}
              </div>

              {/* VIEW 1: GAJI BULANAN & HARIAN (STAF & MANAJEMEN) */}
              {payrollSubTab === 'MONTHLY' && (
                <div className="space-y-6">
                  {/* 6 KARTU EKSEKUTIF RINGKASAN PAYROLL & TOTAL GAJI */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
                {/* 1. Total Gaji Karyawan */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-blue-300 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Gaji Karyawan</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                      <Users className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-lg font-black text-slate-900 tracking-tight font-mono">
                    {formatRupiah(payrollSummary.totalGajiPokokDanMakan)}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-500 font-medium">
                    <span className="bg-slate-100 px-1.5 py-0.5 rounded font-bold text-slate-700">Pokok + Makan</span>
                    <span className="truncate">{payrollSummary.totalEmployeesCount} Orang</span>
                  </div>
                </div>

                {/* 2. Total Bonus Siap Cair */}
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 shadow-xs hover:border-emerald-300 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">Bonus Siap Cair</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-lg font-black text-emerald-700 tracking-tight font-mono">
                    +{formatRupiah(payrollSummary.totalBonusCair)}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] text-emerald-700 font-medium truncate">
                    <span className="bg-emerald-100/80 px-1.5 py-0.5 rounded font-bold">Lunas 100%</span>
                    <span>SPK, Desain, Press, KPI</span>
                  </div>
                </div>

                {/* 3. Total Bonus Pending */}
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 shadow-xs hover:border-amber-300 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Bonus Pending</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 border border-amber-200">
                      <Clock className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-lg font-black text-amber-700 tracking-tight font-mono">
                    {formatRupiah(payrollSummary.totalBonusPending)}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] text-amber-700 font-medium truncate">
                    <span className="bg-amber-100/80 px-1.5 py-0.5 rounded font-bold">Tertahan</span>
                    <span>Tunggu pelunasan SPK</span>
                  </div>
                </div>

                {/* 4. Total Upah Lembur */}
                <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 shadow-xs hover:border-indigo-300 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-800">Total Upah Lembur</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 border border-indigo-200">
                      <Sparkles className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-lg font-black text-indigo-700 tracking-tight font-mono">
                    +{formatRupiah(payrollSummary.totalOvertimePay)}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] text-indigo-700 font-medium truncate">
                    <span className="bg-indigo-100/80 px-1.5 py-0.5 rounded font-bold">{payrollSummary.totalOvertimeHours} Jam</span>
                    <span>Resmi Disetujui</span>
                  </div>
                </div>

                {/* 5. Total Potongan Absen Telat */}
                <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-4 shadow-xs hover:border-rose-300 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800">Potongan Denda Absen</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-100 text-rose-700 border border-rose-200">
                      <AlertTriangle className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-lg font-black text-rose-700 tracking-tight font-mono">
                    -{formatRupiah(payrollSummary.totalLateDeductions)}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] text-rose-700 font-medium truncate">
                    <span className="bg-rose-100/80 px-1.5 py-0.5 rounded font-bold">{payrollSummary.totalLateMinutes} Mnt</span>
                    <span>Blok 15 Menit + Alpa/Izin</span>
                  </div>
                </div>

                {/* 6. Total Keseluruhan Gaji yang Harus Ditransfer */}
                <div className="rounded-2xl border border-slate-900 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-4 shadow-md text-white hover:shadow-indigo-950/20 transition-all ring-1 ring-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">Total Siap Ditransfer</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      <Wallet className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-lg font-black text-white tracking-tight font-mono">
                    {formatRupiah(payrollSummary.totalNetTransfer)}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-emerald-300 font-bold truncate">
                    <span className="bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/30">Grand Total Net</span>
                    <span className="text-slate-400 font-normal">{payrollSummary.totalEmployeesCount} Karyawan</span>
                  </div>
                </div>
              </div>

              {/* Employee Payroll Table */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Daftar Penggajian & Slip Gaji Karyawan Workshop
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Perhitungan otomatis gaji kehadiran, lembur, bonus SPK, dan kasbon sesuai periode bulan terpilih.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-600">Filter Periode Bulan:</span>
                    <input
                      type="month"
                      value={payrollSelectedMonth}
                      onChange={(e) => {
                        if (e.target.value) setPayrollSelectedMonth(e.target.value);
                      }}
                      className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-bold text-indigo-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => setPayrollSelectedMonth(new Date().toISOString().slice(0, 7))}
                      className={`text-xs font-bold px-2.5 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                        payrollSelectedMonth === new Date().toISOString().slice(0, 7)
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Bulan Ini
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/90 text-slate-700 uppercase tracking-wider border-b border-slate-200 text-[11px] font-bold">
                      <tr>
                        <th className="p-3">Nama Karyawan</th>
                        <th className="p-3">Divisi / Role</th>
                        <th className="p-3 text-center">Hari Hadir</th>
                        <th className="p-3 text-center">Jam Lembur (Rp 15k/j)</th>
                        <th className="p-3 text-right">Gaji Pokok</th>
                        <th className="p-3 text-right">Komisi SPK</th>
                        <th className="p-3 text-right">Potongan Kasbon</th>
                        <th className="p-3 text-right">Estimasi Gaji Bersih</th>
                        <th className="p-3 text-right">Slip Gaji</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {monthlyEmployeesList.map((emp) => {
                        // Helper pencocokan ID atau Nama Karyawan
                        const isEmpMatch = (targetId?: string, targetName?: string) => {
                          if (targetId && emp.id && targetId.trim().toLowerCase() === emp.id.trim().toLowerCase()) return true;
                          if (!targetName || !emp.fullName) return false;
                          const n1 = targetName.toLowerCase().replace(/[^a-z0-9]/g, '');
                          const n2 = emp.fullName.toLowerCase().replace(/[^a-z0-9]/g, '');
                          return n1 === n2 || n1.includes(n2) || n2.includes(n1);
                        };

                        const currentYearMonth = payrollSelectedMonth;

                        // Filter absensi HANYA untuk bulan berjalan dan cocok dengan karyawan
                        const empAttendances = recentAttendances.filter((att) => {
                          if (!isEmpMatch(att.employeeId, att.employeeName)) return false;
                          const d = String(att.date || '');
                          return !d || d.startsWith(currentYearMonth);
                        });

                        // Kelompokkan per tanggal unik untuk menghitung hari kerja riil dan absensi masuk pertama
                        const attendancesByDate = new Map<string, any[]>();
                        empAttendances.forEach((att) => {
                          const dt = att.date || 'default';
                          if (!attendancesByDate.has(dt)) {
                            attendancesByDate.set(dt, []);
                          }
                          attendancesByDate.get(dt)!.push(att);
                        });

                        // Hari Masuk: jumlah tanggal unik di mana karyawan hadir / masuk
                        const workDays = attendancesByDate.size || empAttendances.filter((att) => att.type !== 'OUT').length;
                        const mealTotal = (emp.mealAllowancePerDay || 8500) * workDays;
                        const {
                          computedBaseSalary: baseSalary,
                          totalWorkingDays,
                          isProrated,
                        } = calculateProratedBaseSalary(
                          emp.baseSalary,
                          workDays,
                          payrollSelectedMonth,
                          emp.isDaily,
                          emp.dailyRate || 85000
                        );

                        // Hitung keterlambatan HANYA dari absen masuk pertama (IN) tiap hari kerja sesuai Skema Resmi Blok 15 Menit
                        let lateMinutes = 0;
                        let lateDeduction = 0;
                        attendancesByDate.forEach((dayAtts) => {
                          const inAtt = dayAtts.find((a) => a.type === 'IN') || dayAtts[0];
                          if (inAtt && inAtt.type !== 'OUT') {
                            const directPenalty = typeof inAtt.latePenalty === 'number' ? inAtt.latePenalty : undefined;
                            const directMinutes = typeof inAtt.lateMinutes === 'number' ? inAtt.lateMinutes : undefined;

                            if (directPenalty !== undefined) {
                              const isLate = inAtt.isLate ?? (directPenalty > 0 || (directMinutes && directMinutes > 0));
                              if (isLate) {
                                lateMinutes += (directMinutes !== undefined ? directMinutes : (inAtt.time ? calculateOfficialLatePenalty(inAtt.time, 'IN').lateMinutes : 0));
                                lateDeduction += directPenalty;
                              }
                            } else {
                              const penaltyRes = calculateOfficialLatePenalty(inAtt.time || '08:00', 'IN');
                              if (penaltyRes.isLate) {
                                lateMinutes += penaltyRes.lateMinutes;
                                lateDeduction += penaltyRes.fineAmount;
                              }
                            }
                          }
                        });

                        const alphaDays = empAttendances.filter((att) => att.status === 'ALFA').length;
                        const izinDays = empAttendances.filter((att) => att.status === 'IZIN').length;
                        const sickWithoutCertDays = empAttendances.filter((att) => att.status === 'SAKIT_TANPA_SKD').length;
                        const totalDeductions = lateDeduction + (alphaDays * 70000) + (izinDays * 50000) + (sickWithoutCertDays * 30000);

                        // Sinkronisasi Pengajuan Lembur Terverifikasi / Disetujui (APPROVED / DISBURSED) Periode Bulan Berjalan
                        const empApprovedOvertimes = (overtimeRequests || []).filter((r: any) => {
                          if (!['APPROVED', 'VERIFIED', 'DISBURSED'].includes(r.status)) return false;
                          if (!isEmpMatch(r.employeeId, r.employeeName)) return false;
                          const rDate = String(r.date || r.createdAt || '');
                          return !rDate || rDate.startsWith(currentYearMonth);
                        });
                        const overtimeHours = Number(
                          empApprovedOvertimes.reduce((sum: number, r: any) => sum + (Number(r.totalHours) || 0), 0).toFixed(1)
                        );
                        const overtimePay = empApprovedOvertimes.reduce((sum: number, r: any) => {
                          const est = Number(r.totalEstimatedPay);
                          if (!isNaN(est) && est > 0) return sum + est;
                          const hrs = Number(r.totalHours) || 0;
                          const rate = Number(r.ratePerHour) || 15000;
                          return sum + (hrs * rate);
                        }, 0);

                        // Sinkronisasi Potongan Kasbon Terverifikasi / Disetujui (APPROVED / VERIFIED)
                        const empApprovedKasbons = (kasbonRequests || []).filter((k: any) => {
                          if (!['APPROVED', 'VERIFIED'].includes(k.status)) return false;
                          return isEmpMatch(k.employeeId, k.employeeName);
                        });
                        const kasbonAmount = empApprovedKasbons.reduce((sum: number, k: any) => {
                          const rem = Number(k.remainingBalance !== undefined ? k.remainingBalance : k.amount);
                          return sum + (isNaN(rem) ? 0 : rem);
                        }, 0);

                        // Sinkronisasi Klaim Reimbursement yang BELUM Dicairkan (Semua pengajuan yang belum dicairkan terpisah: status !== 'DISBURSED' dan !== 'REJECTED')
                        const empApprovedReimburse = (reimburseRequests || []).filter((rmb: any) => {
                          if (rmb.status === 'DISBURSED' || rmb.status === 'REJECTED') return false;
                          if (!isEmpMatch(rmb.employeeId, rmb.employeeName)) return false;
                          const rDate = String(rmb.date || rmb.createdAt || '');
                          return !rDate || rDate.startsWith(currentYearMonth);
                        });
                        const reimburseAmount = empApprovedReimburse.reduce((sum: number, rmb: any) => sum + (Number(rmb.amount) || 0), 0);

                        // Reimbursement yang SUDAH dicairkan / ditransfer sebelumnya (tidak menambah take home pay slip gaji)
                        const empDisbursedReimburse = (reimburseRequests || []).filter((rmb: any) => {
                          if (rmb.status !== 'DISBURSED') return false;
                          if (!isEmpMatch(rmb.employeeId, rmb.employeeName)) return false;
                          const rDate = String(rmb.date || rmb.createdAt || '');
                          return !rDate || rDate.startsWith(currentYearMonth);
                        });
                        const reimburseDisbursedAmount = empDisbursedReimburse.reduce((sum: number, rmb: any) => sum + (Number(rmb.amount) || 0), 0);

                        // Sinkronisasi Otomatis Komisi Marketing / Sales dari Pesanan SPK (HANYA SPK LUNAS YANG MASUK SLIP GAJI!)
                        const commissionResult = calculateEmployeeCommissionForOrders(
                          emp.fullName,
                          unifiedOrders,
                          transactions,
                          'THIS_MONTH',
                          payrollSelectedMonth
                        );
                        const commissionAmount = commissionResult.paidCommission;
                        const commissionPendingAmount = commissionResult.pendingCommission;
                        const commissionPaidCount = commissionResult.paidCount;
                        const commissionPendingCount = commissionResult.pendingCount;

                        // Sinkronisasi Otomatis Bonus Desain Mockup ACC untuk Divisi Desain (Fariz Arsy)
                        const isDesigner = emp.division === 'desain' || emp.fullName === 'Fariz Arsy' || emp.id === 'ARM-EMP-002';
                        const designerBonusResult = isDesigner
                          ? calculateDesignerBonus(unifiedOrders, emp.fullName, payrollSelectedMonth)
                          : null;
                        const designBonusAmount = designerBonusResult ? designerBonusResult.totalBonus : 0;
                        const designApprovedCount = designerBonusResult ? designerBonusResult.totalAccCount : 0;

                        // Sinkronisasi Otomatis Bonus Heat Press untuk Divisi Purchasing (Faisal Akbar)
                        const isPurchasing = emp.division === 'purchasing' || emp.fullName === 'Faisal Akbar' || emp.id === 'ARM-EMP-243354';
                        const purchasingBonusResult = isPurchasing
                          ? calculatePurchasingBonusSummary(emp.fullName, payrollSelectedMonth)
                          : null;
                        const pressBonusAmount = purchasingBonusResult ? purchasingBonusResult.grandTotalApproved : 0;
                        const pressPcsCount = purchasingBonusResult ? purchasingBonusResult.totalApprovedPcs : 0;

                        // Evaluasi KPI & Karyawan Teladan dari HRD
                        let kpiBonus = 0;
                        if (typeof window !== 'undefined') {
                          try {
                            const s = localStorage.getItem('armey_hrd_employee_kpi_v2');
                            if (s) {
                              const arr = JSON.parse(s);
                              const match = Array.isArray(arr) ? arr.find((item: any) => item && item.id === emp.id) : null;
                              if (match && match.kpiScore) {
                                if (match.kpiScore >= 95 || match.isModelEmployee) kpiBonus = 350000;
                                else if (match.kpiScore >= 90) kpiBonus = 200000;
                                else if (match.kpiScore >= 80) kpiBonus = 50000;
                              }
                            }
                          } catch {}
                        }

                        // Reward Disiplin & Presensi Sempurna (+Rp 100.000)
                        // Syarat: Kehadiran > 0, 0 menit telat (denda Rp 0), dan tanpa alpa / izin
                        const isPerfectAttendance = workDays > 0 && lateMinutes === 0 && lateDeduction === 0 && alphaDays === 0 && izinDays === 0;
                        const disciplineReward = isPerfectAttendance ? 100000 : 0;

                        const net = Math.max(
                          0,
                          baseSalary + overtimePay + mealTotal + commissionAmount + designBonusAmount + pressBonusAmount + kpiBonus + disciplineReward + reimburseAmount - totalDeductions - kasbonAmount
                        );

                        const payrollData = {
                          id: emp.id,
                          name: emp.fullName,
                          role: emp.position || emp.division,
                          division: emp.division,
                          phone: emp.phone,
                          address: emp.address,
                          nik: emp.nik,
                          bankName: emp.bankName,
                          bankAccount: emp.bankAccount,
                          bankHolder: emp.bankHolder,
                          contractDuration: emp.contractDuration,
                          baseSalary: emp.baseSalary,
                          isDaily: emp.isDaily,
                          dailyRate: emp.dailyRate,
                          mealAllowancePerDay: emp.mealAllowancePerDay || 8500,
                          workDays: workDays,
                          overtimeHours: overtimeHours,
                          overtimePay: overtimePay,
                          reimburseAmount: reimburseAmount,
                          reimburseDisbursedAmount: reimburseDisbursedAmount,
                          commissionAmount: commissionAmount,
                          commissionPendingAmount: commissionPendingAmount,
                          commissionPaidCount: commissionPaidCount,
                          commissionPendingCount: commissionPendingCount,
                          designBonusAmount: designBonusAmount,
                          designApprovedCount: designApprovedCount,
                          pressBonusAmount: pressBonusAmount,
                          pressPcsCount: pressPcsCount,
                          kpiBonus: kpiBonus,
                          disciplineReward: disciplineReward,
                          cashbon: kasbonAmount,
                          lateMinutes: lateMinutes,
                          lateDeduction: lateDeduction,
                          alphaDays: alphaDays,
                          izinDays: izinDays,
                          sickWithoutCertDays: sickWithoutCertDays,
                        };

                        return (
                          <tr key={emp.id} className="hover:bg-slate-50/60">
                            <td className="p-3">
                              <span className="font-bold text-slate-900 block">{emp.fullName}</span>
                              <span className="text-[11px] text-slate-400 font-mono">{emp.phone}</span>
                            </td>
                            <td className="p-3 font-semibold text-slate-700">{emp.position || emp.division}</td>
                            <td className="p-3 text-center font-bold text-slate-800">{workDays} Hari</td>
                            <td className="p-3 text-center">
                              {overtimeHours > 0 ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 border border-emerald-200">
                                  <span>{overtimeHours} Jam</span>
                                  <span className="text-[10px] text-emerald-700 font-semibold">(+{formatRupiah(overtimePay)})</span>
                                </span>
                              ) : (
                                <span className="rounded-md bg-indigo-50/70 text-slate-400 font-medium px-2 py-0.5 border border-indigo-100">
                                  0 Jam (+Rp 0)
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-right font-mono">
                              <span className="font-bold text-slate-800 block">{formatRupiah(baseSalary)}</span>
                              {isProrated ? (
                                <span className="block text-[9px] text-amber-700 font-semibold">
                                  Prorata {workDays}/{totalWorkingDays} Hari
                                </span>
                              ) : (
                                <span className="block text-[9px] text-slate-400">
                                  {emp.isDaily ? 'Harian' : `${totalWorkingDays} Hari Penuh`}
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-right font-mono font-bold">
                              {commissionAmount > 0 || designBonusAmount > 0 || pressBonusAmount > 0 || kpiBonus > 0 || disciplineReward > 0 || reimburseAmount > 0 ? (
                                <div className="space-y-0.5">
                                  {commissionAmount > 0 && (
                                    <div className="text-emerald-700">
                                      <span>+{formatRupiah(commissionAmount)}</span>
                                      <span className="block text-[9px] text-emerald-600 font-normal">
                                        Komisi ({commissionResult.orderCount} SPK)
                                      </span>
                                    </div>
                                  )}
                                  {designBonusAmount > 0 && (
                                    <div className="text-purple-700">
                                      <span>+{formatRupiah(designBonusAmount)}</span>
                                      <span className="block text-[9px] text-purple-600 font-normal">
                                        Bonus Desain ({designApprovedCount} ACC)
                                      </span>
                                    </div>
                                  )}
                                  {pressBonusAmount > 0 && (
                                    <div className="text-emerald-700">
                                      <span>+{formatRupiah(pressBonusAmount)}</span>
                                      <span className="block text-[9px] text-emerald-600 font-normal">
                                        Bonus Press ({pressPcsCount} Pcs ACC)
                                      </span>
                                    </div>
                                  )}
                                  {kpiBonus > 0 && (
                                    <div className="text-amber-700">
                                      <span>+{formatRupiah(kpiBonus)}</span>
                                      <span className="block text-[9px] text-amber-600 font-normal">
                                        Bonus Teladan KPI
                                      </span>
                                    </div>
                                  )}
                                  {disciplineReward > 0 && (
                                    <div className="text-emerald-700">
                                      <span>+{formatRupiah(disciplineReward)}</span>
                                      <span className="block text-[9px] text-emerald-600 font-bold">
                                        ★ Reward Hadir Sempurna
                                      </span>
                                    </div>
                                  )}
                                  {reimburseAmount > 0 && (
                                    <div className="text-blue-700">
                                      <span>+{formatRupiah(reimburseAmount)}</span>
                                      <span className="block text-[9px] text-blue-600 font-semibold">
                                        Reimburse Belum Cair
                                      </span>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-400 font-normal">Rp 0</span>
                              )}
                            </td>
                            <td className="p-3 text-right font-mono font-bold">
                              {kasbonAmount > 0 ? (
                                <span className="text-rose-600 font-black">-{formatRupiah(kasbonAmount)}</span>
                              ) : (
                                <span className="text-slate-400 font-normal">Rp 0</span>
                              )}
                            </td>
                            <td className="p-3 text-right font-mono font-black text-armey-900">
                              {formatRupiah(net)}
                            </td>
                            <td className="p-3 text-right">
                              <button
                                onClick={() => setSelectedPayslipEmp(payrollData as any)}
                                className="rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-800 px-3 py-1 font-bold text-[11px] hover:bg-emerald-100 transition-colors cursor-pointer"
                              >
                                Lihat Slip Gaji
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-slate-100/90 font-bold border-t-2 border-slate-300 text-slate-900">
                      <tr>
                        <td colSpan={2} className="p-3 text-slate-800 font-black">
                          TOTAL REKAPITULASI PAYROLL ({payrollSummary.totalEmployeesCount} KARYAWAN)
                        </td>
                        <td className="p-3 text-center text-slate-500">-</td>
                        <td className="p-3 text-center text-indigo-700 font-mono">
                          {payrollSummary.totalOvertimeHours > 0 ? (
                            <span>{payrollSummary.totalOvertimeHours} Jam (+{formatRupiah(payrollSummary.totalOvertimePay)})</span>
                          ) : (
                            '0 Jam'
                          )}
                        </td>
                        <td className="p-3 text-right font-mono text-slate-800">
                          {formatRupiah(payrollSummary.totalBaseSalary)}
                        </td>
                        <td className="p-3 text-right font-mono text-emerald-700">
                          +{formatRupiah(payrollSummary.totalBonusCair)}
                        </td>
                        <td className="p-3 text-right font-mono text-rose-600">
                          {payrollSummary.totalKasbonDeduction > 0 ? `-${formatRupiah(payrollSummary.totalKasbonDeduction)}` : 'Rp 0'}
                        </td>
                        <td className="p-3 text-right font-mono text-sm font-black text-indigo-900">
                          {formatRupiah(payrollSummary.totalNetTransfer)}
                        </td>
                        <td className="p-3 text-right">
                          <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Semua Lunas
                          </span>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Recent Attendances */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-emerald-600" />
                  <span>Log Absensi Vermuk & Lokasi GPS Hari Ini</span>
                </h3>
                <div className="space-y-2">
                  {recentAttendances.map((att, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-black">
                          {att.employeeName.slice(0, 1)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{att.employeeName}</p>
                          <p className="text-[11px] text-slate-500">{att.role}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-emerald-700">
                          {att.type === 'IN' ? 'Masuk' : 'Pulang'}: {att.time} WIB
                        </span>
                        <p className="text-[10px] text-slate-400">
                          GPS: {att.coords?.lat.toFixed(4)}, {att.coords?.lng.toFixed(4)} (Radius OK)
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: UPAH BORONGAN SABTUAN (TUKANG JAHIT & MEJA POTONG) */}
          {payrollSubTab === 'BORONGAN_WEEKLY' && (
            <div className="space-y-6">
              {/* BAR KONTROL PERIODE SABTU & FILTER */}
              <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/70 via-white to-indigo-50/40 p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-indigo-600" />
                      <span>Pilih Periode Hari Sabtu:</span>
                    </span>
                    <select
                      value={selectedSaturdayDate}
                      onChange={(e) => setSelectedSaturdayDate(e.target.value)}
                      className="rounded-xl border border-indigo-300 bg-white px-3 py-1.5 text-xs font-black text-indigo-900 shadow-2xs focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                    >
                      {getRecentSaturdayOptions(8).map((opt) => (
                        <option key={opt.dateStr} value={opt.dateStr}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">Filter Tenaga Kerja:</span>
                    <select
                      value={boronganWorkerFilter}
                      onChange={(e) => setBoronganWorkerFilter(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-2xs focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                    >
                      <option value="ALL">Semua Tenaga Kerja Borongan</option>
                      {boronganWorkersList.map((emp) => (
                        <option key={emp.fullName} value={emp.fullName}>
                          {emp.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 text-emerald-800 px-2.5 py-1 font-bold border border-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Siklus Pembayaran: Seminggu Sekali Tiap Hari Sabtu</span>
                  </span>
                </div>
              </div>

              {/* 5 KARTU METRIK EKSEKUTIF BORONGAN SABTUAN */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
                {/* 1. Total Hasil Pcs Selesai */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-indigo-300 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Pcs Selesai</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                      <Package className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-xl font-black text-slate-900 tracking-tight font-mono">
                    {boronganSaturdayKpi.totalPcs.toLocaleString('id-ID')} Pcs
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-500 font-medium">
                    <span className="bg-slate-100 px-1.5 py-0.5 rounded font-bold text-slate-700">Output Sabtuan</span>
                    <span>dari {boronganSaturdayKpi.uniqueSpk} SPK Beres</span>
                  </div>
                </div>

                {/* 2. Tenaga Kerja Aktif */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-blue-300 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Penjahit & Cutting</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                      <Users className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-xl font-black text-slate-900 tracking-tight font-mono">
                    {boronganSaturdayKpi.activeWorkersCount} Orang
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] text-blue-700 font-medium">
                    <span className="bg-blue-100/70 px-1.5 py-0.5 rounded font-bold">Tenaga Borongan</span>
                    <span>Aktif Menyetor</span>
                  </div>
                </div>

                {/* 3. Total Upah Kotor Sabtuan */}
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 shadow-xs hover:border-amber-300 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Total Upah Kotor</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 border border-amber-200">
                      <Coins className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-xl font-black text-amber-800 tracking-tight font-mono">
                    {formatRupiah(boronganSaturdayKpi.totalGross)}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] text-amber-700 font-medium">
                    <span className="bg-amber-100 px-1.5 py-0.5 rounded font-bold">Piece-Rate</span>
                    <span>Tarif per model baju</span>
                  </div>
                </div>

                {/* 4. Pemotongan Kasbon Mingguan */}
                <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-4 shadow-xs hover:border-rose-300 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800">Potongan Kasbon</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-100 text-rose-700 border border-rose-200">
                      <AlertTriangle className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-xl font-black text-rose-700 tracking-tight font-mono">
                    -{formatRupiah(boronganSaturdayKpi.totalKasbon)}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] text-rose-700 font-medium">
                    <span className="bg-rose-100 px-1.5 py-0.5 rounded font-bold">Cicilan Kasbon</span>
                    <span>Dipotong Sabtuan</span>
                  </div>
                </div>

                {/* 5. Total Bersih Siap Ditransfer Hari Sabtu */}
                <div className="rounded-2xl border border-slate-900 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-4 shadow-md text-white hover:shadow-indigo-950/20 transition-all ring-1 ring-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">Siap Cair Sabtu</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      <Wallet className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-xl font-black text-white tracking-tight font-mono">
                    {formatRupiah(boronganSaturdayKpi.totalNet)}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-emerald-300 font-bold truncate">
                    <span className="bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/30">Grand Total Net</span>
                    <span className="text-slate-400 font-normal">Transfer Sabtu</span>
                  </div>
                </div>
              </div>

              {/* TABEL 1: REKAPITULASI UPAH SABTUAN KARYAWAN BORONGAN */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Scissors className="h-4 w-4 text-indigo-600" />
                      <span>Daftar Upah Sabtuan Karyawan Penjahit & Cutting ({formatSaturdayDisplay(selectedSaturdayDate)})</span>
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Upah dihitung murni berdasarkan hasil jumlah potong/jahit yang selesai dan tarif per pcs masing-masing model pakaian.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/90 text-slate-700 uppercase tracking-wider border-b border-slate-200 text-[11px] font-bold">
                      <tr>
                        <th className="p-3">Nama Tenaga Kerja</th>
                        <th className="p-3">Kategori / Spesialis</th>
                        <th className="p-3 text-center">SPK Dikerjakan</th>
                        <th className="p-3 text-center">Total Pcs Selesai</th>
                        <th className="p-3 text-right">Upah Pcs SPK</th>
                        <th className="p-3 text-right">Uang Makan Sabtuan</th>
                        <th className="p-3 text-right">Total Upah Kotor</th>
                        <th className="p-3 text-right">Potongan Kasbon</th>
                        <th className="p-3 text-right">Upah Bersih Diterima</th>
                        <th className="p-3 text-center">Status</th>
                        <th className="p-3 text-right">Slip Gaji Sabtuan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {boronganWorkersList.map((emp) => {
                        const summary = calculateWeeklyBoronganSummary(emp.fullName, selectedSaturdayDate, kasbonRequests, emp.id);
                        const hasRecords = summary.records.length > 0;
                        const isPaid = summary.isAllPaid;

                        return (
                          <tr key={emp.fullName} className="hover:bg-slate-50/60">
                            <td className="p-3">
                              <span className="font-bold text-slate-900 block">{emp.fullName}</span>
                              <span className="text-[11px] text-slate-400 font-mono">{emp.phone || '-'}</span>
                            </td>
                            <td className="p-3">
                              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 text-indigo-800 font-semibold px-2 py-0.5 border border-indigo-100 text-[11px]">
                                {emp.position || 'Cutting & Jahit'}
                              </span>
                            </td>
                            <td className="p-3 text-center font-bold text-slate-800">
                              {summary.totalSpkCount} SPK
                            </td>
                            <td className="p-3 text-center">
                              <span className="font-black text-slate-900 font-mono bg-slate-100 px-2 py-0.5 rounded">
                                {summary.totalPcs} Pcs
                              </span>
                            </td>
                            <td className="p-3 text-right font-mono text-slate-800 font-semibold">
                              {formatRupiah(summary.totalPieceRateWage)}
                            </td>
                            <td className="p-3 text-right">
                              <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[11px]">
                                +Rp 50.000
                              </span>
                            </td>
                            <td className="p-3 text-right font-mono text-purple-950 font-bold">
                              {formatRupiah(summary.totalGrossWage)}
                            </td>
                            <td className="p-3 text-right font-mono font-bold">
                              {summary.totalKasbonDeduction > 0 ? (
                                <span className="text-rose-600 font-black">-{formatRupiah(summary.totalKasbonDeduction)}</span>
                              ) : (
                                <span className="text-slate-400 font-normal">Rp 0</span>
                              )}
                            </td>
                            <td className="p-3 text-right font-mono font-black text-indigo-950 text-sm">
                              {formatRupiah(summary.netWage)}
                            </td>
                            <td className="p-3 text-center">
                              {isPaid ? (
                                <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  Lunas Transfer
                                </span>
                              ) : hasRecords ? (
                                <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                  Siap Cair Sabtu
                                </span>
                              ) : (
                                <span className="inline-block text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                                  Belum Ada Setoran
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPayslipEmp({
                                    id: emp.id,
                                    name: emp.fullName,
                                    role: emp.position || 'Penjahit & Meja Potong Borongan',
                                    division: emp.division || 'produksi',
                                    phone: emp.phone,
                                    address: emp.address,
                                    nik: emp.nik,
                                    bankName: emp.bankName,
                                    bankAccount: emp.bankAccount,
                                    bankHolder: emp.bankHolder || emp.fullName,
                                    contractDuration: emp.contractDuration || 'Tenaga Borongan Sabtuan',
                                    baseSalary: 0,
                                    salaryType: 'BORONGAN',
                                    isBorongan: true,
                                    saturdayPeriodDate: selectedSaturdayDate,
                                    workDays: summary.records.length > 0 ? 6 : 0,
                                    mealAllowancePerDay: 0,
                                    overtimeHours: 0,
                                    overtimePay: 0,
                                    cashbon: summary.totalKasbonDeduction,
                                    notes: `Upah Borongan Sabtuan Periode ${formatSaturdayDisplay(selectedSaturdayDate)}. Total: ${summary.totalPcs} Pcs dari ${summary.totalSpkCount} SPK. Jatah Uang Makan: Rp 50.000/minggu.`,
                                  });
                                }}
                                className="rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 px-3 py-1 font-bold text-[11px] hover:bg-indigo-100 transition-colors cursor-pointer inline-flex items-center gap-1"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                <span>Slip Sabtuan</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-slate-100/90 font-bold border-t-2 border-slate-300 text-slate-900">
                      <tr>
                        <td colSpan={2} className="p-3 text-slate-800 font-black">
                          TOTAL REKAPITULASI SABTUAN
                        </td>
                        <td className="p-3 text-center text-indigo-700 font-mono">
                          {boronganSaturdayKpi.uniqueSpk} SPK
                        </td>
                        <td className="p-3 text-center text-indigo-900 font-mono font-black">
                          {boronganSaturdayKpi.totalPcs.toLocaleString('id-ID')} Pcs
                        </td>
                        <td className="p-3 text-right font-mono text-slate-800 font-semibold">
                          {formatRupiah(boronganSaturdayKpi.totalPieceWage)}
                        </td>
                        <td className="p-3 text-right font-mono text-emerald-700 font-bold">
                          +{formatRupiah(boronganSaturdayKpi.totalMealAllowance)}
                        </td>
                        <td className="p-3 text-right font-mono text-purple-950 font-black">
                          {formatRupiah(boronganSaturdayKpi.totalGross)}
                        </td>
                        <td className="p-3 text-right font-mono text-rose-600 font-bold">
                          {boronganSaturdayKpi.totalKasbon > 0 ? `-${formatRupiah(boronganSaturdayKpi.totalKasbon)}` : 'Rp 0'}
                        </td>
                        <td className="p-3 text-right font-mono text-sm font-black text-indigo-950">
                          {formatRupiah(boronganSaturdayKpi.totalNet)}
                        </td>
                        <td colSpan={2} className="p-3 text-right">
                          <span className="text-[11px] text-slate-500 font-medium">
                            Periode: {formatSaturdayDisplay(selectedSaturdayDate)}
                          </span>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* TABEL 2: LOG RINCIAN SETORAN PCS JAHIT & CUTTING */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Package className="h-4 w-4 text-emerald-600" />
                      <span>Buku Log Rincian Pengerjaan Pcs Jahit & Meja Potong (Realtime)</span>
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Daftar bukti pengerjaan per nomor SPK, jenis pakaian, tarif upah satuan, dan kuantiti yang diserahkan penjahit.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingBoronganRecord(null);
                      setBoronganForm({
                        employeeName: boronganWorkerFilter !== 'ALL' ? boronganWorkerFilter : (boronganWorkersList[0]?.fullName || 'Pak Engkas'),
                        spkNumber: unifiedOrders[0]?.spkNumber || '',
                        customerName: unifiedOrders[0]?.customerName || '',
                        itemModel: unifiedOrders[0]?.itemModel || 'Kemeja PDH / PDL / Korsa Seragam',
                        workType: 'JAHIT',
                        workTypeLabel: 'Jahit Rakit Kemeja (Full)',
                        qtyPcs: unifiedOrders[0]?.totalQuantity || 10,
                        ratePerPcs: 15000,
                        notes: '',
                        workDate: new Date().toISOString().slice(0, 10),
                      });
                      setIsBoronganModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-2 shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>+ Catat Hasil Baru</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/90 text-slate-700 uppercase tracking-wider border-b border-slate-200 text-[11px] font-bold">
                      <tr>
                        <th className="p-3">Tanggal</th>
                        <th className="p-3">No. SPK & Pemesan</th>
                        <th className="p-3">Tenaga Kerja</th>
                        <th className="p-3">Model Pakaian & Pengerjaan</th>
                        <th className="p-3 text-center">Qty Selesai</th>
                        <th className="p-3 text-right">Tarif / Pcs</th>
                        <th className="p-3 text-right">Subtotal Upah</th>
                        <th className="p-3 text-center">Status</th>
                        <th className="p-3 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSaturdayRecords.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="p-8 text-center text-slate-400">
                            <Scissors className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                            <p className="font-bold text-sm text-slate-600">Belum ada catatan pengerjaan borongan untuk periode Sabtu ini.</p>
                            <p className="text-xs text-slate-400 mt-1">Klik tombol "+ Catat Hasil Jahit / Cutting" di atas untuk menambahkan hasil pengerjaan penjahit.</p>
                          </td>
                        </tr>
                      ) : (
                        filteredSaturdayRecords.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50/60">
                            <td className="p-3 font-mono text-slate-600 whitespace-nowrap">
                              {r.workDate}
                            </td>
                            <td className="p-3">
                              <span className="font-bold text-indigo-900 font-mono block">{r.spkNumber || 'Non-SPK'}</span>
                              <span className="text-[11px] text-slate-500">{r.customerName || '-'}</span>
                            </td>
                            <td className="p-3 font-bold text-slate-800">
                              {r.employeeName}
                            </td>
                            <td className="p-3">
                              <div className="font-semibold text-slate-900">{r.itemModel}</div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className={`inline-block text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                                  r.workType === 'CUTTING'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                                }`}>
                                  {r.workType === 'CUTTING' ? 'Meja Potong' : 'Jahit Pcs'}
                                </span>
                                {r.notes && (
                                  <span className="text-[10px] text-slate-400 italic truncate max-w-[200px]">
                                    ({r.notes})
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-3 text-center">
                              <span className="font-black text-slate-900 font-mono bg-slate-100 px-2 py-0.5 rounded">
                                {r.qtyPcs} Pcs
                              </span>
                            </td>
                            <td className="p-3 text-right font-mono text-slate-700">
                              {formatRupiah(r.ratePerPcs)}
                            </td>
                            <td className="p-3 text-right font-mono font-black text-indigo-950">
                              {formatRupiah(r.totalWage || (r.qtyPcs * r.ratePerPcs))}
                            </td>
                            <td className="p-3 text-center">
                              {r.isPaid ? (
                                <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  Lunas
                                </span>
                              ) : (
                                <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                  Pending
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBoronganRecord(r);
                                    setBoronganForm({
                                      employeeName: r.employeeName,
                                      spkNumber: r.spkNumber,
                                      customerName: r.customerName || '',
                                      itemModel: r.itemModel,
                                      workType: r.workType === 'CUTTING' ? 'CUTTING' : 'JAHIT',
                                      workTypeLabel: r.workTypeLabel || (r.workType === 'CUTTING' ? 'Potong Pola (Meja Cutting)' : 'Jahit Rakit Baju (Pcs)'),
                                      qtyPcs: r.qtyPcs,
                                      ratePerPcs: r.ratePerPcs,
                                      notes: r.notes || '',
                                      workDate: r.workDate,
                                    });
                                    setIsBoronganModalOpen(true);
                                  }}
                                  className="p-1 rounded-md text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                                  title="Edit Data Pengerjaan"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (confirm(`Hapus catatan pengerjaan ${r.itemModel} (${r.qtyPcs} pcs) untuk ${r.employeeName}?`)) {
                                      deleteBoronganWorkRecord(r.id);
                                      refreshBoronganRecords();
                                    }
                                  }}
                                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                  title="Hapus Catatan"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

          {/* TAB 8A: GERBANG AWAL MARKETING & SALES HUB */}
          {(['marketing_sales_hub', 'mkt_tracking_calendar', 'mkt_quotation', 'mkt_po_fix_order', 'mkt_buyer_brand', 'mkt_ar_pnl'].includes(activeTab)) && isAllowedTab && (
            <MarketingSalesHubView
              initialSubTab={
                activeTab === 'mkt_quotation'
                  ? 'quotation'
                  : activeTab === 'mkt_po_fix_order'
                    ? 'po_fix_order'
                    : activeTab === 'mkt_buyer_brand'
                      ? 'buyer_brand'
                      : activeTab === 'mkt_ar_pnl'
                        ? 'ar_pnl'
                        : 'tracking_calendar'
              }
              currentRole={currentRole}
              onJumpToPoTab={() => setActiveTab('mkt_po_fix_order')}
            />
          )}

          {/* TAB 8: MARKETING DASHBOARD */}
          {(activeTab === 'marketing' || activeTab === 'mkt_dashboard') && (
            activeTab === 'mkt_dashboard' ? (
              <MarketingDedicatedDashboard
                orders={unifiedOrders}
                onOpenNewOrder={() => setIsOrderModalOpen(true)}
                onViewSpk={(ord) => setSelectedSpkOrder(ord)}
                onViewInvoice={(ord) => setSelectedInvoiceOrder(ord)}
                onEditOrder={(ord) => setEditingOrder(ord)}
                onOpenRelayPipeline={() => setActiveTab('relay')}
                onOpenProductionTable={() => setActiveTab('production')}
                onOpenTracking={() => setActiveTab('mkt_tracking_calendar')}
                onOpenCalendar={() => setActiveTab('production_calendar')}
                onOpenContentCreator={() => setActiveTab('content_creator')}
                onNavigateTab={(tab) => setActiveTab(tab as any)}
              />
            ) : (
            <MarketingDashboard
              orders={unifiedOrders}
              transactions={transactions}
              currentRole={currentRole}
              currentEmployee={currentEmployee}
              onSelectOrder={(ord) => setSelectedSpkOrder(ord)}
              onNavigateToTab={(tab) => setActiveTab(tab as any)}
              onOpenPriceSimulator={() => setIsMarketingPriceSimulatorOpen(true)}
            />
            )
          )}

          {/* TAB 9: RESELLER DASHBOARD */}
          {activeTab === 'reseller' && <ResellerDashboard />}

          {/* TAB 10: HRD KPI & KEDISIPLINAN */}
          {activeTab === 'hrd_kpi' && (
            <HrdKpiDashboardView
              currentRole={currentRole}
              onLaunchPayslip={(empData: any) => setSelectedPayslipEmp(empData)}
              orders={unifiedOrders}
              transactions={transactions}
              recentAttendances={recentAttendances}
              overtimeRequests={overtimeRequests}
              kasbonRequests={kasbonRequests}
              reimburseRequests={reimburseRequests}
            />
          )}

          {/* TAB 11: KALENDER KERJA & HARI LIBUR */}
          {activeTab === 'employee_calendar' && (
            <EmployeeCalendarView currentRole={currentRole} />
          )}

          {/* TAB 12: CONTENT CREATOR STUDIO */}
          {activeTab === 'content_creator' && (
            <ContentCreatorStudioView currentRole={currentRole} />
          )}

          {/* TAB 13: KOTAK ADUAN, KRITIK & SARAN PERUSAHAAN */}
          {activeTab === 'feedback_center' && (
            <CompanyFeedbackView currentRole={currentRole} />
          )}

          {/* TAB: VISI MISI PERUSAHAAN (Bisa Diedit Owner/CEO) */}
          {activeTab === 'vision_mission' && (
            <CompanyVisionMissionView currentRole={currentRole} />
          )}

          {/* TAB: JADWAL MEETING & LIBUR PABRIK (Notif H-1) */}
          {activeTab === 'meeting_schedule' && (
            <MeetingScheduleNotificationView
              currentRole={currentRole}
            />
          )}

          {/* TAB: CABANG AL HIJAZ NASIONAL (Multi-Cabang Satu Pintu) */}
          {activeTab === 'armey_branches' && isAllowedTab && (
            <ArmeyBranchManagementView
              currentRole={currentRole}
              selectedBranchId={selectedBranchId}
              onSelectBranch={setSelectedBranchId}
            />
          )}

          {/* TAB: LOGBOOK & AKTIVITAS HARIAN DENGAN REVIEW CEO */}
          {activeTab === 'daily_activity' && (
            <DailyActivityLogbookView
              currentRole={currentRole}
              userName={currentEmployee?.fullName || (currentRole === 'owner' ? 'Ardiansyah Saputra, S.E (CEO)' : 'Staf AL HIJAZ')}
            />
          )}

          {/* TAB: LAPORAN LABA RUGI KOMPLIT PSAK + DOWNLOAD PDF */}
          {activeTab === 'finance_pnl' && isAllowedTab && (
            <ProfitAndLossStatementView
              currentRole={currentRole}
              transactions={transactions}
              orders={unifiedOrders}
            />
          )}

          {/* TAB: DATA KARYAWAN RESMI AL HIJAZ HRD */}
          {activeTab === 'hr_employees' && ['owner', 'admin'].includes(currentRole) && isAllowedTab && (
            <OfficialEmployeeDatabaseView 
              currentRole={currentRole} 
              onSelectEmployeeForLogin={handleSelectEmployee}
            />
          )}

          {/* TAB: HRD REKRUTMEN ATS, DATABASE KARYAWAN & KONTRAK */}
          {activeTab === 'hr_recruitment' && isAllowedTab && (
            <HrdCompleteSuiteView 
              currentRole={currentRole} 
              onSelectEmployeeForLogin={handleSelectEmployee}
            />
          )}

          {/* TAB: RIWAYAT ABSENSI, JAM MASUK & DENDA KETERLAMBATAN */}
          {activeTab === 'hr_attendance' && isAllowedTab && (
            <EmployeeAttendanceHistoryView
              onOpenAttendanceModal={() => setIsAttendanceModalOpen(true)}
              externalAttendances={recentAttendances}
              onLaunchPayslip={(empData: any) => setSelectedPayslipEmp(empData)}
              initialSelectedMonth={payrollSelectedMonth}
            />
          )}

          {/* TAB: ENTERPRISE WORKFLOWS (BOM, MESIN, CRM TENDER) */}
          {activeTab === 'enterprise_workflows' && isAllowedTab && (
            <EnterpriseAdvancedWorkflows currentRole={currentRole} />
          )}

          {/* TAB: RADAR GPS TIM LAPANGAN (LIVE STEALTH MONITORING OWNER & ADMIN) */}
          {activeTab === 'field_radar' && isAllowedTab && (
            <OwnerFieldRadarView currentRole={currentRole} />
          )}

          {/* TAB: RADAR CANVASSING & LAHAN BASAH (SALES & MARKETING HUNTER) */}
          {activeTab === 'marketing_canvassing' && isAllowedTab && (
            <MarketingCanvassingHunterView 
              currentRole={currentRole}
              onOpenOrderModal={() => setIsOrderModalOpen(true)}
              onOpenPriceSimulator={() => setIsMarketingPriceSimulatorOpen(true)}
            />
          )}

          {/* TAB: TABEL PRODUK & ESTIMASI HARGA JUAL MASTER ERP */}
          {activeTab === 'tabel_produk' && isAllowedTab && (
            <ProductCatalogTable 
              onSelectForOrder={() => setIsOrderModalOpen(true)}
            />
          )}
          </div>
        </main>
        <Footer className="pb-16 md:pb-0" />
        </div>
      </div>

      {/* ALL INTERACTIVE MODALS */}
      <OrderFormModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        onSaveOrder={handleSaveNewOrder}
        existingOrderCount={unifiedOrders.length}
        existingOrders={unifiedOrders}
        onDownloadInvoice={(ord) => setSelectedInvoiceOrder(ord)}
        onDownloadSpk={(ord) => setSelectedSpkOrder(ord)}
        currentRole={currentRole}
        currentEmployee={currentEmployee}
      />

      {/* MASTER DATA PRODUK & BIAYA HPP (OWNER ONLY RBAC) */}
      <MasterDataManagementModal
        isOpen={isMasterDataModalOpen}
        onClose={() => setIsMasterDataModalOpen(false)}
        currentRole={currentRole}
      />

      <AttendanceModal
        isOpen={isAttendanceModalOpen}
        onClose={() => setIsAttendanceModalOpen(false)}
        onSuccess={handleAttendanceSuccess}
        currentRole={currentRole}
        currentEmployeeId={currentEmployee?.id}
      />

      <ReceiptOCRModal
        isOpen={isReceiptOcrModalOpen}
        onClose={() => {
          setIsReceiptOcrModalOpen(false);
          setOcrPrefillOrder(null);
        }}
        onAddTransaction={handleAddExpense}
        orders={unifiedOrders}
        prefillOrderId={ocrPrefillOrder?.orderId}
        prefillSpkNumber={ocrPrefillOrder?.spkNumber}
        operatorRole={currentRole}
        operatorName={currentEmployee?.fullName || (currentRole === 'purchasing' ? 'Faisal Akbar (Purchasing)' : 'Admin')}
      />

      <PayslipModal
        isOpen={!!selectedPayslipEmp}
        onClose={() => setSelectedPayslipEmp(null)}
        employee={selectedPayslipEmp}
        onMarkAsPaid={handleMarkPayrollPaid}
        periodMonth={payrollSelectedMonth}
        kasbonRequests={kasbonRequests}
      />

      {/* MODAL CATAT / EDIT SETORAN JAHIT & CUTTING BORONGAN */}
      {isBoronganModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-indigo-300 border border-white/10">
                  <Scissors className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight">
                    {editingBoronganRecord ? 'Edit Setoran Pcs Borongan' : 'Catat Setoran Jahit & Meja Potong'}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Sistem upah piece-rate sabtuan AL HIJAZ GARMENT
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsBoronganModalOpen(false);
                  setEditingBoronganRecord(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!boronganForm.employeeName.trim()) {
                  alert('Harap pilih atau isi nama tenaga kerja borongan.');
                  return;
                }
                if (boronganForm.qtyPcs <= 0) {
                  alert('Jumlah pcs yang dibereskan harus lebih dari 0.');
                  return;
                }
                if (boronganForm.ratePerPcs <= 0) {
                  alert('Tarif upah per pcs harus lebih dari Rp 0.');
                  return;
                }

                const saturdayPeriod = getSaturdayOfWeek(new Date(boronganForm.workDate || new Date()));
                const matchedWorker = boronganWorkersList.find(e => e.fullName === boronganForm.employeeName);

                saveBoronganWorkRecord({
                  id: editingBoronganRecord?.id || `bor-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                  employeeId: editingBoronganRecord?.employeeId || matchedWorker?.id || 'ARM-EMP-892177',
                  employeeName: boronganForm.employeeName.trim(),
                  spkNumber: boronganForm.spkNumber.trim() || 'Non-SPK',
                  customerName: boronganForm.customerName.trim() || '-',
                  itemModel: boronganForm.itemModel.trim(),
                  workType: boronganForm.workType,
                  workTypeLabel: boronganForm.workType === 'CUTTING' ? 'Potong Pola (Meja Cutting)' : 'Jahit Rakit Baju (Pcs)',
                  qtyPcs: Number(boronganForm.qtyPcs),
                  ratePerPcs: Number(boronganForm.ratePerPcs),
                  totalWage: Number(boronganForm.qtyPcs) * Number(boronganForm.ratePerPcs),
                  saturdayPeriodDate: saturdayPeriod,
                  workDate: boronganForm.workDate,
                  isPaid: editingBoronganRecord?.isPaid || false,
                  notes: boronganForm.notes.trim(),
                  createdAt: editingBoronganRecord?.createdAt || Date.now(),
                });

                refreshBoronganRecords();
                setIsBoronganModalOpen(false);
                setEditingBoronganRecord(null);
              }}
              className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
            >
              {/* 1. Pilih Tenaga Kerja & Tanggal Kerja */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tenaga Kerja Borongan *
                  </label>
                  <select
                    value={boronganForm.employeeName}
                    onChange={(e) => setBoronganForm({ ...boronganForm, employeeName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                  >
                    {boronganWorkersList.map((emp) => (
                      <option key={emp.fullName} value={emp.fullName}>
                        {emp.fullName} ({emp.position || 'Penjahit'})
                      </option>
                    ))}
                    <option value="Pak Engkas">Pak Engkas (Cutting & Jahit)</option>
                    <option value="Tukang Jahit Lepas 1">Tukang Jahit Lepas 1</option>
                    <option value="Tukang Jahit Lepas 2">Tukang Jahit Lepas 2</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tanggal Pengerjaan / Setor *
                  </label>
                  <input
                    type="date"
                    value={boronganForm.workDate}
                    onChange={(e) => setBoronganForm({ ...boronganForm, workDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                    required
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Masuk ke slip Sabtu: {formatSaturdayDisplay(getSaturdayOfWeek(new Date(boronganForm.workDate || new Date())))}
                  </p>
                </div>
              </div>

              {/* 2. Rujukan SPK & Pemesan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pilih Rujukan SPK (Otomatis Sync)
                  </label>
                  <select
                    value={boronganForm.spkNumber}
                    onChange={(e) => {
                      const spk = e.target.value;
                      const matchedOrder = unifiedOrders.find((o) => o.spkNumber === spk);
                      if (matchedOrder) {
                        setBoronganForm((prev) => ({
                          ...prev,
                          spkNumber: spk,
                          customerName: matchedOrder.customerName || '',
                          itemModel: matchedOrder.itemModel || prev.itemModel,
                          qtyPcs: matchedOrder.totalQuantity || prev.qtyPcs,
                        }));
                      } else {
                        setBoronganForm((prev) => ({ ...prev, spkNumber: spk }));
                      }
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- Non-SPK / Jahitan Lepas --</option>
                    {unifiedOrders.map((o) => (
                      <option key={o.id} value={o.spkNumber}>
                        {o.spkNumber} - {o.customerName} ({o.itemModel})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Pemesan / Pelanggan
                  </label>
                  <input
                    type="text"
                    value={boronganForm.customerName}
                    onChange={(e) => setBoronganForm({ ...boronganForm, customerName: e.target.value })}
                    placeholder="Contoh: PT Telkom / HIMA ITB"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* 3. Jenis Pengerjaan (Jahit vs Meja Potong) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Jenis Pengerjaan *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const currentPreset = MODEL_PIECE_RATE_PRESETS.find(p => p.modelName === boronganForm.itemModel);
                      setBoronganForm({
                        ...boronganForm,
                        workType: 'JAHIT',
                        ratePerPcs: currentPreset?.suggestedSewingRate || boronganForm.ratePerPcs
                      });
                    }}
                    className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      boronganForm.workType === 'JAHIT'
                        ? 'bg-indigo-50 text-indigo-900 border-indigo-400 shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Scissors className="h-4 w-4 text-indigo-600" />
                    <span>Jahit Rakit Baju (Pcs)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const currentPreset = MODEL_PIECE_RATE_PRESETS.find(p => p.modelName === boronganForm.itemModel);
                      setBoronganForm({
                        ...boronganForm,
                        workType: 'CUTTING',
                        ratePerPcs: currentPreset?.suggestedCuttingRate || 3500
                      });
                    }}
                    className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      boronganForm.workType === 'CUTTING'
                        ? 'bg-amber-50 text-amber-900 border-amber-400 shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Layers className="h-4 w-4 text-amber-600" />
                    <span>Potong Pola (Meja Cutting)</span>
                  </button>
                </div>
              </div>

              {/* 4. Model Pakaian (Preset & Custom Rate) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Model Pakaian & Acuan Tarif Standar *
                </label>
                <select
                  value={boronganForm.itemModel}
                  onChange={(e) => {
                    const selectedName = e.target.value;
                    const preset = MODEL_PIECE_RATE_PRESETS.find((p) => p.modelName === selectedName);
                    if (preset) {
                      const newRate = boronganForm.workType === 'CUTTING' ? preset.suggestedCuttingRate : preset.suggestedSewingRate;
                      setBoronganForm({
                        ...boronganForm,
                        itemModel: selectedName,
                        ratePerPcs: newRate,
                      });
                    } else {
                      setBoronganForm({ ...boronganForm, itemModel: selectedName });
                    }
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                >
                  {MODEL_PIECE_RATE_PRESETS.map((preset) => (
                    <option key={preset.modelName} value={preset.modelName}>
                      {preset.modelName} (Std Jahit: {formatRupiah(preset.suggestedSewingRate)} | Std Potong: {formatRupiah(preset.suggestedCuttingRate)})
                    </option>
                  ))}
                  <option value="Model Pakaian Khusus / Custom">-- Model Lainnya / Custom Khusus --</option>
                </select>
              </div>

              {/* 5. Qty Pcs & Tarif Upah Per Pcs (Bisa Ditentukan Bebas Sendiri) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jumlah Hasil Jadi (Pcs) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={boronganForm.qtyPcs}
                    onChange={(e) => setBoronganForm({ ...boronganForm, qtyPcs: Math.max(1, parseInt(e.target.value) || 1) })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-mono font-black text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Total pieces pakaian yang disetorkan</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tarif Upah per Pcs (Rp) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">Rp</span>
                    <input
                      type="number"
                      step="500"
                      min="500"
                      value={boronganForm.ratePerPcs}
                      onChange={(e) => setBoronganForm({ ...boronganForm, ratePerPcs: Math.max(0, parseInt(e.target.value) || 0) })}
                      className="w-full rounded-xl border border-indigo-300 bg-indigo-50/40 pl-9 pr-3 py-2 text-sm font-mono font-black text-indigo-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Tarif fleksibel, bisa disesuaikan per tingkat kesulitan</p>
                </div>
              </div>

              {/* 6. Kotak Kalkulasi Realtime Subtotal Upah */}
              <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    Subtotal Upah Borongan:
                  </span>
                  <div className="text-xs text-emerald-700">
                    {boronganForm.qtyPcs} Pcs x {formatRupiah(boronganForm.ratePerPcs)}
                  </div>
                </div>
                <div className="text-xl font-mono font-black text-emerald-900">
                  {formatRupiah(boronganForm.qtyPcs * boronganForm.ratePerPcs)}
                </div>
              </div>

              {/* 7. Catatan / Spesifikasi Jahitan */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={boronganForm.notes}
                  onChange={(e) => setBoronganForm({ ...boronganForm, notes: e.target.value })}
                  placeholder="Misal: Tambah saku bobok 2, kancing 6 biji, belahan samping"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-2xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Modal Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsBoronganModalOpen(false);
                    setEditingBoronganRecord(null);
                  }}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-xs font-black text-white shadow-sm transition-all cursor-pointer active:scale-95"
                >
                  {editingBoronganRecord ? 'Perbarui Setoran' : 'Simpan Setoran Borongan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL INVOICE RESMI (HANYA UNTUK OWNER, FINANCE, MARKETING) */}
      <QuotationPrintModal
        isOpen={!!selectedInvoiceOrder}
        onClose={() => setSelectedInvoiceOrder(null)}
        order={selectedInvoiceOrder}
        onEditOrder={(ord) => setEditingOrder(ord)}
      />

      {/* MODAL SPK KHUSUS WORKSHOP (BISA DIAKSES SEMUA TERMASUK PRODUKSI, PURCHASING, SHIPPING) */}
      <SpkPrintModal
        isOpen={!!selectedSpkOrder}
        onClose={() => setSelectedSpkOrder(null)}
        order={selectedSpkOrder}
        onEditOrder={(ord) => setEditingOrder(ord)}
      />

      {/* MODAL EDIT PESANAN & INVOICE MULTI-PRODUK (OWNER / ADMIN) */}
      <OrderEditModal
        isOpen={!!editingOrder}
        onClose={() => setEditingOrder(null)}
        order={editingOrder}
        onSave={handleUpdateOrder}
        onDelete={handleDeleteOrder}
      />

      {/* FLOATING LIVE CHAT ANTAR-DIVISI DENGAN RUJUKAN NOMOR SPK */}
      <InterDepartmentChatDrawer
        currentRole={currentRole}
        userName={currentEmployee?.fullName}
        orders={unifiedOrders}
      />

      {/* NOTIFIKASI MOBILE: ORDER BARU & CHAT ANTAR-DIVISI */}
      <MobileNotificationCenter />

      {/* MODAL OPEN SEDEKAH HARIAN & PANTI ASUHAN */}
      <CharityDonationModal
        isOpen={isSedekahModalOpen}
        onClose={() => setIsSedekahModalOpen(false)}
        currentRole={currentRole}
      />

      {/* MODAL AI FABRIC YIELD CALCULATOR */}
      <FabricYieldCalculatorModal
        isOpen={isFabricCalcModalOpen}
        onClose={() => setIsFabricCalcModalOpen(false)}
      />

      {/* MODAL CETAK LABEL PENGIRIMAN THERMAL (10x15 CM) */}
      {selectedShippingOrder && ['owner', 'admin', 'purchasing', 'shipping'].includes(currentRole) && (
        <ShippingLabelModal
          isOpen={!!selectedShippingOrder}
          onClose={() => setSelectedShippingOrder(null)}
          order={selectedShippingOrder}
          allOrders={unifiedOrders}
          onSelectOrder={(ord) => setSelectedShippingOrder(ord)}
          onSaveShippingInfo={(orderId, courier, trackingNum, address) => {
            handleUpdateOrder({
              ...selectedShippingOrder,
              shippingCourier: courier as any,
              shippingTrackingNumber: trackingNum,
              customerAddress: address,
            });
          }}
        />
      )}

      {/* MODAL SURAT JALAN EKSPEDISI RESMI (A4 PRINTABLE) */}
      <SuratJalanModal
        isOpen={isSuratJalanModalOpen}
        onClose={() => {
          setIsSuratJalanModalOpen(false);
          setSelectedSuratJalanOrder(null);
        }}
        order={selectedSuratJalanOrder}
        allOrders={unifiedOrders}
      />

      {/* MODAL KONFIGURASI WHATSAPP GATEWAY API */}
      <WhatsAppGatewaySettingsModal
        isOpen={isWhatsAppGatewayModalOpen}
        onClose={() => setIsWhatsAppGatewayModalOpen(false)}
      />

      {/* MODAL KALKULATOR HPP & MARGIN SERTA KOMISI MARKETING */}
      {isHppModalOpen && (
        <HppPricingCalculatorModal
          isOpen={isHppModalOpen}
          onClose={() => setIsHppModalOpen(false)}
          currentRole={currentRole}
          orders={unifiedOrders as any}
        />
      )}

      {/* MODAL SIMULATOR PENENTUAN HARGA JUAL MARKETING & SENSOR HPP */}
      {isMarketingPriceSimulatorOpen && (
        <MarketingPriceSimulatorModal
          isOpen={isMarketingPriceSimulatorOpen}
          onClose={() => setIsMarketingPriceSimulatorOpen(false)}
          currentRole={currentRole}
          onApplyToNewOrder={(_data) => {
            setIsMarketingPriceSimulatorOpen(false);
            setIsOrderModalOpen(true);
          }}
        />
      )}

      {/* MODAL MASTER KATALOG PRODUK & BAHAN BAKU */}
      {isCatalogManagerModalOpen && (
        <CatalogManagerModal
          isOpen={isCatalogManagerModalOpen}
          onClose={() => setIsCatalogManagerModalOpen(false)}
          initialTab="fabrics"
          userRole={currentRole}
        />
      )}

      {/* MODAL PANDUAN PASANG APLIKASI MOBILE (PWA) ANDROID & IPHONE */}
      <PwaInstallModal
        isOpen={isPwaModalOpen}
        onClose={() => setIsPwaModalOpen(false)}
      />

      {/* FLOATING SMART BANNER KHUSUS PENGGUNA IPHONE / IOS */}
      <IosInstallBanner onOpenModal={() => setIsPwaModalOpen(true)} />

      {/* MODAL SCANNER QR CODE SHOP-FLOOR (KAMERA HP OPERATOR) */}
      <ShopFloorQrScannerModal
        isOpen={isBarcodeModalOpen}
        onClose={() => setIsBarcodeModalOpen(false)}
        orders={unifiedOrders}
        onAdvanceOrderStage={async (orderId, nextStage, notice) => {
          await handleAdvanceRelay(orderId, nextStage, notice);
        }}
        onOpenOrderSpk={(ord) => setSelectedSpkOrder(ord)}
        currentRole={currentRole}
      />

      {/* MOBILE BOTTOM NAVIGATION BAR (KHUSUS HP / SMARTPHONE) */}
      <nav className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-2 py-1.5 flex items-center justify-around shadow-lg select-none print:hidden">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-colors cursor-pointer ${
            activeTab === 'dashboard' ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
          <span className="text-[10px]">Ringkasan</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('relay')}
          className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-colors relative cursor-pointer ${
            activeTab === 'relay' ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <GitMerge className="h-4 w-4" />
          <span className="text-[10px]">Estafet</span>
          {currentRolePendingTasks > 0 && (
            <span className="absolute top-0 right-1 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
          )}
        </button>

        {/* SHOP-FLOOR QR SCANNER TOMBOL KHUSUS HP */}
        <button
          type="button"
          onClick={() => {
            setBarcodeTargetOrderId(undefined);
            setIsBarcodeModalOpen(true);
          }}
          className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer active:scale-95"
          title="Scan QR SPK Shop-Floor (Kamera HP Operator)"
        >
          <Scan className="h-4 w-4 text-indigo-600" />
          <span className="text-[10px] font-bold text-indigo-700">Scan SPK</span>
        </button>

        <button
          type="button"
          onClick={() => setIsAttendanceModalOpen(true)}
          className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer active:scale-95"
          title="Absen Vermuk (Verifikasi Muka & GPS Karyawan Seluruh Divisi)"
        >
          <Camera className="h-4 w-4 text-emerald-600" />
          <span className="text-[10px] font-bold text-emerald-700">Absen</span>
        </button>

        {['owner', 'admin', 'purchasing', 'shipping'].includes(currentRole) && (
          <button
            type="button"
            onClick={() => {
              if (unifiedOrders.length > 0) setSelectedShippingOrder(unifiedOrders[0]);
            }}
            className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <Truck className="h-4 w-4" />
            <span className="text-[10px]">Resi</span>
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsMobileSidebarOpen(true);
          }}
          className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <Menu className="h-4 w-4" />
          <span className="text-[10px]">Menu</span>
        </button>
      </nav>
    </div>
  );
}
