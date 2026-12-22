import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { WebView } from 'react-native-webview';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import { AppDispatch, currentScreenLangData } from '@store';
import {
  emailHistory_list_pagi,
  emailHistory_list_pagi_loading,
  emailHistory_list_pagi_record,
  getEmailHistoryPagination,
} from './EmailHistorySlice';
import { DEFAULT_PAGINATION } from '@constants/common-constants';
import moment from 'moment';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const EmailHistory: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('email_history'));
  const c = useSelector(currentScreenLangData('common'));
  const { hasPermission } = usePermission();

  const data = useSelector(emailHistory_list_pagi) || [];
  const loading = useSelector(emailHistory_list_pagi_loading);
  const totalRecords = useSelector(emailHistory_list_pagi_record) || 0;

  const [paginationField, setPaginationField] = useState({
    ...DEFAULT_PAGINATION,
    sortColumn: 'created_at',
    orderBy: 'desc',
    searchValue: '',
    status: '',
    dateFrom: '',
    dateTo: '',
    email_to: '',
  });

  const [viewVisible, setViewVisible] = useState(false);
  const [viewHtml, setViewHtml] = useState('');
  const [viewSubject, setViewSubject] = useState('');

  useEffect(() => {
    dispatch(getEmailHistoryPagination(paginationField));
  }, [dispatch, paginationField]);

  const columns: GridField[] = [
    { field: 'subject', header: t.subject, required: true, isTitle: true },
    { field: 'email_to', header: t.to, required: true, isSubtitle: true },
    { field: 'status', header: t.status, isHeaderRight: true },
    { field: 'created_name', header: t.created_by },
    {
      field: 'created_at',
      header: t.created_at,
      body: (r) => (r.created_at ? moment(r.created_at).format('DD/MM/YYYY hh:mm A') : '-'),
    },
  ];

  const handleAction = (key: string, rowData: any) => {
    if (key === 'view') {
      const bodyHtml = rowData.body || rowData.message || rowData.email_body || '';
      setViewHtml(bodyHtml);
      setViewSubject(rowData.subject || 'Email Body');
      setViewVisible(true);
    }
  };

  const onRefresh = () => {
    dispatch(getEmailHistoryPagination(paginationField));
  };

  return (
    <PageContainer title={t.email_history}>
      <CommonDataTable
        gridName="email_history"
        data={data}
        totalRecords={totalRecords}
        loading={loading}
        gridColumns={columns}
        onRefresh={onRefresh}
        searchValue={paginationField.searchValue}
        onSearchChange={undefined} // Search bar not needed as per requirement
        showNewButton={false}
        showFilter={false}
        onRefreshClick={onRefresh}
        pagination={{
          pageIndex: paginationField.pageIndex,
          pageSize: paginationField.pageSize,
        }}
        onPageChange={(page) => setPaginationField((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }))}
        cardActions={[
          {
            label: c.view || 'View',
            icon: 'eye-outline',
            key: 'view',
            visible: () => hasPermission(permissionModule.EMAIL_HISTORY, permissionActions.VIEW),
          },
        ]}
        onActionPress={handleAction}
      />

      <BottomModal
        visible={viewVisible}
        onHide={() => setViewVisible(false)}
        title={viewSubject}
        showFooter={false}
      >
        <View style={styles.webViewContainer}>
          {viewHtml ? (
            <WebView
              originWhitelist={['*']}
              source={{ html: viewHtml }}
              style={styles.webView}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              scalesPageToFit={true}
            />
          ) : (
            <View style={styles.emptyState} />
          )}
        </View>
      </BottomModal>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  webViewContainer: {
    height: SCREEN_HEIGHT * 0.6,
    width: '100%',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  emptyState: {
    flex: 1,
  },
});

export default EmailHistory;
