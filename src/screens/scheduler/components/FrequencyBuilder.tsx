import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useSelector } from 'react-redux';
import { AppText as Text } from '@components/AppText';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { userTheme } from '@store';
import {
  FREQUENCY_TYPES, HOUR_INTERVALS, LAST_DAY, MINUTE_INTERVALS, WEEK_DAYS, Schedule, isSkippingDay,
} from '../schedulerHelpers';

// Plain-language schedule picker: Every X minutes / hours, Daily, Weekly, Monthly + time.
// The cron string is generated from it (users never see cron).
interface Props {
  schedule: Schedule;
  onChange: (s: Schedule) => void;
  disabled?: boolean;
  t: any;
}

export default function FrequencyBuilder({ schedule, onChange, disabled, t }: Props) {
  const selectedTheme = useSelector(userTheme);
  const primary = selectedTheme?.primary || '#00457A';
  const set = (changes: Partial<Schedule>) => onChange({ ...schedule, ...changes });

  const typeLabels: Record<string, string> = {
    minutes: t.freq_minutes || 'Every few minutes',
    hours: t.freq_hours || 'Every few hours',
    daily: t.freq_daily || 'Daily',
    weekly: t.freq_weekly || 'Weekly',
    monthly: t.freq_monthly || 'Monthly',
  };
  const withCurrent = (list: number[], v: number) => (list.includes(v) ? list : [...list, v].sort((a, b) => a - b));
  const minuteOptions = withCurrent(MINUTE_INTERVALS, schedule.interval).map(n => ({ value: n, label: `${n} ${t.minutes || 'minutes'}` }));
  const hourOptions = withCurrent(HOUR_INTERVALS, schedule.interval).map(n => ({ value: n, label: n === 1 ? (t.one_hour || '1 hour') : `${n} ${t.hours || 'hours'}` }));
  const dayOfMonthOptions = [
    ...Array.from({ length: 31 }, (_, i) => ({ value: i + 1, label: String(i + 1) })),
    { value: LAST_DAY, label: t.last_day_of_month || 'Last day of month' },
  ];
  const showTime = schedule.type === 'daily' || schedule.type === 'weekly' || schedule.type === 'monthly';
  const timeValue = `${String(schedule.hour).padStart(2, '0')}:${String(schedule.minute).padStart(2, '0')}`;

  // Weekly: toggle a day, always keep at least one
  const toggleDay = (value: number) => {
    const days = schedule.days.includes(value) ? schedule.days.filter(d => d !== value) : [...schedule.days, value];
    if (days.length) set({ days });
  };

  return (
    <View>
      <Text style={styles.label}>{t.repeat || 'Repeat'}</Text>
      <CustomDropdown
        containerStyle={styles.dropdown}
        value={schedule.type}
        options={FREQUENCY_TYPES.map(type => ({ value: type, label: typeLabels[type] }))}
        disabled={disabled}
        onChange={(type: any) => set({ type, interval: type === 'minutes' ? 10 : type === 'hours' ? 1 : schedule.interval })}
      />

      {schedule.type === 'minutes' && (
        <>
          <Text style={styles.label}>{t.every || 'Every'}</Text>
          <CustomDropdown containerStyle={styles.dropdown} value={schedule.interval} options={minuteOptions} disabled={disabled} onChange={(v: any) => set({ interval: v })} />
        </>
      )}

      {schedule.type === 'hours' && (
        <>
          <Text style={styles.label}>{t.every || 'Every'}</Text>
          <CustomDropdown containerStyle={styles.dropdown} value={schedule.interval} options={hourOptions} disabled={disabled} onChange={(v: any) => set({ interval: v })} />
        </>
      )}

      {schedule.type === 'weekly' && (
        <>
          <Text style={styles.label}>{t.on_days || 'On'}</Text>
          <View style={styles.chips}>
            {WEEK_DAYS.map(day => {
              const selected = schedule.days.includes(day.value);
              return (
                <TouchableOpacity
                  key={day.value}
                  disabled={disabled}
                  onPress={() => toggleDay(day.value)}
                  style={[styles.chip, selected && { backgroundColor: primary, borderColor: primary }, disabled && { opacity: 0.6 }]}
                >
                  <Text style={[styles.chipText, selected && { color: '#FFFFFF' }]}>{t[`day_${day.key}`] || day.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}

      {schedule.type === 'monthly' && (
        <>
          <Text style={styles.label}>{t.on_day || 'On day'}</Text>
          <CustomDropdown containerStyle={styles.dropdown} value={schedule.dayOfMonth} options={dayOfMonthOptions} disabled={disabled} onChange={(v: any) => set({ dayOfMonth: v })} />
          {isSkippingDay(schedule.dayOfMonth) && (
            <Text style={styles.hint}>
              {t.skip_month_hint || 'Months without this date are skipped. Choose "Last day of month" to run every month.'}
            </Text>
          )}
        </>
      )}

      {showTime && (
        <SimpliDateTimePicker
          label={t.at_time || 'At'}
          mode="time"
          value={timeValue}
          disabled={disabled}
          onChange={(v: string) => {
            const [h, m] = String(v).split(':').map(Number);
            if (!Number.isNaN(h) && !Number.isNaN(m)) set({ hour: h, minute: m });
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '700', color: '#334155', marginTop: 10, marginBottom: 6 },
  dropdown: { width: '100%', marginVertical: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minWidth: 44, height: 36, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  hint: { fontSize: 12, color: '#B45309', marginTop: 6 },
});
