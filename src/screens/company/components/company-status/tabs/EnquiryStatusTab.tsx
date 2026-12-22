import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, TouchableOpacity } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import {
    get_inquiry_status,
    GetInquiryStatusList,
    AddInquiryStatus,
    UpdateInquiryStatus,
    DeleteInquiryStatus,
    UpdateStatusSequence
} from '@store';
import { currentScreenLangData, userTheme, setGlobalLoading } from '@store';
import { theme } from '@theme';
import StatusListItem from '../StatusListItem';
import StatusFormModal from '../StatusFormModal';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ConfirmDialog from '@components/ConfirmDialog';
import Toast from 'react-native-toast-message';
import Utils from '@constants/utils';

interface EnquiryStatusTabProps {
    companyId: string;
}

const EnquiryStatusTab: React.FC<EnquiryStatusTabProps> = ({ companyId }) => {
    const dispatch = useDispatch<any>();
    const statuses = useSelector(get_inquiry_status);
    const selectedTheme = useSelector(userTheme);
    const t = useSelector(currentScreenLangData('company')) || {};
    const c = useSelector(currentScreenLangData('common')) || {};

    const [isLoading, setIsLoading] = useState(false);
    const [isReorderMode, setIsReorderMode] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingItem, setEditingItem] = useState<any>(null);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            await dispatch(GetInquiryStatusList(String(companyId))).unwrap();
        } catch (error: any) {
            Toast.show({ type: 'error', text1: 'Failed to fetch enquiry statuses' });
        } finally {
            setIsLoading(false);
        }
    }, [dispatch, companyId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleAdd = () => {
        setEditingItem(null);
        setModalVisible(true);
    };

    const handleEdit = (item: any) => {
        setEditingItem(item);
        setModalVisible(true);
    };

    const handleDeleteClick = async (itemToDelete: any) => {
        if (!itemToDelete) return;
        try {
            const res = await dispatch(DeleteInquiryStatus(itemToDelete.in_status_id));
            if (DeleteInquiryStatus.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Status deleted successfully' });
                const remaining = (statuses as any[]).filter((s: any) => s.in_status_id !== itemToDelete.in_status_id)
                    .sort((a: any, b: any) => (a.sequence || 0) - (b.sequence || 0));

                const reSequenced = remaining.map((s: any, index: number) => ({
                    in_status_id: s.in_status_id,
                    sequence: index + 1
                }));

                if (reSequenced.length > 0) {
                    await dispatch(UpdateStatusSequence(reSequenced));
                }
                fetchData();
            }
        } catch (error: any) {
            Toast.show({ type: 'error', text1: error?.message || 'Delete failed' });
        }
    };

    const handleSubmit = async (values: any) => {
        // Validation: Single Reason
        const isReasonEnabling = values.config?.reason === true;
        if (!Utils.validateSingleReason(statuses as any[], 'in_status_id', editingItem?.in_status_id, isReasonEnabling)) {
            Toast.show({ type: 'error', text1: 'Only one status can have Reason enabled' });
            return;
        }

        try {
            if (editingItem) {
                await dispatch(UpdateInquiryStatus({
                    id: editingItem.in_status_id,
                    data: { ...values, company_id: companyId, sequence: editingItem.sequence }
                })).unwrap();
                Toast.show({ type: 'success', text1: 'Status updated successfully' });
            } else {
                // New status: default sequence to length + 1
                const newSequence = (statuses as any[]).length + 1;
                await dispatch(AddInquiryStatus({
                    ...values,
                    company_id: companyId,
                    sequence: newSequence
                })).unwrap();
                Toast.show({ type: 'success', text1: 'Status created successfully' });
            }
            setModalVisible(false);
            fetchData();
        } catch (error: any) {
            const errorMsg = typeof error === 'string' ? error : (error?.message || 'Operation failed');
            Toast.show({ type: 'error', text1: errorMsg });
        }
    };

    const handleMove = async (item: any, direction: 'up' | 'down') => {
        const sortedData = [...(statuses as any[])].sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
        const index = sortedData.findIndex(i => i.in_status_id === item.in_status_id);
        if (index === -1) return;

        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= sortedData.length) return;

        const targetItem = sortedData[targetIndex];

        const payload = [
            { in_status_id: item.in_status_id, sequence: targetItem.sequence || 1 },
            { in_status_id: targetItem.in_status_id, sequence: item.sequence || 1 }
        ];

        try {
            await dispatch(UpdateStatusSequence(payload)).unwrap();
            fetchData();
        } catch (error: any) {
            Toast.show({ type: 'error', text1: 'Sequence update failed' });
        }
    };

    const sortedStatuses = [...(statuses as any[])].sort((a, b) => (a.sequence || 0) - (b.sequence || 0));

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>{t.sales_enquiry_status}</Text>
                <View style={styles.headerActions}>
                    <TouchableOpacity
                        onPress={() => setIsReorderMode(!isReorderMode)}
                        style={[styles.headerBtn, { backgroundColor: isReorderMode ? selectedTheme.primary + '20' : 'transparent' }]}
                    >
                        <MaterialCommunityIcons
                            name={isReorderMode ? "check" : "swap-vertical"}
                            size={20}
                            color={selectedTheme.primary}
                        />
                        <Text style={[styles.headerBtnText, { color: selectedTheme.primary }]}>
                            {isReorderMode ? c.save : c.reorder}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleAdd} style={styles.addBtn}>
                        <MaterialCommunityIcons name="plus" size={24} color={selectedTheme.primary} />
                    </TouchableOpacity>
                </View>
            </View>

            <FlatList
                data={sortedStatuses}
                keyExtractor={(item) => String(item.in_status_id)}
                renderItem={({ item, index }) => (
                    <StatusListItem
                        item={item}
                        module="enquiry"
                        nameField="in_status_name"
                        isReorderMode={isReorderMode}
                        onEdit={handleEdit}
                        onDelete={handleDeleteClick}
                        onMoveUp={(it) => handleMove(it, 'up')}
                        onMoveDown={(it) => handleMove(it, 'down')}
                        isFirst={index === 0}
                        isLast={index === sortedStatuses.length - 1}
                    />
                )}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl refreshing={isLoading} onRefresh={fetchData} colors={[selectedTheme.primary]} />
                }
                ListEmptyComponent={
                    !isLoading ? (
                        <View style={styles.emptyContainer}>
                            <MaterialCommunityIcons name="information-outline" size={48} color={theme.colors.outline} />
                            <Text style={styles.emptyText}>No statuses found</Text>
                        </View>
                    ) : null
                }
            />

            <StatusFormModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onSubmit={handleSubmit}
                initialValues={editingItem}
                module="enquiry"
                nameField="in_status_name"
                isLoading={isLoading}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: theme.spacing.m,
        paddingVertical: theme.spacing.s,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: theme.colors.onSurface,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        marginRight: theme.spacing.s,
    },
    headerBtnText: {
        fontSize: 14,
        fontWeight: '600',
        marginLeft: 4,
    },
    addBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: theme.colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    listContent: {
        padding: theme.spacing.m,
        paddingBottom: theme.spacing.xl,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 100,
    },
    emptyText: {
        marginTop: theme.spacing.s,
        color: theme.colors.onSurfaceVariant,
        fontSize: 16,
    },
});

export default EnquiryStatusTab;
