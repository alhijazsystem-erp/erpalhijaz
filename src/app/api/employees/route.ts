import { NextResponse } from 'next/server';
import { getOfficialEmployeesDb, saveOfficialEmployeesDb } from '@/lib/dbClient';
import { ArmeyOfficialEmployee, INITIAL_OFFICIAL_EMPLOYEES } from '@/lib/officialEmployeesData';
import { getVerifiedSession, sanitizeEmployeeForClient } from '@/lib/serverAuth';
import { hashPassword } from '@/lib/passwordHash';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

export async function GET(request: Request) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak: Silakan login terlebih dahulu.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const employees = getOfficialEmployeesDb();
    const safeEmployees = employees.map((emp) =>
      sanitizeEmployeeForClient(emp, session.div, session.uid)
    );

    return NextResponse.json(
      {
        success: true,
        data: safeEmployees,
        count: safeEmployees.length,
        timestamp: Date.now(),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    console.error('[API Employees GET] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat data karyawan dari server' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak: Sesi login diperlukan.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const body = await request.json();
    const current = getOfficialEmployeesDb();
    const isAdminOrOwner = session.div === 'owner' || session.div === 'admin';

    // Non-owner/non-admin hanya boleh update biometrik/profil miliknya sendiri
    if (!isAdminOrOwner) {
      if (body && body.employee && body.employee.id === session.uid) {
        const idx = current.findIndex((e) => e.id === session.uid);
        if (idx >= 0) {
          const allowedSelfUpdate: Partial<ArmeyOfficialEmployee> = {};
          if (typeof body.employee.enrolledFaceUrl === 'string') {
            allowedSelfUpdate.enrolledFaceUrl = body.employee.enrolledFaceUrl;
          }
          if (typeof body.employee.webauthnCredentialId === 'string') {
            allowedSelfUpdate.webauthnCredentialId = body.employee.webauthnCredentialId;
          }
          if (typeof body.employee.avatar === 'string') {
            allowedSelfUpdate.avatar = body.employee.avatar;
          }
          current[idx] = { ...current[idx], ...allowedSelfUpdate };
          saveOfficialEmployeesDb(current);
          return NextResponse.json(
            {
              success: true,
              message: 'Profil biometrik berhasil diperbarui.',
              data: current.map((e) => sanitizeEmployeeForClient(e, session.div, session.uid)),
              count: current.length,
              timestamp: Date.now(),
            },
            { headers: NO_STORE_HEADERS }
          );
        }
      }
      return NextResponse.json(
        { success: false, message: 'Akses ditolak: Hanya Owner/Admin yang dapat mengelola data karyawan.' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const preservePassword = (incoming: any, existing?: ArmeyOfficialEmployee): string => {
      const incPass = typeof incoming?.password === 'string' ? incoming.password.trim() : '';
      if (incPass && incPass !== '••••••••' && incPass !== '********') {
        return hashPassword(incPass);
      }
      return existing?.password ? hashPassword(existing.password) : hashPassword('alhijaz2026');
    };

    const currentMap = new Map<string, ArmeyOfficialEmployee>();
    current.forEach((e) => currentMap.set(e.id, e));

    let employeesToSave: ArmeyOfficialEmployee[] = [];

    if (body && body.overrideAll && Array.isArray(body.employees)) {
      employeesToSave = body.employees.map((e: any) => ({
        ...e,
        password: preservePassword(e, currentMap.get(e.id)),
      }));
    } else if (Array.isArray(body)) {
      employeesToSave = body.map((e: any) => ({
        ...e,
        password: preservePassword(e, currentMap.get(e.id)),
      }));
    } else if (body && Array.isArray(body.employees)) {
      const map = new Map<string, ArmeyOfficialEmployee>(currentMap);
      body.employees.forEach((e: any) => {
        const existing = map.get(e.id);
        map.set(e.id, {
          ...(existing || {}),
          ...e,
          password: preservePassword(e, existing),
        });
      });
      employeesToSave = Array.from(map.values());
    } else if (body && body.employee) {
      const existingIdx = current.findIndex((e) => e.id === body.employee.id);
      if (existingIdx >= 0) {
        const existing = current[existingIdx];
        current[existingIdx] = {
          ...existing,
          ...body.employee,
          password: preservePassword(body.employee, existing),
        };
      } else {
        current.unshift({
          ...body.employee,
          password: preservePassword(body.employee),
        });
      }
      employeesToSave = current;
    } else {
      employeesToSave = current;
    }

    const hasOwner = employeesToSave.some((e) => e.division === 'owner');
    if (!hasOwner) {
      employeesToSave = [INITIAL_OFFICIAL_EMPLOYEES[0], ...employeesToSave];
    }

    saveOfficialEmployeesDb(employeesToSave);

    const safeOut = employeesToSave.map((e) =>
      sanitizeEmployeeForClient(e, session.div, session.uid)
    );

    return NextResponse.json(
      {
        success: true,
        message: 'Data karyawan berhasil disinkronkan ke server cloud',
        data: safeOut,
        count: safeOut.length,
        timestamp: Date.now(),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    console.error('[API Employees POST] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan data karyawan ke server' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getVerifiedSession(request);
    if (!session || session.div !== 'owner') {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak: Hanya Owner yang dapat mereset database karyawan.' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    saveOfficialEmployeesDb(INITIAL_OFFICIAL_EMPLOYEES);
    const safeOut = INITIAL_OFFICIAL_EMPLOYEES.map((e) =>
      sanitizeEmployeeForClient(e, session.div, session.uid)
    );
    return NextResponse.json(
      {
        success: true,
        message: 'Data karyawan berhasil di-reset ke akun master owner',
        data: safeOut,
        count: safeOut.length,
        timestamp: Date.now(),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    console.error('[API Employees DELETE] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal mereset data karyawan' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
