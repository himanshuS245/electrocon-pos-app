import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@theme';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, fetchGridConfig, selectGridConfig, selectGridConfigLoading, updateGridConfig, userTheme, setGlobalLoading } from '@store';
import GridConfigModal from './GridConfigModal';
import ImportDataModal from './ImportDataModal';
import CommonCard from './CommonCard';
import BottomModal from './BottomModal';
import SimpliDateTimePicker from './SimpliDateTimePicker';
import StatusTabs, { StatusOption } from './StatusTabs';
import ConfirmDialog from './ConfirmDialog';
import { useFocusEffect } from 'expo-router';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import { fetchAllStores, selectStoresGrouped } from '@screens/store/storeSlice';
import CustomDropdown from './CustomDropdown';
import { selectFinancialYearDropdown } from '@/src/screens/financial_year/financialYearSlice';

interface PaginationState {
  pageIndex: number;
  pageSize: number;
  fy_id?: number | string | null;
}

export interface GridField {
  field: string;
  header: string;
  required?: boolean;
  isTitle?: boolean;
  isSubtitle?: boolean;
  isHeaderRight?: boolean;
  isImage?: boolean;
  fullWidth?: boolean;
  body?: (item: any) => React.ReactNode;
}

interface CommonDataTableProps<T> {
  // Data
  gridName?: string;
  data: T[];
  totalRecords: number;
  loading?: boolean;
  refreshing?: boolean;
  gridColumns: GridField[];
  onRefresh?: () => void;

  // Render
  renderCard?: (item: T, index: number, config: Record<string, string>) => React.ReactElement;
  keyExtractor?: (item: T, index: number) => string;
  emptyMessage?: string;

  // Header
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  onNewPress?: () => void;
  newButtonLabel?: string;
  showNewButton?: boolean;
  headerLeftOfNewButton?: React.ReactNode;
  onFilterPress?: () => void;
  filterActive?: boolean;
  onClearFilter?: () => void;
  showFilter?: boolean;
  showRefresh?: boolean;
  onRefreshClick?: () => void;
  downloadExcel?: boolean;
  onDownloadExcel?: () => void;
  headerRight?: React.ReactNode;

  // Date Range
  showDateRange?: boolean;
  startDate?: string | null;
  endDate?: string | null;
  onDateRangeApply?: (startDate: string, endDate: string) => void;
  onDateRangeReset?: () => void;
  defaultThisMonth?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
  fyId?: number | string | null;

  // Import
  showImportButton?: boolean;
  onImport?: (values: any) => Promise<boolean | void>;
  importLoading?: boolean;
  sampleFileName?: string;
  sampleAsset?: any;
  isShowCompanyDD?: boolean;
  isShowStoreDD?: boolean;
  importModalTitle?: string;

  cardActions?: CardAction[];
  onActionPress?: (key: string, item: T) => void;

  // Selection
  isSelectable?: boolean;
  selectedRows?: T[];
  onSelectionChange?: (selected: T[]) => void;

  // Pagination
  pagination?: PaginationState;
  onPageChange?: (newPage: number) => void;
  rowsPerPage?: number;
  filterComponent?: React.ReactNode;
  onStoreReset?: () => void;

  // Status Tabs
  statusOptions?: StatusOption[];
  activeStatusId?: string | number;
  onStatusChange?: (id: any) => void;

  ListHeaderComponent?: React.ReactElement | null;
  ListFooterComponent?: React.ReactElement | null;
  scrollEnabled?: boolean;
  hideConfigButton?: boolean;
  configRef?: any;
  showStoreFilter?: boolean;
  selectedStoreId?: number | string | null;
  onStoreChange?: (storeId: number | string | null) => void;
  showStatusFilter?: boolean;
  selectedStatusId?: number | string | null;
}

export interface CardAction {
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  key: string;
  color?: string;
  visible?: (item: any) => boolean;
}

const SkeletonCard = () => (
  <View style={skelStyles.card}>
    <View style={skelStyles.header}>
      <View style={skelStyles.titleBar} />
      <View style={skelStyles.badge} />
    </View>
    <View style={skelStyles.row}>
      <View style={skelStyles.halfBar} />
      <View style={skelStyles.halfBar} />
    </View>
    <View style={skelStyles.row}>
      <View style={skelStyles.halfBar} />
      <View style={skelStyles.halfBar} />
    </View>
  </View>
);

