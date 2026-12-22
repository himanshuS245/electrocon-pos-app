import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import { theme } from '@theme';
import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { ROUTES } from '@constants/route-constants';
import Toast from 'react-native-toast-message';
import JobCard, { STATUS_CONFIG } from './components/JobCard';
import PopupSettingsCard, { PopupSettings } from './components/PopupSettingsCard';
import AppSwitch from '@components/AppSwitch';
import { getFrequencyLabel } from './schedulerHelpers';
import {
  getAllSchedulerJobs,
  updateSchedulerJobById,
  runSchedulerJobById,
  scheduler_jobs,
  scheduler_jobs_loading,
  scheduler_running_job_id,
} from './schedulerSlice';

export default function SchedulerScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const selectedTheme = useSelector(userTheme);
  const t = useSelector(currentScreenLangData('scheduler')) || {};
  const jobs = useSelector(scheduler_jobs) || [];
  const jobsLoading = useSelector(scheduler_jobs_loading);
  const runningJobId = useSelector(scheduler_running_job_id);
  const { id } = useLocalSearchParams<{ id?: string }>(); // set → details page of one job
  const selectedJob = id ? jobs.find((j: any) => String(j.scheduler_job_id) === String(id)) : null;
  const { hasPermission } = usePermission();
  const [refreshing, setRefreshing] = useState(false);

  const canEdit = hasPermission(permissionModule.SCHEDULER, permissionActions.EDIT);
  const canRun = hasPermission(permissionModule.SCHEDULER, permissionActions.SUBMIT);
  const canViewHistory =
    hasPermission(permissionModule.SCHEDULER, permissionActions.HISTORY) ||
    hasPermission(permissionModule.SCHEDULER, permissionActions.VIEW);

  const loadJobs = useCallback(async () => {
    await dispatch(getAllSchedulerJobs());
  }, [dispatch]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadJobs();
    setRefreshing(false);
  };

  const handleToggleActive = async (job: any, is_active: boolean) => {
    const result = await dispatch(
      updateSchedulerJobById({
        id: job.scheduler_job_id,
        data: { cron_expression: job.cron_expression, is_active },
      })
    );
    if (updateSchedulerJobById.fulfilled.match(result)) {
      Toast.show({
        type: 'success',
        text1: t.update_success || 'Scheduler updated successfully.',
      });
      loadJobs();
    } else {
      Toast.show({
        type: 'error',
        text1: (result?.payload as string) || 'Failed to update scheduler.',
      });
    }
  };

  const handleSaveCron = async (job: any, cron_expression: string) => {
    const result = await dispatch(
      updateSchedulerJobById({
        id: job.scheduler_job_id,
        data: { cron_expression, is_active: Boolean(job.is_active) },
      })
    );
    if (updateSchedulerJobById.fulfilled.match(result)) {
      Toast.show({
        type: 'success',
        text1: t.update_success || 'Scheduler frequency updated.',
      });
      loadJobs();
    } else {
      Toast.show({
        type: 'error',
        text1: (result?.payload as string) || 'Failed to update scheduler frequency.',
      });
    }
  };

  // FOLLOW_UP_POPUP settings (repeat gap, max per day, active hours); cron and active flag stay as they are
  const handleSaveSettings = async (job: any, settings: PopupSettings) => {
    const result = await dispatch(
      updateSchedulerJobById({
        id: job.scheduler_job_id,
        data: { cron_expression: job.cron_expression, is_active: Boolean(job.is_active), settings },
      })
    );
    if (updateSchedulerJobById.fulfilled.match(result)) {
      Toast.show({ type: 'success', text1: t.settings_saved || 'Popup settings saved.' });
      loadJobs();
    } else {
      Toast.show({ type: 'error', text1: (result?.payload as string) || 'Failed to save popup settings.' });
    }
  };

  const handleRunNow = async (job: any) => {
    const result = await dispatch(runSchedulerJobById(job.scheduler_job_id));
    if (runSchedulerJobById.fulfilled.match(result)) {
      const skipped = (result.payload as any)?.data?.skipped;
      Toast.show({
        type: skipped ? 'info' : 'success',
        text1: (result.payload as any)?.message || (t.run_success || 'Job executed successfully.'),
      });
      loadJobs();
    } else {
      Toast.show({
        type: 'error',
        text1: (result?.payload as string) || 'Failed to run job.',
      });
    }
  };

  const renderRightAction = () => {
    if (!canViewHistory) return null;
    return (
      <TouchableOpacity
        style={styles.headerHistoryBtn}
        onPress={() => router.push(ROUTES.MAIN.SCHEDULER_HISTORY as any)}
        activeOpacity={0.75}
      >
        <MaterialCommunityIcons name="history" size={22} color={selectedTheme.primary} />
      </TouchableOpacity>
    );
  };

  return (
    <PageContainer
      title={selectedJob ? (t[`${selectedJob.job_key}_title`] || selectedJob.title) : (t.scheduler || 'Scheduler')}
      rightAction={renderRightAction()}
    >
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[selectedTheme.primary]}
            tintColor={selectedTheme.primary}
          />
        }
      >
        {/* Loading State */}
        {jobsLoading && (!jobs || jobs.length === 0) ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={selectedTheme.primary || theme.colors.primary} />
            <Text style={styles.loadingText}>{t.loading || 'Loading scheduler jobs...'}</Text>
          </View>
        ) : jobs.length === 0 ? (
          <View style={styles.emptyWrap}>
            <MaterialCommunityIcons name="timer-off-outline" size={56} color="#94A3B8" />
            <Text style={styles.emptyText}>{t.no_jobs || 'No scheduled jobs found.'}</Text>
            <TouchableOpacity style={[styles.reloadBtn, { borderColor: selectedTheme.primary }]} onPress={loadJobs}>
              <MaterialCommunityIcons name="refresh" size={18} color={selectedTheme.primary} />
              <Text style={[styles.reloadBtnText, { color: selectedTheme.primary }]}>Refresh</Text>
            </TouchableOpacity>
          </View>
        ) : id ? (
          // Details: Master → Scheduler → job (frequency, active switch, Run Now)
          selectedJob ? (
            <>
            <JobCard
              job={selectedJob}
              t={t}
              canEdit={canEdit}
              canRun={canRun}
              isRunning={runningJobId === selectedJob.scheduler_job_id}
              onToggleActive={handleToggleActive}
              onSaveCron={handleSaveCron}
              onRunNow={handleRunNow}
            />
            {selectedJob.job_key === 'FOLLOW_UP_POPUP' && (
              <PopupSettingsCard job={selectedJob} t={t} canEdit={canEdit} onSave={handleSaveSettings} />
            )}
            </>
          ) : (
            <Text style={styles.emptyText}>{t.no_jobs || 'No scheduled jobs found.'}</Text>
          )
        ) : (
          // List: Master → Scheduler (tap a job to open it)
          jobs.map((job: any) => {
            const status = STATUS_CONFIG[job.last_status] || { bg: '#F1F5F9', text: '#64748B', label: t.never_run || 'Never run' };
            return (
              <TouchableOpacity
                key={job.scheduler_job_id}
                style={styles.listRow}
                activeOpacity={0.8}
                onPress={() => router.push({ pathname: ROUTES.MAIN.SCHEDULER_DETAILS, params: { id: job.scheduler_job_id } } as any)}
              >
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.listTitle}>{t[`${job.job_key}_title`] || job.title || job.job_key}</Text>
                  <Text style={styles.listSub}>{getFrequencyLabel(job.cron_expression, t)}</Text>
                  <View style={[styles.badge, { backgroundColor: status.bg }]}>
                    <Text style={[styles.badgeText, { color: status.text }]}>{status.label}</Text>
                  </View>
                </View>
                <AppSwitch
                  value={Boolean(job.is_active)}
                  disabled={!canEdit}
                  onValueChange={(val) => handleToggleActive(job, val)}
                />
                <MaterialCommunityIcons name="chevron-right" size={22} color="#94A3B8" />
              </TouchableOpacity>
            );
          })
        )}

        <View style={{ height: 24 }} />
      </ScrollView>
    </PageContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  headerHistoryBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  loadingWrap: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748B',
  },
  emptyWrap: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748B',
  },
  reloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  reloadBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  listSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
