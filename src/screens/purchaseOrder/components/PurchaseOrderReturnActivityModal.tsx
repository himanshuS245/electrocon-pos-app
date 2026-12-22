import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Badge, Divider } from 'react-native-paper';
import moment from 'moment';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import { AppDispatch, currentScreenLangData, RootState } from '@store';
import { theme } from '@theme';
import {
    getPOReturnActivityPagi,
    selectPOReturnActivitiesPagi,
    selectPOReturnActivitiesPagiLoading,
    selectPOReturnActivitiesPagiTotalPages,
    selectPOReturnActivitiesPagiCurrentPage,
    clearPOReturnActivityPagiData
} from '../activity/activitySlice';
import { DEFAULT_PAGINATION } from '@constants/common-constants';

interface PurchaseOrderReturnActivityModalProps {
    visible: boolean;
    onClose: () => void;
    poReturnId: string | number;
}

const PurchaseOrderReturnActivityModal: React.FC<PurchaseOrderReturnActivityModalProps> = ({
    visible,
    onClose,
    poReturnId
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const activities = useSelector(selectPOReturnActivitiesPagi);
    const loading = useSelector(selectPOReturnActivitiesPagiLoading);
    const currentPage = useSelector(selectPOReturnActivitiesPagiCurrentPage);
    const totalPages = useSelector(selectPOReturnActivitiesPagiTotalPages);
    const c = useSelector(currentScreenLangData('common')) as any;
    const [activityData, setActivityData] = useState<any[]>([]);
    const [page, setPage] = useState(1);

    const loadActivities = useCallback((pageNumber: number) => {
        if (!poReturnId) return;
        dispatch(getPOReturnActivityPagi({
            ...DEFAULT_PAGINATION,
            po_return_id: poReturnId,
            pageIndex: pageNumber,
            pageSize: 10
        }));
    }, [dispatch, poReturnId]);

    useEffect(() => {
        if (visible) {
            setPage(1);
            setActivityData([]);
            dispatch(clearPOReturnActivityPagiData());
            loadActivities(1);
        }
    }, [visible, loadActivities, dispatch]);

    useEffect(() => {
        if (activities && activities.length > 0) {
            setActivityData(prev => {
                if (page === 1) return activities;
                const existingIds = new Set(prev.map(a => a.po_return_activity_id || a.id));
                const newItems = activities.filter(a => !existingIds.has(a.po_return_activity_id || a.id));
                return [...prev, ...newItems];
            });
        }
    }, [activities, page]);

    const handleLoadMore = () => {
        if (!loading && page < totalPages) {
            const nextPage = page + 1;
            setPage(nextPage);
            loadActivities(nextPage);
        }
    };

    const getSeverity = (type: string) => {
        switch (type) {
            case 'Draft': return '1';
            case 'Approved': return '2';
            case 'Partially Completed':
            case 'PO_Return_Item': return '3';
            case 'Completed': return '4';
            case 'PO_Return_Updated': return '5';
            case 'Sent': return '10';
            case 'Not Approved': return '8';
            default: return '1';
        }
    };

    const renderActivityItem = (item: any, index: number) => (
        <View key={(item.po_return_activity_id || item.id || index).toString()} style={styles.activityItem}>
            <View style={styles.activityLine}>
                <View style={styles.activityDot} />
            </View>
            <View style={styles.activityContent}>
                <View style={styles.activityHeader}>
                    <Badge style={[styles.badge, styles[`badge-${getSeverity(item.type)}` as keyof typeof styles] as any]}>
                        {item.type}
                    </Badge>
                    <Text style={styles.timestamp}>
                        {moment(item.created_on).format('DD/MM/YYYY hh:mm A')}
                    </Text>
                </View>
                <Text style={styles.activityValue}>{item.value}</Text>
                <Text style={styles.createdBy}>By {item.created_name}</Text>
                <Divider style={styles.itemDivider} />
            </View>
        </View>
    );

    return (
        <BottomModal
            visible={visible}
            onHide={onClose}
            title={c.activity}
            showFooter={false}
        >
            <ScrollView
                style={styles.scrollContainer}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                onScroll={({ nativeEvent }) => {
                    const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
                    const isNearBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 40;
                    if (isNearBottom) handleLoadMore();
                }}
                scrollEventThrottle={400}
            >
                {activityData.map((item, index) => renderActivityItem(item, index))}
                {loading && (
                    <ActivityIndicator style={{ padding: 20 }} color={theme.colors.primary} />
                )}
                {!loading && activityData.length === 0 && (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>{c.no_records_found || 'No activity records found'}</Text>
                    </View>
                )}
            </ScrollView>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    scrollContainer: {
        maxHeight: 420,
    },
    listContent: {
        padding: 16,
        paddingBottom: 24,
    },
    activityItem: {
        flexDirection: 'row',
    },
    activityLine: {
        width: 20,
        alignItems: 'center',
        position: 'relative',
    },
    activityDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: theme.colors.primary,
        zIndex: 2,
        marginTop: 6,
    },
    activityContent: {
        flex: 1,
        paddingLeft: 12,
        paddingBottom: 20,
    },
    activityHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    badge: {
        borderRadius: 4,
        paddingHorizontal: 8,
        height: 22,
        fontSize: 10,
        fontWeight: '700',
    },
    timestamp: {
        fontSize: 11,
        color: '#94A3B8',
    },
    activityValue: {
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '600',
    },
    createdBy: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 4,
    },
    itemDivider: {
        marginTop: 16,
        backgroundColor: '#F1F5F9',
    },
    emptyContainer: {
        alignItems: 'center',
        padding: 40,
    },
    emptyText: {
        color: '#64748B',
        fontSize: 14,
    },
    // Severity Colors
    'badge-1': { backgroundColor: '#F1F5F9', color: '#64748B' },
    'badge-2': { backgroundColor: '#DCFCE7', color: '#166534' },
    'badge-3': { backgroundColor: '#FEF9C3', color: '#854D0E' },
    'badge-4': { backgroundColor: '#CCFBF1', color: '#115E59' },
    'badge-5': { backgroundColor: '#F3E8FF', color: '#6B21A8' },
    'badge-8': { backgroundColor: '#FEE2E2', color: '#991B1B' },
    'badge-10': { backgroundColor: '#DBEAFE', color: '#1E40AF' },
});

export default PurchaseOrderReturnActivityModal;
