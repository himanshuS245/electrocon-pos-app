import React from 'react';
import { Alert } from 'react-native';
import { useSelector } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { currentScreenLangData } from '@store';
import { theme } from '@theme';

// Info (i) icon next to every "VIP Discount" label; tap shows the explanation from i18n common.vip_discount_info.
const VipDiscountInfo = () => {
    const c = useSelector(currentScreenLangData('common')) || {};
    const text =
        c.vip_discount_info ||
        'VIP Discount is an extra bill discount applied as a % or fixed ₹ amount. In Before Tax mode (default), it is split equally across items before GST (reducing taxable amount and tax). In After Tax mode, it is deducted from the final total after GST.';

    return (
        <MaterialCommunityIcons
            name="information-outline"
            size={16}
            color={theme.colors.primary}
            style={{ marginLeft: 4 }}
            onPress={() => Alert.alert(c.vip_discount || 'VIP Discount', text)}
        />
    );
};

export default VipDiscountInfo;
