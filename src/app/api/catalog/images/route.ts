import { NextResponse } from 'next/server';
import { getCatalogCustomImages, saveCatalogCustomImage, resetCatalogCustomImage } from '@/lib/dbClient';

export async function GET() {
  try {
    const images = getCatalogCustomImages();
    // Pastikan alias ID lama dan ID master baru sinkron sehingga foto tidak hilang
    const aliasMap: Record<string, string[]> = {
      'kaos-oblong': ['knv-034'],
      'kaos-oversize': ['knv-035'],
      'kaos-boxy': [],
      'kemeja-pdh-pdl': ['knv-001'],
      'jas-almamater': ['knv-006'],
      'rompi': ['knv-012'],
      'jaket': ['knv-021'],
      'hoodie': ['knv-028'],
      'sweater': ['knv-029'],
      'stelan-olahraga-sd': ['knv-037'],
      'stelan-olahraga-smp': ['knv-038'],
      'stelan-olahraga-sma': ['knv-039'],
      'combed-24s': ['mat-kn-24'],
      'combed-30s': ['mat-kn-30'],
      'combed-20s': ['mat-kn-20'],
      'fleece-280': ['mat-flc-c280', 'mat-flc-pe280'],
      'american-drill': ['mat-drl-unione', 'mat-drl-viena', 'mat-drl-glora'],
      'japan-drill': ['mat-drl-shz', 'mat-drl-sksk', 'mat-drl-smt'],
      'ripstop': ['mat-rip-pn', 'mat-rip-smt'],
      'high-twist-valencia': ['mat-htw-valencia'],
    };

    const enriched = { ...images };
    Object.entries(aliasMap).forEach(([primary, aliases]) => {
      const src = images[primary] || aliases.map(a => images[a]).find(Boolean);
      if (src) {
        enriched[primary] = src;
        aliases.forEach(a => {
          if (!enriched[a]) enriched[a] = src;
        });
      }
    });

    return NextResponse.json({
      success: true,
      images: enriched,
    });
  } catch (error) {
    console.error('Catalog Images API GET error:', error);
    return NextResponse.json({ success: false, message: 'Gagal memuat gambar katalog' }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { itemId, imageData, role, action } = body;

    // Validasi otorisasi: Khusus role 'desain' (atau 'owner' / 'admin' dengan akses manajemen)
    const effectiveRole = role || 'desain';
    if (!['desain', 'owner', 'admin'].includes(effectiveRole)) {
      return NextResponse.json({ 
        success: false, 
        message: 'Akses ditolak: Hanya Tim Desain yang memiliki wewenang mengubah foto katalog pakaian dan bahan.' 
      }, { status: 403 });
    }

    if (!itemId) {
      return NextResponse.json({ success: false, message: 'Item ID wajib disertakan' }, { status: 400 });
    }

    if (action === 'reset') {
      const updated = resetCatalogCustomImage(itemId);
      return NextResponse.json({
        success: true,
        message: 'Foto berhasil dikembalikan ke default',
        images: updated,
      });
    }

    if (!imageData) {
      return NextResponse.json({ success: false, message: 'Data gambar wajib disertakan' }, { status: 400 });
    }

    const updated = saveCatalogCustomImage(itemId, imageData);
    return NextResponse.json({
      success: true,
      message: 'Foto katalog berhasil diperbarui oleh Tim Desain',
      images: updated,
    });
  } catch (error) {
    console.error('Catalog Images API POST error:', error);
    return NextResponse.json({ success: false, message: 'Gagal menyimpan foto katalog' }, { status: 500 });
  }
}
