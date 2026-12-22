import React, { useCallback, useMemo } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, NotificationList, RootState } from '@store';
import PageContainer from '@components/PageContainer';
import NotificationSidebar from '@components/NotificationSidebar';

const notificationPayload = {
  pageSize: 25,
  pageIndex: 1,
  sortColumn: '',
  orderBy: 'desc',
  searchValue: '',
};

export default function NotificationsScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { notifications } = useSelector((state: RootState) => state.themeConfig);
  const t = useSelector(currentScreenLangData("layout"));
  const pendingNotifications = useMemo(
    () => (notifications?.data || []).filter((item) => item?.is_read === 0 && item?.status === 'pending'),
    [notifications?.data]
  );

  const loadNotifications = useCallback(() => {
    dispatch(NotificationList(notificationPayload));
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  return (
    <PageContainer title={t.reminders}>
      <NotificationSidebar
        notifications={pendingNotifications}
        isLoading={notifications?.isLoading || false}
        onRefresh={loadNotifications}
      />
    </PageContainer>
  );
}
