import React from 'react';
import {
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { Avatar } from '../../components/Avatar';
import { Icon } from '../../components/Icon';
import { AppNavigation } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { upcomingInterviews, useJobsStore } from '../../store/jobsStore';
import { selectUnreadNotifications, useNotificationsStore } from '../../store/notificationsStore';
import { colors, radius, shadow } from '../../theme/colors';
import { timeAgo } from '../../utils/format';

interface MenuItem {
  icon: string;
  label: string;
  hint?: string;
  badge?: number;
  color?: string;
  onPress: () => void;
}

const strengthColor = (value: number) =>
  value >= 80 ? colors.success : value >= 50 ? colors.warning : colors.error;

const VERIFICATION = {
  verified: { label: 'Verified', icon: 'shield-checkmark', color: colors.success, bg: colors.successLight },
  pending: { label: 'Verification pending', icon: 'time-outline', color: colors.warning, bg: colors.warningLight },
  unverified: { label: 'Not verified', icon: 'alert-circle-outline', color: colors.gray, bg: colors.grayLight },
} as const;

const ProfileScreen = () => {
  const navigation = useNavigation<AppNavigation>();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const appliedCount = useJobsStore(
    (s) => s.applications.filter((a) => a.status !== 'withdrawn').length,
  );
  const savedCount = useJobsStore((s) => s.savedJobIds.length);
  const interviewCount = useJobsStore((s) => upcomingInterviews(s.interviews).length);
  const unreadNotifications = useNotificationsStore(selectUnreadNotifications);

  if (!user) return null;

  const strength = user.profileStrength;
  const verification = VERIFICATION[user.verificationStatus ?? 'unverified'];

  const confirmLogout = () =>
    Alert.alert('Log out?', 'You can sign in again any time with your phone number.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);

  const shareApp = () =>
    Share.share({
      message:
        'I’m finding verified jobs near me on BharatJobs — delivery, driving, sales, BPO and more, with salary shown upfront. Try it too!',
    }).catch(() => undefined);

  const groups: { title: string; items: MenuItem[] }[] = [
    {
      title: 'My profile',
      items: [
        {
          icon: 'eye-outline',
          label: 'View public profile',
          hint: 'See how recruiters see you',
          onPress: () => navigation.navigate('ProfileView'),
        },
        {
          icon: 'create-outline',
          label: 'Edit profile',
          hint: 'Skills, experience, salary',
          onPress: () => navigation.navigate('ProfileEdit'),
        },
        {
          icon: 'document-text-outline',
          label: 'My resume',
          hint: user.resume ? `Updated ${timeAgo(user.resume.updatedAt).toLowerCase()}` : 'Create a free resume',
          onPress: () => navigation.navigate('ResumeBuilder'),
        },
      ],
    },
    {
      title: 'Jobs & activity',
      items: [
        {
          icon: 'heart-outline',
          label: 'Saved jobs',
          hint: savedCount ? `${savedCount} saved` : 'Nothing saved yet',
          onPress: () => navigation.navigate('SavedJobs'),
        },
        {
          icon: 'notifications-outline',
          label: 'Notifications',
          badge: unreadNotifications,
          onPress: () => navigation.navigate('Notifications'),
        },
      ],
    },
    {
      title: 'Settings & support',
      items: [
        { icon: 'settings-outline', label: 'Settings', onPress: () => navigation.navigate('Settings') },
        {
          icon: 'help-buoy-outline',
          label: 'Help & support',
          onPress: () => navigation.navigate('HelpSupport'),
        },
        {
          icon: 'reader-outline',
          label: 'Terms of service',
          onPress: () => navigation.navigate('TermsOfService'),
        },
        {
          icon: 'lock-closed-outline',
          label: 'Privacy policy',
          onPress: () => navigation.navigate('PrivacyPolicy'),
        },
        { icon: 'share-social-outline', label: 'Share BharatJobs', onPress: shareApp },
      ],
    },
  ];

  const stats = [
    {
      label: 'Applied',
      value: appliedCount,
      icon: 'paper-plane-outline',
      onPress: () => navigation.navigate('Main', { screen: 'Applied' }),
    },
    {
      label: 'Saved',
      value: savedCount,
      icon: 'heart-outline',
      onPress: () => navigation.navigate('SavedJobs'),
    },
    {
      label: 'Interviews',
      value: interviewCount,
      icon: 'calendar-outline',
      onPress: () => navigation.navigate('InterviewSchedule', undefined),
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.screenTitle}>Profile</Text>
        <TouchableOpacity
          style={styles.topButton}
          onPress={() => navigation.navigate('Settings')}
          accessibilityLabel="Settings"
        >
          <Icon name="settings-outline" size={21} color={colors.dark} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Identity card */}
        <TouchableOpacity
          style={styles.card}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('ProfileView')}
        >
          <View style={styles.identity}>
            <Avatar name={user.name} size={72} color={colors.primary} />
            <View style={styles.identityText}>
              <Text style={styles.name} numberOfLines={1}>
                {user.name}
              </Text>
              {user.preferredRole ? (
                <Text style={styles.role} numberOfLines={1}>
                  {user.preferredRole}
                </Text>
              ) : null}
              <View style={[styles.verifyBadge, { backgroundColor: verification.bg }]}>
                <Icon name={verification.icon} size={13} color={verification.color} />
                <Text style={[styles.verifyText, { color: verification.color }]}>
                  {verification.label}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => navigation.navigate('ProfileEdit')}
              accessibilityLabel="Edit profile"
            >
              <Icon name="create-outline" size={19} color={colors.primary} />
            </TouchableOpacity>
          </View>
          <View style={styles.divider} />
          <View style={styles.contactRow}>
            <View style={styles.contactItem}>
              <Icon name="call-outline" size={15} color={colors.gray} />
              <Text style={styles.contactText} numberOfLines={1}>
                {user.phone || 'Add phone'}
              </Text>
            </View>
            <View style={styles.contactItem}>
              <Icon name="location-outline" size={15} color={colors.gray} />
              <Text style={styles.contactText} numberOfLines={1}>
                {user.city || 'Add your city'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Profile strength */}
        <View style={styles.card}>
          <View style={styles.strengthHeader}>
            <Text style={styles.cardTitle}>Profile strength</Text>
            <Text style={[styles.strengthValue, { color: strengthColor(strength) }]}>{strength}%</Text>
          </View>
          <View style={styles.track}>
            <View
              style={[styles.fill, { width: `${strength}%`, backgroundColor: strengthColor(strength) }]}
            />
          </View>
          {strength < 100 ? (
            <TouchableOpacity
              style={styles.completeRow}
              onPress={() => navigation.navigate('ProfileEdit')}
            >
              <Icon name="sparkles" size={16} color={colors.primary} />
              <Text style={styles.completeText}>
                Complete your profile to get up to 3x more recruiter calls
              </Text>
              <Icon name="chevron-forward" size={16} color={colors.primary} />
            </TouchableOpacity>
          ) : (
            <View style={styles.completeRow}>
              <Icon name="trophy-outline" size={16} color={colors.success} />
              <Text style={[styles.completeText, { color: colors.success }]}>
                All-star profile! Recruiters see you first.
              </Text>
            </View>
          )}
        </View>

        {/* Stats */}
        <View style={styles.stats}>
          {stats.map((s) => (
            <TouchableOpacity key={s.label} style={styles.stat} onPress={s.onPress} activeOpacity={0.8}>
              <View style={styles.statIcon}>
                <Icon name={s.icon} size={18} color={colors.primary} />
              </View>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Menu */}
        {groups.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            <View style={styles.menuCard}>
              {group.items.map((item, i) => (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.menuItem, i < group.items.length - 1 && styles.menuItemBorder]}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                >
                  <View style={styles.menuIcon}>
                    <Icon name={item.icon} size={19} color={colors.primary} />
                  </View>
                  <View style={styles.menuText}>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                    {item.hint ? <Text style={styles.menuHint}>{item.hint}</Text> : null}
                  </View>
                  {item.badge ? (
                    <View style={styles.menuBadge}>
                      <Text style={styles.menuBadgeText}>{item.badge > 99 ? '99+' : item.badge}</Text>
                    </View>
                  ) : null}
                  <Icon name="chevron-forward" size={18} color={colors.grayMedium} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <TouchableOpacity style={styles.logout} onPress={confirmLogout} activeOpacity={0.8}>
          <Icon name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>BharatJobs v1.0.0 · Made for Bharat</Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.dark,
    letterSpacing: -0.4,
  },
  topButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  identityText: {
    flex: 1,
    marginLeft: 14,
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.dark,
  },
  role: {
    fontSize: 14,
    color: colors.gray,
    marginTop: 2,
  },
  verifyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginTop: 8,
  },
  verifyText: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 4,
  },
  editButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: 14,
  },
  contactRow: {
    flexDirection: 'row',
  },
  contactItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactText: {
    flex: 1,
    marginLeft: 6,
    fontSize: 13,
    color: colors.darkSecondary,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  strengthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  strengthValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.grayLight,
    overflow: 'hidden',
  },
  fill: {
    height: 8,
    borderRadius: 4,
  },
  completeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  completeText: {
    flex: 1,
    marginHorizontal: 8,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  stats: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: 14,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.dark,
  },
  statLabel: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 1,
  },
  group: {
    marginTop: 14,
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
  menuCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  menuItemBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    flex: 1,
    marginLeft: 12,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.dark,
  },
  menuHint: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 2,
  },
  menuBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  menuBadgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.errorLight,
  },
  logoutText: {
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
});

export default ProfileScreen;
