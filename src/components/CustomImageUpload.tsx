import React, { useState, useMemo } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppText as Text } from './AppText';
import { userTheme, currentScreenLangData, AppDispatch, deleteImageAsyncThunk } from '@store';
import { Utils } from '../constants/utils';
import ImagePreviewModal from './ImagePreviewModal';
import ConfirmDialog from './ConfirmDialog';
import Toast from 'react-native-toast-message';
import { AttachmentHeader, AttachmentListBox, AttachmentRow, AttachmentUploadZone, attachmentStyles } from './AttachmentList';

interface CustomImageUploadProps {
  backendImages: any[];
  localImages: any[];
  onPickImages: (count?: number) => void;
  onRemoveLocal: (index: number) => void;
  onBackendDeleteSuccess: (uploadId: number) => void;
  limit?: number;
  title?: string;
  disabled?: boolean;
  deleteAction?: any;
  skipConfirmation?: boolean;
}

const CustomImageUpload: React.FC<CustomImageUploadProps> = ({
  backendImages,
  localImages,
  onPickImages,
  onRemoveLocal,
  onBackendDeleteSuccess,
  limit = 10,
  title,
  disabled = false,
  deleteAction = null,
  skipConfirmation = false
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const selectedTheme: any = useSelector(userTheme);
  const tv: any = useSelector(currentScreenLangData('variants')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};

  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [imageToDelete, setImageToDelete] = useState<{ id: number, index: number } | null>(null);

  // Combine images for preview
  const allImageUris = useMemo(() => {
    const backend = backendImages.map(img => Utils.getUploadUrl(img.path) || '');
    const local = localImages.map(img => img.uri);
    return [...backend, ...local];
  }, [backendImages, localImages]);

  const handleImagePress = (index: number) => {
    setPreviewIndex(index);
    setPreviewVisible(true);
  };

  const handleRemovePress = (index: number, uploadId?: number) => {
    if (uploadId) {
      if (skipConfirmation) {
        performDelete(uploadId, index);
      } else {
        setImageToDelete({ id: uploadId, index });
        setConfirmVisible(true);
      }
    } else {
      // Local removal is instant
      onRemoveLocal(index - backendImages.length);
    }
  };

  const performDelete = async (id: number, index: number) => {
    try {
      setIsDeleting(true);
      let action: any = deleteAction || deleteImageAsyncThunk;
      const res = await dispatch(action(id));
      if (res.meta.requestStatus === 'fulfilled') {
        onBackendDeleteSuccess(id);
        Toast.show({ type: 'success', text1: 'Image deleted successfully' });
      } else {
        Toast.show({ type: 'error', text1: 'Failed to delete image' });
      }
    } catch (error) {
    } finally {
      setIsDeleting(false);
      setImageToDelete(null);
    }
  };

  const onConfirmDelete = async () => {
    if (!imageToDelete) return;
    await performDelete(imageToDelete.id, imageToDelete.index);
    setConfirmVisible(false);
  };

  const totalCount = backendImages.length + localImages.length;
  const lastSegment = (p?: string) => (p || '').split('/').pop() || '';

  return (
    <View style={attachmentStyles.card}>
      <AttachmentHeader title={title || tv.images || c.attachments || 'Attachments'} count={totalCount} color={selectedTheme.primary} />

      {totalCount > 0 && (
        <AttachmentListBox>
          {/* Render Backend Images First */}
          {backendImages.map((img, index) => (
            <AttachmentRow
              key={`b-${index}`}
              name={img.original_name || lastSegment(img.path) || `${c.image || 'Image'} ${index + 1}`}
              icon="image-outline"
              color={selectedTheme.primary}
              onPress={() => handleImagePress(index)}
              onRemove={disabled ? undefined : () => handleRemovePress(index, img.upload_id)}
              disabled={isDeleting || disabled}
            />
          ))}

          {/* Render Local Images */}
          {localImages?.map((img, index) => {
            const actualIndex = backendImages.length + index;
            return (
              <AttachmentRow
                key={`l-${index}`}
                name={img.fileName || lastSegment(img.uri) || `${c.image || 'Image'} ${actualIndex + 1}`}
                icon="image-outline"
                color={selectedTheme.primary}
                onPress={() => handleImagePress(actualIndex)}
                onRemove={() => handleRemovePress(actualIndex)}
                disabled={isDeleting || disabled}
                pending
              />
            );
          })}
        </AttachmentListBox>
      )}

      {totalCount === 0 && disabled && (
        <Text style={styles.emptyText}>{c.no_images_selected || 'No images selected'}</Text>
      )}

      {!disabled && (
        <AttachmentUploadZone
          label={c.upload_images || 'Upload Images'}
          color={selectedTheme.primary}
          onPress={() => onPickImages(backendImages.length)}
          disabled={isDeleting || totalCount >= limit}
        />
      )}

      {/* Overlays and Modals */}
      <ImagePreviewModal
        visible={previewVisible}
        images={allImageUris}
        currentIndex={previewIndex}
        onClose={() => setPreviewVisible(false)}
      />

      <ConfirmDialog
        visible={confirmVisible}
        type="delete"
        message={c.delete_confirm_message || 'Are you sure you want to delete this image permanently?'}
        loading={isDeleting}
        onConfirm={onConfirmDelete}
        onCancel={() => setConfirmVisible(false)}
      />

      {isDeleting && (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color={selectedTheme.primary} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  emptyText: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 13,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 99,
    borderRadius: 16,
  },
});

export default CustomImageUpload;
