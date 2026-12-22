import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppText as Text } from './AppText';
import { userTheme, currentScreenLangData, AppDispatch } from '@store';
import { Utils } from '../constants/utils';
import ConfirmDialog from './ConfirmDialog';
import Toast from 'react-native-toast-message';
import { AttachmentHeader, AttachmentListBox, AttachmentRow, AttachmentUploadZone, attachmentStyles, getAttachmentIcon } from './AttachmentList';

interface CustomFileUploadProps {
  backendFiles: any[];
  localFiles: any[];
  onPickFiles: () => void;
  onPickImages: () => void;
  onRemoveLocal: (index: number) => void;
  onBackendDeleteSuccess: (uploadId: number) => void;
  onDownloadFile: (url: string, originalName?: string) => void;
  limit?: number;
  title?: string;
  disabled?: boolean;
  deleteAction: any;
  skipConfirmation?: boolean;
}

const CustomFileUpload: React.FC<CustomFileUploadProps> = ({
  backendFiles,
  localFiles,
  onPickFiles,
  onPickImages,
  onRemoveLocal,
  onBackendDeleteSuccess,
  onDownloadFile,
  limit = 10,
  title,
  disabled = false,
  deleteAction,
  skipConfirmation = false,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const selectedTheme: any = useSelector(userTheme);
  const c: any = useSelector(currentScreenLangData('common')) || {};

  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [fileToDelete, setFileToDelete] = useState<{ id: number, index: number } | null>(null);

  const handleRemovePress = (index: number, uploadId?: number) => {
    if (uploadId) {
      if (skipConfirmation) {
        performDelete(uploadId, index);
      } else {
        setFileToDelete({ id: uploadId, index });
        setConfirmVisible(true);
      }
    } else {
      // Local removal is instant
      onRemoveLocal(index - backendFiles.length);
    }
  };

  const performDelete = async (id: number, index: number) => {
    try {
      setIsDeleting(true);
      const res = await dispatch(deleteAction(id));
      if (res.meta.requestStatus === 'fulfilled') {
        onBackendDeleteSuccess(id);
        Toast.show({ type: 'success', text1: 'File deleted successfully' });
      } else {
        Toast.show({ type: 'error', text1: 'Failed to delete file' });
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error deleting file' });
    } finally {
      setIsDeleting(false);
      setFileToDelete(null);
    }
  };

  const onConfirmDelete = async () => {
    if (!fileToDelete) return;
    await performDelete(fileToDelete.id, fileToDelete.index);
    setConfirmVisible(false);
  };

  const totalCount = backendFiles.length + localFiles.length;

  return (
    <View style={attachmentStyles.card}>
      <AttachmentHeader title={title || c.attachments || 'Attachments'} count={totalCount} color={selectedTheme.primary} />

      {totalCount > 0 && (
        <AttachmentListBox>
          {/* Render Backend Uploaded Files: tap downloads */}
          {backendFiles.map((file, index) => {
            const fileUrl = Utils.getUploadUrl(file.path) || '';
            return (
              <AttachmentRow
                key={`b-${index}`}
                name={file.original_name}
                icon={getAttachmentIcon(file.original_name, file.mime_type)}
                color={selectedTheme.primary}
                onPress={() => onDownloadFile(fileUrl, file.original_name)}
                onRemove={disabled ? undefined : () => handleRemovePress(index, file.upload_id)}
                disabled={isDeleting || disabled}
              />
            );
          })}

          {/* Render Local Pending Files */}
          {localFiles.map((file, index) => (
            <AttachmentRow
              key={`l-${index}`}
              name={file.name}
              icon={getAttachmentIcon(file.name, file.mimeType)}
              color={selectedTheme.primary}
              onRemove={() => handleRemovePress(backendFiles.length + index)}
              disabled={isDeleting || disabled}
              pending
            />
          ))}
        </AttachmentListBox>
      )}

      {totalCount === 0 && disabled && (
        <Text style={styles.emptyText}>{c.no_files_attached || 'No files attached'}</Text>
      )}

      {!disabled && (
        <View style={attachmentStyles.zoneRow}>
          <AttachmentUploadZone
            label={c.upload_images || 'Upload Images'}
            icon="image-plus"
            color={selectedTheme.primary}
            onPress={onPickImages}
            disabled={isDeleting || totalCount >= limit}
          />
          <AttachmentUploadZone
            label={c.upload_files || 'Upload files'}
            color={selectedTheme.primary}
            onPress={onPickFiles}
            disabled={isDeleting || totalCount >= limit}
          />
        </View>
      )}

      <ConfirmDialog
        visible={confirmVisible}
        type="delete"
        message={c.delete_confirm_message || 'Are you sure you want to delete this file permanently?'}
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
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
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

export default CustomFileUpload;
