import React, { useEffect, useCallback } from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, setGlobalLoading } from '@store';
import {
    getStockByLocationId,
    locationStockData,
    locationStockLoading
} from './stockSlice';
import { currentScreenLangData } from '@store';
import { theme } from '@theme';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ROUTES } from '@constants/route-constants';
import { GRID_NAMES } from '@constants/common-constants';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import PageContainer from '@components/PageContainer';
import { CommonStyles as commonStyles } from '@/src/styles/common-styles';
import PermissionGuard from '@/src/components/PermissionGuard';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { Utils } from '@constants/utils';
import usePermission from '@/src/hooks/use-permission';

const LocationStockDetailsScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const params = useLocalSearchParams();
    const { hasPermission } = usePermission();
    const t = useSelector(currentScreenLangData("stock"));

    const data = useSelector(locationStockData);
    const loading = useSelector(locationStockLoading);

    const fetchData = useCallback(async () => {
        if (params.id) {
            dispatch(setGlobalLoading(true));
            await dispatch(getStockByLocationId(String(params.id)));
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch, params.id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleBinCard = (item: any) => {
        router.push({
            pathname: ROUTES.MAIN.BIN_CARD as any,
            params: {
                master_stock_id: item?.master_stock_id,
                store_id: item.store_id,
                store_name: item.store_name,
                product_name: item.product_variant_name,
                variant_name: item.product_variant_name,
                vendor_name: item.vendor_name,
                purchase_price: item.purchase_price,
            }
        });
    };

    const columns: GridField[] = [
        {
            field: "product_variant_name",
            header: t.product || "Product",
            required: true,
            isTitle: true,
        },
        {
            field: "store_name",
            header: t.store || "Store",
            isSubtitle: true,
        },
        {
            field: "store_stock_sku",
            header: t.sku || "SKU",
        },
        {
            field: "store_quantity",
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
        }
    ];

    const handleActionPress = (key: string, item: any) => {
        if (key === 'bin_card') handleBinCard(item);
    };

    return (
        <PermissionGuard resource={permissionModule.LOCATION_STOCK} action={permissionActions.VIEW}>
            <PageContainer
                title={params.location_name as string || t.location_stock_details || "Location Stock Details"}
            >
                <View style={commonStyles.screenContainer}>
                    <CommonDataTable
                        gridName={GRID_NAMES.LOCATION_STOCK_DETAILS}
                        data={Array.isArray(data) ? data : []}
                        gridColumns={columns}
                        loading={loading}
                        totalRecords={Array.isArray(data) ? data.length : 0}
                        onRefresh={fetchData}
                        cardActions={cardActions as any}
                        onActionPress={handleActionPress}
                    />
                </View>
            </PageContainer>
        </PermissionGuard>
    );
};

export default LocationStockDetailsScreen;
