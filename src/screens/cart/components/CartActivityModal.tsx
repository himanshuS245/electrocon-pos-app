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
    CartActivity,
    activity as selectActivities,
    activity_loading as selectLoading,
    activity_totalPage as selectTotalPages,
    activity_current as selectCurrentPage,
    clearActivityDataLocally
} from '../cartSlice';
import { DEFAULT_PAGINATION } from '@constants/common-constants';

interface CartActivityModalProps {
    visible: boolean;
    onClose: () => void;
    cartId: string | number;
}

const CartActivityModal: React.FC<CartActivityModalProps> = ({
    visible,
    onClose,
    cartId
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const activities = useSelector(selectActivities);
    const loading = useSelector(selectLoading);
    const totalPages = useSelector(selectTotalPages);

    // Language Selectors
    const t = useSelector((state: RootState) => currentScreenLangData('cart')(state));
    const c = useSelector((state: RootState) => currentScreenLangData('common')(state));

    const [activityData, setActivityData] = useState<any[]>([]);
    const [page, setPage] = useState(1);

    const loadActivities = useCallback((pageNumber: number) => {
        if (!cartId) return;
        dispatch(CartActivity({
            ...DEFAULT_PAGINATION,
            cart_id: cartId,
            pageIndex: pageNumber,
            pageSize: 10,
            sortColumn: "cart_activity_id",
            orderBy: "desc",
        }));
    }, [dispatch, cartId]);

    useEffect(() => {
        if (visible) {
            setPage(1);
            setActivityData([]);
            dispatch(clearActivityDataLocally({}));
            loadActivities(1);
        }
    }, [visible, loadActivities, dispatch]);

    useEffect(() => {
        if (activities && activities.length > 0) {
            setActivityData(prev => {
                if (page === 1) return activities;
                // Prevent duplicate entries using cart_activity_id
                const existingIds = new Set(prev.map(a => a.cart_activity_id));
                const newItems = activities.filter(a => !existingIds.has(a.cart_activity_id));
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
            case 'Cart_Created': return '1';
            case 'Cart_Item': return '2';
            case 'Cart_Cancelled': return '8';
            case 'Convert to So': return '3';
            case 'Cart_Item_Deleted': return '4';
            default: return null;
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
                <Text style={styles.createdBy}>{t?.by || 'By'} {item.created_name}</Text>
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
                keyExtractor={(item, index) => (item.cart_activity_id || index).toString()}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                scrollEnabled={false}
                ListFooterComponent={() => loading ? (
                    <ActivityIndicator style={{ padding: 20 }} color={theme.colors.primary} />
                ) : null}
                ListEmptyComponent={() => !loading ? (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>{c?.no_data_found || 'No activity found'}</Text>
                    </View>
                ) : null}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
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
    emptyContainer: {
        padding: 40,
        alignItems: 'center',
    },
    emptyText: {
        color: '#94A3B8',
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

export default CartActivityModal;
