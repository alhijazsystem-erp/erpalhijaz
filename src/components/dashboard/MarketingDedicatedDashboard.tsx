'use client';

import React from 'react';
import { LayoutDashboard } from 'lucide-react';
import { MockOrder } from '@/lib/mockData';

export type MarketingPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
export type MarketingMainView = 'OVERVIEW' | 'WEB_TRAFFIC';

interface MarketingDedicatedDashboardProps {
  orders: MockOrder[];
  onOpenNewOrder: () => void;
  onViewSpk: (order: MockOrder) => void;
  onViewInvoice?: (order: MockOrder) => void;
  onEditOrder?: (order: MockOrder) => void;
  onOpenRelayPipeline?: () => void;
  onOpenProductionTable?: () => void;
  onOpenTracking?: () => void;
  onOpenCalendar?: () => void;
  onOpenContentCreator?: () => void;
}

export const MarketingDedicatedDashboard: React.FC<MarketingDedicatedDashboardProps> = () => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-10 min-h-[420px] flex flex-col items-center justify-center text-center">
      <div className="w-12 h-12 rounded-2xl bg-[#2A1810]/10 text-[#2A1810] flex items-center justify-center mb-3">
        <LayoutDashboard className="h-6 w-6" />
      </div>
      <h2 className="text-base font-bold text-slate-900">Dashboard Marketing</h2>
      <p className="text-xs text-slate-500 mt-1 max-w-md">
        Halaman Dashboard Marketing sementara dikosongkan dan siap untuk di-layout ulang sesuai kebutuhan tim Sales &amp; Marketing Al Hijaz.
      </p>
    </div>
  );
};
