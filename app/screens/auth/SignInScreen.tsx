import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { DEMO_OTP } from '../../data/seed';
import { AppNavigation, AuthScreenProps } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, radius } from '../../theme/colors';

/** Keeps at most 10 digits; drops a pasted +91 / 0 prefix. */
const toDigits = (text: string) => {
  let digits = text.replace(/\D/g, '');
  if (digits.length >= 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
};

/** "9876543210" -> "98765 43210" */
const formatPhone = (digits: string) =>
  digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;

const validatePhone = (digits: string): string | null => {
  if (digits.length === 0) return 'Please enter your mobile number';
  if (digits.length < 10) return 'Mobile number must be 10 digits';
  if (!/^[6-9]/.test(digits)) return 'Indian mobile numbers start with 6, 7, 8 or 9';
  return null;
};

type QuickMethod = 'google' | 'email';

const SignInScreen = ({ navigation }: AuthScreenProps<'SignIn'>) => {
  const appNavigation = useNavigation<AppNavigation>();
  const requestOtp = useAuthStore((s) => s.requestOtp);
  const quickLogin = useAuthStore((s) => s.quickLogin);

  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [sending, setSending] = useState(false);
  const [quickLoading, setQuickLoading] = useState<QuickMethod | null>(null);

  const busy = sending || quickLoading !== null;
  const isValid = validatePhone(digits) === null;

  const handleChange = (text: string) => {
    setDigits(toDigits(text));
    if (error) setError(null);
  };

  const handleGetOtp = async () => {
    const problem = validatePhone(digits);
    if (problem) {
      setError(problem);
      return;
    }
    const formatted = formatPhone(digits);
    setSending(true);
    try {
      await requestOtp(formatted);
      navigation.navigate('OtpVerify', { phone: formatted });
    } finally {
      setSending(false);
    }
  };

  const handleQuickLogin = async (method: QuickMethod) => {
    setQuickLoading(method);
    try {
      // RootNavigator switches to the main app as soon as the user is logged in.
      await quickLogin();
    } catch {
      setQuickLoading(null);
    }
  };

  const changeLanguage = () => {
    const inStack = navigation.getState().routes.some((r) => r.name === 'LanguageSelection');
    if (inStack) {
      navigation.popTo('LanguageSelection');
    } else {
      navigation.navigate('LanguageSelection');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <BrandLogo size={64} showWordmark wordmarkSize={26} />
            <Text style={styles.headline}>Aapki Agli Job Yahan Hai</Text>
            <Text style={styles.subtitle}>
              Join lakhs of job seekers finding verified local jobs every day.
            </Text>
          </View>

          <Text style={styles.label}>Mobile number</Text>
          <View
            style={[
              styles.phoneField,
              focused && styles.phoneFieldFocused,
              error ? styles.phoneFieldError : null,
            ]}
          >
            <View style={styles.prefix}>
              <View style={styles.flag}>
                <View style={[styles.flagStripe, styles.flagSaffron]} />
                <View style={[styles.flagStripe, styles.flagWhite]} />
                <View style={[styles.flagStripe, styles.flagGreen]} />
              </View>
              <Text style={styles.prefixText}>+91</Text>
            </View>
            <TextInput
              style={styles.phoneInput}
              value={formatPhone(digits)}
              onChangeText={handleChange}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onSubmitEditing={handleGetOtp}
              placeholder="98765 43210"
              placeholderTextColor={colors.grayMedium}
              keyboardType="number-pad"
              textContentType="telephoneNumber"
              autoComplete="tel"
              maxLength={16}
              returnKeyType="done"
              editable={!busy}
              accessibilityLabel="Mobile number"
            />
            {isValid ? (
              <Icon name="checkmark-circle" size={22} color={colors.success} />
            ) : null}
          </View>
          {error ? (
            <View style={styles.errorRow}>
              <Icon name="alert-circle" size={15} color={colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Button
            title="Get OTP"
            onPress={handleGetOtp}
            loading={sending}
            disabled={quickLoading !== null}
            fullWidth
            style={styles.otpButton}
          />

          <View style={styles.hintRow}>
            <Icon name="information-circle-outline" size={15} color={colors.accent} />
            <Text style={styles.hintText}>
              Demo build: OTP is <Text style={styles.hintStrong}>{DEMO_OTP}</Text>
            </Text>
          </View>
          <Text style={styles.newHere}>New here? Just enter your number to sign up.</Text>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          <Button
            title="Continue with Google"
            icon="logo-google"
            variant="outline"
            onPress={() => handleQuickLogin('google')}
            loading={quickLoading === 'google'}
            disabled={busy}
            fullWidth
          />
          <Button
            title="Continue with Email"
            icon="mail-outline"
            variant="outline"
            onPress={() => handleQuickLogin('email')}
            loading={quickLoading === 'email'}
            disabled={busy}
            fullWidth
            style={styles.emailButton}
          />
          <Text style={styles.caption}>Demo sign-in with a sample profile</Text>

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.languageLink}
              onPress={changeLanguage}
              disabled={busy}
              accessibilityRole="button"
            >
              <Icon name="language-outline" size={17} color={colors.primary} />
              <Text style={styles.languageText}>Change language / भाषा बदलें</Text>
            </TouchableOpacity>

            <Text style={styles.terms}>
              By continuing, you agree to our{' '}
              <Text style={styles.link} onPress={() => appNavigation.navigate('TermsOfService')}>
                Terms of Service
              </Text>{' '}
              and{' '}
              <Text style={styles.link} onPress={() => appNavigation.navigate('PrivacyPolicy')}>
                Privacy Policy
              </Text>
              .
            </Text>
          </View>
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
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 12,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headline: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.dark,
    textAlign: 'center',
    marginTop: 18,
  },
  subtitle: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
    maxWidth: 300,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.darkSecondary,
    marginBottom: 8,
  },
  phoneField: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingRight: 14,
    backgroundColor: colors.white,
  },
  phoneFieldFocused: {
    borderColor: colors.primary,
  },
  phoneFieldError: {
    borderColor: colors.error,
  },
  prefix: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
    paddingHorizontal: 14,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    backgroundColor: colors.backgroundSecondary,
    borderTopLeftRadius: radius.md,
    borderBottomLeftRadius: radius.md,
  },
  flag: {
    width: 20,
    height: 14,
    borderRadius: 2,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    marginRight: 8,
  },
  flagStripe: {
    flex: 1,
  },
  flagSaffron: {
    backgroundColor: '#FF9933',
  },
  flagWhite: {
    backgroundColor: colors.white,
  },
  flagGreen: {
    backgroundColor: '#138808',
  },
  prefixText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
  },
  phoneInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 14,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 1,
    color: colors.dark,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  errorText: {
    marginLeft: 6,
    fontSize: 13,
    color: colors.error,
    fontWeight: '500',
  },
  otpButton: {
    marginTop: 16,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accentLight,
  },
  hintText: {
    marginLeft: 5,
    fontSize: 12,
    color: colors.darkSecondary,
  },
  hintStrong: {
    fontWeight: '800',
    color: colors.accent,
  },
  newHere: {
    fontSize: 13,
    color: colors.gray,
    textAlign: 'center',
    marginTop: 10,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    fontWeight: '600',
    color: colors.grayMedium,
    letterSpacing: 1,
  },
  emailButton: {
    marginTop: 12,
  },
  caption: {
    fontSize: 12,
    color: colors.grayMedium,
    textAlign: 'center',
    marginTop: 10,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 18,
    alignItems: 'center',
  },
  languageLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  languageText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  terms: {
    fontSize: 12,
    color: colors.gray,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 10,
  },
  link: {
    color: colors.primary,
    fontWeight: '600',
  },
});

export default SignInScreen;
