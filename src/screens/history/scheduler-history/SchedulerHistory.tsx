import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { ROUTES } from '@constants/route-constants';
import {
  getSchedulerHistoryPagination,
  getAllSchedulerJobs,
  schedulerHistory_list_pagi,
  schedulerHistory_list_pagi_loading,
  schedulerHistory_list_pagi_record,
  scheduler_jobs,
} from './SchedulerHistorySlice';
import { DEFAULT_PAGINATION } from '@constants/common-constants';
import moment from 'moment';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }> = {
  SUCCESS: { bg: '#DEF7EC', text: '#03543F', label: 'Success', icon: 'check-circle' },
  FAILED: { bg: '#FDE8E8', text: '#9B1C1C', label: 'Failed', icon: 'alert-circle' },
  PARTIAL: { bg: '#FEF3C7', text: '#92400E', label: 'Partial', icon: 'alert-circle-outline' },
  RUNNING: { bg: '#E0F2FE', text: '#0369A1', label: 'Running', icon: 'progress-clock' },
};

const parseStats = (stats_json: any) => {
  if (!stats_json) return null;
  try {
    return typeof stats_json === 'string' ? JSON.parse(stats_json) : stats_json;
  } catch (e) {
    return null;
  }
};

const formatDuration = (started_at?: string, ended_at?: string) => {
  if (!started_at || !ended_at) return '-';
  const seconds = moment(ended_at).diff(moment(started_at), 'seconds');
  if (seconds < 0) return '-';
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remSeconds = seconds % 60;
  return `${minutes}m ${remSeconds}s`;
};

