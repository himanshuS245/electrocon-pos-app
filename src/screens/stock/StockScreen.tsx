import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState, userTheme } from '@store';
import {
    getAllStocks,
    getSkuByMSIdsThunk,
    stocksList,
    stocksLoading,
    stocksRecords
} from './stockSlice';
import { currentScreenLangData } from '@store';
import { Utils } from '@constants/utils';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import { theme } from '@theme';
import { AppText as Text } from '@components/AppText';
import { ProgressBar } from 'react-native-paper';
import { ROUTES } from '@constants/route-constants';
import { useRouter } from 'expo-router';
import StockFilterModal from './components/StockFilterModal';
import { CommonStyles } from '@/src/styles/common-styles';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { printStockBarcodes, shareStockBarcodesPdf } from './utils/StockPrint';
import Toast from 'react-native-toast-message';
import PageContainer from '@/src/components/PageContainer';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import PermissionGuard from '@/src/components/PermissionGuard';

const StockScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();
    const t = useSelector(currentScreenLangData("stock"));
    const c = useSelector(currentScreenLangData("common"));
    const selectedTheme = useSelector(userTheme);
    const data = useSelector(stocksList);
    const loading = useSelector(stocksLoading);
    const totalRecords = useSelector(stocksRecords);

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        category_id: null as string | null,
        product_id: null as string | null,
        variantId: null as string[] | null,
        vendorIds: [] as string[],
        storeId: null as string | null,
    });

    const [searchQuery, setSearchQuery] = useState(paginationField.searchValue);
    const [selectedRows, setSelectedRows] = useState<any[]>([]);
    const [filterVisible, setFilterVisible] = useState(false);

    const loadData = useCallback(async (params = paginationField) => {
        dispatch(getAllStocks(params));
    }, [dispatch]);

    useEffect(() => {
        loadData(paginationField);
    }, [paginationField, loadData]);

    // Reset selection on unmount or when navigating away
    useEffect(() => {
        return () => {
            setSelectedRows([]);
        };
    }, []);

    // Debounce search logic
    useEffect(() => {
        const handler = setTimeout(() => {
            if (searchQuery !== paginationField.searchValue) {
                setPaginationField(prev => ({ ...prev, searchValue: searchQuery, pageIndex: 1 }));
            }
        }, 500);

        return () => clearTimeout(handler);
    }, [searchQuery]);

    const onRefresh = () => {
        loadData(paginationField);
    };

    const handlePrintSelected = async () => {
        if (selectedRows.length === 0) return;
        try {
            const ids: any = selectedRows.map((item) => ({
                variant_id: item.variant_id,
                vendor_id: item.vendor_id
            }));
            const res = await dispatch(getSkuByMSIdsThunk(ids));
            if (getSkuByMSIdsThunk.fulfilled.match(res)) {
                await printStockBarcodes(res?.payload);
            }
        } catch (error) {
            Toast.show({ type: 'error', text1: 'Failed to print barcodes' });
        }
    };

    const handleShareSelected = async () => {
        if (selectedRows.length === 0) return;
        try {
            await shareStockBarcodesPdf(selectedRows);
        } catch (error) {
            Toast.show({ type: 'error', text1: 'Failed to share barcodes' });
        }
    };

    const handleRowClick = (item: any) => {
        router.push({
            pathname: ROUTES.MAIN.STOCK_DETAILS as any,
            params: {
                variant_id: item.variant_id,
                vendor_id: item.vendor_id,
                product_name: item.product_variant_name,
                master_stock_id: item.master_stock_id
            }
        });
    };

    const columns: GridField[] = [
        { field: "product_variant_name", header: t.product, isTitle: true, required: true },
        { field: "company_name", header: t.company, isSubtitle: true },
        { field: "vendor", header: t.vendor },
        { field: "purchase_price", header: t.avg_purchase_price, body: rowData => Utils.RupeesDisplay(rowData?.purchase_price) },
        {
            field: "stock",
            header: t.stock_per,
            body: (item) => {
                const limit = Number(item.low_stock_limit) || 1;
                const rawPercentage = (Number(item.total_store_quantity || 0) / limit) * 100;
                const percentage = Math.max(0, Math.min(rawPercentage, 100));
                const displayPercentage = Math.max(0, Math.round(rawPercentage));
                return (
                    <View style={{ width: 100, marginTop: 4 }}>
                        <ProgressBar
                            progress={percentage / 100}
                            color={percentage < 30 ? theme.colors.error : theme.colors.primary}
                            style={{ height: 6, borderRadius: 3 }}
                        />
                        <Text style={{ fontSize: 10, color: '#64748B', marginTop: 2 }}>
                            {displayPercentage > 100 ? 100 : displayPercentage}%
                        </Text>
                    </View>
                );
            }
        },
        {
            required: true,
            field: "total_store_quantity",
            header: t.all_store_quantity,
            isHeaderRight: true,
            body: (item) => (
                <View style={{ alignItems: 'flex-end' }}>
                    <Text variant='subtitle'>
                        {Utils.QUANTITY_DECIMAL(item.total_store_quantity)}
                    </Text>
                    <Text variant='caption'>{item.uom_code}</Text>
                </View>
            )
        },
        {
            field: "total_reserved",
            header: t.reserved,
            body: (rowData) => {
                const qty = parseFloat(rowData.total_reserved);
                return qty !== null && !isNaN(qty)
                    ? Utils.QUANTITY_DECIMAL(qty) + " " + (rowData?.uom_code || "")
                    : "-";
            }
        },
        { field: "low_stock_limit", header: t.low_stock_limit, body: (rowData) => parseFloat(rowData.low_stock_limit) > 0 ? Utils.QUANTITY_DECIMAL(rowData.low_stock_limit) + " " + (rowData?.uom_code || "") : "-" },
    ];

    const isFilterActive = useMemo(() => {
        return (
            paginationField.category_id !== null ||
            paginationField.product_id !== null ||
            (paginationField.variantId && paginationField.variantId.length > 0) ||
            paginationField.vendorIds.length > 0 ||
            paginationField.storeId !== null ||
            paginationField.searchValue !== ""
        );
    }, [paginationField]);

    const handleClearFilter = () => {
        setPaginationField({
            ...DEFAULT_PAGINATION,
            category_id: null,
            product_id: null,
            variantId: null,
            vendorIds: [],
            storeId: null,
        });
        setSearchQuery("");
    };

    return (
        <PermissionGuard resource={permissionModule.STOCK} action={permissionActions.VIEW}>
            <PageContainer title={t.master_stock}>
                <View style={CommonStyles.screenContainer}>
                    <CommonDataTable
                        gridName={GRID_NAMES.MASTER_STOCK}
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
                        searchValue={searchQuery}
                        onSearchChange={setSearchQuery}
                        showFilter={true}
                        onFilterPress={() => setFilterVisible(true)}
                        filterActive={isFilterActive}
                        onClearFilter={handleClearFilter}
                        isSelectable={true}
                        selectedRows={selectedRows}
                        onSelectionChange={setSelectedRows}
                        headerRight={
                            selectedRows.length > 0 && hasPermission(permissionModule.STOCK, permissionActions.PRINT) ? (
                                <View style={CommonStyles.headerActions}>
                                    <TouchableOpacity style={CommonStyles.iconBtn} onPress={handleShareSelected}>
                                        <MaterialCommunityIcons name="share-variant" size={20} color={selectedTheme.primary} />
                                    </TouchableOpacity>
                                    <TouchableOpacity style={CommonStyles.iconBtn} onPress={handlePrintSelected}>
                                        <MaterialCommunityIcons name="printer" size={20} color={selectedTheme.primary} />
                                    </TouchableOpacity>
                                </View>
                            ) : null
                        }
                        cardActions={[
                            {
                                label: c.view || 'View',
                                icon: 'eye-outline',
                                key: 'view',
                            }
                        ]}
                        onActionPress={(key, item) => {
                            if (key === 'view') handleRowClick(item);
                        }}
                    />

                    <StockFilterModal
                        visible={filterVisible}
                        onHide={() => setFilterVisible(false)}
                        paginationField={paginationField}
                        setPaginationField={setPaginationField}
                    />
                </View>
            </PageContainer>
        </PermissionGuard>
    );
};

export default StockScreen;

const styles = StyleSheet.create({});
