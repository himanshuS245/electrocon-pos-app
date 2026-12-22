import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import { AppText as Text } from '@components/AppText';
import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import {
  GetReportHistoryPagination,
  GetRtStatus,
  UpdateReport,
  DeleteReport,
  report_history_list_pagi,
  report_history_list_pagi_loading,
  report_history_list_pagi_record,
  rt_status_list,
} from './ReportHistorySlice';
import ReportSidebar from './ReportSidebar';
import ReportActivity from './activity/ReportActivity';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import usePermission from '@/src/hooks/use-permission';
import { theme } from '@theme';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import moment from 'moment';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import DataTableImage from '@/src/components/DataTableImage';

// ─── Status colour helper ─────────────────────────────────────────────────────

const getStatusStyle = (severity: string | number) => {
  const s = String(severity);
  switch (s) {
    case '1': return { bg: '#D1FAE5', text: '#065F46' };  // Open — green
    case '2': return { bg: '#DBEAFE', text: '#1E40AF' };  // In Process — blue
    case '3': return { bg: '#FEF3C7', text: '#92400E' };  // Testing — amber
    case '4': return { bg: '#FEE2E2', text: '#991B1B' };  // Reopen — red
    case '10': return { bg: '#F3F4F6', text: '#374151' }; // Closed — grey
    default: return { bg: '#F3F4F6', text: '#374151' };
  }
};

// ─── Component ────────────────────────────────────────────────────────────────

