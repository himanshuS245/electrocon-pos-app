import React, { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import { CommonStyles } from '@/src/styles/common-styles';
import ROUTES from '@/src/constants/route-constants';
import { getFollowUpPopupsAPI } from '@screens/reminder/reminderService';
import { completeNotification, createReminder } from '@screens/reminder/reminderSlice';
import { getClientUsers, users as selectUsers } from '@screens/user/userSlice';
import RescheduleReminderModal from '@screens/reminder/components/RescheduleReminderModal';

const POLL_MS = 60 * 1000;

// Detail screen of the record a follow-up is linked to
const referenceRoute = (row: any): any => {
  const id = row?.reference_id;
  if (!id) return null;
  switch (row.module) {
    case 'PO': return `${ROUTES.MAIN.PURCHASE_FORM}/?id=${id}&mode=view`;
    case 'SO': return { pathname: ROUTES.MAIN.SALES_FORM, params: { id, mode: 'view' } };
    case 'ENQ': return { pathname: ROUTES.MAIN.SALES_ENQUIRY_FORM, params: { id, mode: 'view' } };
    case 'VENDOR': return { pathname: ROUTES.MAIN.VENDOR_FORM, params: { id } };
    case 'CUSTOMER': return { pathname: ROUTES.MAIN.CUSTOMER_ADDRESSES, params: { id } };
    default: return null;
  }
};

/**
 * Popup for due follow-ups. The FOLLOW_UP_POPUP scheduler job decides when a follow-up pops
 * (Master > Scheduler) by stamping it; this polls every minute and shows what was stamped.
 * Same flow as the web FollowUpPopup.
 */
const FollowUpPopup = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const c = useSelector(currentScreenLangData('common')) || ({} as any);
  const selectedTheme = useSelector(userTheme);
  const users = useSelector(selectUsers) || [];
  const [rows, setRows] = useState<any[]>([]);
  const [snoozeRow, setSnoozeRow] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const sinceRef = useRef<string | null>(null);
  // `since` is inclusive (same-second stamps), so remember what was shown to not pop it twice
  const shownRef = useRef(new Set<string>());

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await getFollowUpPopupsAPI(sinceRef.current);
        const { rows: incoming = [], server_time } = res?.data || {};
        if (server_time) sinceRef.current = server_time;
        const fresh = incoming.filter((n: any) => !shownRef.current.has(`${n.notification_id}|${n.last_popup_at}`));
        if (!fresh.length) return;
        fresh.forEach((n: any) => shownRef.current.add(`${n.notification_id}|${n.last_popup_at}`));
        // latest copy of each follow-up wins, newest batch on top
        const ids = new Set(fresh.map((n: any) => n.notification_id));
        setRows(prev => [...fresh, ...prev.filter(n => !ids.has(n.notification_id))]);
      } catch (error) {
        // a missed poll is fine, the next one picks it up
      }
    };
    poll();
    const timer = setInterval(poll, POLL_MS);
    return () => clearInterval(timer);
  }, []);

  const removeRow = (id: any) => setRows(prev => prev.filter(r => r.notification_id !== id));

  const current = rows[0];
  const route = current ? referenceRoute(current) : null;

  const handleDone = async () => {
    setLoading(true);
    const res = await dispatch(completeNotification({ id: current.notification_id, note: 'Completed from follow-up popup' }));
    setLoading(false);
    if (completeNotification.fulfilled.match(res)) removeRow(current.notification_id);
    else Toast.show({ type: 'error', text1: 'Error', text2: String(res.payload || 'Unable to update follow-up.') });
  };

  const handleOpen = () => {
    removeRow(current.notification_id);
    router.push(route);
  };

  const handleSnooze = () => {
    if (!users.length) dispatch(getClientUsers({ pageIndex: 1, pageSize: 1000 }) as any);
    setSnoozeRow(current);
  };

  const closeSnooze = () => {
    removeRow(snoozeRow?.notification_id);
    setSnoozeRow(null);
  };

  // Snooze = the existing reschedule flow (closes this follow-up, creates the new one)
  const onReschedule = async (date: string, time: string, assignedUsers: string[], title: string, message: string, note: string) => {
    const res = await dispatch(createReminder({
      title: title.trim(),
      message: message.trim(),
      remind_at: `${date} ${time}:00`,
      type: snoozeRow.module || 'OTHER',
      note: note.trim(),
      parent_id: snoozeRow.notification_id,
      reference_id: snoozeRow.reference_id,
      assigned_users: assignedUsers,
    } as any));
    if (createReminder.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'Success', text2: 'Follow-up rescheduled successfully' });
      closeSnooze();
    } else {
      Toast.show({ type: 'error', text1: 'Error', text2: String(res.payload || 'Failed to reschedule follow-up') });
    }
  };

  return (
    <>
      {/* centered, background blocked until Cancel / Snooze / Done */}
      <Modal visible={!!current && !snoozeRow} transparent animationType="fade" statusBarTranslucent onRequestClose={() => { }}>
        <View style={styles.overlay}>
          {current && (
            <View style={styles.dialog}>
              <View style={styles.header}>
                <MaterialCommunityIcons name="bell-ring-outline" size={22} color={selectedTheme.primary} />
                <Text style={styles.heading}>
                  {c.follow_up || 'Follow-up'}{rows.length > 1 ? ` (1 / ${rows.length})` : ''}
                </Text>
              </View>

              <Text style={styles.title}>{current.title}</Text>
              <View style={styles.row}>
                <MaterialCommunityIcons name="clock-outline" size={14} color={theme.colors.secondary} />
                <Text style={styles.muted}>{moment(current.remind_at).format('DD/MM/YYYY hh:mm A')}</Text>
              </View>
              {!!current.reference_number && (
                <View style={styles.row}>
                  <Text style={styles.muted}>{c.reference || 'Reference'}: </Text>
                  {route ? (
                    <TouchableOpacity onPress={handleOpen} style={styles.row}>
                      <Text style={[styles.link, { color: selectedTheme.primary }]}>{current.module} - {current.reference_number}</Text>
                      <MaterialCommunityIcons name="open-in-new" size={13} color={selectedTheme.primary} />
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.link}>{current.module} - {current.reference_number}</Text>
                  )}
                </View>
              )}
              {!!current.message && <Text style={styles.message}>{current.message}</Text>}

              <View style={styles.actions}>
                <TouchableOpacity style={[styles.btn, styles.btnOutline]} onPress={() => removeRow(current.notification_id)} disabled={loading}>
                  <Text style={styles.btnOutlineText}>{c.cancel || 'Cancel'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.btn, styles.btnOutline, { borderColor: selectedTheme.primary }]} onPress={handleSnooze} disabled={loading}>
                  <Text style={[styles.btnOutlineText, { color: selectedTheme.primary }]}>{c.snooze || 'Snooze'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.btn, { backgroundColor: selectedTheme.primary }]} onPress={handleDone} disabled={loading}>
                  <Text style={styles.btnText}>{c.done || 'Done'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      <RescheduleReminderModal
        visible={!!snoozeRow}
        onHide={closeSnooze}
        onReschedule={onReschedule}
        users={users}
        reminder={snoozeRow}
      />
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...CommonStyles.modalOverlay,
    alignItems: 'center',
    paddingHorizontal: theme.spacing.l,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: theme.colors.background,
    borderRadius: 16,
    padding: theme.spacing.l,
    gap: 8,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  heading: { fontSize: 16, fontWeight: '700', color: theme.colors.onSurface },
  title: { fontSize: 15, fontWeight: '600', color: theme.colors.onSurface },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  muted: { fontSize: 13, color: theme.colors.secondary },
  link: { fontSize: 13, fontWeight: '600' },
  message: { fontSize: 14, lineHeight: 20, color: theme.colors.onSurface, marginTop: 4 },
  actions: { flexDirection: 'row', gap: theme.spacing.s, marginTop: theme.spacing.m },
  btn: { flex: 1, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btnOutline: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.outline },
  btnOutlineText: { fontWeight: '600', color: theme.colors.onSurface },
  btnText: { fontWeight: '600', color: '#fff' },
});

export default FollowUpPopup;
