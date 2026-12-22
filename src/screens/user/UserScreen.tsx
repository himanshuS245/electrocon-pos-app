import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, Modal, ScrollView } from 'react-native';
import AppSwitch from '@components/AppSwitch';
import usePermission from '@/src/hooks/use-permission';
import { permissionModule, permissionActions } from '@/src/constants/permission-constants';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  AppDispatch,
  currentScreenLangData,
  userTheme,
  setGlobalLoading,
  fetchUserSessionsAsync,
  logoutSessionsAsync,
  updateUserLoginLimitsAsync,
} from '@store';
import {
  getClientUsers,
  getClientUser,
  createClientUser,
  updateClientUser,
  deleteClientUser,
  activeUser,
  lockUser,
  users,
  users_loading,
  users_record,
  getClientUsersDropdown,
  updateUserStatusLocally,
  updateUserLockStatusLocally,
} from './userSlice';
import CommonDataTable, { CardAction } from '@components/CommonDataTable';
import { ROUTES } from '@constants/route-constants';
import { Utils } from '@constants/utils';
import { activeOptions, DEFAULT_PAGINATION, lockOptions } from '@constants/common-constants';
import BottomModal from '@components/BottomModal';
import SegmentedControl from '@components/SegmentedControl';
import { TextInput, Button, Surface, IconButton } from 'react-native-paper';
import CustomDropdown from '@components/CustomDropdown';
import ConfirmDialog from '@components/ConfirmDialog';
import { theme as globalTheme } from '@theme';
import PageContainer from '@components/PageContainer';
import userService from './userService';
import ActiveSessionsList from '@components/ActiveSessionsList';

