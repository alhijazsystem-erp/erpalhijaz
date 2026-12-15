import React from 'react';
import { getOrders } from '@/lib/dbClient';
import GeneralTrackingClient from './GeneralTrackingClient';

export const dynamic = 'force-dynamic';

export default function GeneralTrackingPage() {
  const initialOrders = getOrders();

  return <GeneralTrackingClient initialOrders={initialOrders} />;
}
