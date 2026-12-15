import { NextResponse } from 'next/server';
import { getOfficialEmployeesDb } from '@/lib/dbClient';
import { getVerifiedSession, sanitizeEmployeeForClient } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET(request: Request) {
  const session = await getVerifiedSession(request);
  if (!session) {
    return NextResponse.json(
      { success: false, authenticated: false },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const employees = getOfficialEmployeesDb();
  const emp = employees.find((e) => e.id === session.uid);
  if (!emp || emp.status === 'NONAKTIF') {
    return NextResponse.json(
      { success: false, authenticated: false },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      success: true,
      authenticated: true,
      employee: sanitizeEmployeeForClient(emp, emp.division, emp.id),
    },
    { headers: NO_STORE_HEADERS }
  );
}