const SchedulerHistory: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const selectedTheme = useSelector(userTheme);
  const { hasPermission } = usePermission();
  const canManageScheduler = hasPermission(permissionModule.SCHEDULER, permissionActions.VIEW);

  const t = useSelector(currentScreenLangData('scheduler_history')) || {};
  const ts = useSelector(currentScreenLangData('scheduler')) || {};
  const l = useSelector(currentScreenLangData('layout')) || {};
  const c = useSelector(currentScreenLangData('common')) || {};

  const data = useSelector(schedulerHistory_list_pagi) || [];
  const loading = useSelector(schedulerHistory_list_pagi_loading);
  const totalRecords = useSelector(schedulerHistory_list_pagi_record) || 0;
  const jobs = useSelector(scheduler_jobs) || [];

  const [paginationField, setPaginationField] = useState({
    ...DEFAULT_PAGINATION,
    sortColumn: 'started_at',
    orderBy: 'desc',
    searchValue: '',
    job_key: '',
    status: '',
    trigger_type: '',
    dateFrom: '',
    dateTo: '',
  });

  const [filterVisible, setFilterVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedRun, setSelectedRun] = useState<any>(null);

  // Filter state for bottom modal
  const [filterJobKey, setFilterJobKey] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterTrigger, setFilterTrigger] = useState<string>('');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');

  useEffect(() => {
    dispatch(getAllSchedulerJobs());
  }, [dispatch]);

  useEffect(() => {
    dispatch(getSchedulerHistoryPagination(paginationField));
  }, [dispatch, paginationField]);

  const jobOptions = useMemo(() => {
    return jobs.map((job: any) => ({
      label: ts[`${job.job_key}_title`] || job.title || job.job_key,
      value: job.job_key,
    }));
  }, [jobs, ts]);

  const statusOptions = useMemo(() => [
    { label: t.status_success || 'Success', value: 'SUCCESS' },
    { label: t.status_failed || 'Failed', value: 'FAILED' },
    { label: t.status_partial || 'Partial', value: 'PARTIAL' },
    { label: t.status_running || 'Running', value: 'RUNNING' },
  ], [t]);

  const triggerOptions = useMemo(() => [
    { label: t.trigger_scheduled || 'Scheduled', value: 'SCHEDULED' },
    { label: t.trigger_manual || 'Manual', value: 'MANUAL' },
  ], [t]);

  const getJobTitle = (r: any) => {
    return ts[`${r.job_key}_title`] || r.job_title || r.job_key || 'Scheduler Run';
  };

  const columns: GridField[] = [
    {
      field: 'job_key',
      header: t.job || 'Scheduler',
      required: true,
      isTitle: true,
      body: (r) => getJobTitle(r),
    },
    {
      field: 'status',
      header: t.status || 'Status',
      required: true,
      isHeaderRight: true,
      body: (r) => {
        const conf = STATUS_CONFIG[r.status] || { bg: '#F1F5F9', text: '#475569', label: r.status || 'Unknown' };
        return (
          <View style={[styles.statusBadge, { backgroundColor: conf.bg }]}>
            <Text style={[styles.statusBadgeText, { color: conf.text }]}>
              {conf.label}
            </Text>
          </View>
        );
      },
    },
    {
      field: 'started_at',
      header: t.started_at || 'Started At',
      required: true,
      isSubtitle: true,
      body: (r) => {
        const startStr = r.started_at ? moment(r.started_at).format('DD/MM/YYYY hh:mm A') : '-';
        const duration = formatDuration(r.started_at, r.ended_at);
        return `${startStr}  •  ${duration}`;
      },
    },
    {
      field: 'trigger_type',
      header: t.trigger || 'Trigger',
      body: (r) => (r.trigger_type === 'MANUAL' ? (t.trigger_manual || 'Manual') : (t.trigger_scheduled || 'Scheduled')),
    },
    {
      field: 'duration',
      header: t.duration || 'Duration',
      body: (r) => formatDuration(r.started_at, r.ended_at),
    },
    {
      field: 'triggered_by_name',
      header: t.triggered_by || 'Triggered By',
      body: (r) => (r.trigger_type === 'MANUAL' ? (r.triggered_by_name || '-') : (t.system || 'System')),
    },
    {
      field: 'records',
      header: t.records || 'Records',
      body: (r) => {
        const stats = parseStats(r.stats_json);
        if (!stats) return '-';
        const parts: string[] = [];
        if (stats.processed !== undefined) parts.push(`P: ${stats.processed}`);
        if (stats.updated !== undefined) parts.push(`U: ${stats.updated}`);
        if (stats.failed) parts.push(`F: ${stats.failed}`);
        return parts.length > 0 ? parts.join(' | ') : '-';
      },
    },
    {
      field: 'ended_at',
      header: t.ended_at || 'Ended At',
      body: (r) => (r.ended_at ? moment(r.ended_at).format('DD/MM/YYYY hh:mm A') : '-'),
    },
  ];

  const cardActions: CardAction[] = [
    {
      label: t.view_details || 'Details',
      icon: 'eye-outline',
      key: 'view',
      color: theme.colors.primary,
    },
  ];

  const handleAction = (key: string, item: any) => {
    if (key === 'view') {
      setSelectedRun(item);
      setDetailModalVisible(true);
    }
  };

  const handleOpenFilter = () => {
    setFilterJobKey(paginationField.job_key || '');
    setFilterStatus(paginationField.status || '');
    setFilterTrigger(paginationField.trigger_type || '');
    setFilterDateFrom(paginationField.dateFrom || '');
    setFilterDateTo(paginationField.dateTo || '');
    setFilterVisible(true);
  };

  const handleApplyFilter = () => {
    setPaginationField((prev) => ({
      ...prev,
      pageIndex: 1,
      job_key: filterJobKey,
      status: filterStatus,
      trigger_type: filterTrigger,
      dateFrom: filterDateFrom,
      dateTo: filterDateTo,
    }));
    setFilterVisible(false);
  };

  const handleResetFilter = () => {
    setFilterJobKey('');
    setFilterStatus('');
    setFilterTrigger('');
    setFilterDateFrom('');
    setFilterDateTo('');
    setPaginationField({
      ...DEFAULT_PAGINATION,
      sortColumn: 'started_at',
      orderBy: 'desc',
      searchValue: '',
      job_key: '',
      status: '',
      trigger_type: '',
      dateFrom: '',
      dateTo: '',
    });
    setFilterVisible(false);
  };

  const onRefresh = () => {
    dispatch(getSchedulerHistoryPagination(paginationField));
  };

  const isFilterApplied = Boolean(
    paginationField.job_key ||
    paginationField.status ||
    paginationField.trigger_type ||
    paginationField.dateFrom ||
    paginationField.dateTo
  );

  const renderDetailModal = () => {
    if (!selectedRun) return null;
    const stats = parseStats(selectedRun.stats_json);
    const statusConf = STATUS_CONFIG[selectedRun.status] || {
      bg: '#F1F5F9',
      text: '#475569',
      label: selectedRun.status || 'Unknown',
      icon: 'information-outline',
    };

    return (
      <BottomModal
        visible={detailModalVisible}
        onHide={() => setDetailModalVisible(false)}
        title={t.run_details || 'Run Details'}
        showFooter={false}
      >
        <View style={styles.modalContent}>
          {/* Header Card */}
          <View style={styles.detailHeaderCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.detailJobTitle}>{getJobTitle(selectedRun)}</Text>
              <Text style={styles.detailJobKey}>{selectedRun.job_key}</Text>
            </View>
            <View style={[styles.statusBadgeLarge, { backgroundColor: statusConf.bg }]}>
              <MaterialCommunityIcons name={statusConf.icon} size={16} color={statusConf.text} style={{ marginRight: 4 }} />
              <Text style={[styles.statusBadgeLargeText, { color: statusConf.text }]}>
                {statusConf.label}
              </Text>
            </View>
          </View>

          {/* Timeline & Execution Details */}
          <View style={styles.detailSection}>
            <Text style={styles.sectionTitle}>{t.execution_info || 'Execution Information'}</Text>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{t.trigger || 'Trigger'}:</Text>
              <Text style={styles.detailValue}>
                {selectedRun.trigger_type === 'MANUAL' ? (t.trigger_manual || 'Manual') : (t.trigger_scheduled || 'Scheduled')}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{t.triggered_by || 'Triggered By'}:</Text>
              <Text style={styles.detailValue}>
                {selectedRun.trigger_type === 'MANUAL' ? (selectedRun.triggered_by_name || '-') : (t.system || 'System')}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{t.started_at || 'Started At'}:</Text>
              <Text style={styles.detailValue}>
                {selectedRun.started_at ? moment(selectedRun.started_at).format('DD/MM/YYYY hh:mm:ss A') : '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{t.ended_at || 'Ended At'}:</Text>
              <Text style={styles.detailValue}>
                {selectedRun.ended_at ? moment(selectedRun.ended_at).format('DD/MM/YYYY hh:mm:ss A') : '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{t.duration || 'Duration'}:</Text>
              <Text style={[styles.detailValue, { fontWeight: '700', color: theme.colors.primary }]}>
                {formatDuration(selectedRun.started_at, selectedRun.ended_at)}
              </Text>
            </View>
          </View>

          {/* Statistics Grid */}
          {stats && (
            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>{t.records || 'Run Statistics'}</Text>
              <View style={styles.statsGrid}>
                <View style={[styles.statBox, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
                  <Text style={[styles.statValue, { color: '#16A34A' }]}>{stats.processed ?? 0}</Text>
                  <Text style={styles.statLabel}>{t.processed || 'Processed'}</Text>
                </View>

                <View style={[styles.statBox, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
                  <Text style={[styles.statValue, { color: '#2563EB' }]}>{stats.updated ?? stats.inserted ?? 0}</Text>
                  <Text style={styles.statLabel}>{t.updated || 'Updated'}</Text>
                </View>

                {stats.skipped !== undefined && (
                  <View style={[styles.statBox, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
                    <Text style={[styles.statValue, { color: '#D97706' }]}>{stats.skipped ?? 0}</Text>
                    <Text style={styles.statLabel}>{t.skipped || 'Skipped'}</Text>
                  </View>
                )}

                <View style={[styles.statBox, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                  <Text style={[styles.statValue, { color: '#DC2626' }]}>{stats.failed ?? 0}</Text>
                  <Text style={styles.statLabel}>{t.failed || 'Failed'}</Text>
                </View>
              </View>
            </View>
          )}

          {/* Error Message Box (if any) */}
          {Boolean(selectedRun.error_message) && (
            <View style={styles.errorSection}>
              <View style={styles.errorHeader}>
                <MaterialCommunityIcons name="alert-circle-outline" size={18} color="#DC2626" />
                <Text style={styles.errorTitle}>{t.error || 'Error Details'}</Text>
              </View>
              <Text style={styles.errorText}>{selectedRun.error_message}</Text>
            </View>
          )}

          <View style={{ height: 16 }} />
        </View>
      </BottomModal>
    );
  };

  return (
    <PageContainer
      title={t.scheduler_history || l.scheduler_history || 'Scheduler History'}
      rightAction={
        canManageScheduler ? (
          <TouchableOpacity
            style={styles.headerActionBtn}
            onPress={() => router.push(ROUTES.MAIN.SCHEDULER as any)}
            activeOpacity={0.75}
          >
            <MaterialCommunityIcons name="timer-cog-outline" size={22} color={selectedTheme.primary} />
          </TouchableOpacity>
        ) : null
      }
    >
      <CommonDataTable
        gridName="scheduler_history"
        data={data}
        totalRecords={totalRecords}
        loading={loading}
        gridColumns={columns}
        cardActions={cardActions}
        onActionPress={handleAction}
        onRefresh={onRefresh}
        showFilter={true}
        onFilterPress={handleOpenFilter}
        filterActive={isFilterApplied}
        onClearFilter={handleResetFilter}
        onRefreshClick={onRefresh}
        showDateRange={true}
        startDate={paginationField.dateFrom}
        endDate={paginationField.dateTo}
        onDateRangeApply={(start, end) => setPaginationField(prev => ({ ...prev, dateFrom: start, dateTo: end, pageIndex: 1 }))}
        onDateRangeReset={() => setPaginationField(prev => ({ ...prev, dateFrom: '', dateTo: '', pageIndex: 1 }))}
        pagination={{
          pageIndex: paginationField.pageIndex,
          pageSize: paginationField.pageSize,
        }}
        onPageChange={(page) => setPaginationField((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }))}
        emptyMessage={t.no_records_found || 'No scheduler history records found'}
      />

      {/* Filter Modal */}
      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={t.filter || 'Filter Scheduler History'}
        onSubmit={handleApplyFilter}
        onCancel={handleResetFilter}
        submitLabel={c.apply || 'Apply'}
        cancelLabel={c.reset || 'Reset'}
      >
        <View style={styles.filterContainer}>
          <CustomDropdown
            label={t.job || 'Scheduler Job'}
            value={filterJobKey}
            options={jobOptions}
            onChange={(val) => setFilterJobKey(val as string)}
            placeholder={t.select_job || 'Select scheduler'}
            search={true}
          />

          <CustomDropdown
            label={t.status || 'Status'}
            value={filterStatus}
            options={statusOptions}
            onChange={(val) => setFilterStatus(val as string)}
            placeholder={t.select_status || 'Select status'}
          />

          <CustomDropdown
            label={t.trigger || 'Trigger Type'}
            value={filterTrigger}
            options={triggerOptions}
            onChange={(val) => setFilterTrigger(val as string)}
            placeholder={t.select_trigger || 'Select trigger'}
          />

          <View style={{ marginTop: 8 }}>
            <SimpliDateTimePicker
              label={t.date_from || 'Date From'}
              value={filterDateFrom}
              onChange={(val) => setFilterDateFrom(val)}
            />
          </View>

          <View style={{ marginTop: 8 }}>
            <SimpliDateTimePicker
              label={t.date_to || 'Date To'}
              value={filterDateTo}
              onChange={(val) => setFilterDateTo(val)}
            />
          </View>

          <View style={{ height: 12 }} />
        </View>
      </BottomModal>

      {/* Run Detail Modal */}
      {renderDetailModal()}
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statusBadgeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusBadgeLargeText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  filterContainer: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  modalContent: {
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  detailHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  detailJobTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  detailJobKey: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontFamily: 'monospace',
  },
  detailSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F1F5F9',
  },
  detailLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 1,
    marginLeft: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statBox: {
    flex: 1,
    minWidth: '45%',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
    fontWeight: '500',
  },
  errorSection: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginTop: 2,
  },
  errorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
  },
  errorText: {
    fontSize: 12,
    color: '#991B1B',
    lineHeight: 18,
  },
  headerActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
});

export default SchedulerHistory;
