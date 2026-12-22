import React, { useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Divider, Surface } from 'react-native-paper';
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
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';

interface QuotationItemCardProps {
    item: any;
    vendors: any[]; // Selected vendors for the enquiry
    mode: 'view' | 'edit';
    onQtyChange: (value: any) => void;
    onUomChange: (value: any) => void;
    onVendorPriceChange: (vendorId: string, value: any) => void;
    onDelete: () => void;
    config?: Record<string, string>;
}

const QuotationItemCard: React.FC<QuotationItemCardProps> = ({
    item,
    vendors,
    mode,
    onQtyChange,
    onUomChange,
    onVendorPriceChange,
    onDelete,
    config = {}
}) => {
    const isEdit = mode !== 'view';
    const selectedTheme = useSelector(userTheme);
    const t = useSelector(currentScreenLangData('purchase_enquiry'));
    const c = useSelector(currentScreenLangData('common'));
    const p = useSelector(currentScreenLangData('products'));

    const isVisible = (field: string) => config[field] !== 'hide';
    return (
        <Surface style={styles.card} elevation={1}>
            <View style={styles.header}>
                <View style={styles.productInfo}>
                    <Text style={styles.productName}>{item.product_variant_name} </Text>
                    <Text style={styles.hsnText}>{p.hsn || 'HSN'}: {item.hsn_code || '-'}</Text>
                    <Text style={styles.gstRate}>{t.gst || 'GST'}: {item.gst_rate}%</Text>
                </View>
                <View style={styles.totalSection}>
                    {isEdit && hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.DELETE) && (
                        <TouchableOpacity style={styles.deleteBtn} onPress={onDelete}>
                            <MaterialCommunityIcons name="delete-outline" size={20} color={theme.colors.error} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <Divider style={styles.divider} />

            {isEdit ? (
                <View style={styles.itemEditRow}>
                    <View style={styles.itemEditCol}>
                        <Text style={[styles.fieldLabel, { color: theme.colors.secondary, marginBottom: 2 }]}>{t.qty || 'Qty'}</Text>
                        <InputNumber
                            label=""
                            value={item.quantity}
                            onChangeText={onQtyChange}
                            placeholder="0"
                            allowDecimal={Utils.getAllowDecimal(item)}
                            dense={true}
                            style={{ height: 38, width: '100%', backgroundColor: '#fff' }}
                        />
                    </View>
                    {isVisible('uom') && (
                        <View style={styles.itemEditCol}>
                            <Text style={[styles.fieldLabel, { color: theme.colors.secondary, marginBottom: 2 }]}>{c.uom || t.uom || 'UOM'}</Text>
                            <CustomDropdown
                                options={(item.allowUoms || []).map((u: any) => ({ label: u.uom_code, value: u.uom_id }))}
                                value={item.uom_id || item.base_uom_id}
                                onSelect={onUomChange}
                                placeholder={c.select_uom || 'UOM'}
                                dense={true}
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, minHeight: 38, width: '100%' }}
                            />
                        </View>
                    )}
                </View>
            ) : (
                <View style={styles.viewGrid}>
                    <View style={styles.viewItem}>
                        <Text style={styles.viewLabel}>{t.qty || 'Qty'}</Text>
                        <Text style={styles.viewValue}>{Utils.QUANTITY_DECIMAL(item.quantity)} {isVisible('uom') ? (item.uom_code || item.base_uom_code) : ''}</Text>
                    </View>
                </View>
            )}

            {/* Vendor Quotes Section */}
            <View style={localStyles.vendorsSection}>
                <Text style={localStyles.sectionTitle}>{t.vendor_quotes || t.vendors_header || 'Vendor Quotes'}</Text>
                {vendors.map((v, idx) => {
                    const vp = item.vendors?.find((x: any) => x.vendor_id === v.vendor_id);
                    const gstRate = Number(item?.gst_rate || 0);
                    const price = Number(vp?.price || 0);
                    const subTotal = Number(vp?.sub_total || 0);
                    const gstAmt = Number(vp?.gst_amt || 0);
                    const total = Number(vp?.total || 0);

                    return (
                        <View key={v.vendor_id} style={[localStyles.vendorRow, idx > 0 && localStyles.vendorRowBorder]}>
                            <Text style={localStyles.vendorName}>{v.vendor_name || v.name}</Text>

                            <View>
                                {/* Row 1: Price & Subtotal */}
                                <View style={localStyles.quoteGrid}>
                                    <View style={localStyles.quoteCol}>
                                        <Text style={localStyles.quoteLabel}>{t.price || 'Price'}</Text>
                                        {isEdit ? (
                                            <InputNumber
                                                label=""
                                                value={vp?.price !== undefined ? vp.price : price}
                                                onChangeText={(val) => onVendorPriceChange(v.vendor_id, val)}
                                                allowDecimal={true}
                                                placeholder="0.00"
                                                dense={true}
                                                style={{ height: 38, width: '100%', backgroundColor: '#fff' }}
                                            />
                                        ) : (
                                            <Text style={localStyles.quoteValue}>{Utils.RupeesDisplay(price)}</Text>
                                        )}
                                    </View>
                                    {isVisible('sub_total') && (
                                        <View style={localStyles.quoteCol}>
                                            <Text style={localStyles.quoteLabel}>{t.sub_total || 'Subtotal'}</Text>
                                            <Text style={localStyles.quoteValue}>{Utils.RupeesDisplay(subTotal)}</Text>
                                        </View>
                                    )}
                                </View>

                                {/* Row 2: GST & Total */}
                                <View style={[localStyles.quoteGrid, { marginTop: 8 }]}>
                                    {isVisible('gst') && (
                                        <View style={localStyles.quoteCol}>
                                            <Text style={localStyles.quoteLabel}>{t.gst || 'GST'}</Text>
                                            <Text style={localStyles.quoteValue}>{Utils.RupeesDisplay(gstAmt)} ({gstRate}%)</Text>
                                        </View>
                                    )}
                                    {isVisible('total') && (
                                        <View style={localStyles.quoteCol}>
                                            <Text style={localStyles.quoteLabel}>{t.total || 'Total'}</Text>
                                            <Text style={[localStyles.quoteValue, { color: selectedTheme.primary, fontWeight: '800' }]}>
                                                {Utils.RupeesDisplay(total)}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                            </View>
                        </View>
                    );
                })}
            </View>
        </Surface>
    );
};

const localStyles = StyleSheet.create({
    vendorsSection: {
        backgroundColor: '#F1F5F9',
        borderRadius: 8,
        padding: 12,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '800',
        color: '#475569',
        marginBottom: 12,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    vendorRow: {
        paddingVertical: 12,
    },
    vendorRowBorder: {
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    vendorName: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 10,
    },
    quoteGrid: {
        flexDirection: 'row',
        gap: 12,
    },
    quoteCol: {
        flex: 1,
    },
    quoteLabel: {
        fontSize: 10,
        color: '#64748B',
        fontWeight: '600',
        marginBottom: 2,
    },
    quoteValue: {
        fontSize: 13,
        color: '#334155',
        fontWeight: '600',
    },
});

export default QuotationItemCard;
