import { NextResponse } from 'next/server';
import { getWhatsappGatewayConfig } from '@/lib/dbClient';

export async function GET(request: Request) {
  try {
    const config = getWhatsappGatewayConfig();
    const { searchParams } = new URL(request.url);
    const needQr = searchParams.get('qr') === 'true';

    if (config.provider === 'FONNTE' && config.apiKey && !config.apiKey.includes('DEV_KEY')) {
      // 1. Cek status device ke Fonnte API
      const deviceRes = await fetch('https://api.fonnte.com/device', {
        method: 'POST',
        headers: { 'Authorization': config.apiKey },
      });
      const deviceData = await deviceRes.json();

      let qrData: string | null = null;
      // Jika status disconnect atau user meminta QR, panggil endpoint QR
      if (needQr || deviceData.device_status === 'disconnect' || !deviceData.device_status) {
        try {
          const qrRes = await fetch('https://api.fonnte.com/qr', {
            method: 'POST',
            headers: {
              'Authorization': config.apiKey,
              'Content-Type': 'application/json',
            },
          });
          const qrJson = await qrRes.json();
          if (qrJson && qrJson.url) {
            qrData = qrJson.url;
          }
        } catch (qrErr) {
          console.warn('[WA Device API] Gagal ambil QR Fonnte:', qrErr);
        }
      }

      return NextResponse.json({
        success: true,
        provider: 'FONNTE',
        device: deviceData.device || config.senderNumber,
        deviceStatus: deviceData.device_status || 'disconnect',
        name: deviceData.name || 'CS AL HIJAZ GARMENT',
        quota: deviceData.quota || '0',
        expired: deviceData.expired || '',
        qrUrl: qrData,
      });
    }

    return NextResponse.json({
      success: true,
      provider: config.provider,
      deviceStatus: 'connected',
      message: 'Mode gateway aktif',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
