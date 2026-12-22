import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import { AppDispatch, currentScreenLangData } from '@store';
import {
  getLoginHistoryPagination,
  loginHistory_list_pagi,
  loginHistory_list_pagi_loading,
  loginHistory_list_pagi_record,
} from './LoginHistorySlice';
import { getClientUsersDropdown, users as usersDataSelector } from '../../user/userSlice';
import { DEFAULT_PAGINATION } from '@constants/common-constants';
import moment from 'moment';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import CustomDropdown from '@components/CustomDropdown';

const LoginHistory: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('login_history'));
  const c = useSelector(currentScreenLangData('common'));
  const { hasPermission } = usePermission();

  const data = useSelector(loginHistory_list_pagi) || [];
  const loading = useSelector(loginHistory_list_pagi_loading);
  const totalRecords = useSelector(loginHistory_list_pagi_record) || 0;
  const users = useSelector(usersDataSelector) || [];

  const [paginationField, setPaginationField] = useState({
    ...DEFAULT_PAGINATION,
    sortColumn: 'created_at',
    orderBy: 'desc',
    searchValue: '',
    user_id: 0 as string | number,
    type: '',
    start_date: null as string | null,
    end_date: null as string | null,
    filter_user: "Me"
  });

  const [filterVisible, setFilterVisible] = useState(false);
  const [infoVisible, setInfoVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  useEffect(() => {
    dispatch(getLoginHistoryPagination(paginationField));
  }, [dispatch, paginationField]);

  const getNativeUser = (user_native: any) => {
    if (!user_native) return null;
    try {
      return typeof user_native === "string"
        ? JSON.parse(user_native)
        : user_native;
    } catch (e) {
      return null;
    }
  };

  const columns: GridField[] = [
    { field: 'user_name', header: t.user_name, required: true, isTitle: true },
    {
      field: 'created_at',
      header: t.login_at,
      required: true,
      body: (r) => (r.created_at ? moment(r.created_at).format('DD/MM/YYYY hh:mm A') : '-'),
      isSubtitle: true
    },
    {
      field: 'expire_at',
      header: t.expired_at,
      body: (r) => (r.expire_at ? moment(r.expire_at).format('DD/MM/YYYY hh:mm A') : '-'),
    },
    {
      field: 'browser',
      header: t.browser,
      body: (r) => getNativeUser(r.user_native)?.browser?.name || '-',
    },
    {
      field: 'device',
      header: t.device,
      body: (r) => getNativeUser(r.user_native)?.device?.type || '-',
    },
    {
      field: 'ip',
      header: t.ip,
      body: (r) => getNativeUser(r.user_native)?.network?.ip_address || '-',
      isHeaderRight: true
    },
  ];

  const handleAction = (key: string, rowData: any) => {
    if (key === 'view') {
      setSelectedItem(rowData);
      setInfoVisible(true);
    }
  };

  const onRefresh = () => {
    dispatch(getLoginHistoryPagination(paginationField));
  };

  const openFilter = () => {
    dispatch(getClientUsersDropdown());
    setFilterVisible(true);
  };

  const handleClearFilter = () => {
    setPaginationField({
      ...DEFAULT_PAGINATION,
      sortColumn: 'created_at',
      orderBy: 'desc',
      searchValue: '',
      user_id: 0,
      type: '',
      start_date: paginationField.start_date,
      end_date: paginationField.end_date,
      filter_user: "Me"
    });
  };

  const userOptions = useMemo(() => {
    return users.map((u: any) => ({
      label: `${u.user_name} - ${u.phone_no}`,
      value: u.user_id
    }));
  }, [users]);

  const renderNativeInfoSection = (title: string, data: any) => {
    if (!data || typeof data !== 'object') return null;
    const entries = Object.entries(data).filter(([_, v]) => v !== null && v !== undefined && typeof v !== 'object');
    if (entries.length === 0) return null;

    return (
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {entries.map(([key, value]) => (
          <View key={key} style={styles.infoRow}>
            <Text style={styles.infoLabel}>{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}:</Text>
            <Text style={styles.infoValue}>{String(value)}</Text>
          </View>
        ))}
      </View>
    );
  };

  const nativeData = useMemo(() => getNativeUser(selectedItem?.user_native), [selectedItem]);

  return (
    <PageContainer title={t.login_history}>
      <CommonDataTable
        gridName="login_history"
        data={data}
        totalRecords={totalRecords}
        loading={loading}
        gridColumns={columns}
        onRefresh={onRefresh}
        onSearchChange={undefined}
        showNewButton={false}
        showFilter={true}
        onFilterPress={openFilter}
        filterActive={paginationField.user_id !== 0 && paginationField.user_id !== ""}
        onClearFilter={handleClearFilter}
        onRefreshClick={onRefresh}
        showDateRange={true}
        startDate={paginationField.start_date}
        endDate={paginationField.end_date}
        onDateRangeApply={(start, end) => setPaginationField(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
        onDateRangeReset={() => setPaginationField(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
        pagination={{
          pageIndex: paginationField.pageIndex,
          pageSize: paginationField.pageSize,
        }}
        onPageChange={(page) => setPaginationField((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }))}
        cardActions={[
          {
            label: c.view || 'View',
            icon: 'information-outline',
            key: 'view',
          },
        ]}
        onActionPress={handleAction}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c.filter}
        onSubmit={() => setFilterVisible(false)}
      >
        <CustomDropdown
          label={t.user_name}
          placeholder={t.select_user}
          options={userOptions}
          value={paginationField.user_id}
          onSelect={(val) => setPaginationField(prev => ({ ...prev, user_id: val as string, pageIndex: 1 }))}
        />
      </BottomModal>

      <BottomModal
        visible={infoVisible}
        onHide={() => setInfoVisible(false)}
        title="User Native Information"
        showFooter={false}
      >
        {nativeData ? (
          <View style={styles.infoContainer}>
            {renderNativeInfoSection('Network Information', nativeData.network)}
            {renderNativeInfoSection('Browser Information', nativeData.browser)}
            {renderNativeInfoSection('Operating System', nativeData.os)}
            {renderNativeInfoSection('Device Information', nativeData.device)}
            {renderNativeInfoSection('Hardware Information', nativeData.hardware)}
            {renderNativeInfoSection('Locale Information', nativeData.locale)}
            {renderNativeInfoSection('Session Information', nativeData.session)}
          </View>
        ) : (
          <Text style={styles.noDataText}>No native information available</Text>
        )}
      </BottomModal>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  infoContainer: {
    paddingBottom: 20,
  },
  infoSection: {
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.primary,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  infoLabel: {
    width: 140,
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  infoValue: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.onSurface,
  },
  noDataText: {
    textAlign: 'center',
    color: '#9CA3AF',
    marginTop: 20,
  },
});

export default LoginHistory;
