import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, GetFullLocationByLocationId, setGlobalLoading } from '@store';
import {
    getStoreStock,
    saveProductLocationThunk,
    stockDetails,
    stockLoading
} from './stockSlice';
import { currentScreenLangData } from '@store';
import { Utils } from '@constants/utils';
import { theme } from '@theme';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ROUTES } from '@constants/route-constants';
import { GRID_NAMES } from '@constants/common-constants';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import PageContainer from '@components/PageContainer';
import { CommonStyles as commonStyles } from '@/src/styles/common-styles';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import SetLocationModal from './components/SetLocationModal';
import Toast from 'react-native-toast-message';
import PermissionGuard from '@/src/components/PermissionGuard';

const StockDetailsScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();
    const params = useLocalSearchParams();
    const t = useSelector(currentScreenLangData("stock"));
    const c = useSelector(currentScreenLangData("common"));

    const data = useSelector(stockDetails);
    const loading = useSelector(stockLoading);

    const [locationModalVisible, setLocationModalVisible] = useState(false);
    const [selectedItem, setSelectedItem] = useState<any>(null);

    const fetchData = async () => {
        if (params.variant_id && params.vendor_id) {
            dispatch(setGlobalLoading(true));
            await dispatch(getStoreStock({
                variant_id: String(params.variant_id),
                vendor_id: String(params.vendor_id)
            }));
            dispatch(setGlobalLoading(false));
        }
    };
    useEffect(() => {
        fetchData();
    }, [dispatch, params.variant_id, params.vendor_id]);

    const handleBinCard = (item: any) => {
        router.push({
            pathname: ROUTES.MAIN.BIN_CARD as any,
            params: {
                master_stock_id: item?.master_stock_id,
                store_id: item.store_id,
                store_name: item.store_name,
                product_name: params?.product_name,
                variant_name: item.variant_name,
                vendor_name: item.vendor,
                purchase_price: item.purchase_price,
                master_quantity: item.master_quantity
            }
        });
    };

    const handleAssignLocation = async (item: any) => {
        setSelectedItem(item);
        setLocationModalVisible(true);
    };

    const handleLocationSubmit = async () => {
        setSelectedItem(null);
        fetchData();
    };
    const columns: GridField[] = [
        {
            field: "store_name",
            header: t.store || "Store",
            required: true,
            isTitle: true,
            body: (rowData) => rowData.store_name || "-"
        },
        { field: "store_stock_sku", header: t.store_stock_sku || "SKU", isSubtitle: true },
        {
            field: "store_quantity",
            required: true,
            header: t.store_quantity || "Store Qty",
            isHeaderRight: true,
            body: (rowData) => {
                const qty = Number(rowData.store_quantity);
                return !isNaN(qty)
                    ? `${Utils.QUANTITY_DECIMAL(qty)} ${rowData.uom_code ?? "-"}`
                    : "-";
            }
        },
        {
            field: "purchase_price",
            required: true,
            header: t.purchase_price || "Purchase Price",
            body: rowData => Utils.RupeesDisplay(rowData?.purchase_price)
        },
        {
            field: "total_on_demand_qty",
            header: t.total_on_demand_qty || "On Demand Qty",
            body: (rowData) => {
                const qty = Number(rowData.total_on_demand_qty);
                return !isNaN(qty)
                    ? `${Utils.QUANTITY_DECIMAL(qty)} ${rowData.uom_code ?? "-"}`
                    : "-";
            }
        },
        {
            field: "reserved",
            header: t.reserved || "Reserved",
            body: (rowData) => {
                const qty = Number(rowData.reserved);
                return !isNaN(qty)
                    ? `${Utils.QUANTITY_DECIMAL(qty)} ${rowData?.uom_code || ""}`
                    : "-";
            }
        },
        { field: "store_stock_location", header: t.location || "Location" }
    ];

    const cardActions = [
        {
            label: t.bin_card,
            icon: 'history',
            key: 'bin_card',
            visible: () => hasPermission(permissionModule.STOCK, permissionActions.BIN_CARD),
        },
        {
            label: t.set_location,
            icon: 'map-marker-plus-outline',
            key: 'assign_location',
            visible: () => hasPermission(permissionModule.STOCK, permissionActions.SET_LOCATION),
        }
    ];

    const handleActionPress = (key: string, item: any) => {
        if (key === 'bin_card') handleBinCard(item);
        else if (key === 'assign_location') handleAssignLocation(item);
    };

    return (
        <PermissionGuard resource={permissionModule.STOCK} action={permissionActions.VIEW}>
            <PageContainer
                title={t.store_stock}
            >
                <View style={commonStyles.screenContainer}>
                    <CommonDataTable
                        gridName={GRID_NAMES.STORE_STOCK}
                        data={Array.isArray(data) ? data : []}
                        gridColumns={columns}
                        loading={loading}
                        totalRecords={Array.isArray(data) ? data.length : 0}
                        onRefresh={() => {
                            if (params.variant_id && params.vendor_id) {
                                dispatch(getStoreStock({
                                    variant_id: String(params.variant_id),
                                    vendor_id: String(params.vendor_id)
                                }));
                            }
                        }}
                        cardActions={cardActions as any}
                        onActionPress={handleActionPress}
                    />
                </View>

                <SetLocationModal
                    visible={locationModalVisible}
                    onHide={() => setLocationModalVisible(false)}
                    item={selectedItem}
                    onSuccess={handleLocationSubmit}
                />
            </PageContainer>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    center: {
        justifyContent: 'center',
        alignItems: 'center',
    }
});

export default StockDetailsScreen;
