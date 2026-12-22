import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText as Text } from './AppText';
import { theme } from '@theme';

// Shared look for CustomFileUpload / CustomImageUpload: header, file rows, dashed upload zone

const ROW_HEIGHT = 48;
const ROW_GAP = 8;
const VISIBLE_ROWS = 5;

export const getAttachmentIcon = (fileName = '', mimeType?: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (mimeType?.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) return 'image-outline';
  if (ext === 'pdf' || mimeType === 'application/pdf') return 'file-pdf-box';
  if (['doc', 'docx'].includes(ext) || mimeType?.includes('word')) return 'file-word-box';
  if (['xls', 'xlsx', 'csv'].includes(ext) || mimeType?.includes('excel') || mimeType?.includes('spreadsheet')) return 'file-excel-box';
  if (['txt', 'json', 'xml', 'html', 'js'].includes(ext)) return 'code-tags';
  return 'file-document-outline';
};

export const AttachmentHeader = ({ title, count, color }: { title: string; count: number; color: string }) => (
  <View style={styles.header}>
    <MaterialCommunityIcons name="paperclip" size={20} color={color} />
    <Text style={styles.title}>{title} ({count})</Text>
  </View>
);

export const AttachmentListBox = ({ children }: { children: React.ReactNode }) => (
  <ScrollView style={styles.list} contentContainerStyle={styles.listContent} nestedScrollEnabled showsVerticalScrollIndicator>
    {children}
  </ScrollView>
);

interface RowProps {
  name: string;
  icon: string;
  color: string;
  onPress?: () => void;
  onRemove?: () => void;
  disabled?: boolean;
  pending?: boolean;
}

export const AttachmentRow = ({ name, icon, color, onPress, onRemove, disabled, pending }: RowProps) => (
  <TouchableOpacity style={[styles.row, pending && styles.pendingRow]} onPress={onPress} disabled={!onPress} activeOpacity={0.7}>
    <MaterialCommunityIcons name={icon as any} size={22} color={color} />
    <Text style={styles.name} numberOfLines={1}>{name}</Text>
    {onRemove && (
      <TouchableOpacity style={styles.removeBtn} onPress={onRemove} disabled={disabled} hitSlop={8}>
        <MaterialCommunityIcons name="close" size={13} color="#fff" />
      </TouchableOpacity>
    )}
  </TouchableOpacity>
);

interface ZoneProps {
  label: string;
  icon?: string;
  color: string;
  onPress: () => void;
  disabled?: boolean;
}

export const AttachmentUploadZone = ({ label, icon = 'cloud-upload-outline', color, onPress, disabled }: ZoneProps) => (
  <TouchableOpacity
    style={[styles.zone, { borderColor: color, opacity: disabled ? 0.5 : 1 }]}
    onPress={onPress}
    disabled={disabled}
    activeOpacity={0.7}
  >
    {/* tint layer: works for any theme colour format */}
    <View style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: 0.06 }]} />
    <MaterialCommunityIcons name={icon as any} size={24} color={color} />
    <Text style={[styles.zoneText, { color }]}>{label}</Text>
  </TouchableOpacity>
);

export const attachmentStyles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: theme.spacing.m,
    marginVertical: theme.spacing.s,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  zoneRow: {
    flexDirection: 'row',
    gap: 10,
  },
});

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF0F2',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.onSurface,
  },
  list: {
    maxHeight: VISIBLE_ROWS * ROW_HEIGHT + (VISIBLE_ROWS - 1) * ROW_GAP,
    flexGrow: 0,
  },
  listContent: {
    gap: ROW_GAP,
  },
  row: {
    height: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#F6F7F9',
  },
  pendingRow: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D5DAE0',
  },
  name: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: theme.colors.onSurface,
  },
  removeBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#C4C7CC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zone: {
    flex: 1,
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 10,
    overflow: 'hidden',
  },
  zoneText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
