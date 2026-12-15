import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/dbClient';

export const dynamic = 'force-dynamic';

export type EducationLevel = 'KAMPUS' | 'SMA_SMK' | 'SMP' | 'SD' | 'INSTANSI_PERUSAHAAN' | 'KOMUNITAS';

export type JabarRegionZone = 
  | 'BANDUNG_RAYA'      // Kota Bandung, Cimahi, Kab Bandung, KBB
  | 'BOGOR_DEPOK'       // Kota & Kab Bogor, Depok, Sukabumi
  | 'BEKASI_KARAWANG'   // Bekasi, Karawang, Purwakarta, Subang
  | 'PRIANGAN_TIMUR'    // Garut, Tasikmalaya, Ciamis, Sumedang, Banjar
  | 'CIREBON_PANTURA';  // Cirebon, Indramayu, Majalengka, Kuningan

export type BandungSubZone = 
  | 'KOTA_BANDUNG'      // Kota Bandung Pusat & Utara
  | 'BANDUNG_TIMUR'     // Cibiru, Ujungberung, Arcamanik, Gedebage
  | 'BANDUNG_BARAT'     // KBB (Lembang, Padalarang, Parongpong) & Kota Cimahi
  | 'BANDUNG_SELATAN';  // Kab. Bandung (Baleendah, Soreang, Dayeuhkolot, Katapang, Banjaran)

export interface CanvassingTargetLead {
  id: string;
  name: string;
  type: EducationLevel;
  address: string;
  city: string;
  regionZone: JabarRegionZone | string;
  subZone?: BandungSubZone | string;
  npsn?: string;              // NPSN Kemendikbud / Kode PT PDDikti
  kementerian?: 'KEMENDIKBUD' | 'KEMENAG';
  latitude: number;
  longitude: number;
  email: string;              // Email resmi untuk blast marketing
  instagram: string;          // Akun Instagram resmi / OSIS / BEM
  potentialProducts: string;  // e.g. "Jaket Himpunan, Kemeja PDH, Kaos Angkatan"
  estimatedQty: string;       // e.g. "100 - 500 Pcs"
  contactPerson?: string;
  contactPhone?: string;
  status: 'BELUM_DIKUNJUNGI' | 'TERHUBUNG_PIC' | 'SAMPEL_TERKIRIM' | 'PENAWARAN_HARGA' | 'CLOSING_SPK';
  lastVisitedBy?: string;
  lastVisitedAt?: string;
  notes?: string;
  visitProofPhoto?: string;
}

// Master Database Lahan Basah Canvassing Resmi Kemendikbudristek & Kemenag se-Jawa Barat
const MASTER_JABAR_TARGETS: CanvassingTargetLead[] = [];

export async function GET() {
  try {
    const db = getDb();
    
    // Sinkronisasi otomatis: Selalu perbarui database dengan master institusi Jawa Barat terlengkap
    const existingMap = new Map((db.marketingLeads || []).map((l: any) => [l.id, l]));
    const legacyNameMap = new Map((db.marketingLeads || []).map((l: any) => [l.name?.toLowerCase().trim(), l]));
    
    const mergedList: CanvassingTargetLead[] = MASTER_JABAR_TARGETS.map((masterItem) => {
      const existing = existingMap.get(masterItem.id) || legacyNameMap.get(masterItem.name?.toLowerCase().trim());
      if (existing) {
        // Pertahankan catatan kunjungan & status yang sudah diisi oleh marketing
        return {
          ...masterItem,
          status: existing.status || masterItem.status,
          contactPerson: existing.contactPerson || masterItem.contactPerson,
          contactPhone: existing.contactPhone || masterItem.contactPhone,
          notes: existing.notes || masterItem.notes,
          lastVisitedAt: existing.lastVisitedAt,
          lastVisitedBy: existing.lastVisitedBy,
        };
      }
      return masterItem;
    });

    // Tambahkan target tambahan kustom yang dibuat sendiri oleh tim marketing
    (db.marketingLeads || []).forEach((lead: any) => {
      const isAlreadyInMaster = MASTER_JABAR_TARGETS.some(
        (m) => m.id === lead.id || m.name.toLowerCase().trim() === lead.name?.toLowerCase().trim()
      );
      if (!isAlreadyInMaster && lead.id?.startsWith('JB-LEAD-')) {
        let zone = lead.regionZone;
        if (['BANDUNG_BARAT', 'BANDUNG_SELATAN', 'BANDUNG_TIMUR', 'KOTA_BANDUNG'].includes(lead.regionZone)) {
          zone = 'BANDUNG_RAYA';
        }
        
        const cleanSlug = (lead.name || 'sekolah').toLowerCase().replace(/[^a-z0-9]/g, '');
        const email = lead.email && lead.email.includes('@') 
          ? lead.email 
          : 'info@' + cleanSlug + '.sch.id';
        const instagram = lead.instagram && lead.instagram.startsWith('@')
          ? lead.instagram
          : '@' + cleanSlug.slice(0, 20);

        mergedList.push({
          ...lead,
          regionZone: zone || 'BANDUNG_RAYA',
          email,
          instagram,
        });
      }
    });

    db.marketingLeads = mergedList;
    saveDb(db);

    return NextResponse.json(
      { 
        success: true, 
        data: db.marketingLeads,
        total: db.marketingLeads.length 
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data target canvassing Jawa Barat', error: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const db = getDb();

    if (!Array.isArray(db.marketingLeads)) {
      db.marketingLeads = MASTER_JABAR_TARGETS;
    }

    const { action, lead, id, updates } = body;

    // Update status / hasil kunjungan canvassing
    if (action === 'update_visit' && id) {
      const idx = db.marketingLeads.findIndex((l: any) => l.id === id);
      if (idx >= 0) {
        db.marketingLeads[idx] = {
          ...db.marketingLeads[idx],
          ...updates,
          lastVisitedAt: new Date().toISOString()
        };
        saveDb(db);
        return NextResponse.json({
          success: true,
          message: 'Laporan hasil canvassing berhasil diperbarui',
          data: db.marketingLeads[idx]
        });
      }
    }

    // Tambah target baru oleh marketing
    if (lead && lead.name) {
      const newLead: CanvassingTargetLead = {
        id: 'JB-LEAD-' + Date.now().toString().slice(-6),
        name: lead.name,
        type: lead.type || 'SMA_SMK',
        address: lead.address || '',
        city: lead.city || 'Kota Bandung',
        regionZone: lead.regionZone || 'BANDUNG_RAYA',
        subZone: lead.subZone || 'KOTA_BANDUNG',
        npsn: lead.npsn || 'KEMDIKBUD-REG',
        kementerian: lead.kementerian || 'KEMENDIKBUD',
        latitude: lead.latitude || -6.9147,
        longitude: lead.longitude || 107.6098,
        email: lead.email || '',
        instagram: lead.instagram || '',
        potentialProducts: lead.potentialProducts || 'Kaos & Jaket Angkatan',
        estimatedQty: lead.estimatedQty || '100 Pcs',
        contactPerson: lead.contactPerson || '',
        contactPhone: lead.contactPhone || '',
        status: 'BELUM_DIKUNJUNGI',
        notes: lead.notes || '',
      };
      db.marketingLeads.unshift(newLead);
      saveDb(db);
      return NextResponse.json({
        success: true,
        message: 'Target lahan basah baru berhasil ditambahkan',
        data: newLead
      });
    }

    return NextResponse.json({ success: false, message: 'Aksi tidak valid' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan target canvassing', error: error?.message },
      { status: 500 }
    );
  }
}
