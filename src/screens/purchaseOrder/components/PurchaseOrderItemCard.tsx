import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Divider, Surface } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import InputNumber from '@components/InputNumber';
import CustomDropdown from '@components/CustomDropdown';
import DataTableImage from '@components/DataTableImage';
import { Utils } from '@services';
import { theme } from '@theme';
import { useSelector } from 'react-redux';
import { currentScreenLangData, uomDDData, userTheme } from '@/src/store';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import { commonItemCardStyles as styles } from '@/src/styles/common-item-card-styles';

interface PurchaseOrderItemCardProps {
    item: any;
    mode: 'view' | 'edit';
    onItemChange?: (item: any, field: string, value: any) => void;
    onDelete?: (variantId: string) => void;
    onScanPress?: (item: any) => void;
    scannedCodeCount?: number;
    isSameState: boolean;
    config?: any;
    errors?: any;
    isDirectPo?: boolean;
}

const isIntegerQty = (qty: any) => {
    const num = Number(qty);
    if (!Number.isFinite(num) || num <= 0) return false;
    return Math.abs(num - Math.round(num)) < 1e-9;
};

const PurchaseOrderItemCard: React.FC<PurchaseOrderItemCardProps> = ({
    item,
    mode,
    onItemChange,
    onDelete,
    onScanPress,
    scannedCodeCount = 0,
    isSameState,
    config = {},
    errors = {},
    isDirectPo = false
}) => {
    const isEdit = mode === 'edit';
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
    const selectedTheme = useSelector(userTheme);
    const p = useSelector(currentScreenLangData('products'));
    const t = useSelector(currentScreenLangData('purchase'));
    const allImages = [...(item.variant_image || []), ...(item.product_image || [])];
    return (
        <Surface style={styles.card} elevation={1}>
            <View style={styles.header}>
                <DataTableImage
                    images={allImages}
                    containerStyle={styles.productImage}
                    onPress={() => handleImageClick(allImages)}
                />
                <View style={styles.productInfo}>
                    <Text style={styles.productName}>{item.product_variant_name} </Text>
                    <Text style={styles.hsnText}>{p.hsn}: {item.hsn_code || '-'}</Text>
                    <Text style={styles.gstRate}>{t.gstin}: {item.gst_rate}%</Text>
                </View>
                <View style={styles.totalSection}>
                    <Text style={styles.itemTotalLabel}>{t.total || 'Total'}</Text>
                    <Text style={styles.itemTotalValue}>{Utils.RupeesDisplay(item.total)}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                        {isDirectPo && isEdit && onScanPress && (() => {
                            const qtyVal = Number(item.quantity || 0);
                            const decimalBlocked = qtyVal > 0 && !isIntegerQty(qtyVal);
                            const disabled = qtyVal <= 0 || (decimalBlocked && scannedCodeCount === 0);
                            const complete = !decimalBlocked && qtyVal > 0 && scannedCodeCount === Math.round(qtyVal);
                            return (
                                <TouchableOpacity
                                    onPress={() => onScanPress(item)}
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
                                        name="barcode-scan"
                                        size={15}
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

            {isEdit ? (
                <View style={styles.gridEditContainer}>
                    <View style={styles.gridEditCol}>
                        <Text style={styles.fieldLabel}>{t.po_qty}</Text>
                        <InputNumber
                            label=""
                            value={item.quantity}
                            onChangeText={(val) => onItemChange?.(item, 'quantity', val)}
                            placeholder="0"
                            allowDecimal={item.is_decimal_allow}
                            error={errors[`${item.variant_id}_quantity`]}
                            dense
                            style={{ height: 38, width: '100%', backgroundColor: '#fff' }}
                        />
                    </View>
                    <View style={styles.gridEditCol}>
                        <Text style={styles.fieldLabel}>{t.price}</Text>
                        <InputNumber
                            label=""
                            value={item.price}
                            onChangeText={(val) => onItemChange?.(item, 'price', val)}
                            placeholder="0.00"
                            error={errors[`${item.variant_id}_price`]}
                            dense
                            style={{ height: 38, width: '100%', backgroundColor: '#fff' }}
                        />
                    </View>
                    <View style={styles.gridEditCol}>
                        <Text style={styles.fieldLabel}>{t.uom || 'UOM'}</Text>
                        <CustomDropdown
                            options={item.allowUoms?.map((u: any) => ({ label: u.uom_code, value: u.uom_id })) || []}
                            value={item.uom_id}
                            onSelect={(val) => onItemChange?.(item, 'uom_id', val)}
                            placeholder={t.uom}
                            error={errors[`${item.variant_id}_uom_id`]}
                            dense
                            containerStyle={{ marginVertical: 0, width: '100%' }}
                            style={{ height: 38, minHeight: 38, width: '100%' }}
                        />
                    </View>
                    {isDirectPo && (
                        <>
                            <View style={styles.gridEditCol}>
                                <Text style={styles.fieldLabel}>{t.discount_type || 'Disc. Type'}</Text>
                                <View style={[styles.discountTypeToggle, { height: 38, marginTop: 0 }]}>
                                    <TouchableOpacity
                                        style={[styles.discountTypeBtn, { height: 38 }, item.discount_type === 'percent' && { backgroundColor: selectedTheme.primary }]}
                                        onPress={() => onItemChange?.(item, 'discount_type', 'percent')}
                                    >
                                        <Text style={[styles.discountTypeText, item.discount_type === 'percent' && styles.discountTypeTextActive]}>%</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.discountTypeBtn, { height: 38 }, item.discount_type === 'fixed' && { backgroundColor: selectedTheme.primary }]}
                                        onPress={() => onItemChange?.(item, 'discount_type', 'fixed')}
                                    >
                                        <Text style={[styles.discountTypeText, item.discount_type === 'fixed' && styles.discountTypeTextActive]}>₹</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                            <View style={styles.gridEditCol}>
                                <Text style={styles.fieldLabel}>{t.discount || 'Discount'}</Text>
                                <InputNumber
                                    label=""
                                    value={item.discount_value}
                                    onChangeText={(val) => onItemChange?.(item, 'discount_value', val)}
                                    placeholder="0.00"
                                    error={errors[`${item.variant_id}_discount_value`]}
                                    dense
                                    style={{ height: 38, width: '100%', backgroundColor: '#fff' }}
                                />
                            </View>
                            <View style={styles.gridEditCol}>
                                <Text style={styles.fieldLabel}>{t.charges || 'Charges'}</Text>
                                <InputNumber
                                    label=""
                                    value={item.charges}
                                    onChangeText={(val) => onItemChange?.(item, 'charges', val)}
                                    placeholder="0.00"
                                    error={errors[`${item.variant_id}_charges`]}
                                    dense
                                    style={{ height: 38, width: '100%', backgroundColor: '#fff' }}
                                />
                            </View>
                        </>
                    )}
                </View>

            ) : (
                <View style={styles.viewGrid}>
                    <View style={styles.viewItem}>
                        <Text style={styles.viewLabel}>{t.po_qty}</Text>
                        <Text style={styles.viewValue}>{item.quantity} {item.uom_code}</Text>
                    </View>
                    <View style={styles.viewItem}>
                        <Text style={styles.viewLabel}>{t.price}</Text>
                        <Text style={styles.viewValue}>{Utils.RupeesDisplay(item.price)}</Text>
                    </View>
                    {Number(item.charges || 0) > 0 && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.charges || 'Charges'}</Text>
                            <Text style={[styles.viewValue, { color: selectedTheme?.primary || theme.colors.primary }]}>
                                +{Utils.RupeesDisplay(item.charges)}
                            </Text>
                        </View>
                    )}
                    <View style={styles.viewItem}>
                        <Text style={styles.viewLabel}>{t.nlc || 'NLC'}</Text>
                        <Text style={styles.viewValue}>{Utils.RupeesDisplay(item.nlc_price)}</Text>
                    </View>
                </View>
            )}

            <View style={styles.taxSummary}>
                <View style={styles.taxRow}>
                    <Text style={styles.taxLabel}>{t.sub_total}</Text>
                    <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.sub_total)}</Text>
                </View>
                {isDirectPo && (
                    <>
                        {Number(item.discount_amt || 0) > 0 && (
                            <View style={styles.taxRow}>
                                <Text style={[styles.taxLabel, { color: theme.colors.error }]}>{t.discount}</Text>
                                <Text style={[styles.taxValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(item.discount_amt)}</Text>
                            </View>
                        )}
                        <View style={styles.taxRow}>
                            <Text style={styles.taxLabel}>{t.nlc || 'NLC/Unit'}</Text>
                            <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.nlc_price)}</Text>
                        </View>
                    </>
                )}
                {Number(item.charges || 0) > 0 && (
                    <View style={styles.taxRow}>
                        <Text style={[styles.taxLabel, { color: selectedTheme?.primary || theme.colors.primary }]}>{t.charges || 'Charges'}</Text>
                        <Text style={[styles.taxValue, { color: selectedTheme?.primary || theme.colors.primary }]}>+{Utils.RupeesDisplay(item.charges)}</Text>
                    </View>
                )}
                <View style={styles.taxRow}>
                    <Text style={styles.taxLabel}>{t.taxable_amt}</Text>
                    <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.taxable_amt)}</Text>
                </View>
                {isSameState ? (
                    <>
                        <View style={styles.taxRow}>
                            <Text style={styles.taxLabel}>{t.cgst} ({Number(item.cgst_rate || 0)}%)</Text>
                            <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.cgst_amt)}</Text>
                        </View>
                        <View style={styles.taxRow}>
                            <Text style={styles.taxLabel}>{t.sgst} ({Number(item.sgst_rate || 0)}%)</Text>
                            <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.sgst_amt)}</Text>
                        </View>
                    </>
                ) : (
                    <View style={styles.taxRow}>
                        <Text style={styles.taxLabel}>{t.igst} ({Number(item.igst_rate || 0)}%)</Text>
                        <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.igst_amt)}</Text>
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
};

export default PurchaseOrderItemCard;
