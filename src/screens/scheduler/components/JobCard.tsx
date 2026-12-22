import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useSelector } from 'react-redux';
import moment from 'moment';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText as Text } from '@components/AppText';
import POSButton from '@components/POSButton';
import AppSwitch from '@components/AppSwitch';
import { theme } from '@theme';
import { userTheme } from '@store';
import FrequencyBuilder from './FrequencyBuilder';
import { DEFAULT_SCHEDULE, Schedule, buildCron, describeSchedule, parseCron } from '../schedulerHelpers';

export const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  SUCCESS: { bg: '#DEF7EC', text: '#03543F', label: 'Success' },
  FAILED: { bg: '#FDE8E8', text: '#9B1C1C', label: 'Failed' },
  PARTIAL: { bg: '#FEF3C7', text: '#92400E', label: 'Partial' },
  RUNNING: { bg: '#E0F2FE', text: '#0369A1', label: 'Running' },
};

export interface JobCardProps {
  job: any;
  t: any;
  canEdit: boolean;
  canRun: boolean;
  isRunning: boolean;
  onToggleActive: (job: any, is_active: boolean) => Promise<void>;
  onSaveCron: (job: any, cron: string) => Promise<void>;
  onRunNow: (job: any) => Promise<void>;
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  t,
  canEdit,
  canRun,
  isRunning,
  onToggleActive,
  onSaveCron,
  onRunNow,
}) => {
  const selectedTheme = useSelector(userTheme);
  const savedSchedule = parseCron(job.cron_expression);
  const [schedule, setSchedule] = useState<Schedule>(savedSchedule || DEFAULT_SCHEDULE);
  const [editingCustom, setEditingCustom] = useState<boolean>(false);
  const [isSavingCron, setIsSavingCron] = useState<boolean>(false);

  // keep the builder in sync after a save / refresh
  useEffect(() => {
    setSchedule(parseCron(job.cron_expression) || DEFAULT_SCHEDULE);
    setEditingCustom(false);
  }, [job.cron_expression]);

  // A cron that isn't a simple shape (set before this screen existed) shows as text until replaced
  const isCustom = !savedSchedule && !editingCustom;
  const effectiveCron = buildCron(schedule);
  const cronChanged = !isCustom && effectiveCron !== job.cron_expression;

  const statusStyle = STATUS_CONFIG[job.last_status] || {
    bg: '#F1F5F9',
    text: '#64748B',
    label: t.never_run || 'Never run',
  };

  const handleSave = async () => {
    if (!effectiveCron) return;
    setIsSavingCron(true);
    await onSaveCron(job, effectiveCron);
    setIsSavingCron(false);
  };

  return (
    <View style={styles.jobCard}>
      {/* Header */}
      <View style={styles.jobHeader}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.jobTitle}>
            {t[`${job.job_key}_title`] || job.title || job.job_key}
          </Text>
          <Text style={styles.jobDescription}>
            {t[`${job.job_key}_description`] || job.description || ''}
          </Text>
        </View>

        <View style={styles.switchContainer}>
          <Text style={[styles.switchLabel, { color: job.is_active ? '#10B981' : '#64748B' }]}>
            {job.is_active ? (t.active || 'Active') : (t.inactive || 'Inactive')}
          </Text>
          <AppSwitch
            value={Boolean(job.is_active)}
            disabled={!canEdit}
            onValueChange={(val) => onToggleActive(job, val)}
          />
        </View>
      </View>

      {/* Meta Grid */}
      <View style={styles.metaContainer}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>{t.status || 'Status'}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>
              {statusStyle.label}
            </Text>
          </View>
        </View>

        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>{t.last_run || 'Last Run'}</Text>
          <Text style={styles.metaValue} numberOfLines={1}>
            {job.last_run_at ? moment(job.last_run_at).format('DD/MM/YYYY hh:mm A') : (t.never_run || 'Never')}
          </Text>
        </View>

        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>{t.next_run || 'Next Run'}</Text>
          <Text style={styles.metaValue} numberOfLines={1}>
            {(() => {
              if (!job.is_active) return t.inactive || 'Inactive';
              const isFuture = job.next_run_at && moment(job.next_run_at).isAfter(moment());
              return isFuture
                ? moment(job.next_run_at).format('DD/MM/YYYY hh:mm A')
                : (t.pending_worker || 'Pending (worker off)');
            })()}
          </Text>
        </View>
      </View>

      {/* Frequency / Cron Configuration */}
      <View style={styles.cronSection}>
        <Text style={styles.inputLabel}>{t.frequency || 'Frequency'}</Text>
        {isCustom ? (
          <View style={styles.customRow}>
            <Text style={styles.metaValue}>{t.custom_schedule || 'Custom schedule'}</Text>
            {canEdit && (
              <POSButton label={t.change_schedule || 'Change schedule'} variant="outlined" onPress={() => setEditingCustom(true)} />
            )}
          </View>
        ) : (
          <>
            <FrequencyBuilder schedule={schedule} onChange={setSchedule} disabled={!canEdit} t={t} />
            <View style={styles.summaryRow}>
              <MaterialCommunityIcons name="clock-outline" size={16} color={selectedTheme?.primary || theme.colors.primary} />
              <Text style={styles.summaryText}>{describeSchedule(schedule, t)}</Text>
            </View>
          </>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionRow}>
        {canEdit && cronChanged && (
          <POSButton
            label={isSavingCron ? (t.saving || 'Saving...') : (t.save || 'Save')}
            onPress={handleSave}
            disabled={isSavingCron || !effectiveCron}
            variant="contained"
            buttonColor={selectedTheme?.primary || theme.colors.primary}
            textColor="#ffffff"
            style={styles.saveBtn}
          />
        )}
        <POSButton
          label={isRunning ? (t.running || 'Running...') : (t.run_now || 'Run Now')}
          onPress={() => onRunNow(job)}
          disabled={!canRun || isRunning || job.last_status === 'RUNNING'}
          variant="contained"
          buttonColor={selectedTheme?.primary || theme.colors.primary}
          textColor="#ffffff"
          style={styles.runNowBtn}
        />
      </View>
    </View>
  );
};

export default JobCard;

const styles = StyleSheet.create({
  jobCard: {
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
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  jobDescription: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  switchContainer: {
    alignItems: 'flex-end',
  },
  switchLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  metaContainer: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  metaItem: {
    flex: 1,
    alignItems: 'flex-start',
    paddingHorizontal: 4,
  },
  metaLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    marginBottom: 4,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  cronSection: {
    marginBottom: 10,
  },
  inputGroup: {
    width: '100%',
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  summaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
    paddingTop: 12,
  },
  saveBtn: {
    minWidth: 90,
    height: 42,
    justifyContent: 'center',
  },
  runNowBtn: {
    minWidth: 110,
    height: 42,
    justifyContent: 'center',
  },
});
