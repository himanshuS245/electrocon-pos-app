import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useSelector } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import BottomModal from '@components/BottomModal';
import { AppText as Text } from '@components/AppText';
import { currentScreenLangData } from '@store';
import { theme } from '@theme';
import reportService from '@/src/screens/reports/reportService';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionModule, permissionActions } from '@constants/permission-constants';

/**
 * "Send Reminder" for a customer / vendor (same as web OutstandingReminderDialog).
 * Sends the party's pending bills + total by Email / WhatsApp (templates: Company → Message / Email Settings).
 */
interface Props {
  partyType: 'customer' | 'vendor';
  row: any;
  onHide: () => void;
}

const CHANNELS = [
  { key: 'email', icon: 'email-outline', color: theme.colors.primary },
  { key: 'whatsapp', icon: 'whatsapp', color: '#25D366' },
] as const;

export default function OutstandingReminderModal({ partyType, row, onHide }: Props) {
  const t: any = useSelector(currentScreenLangData('common')) || {};
  const canSendWhatsApp = hasPermission(permissionModule.COMPANIES, permissionActions.MESSAGE_SETTINGS);
  const canSendEmail = hasPermission(permissionModule.COMPANIES, permissionActions.EMAIL_SETTINGS);
  const availableChannels = CHANNELS.filter(c => {
    if (c.key === 'email') return canSendEmail;
    if (c.key === 'whatsapp') return canSendWhatsApp;
    return true;
  });
  const [channels, setChannels] = useState({ email: canSendEmail, whatsapp: canSendWhatsApp });

  useEffect(() => {
    if (row) setChannels({ email: canSendEmail, whatsapp: canSendWhatsApp });
  }, [row, canSendEmail, canSendWhatsApp]);

  if (!row) return null;

  const isCustomer = partyType === 'customer';
  const partyName = isCustomer ? row.customer_name : row.vendor_name;
  const title = isCustomer ? (t.send_reminder || 'Send Reminder') : (t.send_statement || 'Send Statement of Account');
  const statusText = (r: any = {}) =>
    (({ sent: t.sent || 'Sent', skipped: t.skipped || 'Skipped', failed: t.failed || 'Failed' } as any)[r.status] || r.status || '') +
    (r.message ? ` (${r.message})` : '');

  // Close right away and send in the background; the result comes as a toast
  const handleSend = () => {
    if (!channels.email && !channels.whatsapp) {
      Toast.show({ type: 'info', text1: t.select_channel || 'Select Email or WhatsApp' });
      return;
    }
    const selected = { ...channels };
    onHide();
    Toast.show({ type: 'info', text1: `${t.sending || 'Sending...'} ${partyName}` });

    reportService
      .sendOutstandingReminder({ party_type: partyType, party_id: row[`${partyType}_id`], channels: selected })
      .then((res: any) => {
        const result = res?.data || {};
        const lines = [];
        if (selected.email) lines.push(`${t.email || 'Email'}: ${statusText(result.email)}`);
        if (selected.whatsapp) lines.push(`WhatsApp: ${statusText(result.whatsapp)}`);
        const anySent = [result.email, result.whatsapp].some((r: any) => r && r.status === 'sent');
        Toast.show({ type: anySent ? 'success' : 'info', text1: `${t.reminder || 'Reminder'} - ${partyName}`, text2: lines.join(' | ') });
      })
      .catch((error: any) => {
        Toast.show({ type: 'error', text1: `${t.error || 'Error'} - ${partyName}`, text2: error?.message || 'Failed to send reminder' });
      });
  };

  return (
    <BottomModal
      visible={!!row}
      onHide={onHide}
      onCancel={onHide}
      title={`${title} - ${partyName}`}
      onSubmit={handleSend}
      submitLabel={t.send || 'Send'}
      cancelLabel={t.cancel || 'Cancel'}
    >
      <View style={styles.body}>
        <Text style={styles.hint}>{t.send_via || 'Send via'}:</Text>
        {availableChannels.length === 0 ? (
          <Text style={{ textAlign: 'center', color: theme.colors.outline, padding: 16 }}>
            {t.no_channels_permitted || 'No reminder channels (WhatsApp / Email) permitted.'}
          </Text>
        ) : (
          availableChannels.map(option => {
            const checked = channels[option.key];
            return (
              <TouchableOpacity
                key={option.key}
                style={[styles.option, checked && styles.optionChecked]}
                onPress={() => setChannels(prev => ({ ...prev, [option.key]: !prev[option.key] }))}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons
                  name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'}
                  size={22}
                  color={checked ? theme.colors.primary : theme.colors.outline}
                />
                <MaterialCommunityIcons name={option.icon} size={20} color={option.color} />
                <Text style={styles.label}>{option.key === 'email' ? (t.email || 'Email') : 'WhatsApp'}</Text>
              </TouchableOpacity>
            );
          })
        )}
      </View>
    </BottomModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 10, paddingVertical: 10 },
  hint: { fontSize: 13, color: theme.colors.onSurfaceVariant },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: theme.colors.outline, backgroundColor: '#FFFFFF' },
  optionChecked: { borderColor: theme.colors.primary, borderWidth: 2 },
  label: { fontSize: 15, fontWeight: '600', color: theme.colors.onSurface },
});
