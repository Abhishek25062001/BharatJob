import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { RootScreenProps } from '../../navigation/types';
import { Preferences, useAuthStore } from '../../store/authStore';
import { useJobsStore } from '../../store/jobsStore';
import { colors, radius } from '../../theme/colors';
import { LanguageCode } from '../../types';

const LANGUAGES: { code: LanguageCode; name: string; native: string; glyph: string }[] = [
  { code: 'hi', name: 'Hindi', native: 'हिंदी', glyph: 'अ' },
  { code: 'en', name: 'English', native: 'English', glyph: 'A' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', glyph: 'அ' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', glyph: 'అ' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', glyph: 'অ' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', glyph: 'म' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', glyph: 'ಅ' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', glyph: 'അ' },
];

const SWITCHES: {
  section: string;
  items: { key: keyof Preferences; icon: string; label: string; description: string }[];
}[] = [
  {
    section: 'Notifications',
    items: [
      {
        key: 'pushNotifications',
        icon: 'notifications-outline',
        label: 'Push notifications',
        description: 'Messages from recruiters and application updates',
      },
      {
        key: 'jobAlerts',
        icon: 'megaphone-outline',
        label: 'Job alerts',
        description: 'New jobs that match your skills and city',
      },
      {
        key: 'whatsappUpdates',
        icon: 'logo-whatsapp',
        label: 'WhatsApp updates',
        description: 'Interview details and alerts on WhatsApp',
      },
      {
        key: 'interviewReminders',
        icon: 'alarm-outline',
        label: 'Interview reminders',
        description: 'A reminder one hour before each interview',
      },
    ],
  },
  {
    section: 'Privacy',
    items: [
      {
        key: 'profileVisibleToRecruiters',
        icon: 'eye-outline',
        label: 'Profile visible to recruiters',
        description: 'Let verified recruiters find you and invite you to apply',
      },
      {
        key: 'showSalaryExpectation',
        icon: 'cash-outline',
        label: 'Show salary expectation',
        description: 'Show your expected salary on your public profile',
      },
    ],
  },
];

interface RowProps {
  icon: string;
  label: string;
  description?: string;
  value?: string;
  danger?: boolean;
  last?: boolean;
  right?: React.ReactNode;
  onPress?: () => void;
}

const Row: React.FC<RowProps> = ({ icon, label, description, value, danger, last, right, onPress }) => {
  const content = (
    <>
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <Icon name={icon} size={18} color={danger ? colors.error : colors.primary} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, danger && styles.rowLabelDanger]}>{label}</Text>
        {description ? <Text style={styles.rowDescription}>{description}</Text> : null}
      </View>
      {value ? (
        <Text style={styles.rowValue} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {right}
      {onPress && !right ? <Icon name="chevron-forward" size={18} color={colors.grayMedium} /> : null}
    </>
  );
  const style = [styles.row, !last && styles.rowBorder];
  return onPress ? (
    <TouchableOpacity style={style} onPress={onPress} activeOpacity={0.7}>
      {content}
    </TouchableOpacity>
  ) : (
    <View style={style}>{content}</View>
  );
};

const Group: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <View style={styles.group}>
    <Text style={styles.groupTitle}>{title}</Text>
    <View style={styles.groupCard}>{children}</View>
  </View>
);

