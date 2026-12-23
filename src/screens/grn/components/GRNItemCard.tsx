import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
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

interface GRNItemCardProps {
    item: any;
    mode: 'view' | 'edit';
    onItemChange?: (item: any, field: string, value: any) => void;
    onDelete?: (item: any) => void;
    onScanPress?: (item: any) => void;
    scannedCodeCount?: number;
    showScanButton?: boolean;
    isSameState: boolean;
    errors?: any;
    config?: Record<string, string>;
    gridColumns?: any[];
}

const isIntegerQty = (qty: any) => {
    const num = Number(qty);
    if (!Number.isFinite(num) || num <= 0) return false;
    return Math.abs(num - Math.round(num)) < 1e-9;
};

const GRNItemCard: React.FC<GRNItemCardProps> = ({
    item,
    mode,
    onItemChange,
    onDelete,
    onScanPress,
    scannedCodeCount = 0,
    showScanButton = false,
    isSameState,
    config = {},
    errors = {},
    gridColumns = []
}) => {
    const isEdit = mode === 'edit';
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
    const selectedTheme = useSelector(userTheme);
    const t = useSelector(currentScreenLangData('grn'));

    const allImages = [...(item.variant_image || []), ...(item.product_image || [])];

    const isVisible = (field: string) => {
        if (!gridColumns || gridColumns.length === 0) return true;
        const col = gridColumns.find(c => c.field === field);
        if (col?.required) return true;
        return config[field] !== "hide";
    };

    const formatValue = (field: string, value: any) => {
        if (field.includes('quantity')) return `${Utils.QUANTITY_DECIMAL(value || 0)} ${item.uom_code || ''}`;
        if (field.includes('price') || field.includes('amt') || field.includes('net_payable') || field === 'charges' || field === 'taxable_amt' || field === 'igst' || field === 'sgst' || field === 'cgst' || field === 'nlc_price' || field === 'total_price' || field === 'sub_total') {
            if (field === 'cgst' || field === 'sgst' || field === 'igst') {
                const amt = item[`${field}_amt`];
                const rate = item[`${field}_rate`];
                if (!amt || amt == 0) return '-';
                return `${Utils.RupeesDisplay(amt)} (${Number(rate || 0).toFixed(2)}%)`;
            }
            return Utils.RupeesDisplay(value || 0);
        }
        return value?.toString() || '-';
    };

    // Filter fields to display in the grid
    const displayFields = gridColumns.filter(col => {
        const field = col.field;
        if (!isVisible(field)) return false;
        if (['product_image', 'product_name', 'po_number', 'net_payable', 'item_total'].includes(field)) return false;
        if (field === 'cgst' || field === 'sgst') return isSameState;
        if (field === 'igst') return !isSameState;
        return true;
    });

    const renderGridField = (col: any) => {
        const field = col.field;
        const header = col.header;

        if (isEdit) {
            if (field === 'quantity' || field === 'receiving_qty') {
                return (
                    <View key={field} style={localStyles.gridItemFull}>
                        <InputNumber
                            label={header}
                            value={item.quantity}
                            onChangeText={(val) => onItemChange?.(item, 'quantity', val)}
                            placeholder="0"
                            allowDecimal={item?.is_decimal_allow || true}
                            error={errors[`${item.variant_id}_quantity`]}
                        />
                    </View>
                );
            }
            if (field === 'unit_price' || field === 'price') {
                return (
                    <View key={field} style={localStyles.gridItem}>
                        <InputNumber
                            label={header}
                            value={item.unit_price}
                            onChangeText={(val) => onItemChange?.(item, 'unit_price', val)}
                            placeholder="0.00"
                            error={errors[`${item.variant_id}_unit_price`]}
                        />
                    </View>
                );
            }
            if (field === 'charges') {
                return (
                    <View key={field} style={localStyles.gridItem}>
                        <InputNumber
                            label={header}
                            value={item.charges}
                            onChangeText={(val) => onItemChange?.(item, 'charges', val)}
                            placeholder="0.00"
                            error={errors[`${item.variant_id}_charges`]}
                        />
                    </View>
                );
            }
            if (field === 'discount_type' || field === 'discount_value') {
                if (field === 'discount_value') return null;
                return (
                    <View key="discount_section" style={localStyles.discountGridRow}>
                        <View style={localStyles.discountTypeCol}>
                            <Text style={styles.toggleLabel}>{t.discount_type}</Text>
                            <View style={styles.discountTypeToggle}>
                                <TouchableOpacity
                                    style={[styles.discountTypeBtn, item.discount_type === 'percent' && { backgroundColor: selectedTheme.primary }]}
                                    onPress={() => onItemChange?.(item, 'discount_type', 'percent')}
                                >
                                    <Text style={[styles.discountTypeText, item.discount_type === 'percent' && styles.discountTypeTextActive]}>%</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.discountTypeBtn, item.discount_type === 'fixed' && { backgroundColor: selectedTheme.primary }]}
                                    onPress={() => onItemChange?.(item, 'discount_type', 'fixed')}
                                >
                                    <Text style={[styles.discountTypeText, item.discount_type === 'fixed' && styles.discountTypeTextActive]}>₹</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                        <View style={localStyles.discountValueCol}>
                            <InputNumber
                                label={t.total_discount}
                                value={item.discount_value}
                                onChangeText={(val) => onItemChange?.(item, 'discount_value', val)}
                                placeholder="0.00"
                                error={errors[`${item.variant_id}_discount_value`]}
                            />
                        </View>
                    </View>
                );
            }
        }

        // View Mode or Non-Editable Field
        return (
            <View key={field} style={localStyles.gridItem}>
                <Text style={styles.viewLabel} numberOfLines={1}>{header}</Text>
                <Text style={styles.viewValue}>{formatValue(field, item[field])}</Text>
            </View>
        );
    };

    return (
        <Surface style={styles.card} elevation={1}>
            <View style={styles.header}>
                {isVisible('product_image') && (
                    <DataTableImage
                        images={allImages}
                        containerStyle={styles.productImage}
                        onPress={() => handleImageClick(allImages)}
                    />
                )}
                <View style={styles.productInfo}>
                    <Text style={styles.productName}>{item.product_variant_name} {isVisible('hsn_code') && `(${item.hsn_code || '-'})`}</Text>
                    <View style={styles.productInfo}>
                        {isVisible('po_number') && item.po_number && (
                            <View style={localStyles.miniBadge}>
                                <Text style={localStyles.miniBadgeText}>{item.po_number}</Text>
                            </View>
                        )}
                        {isVisible('gst_rate') && (
                            <Text style={styles.gstRate}>{Number(item.gst_rate || 0)}% GST</Text>
                        )}
                    </View>
                </View>
                <View style={styles.totalSection}>
                    {isVisible('net_payable') && (
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.itemTotalLabel}>{t.item_total}</Text>
                            <Text style={styles.itemTotalValue}>{Utils.RupeesDisplay(item.net_payable || 0)}</Text>
                        </View>
                    )}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                        {showScanButton && (() => {
                            const qtyVal = isEdit ? Number(item.quantity || 0) : Number(item.received_qty || item.quantity || 0);
                            const decimalBlocked = qtyVal > 0 && !isIntegerQty(qtyVal);
                            const disabled = qtyVal <= 0 || (decimalBlocked && scannedCodeCount === 0);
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
                <>
                    <View style={styles.gridEditContainer}>
                        {/* Receiving Qty */}
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{t.receiving_qty || 'Receiving Qty'}</Text>
                            <InputNumber
                                label=""
                                value={item.quantity}
                                onChangeText={(val) => onItemChange?.(item, 'quantity', val)}
                                placeholder="0"
                                allowDecimal={item?.is_decimal_allow || true}
                                error={errors[`${item.variant_id}_quantity`]}
                                dense
                                style={{ height: 32 }}
                            />
                        </View>

                        {/* Base Price */}
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{t.price || 'Base Price'}</Text>
                            <InputNumber
                                label=""
                                value={item.unit_price}
                                onChangeText={(val) => onItemChange?.(item, 'unit_price', val)}
                                placeholder="0.00"
                                error={errors[`${item.variant_id}_unit_price`]}
                                dense
                                style={{ height: 32 }}
                            />
                        </View>

                        {/* Charges */}
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{t.charges || 'Charges'}</Text>
                            <InputNumber
                                label=""
                                value={item.charges}
                                onChangeText={(val) => onItemChange?.(item, 'charges', val)}
                                placeholder="0.00"
                                error={errors[`${item.variant_id}_charges`]}
                                dense
                                style={{ height: 32 }}
                            />
                        </View>

                        {/* Discount Type */}
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{t.discount_type || 'Disc. Type'}</Text>
                            <View style={styles.discountTypeToggle}>
                                <TouchableOpacity
                                    style={[styles.discountTypeBtn, item.discount_type === 'percent' && { backgroundColor: selectedTheme.primary }]}
                                    onPress={() => onItemChange?.(item, 'discount_type', 'percent')}
                                >
                                    <Text style={[styles.discountTypeText, item.discount_type === 'percent' && styles.discountTypeTextActive]}>%</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.discountTypeBtn, item.discount_type === 'fixed' && { backgroundColor: selectedTheme.primary }]}
                                    onPress={() => onItemChange?.(item, 'discount_type', 'fixed')}
                                >
                                    <Text style={[styles.discountTypeText, item.discount_type === 'fixed' && styles.discountTypeTextActive]}>₹</Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Total Discount */}
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel}>{t.total_discount || 'Total Discount'}</Text>
                            <InputNumber
                                label=""
                                value={item.discount_value}
                                onChangeText={(val) => onItemChange?.(item, 'discount_value', val)}
                                placeholder="0.00"
                                error={errors[`${item.variant_id}_discount_value`]}
                                dense
                                style={{ height: 32 }}
                            />
                        </View>
                    </View>

                    <Divider style={[styles.divider, { marginVertical: 10 }]} />

                    <View style={[localStyles.infoGrid, { marginTop: 4 }]}>
                        <View style={localStyles.infoItem}>
                            <Text style={styles.viewLabel} numberOfLines={1}>{t.uom || 'UOM'}</Text>
                            <Text style={styles.viewValue}>{item.uom_code || '-'}</Text>
                        </View>
                        <View style={localStyles.infoItem}>
                            <Text style={styles.viewLabel} numberOfLines={1}>{t.order_qty || 'PO Qty'}</Text>
                            <Text style={styles.viewValue}>{formatValue('ordered_quantity', item.ordered_quantity)}</Text>
                        </View>
                        <View style={localStyles.infoItem}>
                            <Text style={styles.viewLabel} numberOfLines={1}>{t.po_price || 'PO Price'}</Text>
                            <Text style={styles.viewValue}>{formatValue('po_price', item.po_price)}</Text>
                        </View>
                        <View style={localStyles.infoItem}>
                            <Text style={styles.viewLabel} numberOfLines={1}>{t.receive_qty || 'Received Qty'}</Text>
                            <Text style={styles.viewValue}>{formatValue('received_quantity', item.received_quantity)}</Text>
                        </View>
                        <View style={localStyles.infoItem}>
                            <Text style={styles.viewLabel} numberOfLines={1}>{t.sub_total || 'Sub Total'}</Text>
                            <Text style={styles.viewValue}>{formatValue('sub_total', item.total_price)}</Text>
                        </View>
                        <View style={localStyles.infoItem}>
                            <Text style={styles.viewLabel} numberOfLines={1}>{t.total_discount || 'Total Discount'}</Text>
                            <Text style={styles.viewValue}>{formatValue('total_discount', item.discount_amt)}</Text>
                        </View>
                        <View style={localStyles.infoItem}>
                            <Text style={styles.viewLabel} numberOfLines={1}>{t.taxable_amt || 'Taxable Amt'}</Text>
                            <Text style={styles.viewValue}>{formatValue('taxable_amt', item.taxable_amt)}</Text>
                        </View>
                        {isSameState ? (
                            <>
                                <View style={localStyles.infoItem}>
                                    <Text style={styles.viewLabel} numberOfLines={1}>{t.cgst || 'CGST'}</Text>
                                    <Text style={styles.viewValue}>{formatValue('cgst', item.cgst)}</Text>
                                </View>
                                <View style={localStyles.infoItem}>
                                    <Text style={styles.viewLabel} numberOfLines={1}>{t.sgst || 'SGST'}</Text>
                                    <Text style={styles.viewValue}>{formatValue('sgst', item.sgst)}</Text>
                                </View>
                            </>
                        ) : (
                            <View style={localStyles.infoItem}>
                                <Text style={styles.viewLabel} numberOfLines={1}>{t.igst || 'IGST'}</Text>
                                <Text style={styles.viewValue}>{formatValue('igst', item.igst)}</Text>
                            </View>
                        )}
                    </View>
                </>
            ) : (
                <View style={localStyles.gridContainer}>
                    {displayFields.map(renderGridField)}
                </View>
            )}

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
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -theme.spacing.xs,
    },
    gridItem: {
        width: '33.33%',
        paddingHorizontal: theme.spacing.xs,
        marginBottom: theme.spacing.sl,
    },
    gridItemFull: {
        width: '100%',
        paddingHorizontal: theme.spacing.xs,
        marginBottom: theme.spacing.sl,
    },
    discountGridRow: {
        width: '100%',
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.xs,
        marginBottom: theme.spacing.sl,
        gap: theme.spacing.s,
    },
    discountTypeCol: {
        flex: 1,
    },
    discountValueCol: {
        flex: 2,
    },
    miniBadge: {
        backgroundColor: '#F1F5F9',
        paddingHorizontal: theme.spacing.s,
        paddingVertical: 2,
        borderRadius: theme.spacing.xs,
    },
    miniBadgeText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#64748B',
    },
    infoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -4,
    },
    infoItem: {
        width: '33.33%',
        paddingHorizontal: 4,
        marginBottom: 8,
    }
});

export default GRNItemCard;