import Toast from 'react-native-toast-message';
import { TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const UserScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const t = useSelector(currentScreenLangData('users'));
  const c = useSelector(currentScreenLangData('common'));
  const { hasPermission } = usePermission();
  const selectedTheme = useSelector(userTheme);
  const data = useSelector(users);
  const isLoading = useSelector(users_loading);
  const totalRecords = useSelector(users_record);
  const currentUser = useSelector((state: any) => state.auth.user);

  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    role_id: null,
    is_lock: '2',
  });
  const [filterVisible, setFilterVisible] = useState(false);
  const [tempFilters, setTempFilters] = useState({
    searchValue: '',
    role_id: null,
    is_active: '2',
    is_lock: '2',
  });
  const [confirmDialog, setConfirmDialog] = useState<{
    visible: boolean;
    type: 'delete' | 'status' | 'lock';
    data: any;
  }>({ visible: false, type: 'delete', data: null });
  const [roles, setRoles] = useState<any[]>([]);
  const [permissionTemplates, setPermissionTemplates] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);

  // Admin User Sessions state
  const [sessionModalVisible, setSessionModalVisible] = useState(false);
  const [selectedUserForSessions, setSelectedUserForSessions] = useState<any>(null);
  const [userSessionData, setUserSessionData] = useState<any>(null);
  const [sessionSaveLoading, setSessionSaveLoading] = useState(false);
  const [sessionLogoutLoading, setSessionLogoutLoading] = useState(false);
  const [maxWebCount, setMaxWebCount] = useState<string>('2');
  const [maxAppCount, setMaxAppCount] = useState<string>('2');

  const loadData = useCallback(async () => {
    dispatch(setGlobalLoading(true));
    await dispatch(getClientUsers(pagination));
    dispatch(setGlobalLoading(false));
  }, [dispatch, pagination]);

  const loadMeta = useCallback(async () => {
    try {
      const [rolesResponse, permissionTemplateResponse, storesResponse] = await Promise.all([
        userService.getRoles(),
        userService.getPermissionTemplates(),
        userService.getStores(),
      ]);

      setRoles(rolesResponse?.data || rolesResponse || []);
      setPermissionTemplates(permissionTemplateResponse?.data || permissionTemplateResponse || []);
      setStores(storesResponse?.data || storesResponse || []);
    } catch (error) {
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
      loadMeta();
    }, [loadData, loadMeta])
  );

  const handleOpenSessions = async (rowData: any) => {
    setSelectedUserForSessions(rowData);
    setUserSessionData(null);
    const initialWeb = rowData?.max_web_login_count && Number(rowData.max_web_login_count) > 0 ? String(rowData.max_web_login_count) : '2';
    const initialApp = rowData?.max_app_login_count && Number(rowData.max_app_login_count) > 0 ? String(rowData.max_app_login_count) : '2';
    setMaxWebCount(initialWeb);
    setMaxAppCount(initialApp);
    setSessionModalVisible(true);

    const res = await dispatch(fetchUserSessionsAsync(rowData.user_id));
    if (fetchUserSessionsAsync.fulfilled.match(res)) {
      const data = res.payload;
      setUserSessionData(data);
      if (data) {
        const fetchedWeb = data.max_web_login_count && Number(data.max_web_login_count) > 0 ? String(data.max_web_login_count) : initialWeb;
        const fetchedApp = data.max_app_login_count && Number(data.max_app_login_count) > 0 ? String(data.max_app_login_count) : initialApp;
        setMaxWebCount(fetchedWeb);
        setMaxAppCount(fetchedApp);
      }
    } else {
      Toast.show({ type: 'error', text1: 'Failed to load sessions' });
    }
  };

  const handleSaveSessionLimits = async () => {
    if (!selectedUserForSessions) return;
    const webLimit = parseInt(String(maxWebCount).trim(), 10);
    const appLimit = parseInt(String(maxAppCount).trim(), 10);

    if (isNaN(webLimit) || webLimit < 1 || isNaN(appLimit) || appLimit < 1) {
      Toast.show({ type: 'error', text1: 'Validation Error', text2: 'Login limits must be positive numbers' });
      return;
    }

    setSessionSaveLoading(true);
    const res = await dispatch(updateUserLoginLimitsAsync({
      user_id: selectedUserForSessions.user_id,
      max_web_login_count: webLimit,
      max_app_login_count: appLimit,
    }));

    if (updateUserLoginLimitsAsync.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'Login limits updated successfully' });
      loadData();
      setSessionModalVisible(false);
    } else {
      Toast.show({ type: 'error', text1: 'Failed to update login limits' });
    }
    setSessionSaveLoading(false);
  };

  const handleAdminSessionLogout = async (accesstoken_id: string) => {
    setSessionLogoutLoading(true);
    const res = await dispatch(logoutSessionsAsync([accesstoken_id]));
    if (logoutSessionsAsync.fulfilled.match(res)) {
      setUserSessionData((prev: any) => ({
        ...prev,
        sessions: prev?.sessions?.filter((s: any) => s.accesstoken_id !== accesstoken_id),
      }));
      Toast.show({ type: 'success', text1: 'Session logged out' });
    } else {
      Toast.show({ type: 'error', text1: 'Failed to logout session' });
    }
    setSessionLogoutLoading(false);
  };

  const handleCardAction = async (key: string, item: any) => {
    if (key === 'edit') {
      router.push({
        pathname: ROUTES.MAIN.USER_FORM,
        params: { id: item.user_id }
      } as any);
    } else if (key === 'delete') {
      executeDelete(item);
    } else if (key === 'lock') {
      setConfirmDialog({ visible: true, type: item.is_lock === 1 ? 'lock' : 'lock', data: item });
    } else if (key === 'status') {
      setConfirmDialog({ visible: true, type: 'status', data: item });
    } else if (key === 'sessions') {
      handleOpenSessions(item);
    }
  };

  const executeDelete = async (item: any) => {
    const res = await dispatch(deleteClientUser(item.user_id));
    if (deleteClientUser.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'User deleted successfully' });
    } else {
      const errorMsg = (res.payload as any)?.message || String(res.payload || 'Unable to delete user');
      Toast.show({ type: 'error', text1: errorMsg });
    }
    loadData();
  };

  const executeToggleActive = async () => {
    const item = confirmDialog.data;
    const newStatus = item.is_active === 1 ? 0 : 1;
    const res = await dispatch(activeUser({ user_id: item.user_id, is_active: newStatus }));
    if (activeUser.fulfilled.match(res)) {
      dispatch(updateUserStatusLocally({ user_id: item.user_id, is_active: newStatus }));
      Toast.show({ type: 'success', text1: newStatus === 1 ? 'User activated successfully' : 'User deactivated successfully' });
    } else {
      const errorMsg = (res.payload as any)?.message || String(res.payload || 'Unable to update user status');
      Toast.show({ type: 'error', text1: errorMsg });
    }
    setConfirmDialog({ visible: false, type: 'status', data: null });
  };

  const executeToggleLock = async () => {
    const item = confirmDialog.data;
    const newLock = item.is_lock === 1 ? 0 : 1;
    const res = await dispatch(lockUser({ user_id: item.user_id, is_lock: newLock }));
    if (lockUser.fulfilled.match(res)) {
      dispatch(updateUserLockStatusLocally({ user_id: item.user_id, is_lock: newLock }));
      Toast.show({ type: 'success', text1: newLock === 1 ? 'User locked successfully' : 'User unlocked successfully' });
    } else {
      const errorMsg = (res.payload as any)?.message || String(res.payload || 'Unable to update lock status');
      Toast.show({ type: 'error', text1: errorMsg });
    }
    setConfirmDialog({ visible: false, type: 'lock', data: null });
  };

  const applyFilters = () => {
    setPagination((prev) => ({
      ...DEFAULT_PAGINATION,
      ...tempFilters,
      pageIndex: 1,
      first: 0,
    }));
    setFilterVisible(false);
  };

  const clearFilters = () => {
    const reset = { searchValue: '', role_id: null, is_active: '2', is_lock: '2' };
    setTempFilters(reset);
    setPagination({
      ...DEFAULT_PAGINATION,
      role_id: null,
      is_lock: '2',
    });
    setFilterVisible(false);
  };



  const columns = [
    { field: 'user_name', header: t.username, isTitle: true, required: true },
    { field: 'first_name', header: t.first_name },
    { field: 'last_name', header: t.last_name, required: true },
    { field: 'email', header: t.email },
    { field: 'phone_no', header: t.number },
    { field: 'role_name', header: t.role },
    { field: 'template_name', header: t.template_name },
    { field: 'quick_pin', header: t.quick_pin || 'Quick PIN' },
    {
      field: 'is_salesperson',
      header: t.is_salesperson || 'Is Sales Person',
      body: (item: any) => (
        <Text style={{ fontWeight: '600', color: item.is_salesperson === 1 ? '#16A34A' : '#64748B' }}>
          {item.is_salesperson === 1 ? (c.yes || 'Yes') : (c.no || 'No')}
        </Text>
      ),
    },
    {
      field: 'is_active',
      header: t.active,
      isHeaderRight: true,
      body: (item: any) => (
        currentUser?.user_id !== item.user_id ? (
          <AppSwitch
            value={item.is_active === 1}
            onValueChange={() => {
              setConfirmDialog({ visible: true, type: 'status', data: item });
            }}
            disabled={!hasPermission(permissionModule.USERS, permissionActions.ACTIVE)}
          />
        ) : null
      ),
    },
    {
      field: 'is_lock',
      header: t.lock,
      // isHeaderRight: true,
      body: (item: any) => (
        currentUser?.user_id !== item.user_id ? (
          <TouchableOpacity
            onPress={() => {
              setConfirmDialog({ visible: true, type: 'lock', data: item });
            }}
          >
            <MaterialCommunityIcons
              name={item.is_lock === 1 ? 'lock' : 'lock-open'}
              size={24}
              color={item.is_lock === 1 ? globalTheme.colors.error : '#9CA3AF'}
            />
          </TouchableOpacity>
        ) : null
      ),
    },
    {
      field: 'created_on',
      header: t.created_at,
      body: (item: any) => Utils.DateFormate(item.created_on || item.created_at),
    },
    { field: 'created_by_name', header: t.created_by_name || t.created_by },
  ];

  const cardActions: CardAction[] = [
    { key: 'edit', label: c.edit, icon: 'pencil-outline', color: globalTheme.colors.primary },
    {
      key: 'sessions',
      label: t.user_sessions || 'User Sessions',
      icon: 'monitor-multiple',
      color: globalTheme.colors.primary,
      visible: () => hasPermission(permissionModule.USERS, permissionActions.SETTINGS),
    },
    {
      key: 'delete',
      label: c.delete,
      icon: 'delete-outline',
      color: globalTheme.colors.error,
      visible: (item) => currentUser?.user_id !== item.user_id,
    },
  ];

  const isFilterActive =
    pagination.searchValue !== '' ||
    pagination.role_id !== null ||
    pagination.is_active !== '2' ||
    pagination.is_lock !== '2';

  return (
    <View style={styles.screenContainer}>
      <PageContainer title={t.users}>
        <CommonDataTable
          gridName="user_list"
          data={data}
          gridColumns={columns}
          loading={isLoading}
          totalRecords={totalRecords}
          onPageChange={(page) => {
            setPagination((prev) => ({
              ...prev,
              pageIndex: page,
              first: (page - 1) * prev.pageSize,
            }));
          }}
          searchPlaceholder={t.search_by}
          onNewPress={() => {
            router.push(ROUTES.MAIN.USER_FORM as any);
          }}
          newButtonLabel={t.new_user}
          showFilter={true}
          onFilterPress={() => setFilterVisible(true)}
          showRefresh={false}
          refreshing={isLoading}
          onRefresh={loadData}
          filterActive={isFilterActive}
          onClearFilter={clearFilters}
          cardActions={cardActions}
          onActionPress={handleCardAction}
          onSearchChange={(text) => {
            setTempFilters((prev) => ({ ...prev, searchValue: text }));
            setPagination((prev) => ({ ...prev, searchValue: text, pageIndex: 1 }));
          }}
          searchValue={pagination.searchValue}
          pagination={pagination}
          rowsPerPage={pagination.pageSize}
          keyExtractor={(item: any) => String(item.user_id)}
          emptyMessage={t?.no_records_found || 'No records found'}
        />
      </PageContainer>

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={t.filter}
        onSubmit={applyFilters}
        onCancel={clearFilters}
      >
        <View style={{ paddingBottom: 8 }}>
          <View style={{ marginBottom: 12 }}>
            <CustomDropdown
              label={t.select_role}
              options={[{ label: t.all, value: '' }, ...(roles || []).map((role) => ({ label: role.role_name, value: String(role.role_id) }))]}
              value={tempFilters.role_id}
              onSelect={(val) => setTempFilters({ ...tempFilters, role_id: val })}
              dense
            />
          </View>
          <View style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: globalTheme.colors.primary, marginBottom: 6 }}>
              {t.active_status}
            </Text>
            <SegmentedControl
              options={activeOptions(t)}
              value={tempFilters.is_active}
              onSelect={(val) => setTempFilters({ ...tempFilters, is_active: val })}
              containerStyle={{ height: 38 }}
            />
          </View>
          <View style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: globalTheme.colors.primary, marginBottom: 6 }}>
              {t.lock_filter}
            </Text>
            <SegmentedControl
              options={lockOptions(t)}
              value={tempFilters.is_lock}
              onSelect={(val) => setTempFilters({ ...tempFilters, is_lock: val })}
              containerStyle={{ height: 38 }}
            />
          </View>
        </View>
      </BottomModal>



      <ConfirmDialog
        visible={confirmDialog.visible && confirmDialog.type !== 'delete'}
        message={
          confirmDialog.type === 'status'
            ? confirmDialog.data?.is_active === 1 ? c.confirm_deactivate_user : c.confirm_activate_user
            : confirmDialog.data?.is_lock === 1 ? c.confirm_unlock_user : c.confirm_lock_user
        }
        onConfirm={
          confirmDialog.type === 'status'
            ? executeToggleActive
            : executeToggleLock
        }
        onCancel={() => setConfirmDialog({ visible: false, type: 'status', data: null })}
      />

      {/* Admin User Sessions Management Modal */}
      <Modal
        visible={sessionModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSessionModalVisible(false)}
      >
        <View style={sessionModalStyles.overlay}>
          <View style={sessionModalStyles.contentCard}>
            <View style={sessionModalStyles.header}>
              <Text style={sessionModalStyles.title} numberOfLines={1}>
                {t.user_sessions || 'User Sessions'}
                {selectedUserForSessions ? ` - ${selectedUserForSessions.first_name || ''} ${selectedUserForSessions.last_name || ''}` : ''}
              </Text>
              <TouchableOpacity onPress={() => setSessionModalVisible(false)}>
                <IconButton icon="close" size={20} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flexGrow: 0 }} showsVerticalScrollIndicator={false}>
              <ActiveSessionsList
                data={userSessionData}
                canLogout={true}
                onSessionLogout={handleAdminSessionLogout}
                loading={sessionLogoutLoading}
                canEdit={true}
                maxWebCount={maxWebCount}
                maxAppCount={maxAppCount}
                onMaxWebCountChange={(val) => setMaxWebCount(val)}
                onMaxAppCountChange={(val) => setMaxAppCount(val)}
              />
            </ScrollView>

            <View style={sessionModalStyles.buttonRow}>
              <Button
                mode="outlined"
                onPress={() => setSessionModalVisible(false)}
                style={{ flex: 1 }}
              >
                {c.cancel || 'Cancel'}
              </Button>
              <Button
                mode="contained"
                onPress={handleSaveSessionLimits}
                loading={sessionSaveLoading}
                disabled={sessionSaveLoading}
                style={{ flex: 1 }}
              >
                {c.save || 'Save'}
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const sessionModalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  contentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    flex: 1,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
});

export default UserScreen;
