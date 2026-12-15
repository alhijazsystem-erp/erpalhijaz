import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(
    { success: false, error: 'Akses ditutup demi alasan keamanan sistem AL HIJAZ GARMENT.' },
    { status: 403 }
  );
}
