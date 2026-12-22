import React, { useEffect } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import { theme } from '@theme';
import BottomModal from '@components/BottomModal';
import { AppDispatch, currentScreenLangData } from '@store';
import { Utils } from '@/src/services';
import { JournalVoucherActivity, clearActivityDataLocally, activity, activity_loading } from '../journal_voucherSlice';
import { inventoryStyles } from '@/src/styles/inventory-styles';
import { Divider } from 'react-native-paper';

interface JournalActivityModalProps {
  visible: boolean;
  onHide: () => void;
  journalId: string | number;
}

// Maps activity type → severity number matching inventory-styles badge-N
const getSeverity = (type: string): string => {
  switch (type) {
    case 'Items Added': return '2';
    case 'Created': return '4';
    case 'Updated': return '2';
    case 'Draft': return '3';
    case 'Posted': return '5';
    case 'Cancelled': return '8';
    default: return '1';
  }
};

export default function JournalActivityModal({ visible, onHide, journalId }: JournalActivityModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('journal_voucher')) as any;
  const activityData = useSelector(activity);
  const isLoading = useSelector(activity_loading);

  useEffect(() => {
    if (visible && journalId && journalId !== '0') {
      dispatch(JournalVoucherActivity({
        journal_id: journalId,
        pageIndex: 1,
        pageSize: 50,
        sortColumn: 'journal_activity_id',
        orderBy: 'desc',
        searchValue: ''
      }));
    } else {
      dispatch(clearActivityDataLocally());
    }
  }, [visible, journalId]);

  const renderItem = ({ item, index }: { item: any, index: number }) => {
    const severity = getSeverity(item?.type);
    const badgeStyle = inventoryStyles[`badge-${severity}` as keyof typeof inventoryStyles] || inventoryStyles['badge-1'];

    return (
      <View style={inventoryStyles.activityItem} key={item.journal_activity_id || index}>
        <View style={inventoryStyles.activityLine}>
          <View style={inventoryStyles.activityDot} />
          {index < activityData.length - 1 && <View style={inventoryStyles.activityVerticalLine} />}
        </View>
        <View style={inventoryStyles.activityContent}>
          <View style={inventoryStyles.activityHeader}>
            {item?.type ? (
              <Text style={[inventoryStyles.activityBadge, badgeStyle as any]}>{item.type}</Text>
            ) : <View />}
            <Text style={inventoryStyles.activityTimestamp}>{Utils.DateFormate(item?.created_on || item?.created_at)}</Text>
          </View>
          {(item?.value || item?.activity_message) ? (
            <Text style={inventoryStyles.activityValue}>{item.value || item.activity_message}</Text>
          ) : null}
          {item?.created_name ? (
            <Text style={inventoryStyles.activityCreatedBy}>By {item.created_name}</Text>
          ) : null}
          <Divider style={inventoryStyles.activityDivider} />
        </View>
      </View>
    );
  };

  return (
    <BottomModal
      visible={visible}
      onHide={onHide}
      title={t?.activity || 'Activity'}
      showFooter={false}
    >
      <View style={inventoryStyles.activityTimeline}>
        {activityData?.length > 0 ? (
          activityData.map((item: any, index: number) => renderItem({ item, index }))
        ) : !isLoading ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No activity found</Text>
          </View>
        ) : null}
        {isLoading && <Text style={styles.emptyText}>Loading...</Text>}
      </View>
    </BottomModal>
  );
}

const styles = StyleSheet.create({
  emptyContainer: {
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.onSurfaceVariant,
    marginVertical: 20,
  }
});
