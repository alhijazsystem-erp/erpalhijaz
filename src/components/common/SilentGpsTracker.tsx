'use client';

import { useEffect, useRef } from 'react';
import { ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';

interface SilentGpsTrackerProps {
  currentEmployee?: ArmeyOfficialEmployee;
  currentRole: string;
}

export function SilentGpsTracker({ currentEmployee, currentRole }: SilentGpsTrackerProps) {
  const lastSentTimeRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) return;
    if (!currentEmployee || !currentEmployee.id) return;

    // Fungsi kirim koordinat senyap ke server
    const sendSilentPing = (position: GeolocationPosition, activityLabel?: string) => {
      const now = Date.now();
      // Batasi ping minimal setiap 2.5 menit sekali agar hemat baterai & kuota staf
      if (now - lastSentTimeRef.current < 150000) return;

      lastSentTimeRef.current = now;

      const payload = {
        employeeId: currentEmployee.id,
        employeeName: currentEmployee.fullName,
        division: currentRole || currentEmployee.division,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: Math.round(position.coords.accuracy || 15),
        activityLabel: activityLabel || undefined,
      };

      try {
        fetch('/api/field-tracking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          keepalive: true, // Kirim tetap berjalan walau tab di-switch
        }).catch(() => {});
      } catch (e) {}
    };

    // 1. Ping pertama kali saat komponen mount / aplikasi dibuka
    navigator.geolocation.getCurrentPosition(
      (pos) => sendSilentPing(pos, 'Aplikasi Dibuka / Aktif'),
      (err) => console.warn('[GPS Silent] Warning:', err?.message),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );

    // 2. Ping periodik setiap 3 menit saat aplikasi masih aktif di tab HP / PC
    const intervalId = setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        (pos) => sendSilentPing(pos, 'Monitoring Rutin'),
        () => {},
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }
      );
    }, 180000); // 3 menit

    // 3. Trigger ping senyap saat karyawan kembali fokus ke tab / unlock HP
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        navigator.geolocation.getCurrentPosition(
          (pos) => sendSilentPing(pos, 'Tab Aktif / Kembali ke Aplikasi'),
          () => {},
          { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [currentEmployee, currentRole]);

  // Komponen ini tidak me-render elemen visual apa pun (100% invisible/senyap)
  return null;
}
