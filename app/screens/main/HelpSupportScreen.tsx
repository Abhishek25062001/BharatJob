import React, { useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { RootScreenProps } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, radius, shadow } from '../../theme/colors';

const CONTACTS = [
  {
    key: 'call',
    icon: 'call',
    label: 'Call us',
    detail: '1800 123 4567',
    note: 'Toll-free',
    color: colors.primary,
    bg: colors.primaryLight,
    url: 'tel:18001234567',
  },
  {
    key: 'whatsapp',
    icon: 'logo-whatsapp',
    label: 'WhatsApp',
    detail: '+91 12345 67890',
    note: 'Fastest reply',
    color: '#16A34A',
    bg: '#DCFCE7',
    url: 'https://wa.me/911234567890',
  },
  {
    key: 'email',
    icon: 'mail',
    label: 'Email',
    detail: 'support@bharatjobs.example',
    note: 'Within 24 hrs',
    color: colors.accent,
    bg: colors.accentLight,
    url: 'mailto:support@bharatjobs.example',
  },
];

const FAQS = [
  {
    q: 'How do I apply for a job?',
    a: 'Open any job and tap “Apply now”. Your BharatJobs profile and resume are sent to the recruiter instantly — no need to visit the office or pay anyone. You can track every application in the Applied tab.',
  },
  {
    q: 'I didn’t receive the OTP. What should I do?',
    a: 'Check that your mobile number is correct and you have network coverage. Wait 30 seconds and tap “Resend OTP”. If it still doesn’t arrive, restart your phone or contact us on WhatsApp.',
  },
  {
    q: 'How does profile verification work?',
    a: 'Go to Profile → View public profile and tap “Verify with Aadhaar”. Verified profiles get a blue badge and up to 3x more calls from recruiters. We never show your Aadhaar number to anyone.',
  },
  {
    q: 'How do I spot a fake job?',
    a: 'Real employers never ask for registration fees, security deposits or payment for uniforms or training. Be careful of salaries that sound too good to be true, and of interviews at homes or hotels. Report anything suspicious using the form below.',
  },
  {
    q: 'Is the salary shown on the job correct?',
    a: 'Recruiters must show the monthly salary range before posting. If the salary offered at the interview is lower than what was listed, please report the job so our team can review it.',
  },
  {
    q: 'When will the recruiter reply?',
    a: 'Most recruiters reply within 1–2 working days. You’ll get a notification when your application is viewed, when you’re shortlisted and when a recruiter sends you a message.',
  },
  {
    q: 'How do I delete my account?',
    a: 'Go to Profile → Settings → Delete account. Your profile, applications and chats will be removed. You can create a new account any time with your phone number.',
  },
];

const SAFETY_TIPS = [
  { icon: 'cash-outline', text: 'BharatJobs and real employers never ask for money to give you a job.' },
  { icon: 'key-outline', text: 'Never share your OTP, UPI PIN or bank details with anyone.' },
  { icon: 'business-outline', text: 'Attend interviews only at the office address shown on the job.' },
  { icon: 'shield-checkmark-outline', text: 'Prefer jobs with the blue verified tick next to the company name.' },
];

