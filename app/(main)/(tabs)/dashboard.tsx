import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
    View,
    ScrollView,
    StyleSheet,
    RefreshControl,
    useWindowDimensions,
    TouchableOpacity,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState, userTheme } from '@store';
import {
    fetchDashboardMetrics,
    fetchCashBank,
    fetchCompanies,
    fetchDashboardStock,
    dashboardMetrics,
    cashBankData,
    companiesList,
    stockLowCount,
    stockZeroCount,
} from '@/src/screens/dashboard/dashboardSlice';
import { currentScreenLangData, setGlobalLoading } from '@store/slices/themeSlice';
import { theme } from '@theme';
import DashboardCard from '@components/DashboardCard';
import CustomDropdown from '@components/CustomDropdown';
import QuickLinkCard from '@components/QuickLinkCard';
import { useRouter } from 'expo-router';
import { ROUTES } from '@constants/route-constants';
import { Utils } from '@constants/utils';
import { DEFAULT_PAGINATION } from '@constants/common-constants';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { CommonStyles as commonStyles } from '@/src/styles/common-styles';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import BottomModal from '@components/BottomModal';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import moment from 'moment';

// New Components
import TopFiveSalesProducts from '@/src/screens/dashboard/components/TopFiveSalesProducts';
import TopFivePurchaseProducts from '@/src/screens/dashboard/components/TopFivePurchaseProducts';
import StockAlert from '@/src/screens/dashboard/components/StockAlert';
import PriceWarningAlert from '@/src/screens/dashboard/components/PriceWarningAlert';

