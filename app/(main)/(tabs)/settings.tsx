import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, TextInput, TouchableOpacity, View, KeyboardAvoidingView, Platform } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { Button, Surface } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';
import { useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import {
  AppDispatch,
  CreateClientQr,
  createNewConfig,
  getAllUserConfigs,
  RootState,
  setAuthUserConfig,
  setConfigValues,
  setFontSize,
  setLanguage,
  setClientUserLanguage,
  setSelectedTheme,
  uploadCompanyLogo,
  userTheme,
  currentScreenLangData,
  clearClientQR,
} from '@store';
import { theme } from '@theme';
import { Utils } from '@/src/constants/utils';
import { CommonStyles as styles } from '@/src/styles/common-styles';

export default function SettingsScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const { i18n } = useTranslation();
  const { fontSize, language, config, upiId: storedUpiId, logo } = useSelector((state: RootState) => state.themeConfig);
  const selectedTheme = useSelector(userTheme);
  const t = useSelector(currentScreenLangData("profile"));
  const c = useSelector(currentScreenLangData("common"));
  const co = useSelector(currentScreenLangData("company"));
  const l = useSelector(currentScreenLangData("layout"));

  const fontSizeOptions = [
    { label: t.normal, value: 0 },
    { label: t.small, value: 3 },
    { label: t.large, value: 4 },
    { label: t.xlarge, value: 5 },
  ];

  const languageOptions = [
    { label: c.english, value: 'en' },
    { label: c.hindi, value: 'hi' },
    { label: c.gujarati, value: 'gu' },
  ];
  const [upiId, setUpiId] = useState(storedUpiId || '');
  const [selectedLogo, setSelectedLogo] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedLocalTheme, setSelectedLocalTheme] = useState(selectedTheme);
  const [selectedLocalFontSize, setSelectedLocalFontSize] = useState(fontSize);
  const [selectedLocalLanguage, setSelectedLocalLanguage] = useState(language);

  useEffect(() => {
    setSelectedLocalTheme(selectedTheme);
  }, [selectedTheme]);

  useEffect(() => {
    setSelectedLocalFontSize(fontSize);
  }, [fontSize]);

  useEffect(() => {
    setSelectedLocalLanguage(language);
  }, [language]);

  useEffect(() => {
    setUpiId(storedUpiId || '');
  }, [storedUpiId]);

  const getLogoUrl = (logoPath: string) => {
    const baseURL: string = process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH || '';
    return `${baseURL.replace(/\/$/, '')}/${logoPath.replace(/^\//, '')}`;
  };
  const logoPreviewUri = useMemo(() => {
    if (selectedLogo?.uri) return selectedLogo.uri;
    if (!logo) return null;
    return getLogoUrl(logo);
  }, [selectedLogo, logo]);

  useFocusEffect(
    useCallback(() => {
      setUpiId(storedUpiId || '');
      setSelectedLocalTheme(selectedTheme);
      setSelectedLocalFontSize(fontSize);
      setSelectedLocalLanguage(language);
      const loadConfig = async () => {
        const resultAction = await dispatch(getAllUserConfigs());

        if (getAllUserConfigs.fulfilled.match(resultAction)) {
          const configData = resultAction.payload?.data || {};
          await Utils.storeUserConfig(configData);
        } else {
          Toast.show({
            type: 'error',
            text1: 'Unable to load settings',
            text2: (resultAction.payload as string) || 'Please try again',
          });
        }
      };

      loadConfig();
    }, [dispatch, storedUpiId, selectedTheme, fontSize, language])
  );

  const handlePickLogo = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Toast.show({
        type: 'error',
        text1: 'Permission required',
        text2: 'Allow photo access to choose a logo.',
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedLogo(result.assets[0]);
    }
  };

  const handleSave = async () => {
    const trimmedUpiId = upiId.trim();

    if (trimmedUpiId && !/^[\w.-]+@[\w.-]+$/.test(trimmedUpiId)) {
      Toast.show({
        type: 'error',
        text1: 'Invalid UPI ID',
        text2: 'Use a valid format like name@bank',
      });
      return;
    }

    setIsSaving(true);
    let savedLogoPath = logo;

    if (selectedLogo) {
      const logoFile = {
        uri: selectedLogo.uri,
        name: selectedLogo.fileName || `company-logo.${selectedLogo.uri.split('.').pop() || 'jpg'}`,
        type: selectedLogo.mimeType || 'image/jpeg',
      };

      const logoAction = await dispatch(uploadCompanyLogo(logoFile));
      if (uploadCompanyLogo.fulfilled.match(logoAction)) {
        savedLogoPath = logoAction.payload?.data?.logo?.path || logoAction.payload?.data?.path || savedLogoPath;
      } else {
        setIsSaving(false);
        Toast.show({
          type: 'error',
          text1: 'Logo upload failed',
          text2: (logoAction.payload as string) || 'Please try again',
        });
        return;
      }
    }

    const resultAction = await dispatch(createNewConfig({
      configs: [
        {
          name: 'themeColors',
          value: JSON.stringify(selectedLocalTheme),
        },
        {
          name: 'posFontSize',
          value: selectedLocalFontSize,
        },
        ...(trimmedUpiId
          ? [{ name: "upiId", value: trimmedUpiId }]
          : [])
      ],
    }));
    setIsSaving(false);

    if (createNewConfig.fulfilled.match(resultAction)) {
      const savedConfig = {
        themeColors: JSON.stringify(selectedLocalTheme),
        posFontSize: String(selectedLocalFontSize),
        upiId: trimmedUpiId,
        ...(savedLogoPath ? { logo: savedLogoPath } : {}),
      };

      dispatch(setSelectedTheme(selectedLocalTheme));
      dispatch(setConfigValues(savedConfig));
      dispatch(setAuthUserConfig(savedConfig));
      await Utils.storeUserConfig(savedConfig);
      setSelectedLogo(null);

      // Apply settings globally after success
      dispatch(setFontSize(selectedLocalFontSize));
      i18n.changeLanguage(selectedLocalLanguage);
      dispatch(setLanguage(selectedLocalLanguage));
      try {
        await dispatch(setClientUserLanguage({ language: selectedLocalLanguage }));
      } catch (error) {
        console.error('Failed to sync language with server:', error);
      }

      if (trimmedUpiId) {
        dispatch(clearClientQR());
        dispatch(CreateClientQr());
      }

      Toast.show({
        type: 'success',
        text1: 'Settings saved',
        text2: resultAction.payload?.message || 'Configuration updated successfully',
      });
    } else {
      Toast.show({
        type: 'error',
        text1: 'Unable to save settings',
        text2: (resultAction.payload as string) || 'Please try again',
      });
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      <ScrollView style={styles.screenContainer} contentContainerStyle={styles.screenContentWithTabBar} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.m }}>
          <Text style={[styles.tabTitle, { marginBottom: 0 }]}>{l.settings}</Text>
          <Button
            mode="contained"
            onPress={handleSave}
            compact
            loading={isSaving}
            disabled={config.isLoading || isSaving}
            style={{ borderRadius: 8 }}
            contentStyle={{ height: 36, paddingHorizontal: 8, marginBottom: 2 }}
          >
            {c.save_settings}
          </Button>
        </View>

        {config.isLoading && (
          <Surface style={styles.loadingCard} elevation={1}>
            <ActivityIndicator color={theme.colors.primary} />
          </Surface>
        )}

        <Surface style={styles.card} elevation={1}>
          <Text style={styles.cardTitle}>{t.upload_logo}</Text>
          <TouchableOpacity style={[styles.logoBox, { borderColor: selectedTheme?.primary || theme.colors.outline }]} activeOpacity={0.8} onPress={handlePickLogo}>
            {logoPreviewUri ? (
              <Image source={{ uri: logoPreviewUri }} style={styles.logoPreview} resizeMode="contain" />
            ) : (
              <Text style={[styles.logoIcon, { color: selectedTheme?.primary || theme.colors.primary }]}>{t.choose_logo}</Text>
            )}
            <Text style={styles.logoHint} numberOfLines={3}>
              {selectedLogo ? c.new_logo_selected : c.tap_to_choose_logo}
            </Text>
          </TouchableOpacity>
        </Surface>

        <Surface style={styles.card} elevation={1}>
          <Text style={styles.cardTitle}>{t.choose_theme}</Text>
          <View style={styles.wrapGrid}>
            {Utils.themeColors.map((item) => {
              const selected = selectedLocalTheme.colorId === item.colorId;
              return (
                <TouchableOpacity
                  key={item.colorId}
                  onPress={() => setSelectedLocalTheme(item)}
                  style={[styles.colorButton, selected && styles.colorButtonSelected, selected && { borderColor: item.primary }]}
                  activeOpacity={0.8}
                >
                  <View style={[styles.colorSwatch, { backgroundColor: item.primary }]}>
                    {selected && <Text style={styles.colorTick}>OK</Text>}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </Surface>

        <Surface style={styles.card} elevation={1}>
          <Text style={styles.cardTitle}>{t.choose_size}</Text>
          <View style={styles.wrapGrid}>
            {fontSizeOptions.map((option) => (
              <TouchableOpacity
                key={option.value}
                onPress={() => setSelectedLocalFontSize(option.value)}
                style={[styles.pill, selectedLocalFontSize === option.value && { backgroundColor: selectedTheme.primary, borderColor: selectedTheme.primary }]}
              >
                <Text style={[styles.pillText, selectedLocalFontSize === option.value && styles.pillTextActive]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Surface>

        <Surface style={styles.card} elevation={1}>
          <Text style={styles.cardTitle}>{t.choose_language}</Text>
          <View style={styles.wrapGrid}>
            {languageOptions.map((option) => (
              <TouchableOpacity
                key={option.value}
                onPress={() => setSelectedLocalLanguage(option.value)}
                style={[styles.pill, selectedLocalLanguage === option.value && { backgroundColor: selectedTheme.primary, borderColor: selectedTheme.primary }]}
              >
                <Text style={[styles.pillText, selectedLocalLanguage === option.value && styles.pillTextActive]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Surface>

        <Surface style={styles.card} elevation={1}>
          <Text style={styles.cardTitle}>{co.upi_id}</Text>
          <TextInput
            value={upiId}
            onChangeText={setUpiId}
            placeholder="example@upi"
            placeholderTextColor="#9CA3AF"
            style={styles.textInput}
            autoCapitalize="none"
          />
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: theme.colors.surface,
//   },
//   content: {
//     padding: theme.spacing.m,
//     paddingBottom: 96,
//   },
//   title: {
//     fontSize: 24,
//     fontWeight: '800',
//     color: theme.colors.onSurface,
//     marginBottom: theme.spacing.m,
//   },
//   card: {
//     backgroundColor: theme.colors.background,
//     borderRadius: theme.roundness,
//     padding: theme.spacing.m,
//     marginBottom: theme.spacing.m,
//   },
//   loadingCard: {
//     backgroundColor: theme.colors.background,
//     borderRadius: theme.roundness,
//     padding: theme.spacing.m,
//     marginBottom: theme.spacing.m,
//     alignItems: 'center',
//   },
//   loadingText: {
//     color: '#6B7280',
//     marginTop: theme.spacing.s,
//   },
//   cardTitle: {
//     fontSize: 16,
//     fontWeight: '800',
//     color: theme.colors.secondary,
//     marginBottom: theme.spacing.s,
//   },
//   logoBox: {
//     minHeight: 120,
//     borderWidth: 1,
//     borderStyle: 'dashed',
//     borderColor: theme.colors.outline,
//     borderRadius: 8,
//     alignItems: 'center',
//     justifyContent: 'center',
//     padding: theme.spacing.m,
//   },
//   logoIcon: {
//     fontSize: 18,
//     fontWeight: '800',
//     color: theme.colors.primary,
//   },
//   logoPreview: {
//     width: '100%',
//     height: 86,
//     marginBottom: theme.spacing.s,
//   },
//   logoHint: {
//     marginTop: theme.spacing.xs,
//     color: '#6B7280',
//     textAlign: 'center',
//   },
//   colorGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: theme.spacing.s,
//   },
//   colorButton: {
//     width: 44,
//     height: 44,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: theme.colors.outline,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   colorButtonSelected: {
//     borderWidth: 2,
//   },
//   colorSwatch: {
//     width: 30,
//     height: 30,
//     borderRadius: 8,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   colorTick: {
//     color: '#FFFFFF',
//     fontWeight: '900',
//   },
//   optionGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: theme.spacing.s,
//   },
//   pill: {
//     minHeight: 42,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: theme.colors.outline,
//     paddingHorizontal: theme.spacing.m,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   // pillActive: {
//   //   backgroundColor: theme.colors.primary,
//   //   borderColor: theme.colors.primary,
//   // },
//   pillText: {
//     color: theme.colors.onSurface,
//     fontWeight: '700',
//   },
//   pillTextActive: {
//     color: '#FFFFFF',
//   },
//   input: {
//     minHeight: 48,
//     borderWidth: 1,
//     borderColor: theme.colors.outline,
//     borderRadius: 8,
//     paddingHorizontal: theme.spacing.m,
//     color: theme.colors.onSurface,
//     backgroundColor: '#FFFFFF',
//   },
//   saveButton: {
//     borderRadius: 8,
//   },
// });
