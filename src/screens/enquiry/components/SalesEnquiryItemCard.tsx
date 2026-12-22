import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { Utils } from '@services';
import { Divider, Surface, Checkbox } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { inventoryStyles } from '@/src/styles/inventory-styles';
import InputNumber from '@components/InputNumber';
import CustomDropdown from '@components/CustomDropdown';
import DataTableImage from '@components/DataTableImage';
import ImagePreviewModal from '@components/ImagePreviewModal';
import { useSelector } from 'react-redux';
import { userTheme, currentScreenLangData } from '@/src/store';
import { commonItemCardStyles as styles } from '@/src/styles/common-item-card-styles';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import useAllowNegativeStock from '@/src/hooks/useAllowNegativeStock';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
interface SalesEnquiryItemCardProps {
    item: any;
    mode: 'view' | 'edit';
    onValueChange: (rowData: any, field: string, value: any, rowIndex: number) => void;
    onGetConvertedQty?: (args: any) => void;
    onDelete: (item: any) => void;
    isSameState: boolean;
    config: Record<string, string>;
    index: number;
}

const SalesEnquiryItemCard: React.FC<SalesEnquiryItemCardProps> = ({
    item,
    mode,
    onValueChange,
    onGetConvertedQty,
    onDelete,
    isSameState,
    config,
    index
}) => {
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
    const allowNegativeStock = useAllowNegativeStock();
    const selectedTheme = useSelector(userTheme);
    const c = useSelector(currentScreenLangData('common'));
    const t = useSelector(currentScreenLangData('enquiry'));

    const isEdit = mode === 'edit';
    const isVisible = (field: string) => config[field] !== 'hide';

    const images = [...(item.variant_image || []), ...(item.product_image || [])];

    const quantity = Number(item.quantity) || 0;
    const storeStock = Number(item.store_stock_quantity) || 0;

    const getIndicatorColor = () => {
        if (allowNegativeStock) return theme.colors.success;
        if (storeStock === 0) return theme.colors.error;
        if (storeStock < quantity) return '#EAB308'; // Warning color
        return theme.colors.success;
    };

    return (
        <Surface style={styles.card} elevation={1}>
            <View style={styles.header}>
                {isVisible('product_image') && (
                    <DataTableImage
                        images={images}
                        containerStyle={styles.productImage}
                        onPress={() => handleImageClick(images)}
                    />
                )}
                <View style={styles.productInfo}>
                    {isVisible('product_name') && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: getIndicatorColor(), marginRight: 6 }} />
                            <Text style={[styles.productName, { flex: 1 }]} numberOfLines={2}>
                                {item.product_variant_name || item.variant_name || item.product_name} ({item.hsn_code || 'N/A'})
                            </Text>
                        </View>
                    )}
                    {isVisible('store_stock_quantity') && (
                        <Text style={styles.viewValue}>
                            {t.store_qty}: {Utils.QUANTITY_DECIMAL(item.store_stock_quantity)} {item.base_uom_code || ''}
                        </Text>
                    )}
                    <Text style={styles.gstRate}>{t.gstin}: {item.gst_rate}%</Text>
                </View>
                {isVisible('netTotal') && (
                    <View style={styles.totalSection}>
                        <Text style={styles.itemTotalLabel}>{t.item_total || 'Total'}</Text>
                        <Text style={styles.itemTotalValue}>{Utils.RupeesDisplay(item.netTotal || item.sub_total)}</Text>
                        {isEdit && hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.DELETE) && (
                            <TouchableOpacity onPress={() => onDelete(item)} style={styles.deleteBtn}>
                                <MaterialCommunityIcons name="delete-outline" size={22} color={theme.colors.error} />
                            </TouchableOpacity>
                        )}
                    </View>
                )}
            </View>

            <Divider style={styles.divider} />

            {isEdit ? (
                <View style={{ marginTop: 12 }}>
                    <View style={styles.itemEditRow}>
                        {isVisible('quantity') && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.taxLabel}>{t.quantity || "Qty"}</Text>
                                <InputNumber
                                    label=""
                                    value={item.quantity}
                                    onChangeText={(val) => {
                                        onValueChange(item, 'quantity', val, index);
                                        onGetConvertedQty?.({ data: item, physicalQty: val, rowIndex: index });
                                    }}
                                    placeholder="0"
                                    allowDecimal={item.is_decimal_allow}
                                    error={item.errors?.quantity}
                                    dense={true}
                                    style={{ height: 38, backgroundColor: '#fff' }}
                                />
                            </View>
                        )}
                        {isVisible('selling_price') && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.taxLabel}>{t.price_excl_gst || "Price (Excl. GST)"}</Text>
                                <InputNumber
                                    label=""
                                    value={item.selling_price}
                                    onChangeText={(val) => onValueChange(item, 'selling_price', val, index)}
                                    placeholder="0.00"
                                    allowDecimal={Utils.getAllowDecimal(item)}
                                    error={item.errors?.selling_price}
                                    dense={true}
                                    style={{ height: 38, backgroundColor: '#fff' }}
                                />
                            </View>
                        )}
                        {isVisible('incl_price') && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.taxLabel}>{t.price_incl_gst || "Price (Incl. GST)"}</Text>
                                <InputNumber
                                    label=""
                                    value={item.incl_price}
                                    onChangeText={(val) => onValueChange(item, 'incl_price', val, index)}
                                    placeholder="0.00"
                                    allowDecimal={Utils.getAllowDecimal(item)}
                                    error={item.errors?.selling_price}
                                    dense={true}
                                    style={{ height: 38, backgroundColor: '#fff' }}
                                />
                            </View>
                        )}
                        {isVisible('uom_code') && (
                            <View style={styles.itemEditCol}>
                                <Text style={[styles.taxLabel, { color: '#000', fontWeight: '700', marginBottom: 4 }]}>{c.uom || "UOM"}</Text>
                                <CustomDropdown
                                    options={item.allowUoms?.map((u: any) => ({ label: u.uom_code, value: u.uom_id })) || []}
                                    value={item.uom_id || item.base_uom_id}
                                    onSelect={(val) => {
                                        onValueChange(item, 'uom_id', val, index);
                                        onGetConvertedQty?.({ data: item, uomID: val, rowIndex: index });
                                    }}
                                    placeholder={c.select_uom || "UOM"}
                                    containerStyle={{ marginVertical: 0 }}
                                    dense={true}
                                />
                            </View>
                        )}
                    </View>

                    <View style={styles.itemEditRow}>
                        {isVisible('discount_value') && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.taxLabel}>{t.discount_type || 'Disc. Type'}</Text>
                                <View style={[styles.discountTypeToggle, { height: 38 }]}>
                                    <TouchableOpacity
                                        style={[styles.discountTypeBtn, item.discount_type === 'percent' && { backgroundColor: selectedTheme.primary }]}
                                        onPress={() => onValueChange(item, 'discount_type', 'percent', index)}
                                    >
                                        <Text style={[styles.discountTypeText, item.discount_type === 'percent' && styles.discountTypeTextActive]}>%</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.discountTypeBtn, item.discount_type === 'fixed' && { backgroundColor: selectedTheme.primary }]}
                                        onPress={() => onValueChange(item, 'discount_type', 'fixed', index)}
                                    >
                                        <Text style={[styles.discountTypeText, item.discount_type === 'fixed' && styles.discountTypeTextActive]}>₹</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                        {isVisible('discount_value') && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.taxLabel}>{t.discount || "Discount"}</Text>
                                <InputNumber
                                    label=""
                                    value={item.discount_value}
                                    onChangeText={(val) => onValueChange(item, 'discount_value', val, index)}
                                    placeholder="0.00"
                                    allowDecimal={true}
                                    dense={true}
                                    style={{ height: 38, backgroundColor: '#fff' }}
                                    error={item.errors?.discount_value}
                                />
                            </View>
                        )}
                    </View>

                    <View style={styles.itemEditRow}>
                        {isVisible('on_demand_flag') && (
                            <View style={[styles.itemEditCol, { flexDirection: 'row', alignItems: 'center', height: 38, marginTop: 16 }]}>
                                <Checkbox
                                    status={Number(item.on_demand_flag) === 1 ? 'checked' : 'unchecked'}
                                    onPress={() => onValueChange(item, 'on_demand_flag', Number(item.on_demand_flag) === 1 ? 0 : 1, index)}
                                    color={selectedTheme.primary}
                                />
                                <TouchableOpacity
                                    activeOpacity={0.7}
                                    onPress={() => onValueChange(item, 'on_demand_flag', Number(item.on_demand_flag) === 1 ? 0 : 1, index)}
                                >
                                    <Text style={[styles.taxLabel, { color: '#000', fontWeight: '600' }]}>{t.on_demand || "On Demand"}</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                        {isVisible('on_demand_qty') && (
                            <View style={styles.itemEditCol}>
                                <Text style={styles.taxLabel}>{t.on_demand_qty || "On Demand Qty"}</Text>
                                <InputNumber
                                    label=""
                                    value={item.on_demand_qty}
                                    onChangeText={(val) => onValueChange(item, 'on_demand_qty', val, index)}
                                    disabled={Number(item.on_demand_flag) !== 1}
                                    placeholder="0"
                                    allowDecimal={Utils.getAllowDecimal(item)}
                                    dense={true}
                                    style={{ height: 38, backgroundColor: '#fff' }}
                                />
                            </View>
                        )}
                    </View>
                </View>
            ) : (
                <View>
                    {(isVisible('quantity') || isVisible('selling_price') || isVisible('discount_amt')) && <View style={styles.viewGrid}>
                        {isVisible('quantity') && (
                            <View style={styles.viewItem}>
                                <Text style={styles.viewLabel}>{t.quantity || 'Qty'}</Text>
                                <Text style={styles.viewValue}>
                                    {Utils.QUANTITY_DECIMAL(item.quantity)} {item.uom_code}
                                </Text>
                            </View>
                        )}
                        {isVisible('selling_price') && (
                            <View style={styles.viewItem}>
                                <Text style={styles.viewLabel}>{t.price_excl_gst || 'Price (Excl. GST)'}</Text>
                                <Text style={styles.viewValue}>{Utils.RupeesDisplay(item.selling_price ?? item.unit_price)}</Text>
                            </View>
                        )}
                        {isVisible('incl_price') && item.incl_price !== undefined && (
                            <View style={styles.viewItem}>
                                <Text style={styles.viewLabel}>{t.price_incl_gst || 'Price (Incl. GST)'}</Text>
                                <Text style={styles.viewValue}>{Utils.RupeesDisplay(item.incl_price)}</Text>
                            </View>
                        )}
                        {isVisible('uom_code') && (
                            <View style={styles.viewItem}>
                                <Text style={styles.viewLabel}>{t.uom || 'UOM'}</Text>
                                <Text style={styles.viewValue}>{item.uom_code}</Text>
                            </View>
                        )}
                    </View>}
                    {(isVisible('on_demand_flag') || isVisible('on_demand_qty')) && (
                        <View style={[styles.viewGrid, { marginTop: 8 }]}>
                            {isVisible('on_demand_flag') && (
                                <View style={styles.viewItem}>
                                    <Text style={styles.viewLabel}>{t.on_demand}</Text>
                                    <Text style={styles.viewValue}>{Number(item.on_demand_flag) === 1 ? c.yes : c.no}</Text>
                                </View>
                            )}
                            {isVisible('on_demand_qty') && (
                                <View style={styles.viewItem}>
                                    <Text style={styles.viewLabel}>{t.on_demand_qty}</Text>
                                    <Text style={styles.viewValue}>{Utils.QUANTITY_DECIMAL(item.on_demand_qty)}</Text>
                                </View>
                            )}
                        </View>
                    )}
                </View>
            )}

            <View style={styles.taxSummary}>
                {isVisible('total_price') && (
                    <View style={styles.taxRow}>
                        <Text style={styles.taxLabel}>{t.total || 'Total'}</Text>
                        <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.total_price)}</Text>
                    </View>
                )}
                {isVisible('discount_amt') && (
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
                {isVisible('taxable_amt') && (
                    <View style={styles.taxRow}>
                        <Text style={styles.taxLabel}>{t.taxable_amt || 'Taxable'}</Text>
                        <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.taxable_amt)}</Text>
                    </View>
                )}
                {isSameState ? (
                    <>
                        {isVisible('cgst_amt') && (
                            <View style={styles.taxRow}>
                                <Text style={styles.taxLabel}>{t.cgst || 'CGST'} ({Number(item.gst_rate / 2)}%)</Text>
                                <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.cgst_amt || 0)}</Text>
                            </View>
                        )}
                        {isVisible('sgst_amt') && (
                            <View style={styles.taxRow}>
                                <Text style={styles.taxLabel}>{t.sgst || 'SGST'} ({Number(item.gst_rate / 2)}%)</Text>
                                <Text style={styles.taxValue}>{Utils.RupeesDisplay(item.sgst_amt || 0)}</Text>
                            </View>
                        )}
                    </>
                ) : (
                    isVisible('igst_amt') && (
                        <View style={styles.taxRow}>
                            <Text style={styles.taxLabel}>{t.igst || 'IGST'} ({Number(item.gst_rate)}%)</Text>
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
        </Surface>
    );
};


export default SalesEnquiryItemCard;
