import React, { useState, useEffect } from 'react';
import moment from 'moment';
import { StyleSheet, View, TextInput, ScrollView, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { currentScreenLangData } from '@store/slices/themeSlice';
import BottomModal from '@components/BottomModal';
import { theme } from '@theme';
import { Button } from 'react-native-paper';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import Toast from 'react-native-toast-message';

interface RescheduleReminderModalProps {
  visible: boolean;
  onHide: () => void;
  onReschedule: (date: string, time: string, assignedUsers: string[], title: string, message: string, note: string) => void;
  loading?: boolean;
  users: any[];
  reminder?: any;
}

const RescheduleReminderModal: React.FC<RescheduleReminderModalProps> = ({
  visible,
  onHide,
  onReschedule,
  loading = false,
  users = [],
  reminder,
}) => {
  const t = useSelector(currentScreenLangData('common'));
  const [showUserModal, setShowUserModal] = useState(false);
  const [hasTimeError, setHasTimeError] = useState(false);

  const validationSchema = Yup.object().shape({
    title: Yup.string().required(t.required).trim(),
    message: Yup.string().required(t.required).trim(),
    note: Yup.string().required(t.required).trim(),
    date: Yup.string().required(t.required),
    time: Yup.string().required(t.required),
  }).test('is-future', 'Reminder time must be at least 10 minutes in the future', function (values) {
    if (!values.date || !values.time) return true;
    const selectedMoment = moment(`${values.date} ${values.time}`, 'YYYY-MM-DD HH:mm');
    const now = moment();
    const diffInMinutes = selectedMoment.diff(now, 'minutes', true);
    return diffInMinutes >= 9.9;
  });

  const formik = useFormik({
    initialValues: {
      title: '',
      message: '',
      note: '',
      date: '',
      time: '',
      assigned_users: [] as string[],
    },
    validationSchema,
    enableReinitialize: true,
    onSubmit: (values) => {
      if (hasTimeError) {
        Toast.show({ type: 'error', text1: 'Please select a valid future time' });
        return;
      }
      onReschedule(values.date, values.time, values.assigned_users, values.title, values.message, values.note);
    },
  });

  useEffect(() => {
    if (visible && reminder) {
      formik.setValues({
        title: reminder.title || '',
        message: reminder.message || '',
        note: reminder.note,
        date: moment(reminder.remind_at).format('YYYY-MM-DD'),
        time: moment(reminder.remind_at).format('HH:mm'),
        assigned_users: reminder.assigned_users?.map((u: any) => u.user_id) || [],
      });
    }
  }, [visible, reminder]);

  const handleToggleUser = (userId: string) => {
    const current = [...formik.values.assigned_users];
    const index = current.indexOf(userId);
    if (index > -1) current.splice(index, 1);
    else current.push(userId);
    formik.setFieldValue('assigned_users', current);
  };

  return (
    <BottomModal
      visible={visible}
      onHide={onHide}
      title={t.reshedule_reminder}
      onSubmit={formik.handleSubmit}
      loading={loading}
      submitLabel={t.reschedule}
    >
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.field}>
          <Text style={styles.label}>{t.title}</Text>
          <TextInput
            style={[styles.input, formik.touched.title && formik.errors.title ? styles.inputError : {}]}
            value={formik.values.title}
            onChangeText={formik.handleChange('title')}
            placeholder={t.enter_title}
            placeholderTextColor="#9CA3AF"
          />
          {formik.touched.title && formik.errors.title && <Text style={styles.errorText}>{formik.errors.title}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>{t.message}</Text>
          <TextInput
            style={[styles.input, styles.textArea, formik.touched.message && formik.errors.message ? styles.inputError : {}]}
            value={formik.values.message}
            onChangeText={formik.handleChange('message')}
            placeholder={t.enter_message}
            placeholderTextColor="#9CA3AF"
            multiline
          />
          {formik.touched.message && formik.errors.message && <Text style={styles.errorText}>{formik.errors.message}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>{t.note}</Text>
          <TextInput
            style={[styles.input, styles.textArea, formik.touched.note && formik.errors.note ? styles.inputError : {}]}
            value={formik.values.note}
            onChangeText={formik.handleChange('note')}
            placeholder={t.enter_note}
            placeholderTextColor="#9CA3AF"
            multiline
          />
          {formik.touched.note && formik.errors.note && <Text style={styles.errorText}>{formik.errors.note}</Text>}
        </View>

        <View style={styles.twoColumn}>
          <View style={[styles.column, styles.field]}>
            <SimpliDateTimePicker
              label={t.date}
              value={formik.values.date}
              onChange={(val) => formik.setFieldValue('date', val)}
              mode="date"
              error={formik.touched.date ? (formik.errors.date as string) : undefined}
              minimumDate={new Date()}
            />
          </View>
          <View style={[styles.column, styles.field]}>
            <SimpliDateTimePicker
              label={t.reminder_time}
              value={formik.values.time}
              onChange={(val) => formik.setFieldValue('time', val)}
              mode="time"
              error={formik.touched.time ? (formik.errors.time as string) : undefined}
              selectedDate={formik.values.date}
              onError={(hasError) => setHasTimeError(hasError)}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.multiSelectTrigger} onPress={() => setShowUserModal(true)}>
          <View style={styles.multiSelectInfo}>
            <Text style={styles.label}>{t.assign_to}</Text>
            <Text style={styles.multiSelectText}>
              {formik.values.assigned_users.length > 0
                ? `${formik.values.assigned_users.length} ${t.assigned_users || 'Users'}`
                : t.select_users}
            </Text>
          </View>
          <MaterialCommunityIcons name="account-multiple-plus" size={24} color={theme.colors.primary} />
        </TouchableOpacity>
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* User Multi-select Modal */}
      <BottomModal
        visible={showUserModal}
        onHide={() => setShowUserModal(false)}
        title={t.select_users}
      >
        <ScrollView
          style={styles.userListModal}
          keyboardShouldPersistTaps="handled"
        >
          {users.map((user) => (
            <TouchableOpacity
              key={user.user_id}
              style={styles.userItemModal}
              onPress={() => handleToggleUser(user.user_id)}
            >
              <View style={styles.userInfoModal}>
                <View style={styles.avatarModal}>
                  <Text style={styles.avatarTextModal}>{user.user_name?.charAt(0)}</Text>
                </View>
                <Text style={styles.userNameModal}>{user.user_name}</Text>
              </View>
              <MaterialCommunityIcons
                name={formik.values.assigned_users.includes(user.user_id) ? 'checkbox-marked' : 'checkbox-blank-outline'}
                size={24}
                color={formik.values.assigned_users.includes(user.user_id) ? theme.colors.primary : '#D1D5DB'}
              />
            </TouchableOpacity>
          ))}
          <Button mode="contained" onPress={() => setShowUserModal(false)} style={styles.modalSubmitButton}>
            {t.done || 'Done'}
          </Button>
        </ScrollView>
      </BottomModal>
    </BottomModal>
  );
};

const styles = StyleSheet.create({
  container: {
    maxHeight: 500,
  },
  twoColumn: {
    flexDirection: 'row',
    gap: 12,
  },
  column: {
    flex: 1,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    height: 80,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 11,
    marginTop: 4,
  },
  multiSelectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginTop: 8,
  },
  multiSelectInfo: {
    flex: 1,
  },
  multiSelectText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
  },
  userListModal: {
    maxHeight: 400,
    paddingBottom: 20,
  },
  userItemModal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  userInfoModal: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarModal: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarTextModal: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  userNameModal: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  modalSubmitButton: {
    marginTop: 20,
    borderRadius: 8,
  },
  hint: {
    marginTop: 8,
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
});

export default RescheduleReminderModal;
