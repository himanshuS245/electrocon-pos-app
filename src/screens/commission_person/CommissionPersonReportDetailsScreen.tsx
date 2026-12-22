import React, { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { View, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import moment from 'moment';

import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import CustomDropdown from '@components/CustomDropdown';
import BottomModal from '@components/BottomModal';
import { AppDispatch, RootState, currentScreenLangData } from '@store';
import { theme } from '@theme';
import { setGlobalLoading } from '@store/slices/themeSlice';
import { Utils } from '@/src/services';
import { CommonStyles } from '@/src/styles/common-styles';

import {
    getCommissionPersonReportSummary,
    getCommissionPersonReportHistory,
} from './commissionPersonSlice';
import { companies, getAllCompany } from '../company/companySlice';

export default function CommissionPersonReportDetailsScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const t = useSelector(currentScreenLangData('commission_person')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const l = useSelector(currentScreenLangData('layout')) as any;
    const clientData = useSelector((state: RootState) => state.auth?.clientData);
    const companyId = clientData?.default_company_id || 0;
    const companyList = useSelector(companies) || [];

    const [summaryData, setSummaryData] = useState<any>(null);
    const [historyData, setHistoryData] = useState<{ orders: any[]; jvs: any[] }>({ orders: [], jvs: [] });
    const [searchValue, setSearchValue] = useState('');
    const [selectedCompanyId, setSelectedCompanyId] = useState<any>(companyId);
    const [filterVisible, setFilterVisible] = useState(false);
    const debounceRef = useRef<any>(null);

    const fetchDetails = useCallback(async (cid = selectedCompanyId, search = searchValue) => {
        if (!id) return;
        dispatch(setGlobalLoading(true));
        try {
            const payload = {
                id,
                company_id: cid || companyId,
                searchValue: search || '',
            };
            const [sumRes, histRes] = await Promise.all([
                dispatch(getCommissionPersonReportSummary(payload)),
                dispatch(getCommissionPersonReportHistory(payload)),
            ]);

            if (getCommissionPersonReportSummary.fulfilled.match(sumRes)) {
                const sData = sumRes.payload?.data ?? sumRes.payload;
                setSummaryData(sData);
            }
            if (getCommissionPersonReportHistory.fulfilled.match(histRes)) {
                const hData = histRes.payload?.data ?? histRes.payload;
                setHistoryData(hData || { orders: [], jvs: [] });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [id, companyId, dispatch, selectedCompanyId, searchValue]);

    useEffect(() => {
        dispatch(getAllCompany());
        fetchDetails(selectedCompanyId, searchValue);
    }, [id, selectedCompanyId]);

    const handleSearchChange = (text: string) => {
        setSearchValue(text);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            fetchDetails(selectedCompanyId, text);
        }, 500);
    };

    const ordersData = historyData?.orders || [];
    const jvsData = historyData?.jvs || [];

    const agentName = historyData?.orders?.[0]?.commission_person_name || summaryData?.commission_person_name || 'Commission Agent';
    const agentPhone = summaryData?.phone_no || ordersData?.[0]?.phone_no || 'N/A';
    const agentRole = summaryData?.role || ordersData?.[0]?.role || 'Agent';

    const totalEarned = Number(summaryData?.total_commission_earned || 0);
    const totalPaid = Number(summaryData?.total_paid || 0);
    const pendingPayable = Number(summaryData?.pending_payable || (totalEarned - totalPaid));

    // Summary Cards Data
    const summaryCards = useMemo(() => [
        {
            title: t?.agent_details || 'Agent Details',
            value: agentName,
            subtitle: `${agentPhone} • ${agentRole}`,
            icon: 'account-outline',
            color: theme.colors.primary,
        },
        {
            title: t?.total_earned || 'Total Earned',
            value: Utils.NumberFormate(totalEarned),
            subtitle: 'From Sales Orders',
            icon: 'wallet-outline',
            color: theme.colors.primary,
        },
        {
            title: t?.total_paid || 'Total Paid (JV)',
            value: Utils.NumberFormate(totalPaid),
            subtitle: 'Settled Payments',
            icon: 'cash-check',
            color: theme.colors.primary,
        },
        {
            title: t?.pending_payable || 'Pending Payable',
            value: Utils.NumberFormate(pendingPayable),
            subtitle: 'Outstanding Balance',
            icon: 'alert-circle-outline',
            color: pendingPayable > 0 ? theme.colors.error : theme.colors.primary,
        },
    ], [t, agentName, agentPhone, agentRole, totalEarned, totalPaid, pendingPayable]);

    // Order Columns: includes store_name, commission_type, commission_amount
    const orderColumns: GridField[] = [
        { field: 'so_number', header: l?.so_number || 'SO Number', required: true, isTitle: true },
        {
            field: 'so_date',
            header: c?.date || 'Date',
            isSubtitle: true,
            body: (r: any) => r.so_date ? moment(r.so_date).format('DD-MM-YYYY') : '-',
        },
        { field: 'customer_name', header: l?.customer || c?.customer || 'Customer' },
        { field: 'store_name', header: c?.store_name || l?.store_name || 'Store Name', body: (r: any) => r.store_name || '-' },
        {
            field: 'so_net_payable',
            header: c?.net_payable || l?.net_payable || 'Sale Net Amount',
            body: (r: any) => Utils.NumberFormate(r.so_net_payable || 0),
        },
        {
            field: 'commission_type',
            header: t?.commission_type || 'Commission Type',
            body: (r: any) => r.commission_type || '-',
        },
        {
            field: 'commission_value',
            header: t?.commission_rate || 'Rate/Value',
            body: (r: any) => `${r.commission_value || 0}${r.commission_type === 'Percentage' ? '%' : ''}`,
        },
        {
            field: 'commission_amount',
            header: t?.total_earned || 'Commission Earned',
            isHeaderRight: true,
            body: (r: any) => (
                <Text style={{ fontWeight: '700', color: theme.colors.primary }}>
                    {Utils.NumberFormate(r.commission_amount || 0)}
                </Text>
            ),
        },
    ];

    // JV Columns: includes debit and credit columns
    const jvColumns: GridField[] = [
        { field: 'voucher_no', header: c?.voucher_no || 'Voucher No', required: true, isTitle: true },
        {
            field: 'posting_date',
            header: c?.posting_date || c?.date || 'Date',
            isSubtitle: true,
            body: (r: any) => r.posting_date ? moment(r.posting_date).format('DD-MM-YYYY') : '-',
        },
        { field: 'voucher_type', header: c?.voucher_type || 'Voucher Type' },
        { field: 'narration', header: c?.narration || 'Narration' },
        {
            field: 'debit',
            header: c?.debit || 'Debit',
            isHeaderRight: true,
            body: (r: any) => r.debit > 0 ? Utils.NumberFormate(r.debit) : '-',
        },
        {
            field: 'credit',
            header: c?.credit || 'Credit',
            body: (r: any) => r.credit > 0 ? Utils.NumberFormate(r.credit) : '-',
        },
        { field: 'remarks', header: c?.remarks || 'Remarks', body: (r: any) => r.remarks || '-' },
    ];

    const companyOptions = companyList.map((comp: any) => ({
        label: comp.company_name,
        value: comp.company_id,
    }));

    return (
        <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
            <PageContainer title={agentName}>
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    {/* 4 Summary Cards Grid */}
                    <View style={styles.cardGrid}>
                        {summaryCards.map((card, idx) => (
                            <View key={idx} style={styles.summaryCard}>
                                <View style={styles.cardHeader}>
                                    <Text style={styles.cardTitle}>{card.title}</Text>
                                    <MaterialCommunityIcons name={card.icon as any} size={20} color={card.color} />
                                </View>
                                <Text style={[styles.cardVal, { color: card.color }]}>{card.value}</Text>
                                {card.subtitle && <Text style={styles.cardSub}>{card.subtitle}</Text>}
                            </View>
                        ))}
                    </View>

                    {/* Section 1: Connected Sales Orders */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>
                            {t?.connected_orders || 'Connected Sales Orders & Inquiries'} ({ordersData.length})
                        </Text>

                        {/* Search & Company Filter in One Single Row */}
                        <View style={styles.searchFilterRow}>
                            <View style={styles.searchBox}>
                                <MaterialCommunityIcons name="magnify" size={18} color="#9CA3AF" />
                                <TextInput
                                    style={styles.searchInput}
                                    placeholder="Search Orders..."
                                    placeholderTextColor="#9CA3AF"
                                    value={searchValue}
                                    onChangeText={handleSearchChange}
                                    returnKeyType="search"
                                />
                                {searchValue.length > 0 && (
                                    <TouchableOpacity onPress={() => handleSearchChange('')}>
                                        <MaterialCommunityIcons name="close-circle" size={16} color="#9CA3AF" />
                                    </TouchableOpacity>
                                )}
                            </View>

                            {companyOptions.length > 1 && (
                                <TouchableOpacity
                                    style={[
                                        styles.filterBtn,
                                        selectedCompanyId !== companyId && styles.filterBtnActive
                                    ]}
                                    onPress={() => setFilterVisible(true)}
                                    activeOpacity={0.75}
                                >
                                    <MaterialCommunityIcons
                                        name="filter-variant"
                                        size={20}
                                        color={selectedCompanyId !== companyId ? theme.colors.primary : theme.colors.onSurface}
                                    />
                                    {selectedCompanyId !== companyId && <View style={styles.filterDot} />}
                                </TouchableOpacity>
                            )}
                        </View>

                        <CommonDataTable
                            gridName="cp_report_orders"
                            data={ordersData}
                            totalRecords={ordersData.length}
                            loading={false}
                            gridColumns={orderColumns}
                            keyExtractor={(item: any, idx: number) => String(item.so_id || idx)}
                            showFilter={false}
                            hideConfigButton={true}
                            showNewButton={false}
                            showRefresh={false}
                            scrollEnabled={false}
                        />
                    </View>

                    {/* Section 2: JV Payment Settlements */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>
                            {t?.jv_settlements || 'Journal Voucher Payment Settlements'} ({jvsData.length})
                        </Text>
                        <CommonDataTable
                            gridName="cp_report_jvs"
                            data={jvsData}
                            totalRecords={jvsData.length}
                            loading={false}
                            gridColumns={jvColumns}
                            keyExtractor={(item: any, idx: number) => String(item.journal_id || idx)}
                            showFilter={false}
                            showSearch={false}
                            hideConfigButton={true}
                            showNewButton={false}
                            showRefresh={false}
                            scrollEnabled={false}
                        />
                    </View>
                </ScrollView>
            </PageContainer>

            {/* Filter Modal for Company Selection */}
            <BottomModal
                visible={filterVisible}
                onHide={() => setFilterVisible(false)}
                title={c?.filter || 'Filter Company'}
                onSubmit={() => setFilterVisible(false)}
                onCancel={() => setFilterVisible(false)}
                submitLabel={c?.apply || 'Apply'}
            >
                <View style={{ gap: 12 }}>
                    <Text style={CommonStyles.fieldLabel}>{c?.company || 'Company'}</Text>
                    <CustomDropdown
                        data={companyOptions}
                        value={selectedCompanyId}
                        onChange={(val) => {
                            setSelectedCompanyId(val);
                            fetchDetails(val, searchValue);
                        }}
                        labelField="label"
                        valueField="value"
                        placeholder="Select Company"
                    />
                </View>
            </BottomModal>
        </View>
    );
}

const styles = StyleSheet.create({
    scrollContent: {
        paddingVertical: 8,
        gap: 16,
    },
    cardGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    summaryCard: {
        flex: 1,
        minWidth: '45%',
        backgroundColor: theme.colors.surface,
        borderRadius: 10,
        padding: 12,
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    cardTitle: {
        fontSize: 11,
        fontWeight: '600',
        color: theme.colors.onSurfaceVariant,
        textTransform: 'uppercase',
    },
    cardVal: {
        fontSize: 16,
        fontWeight: '700',
    },
    cardSub: {
        fontSize: 11,
        color: theme.colors.onSurfaceVariant,
        marginTop: 2,
    },
    section: {
        gap: 8,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: theme.colors.onSurface,
        paddingHorizontal: 4,
    },
    searchFilterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 4,
        marginVertical: 4,
    },
    searchBox: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.colors.surface,
        borderRadius: 10,
        paddingHorizontal: 10,
        height: 40,
        gap: 6,
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: theme.colors.onSurface,
        paddingVertical: 0,
    },
    filterBtn: {
        width: 40,
        height: 40,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    filterBtnActive: {
        borderColor: theme.colors.primary,
        backgroundColor: '#f0fdf9',
    },
    filterDot: {
        position: 'absolute',
        top: 6,
        right: 6,
        width: 7,
        height: 7,
        borderRadius: 3.5,
        backgroundColor: theme.colors.primary,
    },
});
