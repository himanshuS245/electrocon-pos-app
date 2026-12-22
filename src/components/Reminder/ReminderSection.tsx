import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, FlatList, TextInput } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import moment from 'moment';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { currentScreenLangData } from '@store';
import BottomModal from '@components/BottomModal';
import {
  getRemindersByReference,
  createReminder,
  updateReminder,
  deleteReminder,
  completeNotification
} from '../../screens/reminder/reminderSlice';
import { getClientUsers, users as selectUsers, users_loading } from '../../screens/user/userSlice';
import CustomDropdown from '@components/CustomDropdown';
import { Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import CompleteReminderModal from '../../screens/reminder/components/CompleteReminderModal';
import RescheduleReminderModal from '../../screens/reminder/components/RescheduleReminderModal';
import Toast from 'react-native-toast-message';

interface ReminderSectionProps {
  referenceId: string | number;
  type?: string;
  heading?: string;
  listHeading?: string;
}

const getReminderSchema = (isRescheduling: boolean) => Yup.object().shape({
  title: Yup.string().trim().required('Required'),
  message: Yup.string().trim().required('Required'),
  date: Yup.string().required('Required'),
  time: Yup.string().required('Required'),
  note: isRescheduling ? Yup.string().trim().required('Required') : Yup.string(),
});

const ReminderSection: React.FC<ReminderSectionProps> = ({
  referenceId,
  type = 'PO',
  heading,
  listHeading = 'Reminder Timeline',
}) => {
  const dispatch = useDispatch();
  const reminders = useSelector((state: any) => state.reminder.reminders.data);
  const listLoading = useSelector((state: any) => state.reminder.reminders.isLoading);
  const mutationLoading = useSelector((state: any) => state.reminder.reminderMutation.isLoading);
  const clientUsers = useSelector(selectUsers) || [];
  const clientUsersLoading = useSelector(users_loading);

  const t = useSelector(currentScreenLangData('purchase_enquiry'));
  const c = useSelector(currentScreenLangData('common'));

  const [editingId, setEditingId] = useState<any>(null);
  const [rescheduleId, setRescheduleId] = useState<any>(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedReminder, setSelectedReminder] = useState<any>(null);
  const [showUserModal, setShowUserModal] = useState(false);

  const resolvedType = useMemo(() => (type || 'PO').toUpperCase(), [type]);

  const formik = useFormik({
    initialValues: {
      title: '',
      message: '',
      date: moment().format('YYYY-MM-DD'),
      time: moment().add(10, 'minutes').format('HH:mm'),
      note: '',
      assigned_users: [] as string[],
    },
    validationSchema: getReminderSchema(rescheduleId !== null),
    onSubmit: async (values) => {
      if (!referenceId) {
        Toast.show({ type: 'info', text1: 'Save the document before creating reminders' });
        return;
      }

      const payload: any = {
        title: values.title.trim(),
        message: values.message.trim(),
        remind_at: `${values.date} ${values.time}:00`,
        type: resolvedType,
        reference_id: referenceId,
        note: values.note.trim(),
        parent_id: rescheduleId || null,
        assigned_users: values.assigned_users,
      };

      let res;
      if (editingId) {
        res = await dispatch(updateReminder({ notification_id: editingId, payload }) as any);
      } else {
        res = await dispatch(createReminder(payload) as any);
      }

      if (updateReminder.fulfilled.match(res) || createReminder.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: `Reminder ${editingId ? 'Updated' : 'Added'} Successfully` });
        resetForm();
        fetchReminders();
      } else {
        Toast.show({ type: 'error', text1: res.payload as string || 'Operation failed' });
      }
    },
  });

  const fetchReminders = useCallback(() => {
    if (referenceId) {
      dispatch(getRemindersByReference({ reference_type: resolvedType, reference_id: String(referenceId) }) as any);
    }
  }, [dispatch, referenceId, resolvedType]);

  useEffect(() => {
    fetchReminders();
    dispatch(getClientUsers({ pageSize: 1000, pageIndex: 1 }) as any);
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setRescheduleId(null);
    formik.resetForm();
    formik.setValues({
      ...formik.initialValues,
      date: moment().format('YYYY-MM-DD'),
      time: moment().add(10, 'minutes').format('HH:mm'),
    });
  };

  const handleEdit = (rem: any) => {
    setEditingId(rem.notification_id || rem.id);
    setRescheduleId(null);
    formik.setValues({
      title: rem.title || '',
      message: rem.message || '',
      date: moment(rem.remind_at).format('YYYY-MM-DD'),
      time: moment(rem.remind_at).format('HH:mm'),
      note: '',
      assigned_users: rem.assigned_users?.map((u: any) => u.user_id) || [],
    });
  };

  const handleReschedule = (rem: any) => {
    setSelectedReminder(rem);
    setShowRescheduleModal(true);
  };

  const onRescheduleSubmit = async (date: string, time: string, assignedUsers: string[], title: string, message: string, note: string) => {
    if (!selectedReminder) return;

    const payload: any = {
      title: title.trim(),
      message: message.trim(),
      remind_at: `${date} ${time}:00`,
      type: resolvedType,
      note: note.trim(),
      parent_id: selectedReminder.notification_id || selectedReminder.id,
      reference_id: referenceId,
      assigned_users: assignedUsers,
    };

    const res = await dispatch(createReminder(payload) as any);
    if (createReminder.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'Reminder rescheduled successfully' });
      setShowRescheduleModal(false);
      fetchReminders();
    } else {
      Toast.show({ type: 'error', text1: res.payload as string || 'Failed to reschedule' });
    }
  };

  const handleDelete = async (id: any) => {
    const res = await dispatch(deleteReminder(id) as any);
    if (deleteReminder.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'Reminder Deleted' });
      fetchReminders();
    }
  };

  const onComplete = async (note: string) => {
    if (!selectedReminder) return;
    const res = await dispatch(completeNotification({ id: selectedReminder.notification_id || selectedReminder.id, note }) as any);
    if (completeNotification.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'Reminder Completed' });
      setShowCompleteModal(false);
      fetchReminders();
    }
  };

  const sortedReminders = useMemo(() => {
    const priority: any = { pending: 1, rescheduled: 2, completed: 3 };
    return [...reminders].sort((a, b) => {
      const pA = priority[a.status] || 99;
      const pB = priority[b.status] || 99;
      if (pA !== pB) return pA - pB;
      return moment(a.remind_at).valueOf() - moment(b.remind_at).valueOf();
    });
  }, [reminders]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#16a34a';
      case 'pending': return '#eab308';
      case 'rescheduled': return '#3b82f6';
      default: return theme.colors.primary;
    }
  };

  const getStatusTriangleStyle = (status: string) => {
    return {
      borderLeftColor: getStatusColor(status),
    };
  };

  const renderReminderItem = ({ item }: { item: any }) => {
    const statusColor = getStatusColor(item.status);

    return (
      <View style={[styles.reminderCard, { borderLeftColor: statusColor }]}>
        <View style={[styles.statusTriangle, getStatusTriangleStyle(item.status)]} />
        <View style={styles.reminderHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.reminderTitle}>{item.title}</Text>
            <Text style={styles.reminderTime}>
              {moment(item.remind_at).format('DD MMM YYYY, hh:mm A')}
            </Text>
          </View>
          {item.status !== 'completed' && (
            <View style={styles.actionRow}>
              <TouchableOpacity onPress={() => handleEdit(item)} style={styles.actionBtn}>
                <MaterialCommunityIcons name="pencil" size={18} color="#64748B" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleReschedule(item)} style={styles.actionBtn}>
                <MaterialCommunityIcons name="calendar-clock" size={18} color="#64748B" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setSelectedReminder(item); setShowCompleteModal(true); }} style={styles.actionBtn}>
                <MaterialCommunityIcons name="check-circle-outline" size={18} color="#10B981" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item.notification_id || item.id)} style={styles.actionBtn}>
                <MaterialCommunityIcons name="delete" size={18} color="#EF4444" />
              </TouchableOpacity>
            </View>
          )}
        </View>
        <Text style={styles.reminderMessage}>{item.message}</Text>
        {item.note ? <Text style={styles.reminderNote}>{item.note}</Text> : null}
        {item?.assigned_users?.length > 0 && <Text style={styles.reminderTime}>{c.assigned_users}: {item?.assigned_users?.map((user: any) => user?.user_name).join(", ")}</Text>}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.formCard}>
        <Text style={styles.heading}>{editingId ? c.update_reminder : rescheduleId ? c.reshedule_reminder : heading ? heading : c.add_reminder}</Text>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{c.r_title}</Text>
            <TextInput
              style={styles.input}
              value={formik.values.title}
              onChangeText={formik.handleChange('title')}
              placeholder={c.enter_title}
            />
            {formik.touched.title && formik.errors.title && <Text style={styles.errorText}>{formik.errors.title}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>{c.message}</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              value={formik.values.message}
              onChangeText={formik.handleChange('message')}
              placeholder={c.enter_message}
              multiline
            />
            {formik.touched.message && formik.errors.message && <Text style={styles.errorText}>{formik.errors.message}</Text>}
          </View>

          {rescheduleId && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{c.note}</Text>
              <TextInput
                style={styles.input}
                value={formik.values.note}
                onChangeText={formik.handleChange('note')}
                placeholder={c.enter_note}
              />
              {formik.touched.note && formik.errors.note && <Text style={styles.errorText}>{formik.errors.note}</Text>}
            </View>
          )}

          <View style={styles.dateRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{c.reminder_date}</Text>
              <SimpliDateTimePicker
                label=""
                value={formik.values.date}
                onChange={(val) => formik.setFieldValue('date', val)}
                mode="date"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{c.reminder_time}</Text>
              <SimpliDateTimePicker
                label=""
                value={formik.values.time}
                onChange={(val) => formik.setFieldValue('time', val)}
                mode="time"
                selectedDate={formik.values.date}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>{c.assign_to}</Text>
            <TouchableOpacity
              style={styles.multiSelectTrigger}
              onPress={() => setShowUserModal(true)}
            >
              <Text style={styles.multiSelectText}>
                {formik.values.assigned_users.length > 0
                  ? `${formik.values.assigned_users.length} Users Selected`
                  : c.select_users}
              </Text>
              <MaterialCommunityIcons name="account-multiple-plus" size={20} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.btnRow}>
            <Button
              mode="contained"
              onPress={() => formik.handleSubmit()}
              loading={mutationLoading}
              disabled={mutationLoading}
              style={{ flex: 1, borderRadius: 8 }}
            >
              {editingId ? c.edit : rescheduleId ? c.reschedule : c.add_reminder}
            </Button>
            {(editingId || rescheduleId) && (
              <TouchableOpacity onPress={resetForm} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>{c.cancel}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      <View style={styles.listSection}>
        <Text style={styles.heading}>{listHeading}</Text>
        {listLoading ? (
          <Text style={styles.infoText}>{c.loading_reminders}...</Text>
        ) : sortedReminders.length === 0 ? (
          <Text style={styles.infoText}>{c.no_reminders}.</Text>
        ) : (
          <FlatList
            data={sortedReminders}
            renderItem={renderReminderItem}
            keyExtractor={(item) => (item.notification_id || item.id).toString()}
            scrollEnabled={false}
          />
        )}
      </View>

      <BottomModal
        visible={showUserModal}
        onHide={() => setShowUserModal(false)}
        onSubmit={() => setShowUserModal(false)}
        title={c.select_users}
      >
        <View style={styles.userList}>
          {clientUsers?.map((user: any) => (
            <TouchableOpacity
              key={user.user_id}
              style={styles.userItem}
              onPress={() => {
                const current = [...formik.values.assigned_users];
                const index = current.indexOf(user.user_id);
                if (index > -1) current.splice(index, 1);
                else current.push(user.user_id);
                formik.setFieldValue('assigned_users', current);
              }}
            >
              <View style={styles.userInfo}>
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarText}>{user.user_name?.charAt(0)}</Text>
                </View>
                <Text style={styles.userName}>{user.user_name}</Text>
              </View>
              <MaterialCommunityIcons
                name={formik.values.assigned_users.includes(user.user_id) ? 'checkbox-marked' : 'checkbox-blank-outline'}
                size={24}
                color={formik.values.assigned_users.includes(user.user_id) ? theme.colors.primary : '#D1D5DB'}
              />
            </TouchableOpacity>
          ))}
        </View>
      </BottomModal>

      <CompleteReminderModal
        visible={showCompleteModal}
        onHide={() => setShowCompleteModal(false)}
        onComplete={onComplete}
        loading={mutationLoading}
      />

      <RescheduleReminderModal
        visible={showRescheduleModal}
        onHide={() => setShowRescheduleModal(false)}
        onReschedule={onRescheduleSubmit}
        loading={mutationLoading}
        users={clientUsers}
        reminder={selectedReminder}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.s,
  },
  formCard: {
    padding: theme.spacing.s,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.roundness,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    marginVertical: theme.spacing.s,
    marginBottom: 20,
  },
  heading: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.secondary,
    marginBottom: 8,
  },
  form: {
    gap: 12,
  },
  inputGroup: {
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: '#1E293B',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 12,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  cancelBtn: {
    padding: 10,
  },
  cancelText: {
    color: '#EF4444',
    fontWeight: '600',
  },
  errorText: {
    fontSize: 10,
    color: '#EF4444',
  },
  listSection: {
    padding: theme.spacing.s,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.roundness,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    marginVertical: theme.spacing.s,
  },
  reminderCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: theme.spacing.m,
    paddingVertical: theme.spacing.s,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'hidden',
  },
  statusTriangle: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderBottomWidth: 0,
    borderRightWidth: 0,
    borderBottomColor: 'transparent',
    borderRightColor: 'transparent',
    zIndex: 1,
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  reminderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  reminderTime: {
    fontSize: 11,
    color: '#64748B',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    padding: 4,
  },
  reminderMessage: {
    fontSize: 13,
    color: '#475569',
    marginTop: 4,
  },
  reminderNote: {
    fontSize: 12,
    color: '#F59E0B',
    fontStyle: 'italic',
    marginTop: 4,
  },
  infoText: {
    textAlign: 'center',
    color: '#94A3B8',
    padding: 20,
  },
  multiSelectTrigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    backgroundColor: '#fff',
  },
  multiSelectText: {
    fontSize: 14,
    color: '#1E293B',
  },
  userList: {
    padding: theme.spacing.s,
    maxHeight: 400,
  },
  userItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  userName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#1E293B',
  }
});

export default ReminderSection;
