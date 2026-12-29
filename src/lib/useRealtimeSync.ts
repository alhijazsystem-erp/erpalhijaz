// src/lib/useRealtimeSync.ts
// Hook Real-Time Synchronization Berbasis Server-Sent Events (SSE) & Mobile Wakeup Engine
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

export type RealtimeSyncStatus = 'connected' | 'connecting' | 'disconnected';

interface UseRealtimeSyncOptions {
  onSyncTrigger: (isInitialOrFull: boolean) => void | Promise<void>;
  enabled?: boolean;
}

export function useRealtimeSync({ onSyncTrigger, enabled = true }: UseRealtimeSyncOptions) {
  const [status, setStatus] = useState<RealtimeSyncStatus>('connecting');
  const [lastSyncTime, setLastSyncTime] = useState<number>(Date.now());
  const [isManualSyncing, setIsManualSyncing] = useState<boolean>(false);

  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastKnownVersionRef = useRef<number>(0);
  const onSyncTriggerRef = useRef(onSyncTrigger);

  useEffect(() => {
    onSyncTriggerRef.current = onSyncTrigger;
  }, [onSyncTrigger]);

  const triggerSync = useCallback(
    (isFull: boolean = false) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(async () => {
        try {
          await onSyncTriggerRef.current(isFull);
          setLastSyncTime(Date.now());
        } catch (err) {
          console.warn('[RealtimeSync] Gagal trigger sync:', err);
        }
      }, isFull ? 50 : 800);
    },
    []
  );

  const connectSSE = useCallback(() => {
    if (!enabled || typeof window === 'undefined') return;

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    setStatus('connecting');

    try {
      const es = new EventSource('/api/realtime');
      eventSourceRef.current = es;

      es.onopen = () => {
        setStatus('connected');
        setLastSyncTime(Date.now());
      };

      es.onmessage = (event) => {
        try {
          if (!event.data) return;
          const data = JSON.parse(event.data);

          if (data.type === 'DB_MUTATED' || data.type === 'inventory_updated' || data.type === 'orders_updated' || data.type === 'transactions_updated') {
            const ver = Number(data.version || Date.now());
            if (ver !== lastKnownVersionRef.current) {
              lastKnownVersionRef.current = ver;
              triggerSync(data.type === 'inventory_updated' || data.type === 'DB_MUTATED');
            }
            if (data.type === 'inventory_updated' && typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('armey_inventory_updated'));
            }
          } else if (data.type === 'CONNECTED') {
            setStatus('connected');
          }
        } catch (e) {}
      };

      es.onerror = () => {
        setStatus('disconnected');
        es.close();
        eventSourceRef.current = null;

        // Auto-reconnect cerdas dalam 3 detik
        if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = setTimeout(() => {
          connectSSE();
        }, 3000);
      };
    } catch (err) {
      setStatus('disconnected');
    }
  }, [enabled, triggerSync]);

  const forceFastSync = useCallback(async () => {
    setIsManualSyncing(true);
    try {
      if (!eventSourceRef.current || eventSourceRef.current.readyState === EventSource.CLOSED) {
        connectSSE();
      }
      await triggerSync(true);
    } finally {
      setTimeout(() => setIsManualSyncing(false), 600);
    }
  }, [connectSSE, triggerSync]);

  useEffect(() => {
    if (!enabled) return;

    connectSSE();

    // 1. MOBILE WAKE-UP TRIGGER (iOS & Android):
    // Begitu layar HP menyala atau aplikasi dibuka dari background,
    // langsung tarik data terbaru dan pastikan SSE tersambung!
    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        triggerSync(true);
        if (!eventSourceRef.current || eventSourceRef.current.readyState === EventSource.CLOSED) {
          connectSSE();
        }
      }
    };

    const handleWindowFocus = () => {
      triggerSync(false);
      if (!eventSourceRef.current || eventSourceRef.current.readyState === EventSource.CLOSED) {
        connectSSE();
      }
    };

    const handleOnline = () => {
      setStatus('connecting');
      triggerSync(true);
      connectSSE();
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('pageshow', handleWindowFocus);
    window.addEventListener('online', handleOnline);

    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('pageshow', handleWindowFocus);
      window.removeEventListener('online', handleOnline);
    };
  }, [enabled, connectSSE, triggerSync]);

  return {
    status,
    lastSyncTime,
    isManualSyncing,
    forceFastSync,
  };
}
