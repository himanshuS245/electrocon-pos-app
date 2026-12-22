import { useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import Toast from 'react-native-toast-message';
import { AppDispatch, uploadImagesAsyncThunk, currentScreenLangData } from '@store';

export const useImageUpload = (type: 'product' | 'variant' | 'grn' | 'quotation' | 'po_return' | 'so_return' | 'sales' | 'direct_so_draft' | 'inquiry' | 'ticket' | 'company_logo' | 'customer' | 'vendor' | 'company' = 'product', limit = 10) => {
  const dispatch = useDispatch<AppDispatch>();
  const [localImages, setLocalImages] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const c: any = useSelector(currentScreenLangData('common')) || {};

  const pickImages = useCallback(async (currentCount = 0) => {
    const totalCount = localImages.length + currentCount;
    if (totalCount >= limit) {
      Toast.show({
        type: 'info',
        text1: 'Limit reached',
        text2: `You can only upload up to ${limit} images.`,
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.7,
      selectionLimit: limit - totalCount,
    });

    if (!result.canceled) {
      const newImages = result.assets.slice(0, limit - totalCount);
      setLocalImages(prev => [...prev, ...newImages]);
    }
  }, [localImages.length, limit]);

  const removeLocalImage = useCallback((index: number) => {
    setLocalImages(prev => {
      const updated = [...prev];
      updated.splice(index, 1);
      return updated;
    });
  }, []);

  const handleUpload = useCallback(async (id: string | number, typeOverride?: string) => {
    if (localImages.length === 0) return { success: true };

    const effectiveType = typeOverride || type;
    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('type', effectiveType);
      formData.append('id', String(id));
      localImages.forEach((img, idx) => {
        formData.append('images', {
          uri: img.uri,
          name: `${effectiveType}_${id}_${idx}.jpg`,
          type: 'image/jpeg',
        } as any);
      });
      const res = await dispatch(uploadImagesAsyncThunk(formData));

      if (res.meta.requestStatus === 'fulfilled') {
        setLocalImages([]);
        return { success: true, data: res.payload };
      } else {
        Toast.show({
          type: 'error',
          text1: c.error || 'Error',
          text2: String(res.payload) || 'Failed to upload images',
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
  }, [localImages, type, dispatch, c.error]);

  const clearLocalImages = useCallback(() => {
    setLocalImages([]);
  }, []);

  const downloadImage = useCallback(async (url: string) => {
    try {
      setIsDownloading(true);
      const fileName = url.split('/').pop() || `image_${Date.now()}.jpg`;
      const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

      const downloadResult = await FileSystem.downloadAsync(url, fileUri);

      if (downloadResult.status === 200) {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(downloadResult.uri);
        } else {
          Toast.show({ type: 'error', text1: 'Sharing is not available on this device' });
        }
      } else {
        throw new Error('Image download failed');
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message || 'Error downloading image' });
    } finally {
      setIsDownloading(false);
    }
  }, []);

  return {
    localImages,
    setLocalImages,
    pickImages,
    removeLocalImage,
    handleUpload,
    isUploading,
    isDownloading,
    clearLocalImages,
    downloadImage,
  };
};

export default useImageUpload;
