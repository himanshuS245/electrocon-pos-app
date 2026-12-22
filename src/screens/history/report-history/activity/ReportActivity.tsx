import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import { AppDispatch, currentScreenLangData } from '@store';
import {
  ReportActivityPagi,
  clearReportActivities,
  report_activity_list_pagi,
  report_activity_list_pagi_loading,
  report_activity_list_pagi_records,
  reportCurrentPage,
  reportTotalPage,
} from '../ReportHistorySlice';
import { theme } from '@theme';
import moment from 'moment';

// ─── Props ────────────────────────────────────────────────────────────────────

interface ReportActivityProps {
  visible: boolean;
  onClose: () => void;
  ticketId: number | null;
}

// ─── Severity / badge color ───────────────────────────────────────────────────

const getActivityColor = (type: string) => {
  switch (type) {
    case 'Created': return { bg: '#D1FAE5', text: '#065F46' };      // green
    case 'Status_Changed': return { bg: '#DBEAFE', text: '#1E40AF' }; // blue
    default: return { bg: '#F3F4F6', text: '#374151' };
  }
};

const getActivityLabel = (type: string) => {
  switch (type) {
    case 'Created': return 'Created';
    case 'Status_Changed': return 'Status Changed';
    default: return type;
  }
};

// ─── Component ────────────────────────────────────────────────────────────────

const ReportActivity: React.FC<ReportActivityProps> = ({ visible, onClose, ticketId }) => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('report_history'));
  const scrollRef = useRef<ScrollView>(null);

  const activityData = useSelector(report_activity_list_pagi) || [];
  const loading = useSelector(report_activity_list_pagi_loading);
  const totalRecords = useSelector(report_activity_list_pagi_records) || 0;
  const currentPage = useSelector(reportCurrentPage) || 1;
  const totalPages = useSelector(reportTotalPage) || 1;

  const [localData, setLocalData] = useState<any[]>([]);
  const [paginationField, setPaginationField] = useState({
    ticket_id: ticketId,
    pageSize: 10,
    pageIndex: 1,
    sortColumn: '',
    orderBy: 'desc',
    searchValue: '',
  });

  // Fetch when ticket id or page changes
  useEffect(() => {
    if (visible && ticketId) {
      setPaginationField({
        ticket_id: ticketId,
        pageSize: 10,
        pageIndex: 1,
        sortColumn: '',
        orderBy: 'desc',
        searchValue: '',
      });
    }
  }, [visible, ticketId]);

  useEffect(() => {
    if (paginationField.ticket_id) {
      dispatch(ReportActivityPagi(paginationField));
    }
  }, [paginationField]);

  // Accumulate pages (infinite scroll)
  useEffect(() => {
    if (activityData && activityData.length > 0) {
      setLocalData(prev => {
        if (paginationField.pageIndex === 1) return activityData;
        const existing = new Set(prev.map((item: any) => item.rt_activity_id));
        const newItems = activityData.filter((item: any) => !existing.has(item.rt_activity_id));
        return [...prev, ...newItems];
      });
    } else if (paginationField.pageIndex === 1) {
      setLocalData([]);
    }
  }, [activityData, paginationField.pageIndex]);

  // Reset when modal closes
  useEffect(() => {
    if (!visible) {
      setLocalData([]);
      dispatch(clearReportActivities());
    }
  }, [visible]);

  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 20;
    if (isBottom && !loading && localData.length < totalRecords && currentPage < totalPages) {
      setPaginationField(prev => ({ ...prev, pageIndex: prev.pageIndex + 1 }));
    }
  };

  return (
    <BottomModal
      visible={visible}
      onHide={onClose}
      title={t?.activity || 'Activity'}
      showFooter={false}
    >
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scrollContainer}
      >
        {localData.length === 0 && !loading ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>{t?.no_activity || 'No activity found'}</Text>
          </View>
        ) : (
          localData.map((item: any, index: number) => {
            const colors = getActivityColor(item?.type);
            return (
              <View key={item?.rt_activity_id ?? index} style={styles.timelineItem}>
                {/* Dot + line */}
                <View style={styles.timelineLeft}>
                  <View style={[styles.dot, { backgroundColor: colors.text }]} />
                  {index < localData.length - 1 && <View style={styles.line} />}
                </View>

                {/* Content */}
                <View style={styles.timelineContent}>
                  {/* Badge + timestamp */}
                  <View style={styles.badgeRow}>
                    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
                      <Text style={[styles.badgeText, { color: colors.text }]}>
                        {getActivityLabel(item?.type)}
                      </Text>
                    </View>
                    <Text style={styles.timestamp}>
                      {item?.created_on ? moment(item.created_on).format('DD/MM/YY hh:mm A') : '—'}
                    </Text>
                  </View>

                  {/* Value */}
                  <Text style={styles.valueText}>{item?.value || '—'}</Text>

                  {/* Created by */}
                  <Text style={styles.createdBy}>By {item?.created_name || '—'}</Text>
                </View>
              </View>
            );
          })
        )}

        {loading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
          </View>
        )}

        {/* Bottom spacer */}
        <View style={{ height: 24 }} />
      </ScrollView>
    </BottomModal>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  scrollContainer: {
    maxHeight: 480,
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#9CA3AF',
    fontSize: 14,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 0,
  },
  timelineLeft: {
    width: 24,
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: '#E5E7EB',
    marginTop: 4,
    minHeight: 24,
  },
  timelineContent: {
    flex: 1,
    paddingLeft: theme.spacing.s,
    paddingBottom: theme.spacing.m,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  timestamp: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  valueText: {
    fontSize: 13,
    color: theme.colors.onSurface,
    fontWeight: '500',
    marginBottom: 2,
  },
  createdBy: {
    fontSize: 12,
    color: '#6B7280',
  },
  loadingRow: {
    paddingVertical: 12,
    alignItems: 'center',
  },
});

export default ReportActivity;
