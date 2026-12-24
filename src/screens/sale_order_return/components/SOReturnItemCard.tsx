import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText as Text } from '@components/AppText';
import { Utils } from '@services';
import { theme } from '@theme';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import InputNumber from '@components/InputNumber';
import DataTableImage from '@components/DataTableImage';
import CustomDropdown from '@components/CustomDropdown';
import { IconButton, Surface } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { currentScreenLangData, userTheme } from '@/src/store';
import { commonItemCardStyles as styles } from '@/src/styles/common-item-card-styles';

interface SOReturnItemCardProps {
    item: any;
    mode: 'edit' | 'view';
    onItemChange: (item: any, field: string, value: any) => void;
    reasons: any[];
    isSameState: boolean;
    errors?: any;
    config?: any;
    onDelete?: (item: any) => void;
    onGetConvertedQty?: (item: any) => void;
    serialCount?: number;
    canEditSerial?: boolean;
    onOpenSerialModal?: (item: any) => void;
}

const SOReturnItemCard: React.FC<SOReturnItemCardProps> = ({
    item,
    mode,
    onItemChange,
    reasons,
    isSameState,
    errors = {},
    config = {},
    onDelete,
    onGetConvertedQty,
    serialCount = 0,
    canEditSerial = false,
    onOpenSerialModal
}) => {
    const qtyNum = Number(item.quantity || 0);
    const isIntQty = Number.isFinite(qtyNum) && qtyNum > 0 && Math.abs(qtyNum - Math.round(qtyNum)) < 1e-9;
    const isEdit = mode === 'edit';
    const selectedTheme = useSelector(userTheme);
    const t = useSelector(currentScreenLangData('sale_return'));

    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();

    const allImages = [...(item.variant_image || []), ...(item.product_image || [])];
    const reasonOptions = reasons.map(r => ({ label: r.reason_name || r.reason, value: r.reason_id }));
    const uomOptions = (item.allowUoms || []).map((u: any) => ({ label: u.uom_code, value: u.uom_id }));

    const isVisible = (field: string) => config[field] !== 'hide';

    if (!isEdit) {
        // Fallback view-only mode layout
        return (
            <Surface style={localStyles.card} elevation={1}>
                <View style={styles.header}>
                    {isVisible('product_image') && (
                        <DataTableImage
                            images={allImages}
                            containerStyle={styles.productImage}
                            onPress={() => handleImageClick(allImages)}
                        />
                    )}
                    <View style={styles.productInfo}>
                        {isVisible('product_name') && (
                            <Text style={styles.productName} numberOfLines={2}>
                                {item.product_variant_name} ({item.hsn_code || '-'})
                            </Text>
                        )}
                        <View style={styles.metaRow}>
                            {isVisible('dc_number') && (
                                <View style={styles.badge}>
                                    <Text style={styles.badgeText}>{item.dc_number || 'Direct'}</Text>
                                </View>
                            )}
                        </View>
                    </View>
                    {isVisible('net_payable') && (
                        <View style={styles.totalSection}>
                            <Text style={styles.itemTotalLabel}>{t.item_total}</Text>
                            <Text style={styles.itemTotalValue}>{Utils.RupeesDisplay(item.net_payable)}</Text>
                        </View>
                    )}
                </View>

                <View style={[localStyles.infoBlock, { marginTop: 8 }]}>
                    <View style={localStyles.infoItem}>
                        <Text style={localStyles.infoLabelText}>{t.uom}</Text>
                        <Text style={localStyles.infoValueText}>{item.uom_code}</Text>
                    </View>
                    <View style={localStyles.infoItem}>
                        <Text style={localStyles.infoLabelText}>{t.dc_qty || 'DC Qty'}</Text>
                        <Text style={localStyles.infoValueText}>{Utils.QUANTITY_DECIMAL(item.delivery_qty)} {item.dc_uom_code || item.uom_code}</Text>
                    </View>
                    <View style={localStyles.infoItem}>
                        <Text style={localStyles.infoLabelText}>{t.already_returned_qty || 'Returned'}</Text>
                        <Text style={localStyles.infoValueText}>{Utils.QUANTITY_DECIMAL(item.already_returned_qty)} {item.base_uom_code}</Text>
                    </View>
                    <View style={localStyles.infoItem}>
                        <Text style={localStyles.infoLabelText}>{t.return_qty}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={localStyles.infoValueText}>{Utils.QUANTITY_DECIMAL(item.quantity)} {item.uom_code}</Text>
                            {onOpenSerialModal && (serialCount > 0 || (canEditSerial && isIntQty)) && (
                                <TouchableOpacity
                                    onPress={() => onOpenSerialModal(item)}
                                    style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        gap: 3,
                                        paddingHorizontal: 6,
                                        paddingVertical: 2,
                                        borderRadius: 6,
                                        borderWidth: 1,
                                        borderColor: serialCount > 0 ? '#93C5FD' : '#CBD5E1',
                                        backgroundColor: serialCount > 0 ? '#EFF6FF' : '#FFFFFF',
                                    }}
                                >
                                    <MaterialCommunityIcons name="qrcode" size={14} color={serialCount > 0 ? '#1D4ED8' : '#475569'} />
                                    {serialCount > 0 && <Text style={{ fontSize: 10, fontWeight: '700', color: '#1D4ED8' }}>{serialCount}</Text>}
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                    <View style={localStyles.infoItem}>
                        <Text style={localStyles.infoLabelText}>{t.price}</Text>
                        <Text style={localStyles.infoValueText}>{Utils.RupeesDisplay(item.unit_price)}</Text>
                    </View>
                    {Number(item.vip_discount_amt || 0) > 0 && (
                        <View style={localStyles.infoItem}>
                            <Text style={[localStyles.infoLabelText, { color: theme.colors.error }]}>{t.vip_discount || 'VIP Discount'}</Text>
                            <Text style={[localStyles.infoValueText, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(item.vip_discount_amt)}</Text>
                        </View>
                    )}
                </View>

                <ImagePreviewModal
                    visible={imagePreview.visible}
                    images={imagePreview.images}
                    currentIndex={imagePreview.index}
                    onClose={closeImagePreview}
                />
            </Surface>
        );
    }

    return (
        <Surface style={localStyles.card} elevation={1}>
            {/* Header: Product Details */}
            <View style={styles.header}>
                {isVisible('product_image') && (
                    <DataTableImage
                        images={allImages}
                        containerStyle={styles.productImage}
                        onPress={() => handleImageClick(allImages)}
                    />
                )}
                <View style={styles.productInfo}>
                    {isVisible('product_name') && (
                        <Text style={styles.productName} numberOfLines={2}>
                            {item.product_variant_name} ({item.hsn_code || '-'})
                        </Text>
                    )}
                    <View style={styles.metaRow}>
                        {isVisible('dc_number') && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{item.dc_number || 'Direct'}</Text>
                            </View>
                        )}
                    </View>
                </View>
                {isVisible('net_payable') && (
                    <View style={styles.totalSection}>
                        <View style={{ flexDirection: 'column', alignItems: 'flex-end' }}>
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={styles.itemTotalLabel}>{t.item_total}</Text>
                                <Text style={styles.itemTotalValue}>{Utils.RupeesDisplay(item.net_payable)}</Text>
                            </View>
                            {onDelete && (
                                <IconButton
                                    icon="delete-outline"
                                    iconColor={theme.colors.error}
                                    size={22}
                                    onPress={() => onDelete(item)}
                                    style={{ marginLeft: 4, marginRight: -8, marginTop: 4, marginBottom: 0 }}
                                />
                            )}
                        </View>
                    </View>
                )}
            </View>

            {/* Read-only DC Qty and Returned Row */}
            <View style={[localStyles.infoBlock, { marginTop: 8 }]}>
                {isVisible('received_qty') && (
                    <View style={localStyles.infoItem}>
                        <Text style={localStyles.infoLabelText}>{t.dc_qty || 'DC Qty'}</Text>
                        <Text style={localStyles.infoValueText}>{Utils.QUANTITY_DECIMAL(item.delivery_qty)} {item.dc_uom_code || item.uom_code}</Text>
                    </View>
                )}
                {isVisible('already_returned_qty') && (
                    <View style={localStyles.infoItem}>
                        <Text style={localStyles.infoLabelText}>{t.already_returned_qty || 'Returned'}</Text>
                        <Text style={[localStyles.infoValueText, Number(item.already_returned_qty) > 0 && { color: theme.colors.error }]}>
                            {Utils.QUANTITY_DECIMAL(item.already_returned_qty)} {item.base_uom_code}
                        </Text>
                    </View>
                )}
            </View>

            {/* Row 1 inputs: UOM, Return Qty, Price */}
            <View style={localStyles.row}>
                {isVisible('uom_code') && (
                    <View style={{ flex: 1 }}>
                        <Text style={localStyles.customLabel}>{t.uom || 'UOM'}</Text>
                        <CustomDropdown
                            options={uomOptions}
                            value={item.uom_id || item.base_uom_id}
                            onSelect={(val) => {
                                onItemChange?.(item, 'uom_id', val);
                                onGetConvertedQty?.({ ...item, uom_id: val });
                            }}
                            placeholder={t.uom}
                            dense={true}
                            style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                            containerStyle={{ marginVertical: 0 }}
                        />
                    </View>
                )}
                {isVisible('quantity') && (
                    <View style={{ flex: 1 }}>
                        <Text style={localStyles.customLabel}>{t.return_qty || 'Return Qty'}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <View style={{ flex: 1 }}>
                                <InputNumber
                                    label=""
                                    value={item.quantity}
                                    onChangeText={(val) => {
                                        onItemChange?.(item, 'quantity', val);
                                        onGetConvertedQty?.({ ...item, quantity: val });
                                    }}
                                    placeholder="0"
                                    dense={true}
                                    allowDecimal={Utils.getAllowDecimal(item)}
                                    error={errors[`${item.dc_item_id}_${item.variant_id}_quantity`] || item.errors?.quantity}
                                    style={localStyles.customInput}
                                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                />
                            </View>
                            {onOpenSerialModal && (
                                <TouchableOpacity
                                    disabled={!isIntQty}
                                    onPress={() => onOpenSerialModal(item)}
                                    style={{
                                        height: 38,
                                        minWidth: 34,
                                        paddingHorizontal: 6,
                                        borderRadius: 8,
                                        borderWidth: 1,
                                        borderColor: !isIntQty ? '#E2E8F0' : (serialCount > 0 ? '#93C5FD' : '#CBD5E1'),
                                        backgroundColor: !isIntQty ? '#F8FAFC' : (serialCount > 0 ? '#EFF6FF' : '#FFFFFF'),
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 2,
                                    }}
                                >
                                    <MaterialCommunityIcons
                                        name="qrcode"
                                        size={16}
                                        color={!isIntQty ? '#94A3B8' : (serialCount > 0 ? '#1D4ED8' : '#475569')}
                                    />
                                    {serialCount > 0 && (
                                        <Text style={{ fontSize: 10, fontWeight: '700', color: '#1D4ED8' }}>{serialCount}</Text>
                                    )}
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                )}
                {isVisible('unit_price') && (
                    <View style={{ flex: 1 }}>
                        <Text style={localStyles.customLabel}>{t.price || 'Price'}</Text>
                        <InputNumber
                            label=""
                            value={item.unit_price}
                            onChangeText={(val) => onItemChange?.(item, 'unit_price', val)}
                            placeholder="0.00"
                            disabled={true}
                            dense={true}
                            allowDecimal={true}
                            style={localStyles.customInput}
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                        />
                    </View>
                )}
            </View>

            {/* Row 2 inputs: Discount Type (Type), Reason */}
            <View style={localStyles.row}>
                {isVisible('discount_type') && (
                    <View style={{ flex: 1 }}>
                        <Text style={localStyles.customLabel}>{t.discount_type || 'Type'}</Text>
                        <View style={localStyles.discountTypeToggle}>
                            <View style={[localStyles.discountTypeBtn, item.discount_type === 'percent' && { backgroundColor: selectedTheme.primary }]}>
                                <Text style={[localStyles.discountTypeText, item.discount_type === 'percent' && localStyles.discountTypeTextActive]}>%</Text>
                            </View>
                            <View style={[localStyles.discountTypeBtn, item.discount_type === 'fixed' && { backgroundColor: selectedTheme.primary }]}>
                                <Text style={[localStyles.discountTypeText, item.discount_type === 'fixed' && localStyles.discountTypeTextActive]}>₹</Text>
                            </View>
                        </View>
                    </View>
                )}
                {isVisible('reason_name') && (
                    <View style={{ flex: 2 }}>
                        <Text style={localStyles.customLabel}>{t.reason || 'Reason'}</Text>
                        <CustomDropdown
                            options={reasonOptions}
                            value={item.reason_id}
                            onSelect={(val) => onItemChange?.(item, 'reason_id', val)}
                            placeholder={t.reason}
                            dense={true}
                            style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                            containerStyle={{ marginVertical: 0 }}
                        />
                    </View>
                )}
            </View>

            {/* Read-only stats block (Subtotal, Discount, Taxable, Taxes) */}
            <View style={[localStyles.infoBlock, { marginTop: 8, marginBottom: 0 }]}>
                {isVisible('sub_total') && (
                    <View style={localStyles.infoItem}>
                        <Text style={localStyles.infoLabelText}>{t.sub_total || 'Sub Total'}</Text>
                        <Text style={localStyles.infoValueText}>{Utils.RupeesDisplay(item.sub_total)}</Text>
                    </View>
                )}
                {isVisible('discount_amt') && (
                    <View style={localStyles.infoItem}>
                        <Text style={localStyles.infoLabelText}>{t.total_discount || 'Discount'}</Text>
                        <Text style={localStyles.infoValueText}>
                            {Utils.RupeesDisplay(item.discount_amt)}
                            {item.discount_type === 'percent' && ` (${Number(item.discount_value).toFixed(2)}%)`}
                        </Text>
                    </View>
                )}
                {Number(item.vip_discount_amt || 0) > 0 && (
                    <View style={localStyles.infoItem}>
                        <Text style={[localStyles.infoLabelText, { color: theme.colors.error }]}>{t.vip_discount || 'VIP Discount'}</Text>
                        <Text style={[localStyles.infoValueText, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(item.vip_discount_amt)}</Text>
                    </View>
                )}
                {isVisible('taxable_amt') && (
                    <View style={localStyles.infoItem}>
                        <Text style={localStyles.infoLabelText}>{t.taxable_amt || 'Taxable'}</Text>
                        <Text style={localStyles.infoValueText}>{Utils.RupeesDisplay(item.taxable_amt)}</Text>
                    </View>
                )}
                {isSameState ? (
                    <>
                        {isVisible('sgst') && (
                            <View style={localStyles.infoItem}>
                                <Text style={localStyles.infoLabelText}>{t.sgst || 'SGST'}</Text>
                                <Text style={localStyles.infoValueText}>{Number(item.sgst_amt) !== 0 ? `${Utils.RupeesDisplay(item.sgst_amt)} (${Number(item.sgst_rate).toFixed(2)}%)` : '-'}</Text>
                            </View>
                        )}
                        {isVisible('cgst') && (
                            <View style={localStyles.infoItem}>
                                <Text style={localStyles.infoLabelText}>{t.cgst || 'CGST'}</Text>
                                <Text style={localStyles.infoValueText}>{Number(item.cgst_amt) !== 0 ? `${Utils.RupeesDisplay(item.cgst_amt)} (${Number(item.cgst_rate).toFixed(2)}%)` : '-'}</Text>
                            </View>
                        )}
                    </>
                ) : (
                    isVisible('igst') && (
                        <View style={localStyles.infoItem}>
                            <Text style={localStyles.infoLabelText}>{t.igst || 'IGST'}</Text>
                            <Text style={localStyles.infoValueText}>{Number(item.igst_amt) !== 0 ? `${Utils.RupeesDisplay(item.igst_amt)} (${Number(item.igst_rate).toFixed(2)}%)` : '-'}</Text>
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
        </Surface>
    );
};

const localStyles = StyleSheet.create({
    card: {
        paddingVertical: 10,
        paddingHorizontal: 16,
        marginVertical: 4,
        marginHorizontal: 16,
        borderRadius: 8,
        backgroundColor: '#fff',
    },
    row: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 8,
        alignItems: 'flex-end',
    },
    customLabel: {
        fontSize: 12,
        color: '#64748B',
        marginBottom: 4,
        fontWeight: '600',
    },
    customInput: {
        height: 38,
        backgroundColor: '#fff',
        fontSize: 14,
    },
    discountTypeToggle: {
        flexDirection: 'row',
        height: 38,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        overflow: 'hidden',
        backgroundColor: '#fff',
        padding: 2,
    },
    discountTypeBtn: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 8,
    },
    discountTypeText: {
        fontWeight: '700',
        color: '#64748B',
        fontSize: 13,
    },
    discountTypeTextActive: {
        color: '#fff',
    },
    infoBlock: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        backgroundColor: '#F8FAFC',
        borderRadius: 6,
        padding: 6,
        gap: 12,
        marginBottom: 8,
    },
    infoItem: {
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 2,
        minWidth: 65,
    },
    infoLabelText: {
        fontSize: 11,
        paddingLeft:5,
        fontWeight: '700',
        color: '#94A3B8',
        textTransform: 'uppercase',
    },
    infoValueText: {
        fontSize: 11,
        paddingLeft:5,
        fontWeight: '700',
        color: '#334155',
    },
});

export default SOReturnItemCard;
