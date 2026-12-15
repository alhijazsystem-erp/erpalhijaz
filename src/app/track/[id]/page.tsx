import React from 'react';
import type { Metadata } from 'next';
import { PublicTrackingView } from '@/components/tracking/PublicTrackingView';
import { getOrderById } from '@/lib/dbClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface PageProps {
  params: {
    id: string;
  };
}

/**
 * Generate Metadata & Open Graph Image Khusus WhatsApp & Media Sosial
 * Memastikan HANYA foto Mockup Fix Pesanan yang tampil di Link Preview WhatsApp!
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const decodedId = decodeURIComponent(params.id || '');
  const order = getOrderById(decodedId);

  if (!order) {
    return {
      title: 'Pelacakan Pesanan - AL HIJAZ GARMENT WORKSHOP',
      description: 'Lacak progres produksi dan lembar SPK pesanan workshop konveksi AL HIJAZ GARMENT.',
    };
  }

  // Ekstrak HANYA Foto Mockup Fix Pesanan (TIDAK PERNAH BUKTI TRANSFER DP / KEUANGAN)
  let mockupFixUrl = order.mockupUrl || order.items?.[0]?.mockupUrl || (order as any).mockupDesign;
  if (!mockupFixUrl) {
    const designPhoto = (order.progressPhotos || order.productionPhotos || []).find((p) => p.stage === 'WAITING_DESIGN');
    if (designPhoto?.photoUrl) {
      mockupFixUrl = designPhoto.photoUrl;
    }
  }

  // Format menjadi URL absolut agar WhatsApp Crawler dapat membaca gambar dengan sempurna
  let fullImageUrl = 'https://www.alhijaz-management-system.com/icon-512.png';
  if (mockupFixUrl && typeof mockupFixUrl === 'string') {
    if (mockupFixUrl.startsWith('http')) {
      fullImageUrl = mockupFixUrl;
    } else if (mockupFixUrl.startsWith('/')) {
      fullImageUrl = `https://www.alhijaz-management-system.com${mockupFixUrl}`;
    }
  }

  const productName = order.productType || 'Pakaian Custom';
  const qty = order.totalQty || order.quantity || 1;
  const clientName = order.customerName || 'Konsumen';

  const pageTitle = `Mockup Desain Fix: ${productName} (${qty} Pcs) - ${order.spkNumber}`;
  const pageDesc = `Halo Kak ${clientName}, berikut visual mockup fix & laporan progres pengerjaan pesanan Anda di Workshop AL HIJAZ GARMENT.`;

  return {
    title: pageTitle,
    description: pageDesc,
    openGraph: {
      title: pageTitle,
      description: pageDesc,
      url: `https://www.alhijaz-management-system.com/track/${encodeURIComponent(order.spkNumber || order.id)}`,
      siteName: 'AL HIJAZ GARMENT WORKSHOP',
      images: [
        {
          url: fullImageUrl,
          width: 1200,
          height: 630,
          alt: `Mockup Fix ${productName} - ${order.spkNumber}`,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: pageDesc,
      images: [fullImageUrl],
    },
  };
}

export default function PublicOrderTrackingPage({ params }: PageProps) {
  const decodedId = decodeURIComponent(params.id || '');
  const order = getOrderById(decodedId) || null;

  return (
    <PublicTrackingView 
      targetOrderId={decodedId} 
      initialOrder={order} 
    />
  );
}
