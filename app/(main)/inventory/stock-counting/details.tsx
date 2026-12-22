import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import StockCountDetailsScreen from '@/src/screens/stock_count/StockCountDetailsScreen';

const Details = () => {
    const { id, mode } = useLocalSearchParams<{ id: string; mode: 'view' | 'edit' }>();
    return (
        <StockCountDetailsScreen
            id={id}
            mode={mode || (id && 'view')}
        />
    );
};

export default Details;
