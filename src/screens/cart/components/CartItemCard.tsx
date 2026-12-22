import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Divider, Surface } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import InputNumber from '@components/InputNumber';
import CustomDropdown from '@components/CustomDropdown';
import DataTableImage from '@components/DataTableImage';
import { Utils } from '@services';
import { theme } from '@theme';
import { useSelector } from 'react-redux';
import { currentScreenLangData, userTheme } from '@/src/store';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import { commonItemCardStyles as styles } from '@/src/styles/common-item-card-styles';
import { inventoryStyles } from '@/src/styles/inventory-styles';

interface CartItemCardProps {
    item: any;
    mode: 'view' | 'edit' | 'add';
    onItemChange?: (item: any, field: string, value: any) => void;
    onDelete?: (id: any) => void;
    isSameState: boolean;
    errors?: any;
    config?: any;
    onGetConvertedQty?: (item: any) => void;
    storeOptions?: { label: string; value: any }[];
}

const CartItemCard: React.FC<CartItemCardProps> = ({
    item,
    mode,
    onItemChange,
    onDelete,
    isSameState,
    errors = {},
    config = {},
    onGetConvertedQty,
    storeOptions = []
}) => {
    const isEdit = mode !== 'view';
    const p = useSelector(currentScreenLangData('products'));
    const t = useSelector(currentScreenLangData('cart'));
    const s = useSelector(currentScreenLangData('sales'));
    const c = useSelector(currentScreenLangData('common'));
    const dataKey = item.cart_items_id || item.variant_id;

    const isVisible = (field: string) => config[field] !== 'hide';
    const storeLabel = item.store_name || storeOptions?.find((st: any) => st.value === item.store_id)?.label;

    return (
        <Surface style={styles.card} elevation={1} >
            <View style={styles.header}>
                <View style={styles.productInfo}>
                    {isVisible('product_name') && (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={styles.productName}>{item.product_variant_name} ({item.hsn_code || '-'})</Text>
                        </View>
                    )}
                    {isVisible('store_name') && storeLabel ? (
                        <Text style={[styles.viewValue, { color: '#4B5563', fontWeight: '500', marginTop: 2 }]}>
                            {t.store || s.store || 'Store'}: <Text style={{ fontWeight: 'bold' }}>{storeLabel}</Text>
                        </Text>
                    ) : null}
                    {isVisible('store_qty') && item.store_quantity !== undefined && (
                        <Text style={styles.viewValue}>
                            {t.store_qty || 'Store Qty'}: {Utils.QUANTITY_DECIMAL(item.store_quantity)} {item.base_uom_code || ''}
                        </Text>
                    )}
                </View>
                {isVisible('item_total') && (
                    <View style={styles.totalSection}>
                        <Text style={styles.itemTotalLabel}>{t.total_price || 'Total'}</Text>
                        <Text style={styles.itemTotalValue}>{Utils.RupeesDisplay(item.total)}</Text>
                        {isEdit && (
                            <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete?.(dataKey)}>
                                <MaterialCommunityIcons name="delete-outline" size={20} color={theme.colors.error} />
                            </TouchableOpacity>
                        )}
                    </View>
                )}
            </View>

            <Divider style={styles.divider} />

            {isEdit ? (
                <View style={{ marginTop: 4 }}>
                    <View style={[styles.itemEditRow, { alignItems: 'flex-start' }]}>
                        {isVisible('quantity') && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.fieldLabel}>{t.quantity || 'Qty'}</Text>
                                <InputNumber
                                    label=""
                                    value={item.quantity}
                                    onChangeText={(val) => {
                                        onItemChange?.(item, 'quantity', val);
                                        onGetConvertedQty?.({ ...item, quantity: val });
                                    }}
                                    placeholder="0"
                                    allowDecimal={item.is_decimal_allow}
                                    error={errors[`${dataKey}_quantity`] || item.errors?.quantity}
                                    style={{ height: 38, backgroundColor: '#fff' }}
                                />
                                {item.errors?.quantity && (
                                    <Text style={styles.errorText}>
                                        {item.errors.quantity}
                                    </Text>
                                )}
                            </View>
                        )}
                        {isVisible('uom') && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.fieldLabel}>{c.uom || 'UOM'}</Text>
                                <CustomDropdown
                                    options={item.allowUoms?.map((u: any) => ({ label: u.uom_code, value: u.uom_id })) || []}
                                    value={item.uom_id || item.base_uom_id}
                                    onSelect={(val) => {
                                        onItemChange?.(item, 'uom_id', val);
                                        onGetConvertedQty?.({ ...item, uom_id: val });
                                    }}
                                    placeholder={c.uom || 'UOM'}
                                    error={errors[`${dataKey}_uom_id`]}
                                    containerStyle={{ marginVertical: 0 }}
                                />
                            </View>
                        )}
                        {isVisible('price') && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.fieldLabel}>{item.incl_price !== undefined ? (s.price_excl_gst || 'Price (Excl. GST)') : (t.price || 'Price')}</Text>
                                <Text style={[styles.viewValue, { height: 38, textAlignVertical: 'center', marginTop: 0 }]}>
                                    {Utils.RupeesDisplay(item.excl_price ?? item.price)}
                                </Text>
                            </View>
                        )}
                        {isVisible('price') && item.incl_price !== undefined && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.fieldLabel}>{s.price_incl_gst || 'Price (Incl. GST)'}</Text>
                                <Text style={[styles.viewValue, { height: 38, textAlignVertical: 'center', marginTop: 0 }]}>
                                    {Utils.RupeesDisplay(item.incl_price)}
                                </Text>
                            </View>
                        )}
                    </View>
                </View>
            ) : (
                <View style={styles.viewGrid}>
                    {isVisible('store_name') && storeLabel ? (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.store || s.store || 'Store'}</Text>
                            <Text style={styles.viewValue}>{storeLabel}</Text>
                        </View>
                    ) : null}
                    {isVisible('quantity') && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.quantity || 'Qty'}</Text>
                            <Text style={styles.viewValue}>
                                {Utils.QUANTITY_DECIMAL(item.quantity)} {item.uom_code}
                            </Text>
                        </View>
                    )}
                    {isVisible('uom') && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{c.uom}</Text>
                            <Text style={styles.viewValue}>{item.uom_code}</Text>
                        </View>
                    )}
                    {isVisible('price') && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.price || 'Price'}</Text>
                            <Text style={styles.viewValue}>{Utils.RupeesDisplay(item.price)}</Text>
                        </View>
                    )}
                </View>
            )}

            <View style={styles.taxSummary}>
                {isVisible('sub_total') && (
                    <View style={styles.taxRow}>
                        <Text style={styles.taxLabel}>{t.sub_total || 'Sub Total'}</Text>
                        <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.sub_total)}</Text>
                    </View>
                )}
                {isVisible('gst') && (
                    <View style={styles.taxRow}>
                        <Text style={styles.taxLabel}>{t.gst} ({Number(item.gst_rate)}%)</Text>
                        <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.gst_amt || 0)}</Text>
                    </View>
                )}
            </View>
        </Surface >
    );
};

export default CartItemCard;