function CommonDataTable<T extends Record<string, any>>({
  gridName,
  data,
  totalRecords,
  loading = false,
  refreshing = false,
  gridColumns,
  onRefresh,
  renderCard,
  keyExtractor,
  emptyMessage,
  searchValue = '',
  onSearchChange,
  searchPlaceholder,
  onNewPress,
  newButtonLabel = 'New',
  showNewButton = true,
  headerLeftOfNewButton,
  onFilterPress,
  filterActive = false,
  onClearFilter,
  showFilter = false,
  showRefresh = false,
  onRefreshClick,
  downloadExcel,
  onDownloadExcel,
  headerRight,
  showDateRange = false,
  startDate,
  endDate,
  onDateRangeApply,
  onDateRangeReset,
  defaultThisMonth = true,
  minimumDate,
  maximumDate,
  fyId,
  pagination,
  onPageChange,
  rowsPerPage,
  cardActions,
  onActionPress,
  isSelectable = false,
  selectedRows = [],
  onSelectionChange,
  showImportButton = false,
  onImport,
  importLoading = false,
  sampleFileName = '',
  sampleAsset,
  isShowCompanyDD = false,
  isShowStoreDD = false,
  importModalTitle = '',
  filterComponent,
  onStoreReset,
  statusOptions,
  activeStatusId,
  onStatusChange,
  ListHeaderComponent,
  ListFooterComponent,
  scrollEnabled = true,
  hideConfigButton = false,
  configRef,
  showStoreFilter = false,
  selectedStoreId,
  onStoreChange,
  showStatusFilter = false,
  selectedStatusId,
}: CommonDataTableProps<T>) {
  const dispatch = useDispatch<AppDispatch>();
  const [configVisible, setConfigVisible] = React.useState(false);
  const [importModalVisible, setImportModalVisible] = React.useState(false);
  const [dateRangeVisible, setDateRangeVisible] = React.useState(false);
  const [tempStartDate, setTempStartDate] = React.useState('');
  const [tempEndDate, setTempEndDate] = React.useState('');
  const [activePreset, setActivePreset] = React.useState('custom');

  const [storeFilterVisible, setStoreFilterVisible] = React.useState(false);
  const [tempStoreId, setTempStoreId] = React.useState<number | string | null>(selectedStoreId ?? null);

  const [statusFilterVisible, setStatusFilterVisible] = React.useState(false);
  const [tempStatusId, setTempStatusId] = React.useState<number | string | null>(selectedStatusId ?? null);

  React.useEffect(() => {
    setTempStoreId(selectedStoreId ?? null);
  }, [selectedStoreId]);

  React.useEffect(() => {
    setTempStatusId(selectedStatusId ?? null);
  }, [selectedStatusId]);

  React.useEffect(() => {
    if (showStatusFilter && statusFilterVisible) {
      setTempStatusId(selectedStatusId ?? null);
    }
  }, [showStatusFilter, statusFilterVisible, selectedStatusId]);

  const stores = useSelector(selectStoresGrouped) || [];

  React.useEffect(() => {
    if (showStoreFilter && storeFilterVisible) {
      dispatch(fetchAllStores());
      setTempStoreId(selectedStoreId ?? null);
    }
  }, [showStoreFilter, storeFilterVisible, dispatch, selectedStoreId]);

  const storeOptions = React.useMemo(() => {
    let flat: any[] = [];
    stores.forEach((group: any) => {
      if (group.items) {
        group.items.forEach((item: any) => {
          flat.push({ label: `${item.store_name} (${group.label})`, value: item.store_id });
        });
      }
    });
    return flat;
  }, [stores]);

  const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];
  const effectiveFyId = fyId || pagination?.fy_id;

  const resolvedMinMaxDates = React.useMemo(() => {
    if (minimumDate || maximumDate) {
      return { minDate: minimumDate, maxDate: maximumDate };
    }
    if (effectiveFyId && fyDropdownData.length > 0) {
      const activeFy = fyDropdownData.find((fy: any) => String(fy.fy_id) === String(effectiveFyId));
      if (activeFy) {
        const match = activeFy.fy_name.match(/^FY (\d{4})-(\d{2})$/);
        if (match) {
          const startYear = parseInt(match[1], 10);
          const endYear = startYear + 1;
          return {
            minDate: new Date(startYear, 3, 1),
            maxDate: new Date(endYear, 2, 31),
          };
        }
      }
    }
    return { minDate: undefined, maxDate: undefined };
  }, [minimumDate, maximumDate, effectiveFyId, fyDropdownData]);

  const isPresetDisabled = (presetKey: string) => {
    if (presetKey === 'custom') return false;

    let start = '';
    let end = '';
    switch (presetKey) {
      case 'today':
        start = moment().format('YYYY-MM-DD');
        end = moment().format('YYYY-MM-DD');
        break;
      case 'thisWeek':
        start = moment().startOf('isoWeek').format('YYYY-MM-DD');
        end = moment().endOf('isoWeek').format('YYYY-MM-DD');
        break;
      case 'lastWeek':
        start = moment().subtract(1, 'week').startOf('isoWeek').format('YYYY-MM-DD');
        end = moment().subtract(1, 'week').endOf('isoWeek').format('YYYY-MM-DD');
        break;
      case 'thisMonth':
        start = moment().startOf('month').format('YYYY-MM-DD');
        end = moment().endOf('month').format('YYYY-MM-DD');
        break;
      case 'lastMonth':
        start = moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
        end = moment().subtract(1, 'month').endOf('month').format('YYYY-MM-DD');
        break;
      default:
        return false;
    }

    const { minDate, maxDate } = resolvedMinMaxDates;
    if (minDate) {
      const minStr = moment(minDate).format('YYYY-MM-DD');
      if (start < minStr || end < minStr) return true;
    }
    if (maxDate) {
      const maxStr = moment(maxDate).format('YYYY-MM-DD');
      if (start > maxStr || end > maxStr) return true;
    }
    return false;
  };

  const applyPreset = (presetKey: string) => {
    setActivePreset(presetKey);
    let start = '';
    let end = '';

    switch (presetKey) {
      case 'today':
        start = moment().format('YYYY-MM-DD');
        end = moment().format('YYYY-MM-DD');
        break;
      case 'thisWeek':
        start = moment().startOf('isoWeek').format('YYYY-MM-DD');
        end = moment().endOf('isoWeek').format('YYYY-MM-DD');
        break;
      case 'lastWeek':
        start = moment().subtract(1, 'week').startOf('isoWeek').format('YYYY-MM-DD');
        end = moment().subtract(1, 'week').endOf('isoWeek').format('YYYY-MM-DD');
        break;
      case 'thisMonth':
        start = moment().startOf('month').format('YYYY-MM-DD');
        end = moment().endOf('month').format('YYYY-MM-DD');
        break;
      case 'lastMonth':
        start = moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
        end = moment().subtract(1, 'month').endOf('month').format('YYYY-MM-DD');
        break;
      case 'custom':
        return;
      default:
        return;
    }

    setTempStartDate(start);
    setTempEndDate(end);
  };

  const handleStartDateChange = (val: string) => {
    setTempStartDate(val);
    setActivePreset('custom');
  };

  const handleEndDateChange = (val: string) => {
    setTempEndDate(val);
    setActivePreset('custom');
  };

  React.useEffect(() => {
    if (configRef) {
      configRef.current = {
        showConfig: () => setConfigVisible(true),
      };
    }
  }, [configRef]);

  const dateInitializedRef = useRef(false);
  useEffect(() => {
    if (showDateRange && onDateRangeApply) {
      if (effectiveFyId && fyDropdownData.length > 0) {
        const targetFy = fyDropdownData.find((fy: any) => String(fy.fy_id) === String(effectiveFyId));
        if (targetFy) {
          const match = targetFy.fy_name.match(/^FY (\d{4})-(\d{2})$/);
          if (match) {
            const startYear = parseInt(match[1], 10);
            const startStr = `${startYear}-04-01`;
            const endStr = `${startYear + 1}-03-31`;

            const isOutside = startDate && endDate && (startDate < startStr || endDate > endStr);
            if (!startDate || !endDate || isOutside) {
              onDateRangeApply(startStr, endStr);
            }
            return;
          }
        }
      }

      if (!dateInitializedRef.current) {
        dateInitializedRef.current = true;
        if (defaultThisMonth && !startDate && !endDate) {
          const start = moment().startOf('month').format('YYYY-MM-DD');
          const end = moment().endOf('month').format('YYYY-MM-DD');
          onDateRangeApply(start, end);
        }
      }
    }
  }, [showDateRange, effectiveFyId, fyDropdownData, startDate, endDate, onDateRangeApply, defaultThisMonth]);

  // Debounced search: local state updates instantly for responsive UI;
  // onSearchChange is only called after 500ms of inactivity.
  const [localSearch, setLocalSearch] = useState(searchValue);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync local input when parent resets searchValue (e.g. clear filters)
  useEffect(() => {
    setLocalSearch(searchValue);
  }, [searchValue]);

  const handleSearchChange = (text: string) => {
    setLocalSearch(text);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      onSearchChange?.(text);
    }, 500);
  };
  const effectiveRowsPerPage = rowsPerPage ?? pagination?.pageSize ?? 25;
  const totalPages = Math.ceil(totalRecords / effectiveRowsPerPage);
  const currentPage = pagination?.pageIndex ?? 1;
  const selectedTheme = useSelector(userTheme);
  const gridConfig = useSelector(selectGridConfig);
  const gridConfigLoading = useSelector(selectGridConfigLoading);
  const [internalConfirmVisible, setInternalConfirmVisible] = React.useState(false);
  const [pendingAction, setPendingAction] = React.useState<{ key: string, item: T } | null>(null);

  const handleActionInternal = (key: string, item: T) => {
    if (key === 'delete') {
      setPendingAction({ key, item });
      setInternalConfirmVisible(true);
    } else {
      onActionPress?.(key, item);
    }
  };

  const handleConfirmDelete = () => {
    if (pendingAction) {
      onActionPress?.(pendingAction.key, pendingAction.item);
    }
    setInternalConfirmVisible(false);
    setPendingAction(null);
  };
  const c = useSelector(currentScreenLangData('common'));
  const d = useSelector(currentScreenLangData('dashboard'));

  const isDateRangeActive = !!(startDate && endDate);
  const DATE_RANGE_MIN = new Date(2000, 0, 1);

  useFocusEffect(
    React.useCallback(() => {
      if (gridName) {
        dispatch(fetchGridConfig(gridName));
      }
    }, [gridName, dispatch])
  );

  const parsedConfig = React.useMemo(() => {
    if (!gridConfig) return {};
    if (typeof gridConfig === 'string') {
      try { return JSON.parse(gridConfig); } catch { return {}; }
    }
    return gridConfig;
  }, [gridConfig]);

  const from = totalRecords === 0 ? 0 : (currentPage - 1) * effectiveRowsPerPage + 1;
  const to = Math.min(currentPage * effectiveRowsPerPage, totalRecords);

  const handleSaveConfig = async (newConfig: any) => {
    if (!gridName) return;
    const payload = {
      gridName,
      gridConfiguration: JSON.stringify(newConfig),
    };
    const res: any = await dispatch(updateGridConfig(payload));
    if (updateGridConfig.fulfilled.match(res)) {
      // Toast.show({ type: 'success', text1: 'Configuration Saved' });
      setConfigVisible(false);
      dispatch(fetchGridConfig(gridName));
    }
  };

  const defaultRenderCard = (item: T, index: number) => {
    // Utility to check if a field is visible based on required flag and user config
    const isFieldVisible = (f: GridField) => {
      if (f.required) return true;
      if (!gridName) return true;
      // Handle parsedConfig[f.field] value from backend (usually 'show' or 'hide')
      return parsedConfig[f.field] !== 'hide';
    };

    // Find special fields and check their visibility
    const titleField = gridColumns?.find(f => f.isTitle);
    const subtitleField = gridColumns?.find(f => f.isSubtitle);
    const headerRightField = gridColumns?.find(f => f.isHeaderRight);
    const imageField = gridColumns?.find(f => f.isImage);

    const showTitle = titleField && isFieldVisible(titleField);
    const showSubtitle = subtitleField && isFieldVisible(subtitleField);
    const showHeaderRight = headerRightField && isFieldVisible(headerRightField);
    const showImage = imageField && isFieldVisible(imageField);

    // Regular fields (filtered): Not a special field AND is visible
    const cardFields = gridColumns
      ?.filter(f => !f.isTitle && !f.isSubtitle && !f.isHeaderRight && !f.isImage)
      ?.filter(isFieldVisible)
      ?.map((f: GridField) => ({
        label: f.header,
        value: f.body ? f.body(item) : (item[f.field]?.toString() || '—'),
        fullWidth: f.fullWidth,
      })) || [];

    // Actions transformation
    const actions = cardActions?.filter(a => !a.visible || a.visible(item)).map(a => ({
      key: a.key,
      label: a.label,
      icon: a.icon,
      color: a.color
    }));

    const isSelected = selectedRows.some(r => r === item || (keyExtractor && keyExtractor(r, index) === keyExtractor(item, index)));

    return (
      <CommonCard
        key={keyExtractor ? keyExtractor(item, index) : index.toString()}
        headerLeft={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.s, flex: 1 }}>
            {isSelectable && (
              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => {
                  const newSelection = isSelected
                    ? selectedRows.filter(r => r !== item)
                    : [...selectedRows, item];
                  onSelectionChange?.(newSelection);
                }}
              >
                <MaterialCommunityIcons
                  name={isSelected ? "checkbox-marked" : "checkbox-blank-outline"}
                  size={24}
                  color={isSelected ? selectedTheme.primary : "#94A3B8"}
                />
              </TouchableOpacity>
            )}

            {showImage && (
              <View style={styles.headerImageContainer}>
                {imageField?.body ? imageField.body(item) : null}
              </View>
            )}

            <View style={{ flex: 1 }}>
              {showTitle && (
                (() => {
                  const content = titleField?.body ? titleField.body(item) : (item[titleField?.field as string]?.toString() || '—');
                  return typeof content === 'string' || typeof content === 'number' ? (
                    <Text style={styles.cardTitle} variant="title" numberOfLines={2}>
                      {content}
                    </Text>
                  ) : content;
                })()
              )}
              {showSubtitle && (
                (() => {
                  const content = subtitleField?.body ? subtitleField.body(item) : (item[subtitleField?.field as string]?.toString() || '—');
                  return typeof content === 'string' || typeof content === 'number' ? (
                    <Text style={styles.cardSubtitle} variant="subtitle" numberOfLines={3}>
                      {content}
                    </Text>
                  ) : content;
                })()
              )}
            </View>
          </View>
        }
        headerRight={showHeaderRight ? (headerRightField?.body ? (() => {
          const val = headerRightField.body!(item);
          return typeof val === 'string' ? <Text style={styles.cardSubtitle}>{val}</Text> : val;
        })() : null) : undefined}
        fields={cardFields}
        actions={actions}
        onActionPress={(key) => handleActionInternal(key, item)}
        actionLayout="vertical"
        title={showTitle ? (titleField?.body ? "" : String(item[titleField?.field as string])) : ""}
      />
    );
  };

  const hasHeaderActions = !!(
    (isSelectable && data.length > 0) ||
    showRefresh ||
    showFilter ||
    showDateRange ||
    showStoreFilter ||
    (gridName && !hideConfigButton) ||
    (showNewButton && onNewPress) ||
    showImportButton ||
    (downloadExcel && onDownloadExcel) ||
    onSearchChange ||
    headerLeftOfNewButton ||
    headerRight
  );

  return (
    <View style={styles.container}>

      {/* ─── Search Bar Row ─── */}
      {hasHeaderActions && (
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.s }}>
            {isSelectable && data.length > 0 ? (
              <TouchableOpacity
                style={styles.headerCheckbox}
                onPress={() => {
                  if (selectedRows.length === data.length) {
                    onSelectionChange?.([]);
                  } else {
                    onSelectionChange?.(data);
                  }
                }}
              >
                <MaterialCommunityIcons
                  name={selectedRows.length === data.length ? "checkbox-marked" : (selectedRows.length > 0 ? "minus-box" : "checkbox-blank-outline")}
                  size={24}
                  color={selectedRows.length > 0 ? selectedTheme.primary : "#94A3B8"}
                />
              </TouchableOpacity>
            ) : <View />}
            <View style={styles.headerActions}>
              {showRefresh && (
                <TouchableOpacity style={styles.iconBtn} onPress={onRefreshClick} activeOpacity={0.75}>
                  <MaterialCommunityIcons name="refresh" size={20} color={theme.colors.onSurface} />
                </TouchableOpacity>
              )}

              {showFilter && (
                <TouchableOpacity
                  style={[styles.iconBtn, filterActive && styles.iconBtnActive]}
                  onPress={onFilterPress}
                  activeOpacity={0.75}
                >
                  <MaterialCommunityIcons
                    name="filter-variant"
                    size={20}
                    color={filterActive ? selectedTheme.primary : theme.colors.onSurface}
                  />
                  {filterActive && (
                    <View style={styles.filterDot} />
                  )}
                </TouchableOpacity>
              )}

              {showDateRange && (
                <TouchableOpacity
                  style={[styles.iconBtn, isDateRangeActive && styles.iconBtnActive]}
                  onPress={() => {
                    const todayStr = moment().format('YYYY-MM-DD');
                    const thisWeekStart = moment().startOf('isoWeek').format('YYYY-MM-DD');
                    const thisWeekEnd = moment().endOf('isoWeek').format('YYYY-MM-DD');
                    const lastWeekStart = moment().subtract(1, 'week').startOf('isoWeek').format('YYYY-MM-DD');
                    const lastWeekEnd = moment().subtract(1, 'week').endOf('isoWeek').format('YYYY-MM-DD');
                    const thisMonthStart = moment().startOf('month').format('YYYY-MM-DD');
                    const thisMonthEnd = moment().endOf('month').format('YYYY-MM-DD');
                    const lastMonthStart = moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
                    const lastMonthEnd = moment().subtract(1, 'month').endOf('month').format('YYYY-MM-DD');

                    const start = startDate || thisMonthStart;
                    const end = endDate || thisMonthEnd;
                    setTempStartDate(start);
                    setTempEndDate(end);

                    if (start === todayStr && end === todayStr) {
                      setActivePreset('today');
                    } else if (start === thisWeekStart && end === thisWeekEnd) {
                      setActivePreset('thisWeek');
                    } else if (start === lastWeekStart && end === lastWeekEnd) {
                      setActivePreset('lastWeek');
                    } else if (start === thisMonthStart && end === thisMonthEnd) {
                      setActivePreset('thisMonth');
                    } else if (start === lastMonthStart && end === lastMonthEnd) {
                      setActivePreset('lastMonth');
                    } else {
                      setActivePreset('custom');
                    }
                    setDateRangeVisible(true);
                  }}
                  activeOpacity={0.75}
                >
                  <MaterialCommunityIcons
                    name="calendar-range"
                    size={20}
                    color={isDateRangeActive ? selectedTheme.primary : theme.colors.onSurface}
                  />
                  {isDateRangeActive && (
                    <View style={styles.filterDot} />
                  )}
                </TouchableOpacity>
              )}

              {showStoreFilter && (
                <TouchableOpacity
                  style={[styles.iconBtn, !!selectedStoreId && styles.iconBtnActive]}
                  onPress={() => setStoreFilterVisible(true)}
                  activeOpacity={0.75}
                >
                  <MaterialCommunityIcons
                    name="storefront"
                    size={20}
                    color={selectedStoreId ? selectedTheme.primary : theme.colors.onSurface}
                  />
                  {!!selectedStoreId && (
                    <View style={styles.filterDot} />
                  )}
                </TouchableOpacity>
              )}
              {showStatusFilter && (
                <TouchableOpacity
                  style={[styles.iconBtn, !!selectedStatusId && styles.iconBtnActive]}
                  onPress={() => setStatusFilterVisible(true)}
                  activeOpacity={0.75}
                >
                  <MaterialCommunityIcons
                    name="tag-outline"
                    size={20}
                    color={selectedStatusId ? selectedTheme.primary : theme.colors.onSurface}
                  />
                  {!!selectedStatusId && (
                    <View style={styles.filterDot} />
                  )}
                </TouchableOpacity>
              )}
              {headerLeftOfNewButton}
              {gridName && !hideConfigButton && (
                <TouchableOpacity style={styles.iconBtn} onPress={() => setConfigVisible(true)} activeOpacity={0.75}>
                  <MaterialCommunityIcons name="cog" size={20} color={selectedTheme.primary} />
                </TouchableOpacity>
              )}



              {showNewButton && onNewPress && (
                <TouchableOpacity
                  style={[styles.newBtn, { backgroundColor: selectedTheme.primary }]}
                  onPress={onNewPress}
                  activeOpacity={0.85}
                >
                  <MaterialCommunityIcons name="plus" size={18} color="#fff" />
                  <Text style={styles.newBtnText}>{newButtonLabel}</Text>
                </TouchableOpacity>
              )}

              {showImportButton && (
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={() => setImportModalVisible(true)}
                  activeOpacity={0.75}
                >
                  <MaterialCommunityIcons name="file-import-outline" size={20} color={selectedTheme.primary} />
                </TouchableOpacity>
              )}

              {downloadExcel && onDownloadExcel && (
                <TouchableOpacity
                  style={[styles.iconBtn, data.length === 0 && { opacity: 0.5 }]}
                  onPress={onDownloadExcel}
                  activeOpacity={0.75}
                  disabled={data.length === 0}
                >
                  <MaterialCommunityIcons name="file-excel-outline" size={20} color={data.length === 0 ? "#9CA3AF" : selectedTheme.primary} />
                </TouchableOpacity>
              )}

              {headerRight}
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.s }}>
            {onSearchChange ? (
              <View style={styles.searchBox}>
                <MaterialCommunityIcons name="magnify" size={18} color="#9CA3AF" />
                <TextInput
                  style={styles.searchInput}
                  placeholder={searchPlaceholder ? searchPlaceholder : c.search}
                  placeholderTextColor="#9CA3AF"
                  value={localSearch}
                  onChangeText={handleSearchChange}
                  returnKeyType="search"
                />
                {localSearch.length > 0 && (
                  <TouchableOpacity onPress={() => { setLocalSearch(''); onSearchChange?.(''); }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <MaterialCommunityIcons name="close-circle" size={16} color="#9CA3AF" />
                  </TouchableOpacity>
                )}
              </View>
            ) : <View style={{ flex: 1 }} />}
          </View>
        </View>
      )}
      {statusOptions && activeStatusId !== undefined && onStatusChange && !showStatusFilter && (
        <StatusTabs
          options={statusOptions}
          activeId={activeStatusId}
          onSelect={onStatusChange}
        />
      )}
      {filterComponent}

      {/* ─── Filter active indicator ─── */}
      {filterActive && (
        <View style={styles.filterActiveBar}>
          <MaterialCommunityIcons name="filter-check" size={14} color={selectedTheme.primary} />
          <Text style={[styles.filterActiveText, { color: selectedTheme.primary }]}>{c.filter_active}</Text>
          <TouchableOpacity onPress={onClearFilter} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.clearFilterText}>{c.clear}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ─── Date range active indicator ─── */}
      {showDateRange && isDateRangeActive && (
        <View style={styles.filterActiveBar}>
          <MaterialCommunityIcons name="calendar-check" size={14} color={selectedTheme.primary} />
          <Text style={[styles.filterActiveText, { color: selectedTheme.primary }]}>
            {moment(startDate).format('DD/MM/YYYY')} – {moment(endDate).format('DD/MM/YYYY')}
          </Text>
          <TouchableOpacity onPress={onDateRangeReset} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.clearFilterText}>{c.clear}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ─── Store active indicator ─── */}
      {showStoreFilter && selectedStoreId !== null && selectedStoreId !== undefined && (
        <View style={styles.filterActiveBar}>
          <MaterialCommunityIcons name="storefront" size={14} color={selectedTheme.primary} />
          <Text style={[styles.filterActiveText, { color: selectedTheme.primary }]}>
            {storeOptions.find(s => s.value == selectedStoreId)?.label || c.store || 'Store'}
          </Text>
          <TouchableOpacity
            onPress={() => {
              setTempStoreId(null);
              onStoreChange?.(null);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.clearFilterText}>{c.clear}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ─── Status active indicator ─── */}
      {showStatusFilter && selectedStatusId !== null && selectedStatusId !== undefined && selectedStatusId !== '' && (
        <View style={styles.filterActiveBar}>
          <MaterialCommunityIcons name="tag-outline" size={14} color={selectedTheme.primary} />
          <Text style={[styles.filterActiveText, { color: selectedTheme.primary }]}>
            {statusOptions?.find(s => s.id == selectedStatusId)?.name || c.status || 'Status'}
          </Text>
          <TouchableOpacity
            onPress={() => {
              setTempStatusId(null);
              onStatusChange?.(null);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.clearFilterText}>{c.clear}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ─── Record count ─── */}
      {!loading && totalRecords > 0 && (
        <View style={styles.countRow}>
          <Text style={styles.countText}>
            {c.showing || 'Showing'} {from}–{to} {c.of || 'of'} {totalRecords} {c.records || 'records'}
          </Text>
        </View>
      )}

      {/* ─── List ─── */}
      {loading ? (
        <View style={styles.skeletonList}>
          {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </View>
      ) : (
        <FlatList
          data={data}
          style={scrollEnabled ? { flex: 1 } : { flexGrow: 0 }}
          scrollEnabled={scrollEnabled}
          keyExtractor={keyExtractor ?? ((_, i) => String(i))}
          renderItem={({ item, index }) => renderCard ? renderCard(item, index, parsedConfig) : defaultRenderCard(item, index)}
          contentContainerStyle={[styles.listContent, !scrollEnabled && { paddingBottom: 0 }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={ListHeaderComponent}
          ListFooterComponent={ListFooterComponent}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[selectedTheme.primary]}
                tintColor={selectedTheme.primary}
              />
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="inbox-outline" size={56} color="#CBD5E1" />
              <Text style={styles.emptyText}>{emptyMessage ? emptyMessage : d.no_records_found}</Text>
            </View>
          }
        />
      )}

      {/* ─── Pagination ─── */}
      {!loading && pagination && totalPages > 1 && (
        <View style={styles.pagination}>
          <TouchableOpacity
            style={[styles.pageBtn, currentPage === 1 && styles.pageBtnDisabled]}
            onPress={() => onPageChange?.(currentPage - 1)}
            disabled={currentPage === 1}
            activeOpacity={0.75}
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={20}
              color={currentPage === 1 ? '#CBD5E1' : selectedTheme.primary}
            />
            <Text style={[styles.pageBtnText, { color: selectedTheme.primary }, currentPage === 1 && styles.pageBtnTextDisabled]}>Prev</Text>
          </TouchableOpacity>

          <View style={[styles.pageInfo, { backgroundColor: selectedTheme.primary }]}>
            <Text style={styles.pageInfoText}>{currentPage} / {totalPages}</Text>
          </View>

          <TouchableOpacity
            style={[styles.pageBtn, currentPage === totalPages && styles.pageBtnDisabled]}
            onPress={() => onPageChange?.(currentPage + 1)}
            disabled={currentPage === totalPages}
            activeOpacity={0.75}
          >
            <Text style={[styles.pageBtnText, { color: selectedTheme.primary }, currentPage === totalPages && styles.pageBtnTextDisabled]}>Next</Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color={currentPage === totalPages ? '#CBD5E1' : selectedTheme.primary}
            />
          </TouchableOpacity>
        </View>
      )}


      <GridConfigModal
        visible={configVisible}
        onHide={() => setConfigVisible(false)}
        columns={gridColumns}
        currentConfig={parsedConfig}
        onSave={handleSaveConfig}
        loading={gridConfigLoading}
      />

      {showImportButton && (
        <ImportDataModal
          visible={importModalVisible}
          onHide={() => setImportModalVisible(false)}
          title={importModalTitle || c.import_product || 'Import Product'}
          sampleFileName={sampleFileName}
          sampleAsset={sampleAsset}
          onImport={async (values) => {
            if (onImport) {
              const success = await onImport(values);
              if (success) setImportModalVisible(false);
              return success;
            }
            return false;
          }}
          isLoading={importLoading}
          isShowCompanyDD={isShowCompanyDD}
          isShowStoreDD={isShowStoreDD}
        />
      )}

      {/* ─── Date Range BottomModal ─── */}
      {showDateRange && (
        <BottomModal
          visible={dateRangeVisible}
          onHide={() => setDateRangeVisible(false)}
          title={c.select_date_range || 'Select Date Range'}
          onSubmit={() => {
            if (tempStartDate && tempEndDate) {
              if (moment(tempStartDate).isAfter(moment(tempEndDate))) {
                Toast.show({
                  type: 'error',
                  text1: 'Start date cannot be greater than end date',
                });
                return;
              }
              onDateRangeApply?.(tempStartDate, tempEndDate);
              setDateRangeVisible(false);
            } else {
              Toast.show({
                type: 'error',
                text1: 'Both dates must be selected',
              });
            }
          }}
          onCancel={() => {
            setTempStartDate('');
            setTempEndDate('');
            if (resolvedMinMaxDates.minDate && resolvedMinMaxDates.maxDate) {
              const startStr = moment(resolvedMinMaxDates.minDate).format('YYYY-MM-DD');
              const endStr = moment(resolvedMinMaxDates.maxDate).format('YYYY-MM-DD');
              onDateRangeApply?.(startStr, endStr);
            } else {
              onDateRangeReset?.();
            }
            setDateRangeVisible(false);
          }}
          submitLabel={c.apply || 'Apply'}
          cancelLabel={c.reset || 'Reset'}
        >
          <View style={styles.dateRangeBody}>
            <View style={styles.presetGrid}>
              {[
                { label: c.today || 'Today', key: 'today' },
                { label: c.this_week || 'This Week', key: 'thisWeek' },
                { label: c.last_week || 'Last Week', key: 'lastWeek' },
                { label: c.this_month || 'This Month', key: 'thisMonth' },
                { label: c.last_month || 'Last Month', key: 'lastMonth' },
                { label: c.custom || 'Custom', key: 'custom' },
              ].map((preset) => {
                const active = activePreset === preset.key;
                const disabled = isPresetDisabled(preset.key);
                return (
                  <TouchableOpacity
                    key={preset.key}
                    onPress={() => !disabled && applyPreset(preset.key)}
                    disabled={disabled}
                    style={[
                      styles.presetPill,
                      active && {
                        backgroundColor: selectedTheme.primary,
                        borderColor: selectedTheme.primary,
                      },
                      disabled && {
                        opacity: 0.4,
                        backgroundColor: '#F3F4F6',
                        borderColor: '#E5E7EB',
                      }
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetPillText,
                        active && styles.presetPillTextActive,
                        disabled && { color: '#9CA3AF' }
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.datePickerRow}>
              <View style={{ flex: 1 }}>
                <SimpliDateTimePicker
                  label={c.start_date || 'Start Date'}
                  placeholder={c.select_start_date || 'Select start date'}
                  value={tempStartDate}
                  onChange={handleStartDateChange}
                  mode="date"
                  minimumDate={resolvedMinMaxDates.minDate || DATE_RANGE_MIN}
                  maximumDate={resolvedMinMaxDates.maxDate}
                />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <SimpliDateTimePicker
                  label={c.end_date || 'End Date'}
                  placeholder={c.select_end_date || 'Select end date'}
                  value={tempEndDate}
                  onChange={handleEndDateChange}
                  mode="date"
                  minimumDate={resolvedMinMaxDates.minDate || DATE_RANGE_MIN}
                  maximumDate={resolvedMinMaxDates.maxDate}
                />
              </View>
            </View>
          </View>
        </BottomModal>
      )}

      {/* ─── Store selection BottomModal ─── */}
      {showStoreFilter && (
        <BottomModal
          visible={storeFilterVisible}
          onHide={() => setStoreFilterVisible(false)}
          title={c.select_store || 'Select Store'}
          onSubmit={() => {
            onStoreChange?.(tempStoreId);
            setStoreFilterVisible(false);
          }}
          onCancel={() => {
            setTempStoreId(null);
            onStoreChange?.(null);
            setStoreFilterVisible(false);
          }}
          submitLabel={c.apply || 'Apply'}
          cancelLabel={c.reset || 'Reset'}
        >
          <CustomDropdown
            label={c.store || 'Store'}
            placeholder={c.select_store || 'Select Store'}
            options={storeOptions}
            value={tempStoreId}
            onSelect={(val) => setTempStoreId(val)}
            showClear={true}
            searchable={true}
          />
        </BottomModal>
      )}

      {/* ─── Status selection BottomModal ─── */}
      {showStatusFilter && (
        <BottomModal
          visible={statusFilterVisible}
          onHide={() => setStatusFilterVisible(false)}
          title={c.select_status || 'Select Status'}
          onSubmit={() => {
            onStatusChange?.(tempStatusId);
            setStatusFilterVisible(false);
          }}
          onCancel={() => {
            setTempStatusId(null);
            onStatusChange?.(null);
            setStatusFilterVisible(false);
          }}
          submitLabel={c.apply || 'Apply'}
          cancelLabel={c.reset || 'Reset'}
        >
          <CustomDropdown
            label={c.status || 'Status'}
            placeholder={c.select_status || 'Select Status'}
            options={statusOptions || []}
            optionLabel="name"
            optionValue="id"
            value={tempStatusId}
            onSelect={(val) => setTempStatusId(val)}
            showClear={true}
            searchable={true}
          />
        </BottomModal>
      )}

      <ConfirmDialog
        visible={internalConfirmVisible}
        message={c.delete_confirm_message || 'Are you sure you want to delete this item?'}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setInternalConfirmVisible(false);
          setPendingAction(null);
        }}
        type="delete"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  headerRow: {
    flexDirection: 'column',
    paddingHorizontal: theme.spacing.m,
    paddingVertical: theme.spacing.s,
    gap: theme.spacing.s,
    backgroundColor: theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: 10,
    paddingHorizontal: theme.spacing.s,
    height: 40,
    gap: 6,
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.onSurface,
    paddingVertical: 0,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  iconBtnActive: {
    borderColor: theme.colors.primary,
    backgroundColor: '#f0fdf9',
  },
  filterDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: theme.colors.primary,
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minHeight: 38,
    width: 100,
  },
  newBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 11,
    textAlign: 'center',
    flexShrink: 1,
    lineHeight: 13,
  },
  filterActiveBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.m,
    paddingVertical: 6,
    backgroundColor: '#f0fdf9',
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#a7f3d0',
  },
  filterActiveText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.primary,
    fontWeight: '500',
  },
  clearFilterText: {
    fontSize: 12,
    color: theme.colors.error,
    fontWeight: '600',
  },
  countRow: {
    paddingHorizontal: theme.spacing.m,
    paddingVertical: 6,
  },
  countText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  listContent: {
    paddingTop: theme.spacing.s,
    paddingBottom: theme.spacing.xl,
  },
  skeletonList: {
    padding: theme.spacing.m,
    gap: theme.spacing.s,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyText: {
    marginTop: theme.spacing.m,
    fontSize: 15,
    color: '#94A3B8',
    textAlign: 'center',
    fontWeight: '500',
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.m,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: theme.colors.outline,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: theme.spacing.s,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.spacing.s,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  pageBtnDisabled: {
    opacity: 0.5,
  },
  pageBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  pageBtnTextDisabled: {
    color: '#CBD5E1',
  },
  pageInfo: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.s,
    paddingVertical: theme.spacing.s,
    borderRadius: theme.spacing.s,
  },
  pageInfoText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.onSurface,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  headerImageContainer: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  checkboxContainer: {
    paddingRight: theme.spacing.s,
    justifyContent: 'center',
  },
  headerCheckbox: {
    paddingRight: 4,
  },
  dateRangeBody: {
    gap: 8,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  presetPill: {
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetPillText: {
    color: theme.colors.onSurface,
    fontWeight: '600',
    fontSize: 12,
  },
  presetPillTextActive: {
    color: '#FFFFFF',
  },
  datePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
});

// Skeleton styles
const skelStyles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.background,
    borderRadius: 14,
    padding: theme.spacing.m,
    marginBottom: theme.spacing.s,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.s,
  },
  titleBar: {
    height: 16,
    width: '55%',
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
  },
  badge: {
    height: 22,
    width: 60,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.s,
    marginBottom: theme.spacing.xs,
  },
  halfBar: {
    flex: 1,
    height: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
  },
});

export default CommonDataTable;
