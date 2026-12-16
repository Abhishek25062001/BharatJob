import React from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { RootScreenProps } from '../../navigation/types';
import { colors, radius } from '../../theme/colors';

const LAST_UPDATED = '1 December 2026';

const HIGHLIGHTS = [
  { icon: 'ban-outline', text: 'We never sell your personal data.' },
  { icon: 'eye-off-outline', text: 'Your phone number stays hidden until you choose to share it.' },
  { icon: 'trash-outline', text: 'You can delete your account and data at any time.' },
];

const SECTIONS: { title: string; body?: string; bullets?: string[] }[] = [
  {
    title: 'Information we collect',
    body: 'We collect the information you give us when you:',
    bullets: [
      'Sign up with your mobile number and verify it with an OTP',
      'Build your profile and resume — skills, experience, education and languages',
      'Apply for jobs, schedule interviews or chat with recruiters',
      'Contact our support team or report a job',
    ],
  },
  {
    title: 'How we use your information',
    body: 'We use your information to:',
    bullets: [
      'Show you jobs that match your skills, salary expectations and city',
      'Share your profile with recruiters when you apply for their jobs',
      'Send notifications about applications, interviews and messages',
      'Keep the platform safe by detecting fake jobs and fraud',
      'Improve BharatJobs and fix problems',
    ],
  },
  {
    title: 'What recruiters can see',
    body: 'Recruiters see your name, preferred role, city, skills, experience, education and resume. Your expected salary is shown only if you turn on “Show salary expectation” in Settings. You can hide your profile from recruiter search at any time.',
  },
  {
    title: 'Sharing of information',
    body: 'We share information only:',
    bullets: [
      'With employers you apply to or choose to chat with',
      'With service providers who help us run the app, under strict contracts',
      'When required by law or to protect the safety of our users',
    ],
  },
  {
    title: 'Data security',
    body: 'Your data is encrypted in transit and stored on secure servers in India. Access is limited to staff who need it to support you. No method of storage is 100% secure, so please keep your OTP private.',
  },
  {
    title: 'Your rights',
    body: 'Under India’s Digital Personal Data Protection Act, you have the right to:',
    bullets: [
      'Access and download the personal data we hold about you',
      'Correct inaccurate or incomplete information',
      'Withdraw consent and delete your account',
      'Turn off notifications and WhatsApp updates in Settings',
      'Raise a complaint with our Grievance Officer',
    ],
  },
  {
    title: 'Children’s privacy',
    body: 'BharatJobs is meant for people aged 18 and above. We do not knowingly collect information from anyone under 18, and will delete it if we learn that we have.',
  },
  {
    title: 'Changes to this policy',
    body: 'If we make important changes to this policy, we will notify you in the app and update the date at the top of this page.',
  },
];

const PrivacyPolicyScreen = ({ navigation }: RootScreenProps<'PrivacyPolicy'>) => {
  const insets = useSafeAreaInsets();

  const email = () =>
    Linking.openURL('mailto:privacy@bharatjobs.example').catch(() =>
      Alert.alert('Email us', 'Write to privacy@bharatjobs.example and we’ll reply within 2 working days.'),
    );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title="Privacy policy" showBackButton onBackPress={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.docHeader}>
          <View style={styles.docIcon}>
            <Icon name="shield-checkmark-outline" size={24} color={colors.success} />
          </View>
          <Text style={styles.docTitle}>Privacy Policy</Text>
          <Text style={styles.updated}>Last updated {LAST_UPDATED}</Text>
        </View>

        <Text style={styles.intro}>
          Your trust matters to us. This policy explains what information BharatJobs collects, how we
          use it, and the choices you have.
        </Text>

        <View style={styles.highlights}>
          {HIGHLIGHTS.map((h) => (
            <View key={h.text} style={styles.highlight}>
              <View style={styles.highlightIcon}>
                <Icon name={h.icon} size={16} color={colors.success} />
              </View>
              <Text style={styles.highlightText}>{h.text}</Text>
            </View>
          ))}
        </View>

        {SECTIONS.map((s, i) => (
          <View key={s.title} style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Text style={styles.sectionNumber}>{i + 1}. </Text>
              {s.title}
            </Text>
            {s.body ? <Text style={styles.body}>{s.body}</Text> : null}
            {s.bullets?.map((b) => (
              <View key={b} style={styles.bullet}>
                <View style={styles.bulletDot} />
                <Text style={styles.bulletText}>{b}</Text>
              </View>
            ))}
          </View>
        ))}

        <View style={styles.contact}>
          <Text style={styles.contactTitle}>Grievance Officer</Text>
          <Text style={styles.contactText}>
            For privacy questions or to exercise your rights, contact our Grievance Officer. We respond
            within 30 days.
          </Text>
          <TouchableOpacity style={styles.contactRow} onPress={email}>
            <Icon name="mail-outline" size={16} color={colors.primary} />
            <Text style={styles.contactLink}>privacy@bharatjobs.example</Text>
          </TouchableOpacity>
          <View style={styles.contactRow}>
            <Icon name="location-outline" size={16} color={colors.gray} />
            <Text style={[styles.contactText, styles.contactAddress]}>
              BharatJobs Technologies, Baner, Pune 411045
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  docHeader: {
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  docIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  docTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.dark,
    letterSpacing: -0.4,
  },
  updated: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 4,
  },
  intro: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.darkSecondary,
    marginBottom: 16,
  },
  highlights: {
    backgroundColor: colors.successLight,
    borderRadius: radius.lg,
    padding: 16,
    paddingBottom: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    marginBottom: 8,
  },
  highlight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  highlightIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    lineHeight: 20,
    color: colors.darkSecondary,
    fontWeight: '500',
  },
  section: {
    marginTop: 22,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.dark,
    marginBottom: 8,
  },
  sectionNumber: {
    color: colors.primary,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.darkSecondary,
  },
  bullet: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
    paddingLeft: 4,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 9,
    marginRight: 12,
  },
  bulletText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 23,
    color: colors.darkSecondary,
  },
  contact: {
    marginTop: 28,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
  },
  contactTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
    marginBottom: 6,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  contactLink: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  contactText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.darkSecondary,
  },
  contactAddress: {
    flex: 1,
    marginLeft: 8,
  },
});

export default PrivacyPolicyScreen;
