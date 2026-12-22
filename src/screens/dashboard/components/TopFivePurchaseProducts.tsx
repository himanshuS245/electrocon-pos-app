import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';

import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@store';
import { fetchTopPurchases, topPurchasesData, topPurchasesLoading, topPurchasesRecords } from '../dashboardSlice';
import { companiesList, fetchCompanies } from '../dashboardSlice';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import { currentScreenLangData } from '@store';
import { Utils } from '@constants/utils';
import { DEFAULT_PAGINATION } from '@constants/common-constants';
import moment from 'moment';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { theme } from '@theme';
import { AppText as Text } from '@components/AppText';
import { CommonStyles } from '@/src/styles/common-styles';
import ProductListCard from '@components/ProductListCard';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TouchableOpacity } from 'react-native';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';

const TopFivePurchaseProducts = () => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("dashboard"));
    const c = useSelector(currentScreenLangData("common"));

    const data = useSelector(topPurchasesData);
    const loading = useSelector(topPurchasesLoading);
    const totalRecords = useSelector(topPurchasesRecords);
    const companies = useSelector(companiesList);

    const firstDay = moment().startOf('month').format('YYYY-MM-DD');
    const lastDay = moment().endOf('month').format('YYYY-MM-DD');

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        pageSize: 5,
        sortColumn: "total_quantity",
        orderBy: "desc",
        start_date: firstDay,
        end_date: lastDay,
        company_id: null as number | null,
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        company_id: null as number | null,
        start_date: firstDay,
        end_date: lastDay,
    });

    const loadData = useCallback(async (params = paginationField) => {
        dispatch(fetchTopPurchases(params));
    }, [dispatch]);

    useEffect(() => {
        loadData(paginationField);
    }, [paginationField]);

    useEffect(() => {
        dispatch(fetchCompanies());
    }, [dispatch]);

    const columns: GridField[] = [
        { field: "product_variant_name", header: c.product || "Product", isTitle: true, required: true },
        { field: "category_name", header: c.category || "Category", isSubtitle: true },
        { field: "vendors", header: c.vendor || "Vendors" },
        {
            field: "total_quantity",
            header: c.quantity || "Qty",
            isHeaderRight: true,
            body: (item) => (
                <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontWeight: '700', color: theme.colors.primary }}>
                        {Utils.QUANTITY_DECIMAL(item.total_quantity)}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#64748B' }}>{item.base_uom_code}</Text>
                </View>
            )
        }
    ];

    const companyOptions = useMemo(() => companies.map(comp => ({
        label: comp.company_name,
        value: comp.company_id
    })), [companies]);

    const onRefresh = () => {
        loadData(paginationField);
    };

    const applyFilters = () => {
        setPaginationField(prev => ({
            ...prev,
            ...filters,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        const reset = {
            company_id: null,
            start_date: firstDay,
            end_date: lastDay,
        };
        setFilters(reset);
        setPaginationField(prev => ({
            ...prev,
            ...reset,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const isDateRangeActive = paginationField.start_date !== firstDay || paginationField.end_date !== lastDay;
    const isFilterActive = isDateRangeActive || paginationField.company_id !== null;

    return (
        <View style={{ flex: 1, paddingHorizontal: theme.spacing.s }}>
            <View style={styles.headerRow}>
                <Text style={CommonStyles.sectionTitle}>{c.top_purchase_products}</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                        style={[styles.iconBtn, paginationField.company_id !== null && styles.iconBtnActive]}
                        onPress={() => setFilterVisible(true)}
                    >
                        <MaterialCommunityIcons
                            name="filter-variant"
                            size={20}
                            color={paginationField.company_id !== null ? theme.colors.primary : '#64748B'}
                        />
                    </TouchableOpacity>
                </View>
            </View>

            {isFilterActive && (
                <View style={styles.filterActiveBar}>
                    <MaterialCommunityIcons name="filter-check" size={14} color={theme.colors.primary} />
                    <Text style={styles.filterActiveText}>
                        {isDateRangeActive ? `${moment(paginationField.start_date).format('DD/MM/YYYY')} - ${moment(paginationField.end_date).format('DD/MM/YYYY')}` : c.filter_active}
                    </Text>
                    <TouchableOpacity onPress={clearFilters} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Text style={styles.clearFilterText}>{c.clear}</Text>
                    </TouchableOpacity>
                </View>
            )}

            <ProductListCard
                title=""
                data={data}
                isLoading={loading}
                type="purchase"
                emptyMessage={t.no_records_found}
            />

            <BottomModal
                visible={filterVisible}
                onHide={() => setFilterVisible(false)}
                title={c.filter}
                onSubmit={applyFilters}
                onCancel={clearFilters}
            >
                <CustomDropdown
                    label={c.select_company}
                    placeholder={c.select_company}
                    options={companyOptions}
                    value={filters.company_id}
                    onSelect={(val) => setFilters(prev => ({ ...prev, company_id: val }))}
                    showClear={true}
                />
                <View style={{ marginTop: 16 }}>
                    <SimpliDateTimePicker
                        label={c.start_date}
                        value={filters.start_date}
                        onChange={(val) => setFilters(p => ({ ...p, start_date: val }))}
                        mode="date"
                    />
                    <SimpliDateTimePicker
                        label={c.end_date}
                        value={filters.end_date}
                        onChange={(val) => setFilters(p => ({ ...p, end_date: val }))}
                        mode="date"
                    />
                </View>
            </BottomModal>
        </View>
    );
};

const styles = StyleSheet.create({
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 5,
    },
    iconBtn: {
        width: 36,
        height: 36,
        borderRadius: 8,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    iconBtnActive: {
        borderColor: theme.colors.primary,
        backgroundColor: '#f0fdf9',
    },
    filterActiveBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f0fdf9',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#a7f3d0',
        marginBottom: 8,
        gap: 6,
    },
    filterActiveText: {
        flex: 1,
        fontSize: 12,
        fontWeight: '700',
        color: theme.colors.primary,
    },
    clearFilterText: {
        fontSize: 12,
        color: theme.colors.error,
        fontWeight: '600',
    },
});

export default TopFivePurchaseProducts;
