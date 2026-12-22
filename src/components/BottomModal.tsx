import React from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '@theme';
import { RootState, userTheme } from '@store';
import { currentScreenLangData } from '../store';
import { useSelector } from 'react-redux';

interface BottomModalProps {
  visible: boolean;
  onHide?: () => void;
  title: string;
  onSubmit?: () => void;
  onCancel?: () => void;
  loading?: boolean;
  showFooter?: boolean;
  submitLabel?: string;
  cancelLabel?: string;
  rightAction?: React.ReactNode;
  submitDisabled?: boolean;
  children: React.ReactNode;
  scrollEnabled?: boolean;
}

const BottomModal: React.FC<BottomModalProps> = ({
  visible,
  onHide,
  title,
  onSubmit,
  onCancel,
  loading = false,
  showFooter = true,
  submitLabel,
  cancelLabel,
  rightAction,
  submitDisabled = false,
  children,
  scrollEnabled = true,
}) => {
  const insets = useSafeAreaInsets();
  const selectedTheme = useSelector(userTheme);
  const c = useSelector(currentScreenLangData('common'));
  const handleCancel = () => {
    if (onCancel) onCancel();
    else onHide?.();
  };

  const handleClose = () => {
    onHide?.();
  };

  const renderContent = () => {
    if (scrollEnabled) {
      return (
        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      );
    }
    return <View style={[styles.body, styles.bodyContent, { flex: 1 }]}>{children}</View>;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={handleClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, theme.spacing.m) }]}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: selectedTheme?.primary || theme.colors.primary }]} numberOfLines={1}>{title}</Text>
            {rightAction ? (
              <View style={styles.headerRight}>{rightAction}</View>
            ) : (
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={handleClose}
                activeOpacity={0.75}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialCommunityIcons name="close" size={22} color={theme.colors.onSurface} />
              </TouchableOpacity>
            )}
          </View>
          {/* Body */}
          {renderContent()}

          {/* Footer */}
          {showFooter && (
            <View style={styles.footer}>
              <TouchableOpacity
                style={[styles.btn, styles.btnCancel]}
                onPress={handleCancel}
                activeOpacity={0.8}
                disabled={loading}
              >
                <Text style={styles.btnCancelText}>{cancelLabel ? cancelLabel : (c?.cancel || 'Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnSubmit, { backgroundColor: submitDisabled ? theme.colors.outline : selectedTheme.primary }]}
                onPress={onSubmit}
                activeOpacity={0.8}
                disabled={loading || submitDisabled}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.btnSubmitText}>{submitLabel ? submitLabel : c?.submit}</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.m,
    paddingTop: theme.spacing.m,
    paddingBottom: theme.spacing.s,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.onSurface,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  headerRight: {
    minWidth: 40,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  body: {
    flexShrink: 1,
  },
  bodyContent: {
    padding: theme.spacing.m,
    paddingBottom: theme.spacing.l,
  },
  footer: {
    flexDirection: 'row',
    gap: theme.spacing.s,
    paddingHorizontal: theme.spacing.m,
    paddingTop: theme.spacing.s,
    paddingBottom: theme.spacing.m,
    borderTopWidth: 1,
    borderTopColor: theme.colors.outline,
  },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom:35
  },
  btnCancel: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  btnSubmit: {
    backgroundColor: theme.colors.primary,
  },
  btnCancelText: {
    color: theme.colors.onSurface,
    fontWeight: '600',
    fontSize: 15,
  },
  btnSubmitText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
});

export default BottomModal;
