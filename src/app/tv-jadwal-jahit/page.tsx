'use client';

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { initialOrders, MockOrder } from '@/lib/mockData';
import { useRealtimeSync } from '@/lib/useRealtimeSync';

const ProductionScheduleKanban = dynamic(
  () => import('@/components/production/ProductionScheduleKanban').then(m => m.ProductionScheduleKanban),
  { ssr: false }
);

export default function TvJadwalJahitPage() {
  const [orders, setOrders] = useState<MockOrder[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_client_submitted_orders');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return initialOrders;
  });

  const fetchOrders = useCallback(async () => {
    if (typeof fetch === 'undefined') return;
    try {
      const res = await fetch(`/api/orders?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setOrders(json.data);
          try {
            localStorage.setItem('armey_client_submitted_orders', JSON.stringify(json.data));
          } catch {}
        }
      }
    } catch {
      try {
        const stored = localStorage.getItem('armey_client_submitted_orders');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) setOrders(parsed);
        }
      } catch {}
    }
  }, []);

  // Polling data berkala setiap 20 detik untuk TV Workshop
  useEffect(() => {
    void fetchOrders();
    const interval = setInterval(() => {
      void fetchOrders();
    }, 20000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  // Realtime Sync Hook
  useRealtimeSync({
    enabled: true,
    onSyncTrigger: () => {
      void fetchOrders();
    },
  });

  const handleUpdateOrder = useCallback((updated: MockOrder) => {
    setOrders(prev => {
      const next = prev.map(o => (o.id === updated.id || (o.spkNumber && o.spkNumber === updated.spkNumber)) ? { ...o, ...updated } : o);
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_client_submitted_orders', JSON.stringify(next));
        window.dispatchEvent(new Event('storage'));
      }
      return next;
    });

    if (typeof fetch !== 'undefined') {
      fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      }).catch(() => {});
    }
  }, []);

  return (
    <main className="w-screen h-screen overflow-hidden bg-slate-950">
      <ProductionScheduleKanban
        orders={orders}
        onUpdateOrder={handleUpdateOrder}
        initialTvMode={true}
        isStandaloneTv={true}
      />
    </main>
  );
}
