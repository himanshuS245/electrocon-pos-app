import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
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
import useAllowNegativeStock from '@/src/hooks/useAllowNegativeStock';

interface SalesOrderItemCardProps {
    item: any;
    mode: 'view' | 'edit';
    onItemChange?: (item: any, field: string, value: any) => void;
    onDelete?: (id: any) => void;
    onScanPress?: (item: any) => void;
    scannedCodeCount?: number;
    showScanButton?: boolean;
    isSameState: boolean;
    errors?: any;
    config?: any;
    onGetConvertedQty?: (item: any) => void;
    /** Global SO: show store selector per item */
    isGlobalSo?: boolean;
    storeOptions?: { label: string; value: any; store_name?: string; company_name?: string; company_id?: any }[];
}

const isIntegerQty = (qty: any) => {
    const num = Number(qty);
    if (!Number.isFinite(num) || num <= 0) return false;
    return Math.abs(num - Math.round(num)) < 1e-9;
};

const SalesOrderItemCard: React.FC<SalesOrderItemCardProps> = ({
    item,
    mode,
    onItemChange,
    onDelete,
    onScanPress,
    scannedCodeCount = 0,
    showScanButton = false,
    isSameState,
    errors = {},
    config = {},
    onGetConvertedQty,
    isGlobalSo = false,
    storeOptions = [],
}) => {
    const isEdit = mode === 'edit';
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
    const selectedTheme = useSelector(userTheme);
    const p = useSelector(currentScreenLangData('products'));
    const t = useSelector(currentScreenLangData('sales'));
    const c = useSelector(currentScreenLangData('common'));
    const allowNegativeStock = useAllowNegativeStock();

    const allImages = [...(item.variant_image || []), ...(item.product_image || [])];
    const dataKey = item.store_stock_id || item.variant_id;

    const isVisible = (field: string) => config[field] !== 'hide';

    const getIndicatorColor = () => {
        if (allowNegativeStock) return theme.colors.success;
        const quantity = Number(item.converted_qty || item.quantity || 0);
        const storeStock = Number(item.store_stock_quantity || 0);
        if (storeStock === 0) return theme.colors.error;
        if (storeStock < quantity) return '#EAB308';
        return theme.colors.success;
    };

    return (
        <Surface style={styles.card} elevation={1} >
            <View style={styles.header}>
                {isVisible('image') && (
                    <DataTableImage
                        images={allImages}
                        containerStyle={styles.productImage}
                        onPress={() => handleImageClick(allImages)}
                    />
                )}
                <View style={styles.productInfo}>
                    {isVisible('product_name') && (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: getIndicatorColor(), marginRight: 6 }} />
                            <Text style={[styles.productName, { flex: 1 }]}>{item.product_variant_name} ({item.hsn_code || '-'})</Text>
                        </View>
                    )}
                    {isVisible('store_qty') && item.store_stock_quantity !== undefined && (
                        <Text style={styles.viewValue}>
                            {t.store_qty}: {item.is_decimal_allow ? Number(item.store_stock_quantity || 0).toFixed(2) : Math.floor(Number(item.store_stock_quantity || 0))} {item.base_uom_code || ''}
                        </Text>
                    )}
                    <Text style={styles.gstRate}>{t.gstin || 'GST'}: {item.gst_rate}%</Text>
                </View>
                {isVisible('item_total') && (
                    <View style={styles.totalSection}>
                        <Text style={styles.itemTotalLabel}>{t.item_total}</Text>
                        <Text style={styles.itemTotalValue}>{Utils.RupeesDisplay(item.total)}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                            {showScanButton && (() => {
                                const qtyVal = Number(item.quantity || 0);
                                const decimalBlocked = qtyVal > 0 && !isIntegerQty(qtyVal);
                                const disabled = isEdit && (qtyVal <= 0 || (decimalBlocked && scannedCodeCount === 0));
                                const complete = !decimalBlocked && qtyVal > 0 && scannedCodeCount === Math.round(qtyVal);
                                return (
                                    <TouchableOpacity
                                        onPress={() => onScanPress?.(item)}
                                        disabled={disabled}
                                        style={{
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            gap: 4,
                                            paddingHorizontal: 7,
                                            paddingVertical: 4,
                                            borderRadius: 6,
                                            borderWidth: 1,
                                            borderColor: complete ? '#16A34A' : '#CBD5E1',
                                            backgroundColor: complete ? '#F0FDF4' : '#F8FAFC',
                                            opacity: disabled ? 0.45 : 1,
                                        }}
                                    >
                                        <MaterialCommunityIcons
                                            name="qrcode-scan"
                                            size={14}
                                            color={complete ? '#16A34A' : '#334155'}
                                        />
                                        {scannedCodeCount > 0 && (
                                            <Text style={{ fontSize: 11, fontWeight: '700', color: complete ? '#16A34A' : '#334155' }}>
                                                {scannedCodeCount}/{!decimalBlocked ? Math.round(qtyVal) : '-'}
                                            </Text>
                                        )}
                                    </TouchableOpacity>
                                );
                            })()}
                            {isEdit && (
                                <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete?.(dataKey)}>
                                    <MaterialCommunityIcons name="delete-outline" size={20} color={theme.colors.error} />
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                )}
            </View>

            <Divider style={styles.divider} />

            {isEdit ? (
                <View style={styles.gridEditContainer}>
                    {isVisible('quantity') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{t.so_qty || 'Qty'}</Text>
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
                                <Text style={{ color: theme.colors.error, fontSize: 10, marginTop: 4 }}>
                                    {item.errors.quantity}
                                </Text>
                            )}
                        </View>
                    )}
                    {isVisible('price') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{t.price_excl_gst || 'Price (Excl. GST)'}</Text>
                            <InputNumber
                                label=""
                                value={item.selling_price}
                                onChangeText={(val) => onItemChange?.(item, 'selling_price', val)}
                                placeholder="0.00"
                                error={errors[`${dataKey}_selling_price`]}
                                style={{ height: 38, backgroundColor: '#fff' }}
                            />
                        </View>
                    )}
                    {isVisible('incl_price') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{t.price_incl_gst || 'Price (Incl. GST)'}</Text>
                            <InputNumber
                                label=""
                                value={item.incl_price}
                                onChangeText={(val) => onItemChange?.(item, 'incl_price', val)}
                                placeholder="0.00"
                                error={errors[`${dataKey}_selling_price`]}
                                style={{ height: 38, backgroundColor: '#fff' }}
                            />
                        </View>
                    )}
                    {isVisible('uom') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{c.uom || 'UOM'}</Text>
                            <CustomDropdown
                                options={(item.allowUoms || []).map((uom: any) => ({
                                    label: uom.uom_code,
                                    value: uom.uom_id
                                }))}
                                value={item.uom_id}
                                onSelect={(val) => {
                                    onItemChange?.(item, 'uom_id', val);
                                    onGetConvertedQty?.({ ...item, uom_id: val });
                                }}
                                placeholder={c.select_uom || 'Select UOM'}
                                containerStyle={{ marginVertical: 0 }}
                                style={{ height: 38, minHeight: 38 }}
                            />
                        </View>
                    )}
                    {isVisible('discount') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{t.discount || 'Disc. Type'}</Text>
                            <View style={[styles.discountTypeToggle, { height: 38, marginTop: 0 }]}>
                                <TouchableOpacity
                                    style={[
                                        styles.discountTypeBtn,
                                        item.discount_type === 'percent' && { backgroundColor: selectedTheme?.primary || theme.colors.primary }
                                    ]}
                                    onPress={() => onItemChange?.(item, 'discount_type', 'percent')}
                                >
                                    <Text style={[
                                        styles.discountTypeText,
                                        item.discount_type === 'percent' && styles.discountTypeTextActive
                                    ]}>%</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[
                                        styles.discountTypeBtn,
                                        item.discount_type === 'fixed' && { backgroundColor: selectedTheme?.primary || theme.colors.primary }
                                    ]}
                                    onPress={() => onItemChange?.(item, 'discount_type', 'fixed')}
                                >
                                    <Text style={[
                                        styles.discountTypeText,
                                        item.discount_type === 'fixed' && styles.discountTypeTextActive
                                    ]}>₹</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                    {isVisible('total_discount') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{t.total_discount || 'Discount'}</Text>
                            <InputNumber
                                label=""
                                value={item.discount_value}
                                onChangeText={(val) => onItemChange?.(item, 'discount_value', val)}
                                placeholder="0.00"
                                error={errors[`${dataKey}_discount_value`]}
                                style={{ height: 38, backgroundColor: '#fff' }}
                            />
                        </View>
                    )}
                    {/* Global SO: Store selector per item */}
                    {isGlobalSo && storeOptions.length > 0 && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{t.store || 'Store'}</Text>
                            {item.store_stock_id ? (
                                <View style={{ height: 38, justifyContent: 'center', backgroundColor: '#F8FAFC', borderRadius: 8, paddingHorizontal: 10, borderWidth: 1, borderColor: '#E2E8F0' }}>
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#1E293B' }} numberOfLines={1}>
                                        {item.store_name || storeOptions.find((s: any) => s.value === item.store_id)?.store_name || '-'}
                                    </Text>
                                </View>
                            ) : (
                                <CustomDropdown
                                    options={storeOptions}
                                    value={item.store_id}
                                    onSelect={(val) => {
                                        const selected = storeOptions.find((s: any) => s.value === val);
                                        onItemChange?.({ ...item, store_id: val, store_name: selected?.store_name || '' }, 'store_id', val);
                                    }}
                                    placeholder={t.select_store || 'Select Store'}
                                    searchable
                                    containerStyle={{ marginVertical: 0 }}
                                    style={{ height: 38, minHeight: 38 }}
                                />
                            )}
                        </View>
                    )}
                </View>
            ) : (
                <View style={styles.viewGrid}>
                    {isVisible('quantity') && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.so_qty || 'Qty'}</Text>
                            <Text style={styles.viewValue}>
                                {item.is_decimal_allow ? Number(item.quantity || 0).toFixed(2) : Math.floor(Number(item.quantity || 0))} {item.uom_code}
                            </Text>
                        </View>
                    )}
                    {isVisible('price') && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.price_excl_gst || 'Price (Excl. GST)'}</Text>
                            <Text style={styles.viewValue}>{Utils.RupeesDisplay(item.selling_price)}</Text>
                        </View>
                    )}
                    {isVisible('incl_price') && item.incl_price !== undefined && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.price_incl_gst || 'Price (Incl. GST)'}</Text>
                            <Text style={styles.viewValue}>{Utils.RupeesDisplay(item.incl_price)}</Text>
                        </View>
                    )}
                    {isVisible('discount') && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.discount || 'Disc.'}</Text>
                            <Text style={styles.viewValue}>{Utils.RupeesDisplay(item.discount_amt)}</Text>
                        </View>
                    )}
                    {isVisible('charges') && Number(item.charges || 0) > 0 && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.charges || 'Charges'}</Text>
                            <Text style={[styles.viewValue, { color: selectedTheme?.primary || theme.colors.primary }]}>
                                +{Utils.RupeesDisplay(item.charges)}
                            </Text>
                        </View>
                    )}
                    {isGlobalSo && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.store || 'Store'}</Text>
                            <Text style={styles.viewValue}>{item.store_name || '-'}</Text>
                        </View>
                    )}
                </View>
            )}

            <View style={styles.taxSummary}>
                {isVisible('sub_total') && (
                    <View style={styles.taxRow}>
                        <Text style={styles.taxLabel}>{t.sub_total}</Text>
                        <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.sub_total)}</Text>
                    </View>
                )}
                {isVisible('discount') && (
                    <View style={styles.taxRow}>
                        <Text style={[styles.taxLabel, { color: theme.colors.error }]}>{t.discount}</Text>
                        <Text style={[styles.taxValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(item.discount_amt)}</Text>
                    </View>
                )}
                {Number(item.vip_discount_amt || 0) > 0 && (
                    <View style={styles.taxRow}>
                        <Text style={[styles.taxLabel, { color: theme.colors.error }]}>{t.vip_discount || 'VIP Discount'}</Text>
                        <Text style={[styles.taxValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(item.vip_discount_amt)}</Text>
                    </View>
                )}
                {isVisible('charges') && Number(item.charges || 0) > 0 && (
                    <View style={styles.taxRow}>
                        <Text style={[styles.taxLabel, { color: selectedTheme?.primary || theme.colors.primary }]}>{t.charges || 'Charges'}</Text>
                        <Text style={[styles.taxValue, { color: selectedTheme?.primary || theme.colors.primary }]}>+{Utils.RupeesDisplay(item.charges)}</Text>
                    </View>
                )}
                {isVisible('taxable_amt') && (
                    <View style={styles.taxRow}>
                        <Text style={styles.taxLabel}>{t.taxable_amt}</Text>
                        <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.taxable_amt)}</Text>
                    </View>
                )}
                {isGlobalSo ? (
                    // Global SO: show single combined GST (matches web GlobalSO.jsx)
                    isVisible('gst') && (
                        <View style={styles.taxRow}>
                            <Text style={styles.taxLabel}>
                                {t.gst || 'GST'} ({Number(item.gst_rate || 0)}%)
                            </Text>
                            <Text style={styles.taxValue}>
                                {Number(item.gst_amt || 0) > 0
                                    ? Utils.RupeesDisplay(item.gst_amt)
                                    : `${Number(item.gst_rate || 0)}%`}
                            </Text>
                        </View>
                    )
                ) : isSameState ? (
                    // Regular / Direct SO intrastate: show CGST + SGST
                    <>
                        {isVisible('cgst') && (
                            <View style={styles.taxRow}>
                                <Text style={styles.taxLabel}>{t.cgst} ({Number(item.gst_rate / 2)}%)</Text>
                                <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.cgst_amt || 0)}</Text>
                            </View>
                        )}
                        {isVisible('sgst') && (
                            <View style={styles.taxRow}>
                                <Text style={styles.taxLabel}>{t.sgst} ({Number(item.gst_rate / 2)}%)</Text>
                                <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.sgst_amt || 0)}</Text>
                            </View>
                        )}
                    </>
                ) : (
                    // Regular / Direct SO interstate: show IGST
                    isVisible('igst') && (
                        <View style={styles.taxRow}>
                            <Text style={styles.taxLabel}>{t.igst} ({Number(item.gst_rate)}%)</Text>
                            <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.igst_amt || 0)}</Text>
                        </View>
                    )
                )}
            </View>
            <ImagePreviewModal
                visible={imagePreview.visible}
                images={imagePreview.images}
                currentIndex={imagePreview.index}
                onClose={closeImagePreview}
            />
        </Surface >
    );
};

export default SalesOrderItemCard;
