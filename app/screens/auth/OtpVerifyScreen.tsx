import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { DEMO_OTP } from '../../data/seed';
import { AuthScreenProps } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, radius } from '../../theme/colors';

const CODE_LENGTH = 4;
const RESEND_SECONDS = 30;

const OtpVerifyScreen = ({ navigation, route }: AuthScreenProps<'OtpVerify'>) => {
  const { phone } = route.params;
  const verifyOtp = useAuthStore((s) => s.verifyOtp);
  const requestOtp = useAuthStore((s) => s.requestOtp);

  const inputRef = useRef<TextInput>(null);
  const verifyingRef = useRef(false);
  const shakeX = useRef(new Animated.Value(0)).current;

  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  // Resend countdown
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const shake = useCallback(() => {
    shakeX.setValue(0);
    Animated.sequence(
      [12, -12, 9, -9, 5, -5, 0].map((toValue) =>
        Animated.timing(shakeX, { toValue, duration: 45, useNativeDriver: true }),
      ),
    ).start();
  }, [shakeX]);

  const verify = useCallback(
    async (value: string) => {
      if (verifyingRef.current || value.length !== CODE_LENGTH) return;
      verifyingRef.current = true;
      setVerifying(true);
      setError(null);
      const ok = await verifyOtp(value);
      verifyingRef.current = false;
      setVerifying(false);
      if (ok) {
        navigation.replace('ProfileSetup');
        return;
      }
      setError(`Incorrect code. For this demo, use ${DEMO_OTP}`);
      setCode('');
      shake();
      inputRef.current?.focus();
    },
    [navigation, shake, verifyOtp],
  );

  // Verify automatically as soon as all digits are entered
  useEffect(() => {
    if (code.length === CODE_LENGTH) verify(code);
  }, [code, verify]);

  const handleChange = (text: string) => {
    if (verifyingRef.current) return;
    setCode(text.replace(/\D/g, '').slice(0, CODE_LENGTH));
    if (error) setError(null);
  };

  const handleResend = async () => {
    setResending(true);
    setResent(false);
    setError(null);
    setCode('');
    await requestOtp(phone);
    setResending(false);
    setResent(true);
    setSecondsLeft(RESEND_SECONDS);
    inputRef.current?.focus();
  };

  const activeIndex = Math.min(code.length, CODE_LENGTH - 1);
  const countdown = `0:${secondsLeft.toString().padStart(2, '0')}`;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header title="Verify number" showBackButton onBackPress={() => navigation.goBack()} borderless />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.iconCircle}>
            <Icon name="chatbubble-ellipses" size={34} color={colors.primary} />
          </View>
          <Text style={styles.title}>Enter verification code</Text>
          <Text style={styles.body}>
            Enter the 4-digit code sent to{'\n'}
            <Text style={styles.phone}>+91 {phone}</Text>
            {'  '}
            <Text style={styles.link} onPress={() => navigation.goBack()} accessibilityRole="link">
              Change
            </Text>
          </Text>

          <View style={styles.demoBanner}>
            <Icon name="flask-outline" size={16} color={colors.accent} />
            <Text style={styles.demoText}>
              Demo mode · OTP is <Text style={styles.demoCode}>{DEMO_OTP}</Text>
            </Text>
          </View>

          <Animated.View style={{ transform: [{ translateX: shakeX }] }}>
            <Pressable
              style={styles.boxes}
              onPress={() => inputRef.current?.focus()}
              accessibilityLabel="One-time code"
            >
              {Array.from({ length: CODE_LENGTH }).map((_, i) => {
                const digit = code[i];
                const isActive = focused && !verifying && i === activeIndex && !digit;
                return (
                  <View
                    key={i}
                    style={[
                      styles.box,
                      digit ? styles.boxFilled : null,
                      isActive ? styles.boxActive : null,
                      error ? styles.boxError : null,
                    ]}
                  >
                    {digit ? (
                      <Text style={styles.digit}>{digit}</Text>
                    ) : isActive ? (
                      <View style={styles.caret} />
                    ) : null}
                  </View>
                );
              })}
            </Pressable>
          </Animated.View>

          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={handleChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            maxLength={CODE_LENGTH}
            autoFocus
            caretHidden
            style={styles.hiddenInput}
          />

          {error ? (
            <View style={styles.errorRow}>
              <Icon name="alert-circle" size={16} color={colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Button
            title="Verify"
            onPress={() => verify(code)}
            loading={verifying}
            disabled={code.length !== CODE_LENGTH}
            fullWidth
            style={styles.verifyButton}
          />

          <View style={styles.resendRow}>
            <Text style={styles.resendLabel}>Didn't get the code? </Text>
            {resending ? (
              <Text style={styles.resendMuted}>Sending…</Text>
            ) : secondsLeft > 0 ? (
              <Text style={styles.resendMuted}>Resend in {countdown}</Text>
            ) : (
              <Text style={styles.link} onPress={handleResend} accessibilityRole="button">
                Resend code
              </Text>
            )}
          </View>
          {resent ? (
            <View style={styles.resentRow}>
              <Icon name="checkmark-circle" size={15} color={colors.success} />
              <Text style={styles.resentText}>A new code has been sent to +91 {phone}</Text>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    alignItems: 'center',
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.dark,
    marginTop: 20,
    textAlign: 'center',
  },
  body: {
    fontSize: 15,
    color: colors.gray,
    textAlign: 'center',
    lineHeight: 23,
    marginTop: 8,
  },
  phone: {
    fontWeight: '700',
    color: colors.dark,
  },
  link: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  demoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.accentLight,
  },
  demoText: {
    marginLeft: 6,
    fontSize: 13,
    color: colors.darkSecondary,
    fontWeight: '500',
  },
  demoCode: {
    fontWeight: '800',
    color: colors.accent,
    letterSpacing: 1,
  },
  boxes: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 28,
  },
  box: {
    width: 62,
    height: 66,
    marginHorizontal: 7,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: {
    borderColor: colors.darkSecondary,
    backgroundColor: colors.white,
  },
  boxActive: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.white,
    shadowColor: colors.primary,
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  boxError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  digit: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.dark,
  },
  caret: {
    width: 2,
    height: 28,
    borderRadius: 1,
    backgroundColor: colors.primary,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  errorText: {
    marginLeft: 6,
    fontSize: 13,
    fontWeight: '600',
    color: colors.error,
  },
  verifyButton: {
    marginTop: 28,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
  },
  resendLabel: {
    fontSize: 14,
    color: colors.gray,
  },
  resendMuted: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.grayMedium,
  },
  resentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  resentText: {
    marginLeft: 5,
    fontSize: 13,
    color: colors.success,
    fontWeight: '500',
  },
});

export default OtpVerifyScreen;
