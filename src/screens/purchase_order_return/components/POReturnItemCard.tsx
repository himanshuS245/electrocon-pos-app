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
import { Card, Divider, IconButton, Surface } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { currentScreenLangData, userTheme } from '@/src/store';
import { commonItemCardStyles as styles } from '@/src/styles/common-item-card-styles';

interface POReturnItemCardProps {
    item: any;
    mode: 'edit' | 'view';
    onItemChange: (item: any, field: string, value: any) => void;
    reasons: any[];
    isSameState: boolean;
    errors?: any;
    config?: any;
    onDelete?: (item: any) => void;
    onStockCheck?: (item: any, uomID: any, physicalQty: any) => void;
    serialCount?: number;
    canEditSerial?: boolean;
    onOpenSerialModal?: (item: any) => void;
}

const POReturnItemCard: React.FC<POReturnItemCardProps> = ({
    item,
    mode,
    onItemChange,
    reasons,
    isSameState,
    errors = {},
    config = {},
    onDelete,
    onStockCheck,
    serialCount = 0,
    canEditSerial = false,
    onOpenSerialModal
}) => {
    const qtyNum = Number(item.quantity || 0);
    const isIntQty = Number.isFinite(qtyNum) && qtyNum > 0 && Math.abs(qtyNum - Math.round(qtyNum)) < 1e-9;
    const isEdit = mode === 'edit';
    const selectedTheme = useSelector(userTheme);
    const p = useSelector(currentScreenLangData('products'));
    const t = useSelector(currentScreenLangData('purchase_return'));
    const c = useSelector(currentScreenLangData('common'));

    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();

    const allImages = [...(item.variant_image || []), ...(item.product_image || [])];
    const reasonOptions = reasons.map(r => ({ label: r.reason_name || r.reason, value: r.reason_id }));
    const uomOptions = (item.allowUoms || []).map((u: any) => ({ label: u.uom_code, value: u.uom_id }));

    const isVisible = (field: string) => config[field] !== 'hide';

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
                    {isVisible('product_name') && (
                        <Text style={styles.productName} numberOfLines={2}>{item.product_variant_name} ({item.hsn_code || '-'})</Text>
                    )}
                    <View style={styles.metaRow}>
                        {isVisible('grn_number') && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{item.grn_number || 'Direct'}</Text>
                            </View>
                        )}
                    </View>
                </View>
                {isVisible('item_total') && (
                    <View style={styles.totalSection}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={styles.itemTotalLabel}>{t.item_total}</Text>
                                <Text style={styles.itemTotalValue}>{Utils.RupeesDisplay(item.total_price || item.netTotal || item.net_payable)}</Text>
                            </View>
                            {isEdit && onDelete && (
                                <IconButton
                                    icon="delete-outline"
                                    iconColor={theme.colors.error}
                                    size={22}
                                    onPress={() => onDelete(item)}
                                    style={{ marginLeft: 4, marginRight: -8 }}
                                />
                            )}
                        </View>
                    </View>
                )}
            </View>

            <Divider style={styles.divider} />

            {isEdit ? (
                <View style={styles.gridEditContainer}>
                    {/* Return Qty */}
                    {isVisible('return_qty') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel} numberOfLines={1}>{t.return_qty}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <View style={{ flex: 1 }}>
                                    <InputNumber
                                        label=""
                                        value={item.quantity}
                                        onChangeText={(val) => {
                                            onItemChange?.(item, 'quantity', val);
                                            onStockCheck?.(item, item.uom_id, val);
                                        }}
                                        placeholder="0"
                                        allowDecimal={Utils.getAllowDecimal(item)}
                                        error={errors[`${item.grn_item_id}_${item.variant_id}_quantity`]}
                                        dense
                                        style={{ height: 38, width: '100%', fontSize: 13 }}
                                        outlineStyle={{ borderRadius: 8, borderColor: '#E2E8F0' }}
                                    />
                                </View>
                                {onOpenSerialModal && (
                                    <TouchableOpacity
                                        disabled={!isIntQty}
                                        onPress={() => onOpenSerialModal(item)}
                                        style={{
                                            height: 38,
                                            minWidth: 32,
                                            paddingHorizontal: 5,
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
                                            size={15}
                                            color={!isIntQty ? '#94A3B8' : (serialCount > 0 ? '#1D4ED8' : '#475569')}
                                        />
                                        {serialCount > 0 && (
                                            <Text style={{ fontSize: 10, fontWeight: '700', color: '#1D4ED8' }}>{serialCount}</Text>
                                        )}
                                    </TouchableOpacity>
                                )}
                            </View>
                            {item.errors?.quantity && (
                                <Text style={{ color: theme.colors.error, fontSize: 10, marginTop: 2 }}>
                                    {item.errors.quantity}
                                </Text>
                            )}
                        </View>
                    )}

                    {/* Base Price */}
                    {isVisible('price') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel} numberOfLines={1}>{t.price}</Text>
                            <InputNumber
                                label=""
                                value={item.unit_price}
                                disabled={true}
                                onChangeText={(val) => onItemChange?.(item, 'unit_price', val)}
                                placeholder="0.00"
                                dense
                                style={{ height: 38, width: '100%', fontSize: 13 }}
                                outlineStyle={{ borderRadius: 8, borderColor: '#E2E8F0' }}
                            />
                        </View>
                    )}

                    {/* Charges */}
                    {isVisible('charges') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel} numberOfLines={1}>{t.charges}</Text>
                            <InputNumber
                                label=""
                                value={item.charges}
                                disabled={true}
                                onChangeText={(val) => onItemChange?.(item, 'charges', val)}
                                placeholder="0.00"
                                dense
                                style={{ height: 38, width: '100%', fontSize: 13 }}
                                outlineStyle={{ borderRadius: 8, borderColor: '#E2E8F0' }}
                            />
                        </View>
                    )}

                    {/* UOM */}
                    {isVisible('uom_code') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel} numberOfLines={1}>{t.uom}</Text>
                            <CustomDropdown
                                label=""
                                options={uomOptions}
                                value={item.uom_id || item.base_uom_id}
                                onSelect={(val) => {
                                    onItemChange?.(item, 'uom_id', val);
                                    onStockCheck?.(item, val, 0);
                                }}
                                placeholder={t.uom}
                                error={errors[`${item.grn_item_id}_${item.variant_id}_uom_id`]}
                                dense
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, width: '100%' }}
                            />
                        </View>
                    )}

                    {/* Reason */}
                    {isVisible('reason') && (
                        <View style={[styles.gridEditCol, { width: '66.66%' }]}>
                            <Text style={styles.fieldLabel} numberOfLines={1}>{t.reason}</Text>
                            <CustomDropdown
                                label=""
                                options={reasonOptions}
                                value={item.reason_id}
                                onSelect={(val) => onItemChange?.(item, 'reason_id', val)}
                                placeholder={t.reason}
                                error={errors[`${item.grn_item_id}_${item.variant_id}_reason_id`]}
                                dense
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, width: '100%' }}
                            />
                        </View>
                    )}

                    {/* Discount Type */}
                    {isVisible('discount_type') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel} numberOfLines={1}>{t.discount_type || 'Disc. Type'}</Text>
                            <View style={[styles.discountTypeToggle, { height: 38, marginTop: 0, width: '100%', backgroundColor: '#F1F5F9', opacity: 0.7 }]}>
                                <View
                                    style={[styles.discountTypeBtn, item.discount_type === 'percent' && { backgroundColor: selectedTheme.primary }]}
                                >
                                    <Text style={[styles.discountTypeText, item.discount_type === 'percent' && styles.discountTypeTextActive]}>%</Text>
                                </View>
                                <View
                                    style={[styles.discountTypeBtn, item.discount_type === 'fixed' && { backgroundColor: selectedTheme.primary }]}
                                >
                                    <Text style={[styles.discountTypeText, item.discount_type === 'fixed' && styles.discountTypeTextActive]}>₹</Text>
                                </View>
                            </View>
                        </View>
                    )}

                    {/* Total Discount */}
                    {isVisible('total_discount') && (
                        <View style={styles.gridEditCol}>
                            <Text style={styles.fieldLabel} numberOfLines={1}>{t.total_discount || 'Discount'}</Text>
                            <InputNumber
                                label=""
                                value={item.discount_value}
                                disabled={true}
                                onChangeText={(val) => onItemChange?.(item, 'discount_value', val)}
                                placeholder="0.00"
                                dense
                                style={{ height: 38, width: '100%', fontSize: 13 }}
                                outlineStyle={{ borderRadius: 8, borderColor: '#E2E8F0' }}
                            />
                        </View>
                    )}
                </View>
            ) : (
                <View style={styles.viewGrid}>
                    {isVisible('return_qty') && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.return_qty}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <Text style={styles.viewValue}>{item.quantity} {item.uom_code}</Text>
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
                    )}
                    {isVisible('price') && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.price}</Text>
                            <Text style={styles.viewValue}>{Utils.RupeesDisplay(item.unit_price)}</Text>
                        </View>
                    )}
                    {isVisible('reason') && (
                        <View style={styles.viewItem}>
                            <Text style={styles.viewLabel}>{t.reason}</Text>
                            <Text style={styles.viewValue} numberOfLines={1}>{item.reason_name || '-'}</Text>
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
                {isVisible('total_discount') && Number(item.discount_amt) > 0 && (
                    <View style={styles.taxRow}>
                        <Text style={[styles.taxLabel, { color: theme.colors.error }]}>{t.total_discount}</Text>
                        <Text style={[styles.taxValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(item.discount_amt)}</Text>
                    </View>
                )}
                {isVisible('taxable_amt') && (
                    <View style={styles.taxRow}>
                        <Text style={styles.taxLabel}>{t.taxable_amt}</Text>
                        <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.taxable_amt)}</Text>
                    </View>
                )}
                {isSameState ? (
                    <>
                        {isVisible('cgst') && (
                            <View style={styles.taxRow}>
                                <Text style={styles.taxLabel}>{t.cgst} ({Number(item.cgst_rate).toFixed(2)}%)</Text>
                                <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.cgst_amt)}</Text>
                            </View>
                        )}
                        {isVisible('sgst') && (
                            <View style={styles.taxRow}>
                                <Text style={styles.taxLabel}>{t.sgst} ({Number(item.sgst_rate).toFixed(2)}%)</Text>
                                <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.sgst_amt)}</Text>
                            </View>
                        )}
                    </>
                ) : (
                    isVisible('igst') && (
                        <View style={styles.taxRow}>
                            <Text style={styles.taxLabel}>{t.igst} ({Number(item.igst_rate).toFixed(2)}%)</Text>
                            <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.igst_amt)}</Text>
                        </View>
                    )
                )}
            </View>

            <View style={styles.metadataFooter}>
                {isVisible('grn_qty') && (
                    <View style={styles.metadataBadge}>
                        <Text style={styles.metadataLabel}>{t.grn_qty || 'Received'}: </Text>
                        <Text style={styles.metadataValue}>{Utils.QUANTITY_DECIMAL(item.received_qty)} {item.grn_uom_code || item.uom_code}</Text>
                    </View>
                )}
                {isVisible('already_returned_qty') && Number(item.already_returned_qty) > 0 && (
                    <View style={[styles.metadataBadge, { backgroundColor: '#FEF2F2' }]}>
                        <Text style={[styles.metadataLabel, { color: '#EF4444' }]}>{t.already_returned_qty || 'Returned'}: </Text>
                        <Text style={[styles.metadataValue, { color: '#EF4444' }]}>{Utils.QUANTITY_DECIMAL(item.already_returned_qty)}</Text>
                    </View>
                )}
                {isVisible('nlc') && (
                    <View style={styles.metadataBadge}>
                        <Text style={styles.metadataLabel}>{t.nlc}: </Text>
                        <Text style={styles.metadataValue}>{Utils.RupeesDisplay(item.nlc_price)}</Text>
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

export default POReturnItemCard;
