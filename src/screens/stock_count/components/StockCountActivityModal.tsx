import React, { useState, useEffect, useCallback } from 'react';
import { View, FlatList, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData } from '@store';
import BottomModal from '@components/BottomModal';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { Utils } from '@/src/services';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { CommonStyles } from '@styles/common-styles';
import { activityPagi, sc_activity_pagi, sc_activity_pagi_loading, sc_activity_pagi_records } from '../stock_countSlice';

interface StockCountActivityModalProps {
    visible: boolean;
    onClose: () => void;
    stockCountId: string;
}

const StockCountActivityModal: React.FC<StockCountActivityModalProps> = ({ visible, onClose, stockCountId }) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("stock_counting")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const activities = useSelector(sc_activity_pagi) || [];
    const loading = useSelector(sc_activity_pagi_loading);
    const totalRecords = useSelector(sc_activity_pagi_records);

    const [page, setPage] = useState(1);

    const getSeverity = (type: string) => {
        switch (type) {
            case 'Created': return '1';
            case 'SC_Updated': return '5';
            case 'Items_Updated': return '3';
            case 'SC_Item_Deleted': return '2';
            case 'Verified': return '4';
            case 'Upload': return '11';
            case 'Completed': return '4';
            case 'Finalized': return '10';
            default: return '1';
        }
    };

    const fetchActivities = useCallback(async (p = 1) => {
        if (!stockCountId) return;
        dispatch(activityPagi({
            stock_count_id: stockCountId.toString(),
            pageSize: 10,
            pageIndex: p,
            sortColumn: "stock_count_activity_id",
            orderBy: "desc",
            searchValue: ""
        }));
    }, [dispatch, stockCountId]);

    useEffect(() => {
        if (visible) {
            setPage(1);
            fetchActivities(1);
        }
    }, [visible, fetchActivities]);

    const renderActivityItem = ({ item }: { item: any }) => {
        const severity = getSeverity(item.type);
        const badgeStyle = (styles as any)[`badge-${severity}`] || styles.badge;

        return (
            <View style={styles.activityItem}>
                <View style={[styles.activityDot, { backgroundColor: (badgeStyle as any).backgroundColor || theme.colors.primary }]} />
                <View style={styles.activityContent}>
                    <View style={styles.activityHeader}>
                        <Text style={[styles.badge, badgeStyle, { marginBottom: 4, alignSelf: 'flex-start' }]}>
                            {item.type?.replace('_', ' ')}
                        </Text>
                        <Text style={styles.activityTime}>{Utils.DateFormate(item.created_on, "DD/MM/YYYY HH:mm")}</Text>
                    </View>
                    <Text style={styles.activityValue}>{item.value}</Text>
                    <Text style={styles.activityUser}>{item.created_by_name}</Text>
                </View>
            </View>
        );
    };

    return (
        <BottomModal
            visible={visible}
            onHide={onClose}
            title={t.activity}
            showFooter={false}
        >
            <View style={[styles.activityModalContainer, { flex: 1 }]}>
                {loading && page === 1 ? (
                    <ActivityIndicator size="large" color={theme.colors.primary} style={{ margin: 20 }} />
                ) : (
                    <FlatList
                        data={activities}
                        renderItem={renderActivityItem}
                        keyExtractor={(item) => item.stock_count_activity_id.toString()}
                        contentContainerStyle={CommonStyles.screenContent}
                        ListEmptyComponent={
                            <Text style={{ textAlign: 'center', color: '#94A3B8', marginTop: 20 }}>
                                {c.no_records_found || "No activities found"}
                            </Text>
                        }
                    />
                )}
            </View>
        </BottomModal>
    );
};

export default StockCountActivityModal;
