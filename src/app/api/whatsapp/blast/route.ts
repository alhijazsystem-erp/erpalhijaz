import { NextResponse } from 'next/server';
import {
  getBlastEligibleCustomers,
  getBlastCampaignHistory,
  recordBlastCampaignHistory,
  sendSingleBlastMessage,
  parseSpintax,
  personalizeMessage,
  BlastCustomerContact,
} from '@/lib/whatsappBlastService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const contacts = getBlastEligibleCustomers();
    const history = getBlastCampaignHistory();

    return NextResponse.json({
      success: true,
      totalContacts: contacts.length,
      contacts,
      history,
      serverTime: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[API WA Blast GET] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Gagal memuat kontak pelanggan' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = body.action || 'send_single';

    // 1. Preview Spintax (Menghasilkan 3-5 variasi teks berbeda)
    if (action === 'preview_spintax') {
      const template = body.template || '';
      const sampleContact = body.contact || {
        name: 'Budi Santoso',
        organization: 'PT Nusantara Jaya',
        latestProduct: 'Kemeja Drill Bordir Komputer',
        latestOrderNumber: 'SPK-2026-081',
      };

      const variations: string[] = [];
      for (let i = 0; i < 4; i++) {
        variations.push(personalizeMessage(template, sampleContact));
      }

      return NextResponse.json({
        success: true,
        variations,
      });
    }

    // 2. Kirim Satu Pesan Blast (Single message dispatch dari queue frontend)
    if (action === 'send_single') {
      const targetPhone = body.targetPhone;
      const customerName = body.customerName || 'Pelanggan';
      const messageText = body.messageText;
      const senderChoice = body.senderChoice || 'auto_rotate';
      const indexInQueue = body.indexInQueue || 0;
      const mediaUrl = body.mediaUrl;

      if (!targetPhone || !messageText) {
        return NextResponse.json(
          { success: false, error: 'targetPhone dan messageText wajib diisi' },
          { status: 400 }
        );
      }

      const result = await sendSingleBlastMessage({
        targetPhone,
        customerName,
        messageText,
        senderChoice,
        indexInQueue,
        mediaUrl,
      });

      return NextResponse.json({
        success: result.success,
        delivery: result,
      });
    }

    // 3. Simpan Riwayat Kampanye Selesai
    if (action === 'save_history') {
      const campaign = {
        id: `blast-${Date.now()}`,
        name: body.campaignName || 'Kampanye Broadcast',
        timestamp: Date.now(),
        totalRecipients: Number(body.totalRecipients) || 0,
        successCount: Number(body.successCount) || 0,
        failedCount: Number(body.failedCount) || 0,
        senderOption: body.senderOption || 'auto_rotate',
        sampleMessage: body.sampleMessage || '',
      };

      recordBlastCampaignHistory(campaign);

      return NextResponse.json({
        success: true,
        message: 'Riwayat kampanye berhasil dicatat',
      });
    }

    return NextResponse.json(
      { success: false, error: `Action ${action} tidak dikenali` },
      { status: 400 }
    );
  } catch (err: any) {
    console.error('[API WA Blast POST] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Gagal memproses permintaan' },
      { status: 500 }
    );
  }
}
