// Draft history in the same timeline sheet as SalesOrderActivityModal
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useSelector } from 'react-redux';
import { Badge, Divider } from 'react-native-paper';
import moment from 'moment';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import { currentScreenLangData } from '@store';
import { theme } from '@theme';
import { Utils } from '@services';
import { getDirectSoDraftHistory } from '../salesOrderService';

interface DirectSoDraftActivityModalProps {
    visible: boolean;
    onClose: () => void;
    draftId: string;
}

const SEVERITY: Record<string, string> = { CREATED: '1', EDITED: '3', COMPLETED: '4', CANCELLED: '8' };

const DirectSoDraftActivityModal: React.FC<DirectSoDraftActivityModalProps> = ({ visible, onClose, draftId }) => {
    const c = useSelector(currentScreenLangData('common')) || {} as any;
    const t = useSelector(currentScreenLangData('sales')) || {} as any;
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!visible || !draftId) return;
        setLoading(true);
        getDirectSoDraftHistory(draftId)
            .then((res) => setRows(res?.data || []))
            .catch(() => setRows([]))
            .finally(() => setLoading(false));
    }, [visible, draftId]);

    const renderItem = ({ item }: { item: any }) => (
        <View style={styles.activityItem}>
            <View style={styles.activityLine}>
                <View style={styles.activityDot} />
            </View>
            <View style={styles.activityContent}>
                <View style={styles.activityHeader}>
                    <Badge style={[styles.badge, styles[`badge-${SEVERITY[item.action] || '1'}` as keyof typeof styles] as any]}>
                        {item.action}
                    </Badge>
                    <Text style={styles.timestamp}>
                        {moment(item.created_on).format('DD/MM/YYYY hh:mm A')}
                    </Text>
                </View>
                {item.snapshot_json?.so_net_payable !== undefined && (
                    <Text style={styles.activityValue}>{t.net_payable || 'Net Payable'}: {Utils.RupeesDisplay(item.snapshot_json.so_net_payable)}</Text>
                )}
                {(item.snapshot_json?.items || []).map((it: any, i: number) => (
                    <Text key={i} style={styles.activityValue}>{it.product_name} - {it.quantity} {it.uom_name} x {Utils.RupeesDisplay(it.unit_price)}</Text>
                ))}
                {!!item.remarks && <Text style={styles.activityValue}>{item.remarks}</Text>}
                <Text style={styles.createdBy}>By {item.created_by_name || t.scheduler || 'Scheduler'}</Text>
                <Divider style={styles.itemDivider} />
            </View>
        </View>
    );

    return (
        <BottomModal visible={visible} onHide={onClose} title={c.activity} showFooter={false}>
            {loading && rows.length === 0 ? (
                <ActivityIndicator style={{ padding: 40 }} color={theme.colors.primary} />
            ) : (
                <FlatList
                    data={rows}
                    renderItem={renderItem}
                    keyExtractor={(item, index) => (item.history_id || index).toString()}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={<Text style={{ textAlign: 'center', padding: 20 }}>No Activity Found</Text>}
                />
            )}
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    listContent: { padding: 16 },
    activityItem: { flexDirection: 'row' },
    activityLine: { width: 20, alignItems: 'center', position: 'relative' },
    activityDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.primary, zIndex: 2, marginTop: 6 },
    activityContent: { flex: 1, paddingLeft: 12, paddingBottom: 20 },
    activityHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    badge: { borderRadius: 4, paddingHorizontal: 8, height: 22, fontSize: 10, fontWeight: '700' },
    timestamp: { fontSize: 11, color: '#94A3B8' },
    activityValue: { fontSize: 14, color: '#1E293B', fontWeight: '600' },
    createdBy: { fontSize: 12, color: '#64748B', marginTop: 4 },
    itemDivider: { marginTop: 16, backgroundColor: '#F1F5F9' },
    // Severity Colors (same as SalesOrderActivityModal)
    'badge-1': { backgroundColor: '#F1F5F9', color: '#64748B' },
    'badge-3': { backgroundColor: '#FEF9C3', color: '#854D0E' },
    'badge-4': { backgroundColor: '#CCFBF1', color: '#115E59' },
    'badge-8': { backgroundColor: '#FEE2E2', color: '#991B1B' },
});

export default DirectSoDraftActivityModal;
