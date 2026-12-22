import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import Toast from 'react-native-toast-message';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import { TextInput, Checkbox, Card, HelperText } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppDispatch } from '@/src/store';
import {
  createPermissionTemplate,
  updatePermissionTemplate,
  fetchSinglePermissionTemplate,
  clearSingleTemplate,
  selectSinglePermissionTemplate,
} from '@/src/screens/permission_template/permissionTemplateSlice';
import { currentScreenLangData, userTheme, setGlobalLoading } from '@/src/store/slices/themeSlice';
import { createValidationSchema } from '@/src/constants/validations';
import permissionsMaster, { getAllPermissionCodes } from '@/src/constants/permission-constants';
import usePermission from '@/src/hooks/use-permission';
import { permissionTemplateService } from '@/src/screens/permission_template/permissionTemplateService';
import { theme as globalTheme } from '@theme';
import PageContainer from '@/src/components/PageContainer';
import ROUTES from '@/src/constants/route-constants';
import { CommonStyles } from '@/src/styles/common-styles';

const MAIN_PERMISSIONS = ['view', 'add', 'edit', 'delete'];

const PermissionTemplateForm = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isEdit = !!id;

  const t = useSelector(currentScreenLangData('permission_templates'));
  const c = useSelector(currentScreenLangData('common'));
  const pa = useSelector(currentScreenLangData('permission_actions')) || {};
  const selectedTheme = useSelector(userTheme);
  const { data: editData } = useSelector(selectSinglePermissionTemplate);

  const { superAdminPermissions: initialSuperAdminPerms } = usePermission();
  const [superAdminPerms, setSuperAdminPerms] = useState<string[]>(() => initialSuperAdminPerms || []);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [selectedPermissions, setSelectedPermissions] = useState<Set<number>>(new Set());

  // Fetch fresh super admin permissions if strictly checking (bypass !== false means consider bypass true)
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_BYPASS_SUPER_ADMIN !== 'false') {
      setSuperAdminPerms(getAllPermissionCodes());
      return;
    }

    (async () => {
      try {
        const res = await permissionTemplateService.getSuperAdminPermissions();
        if (res?.data && res.data.permissions !== undefined) {
          if (res.data.permissions) {
            const codes = String(res.data.permissions).split(',').map((p: string) => p.trim()).filter(Boolean);
            setSuperAdminPerms(codes);
          } else {
            setSuperAdminPerms([]);
          }
        }
      } catch (err) {
        console.warn('Failed to fetch super admin permissions:', err);
      }
    })();
  }, []);

  // Filter modules based on Super Admin permissions when bypass is false
  const filteredModules = useMemo(() => {
    // If EXPO_PUBLIC_BYPASS_SUPER_ADMIN is not in env or not 'false', display all modules
    if (process.env.EXPO_PUBLIC_BYPASS_SUPER_ADMIN !== 'false') {
      return permissionsMaster.modules;
    }

    const allowedCodes = new Set((superAdminPerms || []).map(String));
    if (allowedCodes.size === 0) return [];

    return permissionsMaster.modules
      .map((m: any) => {
        const allowedPerms = Object.fromEntries(
          Object.entries(m.permissions).filter(([, code]) =>
            allowedCodes.has(String(code))
          )
        );
        return {
          ...m,
          permissions: allowedPerms,
        };
      })
      .filter((m: any) => Object.keys(m.permissions).length > 0);
  }, [superAdminPerms]);

  const validationSchema = useMemo(() => createValidationSchema(['template_name']), []);

  const formik = useFormik({
    initialValues: {
      template_name: '',
      is_active: 1,
    },
    validationSchema,
    onSubmit: async (values) => {
      const payload = {
        ...values,
        permissions: Array.from(selectedPermissions).join(','),
      };

      dispatch(setGlobalLoading(true));
      try {
        let res;
        if (isEdit) {
          res = await dispatch(updatePermissionTemplate({ id: id as string, payload }));
        } else {
          res = await dispatch(createPermissionTemplate(payload));
        }

        if (res.meta.requestStatus === 'fulfilled') {
          Toast.show({ type: 'success', text1: `Template ${isEdit ? 'updated' : 'created'} successfully` });
          router.replace(ROUTES.MAIN.PERMISSION_TEMPLATE as any);
        } else {
          Toast.show({ type: 'error', text1: res.payload as string || 'Operation failed' });
        }
      } catch (error: any) {
        Toast.show({ type: 'error', text1: error?.message || 'An unexpected error occurred' });
      } finally {
        dispatch(setGlobalLoading(false));
      }
    },
  });

  useEffect(() => {
    const initFetch = async () => {
      if (isEdit) {
        dispatch(setGlobalLoading(true));
        try {
          await dispatch(fetchSinglePermissionTemplate(id as string));
        } finally {
          dispatch(setGlobalLoading(false));
        }
      }
    };
    initFetch();
    return () => {
      dispatch(clearSingleTemplate());
    };
  }, [dispatch, id, isEdit]);

  useEffect(() => {
    if (editData) {
      formik.setValues({
        template_name: editData.template_name || '',
        is_active: editData.is_active || 1,
      });
      if (editData.permissions) {
        const perms = editData.permissions.split(',').map(Number);
        setSelectedPermissions(new Set(perms));
      }
    }
  }, [editData]);

  const toggleModule = (moduleKey: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [moduleKey]: !prev[moduleKey],
    }));
  };

  const togglePermission = (permId: number, module: any, actionKey: string) => {
    const newSelected = new Set(selectedPermissions);
    if (newSelected.has(permId)) {
      newSelected.delete(permId);
      // If unchecking "view", should we uncheck all? 
      // (React logic: only view is auto-checked when action is checked)
    } else {
      newSelected.add(permId);
      // Action -> View logic
      if (actionKey !== 'view' && module.permissions.view) {
        newSelected.add(module.permissions.view);
      }
    }
    setSelectedPermissions(newSelected);
  };

  const toggleModuleAll = (module: any) => {
    const newSelected = new Set(selectedPermissions);
    const modulePerms = Object.values(module.permissions) as number[];
    const allSelected = modulePerms.every((p) => newSelected.has(p));

    if (allSelected) {
      modulePerms.forEach((p) => newSelected.delete(p));
    } else {
      modulePerms.forEach((p) => newSelected.add(p));
    }
    setSelectedPermissions(newSelected);
  };

  const toggleAll = () => {
    const allPerms: number[] = [];
    filteredModules.forEach((m: any) => {
      Object.values(m.permissions).forEach((p) => allPerms.push(p as number));
    });

    const areAllSelected = allPerms.length > 0 && allPerms.every((p) => selectedPermissions.has(p));
    if (areAllSelected) {
      setSelectedPermissions(new Set());
    } else {
      setSelectedPermissions(new Set(allPerms));
    }
  };

  const renderModuleCard = (module: any, index: number) => {
    const moduleKey = `${module.code}_${module.name || index}`;
    const isExpanded = !!expandedModules[moduleKey];
    const modulePerms = Object.values(module.permissions) as number[];
    const selectedInModule = modulePerms.filter((p) => selectedPermissions.has(p)).length;
    const isAllChecked = selectedInModule === modulePerms.length;
    const isIndeterminate = selectedInModule > 0 && selectedInModule < modulePerms.length;

    const extraPermKeys = Object.keys(module.permissions).filter(k => !MAIN_PERMISSIONS.includes(k));

    return (
      <Card key={moduleKey} style={styles.moduleCard}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => toggleModule(moduleKey)}
          style={styles.cardHeader}
        >
          <View style={styles.headerLeft}>
            <Checkbox.Android
              status={isAllChecked ? 'checked' : isIndeterminate ? 'indeterminate' : 'unchecked'}
              onPress={() => toggleModuleAll(module)}
              color={selectedTheme.primary}
            />
            <View>
              <Text style={styles.moduleName}>{module.name}</Text>
              <Text style={styles.moduleMeta}>
                {selectedInModule} / {modulePerms.length} permissions
              </Text>
            </View>
          </View>
          <MaterialCommunityIcons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={24}
            color="#6B7280"
          />
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.cardContent}>
            <View style={CommonStyles.permissionGrid}>
              {MAIN_PERMISSIONS.map((key) => {
                const permId = module.permissions[key];
                if (!permId) return null;
                return (
                  <TouchableOpacity
                    key={key}
                    style={CommonStyles.permissionGridItem}
                    onPress={() => togglePermission(permId, module, key)}
                  >
                    <Checkbox.Android
                      status={selectedPermissions.has(permId) ? 'checked' : 'unchecked'}
                      onPress={() => togglePermission(permId, module, key)}
                      color={selectedTheme.primary}
                    />
                    <Text style={styles.permLabel}>{pa[key] || key}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {extraPermKeys.length > 0 && (
              <View style={styles.extraSection}>
                <Text style={styles.sectionTitle}>{pa.additional_permissions || 'Additional'}</Text>
                <View style={CommonStyles.permissionGrid}>
                  {extraPermKeys.map((key) => {
                    const permId = module.permissions[key];
                    return (
                      <TouchableOpacity
                        key={key}
                        style={CommonStyles.permissionGridItem}
                        onPress={() => togglePermission(permId, module, key)}
                      >
                        <Checkbox.Android
                          status={selectedPermissions.has(permId) ? 'checked' : 'unchecked'}
                          onPress={() => togglePermission(permId, module, key)}
                          color={selectedTheme.primary}
                        />
                        <Text style={styles.permLabel}>{pa[key] || key.replace(/_/g, ' ')}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        )}
      </Card>
    );
  };


  return (
    <PageContainer
      title={isEdit ? (t.edit_permission_template) : t.new_permission_template} onSubmit={() => formik.handleSubmit()} isSubmitLoading={formik.isSubmitting}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        <View style={CommonStyles.formGroupLarge}>
          <TextInput
            label={t.template_name || 'Template Name'}
            value={formik.values.template_name}
            onChangeText={formik.handleChange('template_name')}
            onBlur={formik.handleBlur('template_name')}
            error={formik.touched.template_name && !!formik.errors.template_name}
            mode="outlined"
            style={CommonStyles.input}
          />
          {formik.touched.template_name && formik.errors.template_name && (
            <HelperText type="error">{formik.errors.template_name}</HelperText>
          )}
        </View>

        <View style={CommonStyles.sectionHeaderRow}>
          <Text style={styles.headerTitle}>{t.permissions}</Text>
          <TouchableOpacity onPress={toggleAll} style={CommonStyles.checkRow}>
            <Checkbox.Android
              status={
                filteredModules.length > 0 &&
                filteredModules.every((m: any) =>
                  Object.values(m.permissions).every((p) => selectedPermissions.has(p as number))
                )
                  ? 'checked'
                  : 'unchecked'
              }
              onPress={toggleAll}
              color={selectedTheme.primary}
            />
            <Text style={styles.checkAllText}>{t.check_all}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.moduleList}>
          {filteredModules.map(renderModuleCard)}
        </View>
      </ScrollView>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  scrollContainer: {
    ...CommonStyles.screenContent,
    paddingBottom: 40,
  },
  headerTitle: {
    ...CommonStyles.sectionTitle,
  },
  checkAllText: {
    ...CommonStyles.mutedText,
  },
  moduleList: {
    gap: globalTheme.spacing.m,
  },
  moduleCard: {
    ...CommonStyles.surfaceCard,
  },
  cardHeader: {
    ...CommonStyles.sectionHeaderRow,
    padding: globalTheme.spacing.s,
    backgroundColor: '#F9FAFB',
    marginBottom: 0,
  },
  headerLeft: {
    ...CommonStyles.checkRow,
    ...CommonStyles.flex1,
  },
  moduleName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  moduleMeta: {
    ...CommonStyles.metaText,
  },
  cardContent: {
    padding: globalTheme.spacing.m,
    ...CommonStyles.subtleDivider,
  },
  permLabel: {
    fontSize: 14,
    color: '#374151',
    flexShrink: 1,
  },
  extraSection: {
    ...CommonStyles.sectionBlock,
    ...CommonStyles.subtleDivider,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#6B7280',
    marginBottom: globalTheme.spacing.s,
    textTransform: 'uppercase',
  },
});

export default PermissionTemplateForm;
