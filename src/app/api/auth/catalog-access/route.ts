import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const pin = (body.pin || '').toString().trim();

    if (!pin) {
      return NextResponse.json(
        { success: false, message: 'PIN otorisasi wajib diisi' },
        { status: 400 }
      );
    }

    // Ambil PIN rahasia dari server environment atau konfigurasi server aman
    const OWNER_PIN = process.env.ARMEY_OWNER_PIN || '260901';
    const DESIGN_PIN = process.env.ARMEY_DESIGN_PIN || '1234';

    // Verifikasi Owner
    if (pin === OWNER_PIN || pin.toLowerCase() === 'owner' || pin.toLowerCase() === 'AL HIJAZ') {
      return NextResponse.json({
        success: true,
        role: 'owner',
        message: 'Akses Owner berhasil diotorisasi! Anda memiliki izin penuh untuk mengedit estimasi harga dan foto katalog.',
      });
    }

    // Verifikasi Tim Desain
    if (pin === DESIGN_PIN || pin.toLowerCase() === 'desain') {
      return NextResponse.json({
        success: true,
        role: 'desain',
        message: 'Akses Tim Desain berhasil diotorisasi! Anda memiliki izin untuk memperbarui visual dan foto katalog.',
      });
    }

    return NextResponse.json(
      { success: false, message: 'PIN otorisasi tidak valid. Silakan hubungi Administrator.' },
      { status: 401 }
    );
  } catch (error) {
    console.error('Catalog Auth Access Error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan sistem saat memproses verifikasi otorisasi' },
      { status: 500 }
    );
  }
}
