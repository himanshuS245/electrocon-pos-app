import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Divider, Surface } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import InputNumber from '@components/InputNumber';
import DataTableImage from '@components/DataTableImage';
import { Utils } from '@services';
import { theme } from '@theme';
import { useSelector } from 'react-redux';
import { currentScreenLangData, userTheme } from '@/src/store';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import { commonItemCardStyles as styles } from '@/src/styles/common-item-card-styles';
import useAllowNegativeStock from '@/src/hooks/useAllowNegativeStock';

interface DCItemCardProps {
    item: any;
    mode: 'view' | 'edit' | 'add';
    onItemChange?: (item: any, field: string, value: any) => void;
    onDelete?: (item: any) => void;
    onScanPress?: (item: any) => void;
    scannedCodeCount?: number;
    showScanButton?: boolean;
    config?: any;
    errors?: any;
}

const isIntegerQty = (qty: any) => {
    const num = Number(qty);
    if (!Number.isFinite(num) || num <= 0) return false;
    return Math.abs(num - Math.round(num)) < 1e-9;
};

const DCItemCard: React.FC<DCItemCardProps> = ({
    item,
    mode,
    onItemChange,
    onDelete,
    onScanPress,
    scannedCodeCount = 0,
    showScanButton = false,
    config = {},
    errors = {}
}) => {
    const isEdit = mode !== 'view';
    const allowNegativeStock = useAllowNegativeStock();
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
    const selectedTheme = useSelector(userTheme);
    const p = useSelector(currentScreenLangData('products'));
    const t = useSelector(currentScreenLangData('delivery_challan'));
    const c = useSelector(currentScreenLangData('common'));

    const allImages = [...(item.variant_image || []), ...(item.product_image || [])];

    const isVisible = (field: string) => config[field] !== 'hide';

    const getIndicatorColor = () => {
        if (allowNegativeStock) return theme.colors.success;
        const deliveryQty = Number(item.delivery_qty || 0);
        const storeStock = Number(item.available_quantity || 0);
        if (storeStock === 0) return theme.colors.error;
        if (storeStock < deliveryQty) return '#EAB308';
        return theme.colors.success;
    };

    return (
        <Surface style={[styles.card, { marginHorizontal: mode === 'add' ? 0 : 16 }]} elevation={1}>
            <View style={styles.header}>
                {isVisible('image') && (
                    <DataTableImage
                        images={allImages}
                        containerStyle={styles.productImage}
                        onPress={() => handleImageClick(allImages)}
                    />
                )}
                <View style={styles.productInfo}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: getIndicatorColor(), marginRight: 6 }} />
                        <Text style={[styles.productName, { flex: 1 }]}>
                            {item.item_name || item.product_variant_name || item.variant_name} ({item.hsn_code})
                        </Text>
                    </View>
                    {item.so_number && <Text style={styles.poNumber}>{t.so_number || 'SO#'}: {item.so_number}</Text>}
                </View>
                <View style={styles.totalSection}>
                    <Text style={styles.itemTotalLabel}>{t.total || 'Total'}</Text>
                    <Text style={styles.itemTotalValue}>{Utils.RupeesDisplay(item.total)}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                        {showScanButton && (() => {
                            const qtyVal = Number(item.delivery_qty || 0);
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
                            <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete?.(item)}>
                                <MaterialCommunityIcons name="delete-outline" size={20} color={theme.colors.error} />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>

            <Divider style={styles.divider} />

            {/* Main Info Grid */}
            <View style={styles.infoRow}>
                <View style={styles.infoCol}>
                    <Text style={styles.infoLabel}>{t.so_qty || 'SO Qty'}</Text>
                    <Text style={styles.infoValue}>{Utils.QUANTITY_DECIMAL(item.so_quantity)} {item.uom_code || c.uom}</Text>
                </View>
                <View style={styles.infoCol}>
                    <Text style={styles.infoLabel}>{t.delivered_qty || 'Delivered'}</Text>
                    <Text style={styles.infoValue}>{Utils.QUANTITY_DECIMAL(item.delivered_quantity)} {item.uom_code || c.uom}</Text>
                </View>
                <View style={styles.infoCol}>
                    <Text style={styles.infoLabel}>{t.store_qty || 'Store Qty'}</Text>
                    <Text style={[styles.infoValue, { color: Number(item.available_quantity || 0) === 0 ? theme.colors.error : '#334155' }]}>
                        {Utils.QUANTITY_DECIMAL(item.available_quantity)} {item.base_uom_code}
                    </Text>
                </View>
            </View>

            {isEdit ? (
                <View style={styles.itemEditRow}>
                    <View style={styles.itemEditCol}>
                        <Text style={styles.fieldLabel}>{t.delivery_qty || 'Delivery Qty'}</Text>
                        <InputNumber
                            label=""
                            value={item.delivery_qty}
                            onChangeText={(val) => onItemChange?.(item, 'delivery_qty', val)}
                            placeholder="0"
                            allowDecimal={item.is_decimal_allow}
                            error={!!item.errors?.delivery_qty}
                            style={{ height: 38, backgroundColor: '#fff' }}
                        />
                        {item.errors?.delivery_qty && (
                            <Text style={styles.errorText}>{item.errors.delivery_qty}</Text>
                        )}
                    </View>
                    <View style={styles.itemEditCol}>
                        <Text style={styles.fieldLabel}>{t.price || 'Price'}</Text>
                        <View style={{ height: 38, justifyContent: 'center' }}>
                            <Text style={[styles.viewValue, { marginTop: 0 ,marginBottom:10}]}>{Utils.RupeesDisplay(item.price)}</Text>
                        </View>
                    </View>
                    <View style={styles.itemEditCol}>
                        <Text style={styles.fieldLabel}>{c.uom || 'UOM'}</Text>
                        <View style={{ height: 38, justifyContent: 'center' }}>
                            <Text style={[styles.viewValue, { marginTop: 0 ,marginBottom:10}]}>{item.uom_code || '-'}</Text>
                        </View>
                    </View>
                </View>
            ) : (
                <View style={styles.viewGrid}>
                    <View style={styles.viewItem}>
                        <Text style={styles.viewLabel}>{t.delivery_qty || 'Delivery Qty'}</Text>
                        <Text style={styles.viewValue}>{Utils.QUANTITY_DECIMAL(item.delivery_qty)} {item.uom_code || c.uom}</Text>
                    </View>
                    <View style={styles.viewItem}>
                        <Text style={styles.viewLabel}>{t.price || 'Price'}</Text>
                        <Text style={styles.viewValue}>{Utils.RupeesDisplay(item.price)}</Text>
                    </View>
                    <View style={styles.viewItem}>
                        <Text style={styles.viewLabel}>{c.uom || 'UOM'}</Text>
                        <Text style={styles.viewValue}>{item.uom_code || '-'}</Text>
                    </View>
                </View>
            )}

            {/* Tax Summary */}
            <View style={styles.taxSummary}>
                <View style={styles.taxRow}>
                    <Text style={styles.taxLabel}>{t.sub_total || 'Sub Total'}</Text>
                    <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.sub_total)}</Text>
                </View>
                {Number(item.discount_amt || 0) > 0 && (
                    <View style={styles.taxRow}>
                        <Text style={[styles.taxLabel, { color: theme.colors.error }]}>{t.discount || 'Discount'}</Text>
                        <Text style={[styles.taxValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(item.discount_amt)}</Text>
                    </View>
                )}
                {Number(item.vip_discount_amt || 0) > 0 && (
                    <View style={styles.taxRow}>
                        <Text style={[styles.taxLabel, { color: theme.colors.error }]}>{t.vip_discount || 'VIP Discount'}</Text>
                        <Text style={[styles.taxValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(item.vip_discount_amt)}</Text>
                    </View>
                )}
                <View style={styles.taxRow}>
                    <Text style={styles.taxLabel}>{t.taxable_amt || 'Taxable'}</Text>
                    <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.taxable_amt)}</Text>
                </View>
                <View style={styles.taxRow}>
                    <Text style={styles.taxLabel}>{t.cgst || 'CGST'} ({Number(item.cgst_rate || 0).toFixed(2)}%)</Text>
                    <Text style={styles.taxValue}>
                        {Number(item.cgst_amt || 0) === 0 ? '-' : `${Utils.RupeesDisplay(item.cgst_amt || 0)}`}
                    </Text>
                </View>
                <View style={styles.taxRow}>
                    <Text style={styles.taxLabel}>{t.sgst || 'SGST'} ({Number(item.sgst_rate || 0).toFixed(2)}%)</Text>
                    <Text style={styles.taxValue}>
                        {Number(item.sgst_amt || 0) === 0 ? '-' : `${Utils.RupeesDisplay(item.sgst_amt || 0)}`}
                    </Text>
                </View>

                <View style={styles.taxRow}>
                    <Text style={styles.taxLabel}>{t.igst || 'IGST'} ({Number(item.igst_rate || 0).toFixed(2)}%)</Text>
                    <Text style={styles.taxValue}>
                        {Number(item.igst_amt || 0) === 0 ? '-' : `${Utils.RupeesDisplay(item.igst_amt || 0)}`}
                    </Text>
                </View>
            </View>

            <ImagePreviewModal
                visible={imagePreview.visible}
                images={imagePreview.images}
                currentIndex={imagePreview.index}
                onClose={closeImagePreview}
            />
        </Surface>
    );
};

export default DCItemCard;
