import { NextResponse } from 'next/server';
import { getStoredVouchers, saveVouchersConfig, toggleVoucherActiveState, ArmeyVoucher, DEFAULT_OFFICIAL_VOUCHERS } from '@/lib/voucherService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const vouchers = getStoredVouchers();
    return NextResponse.json({
      success: true,
      promos: vouchers
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      message: 'Gagal mengambil data promo',
      error: error?.message,
      promos: DEFAULT_OFFICIAL_VOUCHERS
    }, {
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, code, isActive, promo, promos } = body;

    let currentVouchers = getStoredVouchers();

    if (action === 'TOGGLE' && code) {
      currentVouchers = toggleVoucherActiveState(code, Boolean(isActive));
    } else if (action === 'ADD' && promo) {
      const exists = currentVouchers.find(v => v.code === promo.code);
      if (exists) {
        currentVouchers = currentVouchers.map(v => v.code === promo.code ? { ...v, ...promo } : v);
      } else {
        currentVouchers = [promo, ...currentVouchers];
      }
      saveVouchersConfig(currentVouchers);
    } else if (action === 'DELETE' && code) {
      currentVouchers = currentVouchers.filter(v => v.code !== code);
      saveVouchersConfig(currentVouchers);
    } else if (Array.isArray(promos)) {
      currentVouchers = promos;
      saveVouchersConfig(currentVouchers);
    }

    return NextResponse.json({
      success: true,
      message: 'Konfigurasi promo berhasil disimpan',
      promos: currentVouchers
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      message: 'Gagal menyimpan konfigurasi promo',
      error: error?.message
    }, {
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    }
  });
}
