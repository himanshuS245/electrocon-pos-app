import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useSelector } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Asset } from 'expo-asset';
import { theme } from '@theme';
import { currentScreenLangData, userTheme } from '@store';
import BottomModal from './BottomModal';
import CustomDropdown from './CustomDropdown';
import { selectStoresGrouped } from '@screens/store/storeSlice';
import { user_company } from '@screens/user/userSlice';
import Toast from 'react-native-toast-message';

interface ImportDataModalProps {
  visible: boolean;
  onHide: () => void;
  title: string;
  sampleFileName: string;
  sampleAsset?: any;
  onImport: (values: { excel_file: any; company_id?: number; store_id?: number }) => Promise<boolean | void>;
  isLoading: boolean;
  isShowCompanyDD?: boolean;
  isShowStoreDD?: boolean;
}

const ImportDataModal: React.FC<ImportDataModalProps> = ({
  visible,
  onHide,
  title,
  sampleFileName,
  sampleAsset,
  onImport,
  isLoading,
  isShowCompanyDD = false,
  isShowStoreDD = false,
}) => {
  const selectedTheme = useSelector(userTheme);
  const c = useSelector(currentScreenLangData('common'));
  const companies = useSelector(user_company);
  const storesGrouped = useSelector(selectStoresGrouped);

  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerResult | null>(null);
  const [companyId, setCompanyId] = useState<number | null>(null);
  const [storeId, setStoreId] = useState<number | null>(null);
  const [downloading, setDownloading] = useState(false);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (visible) {
      setSelectedFile(null);
      setCompanyId(companies?.[0]?.company_id || null);
      setStoreId(null);
    }
  }, [visible, companies]);

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        copyToCacheDirectory: true,
      });

      if (!result.canceled) {
        setSelectedFile(result);
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Failed to pick document' });
    }
  };

  const handleDownloadSample = async () => {
    try {
      setDownloading(true);

      let fileUri = '';

      if (sampleAsset) {
        // Use local asset
        const asset = Asset.fromModule(sampleAsset);
        if (!asset.localUri) {
          await asset.downloadAsync();
        }
        fileUri = asset.localUri || asset.uri;
      } else {
        // Fallback to backend download (original logic)
        const baseURL = process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH?.replace('/app', '') || '';
        const fileUrl = encodeURI(`${baseURL}/sample_file/${sampleFileName}`);
        const destUri = FileSystem.documentDirectory + sampleFileName;

        const info = await FileSystem.getInfoAsync(destUri);
        if (info.exists) {
          await FileSystem.deleteAsync(destUri, { idempotent: true });
        }

        const downloadResHandle = FileSystem.createDownloadResumable(fileUrl, destUri);
        const downloadRes = await downloadResHandle.downloadAsync();

        if (downloadRes && downloadRes.status === 200) {
          fileUri = downloadRes.uri;
        } else {
          throw new Error(`Failed to download file (Status: ${downloadRes?.status})`);
        }
      }

      if (fileUri) {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri);
        } else {
          Toast.show({ type: 'success', text1: 'Sample file ready' });
        }
      }
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: error?.message || 'Download failed. Please try again.'
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile || selectedFile.canceled) {
      Toast.show({ type: 'info', text1: 'Please select an Excel file' });
      return;
    }

    if (isShowCompanyDD && !companyId) {
      Toast.show({ type: 'info', text1: 'Please select a company' });
      return;
    }

    if (isShowStoreDD && !storeId) {
      Toast.show({ type: 'info', text1: 'Please select a store' });
      return;
    }

    const payload: any = {
      excel_file: selectedFile.assets[0],
    };

    if (isShowCompanyDD) payload.company_id = companyId;
    if (isShowStoreDD) payload.store_id = storeId;

    const success = await onImport(payload);
    if (success) {
      onHide();
    }
  };

  const companyOptions = companies?.map((company: any) => ({
    label: company.company_name,
    value: company.company_id,
  })) || [];

  const storeOptions = storesGrouped?.flatMap((group: any) =>
    group.items.map((store: any) => ({
      label: `${group.label} - ${store.store_name}`,
      value: store.store_id,
    }))
  ) || [];

  const fileName = selectedFile && !selectedFile.canceled ? selectedFile.assets[0].name : null;
  const fileSize = selectedFile && !selectedFile.canceled ? (selectedFile.assets[0].size ? (selectedFile.assets[0].size / 1024).toFixed(2) + ' KB' : '') : '';

  return (
    <BottomModal
      visible={visible}
      onHide={onHide}
      title={title || c.import_product || 'Import Product'}
      onSubmit={handleSubmit}
      loading={isLoading}
      submitLabel={c.submit}
    >
      <View style={styles.container}>
        {/* Company Dropdown */}
        {isShowCompanyDD && (
          <CustomDropdown
            label={c.company}
            placeholder={c.select_company}
            options={companyOptions}
            value={companyId}
            onSelect={setCompanyId}
            searchable
          />
        )}

        {/* Store Dropdown */}
        {isShowStoreDD && (
          <CustomDropdown
            label="Store"
            placeholder="Select Store"
            options={storeOptions}
            value={storeId}
            onSelect={setStoreId}
            searchable
          />
        )}

        {/* Sample File Download */}
        <View style={styles.sampleContainer}>
          <Text style={styles.infoText}>{c.upload_excel_file} (.xlsx)</Text>
          <TouchableOpacity
            onPress={handleDownloadSample}
            disabled={downloading}
            style={styles.downloadBtn}
          >
            {downloading ? (
              <ActivityIndicator size="small" color={selectedTheme.primary} />
            ) : (
              <>
                <MaterialCommunityIcons name="download" size={16} color={selectedTheme.primary} />
                <Text style={[styles.downloadText, { color: selectedTheme.primary }]}>
                  {c.download_sample_file}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* File Picker Area */}
        <TouchableOpacity
          style={[
            styles.uploadArea,
            fileName ? styles.uploadAreaActive : null,
            { borderColor: fileName ? selectedTheme.primary : theme.colors.outline }
          ]}
          onPress={handlePickFile}
          activeOpacity={0.7}
        >
          {isLoading ? (
            <ActivityIndicator size="large" color={selectedTheme.primary} />
          ) : !fileName ? (
            <View style={styles.uploadContent}>
              <View style={[styles.iconContainer, { backgroundColor: selectedTheme.primary + '15' }]}>
                <MaterialCommunityIcons name="cloud-upload" size={40} color={selectedTheme.primary} />
              </View>
              <Text style={styles.uploadTitle}>{c.select_a_file}</Text>
              <Text style={styles.uploadSubTitle}>.XLSX format only</Text>
              <View style={[styles.browseBtn, { borderColor: selectedTheme.primary }]}>
                <Text style={{ color: selectedTheme.primary, fontWeight: '600' }}>{c.browse_file}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.previewContainer}>
              <View style={[styles.fileIcon, { backgroundColor: '#E8F5E9' }]}>
                <MaterialCommunityIcons name="file-excel" size={32} color="#4CAF50" />
              </View>
              <View style={styles.fileInfo}>
                <Text style={styles.fileName} numberOfLines={1}>{fileName}</Text>
                <Text style={styles.fileSize}>{fileSize}</Text>
              </View>
              <TouchableOpacity
                style={styles.removeBtn}
                onPress={() => setSelectedFile(null)}
              >
                <MaterialCommunityIcons name="close-circle" size={24} color={theme.colors.error} />
              </TouchableOpacity>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </BottomModal>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingBottom: theme.spacing.m,
  },
  sampleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: theme.spacing.m,
    marginBottom: theme.spacing.s,
  },
  infoText: {
    fontSize: 14,
    color: theme.colors.secondary,
    fontWeight: '500',
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  downloadText: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  uploadArea: {
    height: 180,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 15,
    marginTop: theme.spacing.s,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
  },
  uploadAreaActive: {
    backgroundColor: '#F0F9F9',
    borderStyle: 'solid',
  },
  uploadContent: {
    alignItems: 'center',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.s,
  },
  uploadTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.onSurface,
    marginBottom: 4,
  },
  uploadSubTitle: {
    fontSize: 12,
    color: theme.colors.secondary,
    marginBottom: theme.spacing.m,
  },
  browseBtn: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  previewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.m,
    width: '100%',
  },
  fileIcon: {
    width: 50,
    height: 50,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileInfo: {
    flex: 1,
    marginLeft: theme.spacing.m,
  },
  fileName: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.onSurface,
  },
  fileSize: {
    fontSize: 12,
    color: theme.colors.secondary,
    marginTop: 2,
  },
  removeBtn: {
    padding: theme.spacing.s,
  },
});

export default ImportDataModal;