export default function DashboardScreen() {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { width } = useWindowDimensions();
    const { hasPermission } = usePermission();
    const selectedTheme = useSelector(userTheme);

    const [refreshing, setRefreshing] = useState(false);
    const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(null);
    const [globalDateRange, setGlobalDateRange] = useState<{ start_date: string | null; end_date: string | null }>({
        start_date: moment().startOf('month').format('YYYY-MM-DD'),
        end_date: moment().endOf('month').format('YYYY-MM-DD'),
    });
    const [dateModalVisible, setDateModalVisible] = useState(false);
    const [tempDates, setTempDates] = useState({ start: '', end: '' });
    const [activePreset, setActivePreset] = useState('thisMonth');

    const applyDashboardPreset = (presetKey: string) => {
        setActivePreset(presetKey);
        let start = '';
        let end = '';

        switch (presetKey) {
            case 'today':
                start = moment().format('YYYY-MM-DD');
                end = moment().format('YYYY-MM-DD');
                break;
            case 'thisWeek':
                start = moment().startOf('isoWeek').format('YYYY-MM-DD');
                end = moment().endOf('isoWeek').format('YYYY-MM-DD');
                break;
            case 'lastWeek':
                start = moment().subtract(1, 'week').startOf('isoWeek').format('YYYY-MM-DD');
                end = moment().subtract(1, 'week').endOf('isoWeek').format('YYYY-MM-DD');
                break;
            case 'thisMonth':
                start = moment().startOf('month').format('YYYY-MM-DD');
                end = moment().endOf('month').format('YYYY-MM-DD');
                break;
            case 'lastMonth':
                start = moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
                end = moment().subtract(1, 'month').endOf('month').format('YYYY-MM-DD');
                break;
            case 'custom':
                return;
            default:
                return;
        }

        setTempDates({ start, end });
    };

    const handleStartDateChange = (val: string) => {
        setTempDates(p => ({ ...p, start: val }));
        setActivePreset('custom');
    };

    const handleEndDateChange = (val: string) => {
        setTempDates(p => ({ ...p, end: val }));
        setActivePreset('custom');
    };

    const isWideScreen = width >= 720;

    const t = useSelector(currentScreenLangData("dashboard"));
    const c = useSelector(currentScreenLangData("common"));

    const metrics = useSelector(dashboardMetrics);
    const cashBank = useSelector(cashBankData);
    const lowCount = useSelector(stockLowCount);
    const zeroCount = useSelector(stockZeroCount);
    const companies = useSelector(companiesList);

    const loadMetrics = useCallback((dates = globalDateRange) => {
        const params: any = {};
        if (dates.start_date) params.start_date = dates.start_date;
        if (dates.end_date) params.end_date = dates.end_date;
        dispatch(fetchDashboardMetrics(params));
    }, [dispatch, globalDateRange]);

    const loadAllInitialData = useCallback(async () => {
        dispatch(setGlobalLoading(true));
        await loadMetrics();
        await dispatch(fetchCompanies());
        // Initial stock fetch to populate Low/Zero stock counts
        dispatch(fetchDashboardStock({
            ...DEFAULT_PAGINATION,
            pageSize: 1,
            low_stock_count: true,
            zero_stock_count: true
        }));
        dispatch(setGlobalLoading(false));
    }, [dispatch, loadMetrics]);

    useEffect(() => {
        loadAllInitialData();
    }, []);

    useEffect(() => {
        if (companies.length > 0 && selectedCompanyId === null) {
            const defaultCompany = companies[0].company_id;
            setSelectedCompanyId(defaultCompany);
            dispatch(fetchCashBank(defaultCompany));
        }
    }, [companies, selectedCompanyId, dispatch]);

    const onRefresh = async () => {
        setRefreshing(true);
        await loadMetrics();
        if (selectedCompanyId) {
            await dispatch(fetchCashBank(selectedCompanyId));
        }
        setRefreshing(false);
    };

    const handleCompanyChange = (id: number) => {
        setSelectedCompanyId(id);
        dispatch(fetchCashBank(id));
    };

    const applyGlobalDateRange = () => {
        const newDates = { start_date: tempDates.start, end_date: tempDates.end };
        setGlobalDateRange(newDates);
        loadMetrics(newDates);
        if (selectedCompanyId) {
            dispatch(fetchCashBank(selectedCompanyId));
        }
        setDateModalVisible(false);
    };

    const clearGlobalDateRange = () => {
        const reset = { start_date: null, end_date: null };
        setGlobalDateRange(reset);
        setTempDates({ start: '', end: '' });
        loadMetrics(reset);
        if (selectedCompanyId) {
            dispatch(fetchCashBank(selectedCompanyId));
        }
        setDateModalVisible(false);
    };

    const companyOptions = useMemo(() => companies?.map((comp: any) => ({
        label: comp.company_name,
        value: comp.company_id
    })), [companies]);

    const allQuickLinks = [
        { label: t.purchase_enquiry, icon: 'message-text-outline' as const, color: '#4e73df', route: ROUTES.MAIN.PURCHASE_ENQUIRY, hasView: hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.VIEW) },
        { label: t.purchase_link, icon: 'cart-outline' as const, color: '#1cc88a', route: ROUTES.MAIN.PURCHASE, hasView: hasPermission(permissionModule.PURCHASE, permissionActions.VIEW) },
        { label: t.direct_purchase, icon: 'cart-plus' as const, color: '#525ca9', route: ROUTES.MAIN.DIRECT_PURCHASE, hasView: hasPermission(permissionModule.DIRECT_PURCHASE, permissionActions.ADD) },
        { label: t.grn, icon: 'receipt-text-outline' as const, color: '#3d8361', route: ROUTES.MAIN.GRN, hasView: hasPermission(permissionModule.GRN, permissionActions.VIEW) },
        { label: t.sales_enquiry, icon: 'message-text-outline' as const, color: '#f6c23e', route: ROUTES.MAIN.SALES_ENQUIRY, hasView: hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.VIEW) },
        { label: t.sales_link, icon: 'currency-inr' as const, color: '#e74a3b', route: ROUTES.MAIN.SALES, hasView: hasPermission(permissionModule.SALES, permissionActions.VIEW) },
        { label: t.direct_sales, icon: 'cash-register' as const, color: '#6e2180', route: ROUTES.MAIN.DIRECT_SALES, hasView: hasPermission(permissionModule.DIRECT_SALES, permissionActions.ADD) },
        { label: t.global_sales || 'Global Sales', icon: 'earth' as const, color: '#0ea5e9', route: ROUTES.MAIN.GLOBAL_SALES, hasView: hasPermission(permissionModule.GLOBAL_SALES, permissionActions.ADD) },
        { label: t.delivery_challan, icon: 'truck-delivery-outline' as const, color: '#4e73df', route: ROUTES.MAIN.DELIVERY_CHALLAN, hasView: hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.VIEW) },
    ];

    const quickLinks = allQuickLinks.filter(link => link.hasView);

    const isDateRangeActive = globalDateRange.start_date && globalDateRange.end_date;

    const metricCards = [
        { id: 'purchase', title: t.purchase, icon: 'cart-outline' as const, color: '#4e73df', todayValue: metrics?.todayApprovedPOTotal, monthValue: metrics?.currentMonthApprovedPOTotal, hasPermission: hasPermission(permissionModule.DASHBOARD, permissionActions.PURCHASE) },
        { id: 'sales', title: t.sales, icon: 'currency-inr' as const, color: '#1cc88a', todayValue: metrics?.todayFinalizedSOTotal, monthValue: metrics?.currentMonthFinalizedSOTotal, hasPermission: hasPermission(permissionModule.DASHBOARD, permissionActions.SALES) },
        { id: 'stock_in', title: t.stock_in, icon: 'download-outline' as const, color: '#525ca9', todayValue: metrics?.todayPOInwardByGRN, monthValue: metrics?.currentMonthPOInwardByGRN, hasPermission: hasPermission(permissionModule.DASHBOARD, permissionActions.STOCK_IN) },
        { id: 'stock_out', title: t.stock_out, icon: 'upload-outline' as const, color: '#3d8361', todayValue: metrics?.todaySOByDC, monthValue: metrics?.currentMonthSOByDC, hasPermission: hasPermission(permissionModule.DASHBOARD, permissionActions.STOCK_OUT) },
        { id: 'low_stock', title: t.low_stock_count, icon: 'alert-outline' as const, color: '#f6c23e', count: lowCount, hasPermission: hasPermission(permissionModule.DASHBOARD, permissionActions.LOW_STOCK_COUNT) },
        { id: 'zero_stock', title: t.zero_stock_count, icon: 'close-circle-outline' as const, color: '#e74a3b', count: parseInt(zeroCount || '0'), hasPermission: hasPermission(permissionModule.DASHBOARD, permissionActions.ZERO_STOCK_COUNT) },
    ];

    return (
        <ScrollView
            style={commonStyles.screenContainer}
            contentContainerStyle={styles.scrollContent}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[selectedTheme?.primary || theme.colors.primary]} />
            }
        >
            <View style={styles.headerRow}>
                <Text style={[styles.screenTitle, { color: selectedTheme?.primary || theme.colors.primary }]} variant="header">{t.dashboard}</Text>
                <TouchableOpacity
                    style={[
                        styles.dateBtn,
                        isDateRangeActive && [
                            styles.dateBtnActive,
                            { borderColor: selectedTheme?.primary || theme.colors.primary }
                        ]
                    ]}
                    onPress={() => {
                        const start = globalDateRange.start_date || '';
                        const end = globalDateRange.end_date || '';
                        setTempDates({ start, end });

                        const todayStr = moment().format('YYYY-MM-DD');
                        const thisWeekStart = moment().startOf('isoWeek').format('YYYY-MM-DD');
                        const thisWeekEnd = moment().endOf('isoWeek').format('YYYY-MM-DD');
                        const lastWeekStart = moment().subtract(1, 'week').startOf('isoWeek').format('YYYY-MM-DD');
                        const lastWeekEnd = moment().subtract(1, 'week').endOf('isoWeek').format('YYYY-MM-DD');
                        const thisMonthStart = moment().startOf('month').format('YYYY-MM-DD');
                        const thisMonthEnd = moment().endOf('month').format('YYYY-MM-DD');
                        const lastMonthStart = moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
                        const lastMonthEnd = moment().subtract(1, 'month').endOf('month').format('YYYY-MM-DD');

                        if (!start && !end) {
                            setActivePreset('custom');
                        } else if (start === todayStr && end === todayStr) {
                            setActivePreset('today');
                        } else if (start === thisWeekStart && end === thisWeekEnd) {
                            setActivePreset('thisWeek');
                        } else if (start === lastWeekStart && end === lastWeekEnd) {
                            setActivePreset('lastWeek');
                        } else if (start === thisMonthStart && end === thisMonthEnd) {
                            setActivePreset('thisMonth');
                        } else if (start === lastMonthStart && end === lastMonthEnd) {
                            setActivePreset('lastMonth');
                        } else {
                            setActivePreset('custom');
                        }
                        setDateModalVisible(true);
                    }}
                >
                    <MaterialCommunityIcons name="calendar-range" size={20} color={isDateRangeActive ? (selectedTheme?.primary || theme.colors.primary) : '#64748B'} />
                    {isDateRangeActive && <View style={[styles.activeDot, { backgroundColor: selectedTheme?.primary || theme.colors.primary }]} />}
                </TouchableOpacity>
            </View>

            {isDateRangeActive && (
                <View style={[styles.activeRangeBar, { borderColor: (selectedTheme?.primary || theme.colors.primary) + '50' }]}>
                    <Text style={[styles.activeRangeText, { color: selectedTheme?.primary || theme.colors.primary }]}>
                        {moment(globalDateRange.start_date).format('DD/MM/YYYY')} - {moment(globalDateRange.end_date).format('DD/MM/YYYY')}
                    </Text>
                    <TouchableOpacity onPress={clearGlobalDateRange}>
                        <MaterialCommunityIcons name="close-circle" size={18} color={theme.colors.error} />
                    </TouchableOpacity>
                </View>
            )}

            {quickLinks.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle} variant="subtitle">{t.quick_links}</Text>
                    <View style={[commonStyles.quickLinksGrid, isWideScreen && commonStyles.quickLinksGridWide]}>
                        {quickLinks.map((link) => (
                            <View key={link.label} style={[commonStyles.quickLinkCell, isWideScreen ? commonStyles.quickLinkCellWide : commonStyles.quickLinkCellNarrow]}>
                                <QuickLinkCard label={link.label} icon={link.icon} color={link.color} onPress={() => router.push(link.route as any)} />
                            </View>
                        ))}
                    </View>
                </View>
            )}

            <View style={[commonStyles.wrapGrid, { marginTop: 8, paddingHorizontal: theme.spacing.m }]}>
                {metricCards
                    .filter(card => card.hasPermission)
                    .map(card => (
                        <DashboardCard
                            key={card.id}
                            title={card.title}
                            icon={card.icon}
                            color={card.color}
                            todayValue={card.todayValue}
                            monthValue={card.monthValue}
                            todayLabel={isDateRangeActive ? t.total : t.today}
                            monthLabel={isDateRangeActive ? "" : t.this_month}
                            count={card.count}
                        />
                    ))}
            </View>

            {hasPermission(permissionModule.DASHBOARD, permissionActions.CASH_BANK) && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t.cash_bank}</Text>
                    <CustomDropdown
                        placeholder={t.select_company}
                        options={companyOptions}
                        value={selectedCompanyId}
                        onSelect={handleCompanyChange}
                    />
                    <View style={styles.cashBankCard}>
                        <View style={styles.cashBankRow}>
                            <View style={styles.cashBankCol}>
                                <Text style={styles.cbLabel}>{t.cash_today}</Text>
                                <Text style={[styles.cbValue, { color: selectedTheme?.primary || theme.colors.primary }]}>{Utils.RupeesDisplay(cashBank?.cash?.today)}</Text>
                            </View>
                            <View style={styles.cbDivider} />
                            <View style={styles.cashBankCol}>
                                <Text style={styles.cbLabel}>{t.cash_month}</Text>
                                <Text style={[styles.cbValue, { color: selectedTheme?.focus || theme.colors.secondary }]}>{Utils.RupeesDisplay(cashBank?.cash?.month)}</Text>
                            </View>
                        </View>
                        <View style={styles.cbHorizontalDivider} />
                        <View style={styles.cashBankRow}>
                            <View style={styles.cashBankCol}>
                                <Text style={styles.cbLabel}>{t.bank_today}</Text>
                                <Text style={[styles.cbValue, { color: selectedTheme?.primary || theme.colors.primary }]}>{Utils.RupeesDisplay(cashBank?.bank?.today)}</Text>
                            </View>
                            <View style={styles.cbDivider} />
                            <View style={styles.cashBankCol}>
                                <Text style={styles.cbLabel}>{t.bank_month}</Text>
                                <Text style={[styles.cbValue, { color: selectedTheme?.focus || theme.colors.secondary }]}>{Utils.RupeesDisplay(cashBank?.bank?.month)}</Text>
                            </View>
                        </View>
                    </View>
                </View>
            )}

            {hasPermission(permissionModule.DASHBOARD, permissionActions.TOP_FIVE_SALE) && (
                <View style={styles.listSection}>
                    <TopFiveSalesProducts />
                </View>
            )}

            {hasPermission(permissionModule.DASHBOARD, permissionActions.TOP_FIVE_PURCHASE) && (
                <View style={styles.listSection}>
                    <TopFivePurchaseProducts />
                </View>
            )}

            {hasPermission(permissionModule.DASHBOARD, permissionActions.STOCK_ALERT) && (
                <View style={styles.listSection}>
                    <StockAlert />
                </View>
            )}

            {hasPermission(permissionModule.DASHBOARD, permissionActions.PRICE_WARNING) && (
                <View style={styles.listSection}>
                    <PriceWarningAlert />
                </View>
            )}

            <BottomModal
                visible={dateModalVisible}
                onHide={() => setDateModalVisible(false)}
                title={t.select_date_range || "Select Date Range"}
                onSubmit={applyGlobalDateRange}
                onCancel={clearGlobalDateRange}
                cancelLabel={c.reset || 'Reset'}
            >
                <View style={styles.presetGrid}>
                    {[
                        { label: 'Today', key: 'today' },
                        { label: 'This Week', key: 'thisWeek' },
                        { label: 'Last Week', key: 'lastWeek' },
                        { label: 'This Month', key: 'thisMonth' },
                        { label: 'Last Month', key: 'lastMonth' },
                        { label: 'Custom', key: 'custom' },
                    ].map((preset) => {
                        const active = activePreset === preset.key;
                        return (
                            <TouchableOpacity
                                key={preset.key}
                                onPress={() => applyDashboardPreset(preset.key)}
                                style={[
                                    styles.presetPill,
                                    active && {
                                        backgroundColor: selectedTheme?.primary || theme.colors.primary,
                                        borderColor: selectedTheme?.primary || theme.colors.primary,
                                    },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.presetPillText,
                                        active && styles.presetPillTextActive,
                                    ]}
                                >
                                    {preset.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
                <View style={styles.datePickerRow}>
                    <View style={{ flex: 1 }}>
                        <SimpliDateTimePicker
                            label={c.start_date}
                            value={tempDates.start}
                            onChange={handleStartDateChange}
                            mode="date"
                        />
                    </View>
                    <View style={{ flex: 1, marginLeft: 8 }}>
                        <SimpliDateTimePicker
                            label={c.end_date}
                            value={tempDates.end}
                            onChange={handleEndDateChange}
                            mode="date"
                        />
                    </View>
                </View>
            </BottomModal>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    scrollContent: {
        paddingBottom: 10,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: theme.spacing.m,
        paddingTop: theme.spacing.s,
    },
    screenTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: theme.colors.primary,
    },
    dateBtn: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    dateBtnActive: {
        borderColor: theme.colors.primary,
        backgroundColor: '#f0fdf9',
    },
    activeDot: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: theme.colors.primary,
    },
    activeRangeBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#f0fdf9',
        marginHorizontal: theme.spacing.m,
        marginTop: 4,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#a7f3d0',
    },
    activeRangeText: {
        fontSize: 13,
        fontWeight: '700',
        color: theme.colors.primary,
    },
    section: {
        marginTop:5,
        paddingHorizontal: theme.spacing.m,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: theme.colors.onSurface,
        marginBottom: 12,
    },
    cashBankCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginTop: 12,
        borderWidth: 1,
        borderColor: theme.colors.outline,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    cashBankRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cashBankCol: {
        flex: 1,
        alignItems: 'center',
    },
    cbLabel: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '600',
        textTransform: 'uppercase',
        marginBottom: 4,
    },
    cbValue: {
        fontSize: 16,
        fontWeight: '900',
        color: theme.colors.primary,
    },
    cbDivider: {
        width: 1,
        height: 40,
        backgroundColor: theme.colors.outline,
    },
    cbHorizontalDivider: {
        height: 1,
        backgroundColor: theme.colors.outline,
        marginVertical: 12,
    },
    listSection: {
        paddingHorizontal: theme.spacing.xs,
        flex: 1,
    },
    presetGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 12,
    },
    presetPill: {
        height: 38,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: theme.colors.outline,
        paddingHorizontal: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    presetPillText: {
        color: theme.colors.onSurface,
        fontWeight: '600',
        fontSize: 12,
    },
    presetPillTextActive: {
        color: '#FFFFFF',
    },
    datePickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
    },
});
