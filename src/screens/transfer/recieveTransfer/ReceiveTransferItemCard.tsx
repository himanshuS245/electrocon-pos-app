import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Surface, Divider, Checkbox, TextInput } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { Utils } from '@services';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { currentScreenLangData } from '@/src/store';
import { useSelector } from 'react-redux';

interface ReceiveTransferItemCardProps {
    item: any;
    onValueChange: (rowData: any, field: string, value: string) => void;
    onCheckboxChange: (rowData: any) => void;
    isSelected: boolean;
    config: any;
    onGetConvertedQty: (item: any, val: any) => void;
}

const ReceiveTransferItemCard: React.FC<ReceiveTransferItemCardProps> = ({
    item,
    onValueChange,
    onCheckboxChange,
    isSelected,
    config,
    onGetConvertedQty
}) => {
    const t = useSelector(currentScreenLangData("transfer"));
    const c = useSelector(currentScreenLangData("common"));

    const isFieldVisible = (field: string, required: boolean = false) => {
        if (required) return true;
        if (!config) return true;
        return config[field] !== "hide";
    };

    return (
        <Surface style={[styles.itemCard, isSelected && { borderColor: theme.colors.primary }]} elevation={1}>
            <View style={styles.itemHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 }}>
                    <Checkbox.Android
                        status={isSelected ? 'checked' : 'unchecked'}
                        onPress={() => onCheckboxChange(item)}
                        color={theme.colors.primary}
                    />
                    <View style={styles.productInfo}>
                        <Text style={styles.productName}>{item.product_variant_name || item.product_name} ({item.hsn_code || '-'})</Text>
                    </View>
                </View>
                {isFieldVisible('price') && (
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ fontSize: 11, color: '#64748B' }}>{t.price || 'Price'}</Text>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: theme.colors.primary }}>
                            {Utils.RupeesDisplay(item.purchase_price)}
                        </Text>
                    </View>
                )}
            </View>

            <View style={localStyles.qtyGrid}>
                {isFieldVisible('store_qty') && (
                    <View style={localStyles.qtyItem}>
                        <Text style={localStyles.qtyLabel}>{t.store_qty || 'Store Qty'}</Text>
                        <Text style={localStyles.qtyValue}>{Utils.QUANTITY_DECIMAL(item.store_quantity)}</Text>
                    </View>
                )}
                {isFieldVisible('transfer_quantity') && (
                    <View style={localStyles.qtyItem}>
                        <Text style={localStyles.qtyLabel}>{t.transfer_quantity || 'Transfer Qty'}</Text>
                        <Text style={localStyles.qtyValue}>{Utils.QUANTITY_DECIMAL(item.transfer_qty)}</Text>
                    </View>
                )}
                {isFieldVisible('transfered_quantity') && (
                    <View style={localStyles.qtyItem}>
                        <Text style={localStyles.qtyLabel}>{t.transfered_quantity || 'Received'}</Text>
                        <Text style={[localStyles.qtyValue, { color: '#10B981' }]}>
                            {Utils.QUANTITY_DECIMAL(item.transfered_qty)}
                        </Text>
                    </View>
                )}
            </View>

            <View style={{ marginTop: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <Text style={styles.label}>{t.quantity || 'Receive Qty'}</Text>
                    {isFieldVisible('uom') && <Text style={{ fontSize: 12, color: '#64748B' }}>{item.base_uom_code || item.uom_code}</Text>}
                </View>
                <TextInput
                    mode="outlined"
                    keyboardType="numeric"
                    value={item.quantity?.toString()}
                    onChangeText={(val) => {
                        onValueChange(item, 'quantity', val);
                        onGetConvertedQty(item, val);
                    }}
                    style={[styles.input, { height: 45 }]}
                    outlineColor={item.errors?.quantity ? theme.colors.error : theme.colors.outline}
                    activeOutlineColor={item.errors?.quantity ? theme.colors.error : theme.colors.primary}
                    dense
                />
                {item.errors?.quantity && (
                    <Text style={{ color: theme.colors.error, fontSize: 11, marginTop: -4, marginBottom: 8 }}>
                        {item.errors.quantity}
                    </Text>
                )}
            </View>
        </Surface>
    );
};

const localStyles = StyleSheet.create({
    qtyGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 8,
    },
    qtyItem: {
        flex: 1,
    },
    qtyLabel: {
        fontSize: 10,
        color: '#64748B',
        textTransform: 'uppercase',
        marginBottom: 2,
    },
    qtyValue: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1E293B',
    },
    conversionInfo: {
        backgroundColor: '#F1F5F9',
        padding: 8,
        borderRadius: 8,
        marginTop: 8,
    },
    conversionText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#64748B',
        textAlign: 'right',
    }
});

export default ReceiveTransferItemCard;