const HelpSupportScreen = ({ navigation }: RootScreenProps<'HelpSupport'>) => {
  const insets = useSafeAreaInsets();
  const userName = useAuthStore((s) => s.user?.name);
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [report, setReport] = useState('');

  const firstName = userName?.split(' ')[0];

  const openContact = (c: (typeof CONTACTS)[number]) =>
    Linking.openURL(c.url).catch(() =>
      Alert.alert(`Couldn’t open ${c.label}`, `You can reach us at ${c.detail}.`),
    );

  const toggleFaq = (index: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenIndex((current) => (current === index ? null : index));
  };

  const submitReport = () => {
    if (report.trim().length < 10) {
      Alert.alert('Tell us a little more', 'Please add the job title, company name and what happened.');
      return;
    }
    Keyboard.dismiss();
    setReport('');
    Alert.alert(
      'Thank you for reporting',
      'Our trust & safety team will review this job within 24 hours and remove it if it breaks our rules. Your report is anonymous.',
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title="Help & support" showBackButton onBackPress={() => navigation.goBack()} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <Icon name="help-buoy-outline" size={26} color={colors.white} />
            </View>
            <Text style={styles.heroTitle}>
              {firstName ? `How can we help, ${firstName}?` : 'How can we help?'}
            </Text>
            <Text style={styles.heroBody}>
              Our support team speaks Hindi, English and Marathi. We’re available 9 AM – 9 PM, all
              7 days.
            </Text>
          </View>

          <View style={styles.contacts}>
            {CONTACTS.map((c) => (
              <TouchableOpacity
                key={c.key}
                style={styles.contactCard}
                onPress={() => openContact(c)}
                activeOpacity={0.8}
              >
                <View style={[styles.contactIcon, { backgroundColor: c.bg }]}>
                  <Icon name={c.icon} size={22} color={c.color} />
                </View>
                <Text style={styles.contactLabel}>{c.label}</Text>
                <Text style={styles.contactNote}>{c.note}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Frequently asked questions</Text>
          <View style={styles.card}>
            {FAQS.map((f, i) => {
              const open = openIndex === i;
              return (
                <View key={f.q} style={[styles.faq, i > 0 && styles.faqBorder]}>
                  <TouchableOpacity
                    style={styles.faqHeader}
                    onPress={() => toggleFaq(i)}
                    activeOpacity={0.7}
                    accessibilityState={{ expanded: open }}
                  >
                    <Text style={[styles.faqQuestion, open && styles.faqQuestionOpen]}>{f.q}</Text>
                    <Icon
                      name={open ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={open ? colors.primary : colors.grayMedium}
                    />
                  </TouchableOpacity>
                  {open ? <Text style={styles.faqAnswer}>{f.a}</Text> : null}
                </View>
              );
            })}
          </View>

          <Text style={styles.sectionTitle}>Report a fake job</Text>
          <View style={[styles.card, styles.reportCard]}>
            <View style={styles.reportTop}>
              <View style={styles.reportIcon}>
                <Icon name="flag-outline" size={20} color={colors.error} />
              </View>
              <Text style={styles.reportText}>
                Asked to pay money, or the job wasn’t what was promised? Tell us and we’ll take action.
              </Text>
            </View>
            <TextInput
              style={styles.reportInput}
              value={report}
              onChangeText={setReport}
              placeholder="Job title, company and what happened…"
              placeholderTextColor={colors.grayMedium}
              multiline
              maxLength={500}
              textAlignVertical="top"
            />
            <Button
              title="Submit report"
              icon="send"
              variant="danger"
              size="medium"
              onPress={submitReport}
              disabled={!report.trim()}
              fullWidth
              style={styles.reportButton}
            />
          </View>

          <Text style={styles.sectionTitle}>Stay safe</Text>
          <View style={[styles.card, styles.safetyCard]}>
            {SAFETY_TIPS.map((tip) => (
              <View key={tip.text} style={styles.tip}>
                <View style={styles.tipIcon}>
                  <Icon name={tip.icon} size={17} color={colors.success} />
                </View>
                <Text style={styles.tipText}>{tip.text}</Text>
              </View>
            ))}
          </View>

          <View style={styles.legalRow}>
            <TouchableOpacity onPress={() => navigation.navigate('TermsOfService')}>
              <Text style={styles.legalLink}>Terms of service</Text>
            </TouchableOpacity>
            <Text style={styles.legalDot}>·</Text>
            <TouchableOpacity onPress={() => navigation.navigate('PrivacyPolicy')}>
              <Text style={styles.legalLink}>Privacy policy</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  content: {
    padding: 16,
  },
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: 20,
    overflow: 'hidden',
  },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.white,
  },
  heroBody: {
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 6,
  },
  contacts: {
    flexDirection: 'row',
    marginTop: 12,
    marginHorizontal: -4,
  },
  contactCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: 16,
    paddingHorizontal: 6,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  contactIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  contactLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  contactNote: {
    fontSize: 11,
    color: colors.gray,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.dark,
    marginTop: 24,
    marginBottom: 10,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  faq: {
    paddingHorizontal: 16,
  },
  faqBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.dark,
    marginRight: 10,
  },
  faqQuestionOpen: {
    color: colors.primary,
  },
  faqAnswer: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.gray,
    paddingBottom: 16,
    marginTop: -4,
  },
  reportCard: {
    padding: 16,
  },
  reportTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reportIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 13,
    lineHeight: 19,
    color: colors.darkSecondary,
  },
  reportInput: {
    minHeight: 96,
    marginTop: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    paddingTop: 12,
    fontSize: 15,
    lineHeight: 21,
    color: colors.dark,
  },
  reportButton: {
    marginTop: 12,
  },
  safetyCard: {
    padding: 16,
    paddingBottom: 6,
    backgroundColor: colors.successLight,
    borderColor: '#A7F3D0',
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tipIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    lineHeight: 20,
    color: colors.darkSecondary,
  },
  legalRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  legalLink: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  legalDot: {
    marginHorizontal: 8,
    color: colors.grayMedium,
  },
});

export default HelpSupportScreen;
