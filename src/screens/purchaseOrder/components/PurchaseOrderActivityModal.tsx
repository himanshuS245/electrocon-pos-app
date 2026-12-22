import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Badge, Divider } from 'react-native-paper';
import moment from 'moment';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import { AppDispatch, currentScreenLangData, RootState } from '@store';
import { theme } from '@theme';
import {
    activityPagiAction,
    selectActivitiesPagi,
    selectActivitiesPagiLoading,
    selectActivitiesPagiTotalPages,
    selectActivitiesPagiCurrentPage,
    clearActivityPagiData
} from '../activity/activitySlice';
import { DEFAULT_PAGINATION } from '@constants/common-constants';

interface PurchaseOrderActivityModalProps {
    visible: boolean;
    onClose: () => void;
    poId: string | number;
}

const PurchaseOrderActivityModal: React.FC<PurchaseOrderActivityModalProps> = ({
    visible,
    onClose,
    poId
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const activities = useSelector(selectActivitiesPagi);
    const loading = useSelector(selectActivitiesPagiLoading);
    const currentPage = useSelector(selectActivitiesPagiCurrentPage);
    const totalPages = useSelector(selectActivitiesPagiTotalPages);
    const c = useSelector(currentScreenLangData('common')) as any;
    const [activityData, setActivityData] = useState<any[]>([]);
    const [page, setPage] = useState(1);

    const loadActivities = useCallback((pageNumber: number) => {
        if (!poId) return;
        dispatch(activityPagiAction({
            ...DEFAULT_PAGINATION,
            po_id: poId,
            pageIndex: pageNumber,
            pageSize: 10
        }));
    }, [dispatch, poId]);

    useEffect(() => {
        if (visible) {
            setPage(1);
            setActivityData([]);
            dispatch(clearActivityPagiData());
            loadActivities(1);
        }
    }, [visible, loadActivities, dispatch]);

    useEffect(() => {
        if (activities && activities.length > 0) {
            setActivityData(prev => {
                if (page === 1) return activities;
                const existingIds = new Set(prev.map(a => a.po_activity_id || a.id));
                const newItems = activities.filter(a => !existingIds.has(a.po_activity_id || a.id));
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
            case 'PO_Item': return '3';
            case 'received':
            case 'Completed': return '4';
            case 'PO_Updated': return '5';
            case 'Sent': return '10';
            case 'Not Approved': return '8';
            default: return '1';
        }
    };

    const renderItem = ({ item }: { item: any }) => (
        <View style={styles.activityItem}>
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
            <FlatList
                data={activityData}
                renderItem={renderItem}
                keyExtractor={(item, index) => (item.po_activity_id || item.id || index).toString()}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                ListFooterComponent={() => loading ? (
                    <ActivityIndicator style={{ padding: 20 }} color={theme.colors.primary} />
                ) : null}
                contentContainerStyle={styles.listContent}
            />
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    listContent: {
        padding: 16,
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
    // Severity Colors
    'badge-1': { backgroundColor: '#F1F5F9', color: '#64748B' },
    'badge-2': { backgroundColor: '#DCFCE7', color: '#166534' },
    'badge-3': { backgroundColor: '#FEF9C3', color: '#854D0E' },
    'badge-4': { backgroundColor: '#CCFBF1', color: '#115E59' },
    'badge-5': { backgroundColor: '#F3E8FF', color: '#6B21A8' },
    'badge-8': { backgroundColor: '#FEE2E2', color: '#991B1B' },
    'badge-10': { backgroundColor: '#DBEAFE', color: '#1E40AF' },
});

export default PurchaseOrderActivityModal;
