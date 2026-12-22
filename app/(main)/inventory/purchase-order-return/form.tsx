import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import PurchaseReturnFormScreen from '@/src/screens/purchase_order_return/PurchaseReturnFormScreen';

export default function PurchaseOrderFormRoute() {
  const params = useLocalSearchParams();
  return <PurchaseReturnFormScreen id={params.id as string} mode={params.mode as any} />;
}
