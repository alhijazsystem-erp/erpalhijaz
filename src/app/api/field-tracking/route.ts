import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/dbClient';
import { INITIAL_OFFICIAL_EMPLOYEES } from '@/lib/officialEmployeesData';

export const dynamic = 'force-dynamic';

export interface FieldLocationRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  division: string;
  position?: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  addressApprox?: string;
  activityLabel?: string; // e.g. "Cek Bahan Toko Majalaya", "Kirim J&T Cargo", "Kunjungan Pelanggan"
  timestamp: string; // ISO string
  updatedAt: number;
  isInsideWorkshop?: boolean;
  hasLivePing?: boolean;
}

// Workshop AL HIJAZ GARMENT Coordinates (Bandung)
const WORKSHOP_LAT = -6.9147;
const WORKSHOP_LNG = 107.6098;

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function GET() {
  try {
    const db = getDb();
    const storedLocations: FieldLocationRecord[] = Array.isArray(db.fieldLocations) ? db.fieldLocations : [];
    const locationMap = new Map<string, FieldLocationRecord>();

    storedLocations.forEach((loc) => {
      if (loc.employeeId) {
        locationMap.set(loc.employeeId, { ...loc, hasLivePing: true });
      }
    });

    // Gabungkan seluruh karyawan resmi agar SEMUA divisi muncul di dashboard Owner
    const allStaffLocations: FieldLocationRecord[] = INITIAL_OFFICIAL_EMPLOYEES.map((emp) => {
      const live = locationMap.get(emp.id);
      if (live) {
        return {
          ...live,
          position: emp.position,
          division: emp.division || live.division,
          hasLivePing: true,
        };
      }

      // Jika belum ada ping GPS hari ini, tampilkan status Standby di Workshop
      return {
        id: `loc-${emp.id}`,
        employeeId: emp.id,
        employeeName: emp.fullName,
        division: emp.division,
        position: emp.position,
        latitude: WORKSHOP_LAT,
        longitude: WORKSHOP_LNG,
        accuracy: 30,
        activityLabel: 'Belum Buka Aplikasi (Standby)',
        timestamp: new Date().toISOString(),
        updatedAt: 0,
        isInsideWorkshop: true,
        hasLivePing: false,
      };
    });

    // Urutkan: Staf yang ada ping live terbaru di atas
    allStaffLocations.sort((a, b) => {
      if (a.hasLivePing && !b.hasLivePing) return -1;
      if (!a.hasLivePing && b.hasLivePing) return 1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

    return NextResponse.json(
      {
        success: true,
        data: allStaffLocations,
        total: allStaffLocations.length,
        workshopCoord: { lat: WORKSHOP_LAT, lng: WORKSHOP_LNG, name: 'Workshop Pusat AL HIJAZ GARMENT' }
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data radar GPS', error: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const db = getDb();

    if (!Array.isArray(db.fieldLocations)) {
      db.fieldLocations = [];
    }

    const { employeeId, employeeName, division, latitude, longitude, accuracy, activityLabel } = body;

    if (!employeeId || latitude === undefined || longitude === undefined) {
      return NextResponse.json(
        { success: false, message: 'Data lokasi tidak valid' },
        { status: 400 }
      );
    }

    const distanceToWorkshop = calculateDistanceKm(latitude, longitude, WORKSHOP_LAT, WORKSHOP_LNG);
    const isInside = distanceToWorkshop <= 0.35; // Dalam radius 350 meter workshop

    const record: FieldLocationRecord = {
      id: `loc-${employeeId}`,
      employeeId,
      employeeName: employeeName || 'Staf Lapangan',
      division: division || 'lapangan',
      latitude,
      longitude,
      accuracy: Math.round(accuracy || 10),
      activityLabel: activityLabel || (isInside ? 'Di Area Workshop' : 'Tugas Luar / Mobile'),
      timestamp: new Date().toISOString(),
      updatedAt: Date.now(),
      isInsideWorkshop: isInside,
      hasLivePing: true,
    };

    // Update lokasi terkini staf (1 record per karyawan, update in-place atau push)
    const existingIndex = db.fieldLocations.findIndex((l: any) => l.employeeId === employeeId);
    if (existingIndex >= 0) {
      db.fieldLocations[existingIndex] = record;
    } else {
      db.fieldLocations.unshift(record);
    }

    saveDb(db);

    return NextResponse.json({
      success: true,
      message: 'Lokasi berhasil disinkronkan senyap',
      data: record,
      distanceToWorkshopKm: Number(distanceToWorkshop.toFixed(2))
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal merekam lokasi', error: error?.message },
      { status: 500 }
    );
  }
}