const ReportHistory: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const t = useSelector(currentScreenLangData('report_history'));
  const { hasPermission } = usePermission();
  const selectedTheme = useSelector(userTheme);

  const data = useSelector(report_history_list_pagi) || [];
  const loading = useSelector(report_history_list_pagi_loading);
  const totalRecords = useSelector(report_history_list_pagi_record) || 0;
  const rtStatusData = useSelector(rt_status_list) || [];

  const isFirstLoad = useRef(true);

  const [paginationField, setPaginationField] = useState({
    ...DEFAULT_PAGINATION,
    sortColumn: 'created_on',
    orderBy: 'desc',
    searchValue: '',
    rt_status_id: null as number | null,
  });

  const [statusOptions, setStatusOptions] = useState<{ id: number | null; label: string; color?: string }[]>([]);
  const [activeStatusId, setActiveStatusId] = useState<number | null | string>('all');

  // Sidebar (create ticket)
  const [sidebarVisible, setSidebarVisible] = useState(false);

  // Activity modal
  const [activityVisible, setActivityVisible] = useState(false);
  const [activityTicketId, setActivityTicketId] = useState<number | null>(null);

  // Status change inline modal
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [statusModalRow, setStatusModalRow] = useState<any>(null);
  const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();

  // ─── Fetch statuses ──────────────────────────────────────────────────────

  const fetchStatuses = async () => {
    const res = await dispatch(GetRtStatus());
    if (GetRtStatus.fulfilled.match(res)) {
      const list: any[] = res.payload?.data || [];
      const tabs = [
        { id: 'all', name: t?.all || 'All' },
        ...list.map((s: any) => ({ id: s.rt_status_id, name: s.status_name })),
      ];
      setStatusOptions(tabs);
    }
  };

  useEffect(() => { fetchStatuses(); }, [dispatch]);

  // ─── Fetch list ──────────────────────────────────────────────────────────

  useEffect(() => {
    if (paginationField.searchValue !== '') {
      const delay = setTimeout(() => dispatch(GetReportHistoryPagination(paginationField)), 400);
      return () => clearTimeout(delay);
    }
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      dispatch(GetReportHistoryPagination(paginationField));
      return;
    }
    dispatch(GetReportHistoryPagination(paginationField));
  }, [dispatch, paginationField]);

  // ─── Status filter ───────────────────────────────────────────────────────

  const handleStatusChange = (id: string | number) => {
    const statusId = id === 'all' ? null : (id as number);
    setActiveStatusId(id);
    setPaginationField(prev => ({ ...prev, rt_status_id: statusId, pageIndex: 1, first: 0 }));
  };

  // ─── Status change on row ────────────────────────────────────────────────

  const statusDropdownOptions = useMemo(
    () => (rtStatusData || []).map((t: any) => ({
      id: t.rt_status_id,
      label: t.status_name,
      config: t.config
    })),
    [rtStatusData]
  );

  const handleStatusUpdate = async (row: any, newStatusId: number) => {
    setStatusModalVisible(false);
    const res = await dispatch(UpdateReport({ ticket_id: row.ticket_id, rt_status_id: newStatusId }));
    if (UpdateReport.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: t?.report_updated || 'Status updated successfully' });
      dispatch(GetReportHistoryPagination(paginationField));
    } else {
      Toast.show({ type: 'error', text1: (res.payload as string) || 'Failed to update status' });
    }
  };

  // ─── Delete ──────────────────────────────────────────────────────────────

  const handleDelete = async (row: any) => {
    const res = await dispatch(DeleteReport(row.ticket_id));
    if (DeleteReport.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'Ticket deleted successfully' });
      dispatch(GetReportHistoryPagination(paginationField));
    } else {
      Toast.show({ type: 'error', text1: (res.payload as string) || 'Failed to delete ticket' });
    }
  };

  // ─── Refresh / clear filters ─────────────────────────────────────────────

  const handleRefresh = () => {
    setActiveStatusId('all');
    setPaginationField({
      ...DEFAULT_PAGINATION,
      sortColumn: 'created_on',
      orderBy: 'desc',
      searchValue: '',
      rt_status_id: null,
    });
  };

  // ─── Columns ─────────────────────────────────────────────────────────────

  const columns: GridField[] = [
    {
      field: 'image',
      header: t?.image || 'Image',
      isImage: true,
      body: (r: any) => (
        <DataTableImage
          images={r.uploads || []}
          onPress={() => handleImageClick(r.uploads || [])}
        />
      ),
    },
    {
      field: 'tkt_number',
      header: t?.tkt_number || 'Ticket Number',
      required: true,
      isTitle: true,
    },
    {
      field: 'module_name',
      header: t?.module_name || 'Module Name',
      required: true,
      isSubtitle: true,
    },
    {
      field: 'status_name',
      header: t?.status || 'Status',
      isHeaderRight: true,
      body: (r: any) => {
        const colors = getStatusStyle(r?.config?.severity || '1');
        const canEdit = r?.config?.edit && hasPermission(permissionModule.SUPPORT_TICKET, permissionActions.EDIT);
        return (
          <TouchableOpacity
            onPress={() => {
              if (canEdit) {
                setStatusModalRow(r);
                setStatusModalVisible(true);
              }
            }}
            activeOpacity={canEdit ? 0.7 : 1}
            style={[styles.statusBadge, { backgroundColor: colors.bg }]}
          >
            <Text style={[styles.statusText, { color: colors.text }]}>
              {r?.status_name || '—'}
            </Text>
            {canEdit && (
              <MaterialCommunityIcons name="chevron-down" size={13} color={colors.text} style={{ marginLeft: 2 }} />
            )}
          </TouchableOpacity>
        );
      },
    },
    {
      field: 'issue_description',
      header: t?.report_description || 'Ticket Description',
      body: (r: any) => (
        <Text numberOfLines={2} style={{ fontSize: 13, color: theme.colors.onSurface }}>
          {r?.issue_description || '—'}
        </Text>
      ),
    },
    {
      field: 'page_url',
      header: t?.page_url || 'Page URL',
      body: (r: any) => (
        <TouchableOpacity
          onPress={() => {
            const url = r?.page_url;
            if (!url) return;
            // Mobile route (e.g. /masters/users) → navigate in-app
            if (url.startsWith('/')) {
              try { router.push(url as any); } catch {}
            } else {
              // Full URL → open browser
              Linking.openURL(url).catch(() => {});
            }
          }}
          activeOpacity={0.7}
        >
          <Text numberOfLines={1} style={{ fontSize: 12, color: '#3B82F6', textDecorationLine: 'underline' }}>
            {r?.page_url || '—'}
          </Text>
        </TouchableOpacity>
      ),
    },
    {
      field: 'created_name',
      header: t?.created_by || 'Created By',
    },
    {
      field: 'created_on',
      header: t?.created_at || 'Created On',
      body: (r: any) => (
        <Text style={{ fontSize: 12 }}>
          {r?.created_on ? moment(r.created_on).format('DD/MM/YYYY hh:mm A') : '—'}
        </Text>
      ),
    },
  ];

  // ─── Card actions ─────────────────────────────────────────────────────────

  const cardActions = [
    {
      label: t?.activity || 'Activity',
      icon: 'timeline-text-outline' as const,
      key: 'activity',
      visible: (row: any) => !!(row?.config?.activity),
    },
    {
      label: t?.delete || 'Delete',
      icon: 'trash-can-outline' as const,
      key: 'delete',
      color: theme.colors.error,
      visible: (row: any) => !!(row?.config?.delete) && hasPermission(permissionModule.SUPPORT_TICKET, permissionActions.DELETE),
    },
  ];

  const handleAction = (key: string, row: any) => {
    if (key === 'activity') {
      setActivityTicketId(row.ticket_id);
      setActivityVisible(true);
    }
    if (key === 'delete') {
      handleDelete(row);
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <PageContainer title={t?.report_history || 'Ticket History'}>
      <CommonDataTable
        gridName={GRID_NAMES.REPORT_HISTORY}
        data={data}
        totalRecords={totalRecords}
        loading={loading}
        gridColumns={columns}
        showRefresh
        onRefreshClick={handleRefresh}
        onRefresh={handleRefresh}
        searchValue={paginationField.searchValue}
        onSearchChange={(val) =>
          setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1, first: 0 }))
        }
        showNewButton={hasPermission(permissionModule.SUPPORT_TICKET, permissionActions.ADD)}
        newButtonLabel={t?.file_report || 'Generate a Ticket'}
        onNewPress={() => setSidebarVisible(true)}
        showFilter={false}
        statusOptions={statusOptions}
        activeStatusId={activeStatusId}
        onStatusChange={handleStatusChange}
        pagination={{
          pageIndex: paginationField.pageIndex,
          pageSize: paginationField.pageSize,
        }}
        onPageChange={(page) =>
          setPaginationField(prev => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }))
        }
        cardActions={cardActions}
        onActionPress={handleAction}
      />

      {/* Create Ticket Sidebar */}
      <ReportSidebar
        visible={sidebarVisible}
        autoFill={false}
        onHide={(isSuccess) => {
          setSidebarVisible(false);
          if (isSuccess) dispatch(GetReportHistoryPagination(paginationField));
        }}
      />

      {/* Activity Modal */}
      {activityVisible && (
        <ReportActivity
          visible={activityVisible}
          onClose={() => { setActivityVisible(false); setActivityTicketId(null); }}
          ticketId={activityTicketId}
        />
      )}

      {/* Status Change Modal */}
      <BottomModal
        visible={statusModalVisible}
        onHide={() => setStatusModalVisible(false)}
        title={t?.change_status || 'Change Status'}
        showFooter={false}
      >
        <View style={styles.statusList}>
          {statusDropdownOptions
            .filter((s: any) => s.id !== statusModalRow?.rt_status_id)
            .map((s: any) => {
              const colors = getStatusStyle(s?.config?.severity || '1');
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.statusOption, { borderColor: colors.bg }]}
                  activeOpacity={0.75}
                  onPress={() => handleStatusUpdate(statusModalRow, s.id)}
                >
                  <View style={[styles.statusOptionDot, { backgroundColor: colors.text }]} />
                  <Text style={[styles.statusOptionText, { color: colors.text }]}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
        </View>
      </BottomModal>

      <ImagePreviewModal
        visible={imagePreview.visible}
        images={imagePreview.images}
        currentIndex={imagePreview.index}
        onClose={closeImagePreview}
      />
    </PageContainer>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusList: {
    paddingVertical: 8,
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  statusOptionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  statusOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default ReportHistory;
