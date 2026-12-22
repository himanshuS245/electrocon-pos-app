import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import moment from 'moment';

import PageContainer from '@components/PageContainer';
import CommonDataTable, { CardAction, GridField } from '@components/CommonDataTable';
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
    getCommissionPersonReportList,
    selectCommissionPersonReport,
    selectCommissionPersonReportLoading,
    selectCommissionPersonReportRecords,
    getActiveCommissionPersons,
    selectActiveCommissionPersons,
} from '../commission_person/commissionPersonSlice';
import { getCommissionPersonCompanyBreakdownAPI } from '../commission_person/commissionPersonService';
import { companies, getAllCompany } from '../company/companySlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import ROUTES from '@/src/constants/route-constants';

const INITIAL_PAGINATION = {
    ...DEFAULT_PAGINATION,
    pageSize: 20,
    sortColumn: 'pending_payable',
    orderBy: 'desc' as 'asc' | 'desc',
    commission_person_id: null as any,
    company_id: null as any,
    fy_id: null as any,
    start_date: moment().startOf('month').format('YYYY-MM-DD'),
    end_date: moment().endOf('month').format('YYYY-MM-DD'),
};

export default function CommissionOutstandingReportScreen() {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const t = useSelector(currentScreenLangData('commission_person')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const l = useSelector(currentScreenLangData('layout')) as any;
    const clientData = useSelector((state: RootState) => state.auth?.clientData);
    const companyId = clientData?.default_company_id || 0;

    const reportData = useSelector(selectCommissionPersonReport) || [];
    const isLoading = useSelector(selectCommissionPersonReportLoading);
    const totalRecords = useSelector(selectCommissionPersonReportRecords) || 0;

    const activeAgents = useSelector(selectActiveCommissionPersons) || [];
    const companyList = useSelector(companies) || [];
    const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];

    const [activeFyId, setActiveFyId] = useState<any>(null);
    const [pagination, setPagination] = useState({
        ...INITIAL_PAGINATION,
        company_id: companyId,
    });
    const [searchValue, setSearchValue] = useState('');
    const [filterVisible, setFilterVisible] = useState(false);

    // Company Modal state for Pay Now action
    const [companyModalVisible, setCompanyModalVisible] = useState(false);
    const [companyBreakdownLoading, setCompanyBreakdownLoading] = useState(false);
    const [companyBreakdownList, setCompanyBreakdownList] = useState<any[]>([]);
    const [selectedCompanyId, setSelectedCompanyId] = useState<any>(null);
    const [selectedAgent, setSelectedAgent] = useState<any>(null);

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
            await dispatch(getCommissionPersonReportList(params));
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch, pagination, companyId]);

    const loadInitialOptions = useCallback(async () => {
        dispatch(setGlobalLoading(true));
        try {
            const [_, fyRes] = await Promise.all([
                dispatch(getAllCompany()),
                dispatch(fetchFinancialYearDropdown()),
                dispatch(getActiveCommissionPersons(companyId)),
            ]);

            let activeId = null;
            if (fetchFinancialYearDropdown.fulfilled.match(fyRes)) {
                const fyList = fyRes.payload?.data || fyRes.payload || [];
                if (Array.isArray(fyList) && fyList.length > 0) {
                    const activeOpt = fyList.find((opt: any) => opt.is_active == 1) || fyList[0];
                    activeId = activeOpt?.fy_id;
                }
            }
            setActiveFyId(activeId);

            const initialParams = {
                ...pagination,
                company_id: companyId,
                fy_id: pagination.fy_id || activeId,
            };

            setPagination(initialParams);
            setFilterForm((prev) => ({
                ...prev,
                fy_id: prev.fy_id || activeId,
            }));
            await dispatch(getCommissionPersonReportList(initialParams));
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch, companyId]);

    useFocusEffect(
        useCallback(() => {
            loadInitialOptions();
        }, [loadInitialOptions])
    );

    const columns: GridField[] = [
        {
            field: 'commission_person_name',
            header: t?.title || 'Commission Agent',
            required: true,
            isTitle: true,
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
                    <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 14 }}>
                        {row.commission_person_name || '-'}
                    </Text>
                </TouchableOpacity>
            ),
        },
        {
            field: 'phone_no',
            header: t?.phone || c?.phone || 'Phone Number',
            isSubtitle: true,
            body: (row: any) => row.phone_no || '-',
        },
        {
            field: 'role',
            header: t?.role || 'Role',
            body: (row: any) => row.role || '-',
        },
        {
            field: 'commission_type',
            header: t?.commission_type || 'Commission Type',
            body: (row: any) => row.commission_type || '-',
        },
        {
            field: 'commission_value',
            header: t?.commission_rate || 'Commission Rate/Value',
            body: (row: any) => row.commission_value ? `${row.commission_value}${row.commission_type === 'Percentage' ? '%' : ''}` : '-',
        },
        {
            field: 'fy_name',
            header: l?.financial_year || 'Financial Year',
            body: (row: any) => row.fy_name || '-',
        },
        {
            field: 'total_commission_earned',
            header: t?.total_earned || 'Total Earned',
            body: (row: any) => Utils.RupeesDisplay(row.total_commission_earned || 0),
        },
        {
            field: 'total_paid',
            header: t?.total_paid || 'Total Paid (JV)',
            body: (row: any) => Utils.RupeesDisplay(row.total_paid || 0),
        },
        {
            field: 'pending_payable',
            header: t?.pending_payable || 'Pending Payable Amount',
            body: (row: any) => (
                <Text style={{ fontWeight: '700', color: '#ea580c' }}>
                    {Utils.RupeesDisplay(row.pending_payable || 0)}
                </Text>
            ),
        },
        {
            field: 'last_commission_date',
            header: t?.last_order_date || l?.last_order_date || 'Last Order Date',
            body: (row: any) => row.last_commission_date ? moment(row.last_commission_date).format('DD-MM-YYYY') : '-',
        },
    ];

    const handleSearchChange = (text: string) => {
        setSearchValue(text);
        const updated = { ...pagination, searchValue: text, pageIndex: 1 };
        setPagination(updated);
        dispatch(getCommissionPersonReportList(updated));
    };

    const handlePageChange = (page: number) => {
        const updated = { ...pagination, pageIndex: page, first: (page - 1) * pagination.pageSize };
        setPagination(updated);
        dispatch(getCommissionPersonReportList(updated));
    };

    const handleFilterSubmit = () => {
        const updated = { ...pagination, ...filterForm, pageIndex: 1 };
        setPagination(updated);
        dispatch(getCommissionPersonReportList(updated));
        setFilterVisible(false);
    };

    const handleClearFilter = () => {
        const resetForm = {
            company_id: companyId,
            commission_person_id: null,
            fy_id: activeFyId,
            start_date: moment().startOf('month').format('YYYY-MM-DD'),
            end_date: moment().endOf('month').format('YYYY-MM-DD'),
        };
        setFilterForm(resetForm);
        setSearchValue('');
        const updated = {
            ...INITIAL_PAGINATION,
            company_id: companyId,
            fy_id: activeFyId,
        };
        setPagination(updated);
        dispatch(getCommissionPersonReportList(updated));
        setFilterVisible(false);
    };

    const isFilterActive = !!(
        pagination.commission_person_id ||
        (pagination.fy_id && pagination.fy_id !== activeFyId) ||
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

    const cardActions: CardAction[] = [
        {
            key: 'view',
            label: t?.view_history || 'View History',
            icon: 'eye-outline',
            color: theme.colors.primary,
        },
        {
            key: 'pay_now',
            label: c?.pay_now || 'Pay Now',
            icon: 'cash-outline',
            color: theme.colors.success,
        },
    ];

    const handlePayNow = async (item: any) => {
        if (!item?.commission_person_id || !item?.pending_payable || Number(item.pending_payable) <= 0) return;

        setSelectedAgent(item);
        setCompanyBreakdownLoading(true);
        setCompanyModalVisible(true);
        setCompanyBreakdownList([]);
        setSelectedCompanyId(null);

        try {
            const res = await getCommissionPersonCompanyBreakdownAPI({
                commission_person_id: item.commission_person_id
            });
            if (res?.success && Array.isArray(res?.data)) {
                const validCompanies = res.data.filter((c: any) => Number(c.pending_payable) > 0 || Number(c.total_earned) > 0);
                const listToUse = validCompanies.length > 0 ? validCompanies : res.data;
                setCompanyBreakdownList(listToUse);

                const reportFilteredCid = pagination.company_id || companyId;
                const matchCompany = listToUse.find((c: any) => c.company_id == reportFilteredCid && Number(c.pending_payable) > 0);
                if (matchCompany) {
                    setSelectedCompanyId(matchCompany.company_id);
                } else if (listToUse.length > 0) {
                    const firstWithPending = listToUse.find((c: any) => Number(c.pending_payable) > 0) || listToUse[0];
                    setSelectedCompanyId(firstWithPending.company_id);
                }
            }
        } catch (err) {
            console.error("Failed to fetch company breakdown", err);
        } finally {
            setCompanyBreakdownLoading(false);
        }
    };

    const handleConfirmCompanyPay = () => {
        if (!selectedCompanyId || !selectedAgent) return;

        const selectedCo = companyBreakdownList.find((c: any) => c.company_id == selectedCompanyId);
        const payAmount = selectedCo?.pending_payable && Number(selectedCo.pending_payable) > 0
            ? Number(selectedCo.pending_payable)
            : Number(selectedAgent.pending_payable);

        const narration = `Commission Payment for ${selectedAgent.commission_person_name || ''}`;

        setCompanyModalVisible(false);

        router.push({
            pathname: ROUTES.MAIN.JOURNALS_FORM,
            params: {
                id: '0',
                prefill: '1',
                voucher_type: 'Commission Payment',
                party_type: 'commission_person',
                party_id: String(selectedAgent.commission_person_id),
                party_name: selectedAgent.commission_person_name || '',
                debit_amount: String(payAmount),
                narration: narration,
                company_id: String(selectedCompanyId),
            }
        } as any);
    };

    const handleCardAction = (key: string, item: any) => {
        if (key === 'view' && item.commission_person_id) {
            router.push({
                pathname: `${ROUTES.MAIN.COMMISSION_PERSON_REPORT_DETAILS}/[id]`,
                params: { id: String(item.commission_person_id) }
            } as any);
        } else if (key === 'pay_now') {
            handlePayNow(item);
        }
    };

    return (
        <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
            <PageContainer title={t?.commission_outstanding_report || 'Commission Outstanding Report'}>
                <CommonDataTable
                    gridName={GRID_NAMES.COMMISSION_OUTSTANDING_REPORT || 'commission_outstanding_report'}
                    data={reportData}
                    totalRecords={totalRecords}
                    loading={isLoading}
                    gridColumns={columns}
                    keyExtractor={(item: any, idx: number) => String(item.commission_person_id || idx)}
                    searchValue={searchValue}
                    onSearchChange={handleSearchChange}
                    searchPlaceholder={t?.search || 'Search Agent...'}
                    showFilter={true}
                    onFilterPress={() => setFilterVisible(true)}
                    filterActive={isFilterActive}
                    onClearFilter={handleClearFilter}
                    pagination={pagination}
                    onPageChange={handlePageChange}
                    rowsPerPage={pagination.pageSize}
                    cardActions={cardActions}
                    onActionPress={handleCardAction}
                />
            </PageContainer>

            {/* Company Selection Modal for Pay Now */}
            <BottomModal
                visible={companyModalVisible}
                onHide={() => setCompanyModalVisible(false)}
                title={`Select Company to Pay ${selectedAgent?.commission_person_name || 'Commission Agent'}`}
                onSubmit={handleConfirmCompanyPay}
                onCancel={() => setCompanyModalVisible(false)}
                submitLabel="Proceed to JV"
                cancelLabel="Cancel"
                submitDisabled={!selectedCompanyId || companyBreakdownLoading}
            >
                {companyBreakdownLoading ? (
                    <View style={{ padding: 20, alignItems: 'center' }}>
                        <Text style={{ color: theme.colors.onSurfaceVariant }}>Loading company breakdown...</Text>
                    </View>
                ) : companyBreakdownList.length === 0 ? (
                    <View style={{ padding: 20, alignItems: 'center' }}>
                        <Text style={{ color: theme.colors.onSurfaceVariant }}>No company breakdown data found.</Text>
                    </View>
                ) : (
                    <View style={{ gap: 10, paddingVertical: 10 }}>
                        <Text style={{ fontSize: 13, color: theme.colors.onSurfaceVariant, marginBottom: 5 }}>
                            Select the company to issue the commission payment voucher for:
                        </Text>
                        {companyBreakdownList.map((company: any) => {
                            const isDisabled = !company.pending_payable || Number(company.pending_payable) <= 0;
                            const isSelected = !isDisabled && selectedCompanyId == company.company_id;
                            return (
                                <TouchableOpacity
                                    key={company.company_id}
                                    disabled={isDisabled}
                                    onPress={() => !isDisabled && setSelectedCompanyId(company.company_id)}
                                    style={{
                                        padding: 12,
                                        borderRadius: 8,
                                        borderWidth: isSelected ? 2 : 1,
                                        borderColor: isDisabled
                                            ? theme.colors.outline
                                            : isSelected ? theme.colors.primary : theme.colors.outline,
                                        backgroundColor: isDisabled
                                            ? '#F3F4F6'
                                            : isSelected ? 'rgba(27, 160, 155, 0.08)' : '#FFFFFF',
                                        flexDirection: 'row',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        opacity: isDisabled ? 0.5 : 1,
                                    }}
                                >
                                    <View style={{ flex: 1 }}>
                                        <Text style={{ fontSize: 15, fontWeight: '700', color: isDisabled ? theme.colors.onSurfaceVariant : theme.colors.onSurface }}>
                                            {company.company_name}
                                        </Text>
                                        {company.gstin ? (
                                            <Text style={{ fontSize: 12, color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                                                GSTIN: {company.gstin}
                                            </Text>
                                        ) : null}
                                        {isDisabled && (
                                            <Text style={{ fontSize: 11, color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                                                No pending amount
                                            </Text>
                                        )}
                                    </View>
                                    <View style={{ alignItems: 'flex-end', marginLeft: 10 }}>
                                        <Text style={{ fontSize: 15, fontWeight: '800', color: isDisabled ? theme.colors.onSurfaceVariant : theme.colors.primary }}>
                                            {Utils.RupeesDisplay(company.pending_payable || 0)}
                                        </Text>
                                        <Text style={{ fontSize: 11, color: theme.colors.onSurfaceVariant }}>Pending Payable</Text>
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}
            </BottomModal>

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
