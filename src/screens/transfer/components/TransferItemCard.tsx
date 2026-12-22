import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Divider, Surface } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import InputNumber from '@components/InputNumber';
import CustomDropdown from '@components/CustomDropdown';
import { Utils } from '@services';
import { theme } from '@theme';
import { useSelector } from 'react-redux';
import { currentScreenLangData } from '@/src/store';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { commonItemCardStyles as styles } from '@/src/styles/common-item-card-styles';
import useAllowNegativeStock from '@/src/hooks/useAllowNegativeStock';

interface TransferItemCardProps {
    item: any;
    mode: 'view' | 'edit' | 'add';
    onItemChange?: (item: any, field: string, value: any) => void;
    onDelete?: (id: any) => void;
    onGetConvertedQty?: (item: any) => void;
    errors?: any;
    config?: any;
}

const TransferItemCard: React.FC<TransferItemCardProps> = ({
    item,
    mode,
    onItemChange,
    onDelete,
    onGetConvertedQty,
    errors = {},
    config = {},
}) => {
    const isEdit = mode !== 'view';
    const allowNegativeStock = useAllowNegativeStock();
    const t = useSelector(currentScreenLangData('transfer')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const dataKey = item.transfer_item_id || item.store_stock_id;

    const isVisible = (field: string) => config[field] !== 'hide';

    const getIndicatorColor = () => {
        if (allowNegativeStock) return theme.colors.success;
        const quantity = Number(item.converted_qty || item.quantity || 0);
        const storeStock = Number(item.store_quantity ?? item.store_stock_quantity ?? 0);
        if (storeStock === 0) return theme.colors.error;
        if (storeStock < quantity) return '#EAB308';
        return theme.colors.success;
    };

    return (
        <Surface style={styles.card} elevation={1}>
            <View style={styles.header}>
                <View style={styles.productInfo}>
                    {isVisible('product_variant_name') && (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: getIndicatorColor(), marginRight: 6 }} />
                            <Text style={[styles.productName, { flex: 1 }]}>
                                {item.product_variant_name} ({item.hsn_code || '-'})
                            </Text>
                        </View>
                    )}
                    {isVisible('store_quantity') && (
                        <Text style={styles.viewValue}>
                            {t.store_qty || 'Store Qty'}: {Utils.QUANTITY_DECIMAL(item.store_quantity)} {item.base_uom_code || ''}
                        </Text>
                    )}
                    {isVisible('purchase_price') && (
                        <Text style={styles.viewValue}>
                            {t.price || 'Price'}: {Utils.RupeesDisplay(item.purchase_price)}
                        </Text>
                    )}
                </View>
                {isEdit && (
                    <TouchableOpacity
                        style={styles.deleteBtn}
                        onPress={() => onDelete?.(item)}
                    >
                        <MaterialCommunityIcons
                            name="delete-outline"
                            size={22}
                            color={theme.colors.error}
                        />
                    </TouchableOpacity>
                )}
            </View>

            <Divider style={styles.divider} />

            {isEdit ? (
                <View>
                    <View style={[styles.itemEditRow, { alignItems: 'flex-start' }]}>
                        {isVisible('quantity') && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.fieldLabel}>{t.quantity || 'Quantity'}</Text>
                                <InputNumber
                                    label=""
                                    value={item.quantity}
                                    onChangeText={(val) => {
                                        onItemChange?.(item, 'quantity', val);
                                        onGetConvertedQty?.({ ...item, quantity: val });
                                    }}
                                    placeholder="0"
                                    allowDecimal={item.is_decimal_allow}
                                    error={errors?.quantity || item.errors?.quantity}
                                    style={{ height: 38, backgroundColor: '#fff' }}
                                    dense={true}
                                />
                                {(errors?.quantity || item.errors?.quantity) && (
                                    <Text style={styles.errorText}>
                                        {errors?.quantity || item.errors?.quantity}
                                    </Text>
                                )}
                            </View>
                        )}
                        {isVisible('uom_code') && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.fieldLabel}>{c.uom || 'UOM'}</Text>
                                <CustomDropdown
                                    options={item.allowUoms?.map((u: any) => ({ label: u.uom_code, value: u.uom_id })) || []}
                                    value={item.uom_id || item.base_uom_id}
                                    onSelect={(val) => {
                                        onItemChange?.(item, 'uom_id', val);
                                        onGetConvertedQty?.({ ...item, uom_id: val });
                                    }}
                                    placeholder={c.select_uom || 'Select UOM'}
                                    containerStyle={{ marginVertical: 0 }}
                                />
                            </View>
                        )}
                    </View>
                </View>
            ) : (
                <View style={styles.viewGrid}>
                    {isVisible('quantity') && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.quantity || 'Quantity'}</Text>
                            <Text style={styles.viewValue}>
                                {Utils.QUANTITY_DECIMAL(item.quantity)} {item.uom_code}
                            </Text>
                        </View>
                    )}
                    {isVisible('uom_code') && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{c.uom || 'UOM'}</Text>
                            <Text style={styles.viewValue}>{item.uom_code}</Text>
                        </View>
                    )}
                </View>
            )}
        </Surface>
    );
};

export default TransferItemCard;
