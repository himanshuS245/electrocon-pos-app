import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, setGlobalLoading } from '@store';
import {
    getStockActivityAction,
    selectStockActivitiesPagi,
    selectStockActivitiesPagiLoading,
    selectStockActivitiesPagiRecords,
    removeStockActivityPagiDataLocally
} from '@/src/screens/purchaseOrder/activity/activitySlice';
import { currentScreenLangData } from '@store';
import { Utils } from '@constants/utils';
import { DEFAULT_PAGINATION } from '@constants/common-constants';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import { theme } from '@theme';
import { AppText as Text } from '@components/AppText';
import { useLocalSearchParams } from 'expo-router';
import { CommonStyles } from '@/src/styles/common-styles';
import { inventoryStyles } from '@/src/styles/inventory-styles';
import PageContainer from '@/src/components/PageContainer';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { fetchAllStores, selectStoresGrouped } from '@/src/screens/store/storeSlice';
import PermissionGuard from '@/src/components/PermissionGuard';
import { permissionActions, permissionModule } from '@constants/permission-constants';

const BinCardScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const params = useLocalSearchParams();
    const t = useSelector(currentScreenLangData("stock"));
    const c = useSelector(currentScreenLangData("common"));

    const data = useSelector(selectStockActivitiesPagi);
    const loading = useSelector(selectStockActivitiesPagiLoading);
    const totalRecords = useSelector(selectStockActivitiesPagiRecords);
    const stores = useSelector(selectStoresGrouped);

    const [filterVisible, setFilterVisible] = useState(false);
    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        sortColumn: "",
        orderBy: "desc",
        master_stock_id: params?.master_stock_id ? String(params?.master_stock_id) : null,
        store_id: params?.store_id ? String(params?.store_id) : null,
    });

    const loadData = useCallback(async (pField = paginationField) => {
        dispatch(getStockActivityAction(pField));
    }, [dispatch]);

    useEffect(() => {
        const init = async () => {
            dispatch(setGlobalLoading(true));
            await loadData(paginationField);
            await dispatch(fetchAllStores());
            dispatch(setGlobalLoading(false));
        };
        init();
        return () => {
            dispatch(removeStockActivityPagiDataLocally());
        };
    }, []);

    useEffect(() => {
        loadData(paginationField);
    }, [paginationField]);

    const onRefresh = () => {
        loadData(paginationField);
    };

    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);

    const columns: GridField[] = [
        { field: "store_name", header: t.store, isTitle: true },
        {
            field: "reference",
            header: "Ref#",
            isSubtitle: true,
            body: (item) => {
                if (item.grn_number) return `GRN: ${item.grn_number} (${item.po_number || "-"})`;
                if (item.dc_number) return `DC: ${item.dc_number} (${item.so_number || "-"})`;
                if (item.transfer_no) return `TRF: ${item.transfer_no}`;
                if (item.return_number) return `RTN: ${item.return_number} (${item.po_number || item.so_number || "-"})`;
                if (item.sc_number) return `SC: ${item.sc_number}`;
                return "-";
            }
        },
        {
            field: "stock_balance",
            header: t.in + "/" + t.out,
            body: (item) => {
                const isIN = item.grn_number || (item.transfer_no && item.type === "IN") || (item.return_number && item.type === "IN") || (item.sc_number && item.type === "STOCK_COUNT_IN");
                const isOUT = item.dc_number || (item.transfer_no && item.type === "OUT") || (item.return_number && item.type === "OUT") || (item.sc_number && item.type === "STOCK_COUNT_OUT");

                const qtyStr = `${Utils.QUANTITY_DECIMAL(item.quantity)} ${item.uom_code || ""}`;

                if (isIN) return <Text style={inventoryStyles.binCardMovementIn}>+{qtyStr}</Text>;
                if (isOUT) return <Text style={inventoryStyles.binCardMovementOut}>-{qtyStr}</Text>;
                return <Text>-</Text>;
            }
        },
        {
            field: "balance",
            header: t.balance || "Balance",
            isHeaderRight: true,
            body: (item) => (
                <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontWeight: '700', color: theme.colors.primary }}>
                        {Utils.QUANTITY_DECIMAL(item.balance)}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#64748B' }}>{item.uom_code}</Text>
                </View>
            )
        },
        { field: "remarks", header: t.remarks, },
        {
            field: "created_on",
            header: t.created_at,
            body: (rowData) => { return Utils.DateFormate(rowData?.created_on) }
        },
        { field: "created_name", header: t.created_by, },
    ];

    return (
        <PermissionGuard resource={permissionModule.STOCK} action={permissionActions.BIN_CARD}>
            <PageContainer title={t.bin_card || "Bin Card"}>
                <View style={CommonStyles.screenContainer}>
                    <CommonDataTable
                        data={data}
                        gridColumns={columns}
                        loading={loading}
                        totalRecords={totalRecords}
                        pagination={{
                            pageIndex: paginationField.pageIndex,
                            pageSize: paginationField.pageSize,
                        }}
                        onPageChange={(page) => setPaginationField(prev => ({ ...prev, pageIndex: page }))}
                        onRefresh={onRefresh}
                        showFilter={true}
                        onFilterPress={() => setFilterVisible(true)}
                        filterActive={paginationField.store_id !== null}
                        onClearFilter={() => setPaginationField(prev => ({ ...prev, store_id: null, pageIndex: 1 }))}
                    />

                    <BottomModal
                        visible={filterVisible}
                        onHide={() => setFilterVisible(false)}
                        title={t.select_store || "Select Store"}
                        onSubmit={() => setFilterVisible(false)}
                    >
                        <CustomDropdown
                            label={t.store || "Store"}
                            placeholder={t.select_store || "Select Store"}
                            options={storeOptions}
                            value={paginationField.store_id}
                            onSelect={(val) => setPaginationField(prev => ({ ...prev, store_id: val, pageIndex: 1 }))}
                            showClear={true}
                        />
                    </BottomModal>
                </View>
            </PageContainer>
        </PermissionGuard>
    );
};

export default BinCardScreen;
