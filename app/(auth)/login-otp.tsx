import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Image, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, TextInput as RNTextInput, Modal } from 'react-native';
import { TextInput, Button, Surface, useTheme, IconButton } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch, sendOtpAsync, verifyOtpAsync, logoutSessionsAsync } from '@store';
import Toast from 'react-native-toast-message';
import { ROUTES } from '@constants/route-constants';
import { CommonStyles as styles } from '@/src/styles/common-styles';
import { getUserNativeDetails } from '@helpers/userNative';
import ActiveSessionsList from '@components/ActiveSessionsList';

export default function LoginOTPScreen() {
  const theme = useTheme();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [otpMode, setOtpMode] = useState(false);
  const [otpArray, setOtpArray] = useState(new Array(6).fill(''));
  const [resendTimer, setResendTimer] = useState(0);

  // Max concurrent login state
  const [showMaxLoginModal, setShowMaxLoginModal] = useState(false);
  const [maxLoginData, setMaxLoginData] = useState<any>(null);
  const [sessionLogoutLoading, setSessionLogoutLoading] = useState(false);

  const otpRefs = useRef<(RNTextInput | null)[]>([]);
  const { isLoading, isVerifyingOtp } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    let interval: any;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const validateEmail = (val: string) => {
    if (!val) return 'Email or Phone is required';
    if (val.includes('@')) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(val)) return 'Invalid email format';
    }
    return '';
  };

  const handleSendOtp = async () => {
    const error = validateEmail(email);
    if (error) {
      setEmailError(error);
      return;
    }
    setEmailError('');

    try {
      const resultAction = await dispatch(sendOtpAsync({ email }));
      if (sendOtpAsync.fulfilled.match(resultAction)) {
        setOtpMode(true);
        setResendTimer(30);
        Toast.show({
          type: 'success',
          text1: `OTP sent to ${email}`,
        });
      } else {
        const errorMsg = (resultAction.payload as any)?.message || String(resultAction.payload || 'Failed to send OTP');
        Toast.show({
          type: 'error',
          text1: errorMsg,
        });
      }
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Failed to send OTP',
      });
    }
  };

  const handleVerifyOtp = async () => {
    const otpValue = otpArray.join('');
    if (otpValue.length < 6) {
      Toast.show({
        type: 'error',
        text1: 'Please enter all 6 digits',
      });
      return;
    }

    try {
      const resultAction = await dispatch(verifyOtpAsync({
        email,
        otp: otpValue,
        user_native: getUserNativeDetails()
      }));

      if (verifyOtpAsync.fulfilled.match(resultAction)) {
        const data = resultAction.payload;

        // Max login limit reached
        if (data && data.max_login_reached) {
          setMaxLoginData(data);
          setShowMaxLoginModal(true);
          return;
        }

        if (data.companiesList && data.companiesList.length > 0 && !data.user.default_company_id) {
          router.push(ROUTES.AUTH.SELECT_COMPANY as any);
        } else {
          Toast.show({
            type: 'success',
            text1: 'Logged in successfully',
          });
          router.replace(ROUTES.MAIN.DASHBOARD as any);
        }
      } else {
        const errorMsg = (resultAction.payload as any)?.message || String(resultAction.payload || 'Invalid OTP');
        Toast.show({
          type: 'error',
          text1: errorMsg,
        });
      }
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Verification failed',
      });
    }
  };

  const handleSessionLogout = async (accesstoken_id: string) => {
    setSessionLogoutLoading(true);
    try {
      const resultAction = await dispatch(logoutSessionsAsync([accesstoken_id]));
      if (logoutSessionsAsync.fulfilled.match(resultAction)) {
        setMaxLoginData((prev: any) => ({
          ...prev,
          sessions: prev?.sessions?.filter((s: any) => s.accesstoken_id !== accesstoken_id),
        }));
        Toast.show({ type: 'success', text1: 'Session ended', text2: 'Session logged out. Tap Verify to sign in.' });
      } else {
        Toast.show({ type: 'error', text1: 'Failed to logout session' });
      }
    } catch {
      Toast.show({ type: 'error', text1: 'Error logging out session' });
    } finally {
      setSessionLogoutLoading(false);
    }
  };

  const handleTryAgain = async () => {
    setShowMaxLoginModal(false);
    setMaxLoginData(null);
    handleVerifyOtp();
  };

  const handleOtpChange = (val: string, index: number) => {
    const newOtp = [...otpArray];
    newOtp[index] = val.slice(-1);
    setOtpArray(newOtp);

    if (val && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otpArray[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.authContainer}
    >
      <ScrollView 
        contentContainerStyle={styles.authScrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.authLogoContainer}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.authLogo}
            resizeMode="contain"
          />
        </View>

        <Surface style={styles.authCard} elevation={2}>
          <Text variant="title" style={styles.authTitle}>OTP Login</Text>
          <Text variant="subtitle" style={styles.authSubtitle}>
            {otpMode ? `Enter the 6-digit code sent to ${email}` : 'Enter your email or phone to receive an OTP'}
          </Text>

          <View style={styles.authForm}>
            <TextInput
              label="Email or Phone"
              value={email}
              onChangeText={(val) => {
                setEmail(val);
                setEmailError('');
              }}
              error={Boolean(emailError)}
              mode="outlined"
              style={styles.authInput}
              disabled={otpMode}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            {emailError ? <Text style={styles.authErrorText}>{emailError}</Text> : null}

            {!otpMode ? (
              <View style={styles.authButtonRow}>
                <Button
                  mode="outlined"
                  onPress={() => router.back()}
                  style={[styles.authButton, { flex: 1, marginRight: 8 }]}
                >
                  Back
                </Button>
                <Button
                  mode="contained"
                  onPress={handleSendOtp}
                  loading={isLoading}
                  disabled={isLoading}
                  style={[styles.authButton, { flex: 2 }]}
                >
                  Send OTP
                </Button>
              </View>
            ) : (
              <View style={styles.authOtpSection}>
                <View style={styles.authOtpContainer}>
                  {otpArray.map((digit, idx) => (
                    <RNTextInput
                      key={idx}
                      ref={(el) => { otpRefs.current[idx] = el; }}
                      style={[styles.authOtpInput, { borderColor: digit ? theme.colors.primary : '#E0E0E0' }]}
                      keyboardType="number-pad"
                      maxLength={1}
                      value={digit}
                      onChangeText={(val) => handleOtpChange(val, idx)}
                      onKeyPress={(e) => handleKeyPress(e, idx)}
                    />
                  ))}
                </View>
 
                <View style={styles.authResendContainer}>
                  {resendTimer > 0 ? (
                    <Text variant="bodySmall" style={styles.authTimerText}>
                      Resend OTP in {resendTimer}s
                    </Text>
                  ) : (
                    <TouchableOpacity onPress={handleSendOtp}>
                      <Text variant="bodySmall" style={styles.authResendLink}>
                        Resend OTP
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
 
                <View style={styles.authButtonRow}>
                  <Button
                    mode="outlined"
                    onPress={() => setOtpMode(false)}
                    style={[styles.authButton, { flex: 1, marginRight: 8 }]}
                  >
                    Change Email
                  </Button>
                  <Button
                    mode="contained"
                    onPress={handleVerifyOtp}
                    loading={isVerifyingOtp}
                    disabled={isVerifyingOtp}
                    style={[styles.authButton, { flex: 1 }]}
                  >
                    Verify
                  </Button>
                </View>
              </View>
            )}
          </View>
        </Surface>

        <View style={styles.authFooter}>
          <Text variant="bodySmall" style={styles.authCopyright}>
            &copy; {new Date().getFullYear()} WeServe Codes Pvt. Ltd.
          </Text>
        </View>
      </ScrollView>

      {/* Max Concurrent Login Modal */}
      <Modal
        visible={showMaxLoginModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMaxLoginModal(false)}
      >
        <View style={modalStyles.overlay}>
          <Surface style={modalStyles.contentCard} elevation={4}>
            <View style={modalStyles.header}>
              <Text style={modalStyles.title}>Login Limit Reached</Text>
              <TouchableOpacity onPress={() => setShowMaxLoginModal(false)}>
                <IconButton icon="close" size={20} />
              </TouchableOpacity>
            </View>

            <Text style={modalStyles.subtitle}>
              You have reached the maximum number of active {maxLoginData?.is_web ? 'web' : 'app'} sessions.
              Log out an existing session below, then tap <Text style={{ fontWeight: '700' }}>Try Again</Text>.
            </Text>

            <ScrollView style={{ flexShrink: 1 }} showsVerticalScrollIndicator={false}>
              <ActiveSessionsList
                data={maxLoginData}
                canLogout={true}
                onSessionLogout={handleSessionLogout}
                loading={sessionLogoutLoading}
              />
            </ScrollView>

            <View style={modalStyles.buttonRow}>
              <Button
                mode="outlined"
                onPress={() => setShowMaxLoginModal(false)}
                style={{ flex: 1 }}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleTryAgain}
                style={{ flex: 1 }}
              >
                Try Again
              </Button>
            </View>
          </Surface>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  contentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 12,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
});


