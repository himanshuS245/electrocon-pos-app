import React from 'react';
import CartToSO from '@/src/screens/cart/components/CartToSO';

// Cart -> Direct Sale Draft: same convert screen (one customer); the API makes one draft per store
const CartConvertToDraftRoute = () => {
    return <CartToSO isDraft />;
};

export default CartConvertToDraftRoute;
