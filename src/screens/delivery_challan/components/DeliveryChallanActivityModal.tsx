import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Badge, Divider } from 'react-native-paper';
import moment from 'moment';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import { AppDispatch, currentScreenLangData, RootState } from '@store';
import { theme } from '@theme';
import PermissionGuard from '@components/PermissionGuard';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import {
    DcActivity,
    dc_activity,
    dc_activity_loading,
    dcTotalPage,
    dcCurrentPage
} from '../delivery_challanSlice';

interface DeliveryChallanActivityModalProps {
    visible: boolean;
    onClose: () => void;
    dcId: string | number;
}

const DeliveryChallanActivityModal: React.FC<DeliveryChallanActivityModalProps> = ({
    visible,
    onClose,
    dcId
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const activities = useSelector(dc_activity);
    const loading = useSelector(dc_activity_loading);
    const currentPage = useSelector(dcCurrentPage);
    const totalPages = useSelector(dcTotalPage);
    const t = useSelector(currentScreenLangData('delivery_challan'));
    const c = useSelector(currentScreenLangData('common'));
    const [activityData, setActivityData] = useState<any[]>([]);
    const [page, setPage] = useState(1);

    const loadActivities = useCallback((pageNumber: number) => {
        if (!dcId) return;
        dispatch(DcActivity({
            dc_id: dcId,
            pageSize: 10,
            pageIndex: pageNumber,
            sortColumn: "",
            orderBy: "desc",
            searchValue: ""
        }));
    }, [dispatch, dcId]);

    useEffect(() => {
        if (visible) {
            setPage(1);
            setActivityData([]);
            loadActivities(1);
        }
    }, [visible, loadActivities]);

    useEffect(() => {
        if (activities && activities.length > 0) {
            setActivityData(prev => {
                if (page === 1) return activities;
                // Deduplication logic as per web and ref implementation
                const existingIds = new Set(prev.map(a => a.dc_activity_id || a.id));
                const newItems = activities.filter(a => !existingIds.has(a.dc_activity_id || a.id));
                return [...prev, ...newItems];
            });
        } else if (page === 1 && activities?.length === 0) {
            setActivityData([]);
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
            case 'DC_Item': return '3';
            case 'Status_Changed': return '10';
            case 'Completed': return '4';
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
                <Text style={styles.createdBy}>{c.by || 'By'} {item.created_name}</Text>
                <Divider style={styles.itemDivider} />
            </View>
        </View>
    );

    return (
        <PermissionGuard resource={permissionModule.DELIVERY_CHALLAN} action={permissionActions.VIEW}>
            <BottomModal
                visible={visible}
                onHide={onClose}
                title={t.dc_activity || 'DC Activity'}
                showFooter={false}
            >
                <FlatList
                    data={activityData}
                    renderItem={renderItem}
                    keyExtractor={(item, index) => (item.dc_activity_id || item.id || index).toString()}
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.5}
                    ListFooterComponent={() => loading ? (
                        <ActivityIndicator style={{ padding: 20 }} color={theme.colors.primary} />
                    ) : null}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={() => !loading ? (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>{c.no_activity || 'No activity found'}</Text>
                        </View>
                    ) : null}
                />
            </BottomModal>
        </PermissionGuard>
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
        color: '#fff', // default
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
        padding: 40,
        alignItems: 'center',
    },
    emptyText: {
        color: '#64748B',
        fontSize: 14,
    },
    // Severity Colors matched with ref PurchaseOrderActivityModal
    'badge-1': { backgroundColor: '#F1F5F9', color: '#64748B' },
    'badge-2': { backgroundColor: '#DCFCE7', color: '#166534' },
    'badge-3': { backgroundColor: '#FEF9C3', color: '#854D0E' },
    'badge-4': { backgroundColor: '#CCFBF1', color: '#115E59' },
    'badge-5': { backgroundColor: '#F3E8FF', color: '#6B21A8' },
    'badge-8': { backgroundColor: '#FEE2E2', color: '#991B1B' },
    'badge-10': { backgroundColor: '#DBEAFE', color: '#1E40AF' },
});

export default DeliveryChallanActivityModal;
