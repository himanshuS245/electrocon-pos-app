import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Badge, Divider } from 'react-native-paper';
import moment from 'moment';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import { AppDispatch, clearSOReturnActivityData, currentScreenLangData, fetchSOReturnActivity, selectSOReturnActivity, selectSOReturnActivityLoading, selectSOReturnActivityRecords } from '@store';
import { theme } from '@theme';
import { DEFAULT_PAGINATION } from '@constants/common-constants';

interface SOReturnActivityModalProps {
    visible: boolean;
    onClose: () => void;
    soReturnId: string | number;
}

const SOReturnActivityModal: React.FC<SOReturnActivityModalProps> = ({
    visible,
    onClose,
    soReturnId
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const activities = useSelector(selectSOReturnActivity);
    const loading = useSelector(selectSOReturnActivityLoading);
    const totalRecords = useSelector(selectSOReturnActivityRecords);
    const totalPages = Math.ceil(totalRecords / 10);

    const c = useSelector(currentScreenLangData('common')) as any;
    const t = useSelector(currentScreenLangData('sale_return')) as any;

    const [activityData, setActivityData] = useState<any[]>([]);
    const [page, setPage] = useState(1);

    const loadActivities = useCallback((pageNumber: number) => {
        if (!soReturnId) return;
        dispatch(fetchSOReturnActivity({
            ...DEFAULT_PAGINATION,
            so_return_id: soReturnId,
            pageIndex: pageNumber,
            pageSize: 10
        }));
    }, [dispatch, soReturnId]);

    useEffect(() => {
        if (visible) {
            setPage(1);
            setActivityData([]);
            dispatch(clearSOReturnActivityData());
            loadActivities(1);
        }
    }, [visible, loadActivities, dispatch]);

    useEffect(() => {
        if (activities && activities.length > 0) {
            setActivityData(prev => {
                if (page === 1) return activities;
                // Filter out duplicates based on so_activity_id (matching web logic)
                const existingIds = new Set(prev.map(a => a.so_activity_id || a.id));
                const newItems = activities.filter(a => !existingIds.has(a.so_activity_id || a.id));
                return [...prev, ...newItems];
            });
        } else if (page === 1 && activities?.length === 0 && !loading) {
            setActivityData([]);
        }
    }, [activities, page, loading]);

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
            case 'Rejected': return '8';
            case 'Summary_Updated': return '4';
            case 'SO_Return_Item': return '3';
            case 'Items_Added': return '5';
            case 'Upload': return '6';
            case 'Updated': return '7';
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
            title={t?.activity || c?.activity || 'Activity'}
            showFooter={false}
        >
            <FlatList
                data={activityData}
                renderItem={renderItem}
                keyExtractor={(item, index) => (item.so_activity_id || item.id || index).toString()}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                scrollEnabled={false}
                ListFooterComponent={() => loading ? (
                    <ActivityIndicator style={{ padding: 20 }} color={theme.colors.primary} />
                ) : null}
                ListEmptyComponent={() => !loading ? (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>{c.no_data_available || 'No activity found'}</Text>
                    </View>
                ) : null}
                contentContainerStyle={styles.listContent}
            />
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    listContent: {
        padding: 16,
        paddingBottom: 40,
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
        padding: 20,
        alignItems: 'center',
    },
    emptyText: {
        color: '#64748B',
        fontSize: 14,
    },
    // Severity Colors matching inventory-styles/common patterns
    'badge-1': { backgroundColor: '#F1F5F9', color: '#64748B' },
    'badge-2': { backgroundColor: '#DCFCE7', color: '#166534' },
    'badge-3': { backgroundColor: '#FEF9C3', color: '#854D0E' },
    'badge-4': { backgroundColor: '#CCFBF1', color: '#115E59' },
    'badge-5': { backgroundColor: '#F3E8FF', color: '#6B21A8' },
    'badge-6': { backgroundColor: '#DBEAFE', color: '#1E40AF' }, // Upload
    'badge-7': { backgroundColor: '#E0F2FE', color: '#0369A1' }, // Updated
    'badge-8': { backgroundColor: '#FEE2E2', color: '#991B1B' }, // Rejected
});

export default SOReturnActivityModal;
