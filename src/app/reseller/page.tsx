import { Metadata } from 'next';
import { ResellerPortalClient } from '@/components/reseller/ResellerPortalClient';

export const metadata: Metadata = {
  title: 'Portal Mitra Reseller & Dropship - AL HIJAZ GARMENT',
  description: 'Portal mandiri mitra reseller dan dropshipper konveksi resmi AL HIJAZ GARMENT. Akses harga modal pabrik, kalkulator profit, dan live tracking pesanan.',
};

export default function ResellerPage() {
  return <ResellerPortalClient />;
}
