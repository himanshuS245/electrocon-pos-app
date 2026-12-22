import React, { useState, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@theme';
import { useDispatch, useSelector } from 'react-redux';
import { userTheme, currentScreenLangData, uomDDData, fetchUomConversionDetail, AppDispatch, deleteProductUomAction } from '@store';
import { Button, IconButton, Modal, Portal, Card } from 'react-native-paper';
import CustomDropdown from '@/src/components/CustomDropdown';
import Toast from 'react-native-toast-message';
import InputNumber from '@/src/components/InputNumber';
import { createValidationSchema } from '@/src/constants/validations';
import { Utils } from '@/src/constants/utils';
import ConfirmDialog from '@/src/components/ConfirmDialog';
import { CommonStyles } from '@/src/styles/common-styles';

interface UomLink {
  link_uom_id: number | string;
  product_uom_factor: number | string;
  uom_code?: string;
  product_uom_id?: number | null;
  [key: string]: any; // Allow other backend fields like product_id, variant_id
}

interface UomConfigurationProps {
  baseUomId: number | string | null;
  allowUoms: UomLink[];
  onBaseUomChange: (id: number | string) => void;
  onAllowUomsChange: (links: UomLink[]) => void;
  errors?: any;
  touched?: any;
  isEdit?: boolean;
  required?: boolean;
}

const UomConfiguration: React.FC<UomConfigurationProps> = ({
  baseUomId,
  allowUoms = [],
  onBaseUomChange,
  onAllowUomsChange,
  errors,
  touched,
  isEdit = false,
  required = false,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const selectedTheme = useSelector(userTheme);
  const t = useSelector(currentScreenLangData('uom')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const uoms = useSelector(uomDDData) || [];

  const [modalVisible, setModalVisible] = useState(false);
  const [newLink, setNewLink] = useState<UomLink>({ link_uom_id: '', product_uom_factor: 1 });
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // Server-side deletion state
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [deletingLinkIndex, setDeletingLinkIndex] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleBaseUomChange = (id: number | string) => {
    onBaseUomChange(id);
    onAllowUomsChange([]); // Clear all linked UOMs on base UOM change
  };

  const handleLinkUomSelect = async (val: number | string) => {
    setNewLink({ ...newLink, link_uom_id: val });
    if (baseUomId && val) {
      try {
        const res = await dispatch(fetchUomConversionDetail({
          from_uom_id: baseUomId as string,
          to_uom_id: val as string
        }));

        if (res.meta.requestStatus === 'fulfilled') {
          const detail = (res.payload as any)?.data?.[0];
          if (detail && detail.conversion_factor) {
            setNewLink(prev => ({ ...prev, product_uom_factor: detail.conversion_factor }));
          }
        }
      } catch (error) {
      }
    }
  };

  const handleAddLink = () => {
    if (!newLink.link_uom_id) {
      Toast.show({ type: 'error', text1: 'Please select a UOM' });
      return;
    }

    if (Number(newLink.product_uom_factor) <= 0) {
      Toast.show({ type: 'error', text1: 'Conversion factor must be greater than zero.' });
      return;
    }

    const selectedUom = uoms.find((u: any) => u.uom_id === newLink.link_uom_id);
    const updatedLinks = [...allowUoms];
    const linkData = { ...newLink, uom_code: selectedUom?.uom_code };

    if (editingIndex !== null) {
      updatedLinks[editingIndex] = linkData;
      setEditingIndex(null);
    } else {
      updatedLinks.push(linkData);
    }

    onAllowUomsChange(updatedLinks);
    setNewLink({ link_uom_id: '', product_uom_factor: 1 });
    setModalVisible(false);
  };

  const handleEditLink = (index: number) => {
    const link = allowUoms[index];
    setNewLink({ ...link });
    setEditingIndex(index);
    setModalVisible(true);
  };

  const handleRemovePress = (index: number) => {
    const link = allowUoms[index];
    if (link.product_uom_id) {
      setDeletingLinkIndex(index);
      setConfirmVisible(true);
    } else {
      // New link, delete directly
      const updated = [...allowUoms];
      updated.splice(index, 1);
      onAllowUomsChange(updated);
    }
  };

  const onConfirmDelete = async () => {
    if (deletingLinkIndex === null) return;
    const link = allowUoms[deletingLinkIndex];
    if (!link.product_uom_id) return;

    try {
      setIsDeleting(true);
      const res = await dispatch(deleteProductUomAction(link.product_uom_id));
      if (res.meta.requestStatus === 'fulfilled') {
        const updated = [...allowUoms];
        updated.splice(deletingLinkIndex, 1);
        onAllowUomsChange(updated);
        Toast.show({ type: 'success', text1: 'UOM removed successfully' });
      } else {
        Toast.show({ type: 'error', text1: 'Failed to remove UOM' });
      }
    } catch (error) {
    } finally {
      setIsDeleting(false);
      setConfirmVisible(false);
      setDeletingLinkIndex(null);
    }
  };

  const uomOptions = useMemo(() => uoms.map((u: any) => ({ label: u.uom_code, value: u.uom_id })), [uoms]);

  const filteredUomOptions = useMemo(() => {
    return uomOptions.filter(o => {
      // Exclude base UOM
      if (o.value === baseUomId) return false;
      // Exclude already added links (unless we are editing that specific link)
      const isAlreadyAdded = allowUoms.some((l, idx) => l.link_uom_id === o.value && idx !== editingIndex);
      return !isAlreadyAdded;
    });
  }, [uomOptions, baseUomId, allowUoms, editingIndex]);

  // Check if current newLink selection allows decimals
  const selectedLinkUom = useMemo(() => uoms.find((u: any) => u.uom_id === newLink.link_uom_id), [uoms, newLink.link_uom_id]);
  const isDecimalAllowed = selectedLinkUom?.is_decimal_allow === 1;

  const handleFactorChange = (val: string) => {
    setNewLink({ ...newLink, product_uom_factor: val });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>{t.uom_configuration || 'UOM Configuration'}</Text>

      <View style={CommonStyles.formGroup}>
        <Text style={CommonStyles.fieldLabel}>{t.base_uom || 'Base UOM'} {required && <Utils.StarDisplay />}</Text>
        <CustomDropdown
          options={uomOptions}
          value={baseUomId}
          onSelect={handleBaseUomChange}
          placeholder={t.base_uom}
          searchable
          disabled={isEdit && !!baseUomId}
        />
        {touched?.base_uom_id && errors?.base_uom_id && (
          <Text style={styles.errorText}>{errors.base_uom_id}</Text>
        )}
      </View>

      {/* Linked UOMs List */}
      <View style={styles.linkedHeader}>
        <View></View>
        <TouchableOpacity
          style={[styles.addBtn, { borderColor: selectedTheme.primary }]}
          onPress={() => {
            if (!baseUomId) {
              Toast.show({ type: 'info', text1: 'Please select a Base UOM first.' });
              return;
            }
            setEditingIndex(null);
            setNewLink({ link_uom_id: '', product_uom_factor: 1 });
            setModalVisible(true);
          }}
        >
          <MaterialCommunityIcons name="plus" size={16} color={selectedTheme.primary} />
          <Text style={[styles.addBtnText, { color: selectedTheme.primary }]}>{c.add || 'Add'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.linksContainer}>
        {allowUoms?.length > 0 && allowUoms?.map((link, index) => (
          <Card key={index} style={styles.linkCard}>
            <View style={styles.linkRow}>
              <View style={styles.linkInfo}>
                <Text style={styles.linkMainText}>{link.uom_code || uoms.find((u: any) => u.uom_id === link.link_uom_id)?.uom_code}</Text>
                <Text style={styles.linkSubText}>Factor: {link.product_uom_factor}</Text>
              </View>
              <View style={styles.actions}>
                <IconButton
                  icon="pencil-outline"
                  iconColor={selectedTheme.primary}
                  size={20}
                  onPress={() => handleEditLink(index)}
                  style={{ margin: 0 }}
                />
                <IconButton
                  icon="delete-outline"
                  iconColor={theme.colors.error}
                  size={20}
                  onPress={() => handleRemovePress(index)}
                  style={{ margin: 0 }}
                />
              </View>
            </View>
          </Card>
        ))}
      </View>

      {/* Add Linked UOM Modal */}
      <Portal>
        <Modal
          visible={modalVisible}
          onDismiss={() => { setModalVisible(false); setEditingIndex(null); }}
          contentContainerStyle={styles.modalContent}
        >
          <Text style={styles.modalTitle}>{editingIndex !== null ? t.edit_linked_uom || 'Edit Linked UOM' : t.add_linked_uom}</Text>

          <View style={CommonStyles.formGroup}>
            <Text style={CommonStyles.fieldLabel}>{t.select_uom}</Text>
            <CustomDropdown
              options={filteredUomOptions}
              value={newLink.link_uom_id}
              onSelect={handleLinkUomSelect}
              placeholder={t.select_uom}
              searchable
            />
          </View>

          <InputNumber
            label={t.factor || 'Factor'}
            value={newLink.product_uom_factor === 0 ? '' : String(newLink.product_uom_factor)}
            onChangeText={handleFactorChange}
            allowDecimal={isDecimalAllowed}
            mode="outlined"
            style={styles.modalInput}
            error={Number(newLink.product_uom_factor) <= 0}
            placeholder="Enter conversion factor"
          />
          {Number(newLink.product_uom_factor) <= 0 && <Text style={styles.errorText}>Factor must be greater than 0</Text>}

          <View style={styles.modalActions}>
            <Button onPress={() => { setModalVisible(false); setEditingIndex(null); }} textColor="#64748B">{c.cancel}</Button>
            <Button
              mode="contained"
              onPress={handleAddLink}
              style={{ backgroundColor: selectedTheme.primary }}
              disabled={!newLink.link_uom_id || Number(newLink.product_uom_factor) <= 0}
            >
              {editingIndex !== null ? c.update || 'Update' : c.add}
            </Button>
          </View>
        </Modal>
      </Portal>

      <ConfirmDialog
        visible={confirmVisible}
        type="delete"
        message={c.delete_confirm_message || 'Are you sure you want to delete this UOM permanently?'}
        loading={isDeleting}
        onConfirm={onConfirmDelete}
        onCancel={() => setConfirmVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: theme.spacing.m,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.secondary,
    marginBottom: theme.spacing.s,
  },
  linkedHeader: {
    ...CommonStyles.rowSpaceBetween,
    marginBottom: theme.spacing.s,
  },
  addBtn: {
    ...CommonStyles.rowAlignCenter,
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  linksContainer: {
    gap: 8,
  },
  linkCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    elevation: 0,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    paddingVertical: 2,
  },
  linkInfo: {
    flex: 1,
  },
  linkMainText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  linkSubText: {
    fontSize: 12,
    color: '#64748B',
  },
  actions: {
    ...CommonStyles.rowAlignCenter,
  },
  emptyText: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 13,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 12,
    color: theme.colors.error,
    marginTop: 4,
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    margin: 20,
    borderRadius: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
    color: '#1E293B',
  },
  modalInput: {
    backgroundColor: '#fff',
    marginBottom: 4,
  },
  modalActions: {
    ...CommonStyles.rowAlignCenter,
    justifyContent: 'flex-end',
    gap: 8,
  },
});

export default UomConfiguration;
