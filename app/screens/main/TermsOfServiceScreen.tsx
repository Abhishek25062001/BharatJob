import React from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { RootScreenProps } from '../../navigation/types';
import { colors, radius } from '../../theme/colors';

const LAST_UPDATED = '1 December 2026';

const KEY_POINTS = [
  'BharatJobs is free for job seekers. We never charge you to apply.',
  'Keep your profile honest and up to date.',
  'Report any recruiter who asks you for money.',
];

const SECTIONS: { title: string; body?: string; bullets?: string[] }[] = [
  {
    title: 'Acceptance of terms',
    body: 'By creating an account or using the BharatJobs app, you agree to these Terms of Service. If you do not agree, please do not use the app.',
  },
  {
    title: 'Who can use BharatJobs',
    body: 'You must be at least 18 years old and legally allowed to work in India. You may hold only one account, registered with a mobile number that belongs to you.',
  },
  {
    title: 'Your account and profile',
    body: 'You are responsible for the information in your profile and resume. You agree to:',
    bullets: [
      'Provide accurate details about your name, experience, education and skills',
      'Keep your OTP and login private and never share it with anyone',
      'Update your profile when your details change',
      'Not create accounts for other people without their permission',
    ],
  },
  {
    title: 'Applying for jobs',
    body: 'When you apply, your profile, resume and contact preferences are shared with the recruiter for that job. Employers make their own hiring decisions — BharatJobs does not guarantee interviews, offers or employment.',
  },
  {
    title: 'Acceptable use',
    body: 'To keep BharatJobs safe for everyone, you must not:',
    bullets: [
      'Post false, misleading or offensive content',
      'Harass, threaten or abuse recruiters or other users',
      'Use the app for any illegal activity or to collect other users’ data',
      'Copy, modify or reverse engineer the app or its content',
    ],
  },
  {
    title: 'Payments and fake jobs',
    body: 'Job seekers never have to pay to use BharatJobs or to get a job listed on it. If any recruiter asks you for a registration fee, deposit or other payment, do not pay and report the job from Help & support.',
  },
  {
    title: 'Disclaimer and liability',
    body: 'The app is provided “as is”. While we verify recruiters and review job posts, we cannot guarantee the accuracy of every listing. To the extent allowed by law, BharatJobs is not liable for losses arising from your dealings with employers.',
  },
  {
    title: 'Ending your account',
    body: 'You can delete your account at any time from Settings. We may suspend accounts that break these terms, especially in cases of fraud or abuse.',
  },
  {
    title: 'Changes to these terms',
    body: 'We may update these terms from time to time. We will notify you in the app before major changes take effect. Continuing to use BharatJobs means you accept the updated terms.',
  },
  {
    title: 'Governing law',
    body: 'These terms are governed by the laws of India. Any disputes are subject to the exclusive jurisdiction of the courts of Pune, Maharashtra.',
  },
];

const TermsOfServiceScreen = ({ navigation }: RootScreenProps<'TermsOfService'>) => {
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title="Terms of service" showBackButton onBackPress={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.docHeader}>
          <View style={styles.docIcon}>
            <Icon name="reader-outline" size={24} color={colors.primary} />
          </View>
          <Text style={styles.docTitle}>Terms of Service</Text>
          <Text style={styles.updated}>Last updated {LAST_UPDATED}</Text>
        </View>

        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>The short version</Text>
          {KEY_POINTS.map((p) => (
            <View key={p} style={styles.summaryItem}>
              <Icon name="checkmark-circle" size={17} color={colors.primary} />
              <Text style={styles.summaryText}>{p}</Text>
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
          <Text style={styles.contactTitle}>Questions about these terms?</Text>
          <TouchableOpacity
            style={styles.contactRow}
            onPress={() =>
              Linking.openURL('mailto:legal@bharatjobs.example').catch(() =>
                Alert.alert('Email us', 'Write to legal@bharatjobs.example and we’ll reply within 2 working days.'),
              )
            }
          >
            <Icon name="mail-outline" size={16} color={colors.primary} />
            <Text style={styles.contactLink}>legal@bharatjobs.example</Text>
          </TouchableOpacity>
          <View style={styles.contactRow}>
            <Icon name="location-outline" size={16} color={colors.gray} />
            <Text style={styles.contactText}>BharatJobs Technologies, Baner, Pune 411045</Text>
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
    marginBottom: 20,
  },
  docIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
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
  summary: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.dark,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  summaryText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    lineHeight: 20,
    color: colors.darkSecondary,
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
    marginBottom: 10,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  contactLink: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  contactText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: colors.darkSecondary,
  },
});

export default TermsOfServiceScreen;
