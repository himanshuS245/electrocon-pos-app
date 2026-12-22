import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import moment from 'moment';
import {
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { Button, Surface, IconButton } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@theme';
import { AppDispatch, RootState } from '@store';
import {
  createReminder,
  updateReminder,
  deleteReminder,
} from './reminderSlice';
import { fetchCustomers, selectCustomers } from '../customer/customerSlice';
import { getAllVendors, getAllVendorsPagination as fetchVendors, vendors_list } from '../vendor/vendorSlice';
import { fetchAllPurchaseOrders, selectPurchaseOrders } from '../purchaseOrder/purchaseOrderSlice';
import { fetchAllSalesOrders, selectSalesOrders } from '../salesOrder/salesOrderSlice';
import { GetInquiry, all_inquiry } from '../enquiry/enquirySlice';
import { getClientUsers, users as selectUsers } from '@screens/user/userSlice';
import {
  NotificationFilterList,
  NotificationList,
  all_notification_data,
  all_notification_data_loading,
  currentScreenLangData,
  userTheme,
} from '@store/slices/themeSlice';
import PageContainer from '@components/PageContainer';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import Toast from 'react-native-toast-message';
import { Utils } from '@/src/services';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import CompleteReminderModal from './components/CompleteReminderModal';
import RescheduleReminderModal from './components/RescheduleReminderModal';

const MODULE_OPTIONS = [
  { label: 'Purchase Order', value: 'PO' },
  { label: 'Sales Order', value: 'SO' },
  { label: 'Sales Enquiry', value: 'ENQ' },
  { label: 'Customer', value: 'CUSTOMER' },
  { label: 'Vendor', value: 'VENDOR' },
  { label: 'Other', value: 'OTHER' },
];

const remindersSchema = Yup.object().shape({
  module: Yup.string().required('Required'),
  title: Yup.string().required('Required').trim(),
  message: Yup.string().required('Required').trim(),
  date: Yup.string().required('Required'),
  time: Yup.string().required('Required'),
  note: Yup.string().when('$mode', {
    is: 'reschedule',
    then: (schema: any) => schema.required('Note is required for rescheduling').trim(),
    otherwise: (schema: any) => schema.nullable(),
  }),
  record: Yup.mixed().when('module', {
    is: (val: string) => val && val !== 'OTHER',
    then: (schema: any) => schema.required('Selection required'),
    otherwise: (schema: any) => schema.nullable(),
  }),
}).test('is-future', 'Reminder time must be at least 10 minutes in the future', function (values) {
  if (!values.date || !values.time) return true;
  const selectedMoment = moment(`${values.date} ${values.time}`, 'YYYY-MM-DD HH:mm');
  const now = moment();
  const diffInMinutes = selectedMoment.diff(now, 'minutes', true);
  return diffInMinutes >= 9.9;
});

const getReferenceId = (module: string, record: any) => {
  if (!record) return null;
  switch (module) {
    case 'PO': return record.id || record.po_id;
    case 'SO': return record.id || record.so_id;
    case 'ENQ': return record.id || record.inquiry_no || record.inquiry_id;
    case 'CUSTOMER': return record.customer_id;
    case 'VENDOR': return record.id || record.vendor_id;
    default: return null;
  }
};

const getRecordLabel = (module: string) => {
  switch (module) {
    case 'PO': return 'Select Purchase Order';
    case 'SO': return 'Select Sales Order';
    case 'ENQ': return 'Select Sales Enquiry';
    case 'CUSTOMER': return 'Select Customer';
    case 'VENDOR': return 'Select Vendor';
    default: return 'N/A';
  }
};

function ReminderScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const selectedTheme = useSelector(userTheme);
  const t = useSelector(currentScreenLangData('common'));
  const searchDebounceRef = React.useRef<any>(null);
  const [activeTab, setActiveTab] = useState<'add' | 'list'>('add');
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedReminder, setSelectedReminder] = useState<any>(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'reschedule'>('add');
  const [pageIndex, setPageIndex] = useState(1);
  const [tempReferenceId, setTempReferenceId] = useState<any>(null);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [hasTimeError, setHasTimeError] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    module: '',
    search: '',
    record: null as any,
    reference_id: '' as any,
  });
  // Redux Selectors
  const users = useSelector(selectUsers);
  const customersData = useSelector(selectCustomers);
  const vendorsData = useSelector(vendors_list);
  const purchaseOrdersData = useSelector(selectPurchaseOrders);
  const salesOrdersData = useSelector(selectSalesOrders);
  const enquiriesData = useSelector(all_inquiry);
  const notifications = useSelector(all_notification_data);
  const loadingNotifications = useSelector(all_notification_data_loading);
  const user = useSelector((state: RootState) => state.auth.user);
  const formik = useFormik({
    initialValues: {
      module: 'OTHER',
      record: null as any,
      title: '',
      message: '',
      note: '',
      date: moment().format('YYYY-MM-DD'),
      time: moment().add(10, 'minutes').format('HH:mm'),
      assigned_users: [] as string[],
    },
    validationSchema: remindersSchema,
    validateOnChange: false,
    validateOnBlur: true,
    onSubmit: async (values) => {
      if (hasTimeError) {
        Toast.show({ type: 'error', text1: 'Please select a valid future time' });
        return;
      }
      const reference_id = getReferenceId(values.module, values.record);
      const payload: any = {
        title: values.title.trim(),
        message: values.message.trim(),
        remind_at: `${values.date} ${values.time}:00`,
        type: values.module,
        reference_id: values.module !== 'OTHER' ? reference_id : null,
        assigned_users: values.assigned_users,
      };

      try {
        let res;
        if (formMode === 'edit') {
          res = await dispatch(updateReminder({
            notification_id: selectedReminder.notification_id,
            payload: { ...payload, note: values.note }
          }));
        } else if (formMode === 'reschedule') {
          res = await dispatch(createReminder({
            ...payload,
            parent_id: selectedReminder.notification_id,
            note: values.note.trim()
          }));
        } else {
          res = await dispatch(createReminder(payload));
        }

        if (createReminder.fulfilled.match(res) || updateReminder.fulfilled.match(res)) {
          Toast.show({
            type: 'success',
            text1: formMode === 'edit' ? 'Reminder updated successfully' : (formMode === 'reschedule' ? 'Reminder rescheduled successfully' : 'Reminder created successfully')
          });
          handleFormReset();
          setActiveTab('list');
          setFilters({ status: '', module: '', search: '', record: null, reference_id: '' });
          setPageIndex(1);
          loadNotifications({ pageIndex: 1 });
        } else {
          const errorMsg = (res.payload as any)?.message || String(res.payload || 'Operation failed');
          Toast.show({ type: 'error', text1: errorMsg });
        }
      } catch (error: any) {
        Toast.show({ type: 'error', text1: error?.message || 'Failed to process reminder request' });
      }
    },
    validate: (values) => {
      return remindersSchema.validate(values, { context: { mode: formMode } })
        .then(() => ({}))
        .catch(err => {
          const errors: any = {};
          err.inner.forEach((e: any) => { errors[e.path] = e.message; });
          return errors;
        });
    }
  });

  const handleFormReset = () => {
    formik.resetForm();
    setFormMode('add');
    setSelectedReminder(null);
    setRecordQueries({ form: '', filter: '' });
  };

  const loadNotifications = useCallback((overrides = {}) => {
    const params = {
      pageIndex: 1,
      pageSize: 20,
      status: filters.status,
      module: filters.module,
      searchValue: filters.search,
      reference_id: filters.record ? getReferenceId(filters.module, filters.record) : '',
      ...overrides,
    };
    dispatch(NotificationFilterList(params));
  }, [dispatch, filters]);

  // Handle filter changes with debounce
  useEffect(() => {
    if (activeTab !== 'list') return;

    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setPageIndex(1);
      loadNotifications();
    }, 500);

    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, [filters, activeTab]);

  useEffect(() => {
    dispatch(getClientUsers({ pageIndex: 1, pageSize: 1000 }));
    loadNotifications();
  }, [dispatch, loadNotifications]);

  useFocusEffect(
    useCallback(() => {
      setFilters({
        status: '',
        module: '',
        search: '',
        record: null,
        reference_id: '',
      });
      setRecordQueries({
        form: '',
        filter: '',
      });

      return () => {
        setFilters({
          status: '',
          module: '',
          search: '',
          record: null,
          reference_id: '',
        });
        setRecordQueries({
          form: '',
          filter: '',
        });
      };
    }, [])
  );

  useEffect(() => {
    setFilters({
      status: '',
      module: '',
      search: '',
      record: null,
      reference_id: '',
    });
    setRecordQueries({
      form: '',
      filter: '',
    });
  }, [activeTab]);

  // Auto-fill record when in edit mode and records load
  useEffect(() => {
    if ((formMode === 'edit' || formMode === 'reschedule') && tempReferenceId && !recordsLoading) {
      let records: any[] = [];
      if (formik.values.module === 'CUSTOMER') records = customersData;
      else if (formik.values.module === 'VENDOR') records = vendorsData;
      else if (formik.values.module === 'PO') records = purchaseOrdersData;
      else if (formik.values.module === 'SO') records = salesOrdersData;
      else if (formik.values.module === 'ENQ') records = enquiriesData;

      const matched = records.find(r => getReferenceId(formik.values.module, r) == tempReferenceId);
      if (matched) {
        formik.setFieldValue('record', matched);
        setTempReferenceId(null);
      }
    }
  }, [formMode, tempReferenceId, recordsLoading, customersData, vendorsData, purchaseOrdersData, salesOrdersData, enquiriesData, formik.values.module]);

  const handleEdit = (item: any) => {
    setFormMode('edit');
    setSelectedReminder(item);
    setTempReferenceId(item.reference_id);
    formik.setValues({
      module: item.module || 'OTHER',
      record: null, // Will be filled by useEffect
      title: item.title,
      message: item.message,
      note: item.note || '',
      date: item.remind_at.split('T')[0],
      time: item.remind_at.split('T')[1].substring(0, 5),
      assigned_users: item.assigned_users?.map((u: any) => u.user_id) || [],
    });
    setActiveTab('add');
  };

  const handleRescheduleInitiate = (item: any) => {
    setFormMode('reschedule');
    setSelectedReminder(item);
    setTempReferenceId(item.reference_id);
    formik.setValues({
      module: item.module || 'OTHER',
      record: null,
      title: item.title,
      message: item.message,
      note: '',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      assigned_users: item.assigned_users?.map((u: any) => u.user_id) || [],
    });
    setActiveTab('add');
  };

  // Fetch records based on module (Form context)
  useEffect(() => {
    if (formik.values.module === 'OTHER') return;
    setRecordsLoading(true);
    const module = formik.values.module;
    if (module === 'CUSTOMER') dispatch(fetchCustomers()).finally(() => setRecordsLoading(false));
    else if (module === 'VENDOR') dispatch(getAllVendors()).finally(() => setRecordsLoading(false));
    else if (module === 'PO') dispatch(fetchAllPurchaseOrders({ company_id: 0 })).finally(() => setRecordsLoading(false));
    else if (module === 'SO') dispatch(fetchAllSalesOrders({ company_id: 0 })).finally(() => setRecordsLoading(false));
    else if (module === 'ENQ') dispatch(GetInquiry()).finally(() => setRecordsLoading(false));
  }, [formik.values.module, dispatch]);

  // Fetch records based on module (Filter context)
  useEffect(() => {
    if (!filters.module || filters.module === 'OTHER' || activeTab !== 'list') return;
    setRecordsLoading(true);
    const module = filters.module;
    if (module === 'CUSTOMER') dispatch(fetchCustomers()).finally(() => setRecordsLoading(false));
    else if (module === 'VENDOR') dispatch(getAllVendors()).finally(() => setRecordsLoading(false));
    else if (module === 'PO') dispatch(fetchAllPurchaseOrders({ company_id: 0 })).finally(() => setRecordsLoading(false));
    else if (module === 'SO') dispatch(fetchAllSalesOrders({ company_id: 0 })).finally(() => setRecordsLoading(false));
    else if (module === 'ENQ') dispatch(GetInquiry()).finally(() => setRecordsLoading(false));
  }, [filters.module, dispatch, activeTab]);

  const loadMore = () => {
    if (!loadingNotifications && notifications.length < (notifications?.[0]?.total_records || 0)) {
      const next = pageIndex + 1;
      setPageIndex(next);
      dispatch(NotificationFilterList({
        pageIndex: next,
        pageSize: 20,
        merge: true,
        status: filters.status,
        module: filters.module,
        searchValue: filters.search,
        reference_id: filters.record ? getReferenceId(filters.module, filters.record) : '',
      }));
    }
  };

  const getSortedNotifications = () => {
    if (!notifications) return [];
    const statusPriority: any = { pending: 1, rescheduled: 2, completed: 3 };
    return [...notifications].sort((a, b) => {
      if (statusPriority[a.status] !== statusPriority[b.status]) {
        return statusPriority[a.status] - statusPriority[b.status];
      }
      return new Date(a.remind_at).getTime() - new Date(b.remind_at).getTime();
    });
  };

  const [recordQueries, setRecordQueries] = useState<{ form: string, filter: string }>({ form: '', filter: '' });

  const handleRecordFilter = (query: string, context: 'form' | 'filter' = 'form') => {
    setRecordQueries(prev => ({ ...prev, [context]: query }));
  };

  const getRecordOptions = (context: 'form' | 'filter' = 'form') => {
    if (recordsLoading) return [];

    const module = context === 'form' ? formik.values.module : filters.module;
    const query = (context === 'form' ? recordQueries.form : recordQueries.filter).toLowerCase();

    let records: any[] = [];
    if (module === 'CUSTOMER') records = customersData || [];
    else if (module === 'VENDOR') records = vendorsData || [];
    else if (module === 'PO') records = purchaseOrdersData || [];
    else if (module === 'SO') records = salesOrdersData || [];
    else if (module === 'ENQ') records = enquiriesData || [];

    // Filter locally if query exists
    if (query && records.length > 0) {
      records = records.filter(r => {
        if (module === 'PO') {
          const label = r.po_number || r.document_number || '';
          return label.toLowerCase().includes(query);
        }
        if (module === 'SO') {
          const label = r.so_number || r.document_number || '';
          return label.toLowerCase().includes(query);
        }
        if (module === 'ENQ') {
          const label = r.inquiry_no || '';
          return label.toLowerCase().includes(query);
        }
        if (module === 'CUSTOMER') {
          const name = r.customer_name || '';
          const phone = r.phone_no || '';
          return name.toLowerCase().includes(query) || phone.toLowerCase().includes(query);
        }
        if (module === 'VENDOR') {
          const name = r.vendor_name || '';
          const phone = r.phone_no || '';
          return name.toLowerCase().includes(query) || phone.toLowerCase().includes(query);
        }
        return true;
      });
    }

    if (module === 'CUSTOMER') return records.map(c => ({
      label: c.phone_no ? `${c.customer_name} - ${c.phone_no}` : c.customer_name,
      value: c
    }));
    if (module === 'VENDOR') return records.map(v => ({
      label: v.phone_no ? `${v.vendor_name} - ${v.phone_no}` : v.vendor_name,
      value: v
    }));
    if (module === 'PO') return records.map(p => ({ label: p.po_number || p.document_number, value: p }));
    if (module === 'SO') return records.map(s => ({ label: s.so_number || s.document_number, value: s }));
    if (module === 'ENQ') return records.map(e => ({ label: e.inquiry_no, value: e }));
    return [];
  };

  const handleToggleUser = (userId: string) => {
    const current = [...formik.values.assigned_users];
    const index = current.indexOf(userId);
    if (index > -1) current.splice(index, 1);
    else current.push(userId);
    formik.setFieldValue('assigned_users', current);
  };
  const handleReschedule = async (date: string, time: string, assignedUsers: string[], title: string, message: string, note: string) => {
    if (!selectedReminder) return;
    try {
      const payload = {
        title: title.trim(),
        message: message.trim(),
        remind_at: `${date} ${time}:00`,
        type: selectedReminder.module || 'OTHER',
        note: note.trim(),
        parent_id: selectedReminder.notification_id,
        reference_id: selectedReminder.reference_id,
        assigned_users: assignedUsers,
      };

      const res = await dispatch(createReminder(payload as any));
      if (createReminder.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Reminder rescheduled successfully' });
        setShowRescheduleModal(false);
        loadNotifications();
      } else {
        const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to reschedule');
        Toast.show({ type: 'error', text1: errorMsg });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error?.message || 'Failed to reschedule reminder' });
    }
  };

  const handleComplete = async (note: string) => {
    if (!selectedReminder) return;
    try {
      const payload = {
        note,
        status: 'completed',
        is_read: 1,
      };
      const res = await dispatch(updateReminder({ notification_id: selectedReminder.notification_id, payload: payload as any }));
      if (updateReminder.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Reminder completed successfully' });
        setShowCompleteModal(false);
        loadNotifications();
      } else {
        const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to complete reminder');
        Toast.show({ type: 'error', text1: errorMsg });
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Completion failed' });
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      <View style={styles.header}>
       
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity onPress={() => setActiveTab('add')} style={[styles.tab, activeTab === 'add' && styles.tabActive]}>
              <Text style={[styles.tabText, activeTab === 'add' && styles.tabTextActive]}>{t.set_reminders || 'Set'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setActiveTab('list')} style={[styles.tab, activeTab === 'list' && styles.tabActive]}>
              <Text style={[styles.tabText, activeTab === 'list' && styles.tabTextActive]}>{t.list || 'List'}</Text>
            </TouchableOpacity>
          </View>
          {activeTab === 'add' && (
            <Button
              mode="contained"
              onPress={() => formik.handleSubmit()}
              compact
              style={{ borderRadius: 8  ,marginLeft:110}}
              contentStyle={{ height: 36, paddingHorizontal: 8 ,marginBottom:2}}
            >
              {formMode === 'edit' ? (t.update || 'Update') : (formMode === 'reschedule' ? (t.reshedule || 'Reschedule') : (t.save || 'Save'))}
            </Button>
          )}
        </View>
      </View>

      {activeTab === 'add' ? (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <Surface style={styles.card} elevation={1}>
              <Text style={styles.cardTitle}>{t.module}</Text>
              <View style={styles.optionGrid}>
                {MODULE_OPTIONS.map((module) => {
                  const active = formik.values.module === module.value;
                  return (
                    <TouchableOpacity
                      key={module.value}
                      onPress={() => {
                        if (formMode === 'add') {
                          formik.setFieldValue('module', module.value);
                          formik.setFieldValue('record', null);
                          setRecordQueries(prev => ({ ...prev, form: '' }));
                        }
                      }}
                      style={[styles.pill, active && { backgroundColor: selectedTheme.primary, borderColor: selectedTheme.primary }, formMode !== 'add' && styles.pillDisabled]}
                      disabled={formMode !== 'add'}
                    >
                      <Text style={[styles.pillText, active && styles.pillTextActive, formMode !== 'add' && styles.pillTextDisabled]}>{module.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {formik.touched.module && formik.errors.module && <Text style={styles.errorText}>{formik.errors.module}</Text>}
            </Surface>

            {formik.values.module !== 'OTHER' && (
              <Surface style={styles.card} elevation={1}>
                <CustomDropdown
                  label={t.record}
                  placeholder={getRecordLabel(formik.values.module)}
                  options={getRecordOptions('form')}
                  value={formik.values.record}
                  onSelect={(val) => formik.setFieldValue('record', val)}
                  searchable
                  onSearch={(q) => handleRecordFilter(q, 'form')}
                  loading={recordsLoading}
                  disabled={formMode !== 'add'}
                />
                {formik.touched.record && formik.errors.record && <Text style={styles.errorText}>{formik.errors.record as string}</Text>}
              </Surface>
            )}

            <Surface style={styles.card} elevation={1}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>
                  {formMode === 'edit' ? t.update_reminder : (formMode === 'reschedule' ? t.reshedule_reminder : t.add_reminder)}
                </Text>
                {formMode !== 'add' && (
                  <TouchableOpacity onPress={handleFormReset} style={styles.cancelLink}>
                    <Text style={styles.cancelLinkText}>{t.cancel}</Text>
                  </TouchableOpacity>
                )}
              </View>
              <Field
                label={t.r_title}
                value={formik.values.title}
                onChangeText={formik.handleChange('title')}
                onBlur={formik.handleBlur('title')}
                placeholder={t.enter_title}
                error={formik.touched.title ? formik.errors.title : undefined}
              />
              <Field
                label={t.message}
                value={formik.values.message}
                onChangeText={formik.handleChange('message')}
                onBlur={formik.handleBlur('message')}
                placeholder={t.enter_message}
                multiline
                error={formik.touched.message ? formik.errors.message : undefined}
              />
              {(formMode === 'reschedule' || (formMode === 'edit' && selectedReminder?.status === 'rescheduled')) && (
                <Field
                  label={t.note || 'Note'}
                  value={formik.values.note}
                  onChangeText={formik.handleChange('note')}
                  onBlur={formik.handleBlur('note')}
                  placeholder={t.enter_note || 'Enter note...'}
                  multiline
                  error={formik.touched.note ? (formik.errors.note as string) : undefined}
                />
              )}
              <View style={styles.twoColumn}>
                <View style={styles.column}>
                  <SimpliDateTimePicker
                    label={t.date}
                    value={formik.values.date}
                    onChange={(val) => formik.setFieldValue('date', val)}
                    mode="date"
                    error={formik.touched.date ? (formik.errors.date as string) : undefined}
                    minimumDate={new Date()}
                  />
                </View>
                <View style={styles.column}>
                  <SimpliDateTimePicker
                    label={t.reminder_time}
                    value={formik.values.time}
                    onChange={(val) => formik.setFieldValue('time', val)}
                    mode="time"
                    error={formik.touched.time ? (formik.errors.time as string) : undefined}
                    selectedDate={formik.values.date}
                    onError={(hasError) => setHasTimeError(hasError)}
                  />
                </View>
              </View>

              <TouchableOpacity style={styles.multiSelectTrigger} onPress={() => setShowUserModal(true)}>
                <View style={styles.multiSelectInfo}>
                  <Text style={styles.label}>{t.assign_to}</Text>
                  <Text style={styles.multiSelectText}>
                    {formik.values.assigned_users.length > 0
                      ? `${formik.values.assigned_users.length} ${t.assigned_users || 'Users'}`
                      : t.select_users || 'Select Users'}
                  </Text>
                </View>
                <MaterialCommunityIcons name="account-multiple-plus" size={24} color={theme.colors.primary} />
              </TouchableOpacity>
            </Surface>
          </View>
        </ScrollView >
      ) : (
        <View style={{ flex: 1 }}>
          <View style={styles.filterBar}>
            <View style={styles.filterRow}>
              <View style={{ flex: 1 }}>
                <CustomDropdown
                  placeholder={t.filter_status}
                  options={[
                    { label: t.all_statuses, value: '' },
                    { label: 'Pending', value: 'pending' },
                    { label: 'Completed', value: 'completed' },
                    { label: 'Rescheduled', value: 'rescheduled' },
                  ]}
                  value={filters.status}
                  onSelect={(val) => setFilters(prev => ({ ...prev, status: val }))}
                />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <CustomDropdown
                  placeholder={t.filter_module}
                  options={[
                    { label: t.select_module, value: '' },
                    ...MODULE_OPTIONS,
                  ]}
                  value={filters.module}
                  onSelect={(val) => {
                    setFilters(prev => ({ ...prev, module: val, record: null }));
                    setRecordQueries(prev => ({ ...prev, filter: '' }));
                  }}
                />
              </View>
            </View>
            {filters.module && filters.module !== 'OTHER' && (
              <View style={{ marginTop: 8 }}>
                <CustomDropdown
                  placeholder={getRecordLabel(filters.module)}
                  options={getRecordOptions('filter')}
                  value={filters.record}
                  onSelect={(val) => setFilters(prev => ({ ...prev, record: val }))}
                  searchable
                  onSearch={(q) => handleRecordFilter(q, 'filter')}
                  loading={recordsLoading}
                />
              </View>
            )}
          </View>
          <FlatList
            data={getSortedNotifications()}
            keyboardShouldPersistTaps="handled"
            keyExtractor={(item: any) => item.notification_id.toString()}
            contentContainerStyle={styles.content}
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            refreshControl={<RefreshControl refreshing={loadingNotifications} onRefresh={loadNotifications} colors={[theme.colors.primary]} />}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons name="bell-off-outline" size={64} color="#D1D5DB" />
                <Text style={styles.emptyTitle}>{t.no_reminders_found || "No Reminders Found"}</Text>
                <Text style={styles.emptySubtitle}>{t.no_reminders_yet || "You haven't set any reminders yet."}</Text>
              </View>
            }
            ListFooterComponent={loadingNotifications ? <ActivityIndicator size="small" color={theme.colors.primary} style={{ marginVertical: 10 }} /> : null}
            renderItem={({ item }: { item: any }) => (
              <View style={styles.card}>
                <View style={[styles.statusTriangle, getStatusTriangleStyle(item.status)]} />
                <View style={styles.topRow}>
                  <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                  <View style={styles.dateWrap}>
                    <Text style={styles.dateText} numberOfLines={1}>{Utils.DateFormate(item.remind_at).split(' ')[0]}</Text>
                    <Text style={styles.refText} numberOfLines={1}>{item.reference_number || ''}</Text>
                  </View>
                </View>

                <Text style={styles.message} numberOfLines={2}>{item.message}</Text>
                {item.assigned_users?.length > 0 && (
                  <Text style={styles.assignText}>
                    {t.assigned_to}: {item.assigned_users.map((u: any) => u.user_name).join(', ')}
                  </Text>
                )}

                {item.note && item.status !== 'pending' && (
                  <Text style={styles.noteText} numberOfLines={2}>
                    <Text style={{ fontWeight: '700' }}>{t.note || 'Note'}: </Text>{item.note}
                  </Text>
                )}
                <View style={styles.divider} />

                <View style={styles.footer}>
                  <Text style={styles.byText} numberOfLines={1}>By {item.created_by_name || '-'}</Text>
                  <View style={styles.actions}>
                    <Text style={styles.timeText} numberOfLines={1}>{Utils.DateFormate(item.remind_at).split(' ').slice(1).join(' ')}</Text>
                    {(item?.status).toLowerCase() !== "completed" && (
                      <>
                        <TouchableOpacity
                          style={styles.iconButton}
                          activeOpacity={0.75}
                          onPress={async () => {
                            const res = await dispatch(deleteReminder(item.notification_id));
                            if (deleteReminder.fulfilled.match(res)) {
                              Toast.show({ type: 'success', text1: 'Reminder deleted successfully' });
                              loadNotifications();
                            } else {
                              const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to delete reminder');
                              Toast.show({ type: 'error', text1: errorMsg });
                            }
                          }}
                        >
                          <MaterialCommunityIcons name="delete-outline" size={18} color="#EF4444" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.iconButton}
                          activeOpacity={0.75}
                          onPress={() => handleEdit(item)}
                        >
                          <MaterialCommunityIcons name="pencil-outline" size={18} color="#4F46E5" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.iconButton}
                          activeOpacity={0.75}
                          onPress={() => handleRescheduleInitiate(item)}
                        >
                          <MaterialCommunityIcons name="calendar-clock-outline" size={18} color={theme.colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.iconButton}
                          activeOpacity={0.75}
                          onPress={() => {
                            setSelectedReminder(item);
                            setShowCompleteModal(true);
                          }}
                        >
                          <MaterialCommunityIcons name="check" size={20} color="#111827" />
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </View>
              </View>
            )}
          />
        </View>
      )}

      {/* User Multi-select Modal */}
      <BottomModal
        visible={showUserModal}
        onHide={() => setShowUserModal(false)}
        onSubmit={() => setShowUserModal(false)}
        title={t.select_users}
      >
        <View style={styles.userList}>
          {users?.map((user) => (
            <TouchableOpacity
              key={user.user_id}
              style={styles.userItem}
              onPress={() => handleToggleUser(user.user_id)}
            >
              <View style={styles.userInfo}>
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarText}>{user.user_name?.charAt(0)}</Text>
                </View>
                <Text style={styles.userName}>{user.user_name}</Text>
              </View>
              <MaterialCommunityIcons
                name={formik.values.assigned_users.includes(user.user_id) ? 'checkbox-marked' : 'checkbox-blank-outline'}
                size={24}
                color={formik.values.assigned_users.includes(user.user_id) ? theme.colors.primary : '#D1D5DB'}
              />
            </TouchableOpacity>
          ))}
        </View>
      </BottomModal>

      <CompleteReminderModal
        visible={showCompleteModal}
        onHide={() => setShowCompleteModal(false)}
        onComplete={handleComplete}
        loading={false}
      />

      <RescheduleReminderModal
        visible={showRescheduleModal}
        onHide={() => setShowRescheduleModal(false)}
        onReschedule={handleReschedule}
        users={users}
        reminder={selectedReminder}
      />
    </KeyboardAvoidingView>
  );
}


const getStatusTriangleStyle = (status: string) => {
  switch (status) {
    case 'completed': return { borderTopColor: '#16a34a', borderLeftColor: '#16a34a' };
    case 'pending': return { borderTopColor: '#eab308', borderLeftColor: '#eab308' };
    case 'rescheduled': return { borderTopColor: '#3b82f6', borderLeftColor: '#3b82f6' };
    default: return { borderTopColor: theme.colors.primary, borderLeftColor: theme.colors.primary };
  }
};

interface FieldProps {
  label: string;
  value: string;
  placeholder: string;
  multiline?: boolean;
  onChangeText: (value: string) => void;
  onBlur?: (e: any) => void;
  error?: string;
}

const Field: React.FC<FieldProps> = ({ label, value, placeholder, multiline, onChangeText, onBlur, error }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      onBlur={onBlur}
      placeholder={placeholder}
      placeholderTextColor="#9CA3AF"
      multiline={multiline}
      style={[styles.input, multiline && styles.textArea, error ? { borderColor: '#EF4444' } : {}]}
    />
    {error && <Text style={styles.fieldError}>{error}</Text>}
  </View>
);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: theme.spacing.m,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline,
  },
  tab: {
    paddingVertical: theme.spacing.m,
    marginRight: theme.spacing.l,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: theme.colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  tabTextActive: {
    color: theme.colors.primary,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    flexGrow: 1,
    padding: theme.spacing.m,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    padding: theme.spacing.m,
    marginBottom: theme.spacing.s,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#374151',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statusTriangle: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderRightWidth: 20,
    borderTopWidth: 20,
    borderRightColor: 'transparent',
    borderTopLeftRadius: 8,
    zIndex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.m,
  },
  cancelLink: {
    padding: 4,
  },
  cancelLinkText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop:4,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  pillDisabled: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
    opacity: 0.7,
  },
  pillTextDisabled: {
    color: '#9CA3AF',
  },
  field: {
    marginBottom: theme.spacing.m,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    height: 100,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  twoColumn: {
    flexDirection: 'row',
    gap: 12,
  },
  column: {
    flex: 1,
  },
  multiSelectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginTop: 8,
  },
  multiSelectInfo: {
    flex: 1,
  },
  multiSelectText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
  },
  mainButton: {
    marginTop: theme.spacing.s,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: theme.colors.primary,
  },
  mainButtonLabel: {
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryButton: {
    marginTop: theme.spacing.s,
    borderRadius: 12,
    borderColor: '#D1D5DB',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 4,
  },
  fieldError: {
    color: '#EF4444',
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
  userList: {
    paddingBottom: 20,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  userName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  modalButton: {
    marginTop: 20,
    borderRadius: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.s,
    marginBottom: 8,
  },
  title: {
    flex: 1,
    minWidth: 0,
    color: '#374151',
    fontSize: 16,
    fontWeight: '900',
  },
  dateWrap: {
    maxWidth: 132,
    alignItems: 'flex-end',
  },
  dateText: {
    color: '#8EA0B8',
    fontSize: 12,
    fontWeight: '700',
  },
  refText: {
    color: '#8EA0B8',
    fontSize: 12,
    marginTop: 1,
  },
  message: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    marginBottom: 4,
  },
  noteText: {
    fontSize: 13,
    color: '#6B7280',
    borderRadius: 4,
    marginTop: 4,
    fontStyle: 'italic',
  },
  assignText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  divider: {
    height: 1,
    backgroundColor: '#EEF2F7',
    marginTop: theme.spacing.s,
    marginBottom: theme.spacing.s,
  },
  footer: {
    minHeight: 26,
    flexDirection: 'row',
    alignItems: 'center',
  },
  byText: {
    flex: 1,
    minWidth: 0,
    color: '#68758A',
    fontSize: 12,
    fontStyle: 'italic',
    fontWeight: '800',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    color: '#8EA0B8',
    fontSize: 12,
    marginRight: 4,
  },
  iconButton: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBar: {
    padding: theme.spacing.m,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F7',
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  filterInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: '#374151',
    height: '100%',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#374151',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
});

export default ReminderScreen;