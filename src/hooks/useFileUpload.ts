import { useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import Toast from 'react-native-toast-message';
import { AppDispatch, uploadImagesAsyncThunk, currentScreenLangData } from '@store';

export const useFileUpload = (type: 'customer' | 'vendor' | 'company' | 'grn' | 'sales' | 'product' | 'variant' = 'customer', limit = 10) => {
  const dispatch = useDispatch<AppDispatch>();
  const [localFiles, setLocalFiles] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const c: any = useSelector(currentScreenLangData('common')) || {};

  const pickFiles = useCallback(async () => {
    const totalCount = localFiles.length;
    if (totalCount >= limit) {
      Toast.show({
        type: 'info',
        text1: 'Limit reached',
        text2: `You can only upload up to ${limit} files.`,
      });
      return;
    }

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: true,
      });

      if (!result.canceled) {
        // filter or slice files to respect limit
        const pickedAssets = result.assets || [];
        const availableSlots = limit - totalCount;
        const newFiles = pickedAssets.slice(0, availableSlots);
        setLocalFiles(prev => [...prev, ...newFiles]);
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: c.error || 'Error',
        text2: 'Failed to pick files',
      });
    }
  }, [localFiles.length, limit, c.error]);

  const pickImages = useCallback(async () => {
    const totalCount = localFiles.length;
    if (totalCount >= limit) {
      Toast.show({
        type: 'info',
        text1: 'Limit reached',
        text2: `You can only upload up to ${limit} files.`,
      });
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.7,
        selectionLimit: limit - totalCount,
      });

      if (!result.canceled) {
        const pickedAssets = result.assets || [];
        const availableSlots = limit - totalCount;
        const newFiles = pickedAssets.slice(0, availableSlots).map(asset => ({
          uri: asset.uri,
          name: asset.fileName || asset.uri.split('/').pop() || `image_${Date.now()}.jpg`,
          mimeType: asset.mimeType || 'image/jpeg',
          size: asset.fileSize || 0,
        }));
        setLocalFiles(prev => [...prev, ...newFiles]);
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: c.error || 'Error',
        text2: 'Failed to pick images',
      });
    }
  }, [localFiles.length, limit, c.error]);

  const removeLocalFile = useCallback((index: number) => {
    setLocalFiles(prev => {
      const updated = [...prev];
      updated.splice(index, 1);
      return updated;
    });
  }, []);

  const handleUpload = useCallback(async (id: string | number) => {
    if (localFiles.length === 0) return { success: true };

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('type', type);
      formData.append('id', String(id));
      
      localFiles.forEach((file) => {
        // Determine file uri, name and mime type
        const fileUri = file.uri;
        const fileName = file.name || fileUri.split('/').pop() || 'upload_file';
        const fileType = file.mimeType || 'application/octet-stream';
        
        formData.append('images', {
          uri: fileUri,
          name: fileName,
          type: fileType,
        } as any);
      });

      const res = await dispatch(uploadImagesAsyncThunk(formData));

      if (res.meta.requestStatus === 'fulfilled') {
        setLocalFiles([]);
        return { success: true, data: res.payload };
      } else {
        Toast.show({
          type: 'error',
          text1: c.error || 'Error',
          text2: String(res.payload) || 'Failed to upload files',
        });
        return { success: false, error: res.payload };
      }
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: c.error || 'Error',
        text2: error.message || 'Internal upload error',
      });
      return { success: false, error };
    } finally {
      setIsUploading(false);
    }
  }, [localFiles, type, dispatch, c.error]);

  const clearLocalFiles = useCallback(() => {
    setLocalFiles([]);
  }, []);

  const downloadFile = useCallback(async (url: string, originalName?: string) => {
    try {
      setIsDownloading(true);
      const fileName = originalName || url.split('/').pop() || `file_${Date.now()}`;
      const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

      const downloadResult = await FileSystem.downloadAsync(url, fileUri);

      if (downloadResult.status === 200) {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(downloadResult.uri);
        } else {
          Toast.show({ type: 'error', text1: 'Sharing is not available on this device' });
        }
      } else {
        throw new Error('File download failed');
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message || 'Error downloading file' });
    } finally {
      setIsDownloading(false);
    }
  }, []);

  return {
    localFiles,
    setLocalFiles,
    pickFiles,
    pickImages,
    removeLocalFile,
    handleUpload,
    isUploading,
    isDownloading,
    clearLocalFiles,
    downloadFile,
  };
};

export default useFileUpload;
