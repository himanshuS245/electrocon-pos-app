import React, { useMemo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface, TextInput } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { Utils } from '@/src/services';
import { CommonStyles } from '@/src/styles/common-styles';
import InputNumber from '@components/InputNumber';
import CustomDropdown from '@components/CustomDropdown';
import { useSelector } from 'react-redux';
import { currentScreenLangData, selectGridConfig } from '@/src/store';
import { commonItemCardStyles as styles } from '@/src/styles/common-item-card-styles';
import { inventoryStyles } from '@/src/styles/inventory-styles';

import DataTableImage from '@components/DataTableImage';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import { useImagePreview } from '@/src/hooks/useImagePreview';

interface StockCountItemCardProps {
    item: any;
    mode: 'view' | 'edit';
    onItemChange?: (field: string, value: any) => void;
    onDelete?: () => void;
    config?: Record<string, string>;
    gridColumns?: any[];
}

const StockCountItemCard: React.FC<StockCountItemCardProps> = ({ item, mode, onItemChange, onDelete, config = {}, gridColumns = [] }) => {
    const isEdit = mode === 'edit';
    const diff = Number(item.difference || 0);
    const diffColor = diff > 0 ? '#10B981' : diff < 0 ? '#EF4444' : '#64748B';
    const gridConfig = useSelector(selectGridConfig);
    const t = useSelector(currentScreenLangData("stock_counting"));
    const c = useSelector(currentScreenLangData("common"));
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();

    const images = useMemo(() => {
        return [...(item.variant_image || []), ...(item.product_image || [])];
    }, [item.variant_image, item.product_image]);

    const currentConfig = useMemo(() => {
        if (!gridConfig) return {};
        let rawConfig = gridConfig;
        if (typeof rawConfig === 'string') {
            try {
                rawConfig = JSON.parse(rawConfig);
            } catch (e) {
                return {};
            }
        }
        return rawConfig || {};
    }, [gridConfig]);

    const isVisible = (field: string) => {
        const col = gridColumns.find(c => c.field === field);
        if (col?.required) return true;
        return currentConfig[field] !== "hide";
    };

    return (
        <Surface style={styles.card} elevation={1}>
            <View style={styles.header}>
                <View style={[CommonStyles.row, { flex: 1, alignItems: 'center', gap: 12 }]}>
                    {isVisible('image') && (
                        <DataTableImage
                            images={images}
                            containerStyle={{ alignSelf: 'flex-start' }}
                            onPress={() => { handleImageClick(images) }}
                        />
                    )}
                    <View style={styles.productInfo}>
                        {isVisible('product_name') && (
                            <>
                                <Text style={styles.productName}>{item.product_variant_name}</Text>
                                <Text style={styles.hsnText}>({item.hsn_code || 'N/A'})</Text>
                            </>
                        )}
                        {isVisible('vendor') && (
                            <Text variant="caption" style={{ color: '#64748B', marginTop: 2 }}>
                                {item.vendor_name || 'N/A'}
                            </Text>
                        )}
                    </View>
                </View>
                {isEdit && (
                    <TouchableOpacity onPress={onDelete} style={{ padding: 4, alignSelf: 'flex-start' }}>
                        <MaterialCommunityIcons name="delete-outline" size={20} color="#EF4444" />
                    </TouchableOpacity>
                )}
            </View>

            {/* Row 1: UOM and Physical Qty */}
            <View style={[inventoryStyles.gridRow, { alignItems: 'flex-start', marginBottom: 12 }]}>
                {isVisible('uom') && (
                    <View style={inventoryStyles.gridCol}>
                        <Text style={inventoryStyles.addressLabel}>{c.uom}</Text>
                        {isEdit ? (
                            <CustomDropdown
                                options={(item.allowUoms || []).map((u: any) => ({ label: u.uom_code, value: u.uom_id }))}
                                value={item.uom_id || item.base_uom_id}
                                onSelect={(val) => onItemChange?.('uom_id', val)}
                                placeholder={c.select_uom}
                                searchable
                                dense={true}
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, width: '100%' }}
                            />
                        ) : (
                            <Text style={styles.viewValue}>{item.uom_code || item.base_uom_code}</Text>
                        )}
                    </View>
                )}
                {isVisible('physical_qty') && (
                    <View style={inventoryStyles.gridCol}>
                        <Text style={inventoryStyles.addressLabel}>{t.physical_qty}</Text>
                        {isEdit ? (
                            <InputNumber
                                label=""
                                value={item.physical_qty}
                                onChangeText={(val) => onItemChange?.('physical_qty', val)}
                                placeholder="0.00"
                                allowDecimal={Utils.getAllowDecimal(item)}
                                dense={true}
                                style={{ height: 38, width: '100%', fontSize: 13, backgroundColor: '#fff' }}
                                contentStyle={{ height: 38, paddingVertical: 0 }}
                            />
                        ) : (
                            <Text style={styles.viewValue}>{Utils.QUANTITY_DECIMAL(item.physical_qty)}</Text>
                        )}
                    </View>
                )}
            </View>

            {/* Row 2: Stock Qty, Purchase Price, and Difference */}
            <View style={[CommonStyles.row, { marginBottom: 12, gap: 12, alignItems: 'flex-start' }]}>
                {isVisible('stock_qty') && (
                    <View style={CommonStyles.flex1}>
                        <Text style={inventoryStyles.addressLabel}>{t.stock_qty}</Text>
                        <Text style={styles.viewValue}>
                            {Utils.QUANTITY_DECIMAL(item.stock_qty)} {item.base_uom_code}
                        </Text>
                    </View>
                )}
                {isVisible('purchase_price') && (
                    <View style={CommonStyles.flex1}>
                        <Text style={inventoryStyles.addressLabel}>{t.purchase_price}</Text>
                        <Text style={styles.viewValue}>{Utils.RupeesDisplay(item.purchase_price)}</Text>
                    </View>
                )}
                {isVisible('difference') && (
                    <View style={CommonStyles.flex1}>
                        <Text style={inventoryStyles.addressLabel}>{t.difference}</Text>
                        <Text style={[styles.viewValue, { color: diffColor, fontWeight: '700' }]}>
                            {diff > 0 ? '+' : ''}{Utils.QUANTITY_DECIMAL(diff)} {item.base_uom_code}
                        </Text>
                    </View>
                )}
            </View>

            {/* Row 3: Remarks */}
            {isVisible('remarks') && (
                <View style={{ marginTop: 4 }}>
                    <Text style={inventoryStyles.addressLabel}>{t.remarks}</Text>
                    {isEdit ? (
                        <TextInput
                            mode="outlined"
                            value={item.item_remarks || ''}
                            onChangeText={(val) => onItemChange?.('item_remarks', val)}
                            placeholder={t.enter_remarks}
                            dense
                            style={{ backgroundColor: '#fff', fontSize: 13, height: 40 }}
                            contentStyle={{ height: 25, paddingVertical: 0 }}
                            outlineStyle={{ borderRadius: 8 }}
                        />
                    ) : (
                        <Text style={styles.viewValue}>{item.item_remarks || 'N/A'}</Text>
                    )}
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

export default StockCountItemCard;