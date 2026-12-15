import { NextResponse } from 'next/server';
import { getOrderById, updateOrder } from '@/lib/dbClient';
import { ProductionPhotoProof } from '@/lib/types';
import { deleteOrderPhotoAction } from '@/actions/orders';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const order = getOrderById(params.id);
    if (!order) {
      return NextResponse.json({ success: false, message: 'Pesanan tidak ditemukan' }, { status: 404 });
    }
    const photos = (order.progressPhotos || order.productionPhotos || []) as ProductionPhotoProof[];
    return NextResponse.json({ success: true, photos, orderId: order.id, spkNumber: order.spkNumber });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const order = getOrderById(params.id);
    if (!order) {
      return NextResponse.json({ success: false, message: 'Pesanan tidak ditemukan' }, { status: 404 });
    }

    const existingPhotos = (order.progressPhotos || order.productionPhotos || []) as ProductionPhotoProof[];
    let updatedPhotos: ProductionPhotoProof[] = [];

    if (Array.isArray(body.photos)) {
      // Direct replace entire array
      updatedPhotos = body.photos;
    } else if (body.photo) {
      const incoming: ProductionPhotoProof = body.photo;
      const isExisting = existingPhotos.some((p) => p.id === incoming.id || p.photoUrl === incoming.photoUrl);
      if (isExisting) {
        updatedPhotos = existingPhotos.map((p) =>
          p.id === incoming.id || p.photoUrl === incoming.photoUrl ? incoming : p
        );
      } else {
        updatedPhotos = [incoming, ...existingPhotos];
      }
    } else {
      return NextResponse.json({ success: false, message: 'Data foto tidak valid' }, { status: 400 });
    }

    const updated = updateOrder(params.id, {
      progressPhotos: updatedPhotos,
      productionPhotos: updatedPhotos,
    });

    return NextResponse.json({
      success: true,
      message: 'Foto bukti berhasil disimpan secara permanen ke database',
      photos: updatedPhotos,
      order: updated,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const photoId = searchParams.get('photoId') || undefined;
    const photoUrl = searchParams.get('photoUrl') || undefined;
    const stage = searchParams.get('stage') || undefined;

    const res = await deleteOrderPhotoAction({
      orderId: params.id,
      photoId,
      photoUrl,
      stage,
    });

    if (!res.success) {
      return NextResponse.json({ success: false, message: res.error || 'Gagal menghapus foto' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'Foto bukti berhasil dihapus secara permanen dari database',
      photos: res.data?.progressPhotos || [],
      order: res.data,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
