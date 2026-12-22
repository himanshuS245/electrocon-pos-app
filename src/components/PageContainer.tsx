import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '@theme';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { currentScreenLangData, userTheme } from '../store';
import { useSelector } from 'react-redux';
import { CommonStyles } from '@/src/styles/common-styles';

interface PageContainerProps {
  title: string;
  children: React.ReactNode;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  onSubmit?: () => void;
  isSubmitLoading?: boolean;
  headerTitleLines?: number;
  submitDisabled?: boolean;
  submitLabel?: string;
}

const PageContainer: React.FC<PageContainerProps> = ({
  title,
  onBack,
  rightAction,
  onSubmit,
  isSubmitLoading,
  submitDisabled,
  submitLabel,
  children,
  headerTitleLines = 1,
}) => {
  const selectedTheme = useSelector(userTheme);
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/dashboard');
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: 8 }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton} activeOpacity={0.75}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.onSurface} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: selectedTheme?.primary || theme.colors.primary }, headerTitleLines > 1 && styles.titleMultiLine]} numberOfLines={headerTitleLines}>{title}</Text>
        <View style={styles.rightAction}>{rightAction}
          {onSubmit && (<TouchableOpacity onPress={onSubmit} disabled={isSubmitLoading || submitDisabled} activeOpacity={0.75} style={[styles.submitBtn, {backgroundColor: (isSubmitLoading || submitDisabled) ? theme.colors.outline : selectedTheme.primary, opacity: (isSubmitLoading || submitDisabled) ? 0.6 : 1,}]}
            >
              {isSubmitLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.submitBtnText}>{submitLabel || c.submit || 'Submit'}</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
      <View style={[styles.body, { paddingBottom: Math.max(insets.bottom, theme.spacing.m) }]}>
        {children}
      </View>
    </View >
  );
};

const styles = StyleSheet.create({
  container: {
    ...CommonStyles.screenContainer,
  },
  header: {
    minHeight: 62,
    ...CommonStyles.rowAlignCenter,
    paddingHorizontal: theme.spacing.m,
    paddingBottom: theme.spacing.s,
    backgroundColor: theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline,
  },
  backButton: {
    ...CommonStyles.iconBox,
  },
  title: {
    flex: 1,
    marginHorizontal: theme.spacing.s,
    color: theme.colors.onSurface,
    fontSize: 18,
    fontWeight: '900',
  },
  titleMultiLine: {
    fontSize: 15,
  },
  rightAction: {
    minWidth: 40,
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: theme.spacing.s
  },
  body: {
    flex: 1,
  },
  submitBtn: {
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
});

export default PageContainer;
