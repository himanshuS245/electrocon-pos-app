import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { Checkbox } from 'react-native-paper';
import { RichEditor, RichToolbar, actions } from 'react-native-pell-rich-editor';

import BottomModal from '@components/BottomModal';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { theme } from '@theme';
import { termsTypeOptions } from '@constants/common-constants';
import { CommonStyles } from '@/src/styles/common-styles';

import {
  singleTermsConditionData,
  createTermsConditionAction,
  updateTermsConditionAction,
} from '../termsConditionSlice';

interface TermsConditionEditModalProps {
  visible: boolean;
  onHide: () => void;
  editMode: string;
  isEdit: boolean;
  editId: number | null;
  onSuccess: () => void;
}

const TermsConditionEditModal: React.FC<TermsConditionEditModalProps> = ({
  visible,
  onHide,
  editMode,
  isEdit,
  editId,
  onSuccess,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('tearms_condition'));
  const tcData = useSelector(singleTermsConditionData);
  const richText = useRef<RichEditor>(null);

  const [loading, setLoading] = useState(false);
  const [termsName, setTermsName] = useState('');
  const [termsText, setTermsText] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ terms_name?: string; terms_text?: string; types?: string }>({});

  // Populate form when editing
  useEffect(() => {
    if (visible) {
      if (isEdit && tcData) {
        setTermsName(tcData.terms_name || '');
        setTermsText(tcData.terms_text || '');
        // Handle comma separated string to array
        const types = tcData.type ? tcData.type.split(',').map((s: string) => s.trim()) : [];
        setSelectedTypes(types);
      } else {
        resetForm();
      }
    }
  }, [visible, isEdit, tcData]);

  const resetForm = () => {
    setTermsName('');
    setTermsText('');
    setSelectedTypes([]);
    setErrors({});
  };

  const toggleType = (value: string) => {
    if (editMode === 'view') return;
    setSelectedTypes((prev) =>
      prev.includes(value) ? prev.filter((t) => t !== value) : [...prev, value]
    );
    if (errors.types) setErrors((prev) => ({ ...prev, types: undefined }));
  };

  const validate = () => {
    const newErrors: { terms_name?: string; terms_text?: string; types?: string } = {};
    if (!termsName.trim()) newErrors.terms_name = 'Terms Title is required';
    else if (termsName.trim().length < 3) newErrors.terms_name = 'Terms Title must be at least 3 characters';

    if (!termsText.trim() || termsText.trim() === '<p><br></p>') newErrors.terms_text = 'Terms and Conditions text is required';
    if (selectedTypes.length === 0) newErrors.types = 'Select at least one type';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    dispatch(setGlobalLoading(true));
    setLoading(true);
    try {
      const values = {
        terms_name: termsName.trim(),
        terms_text: termsText.trim(),
        type: selectedTypes.join(','),
      };

      let res: any;
      if (isEdit && editId) {
        res = await dispatch(updateTermsConditionAction({ id: editId, data: values }));
      } else {
        res = await dispatch(createTermsConditionAction(values));
      }

      const action = isEdit ? updateTermsConditionAction : createTermsConditionAction;
      if (action.fulfilled.match(res)) {
        Toast.show({
          type: 'success',
          text1: isEdit ? 'Terms updated successfully' : 'Terms created successfully',
        });
        resetForm();
        onSuccess();
      } else {
        const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to save terms');
        Toast.show({ type: 'error', text1: errorMsg });
      }
    } finally {
      setLoading(false);
      dispatch(setGlobalLoading(false));
    }
  };

  const handleCancel = () => {
    resetForm();
    onHide();
  };

  return (
    <BottomModal
      visible={visible}
      onHide={handleCancel}
      title={(isEdit && editMode === "edit") ? (t?.edit_terms_condition || 'Edit Terms') : editMode === 'view' ? (t?.view_terms_condition || 'View Terms') : (t?.new_terms_condition || 'New Terms')}
      showFooter={editMode !== 'view'}
      onSubmit={handleSubmit}
      onCancel={handleCancel}
      loading={loading}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
      >
        {/* Terms Name (Title) */}
        <View style={styles.formGroup}>
          <Text style={CommonStyles.fieldLabel}>
            {t?.terms_name || 'Title'}<Text style={styles.required}> *</Text>
          </Text>
          <TextInput
            style={[styles.input, errors.terms_name ? CommonStyles.inputError : undefined, editMode === 'view' && CommonStyles.disabledInput]}
            placeholder={t?.enter_terms_text || 'Enter Terms and Conditions Title'}
            placeholderTextColor="#9CA3AF"
            value={termsName}
            editable={editMode !== 'view'}
            onChangeText={(v) => {
              setTermsName(v);
              if (errors.terms_name) setErrors((prev) => ({ ...prev, terms_name: undefined }));
            }}
            maxLength={50}
          />
          {errors.terms_name ? <Text style={CommonStyles.errorText}>{errors.terms_name}</Text> : null}
        </View>

        {/* Type Checkboxes */}
        <View style={styles.formGroup}>
          <Text style={CommonStyles.fieldLabel}>
            {t?.type || 'Select Type'}<Text style={styles.required}> *</Text>
          </Text>
          <View style={CommonStyles.checkboxContainer}>
            {termsTypeOptions.map((option) => (
              <View key={option.value} style={CommonStyles.checkboxRow}>
                <Checkbox.Android
                  status={selectedTypes.includes(option.value) ? 'checked' : 'unchecked'}
                  onPress={() => toggleType(option.value)}
                  color={theme.colors.primary}
                  disabled={editMode === 'view'}
                />
                <Text
                  style={[CommonStyles.checkboxLabel, editMode === 'view' && CommonStyles.disabledText]}
                  onPress={() => toggleType(option.value)}
                >
                  {option.label}
                </Text>
              </View>
            ))}
          </View>
          {errors.types ? <Text style={CommonStyles.errorText}>{errors.types}</Text> : null}
        </View>

        {/* Terms Text (Rich Editor) */}
        <View style={styles.formGroup}>
          <Text style={CommonStyles.fieldLabel}>
            {t?.terms_text || 'Terms and Conditions'}<Text style={styles.required}> *</Text>
          </Text>

          <View style={[
            CommonStyles.editorWrapper,
            errors.terms_text ? CommonStyles.inputError : undefined,
            editMode === 'view' && CommonStyles.disabledEditorWrapper
          ]}>
            {editMode !== 'view' && (
              <RichToolbar
                editor={richText}
                actions={[
                  actions.setBold,
                  actions.setItalic,
                  actions.setUnderline,
                  actions.insertOrderedList,
                  actions.insertBulletsList,
                  actions.insertLink,
                  actions.undo,
                  actions.redo,
                ]}
                iconTint={theme.colors.onSurface}
                selectedIconTint={theme.colors.primary}
                disabledIconTint="#D1D5DB"
                style={CommonStyles.richToolbar}
              />
            )}

            <RichEditor
              disabled={editMode === 'view'}
              ref={richText}
              initialContentHTML={termsText}
              onChange={(html) => {
                setTermsText(html);
                if (errors.terms_text) setErrors((prev) => ({ ...prev, terms_text: undefined }));
              }}
              placeholder={t?.enter_terms_text || 'Enter Terms and Conditions'}
              style={CommonStyles.richEditor}
              editorStyle={{
                backgroundColor: editMode === 'view' ? '#F9FAFB' : theme.colors.surface,
                color: theme.colors.onSurface,
                placeholderColor: '#9CA3AF',
              }}
              initialHeight={180}
            />
          </View>
          {errors.terms_text ? <Text style={CommonStyles.errorText}>{errors.terms_text}</Text> : null}
        </View>
      </ScrollView>
    </BottomModal>
  );
};

const styles = StyleSheet.create({
  formGroup: {
    ...CommonStyles.formGroupLarge,
  },
  required: {
    color: theme.colors.error,
  },
  input: {
    ...CommonStyles.filterInput,
    height: 48,
  },
});

export default TermsConditionEditModal;
