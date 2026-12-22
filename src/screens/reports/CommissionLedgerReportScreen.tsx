import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import moment from 'moment';

import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { AppDispatch, RootState, currentScreenLangData } from '@store';
import { theme } from '@theme';
import { setGlobalLoading } from '@store/slices/themeSlice';
import { Utils } from '@/src/services';
import { CommonStyles } from '@/src/styles/common-styles';

import {
    getCommissionLedgerReport,
    commissionLedgerReportData,
    commissionLedgerReportLoading,
    commissionLedgerReportRecords,
} from './reportSlice';
import { getActiveCommissionPersons, selectActiveCommissionPersons } from '../commission_person/commissionPersonSlice';
import { companies, getAllCompany } from '../company/companySlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import ROUTES from '@/src/constants/route-constants';

const INITIAL_PAGINATION = {
    ...DEFAULT_PAGINATION,
    pageSize: 20,
    sortColumn: 'posting_date',
    orderBy: 'asc' as 'asc' | 'desc',
    commission_person_id: null as any,
    company_id: null as any,
    fy_id: null as any,
    start_date: moment().startOf('month').format('YYYY-MM-DD'),
    end_date: moment().endOf('month').format('YYYY-MM-DD'),
};

export default function CommissionLedgerReportScreen() {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const t = useSelector(currentScreenLangData('commission_person')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const clientData = useSelector((state: RootState) => state.auth?.clientData);
    const companyId = clientData?.default_company_id || 0;

    const reportData = useSelector(commissionLedgerReportData) || [];
    const isLoading = useSelector(commissionLedgerReportLoading);
    const totalRecords = useSelector(commissionLedgerReportRecords) || 0;

    const activeAgents = useSelector(selectActiveCommissionPersons) || [];
    const companyList = useSelector(companies) || [];
    const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];

    const [pagination, setPagination] = useState({
        ...INITIAL_PAGINATION,
        company_id: companyId,
    });
    const [searchValue, setSearchValue] = useState('');
    const [filterVisible, setFilterVisible] = useState(false);

    const [filterForm, setFilterForm] = useState({
        company_id: companyId,
        commission_person_id: null as any,
        fy_id: null as any,
        start_date: moment().startOf('month').format('YYYY-MM-DD'),
        end_date: moment().endOf('month').format('YYYY-MM-DD'),
    });

    const loadData = useCallback(async (params = pagination) => {
        dispatch(setGlobalLoading(true));
        try {
            await Promise.all([
                dispatch(getAllCompany()),
                dispatch(fetchFinancialYearDropdown()),
                dispatch(getActiveCommissionPersons(params.company_id || companyId)),
            ]);
            await dispatch(getCommissionLedgerReport(params));
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch, pagination, companyId]);

    useFocusEffect(
        useCallback(() => {
            loadData(pagination);
        }, [pagination])
    );

    // Totals calculation
    const totals = useMemo(() => {
        let totalDebit = 0;
        let totalCredit = 0;
        reportData.forEach((row: any) => {
            totalDebit += Number(row.debit) || 0;
            totalCredit += Number(row.credit) || 0;
        });
        return {
            totalDebit,
            totalCredit,
            netPayable: totalCredit - totalDebit,
        };
    }, [reportData]);

    const columns: GridField[] = [
        {
            field: 'posting_date',
            header: c?.date || 'Date',
            required: true,
            isTitle: true,
            body: (row: any) => row.posting_date ? moment(row.posting_date).format('DD-MM-YYYY') : '-',
        },
        {
            field: 'voucher_no',
            header: c?.voucher_no || 'Voucher No',
            required: true,
            isSubtitle: true,
        },
        {
            field: 'voucher_type',
            header: c?.voucher_type || 'Voucher Type',
        },
        {
            field: 'commission_person_name',
            header: t?.title || 'Commission Agent',
            body: (row: any) => (
                <TouchableOpacity
                    onPress={() => {
                        if (row.commission_person_id) {
                            router.push({
                                pathname: `${ROUTES.MAIN.COMMISSION_PERSON_REPORT_DETAILS}/[id]`,
                                params: { id: String(row.commission_person_id) }
                            } as any);
                        }
                    }}
                >
                    <Text style={{ color: theme.colors.primary, fontWeight: '700' }}>
                        {row.commission_person_name || '-'}
                    </Text>
                </TouchableOpacity>
            ),
        },
        {
            field: 'narration',
            header: c?.narration || 'Narration',
        },
        {
            field: 'debit',
            header: c?.debit || 'Debit',
            isHeaderRight: true,
            body: (row: any) => row.debit > 0 ? Utils.NumberFormate(row.debit) : '-',
        },
        {
            field: 'credit',
            header: c?.credit || 'Credit',
            body: (row: any) => row.credit > 0 ? Utils.NumberFormate(row.credit) : '-',
        },
        {
            field: 'remarks',
            header: c?.remarks || 'Remarks',
        },
    ];

    const handleSearchChange = (text: string) => {
        setSearchValue(text);
        const updated = { ...pagination, searchValue: text, pageIndex: 1 };
        setPagination(updated);
        dispatch(getCommissionLedgerReport(updated));
    };

    const handlePageChange = (page: number) => {
        const updated = { ...pagination, pageIndex: page, first: (page - 1) * pagination.pageSize };
        setPagination(updated);
        dispatch(getCommissionLedgerReport(updated));
    };

    const handleFilterSubmit = () => {
        const updated = { ...pagination, ...filterForm, pageIndex: 1 };
        setPagination(updated);
        dispatch(getCommissionLedgerReport(updated));
        setFilterVisible(false);
    };

    const handleClearFilter = () => {
        const resetForm = {
            company_id: companyId,
            commission_person_id: null,
            fy_id: null,
            start_date: moment().startOf('month').format('YYYY-MM-DD'),
            end_date: moment().endOf('month').format('YYYY-MM-DD'),
        };
        setFilterForm(resetForm);
        setSearchValue('');
        const updated = { ...INITIAL_PAGINATION, company_id: companyId };
        setPagination(updated);
        dispatch(getCommissionLedgerReport(updated));
        setFilterVisible(false);
    };

    const isFilterActive = !!(
        pagination.commission_person_id ||
        pagination.fy_id ||
        pagination.searchValue
    );

    const agentOptions = activeAgents.map((agent: any) => ({
        label: `${agent.name} (${agent.role || 'Agent'})`,
        value: agent.commission_person_id,
    }));

    const companyOptions = companyList.map((comp: any) => ({
        label: comp.company_name,
        value: comp.company_id,
    }));

    const fyOptions = fyDropdownData.map((fy: any) => ({
        label: fy.fy_name,
        value: fy.fy_id,
    }));

    return (
        <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
            <PageContainer title={t?.commission_ledger || 'Commission Ledger Report'}>
                <CommonDataTable
                    gridName={GRID_NAMES.COMMISSION_LEDGER_REPORT || 'commission_ledger_report'}
                    data={reportData}
                    totalRecords={totalRecords}
                    loading={isLoading}
                    gridColumns={columns}
                    keyExtractor={(item: any, idx: number) => String(item.journal_items_id || item.journal_id || idx)}
                    searchValue={searchValue}
                    onSearchChange={handleSearchChange}
                    searchPlaceholder={t?.search || 'Search ledger...'}
                    showFilter={true}
                    onFilterPress={() => setFilterVisible(true)}
                    filterActive={isFilterActive}
                    onClearFilter={handleClearFilter}
                    pagination={pagination}
                    onPageChange={handlePageChange}
                    rowsPerPage={pagination.pageSize}
                />

                {/* Footer Totals Summary Bar */}
                <View style={styles.totalsBar}>
                    <View style={styles.totalItem}>
                        <Text style={styles.totalLabel}>Total Debit</Text>
                        <Text style={[styles.totalVal, { color: theme.colors.error }]}>
                            {Utils.NumberFormate(totals.totalDebit)}
                        </Text>
                    </View>
                    <View style={styles.totalItem}>
                        <Text style={styles.totalLabel}>Total Credit</Text>
                        <Text style={[styles.totalVal, { color: theme.colors.primary }]}>
                            {Utils.NumberFormate(totals.totalCredit)}
                        </Text>
                    </View>
                    <View style={styles.totalItem}>
                        <Text style={styles.totalLabel}>Net Payable</Text>
                        <Text style={[styles.totalVal, { color: totals.netPayable >= 0 ? theme.colors.primary : theme.colors.error }]}>
                            {Utils.NumberFormate(totals.netPayable)}
                        </Text>
                    </View>
                </View>
            </PageContainer>

            {/* Filter Modal */}
            <BottomModal
                visible={filterVisible}
                onHide={() => setFilterVisible(false)}
                title={c?.filter || 'Filter'}
                onSubmit={handleFilterSubmit}
                onCancel={() => setFilterVisible(false)}
                submitLabel={c?.apply || 'Apply'}
            >
                <View style={{ gap: 12 }}>
                    {/* Agent selection */}
                    <View>
                        <Text style={CommonStyles.fieldLabel}>{t?.all_agents || 'Commission Agent'}</Text>
                        <CustomDropdown
                            data={agentOptions}
                            value={filterForm.commission_person_id}
                            onChange={(val) => setFilterForm((prev) => ({ ...prev, commission_person_id: val }))}
                            labelField="label"
                            valueField="value"
                            placeholder="Select Agent"
                            search
                        />
                    </View>

                    {/* Company selection */}
                    {companyOptions.length > 1 && (
                        <View>
                            <Text style={CommonStyles.fieldLabel}>{c?.company || 'Company'}</Text>
                            <CustomDropdown
                                data={companyOptions}
                                value={filterForm.company_id}
                                onChange={(val) => {
                                    setFilterForm((prev) => ({ ...prev, company_id: val, commission_person_id: null }));
                                    dispatch(getActiveCommissionPersons(val));
                                }}
                                labelField="label"
                                valueField="value"
                                placeholder="Select Company"
                            />
                        </View>
                    )}

                    {/* Financial year selection */}
                    <View>
                        <Text style={CommonStyles.fieldLabel}>{c?.financial_year || 'Financial Year'}</Text>
                        <CustomDropdown
                            data={fyOptions}
                            value={filterForm.fy_id}
                            onChange={(val) => setFilterForm((prev) => ({ ...prev, fy_id: val }))}
                            labelField="label"
                            valueField="value"
                            placeholder="Select Financial Year"
                        />
                    </View>

                    {/* Date Range */}
                    <SimpliDateTimePicker
                        label={c?.start_date || 'Start Date'}
                        value={filterForm.start_date}
                        onChange={(val) => setFilterForm((prev) => ({ ...prev, start_date: val }))}
                    />

                    <SimpliDateTimePicker
                        label={c?.end_date || 'End Date'}
                        value={filterForm.end_date}
                        onChange={(val) => setFilterForm((prev) => ({ ...prev, end_date: val }))}
                    />
                </View>
            </BottomModal>
        </View>
    );
}

const styles = StyleSheet.create({
    totalsBar: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 12,
        backgroundColor: '#F8FAFC',
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    totalItem: {
        alignItems: 'center',
    },
    totalLabel: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '600',
        textTransform: 'uppercase',
    },
    totalVal: {
        fontSize: 14,
        fontWeight: '800',
        marginTop: 2,
    },
});
