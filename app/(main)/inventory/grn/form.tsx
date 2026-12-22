import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import GRNFormScreen from '@/src/screens/grn/GRNFormScreen';

export default function GRNFormRoute() {
    const params = useLocalSearchParams();
    return <GRNFormScreen id={params.id as string} mode={params.mode as any} />;
}