const SettingsScreen = ({ navigation }: RootScreenProps<'Settings'>) => {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const language = useAuthStore((s) => s.language) ?? 'en';
  const preferences = useAuthStore((s) => s.preferences);
  const setLanguage = useAuthStore((s) => s.setLanguage);
  const setPreference = useAuthStore((s) => s.setPreference);
  const logout = useAuthStore((s) => s.logout);
  const recentSearches = useJobsStore((s) => s.recentSearches);
  const clearRecentSearches = useJobsStore((s) => s.clearRecentSearches);

  const [languageOpen, setLanguageOpen] = useState(false);

  const current = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[1];

  const clearHistory = () => {
    if (recentSearches.length === 0) {
      Alert.alert('Nothing to clear', 'Your search history is already empty.');
      return;
    }
    clearRecentSearches();
    Alert.alert('Search history cleared', 'Your recent job searches have been removed.');
  };

  const confirmLogout = () =>
    Alert.alert('Log out?', 'You can sign in again any time with your phone number.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);

  const confirmDelete = () =>
    Alert.alert(
      'Delete account?',
      'This is a demo app. Deleting your account signs you out and clears the demo data on this device — applications, chats and saved jobs. This can’t be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete account', style: 'destructive', onPress: logout },
      ],
    );

  const chooseLanguage = (code: LanguageCode) => {
    setLanguage(code);
    setLanguageOpen(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title="Settings" showBackButton onBackPress={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <Group title="App">
          <Row
            icon="language-outline"
            label="App language"
            description="Used for job alerts and messages"
            value={current.native}
            onPress={() => setLanguageOpen(true)}
            last
          />
        </Group>

        {SWITCHES.map((group) => (
          <Group key={group.section} title={group.section}>
            {group.items.map((item, i) => (
              <Row
                key={item.key}
                icon={item.icon}
                label={item.label}
                description={item.description}
                last={i === group.items.length - 1}
                right={
                  <Switch
                    value={preferences[item.key]}
                    onValueChange={(v) => setPreference(item.key, v)}
                    trackColor={{ true: colors.primary, false: colors.border }}
                    accessibilityLabel={item.label}
                  />
                }
              />
            ))}
          </Group>
        ))}

        <Group title="Account">
          <Row
            icon="phone-portrait-outline"
            label="Phone number"
            description="Verified with OTP · can’t be changed"
            value={user?.phone}
            right={<Icon name="checkmark-circle" size={18} color={colors.success} style={styles.verified} />}
          />
          <Row
            icon="mail-outline"
            label="Email"
            value={user?.email || 'Add email'}
            onPress={() => navigation.navigate('ProfileEdit')}
          />
          <Row
            icon="time-outline"
            label="Clear search history"
            description={
              recentSearches.length
                ? `${recentSearches.length} recent search${recentSearches.length > 1 ? 'es' : ''}`
                : 'No recent searches'
            }
            onPress={clearHistory}
            last
          />
        </Group>

        <Group title="Support & legal">
          <Row
            icon="help-buoy-outline"
            label="Help & support"
            onPress={() => navigation.navigate('HelpSupport')}
          />
          <Row
            icon="reader-outline"
            label="Terms of service"
            onPress={() => navigation.navigate('TermsOfService')}
          />
          <Row
            icon="lock-closed-outline"
            label="Privacy policy"
            onPress={() => navigation.navigate('PrivacyPolicy')}
          />
          <Row icon="information-circle-outline" label="App version" value="1.0.0" last />
        </Group>

        <TouchableOpacity style={styles.logout} onPress={confirmLogout} activeOpacity={0.8}>
          <Icon name="log-out-outline" size={20} color={colors.primary} />
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.delete} onPress={confirmDelete} activeOpacity={0.8}>
          <Icon name="trash-outline" size={18} color={colors.error} />
          <Text style={styles.deleteText}>Delete account</Text>
        </TouchableOpacity>
        <Text style={styles.footer}>BharatJobs v1.0.0 · Made for Bharat</Text>
      </ScrollView>

      <Modal
        visible={languageOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLanguageOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setLanguageOpen(false)}>
          <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Choose language</Text>
              <TouchableOpacity
                onPress={() => setLanguageOpen(false)}
                hitSlop={10}
                accessibilityLabel="Close"
              >
                <Icon name="close" size={22} color={colors.gray} />
              </TouchableOpacity>
            </View>
            <Text style={styles.sheetNote}>
              The app is shown in English for now. Your choice is used for job alerts and recruiter
              messages, and full translations are coming soon.
            </Text>
            <ScrollView style={styles.sheetList} showsVerticalScrollIndicator={false}>
              {LANGUAGES.map((l) => {
                const selected = l.code === current.code;
                return (
                  <TouchableOpacity
                    key={l.code}
                    style={[styles.langRow, selected && styles.langRowSelected]}
                    onPress={() => chooseLanguage(l.code)}
                    activeOpacity={0.75}
                  >
                    <View style={[styles.glyph, selected && styles.glyphSelected]}>
                      <Text style={[styles.glyphText, selected && styles.glyphTextSelected]}>{l.glyph}</Text>
                    </View>
                    <View style={styles.langText}>
                      <Text style={styles.langNative}>{l.native}</Text>
                      <Text style={styles.langName}>{l.name}</Text>
                    </View>
                    <Icon
                      name={selected ? 'radio-button-on' : 'radio-button-off'}
                      size={22}
                      color={selected ? colors.primary : colors.grayMedium}
                    />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  content: {
    padding: 16,
  },
  group: {
    marginBottom: 18,
  },
  groupTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.gray,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 4,
  },
  groupCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 58,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconDanger: {
    backgroundColor: colors.errorLight,
  },
  rowText: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.dark,
  },
  rowLabelDanger: {
    color: colors.error,
  },
  rowDescription: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.gray,
    marginTop: 2,
  },
  rowValue: {
    fontSize: 14,
    color: colors.gray,
    marginRight: 6,
    maxWidth: 170,
  },
  verified: {
    marginLeft: 2,
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  logoutText: {
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    paddingVertical: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.errorLight,
  },
  deleteText: {
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '700',
    color: colors.error,
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.grayMedium,
    marginTop: 18,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    maxHeight: '85%',
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginBottom: 10,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.dark,
  },
  sheetNote: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.gray,
    marginTop: 6,
    marginBottom: 12,
  },
  sheetList: {
    flexGrow: 0,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  langRowSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  glyph: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.grayLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphSelected: {
    backgroundColor: colors.primary,
  },
  glyphText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.darkSecondary,
  },
  glyphTextSelected: {
    color: colors.white,
  },
  langText: {
    flex: 1,
    marginLeft: 12,
  },
  langNative: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
  },
  langName: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 1,
  },
});

export default SettingsScreen;
