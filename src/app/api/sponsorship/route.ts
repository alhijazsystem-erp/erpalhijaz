import { NextRequest, NextResponse } from 'next/server';
import { 
  getSponsorshipProposalsDb, 
  saveSponsorshipProposalDb, 
  updateSponsorshipStatusDb, 
  deleteSponsorshipProposalDb,
  clearAllSponsorshipProposalsDb
} from '@/lib/dbClient';
import { INITIAL_SAMPLE_SPONSORSHIPS, SponsorshipProposal } from '@/lib/sponsorship';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET() {
  try {
    const list = getSponsorshipProposalsDb();
    return NextResponse.json({ success: true, data: list || [] }, { headers: corsHeaders });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500, headers: corsHeaders });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.picName || !body.picWhatsapp || !body.eventName) {
      return NextResponse.json({ 
        success: false, 
        error: 'Nama PIC, Nomor WhatsApp, dan Nama Event wajib diisi.' 
      }, { status: 400, headers: corsHeaders });
    }

    const newProposal: SponsorshipProposal = {
      id: body.id || `spons-${Date.now()}`,
      createdAt: body.createdAt || new Date().toISOString(),
      picName: body.picName.trim(),
      picWhatsapp: body.picWhatsapp.trim(),
      institution: (body.institution || '-').trim(),
      eventName: body.eventName.trim(),
      eventDateLocation: (body.eventDateLocation || '-').trim(),
      estimatedAudience: (body.estimatedAudience || '150 - 500 Orang').trim(),
      sponsorshipType: (body.sponsorshipType || 'Potongan Harga / Diskon Khusus Produksi Seragam Panitia & Peserta').trim(),
      planPanitia: (body.planPanitia || 'Ya, 24 - 100 Pcs (Kaos / PDH / Polo)').trim(),
      planMerchandise: (body.planMerchandise || 'Ya, 100 - 300 Pcs (Lanyard/Totebag)').trim(),
      proposalLink: (body.proposalLink || '').trim(),
      benefitNotes: (body.benefitNotes || '').trim(),
      status: 'PENDING',
    };

    const saved = saveSponsorshipProposalDb(newProposal);

    return NextResponse.json({ 
      success: true, 
      data: saved, 
      message: 'Proposal pengajuan sponsorship berhasil dikirim dan tersimpan di sistem AL HIJAZ ERP.' 
    }, { status: 201, headers: corsHeaders });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500, headers: corsHeaders });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, status, meetingType, meetingDate, approvalNotes, rejectionReason, handledBy } = body;

    if (!id || !status) {
      return NextResponse.json({ success: false, error: 'ID proposal dan status wajib disertakan.' }, { status: 400, headers: corsHeaders });
    }

    const updated = updateSponsorshipStatusDb(id, {
      status,
      meetingType,
      meetingDate,
      approvalNotes,
      rejectionReason,
      handledBy,
    });

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Data proposal tidak ditemukan.' }, { status: 404, headers: corsHeaders });
    }

    return NextResponse.json({ success: true, data: updated }, { headers: corsHeaders });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500, headers: corsHeaders });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const all = searchParams.get('all');

    if (all === 'true') {
      clearAllSponsorshipProposalsDb();
      return NextResponse.json({ success: true, message: 'Seluruh data sponsorship berhasil dikosongkan.' }, { headers: corsHeaders });
    }

    if (!id) {
      return NextResponse.json({ success: false, error: 'Parameter id diperlukan.' }, { status: 400, headers: corsHeaders });
    }

    const deleted = deleteSponsorshipProposalDb(id);
    return NextResponse.json({ success: deleted }, { headers: corsHeaders });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500, headers: corsHeaders });
  }
}
