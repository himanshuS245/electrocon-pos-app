import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useSelector } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText as Text } from '@components/AppText';
import POSButton from '@components/POSButton';
import InputNumber from '@components/InputNumber';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { theme } from '@theme';
import { userTheme } from '@store';

export interface PopupSettings {
  repeat_minutes: number | null;
  max_per_day: number | null;
  start_time: string;
  end_time: string;
}

const POPUP_DEFAULTS: PopupSettings = { repeat_minutes: 40, max_per_day: 5, start_time: '09:00', end_time: '19:00' };
// a far-future date turns off the picker's 'time cannot be in the past' rule (these are daily hours, not a moment)
const ANY_DAY = '2999-12-31';
const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

interface Props {
  job: any;
  t: any;
  canEdit: boolean;
  onSave: (job: any, settings: PopupSettings) => Promise<void>;
}

/**
 * FOLLOW_UP_POPUP only: how often a due follow-up repeats, how many times a day, and in which hours.
 * Same rules as the web scheduler details screen; the backend validates the same way.
 */
export default function PopupSettingsCard({ job, t, canEdit, onSave }: Props) {
  const selectedTheme = useSelector(userTheme);
  const primary = selectedTheme?.primary || theme.colors.primary;
  const raw = job.settings_json;
  const saved: PopupSettings = { ...POPUP_DEFAULTS, ...(typeof raw === 'string' ? JSON.parse(raw) : raw) };
  const [settings, setSettings] = useState<PopupSettings>(saved);
  const [isSaving, setIsSaving] = useState(false);

  // keep the form in sync after a save / refresh
  useEffect(() => {
    setSettings(saved);
  }, [JSON.stringify(raw)]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (changes: Partial<PopupSettings>) => setSettings(prev => ({ ...prev, ...changes }));
  const toInt = (v: string) => (v === '' ? null : parseInt(v, 10));

  const changed = JSON.stringify(settings) !== JSON.stringify(saved);
  // first popup at the window start, then one every repeat_minutes until the window ends
  const windowMinutes = toMinutes(settings.end_time) - toMinutes(settings.start_time);
  const maxPossible = windowMinutes > 0 && settings.repeat_minutes ? Math.floor(windowMinutes / settings.repeat_minutes) + 1 : 0;
  const error =
    !settings.repeat_minutes || settings.repeat_minutes > 1440 ? (t.repeat_required || 'Enter repeat every (minutes).')
    : !settings.max_per_day || settings.max_per_day > 100 ? (t.max_required || 'Enter max popups per day.')
    : windowMinutes <= 0 ? (t.active_hours_error || 'Active from must be before Active to.')
    : settings.max_per_day > maxPossible
      ? (t.popup_fit_error || 'Only {max} popup(s) fit between {start} and {end} at every {repeat} minutes. Lower max popups per day or the repeat gap, or widen active hours.')
        .replace('{max}', String(maxPossible)).replace('{start}', settings.start_time).replace('{end}', settings.end_time).replace('{repeat}', String(settings.repeat_minutes))
      : null;

  const handleSave = async () => {
    setIsSaving(true);
    await onSave(job, settings);
    setIsSaving(false);
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: `${primary}15` }]}>
          <MaterialCommunityIcons name="bell-cog-outline" size={20} color={primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t.popup_settings || 'Popup Settings'}</Text>
          <Text style={styles.hint}>
            {t.popup_settings_hint || 'A due follow-up pops up for its owner and assigned users, then repeats until marked Done.'}
          </Text>
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.col}>
          <InputNumber
            label={t.repeat_every || 'Repeat every (minutes)'}
            value={settings.repeat_minutes ?? ''}
            allowDecimal={false}
            disabled={!canEdit}
            dense
            onChangeText={v => set({ repeat_minutes: toInt(v) })}
          />
        </View>
        <View style={styles.col}>
          <InputNumber
            label={t.max_per_day || 'Max popups per day'}
            value={settings.max_per_day ?? ''}
            allowDecimal={false}
            disabled={!canEdit}
            dense
            onChangeText={v => set({ max_per_day: toInt(v) })}
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.col}>
          <SimpliDateTimePicker
            label={t.active_from || 'Active from'}
            mode="time"
            selectedDate={ANY_DAY}
            value={settings.start_time}
            disabled={!canEdit}
            onChange={(v: string) => v && set({ start_time: v })}
          />
        </View>
        <View style={styles.col}>
          <SimpliDateTimePicker
            label={t.active_to || 'Active to'}
            mode="time"
            selectedDate={ANY_DAY}
            value={settings.end_time}
            disabled={!canEdit}
            onChange={(v: string) => v && set({ end_time: v })}
          />
        </View>
      </View>

      {error ? (
        <View style={[styles.note, styles.noteError]}>
          <MaterialCommunityIcons name="alert-circle-outline" size={16} color="#B91C1C" />
          <Text style={[styles.noteText, { color: '#B91C1C' }]}>{error}</Text>
        </View>
      ) : (
        <View style={styles.note}>
          <MaterialCommunityIcons name="information-outline" size={16} color="#475569" />
          <Text style={styles.noteText}>
            {(t.popup_fit_hint || 'Up to {max} popup(s) fit in these hours.').replace('{max}', String(maxPossible))}
          </Text>
        </View>
      )}

      {canEdit && changed && (
        <View style={styles.actionRow}>
          <POSButton
            label={t.cancel || 'Cancel'}
            variant="outlined"
            onPress={() => setSettings(saved)}
            disabled={isSaving}
            style={styles.btn}
          />
          <POSButton
            label={isSaving ? (t.saving || 'Saving...') : (t.save || 'Save')}
            variant="contained"
            buttonColor={primary}
            textColor="#ffffff"
            onPress={handleSave}
            disabled={isSaving || !!error}
            style={styles.btn}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 14 },
  iconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: '#1E293B', marginBottom: 2 },
  hint: { fontSize: 13, color: '#64748B', lineHeight: 18 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  col: { flex: 1 },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  noteError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  noteText: { flex: 1, fontSize: 12, fontWeight: '600', color: '#475569', lineHeight: 17 },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
    paddingTop: 12,
  },
  btn: { minWidth: 90, height: 42, justifyContent: 'center' },
});
