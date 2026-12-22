import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, fetchAllStores, selectStoresGrouped, setGlobalLoading } from '@store';
import {
    getLocationSummary,
    locationSummary,
    locationRecords,
    locationSummaryLoading
} from './stockSlice';
import { currentScreenLangData } from '@store';
import { useRouter } from 'expo-router';
import { ROUTES } from '@constants/route-constants';
import { GRID_NAMES, DEFAULT_PAGINATION } from '@constants/common-constants';
import CommonDataTable from '@components/CommonDataTable';
import PageContainer from '@components/PageContainer';
import { CommonStyles as commonStyles } from '@/src/styles/common-styles';
import PermissionGuard from '@/src/components/PermissionGuard';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import BottomModal from '@/src/components/BottomModal';
import { AppText as Text } from '@/src/components/AppText';
import CustomDropdown from '@/src/components/CustomDropdown';
import { hasPermission } from '@/src/helpers/permission-helper';

const LocationStockScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const t = useSelector(currentScreenLangData("stock"));
    const c = useSelector(currentScreenLangData("common"));

    const data = useSelector(locationSummary);
    const totalRecords = useSelector(locationRecords);
    const loading = useSelector(locationSummaryLoading);
    const stores = useSelector(selectStoresGrouped);
    const [storeId, setStoreId] = useState<string | null>(null)
    const [filterVisible, setFilterVisible] = useState(false);
    const [paginationField, setPaginationField] = useState<any>({
        ...DEFAULT_PAGINATION,
        category_id: null,
        product_id: null,
        variantId: null,
        vendorIds: [],
        store_id: null,
    });
    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);
    const fetchData = useCallback(async (pField = paginationField) => {
        dispatch(getLocationSummary(pField));
    }, [dispatch]);

    useEffect(() => {
        const init = async () => {
            dispatch(setGlobalLoading(true));
            await fetchData(paginationField);
            dispatch(setGlobalLoading(false));
        };
        init();
    }, [dispatch]);

    useEffect(() => {
        fetchData(paginationField);
    }, [paginationField, fetchData]);

    const handleSearch = (val: string) => {
        setPaginationField((prev: any) => ({
            ...prev,
            searchValue: val,
            pageIndex: 1,
            first: 0
        }));
    };

    const handleRowClick = (item: any) => {
        router.push({
            pathname: ROUTES.MAIN.LOCATION_STOCK_DETAILS as any,
            params: { id: item?.location_id, location_name: item?.location_name }
        });
    };
    const columns = [
        { field: "location_name", header: t.location, required: true, isTitle: true },
        { field: "company_name", header: t.company },
        { field: "items_count", header: t.items_count, body: (rowData: any) => (<Text>{rowData?.items_count || 0}</Text>) },
    ];

    const openFilter = () => {
        setFilterVisible(true);
        dispatch(fetchAllStores());
    };

    const applyFilter = () => {
        setPaginationField((prev: any) => ({
            ...prev,
            store_id: storeId,
            pageIndex: 1,
            first: 0
        }));
        setFilterVisible(false);
    };

    const clearFilter = () => {
        setPaginationField((prev: any) => ({
            ...prev,
            store_id: null,
            pageIndex: 1,
            first: 0
        }));
        setFilterVisible(false);
    };

    const cardActions: any[] = [
        {
            label: c.view,
            icon: 'eye-outline',
            key: 'view',
            visible: () => hasPermission(permissionModule.LOCATION_STOCK, permissionActions.VIEW),
        },
    ]

    const handleActionPress = (key: string, item: any) => {
        if (key === 'view') {
            handleRowClick(item);
        }
    };

    return (
        <PermissionGuard resource={permissionModule.LOCATION_STOCK} action={permissionActions.VIEW}>
            <PageContainer title={t.location_stock || "Location Stock"}>
                <View style={commonStyles.screenContainer}>
                    <CommonDataTable
                        gridName={GRID_NAMES.LOCATION_STOCK_MASTER}
                        data={data}
                        gridColumns={columns}
                        loading={loading}
                        totalRecords={totalRecords}
                        pagination={{
                            pageIndex: paginationField.pageIndex,
                            pageSize: paginationField.pageSize,
                        }}
                        onPageChange={(page) => setPaginationField((prev: any) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }))}
                        onRefresh={() => fetchData(paginationField)}
                        onSearchChange={handleSearch}
                        searchValue={paginationField.searchValue}
                        showFilter={true}
                        onFilterPress={openFilter}
                        filterActive={paginationField.store_id !== null}
                        onClearFilter={() => setPaginationField((prev: any) => ({ ...prev, store_id: null, pageIndex: 1, first: 0 }))}
                        onActionPress={(key, item) => {
                            handleRowClick(item)
                        }}
                        cardActions={cardActions}
                    />

                    <BottomModal
                        visible={filterVisible}
                        onHide={() => setFilterVisible(false)}
                        onSubmit={applyFilter}
                        onCancel={clearFilter}
                        title={c.filter}
                    >
                        <View style={{ marginBottom: 16 }}>
                            <CustomDropdown
                                label={t.store || "Store"}
                                placeholder={t.select_store || "Select Store"}
                                options={storeOptions}
                                value={storeId}
                                onSelect={(val) => setStoreId(val ? String(val) : null)}
                                showClear={true}
                            />
                        </View>
                    </BottomModal>
                </View>
            </PageContainer>
        </PermissionGuard>
    );
};

export default LocationStockScreen;
