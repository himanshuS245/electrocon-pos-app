import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { theme } from '@theme';
import { AppDispatch, currentScreenLangData, RootState } from '@store';
import { completeNotification, createReminder } from '@screens/reminder/reminderSlice';
import { users as selectUsers } from '@screens/user/userSlice';
import CompleteReminderModal from '@screens/reminder/components/CompleteReminderModal';
import RescheduleReminderModal from '@screens/reminder/components/RescheduleReminderModal';
import Toast from 'react-native-toast-message';
import { CommonStyles } from '@/src/styles/common-styles';

interface NotificationSidebarProps {
  notifications: any[];
  isLoading: boolean;
  onRefresh: () => void;
}

const formatDate = (value?: string) => {
  if (!value) return '';
  const dateStr = (typeof value === 'string' && value.includes(' ')) ? value.replace(' ', 'T') : value;
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';

  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const formatTime = (value?: string) => {
  if (!value) return '';
  const dateStr = (typeof value === 'string' && value.includes(' ')) ? value.replace(' ', 'T') : value;
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';

  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, '0')}:${minutes} ${suffix}`;
};

const NotificationSidebar: React.FC<NotificationSidebarProps> = ({
  notifications,
  isLoading,
  onRefresh,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const [completeModalVisible, setCompleteModalVisible] = React.useState(false);
  const [rescheduleModalVisible, setRescheduleModalVisible] = React.useState(false);
  const [selectedNotification, setSelectedNotification] = React.useState<any>(null);
  const [actionLoading, setActionLoading] = React.useState(false);
  const c = useSelector(currentScreenLangData("common"));

  const users = useSelector(selectUsers);
  const mutationLoading = useSelector((state: RootState) => state.reminder.reminderMutation.isLoading);

  const handleCompleteAction = (notification: any) => {
    setSelectedNotification(notification);
    setCompleteModalVisible(true);
  };

  const handleRescheduleAction = (notification: any) => {
    setSelectedNotification(notification);
    setRescheduleModalVisible(true);
  };

  const onComplete = async (note: string) => {
    if (!selectedNotification) return;

    try {
      const res = await dispatch(completeNotification({ id: selectedNotification.notification_id, note }));
      if (completeNotification.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Success', text2: 'Notification completed successfully' });
        setCompleteModalVisible(false);
        onRefresh();
      } else {
        Toast.show({ type: 'error', text1: 'Error', text2: String(res.payload || 'Failed to complete notification') });
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Something went wrong' });
    }
  };

  const onReschedule = async (date: string, time: string, assignedUsers: string[], title: string, message: string, note: string) => {
    if (!selectedNotification) return;

    try {
      const payload = {
        title: title.trim(),
        message: message.trim(),
        remind_at: `${date} ${time}:00`,
        type: selectedNotification.module || 'OTHER',
        note: note.trim(),
        parent_id: selectedNotification.notification_id,
        reference_id: selectedNotification.reference_id,
        assigned_users: assignedUsers,
      };

      const res = await dispatch(createReminder(payload as any));
      if (createReminder.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Success', text2: 'Notification rescheduled successfully' });
        setRescheduleModalVisible(false);
        onRefresh();
      } else {
        Toast.show({ type: 'error', text1: 'Error', text2: String(res.payload || 'Failed to reschedule notification') });
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Something went wrong' });
    }
  };
  if (isLoading && notifications.length === 0) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={theme.colors.primary} />
        <Text style={styles.emptyText}>{c.loading_reminders}</Text>
      </View>
    );
  }

  if (notifications.length === 0) {
    return (
      <View style={styles.centerState}>
        <MaterialCommunityIcons name="bell-off-outline" size={42} color="#9CA3AF" />
        <Text style={styles.emptyTitle}>{c.no_notification}</Text>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Text style={styles.refreshText}>{c.refresh}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
    >
      {notifications.map((notification) => (
        <View key={notification.notification_id} style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.title} numberOfLines={1}>{notification.title}</Text>
            <View style={styles.dateWrap}>
              <Text style={styles.dateText} numberOfLines={1}>{formatDate(notification.remind_at)}</Text>
              <Text style={styles.refText} numberOfLines={1}>{notification.reference_number || ''}</Text>
            </View>
          </View>

          <Text style={styles.message} numberOfLines={2}>{notification.message}</Text>
          {notification?.assigned_users?.length > 0 && (
            <Text style={styles.assignText}>
              {(c?.assigned_to || 'Assigned to')}: {notification.assigned_users.map((user: any) => user?.user_name).join(", ")}
            </Text>
          )}

          <View style={styles.divider} />

          <View style={styles.footer}>
            <Text style={styles.byText} numberOfLines={1}>By {notification.created_by_name || '-'}</Text>
            <View style={styles.actions}>
              <Text style={styles.timeText} numberOfLines={1}>{formatTime(notification.remind_at)}</Text>
              <TouchableOpacity
                style={styles.iconButton}
                activeOpacity={0.75}
                onPress={() => handleRescheduleAction(notification)}
              >
                <MaterialCommunityIcons name="calendar-clock-outline" size={18} color="#4B5563" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconButton}
                activeOpacity={0.75}
                onPress={() => handleCompleteAction(notification)}
              >
                <MaterialCommunityIcons name="check" size={20} color="#111827" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ))}

      <CompleteReminderModal
        visible={completeModalVisible}
        onHide={() => setCompleteModalVisible(false)}
        onComplete={onComplete}
        loading={mutationLoading}
      />

      <RescheduleReminderModal
        visible={rescheduleModalVisible}
        onHide={() => setRescheduleModalVisible(false)}
        onReschedule={onReschedule}
        loading={mutationLoading}
        users={users}
        reminder={selectedNotification}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  list: {
    padding: theme.spacing.m,
    paddingBottom: theme.spacing.xl,
  },
  centerState: {
    flex: 1,
    ...CommonStyles.centerContent,
    padding: theme.spacing.l,
  },
  emptyTitle: {
    marginTop: theme.spacing.s,
    color: theme.colors.onSurface,
    fontWeight: '900',
  },
  emptyText: {
    marginTop: theme.spacing.s,
    color: '#6B7280',
    textAlign: 'center',
  },
  refreshButton: {
    marginTop: theme.spacing.m,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.m,
    paddingVertical: theme.spacing.s,
  },
  refreshText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  card: {
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    padding: theme.spacing.m,
    marginBottom: theme.spacing.s,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.s,
  },
  title: {
    flex: 1,
    minWidth: 0,
    color: '#374151',
    fontSize: 16,
    fontWeight: '900',
  },
  dateWrap: {
    maxWidth: 132,
    alignItems: 'flex-end',
  },
  dateText: {
    color: '#8EA0B8',
    fontSize: 12,
    fontWeight: '700',
  },
  refText: {
    color: '#8EA0B8',
    fontSize: 12,
    marginTop: 1,
  },
  message: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    marginBottom: 4,
  },
  assignText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#EEF2F7',
    marginTop: theme.spacing.s,
    marginBottom: theme.spacing.s,
  },
  footer: {
    minHeight: 26,
    ...CommonStyles.rowAlignCenter,
  },
  byText: {
    flex: 1,
    minWidth: 0,
    color: '#68758A',
    fontSize: 12,
    fontStyle: 'italic',
    fontWeight: '800',
  },
  actions: {
    ...CommonStyles.rowAlignCenter,
    gap: 6,
  },
  timeText: {
    color: '#8EA0B8',
    fontSize: 12,
  },
  iconButton: {
    width: 24,
    height: 24,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default NotificationSidebar;
