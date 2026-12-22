import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import PurchaseOrderFormScreen from '@/src/screens/purchaseOrder/PurchaseOrderFormScreen';

export default function PurchaseOrderFormRoute() {
    const params = useLocalSearchParams();
    return <PurchaseOrderFormScreen id={params.id as string} mode={params.mode as any} />;
}
