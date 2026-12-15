import { NextResponse } from 'next/server';
import { generateBlankRosterExcelHtml, generateBlankRosterCsv } from '@/lib/shippingCalculator';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'excel';

    if (format === 'csv') {
      const csvData = generateBlankRosterCsv();
      // Tambahkan UTF-8 BOM (\uFEFF) agar Microsoft Excel otomatis memisahkan koma ke kolom A s/d I
      const csvWithBom = '\uFEFF' + csvData;
      return new NextResponse(csvWithBom, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="FORMAT_DATA_NAMA_UKURAN_SERAGAM_ARMEY_CUSTOM.csv"',
          'Cache-Control': 'no-cache',
        },
      });
    }

    // Default: Format Excel XML / HTML Spreadsheet (.xls) dengan garis tabel lengkap dan kop resmi
    const htmlTable = generateBlankRosterExcelHtml();
    return new NextResponse(htmlTable, {
      headers: {
        'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
        'Content-Disposition': 'attachment; filename="FORMAT_DATA_NAMA_UKURAN_SERAGAM_ARMEY_CUSTOM.xls"',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (err: any) {
    console.error('[API download-roster-excel] Gagal:', err);
    return NextResponse.json({ success: false, message: 'Gagal mengunduh template roster' }, { status: 500 });
  }
}
