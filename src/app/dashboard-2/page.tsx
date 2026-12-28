'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar, ActiveTab } from '@/components/layout/Sidebar';
import { Footer } from '@/components/layout/Footer';
import { Dashboard2Content } from '@/components/dashboard2/Dashboard2Content';
import { MockOrder } from '@/lib/mockData';
import {
  Dashboard2Employee,
  Dashboard2InventoryItem,
  Dashboard2Transaction,
} from '@/lib/dashboard2Data';
import {
  ArmeyOfficialEmployee,
  getCurrentLoggedInEmployee,
  INITIAL_OFFICIAL_EMPLOYEES,
} from '@/lib/officialEmployeesData';
import { UserRole } from '@/lib/types';

const InterDepartmentChatDrawer = dynamic(
  () =>
    import('@/components/chat/InterDepartmentChatDrawer').then(
      (m) => m.InterDepartmentChatDrawer
    ),
  { ssr: false }
);

export default function Dashboard2Page() {
  const router = useRouter();
  const [currentRole, setCurrentRole] = useState<UserRole>('owner');
  const [currentEmployee, setCurrentEmployee] = useState<ArmeyOfficialEmployee>(
    INITIAL_OFFICIAL_EMPLOYEES[0]
  );
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const [orders, setOrders] = useState<MockOrder[]>([]);
  const [transactions, setTransactions] = useState<Dashboard2Transaction[]>([]);
  const [inventory, setInventory] = useState<Dashboard2InventoryItem[]>([]);
  const [employees, setEmployees] = useState<Dashboard2Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const logged = getCurrentLoggedInEmployee();
    if (logged) {
      setCurrentEmployee(logged);
      setCurrentRole(logged.division || 'owner');
    }
    const savedCollapsed =
      typeof window !== 'undefined'
        ? localStorage.getItem('armey_sidebar_collapsed') === 'true'
        : false;
    setIsSidebarCollapsed(savedCollapsed);
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const ts = Date.now();
      const [ordersRes, txRes, invRes, empRes] = await Promise.all([
        fetch(`/api/orders?t=${ts}`, { cache: 'no-store' }).catch(() => null),
        fetch(`/api/transactions?t=${ts}`, { cache: 'no-store' }).catch(() => null),
        fetch(`/api/inventory?t=${ts}`, { cache: 'no-store' }).catch(() => null),
        fetch(`/api/employees?t=${ts}`, { cache: 'no-store' }).catch(() => null),
      ]);

      if (ordersRes?.ok) {
        const json = await ordersRes.json();
        const list = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.orders)
            ? json.orders
            : [];
        setOrders(list);
      }

      if (txRes?.ok) {
        const json = await txRes.json();
        const list = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.transactions)
            ? json.transactions
            : [];
        setTransactions(list);
      }

      if (invRes?.ok) {
        const json = await invRes.json();
        const list = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.inventory)
            ? json.inventory
            : [];
        setInventory(list);
      }

      if (empRes?.ok) {
        const json = await empRes.json();
        const list = Array.isArray(json?.officialEmployees)
          ? json.officialEmployees
          : Array.isArray(json?.data)
            ? json.data
            : Array.isArray(json?.employees)
              ? json.employees
              : [];
        setEmployees(list);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_sidebar_collapsed', String(next));
      }
      return next;
    });
  };

  const handleTabChange = (tab: ActiveTab) => {
    // Kembalikan ke route utama ERP untuk tab lain tanpa menyentuh halaman Dashboard lama
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('armey_pending_tab', tab);
    }
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900 flex flex-col font-sans">
      <Navbar
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        currentEmployee={currentEmployee}
        onSelectEmployee={(emp) => {
          setCurrentEmployee(emp);
          setCurrentRole(emp.division || 'owner');
        }}
        onOpenNewOrder={() => router.push('/order/new')}
        onOpenBarcodeScanner={() => router.push('/')}
        onOpenAttendance={() => router.push('/')}
        onToggleSidebar={handleToggleSidebar}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleMobileMenu={() => setIsMobileSidebarOpen((prev) => !prev)}
        realtimeStatus="connected"
        isManualSyncing={isLoading}
        onFastSync={loadData}
        orders={orders}
        onNavigateToTab={() => router.push('/')}
      />

      <div className="flex flex-1 min-w-0 items-start">
        <Sidebar
          activeTab="dashboard"
          onTabChange={handleTabChange}
          currentRole={currentRole}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebar}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        {/* Padding bawah ekstra agar widget mengambang Chat Tim tidak menutupi grafik atau tabel */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-36 md:pb-28 transition-all duration-300 overflow-x-hidden">
          <Dashboard2Content
            orders={orders}
            transactions={transactions}
            inventory={inventory}
            employees={employees}
            isLoading={isLoading}
            onRefresh={loadData}
          />
          <Footer className="mt-10 rounded-xl border border-slate-200/80" />
        </main>
      </div>

      {/* Widget mengambang Chat Tim bawaan tetap utuh */}
      <InterDepartmentChatDrawer
        currentRole={currentRole}
        userName={currentEmployee?.fullName}
        orders={orders}
      />
    </div>
  );
}
