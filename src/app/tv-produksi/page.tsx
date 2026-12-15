'use client';

import React from 'react';
import dynamic from 'next/dynamic';

const WorkshopLiveTvBoard = dynamic(
  () => import('@/components/production/WorkshopLiveTvBoard').then(m => m.WorkshopLiveTvBoard),
  { ssr: false }
);

export default function TvProduksiPage() {
  return <WorkshopLiveTvBoard isStandalonePage={true} />;
}
