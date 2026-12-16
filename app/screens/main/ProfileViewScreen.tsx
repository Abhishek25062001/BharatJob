import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { RootScreenProps } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, radius, shadow } from '../../theme/colors';
import { formatDate, rupees } from '../../utils/format';

const experienceLabel = (years: number) => {
  if (!years) return 'Fresher';
  return `${years} year${years === 1 ? '' : 's'} experience`;
};

const Section: React.FC<{
  title: string;
  icon: string;
  action?: { label: string; onPress: () => void };
  children: React.ReactNode;
}> = ({ title, icon, action, children }) => (
  <View style={styles.section}>
    <View style={styles.sectionHeader}>
      <Icon name={icon} size={18} color={colors.primary} />
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <TouchableOpacity onPress={action.onPress} hitSlop={8}>
          <Text style={styles.sectionAction}>{action.label}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
    {children}
  </View>
);

const InfoRow: React.FC<{ icon: string; label: string; value: string; muted?: boolean }> = ({
  icon,
  label,
  value,
  muted,
}) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIcon}>
      <Icon name={icon} size={17} color={colors.gray} />
    </View>
    <View style={styles.infoText}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, muted && styles.infoMuted]}>{value}</Text>
    </View>
  </View>
);

const ProfileViewScreen = ({ navigation }: RootScreenProps<'ProfileView'>) => {
  const user = useAuthStore((s) => s.user);
  const preferences = useAuthStore((s) => s.preferences);
  const updateUser = useAuthStore((s) => s.updateUser);
  const [verifying, setVerifying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  if (!user) return null;

  const status = user.verificationStatus ?? 'unverified';
  const firstName = user.name.split(' ')[0];

  const verify = () => {
    setVerifying(true);
    timer.current = setTimeout(() => {
      updateUser({ verificationStatus: 'verified' });
      setVerifying(false);
      Alert.alert(
        'Profile verified',
        'Your profile now shows the Verified badge to recruiters.\n\nThis is a demo verification — no Aadhaar number or personal document was collected.',
      );
    }, 1500);
  };

  const shareProfile = () => {
    const details = [
      `${user.name}${user.preferredRole ? ` — ${user.preferredRole}` : ''}`,
      [user.city, experienceLabel(user.experience)].filter(Boolean).join(' · '),
      user.skills.length ? `Skills: ${user.skills.join(', ')}` : '',
      user.languages.length ? `Languages: ${user.languages.join(', ')}` : '',
    ].filter(Boolean);
    Share.share({
      message: `${details.join('\n')}\n\nFind me on BharatJobs — verified jobs for Bharat.`,
    }).catch(() => undefined);
  };

  const workHistory = user.resume?.workHistory ?? [];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header
        title="Public profile"
        subtitle="How recruiters see you"
        showBackButton
        onBackPress={() => navigation.goBack()}
        rightActions={[
          { icon: 'share-social-outline', onPress: shareProfile },
          { icon: 'create-outline', onPress: () => navigation.navigate('ProfileEdit') },
        ]}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!preferences.profileVisibleToRecruiters ? (
          <TouchableOpacity
            style={styles.hiddenBanner}
            onPress={() => navigation.navigate('Settings')}
            activeOpacity={0.8}
          >
            <Icon name="eye-off-outline" size={18} color={colors.warning} />
            <Text style={styles.hiddenText}>
              Your profile is hidden from recruiters. Turn on visibility in Settings.
            </Text>
            <Icon name="chevron-forward" size={16} color={colors.warning} />
          </TouchableOpacity>
        ) : null}

        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroBand} />
          <View style={styles.avatarRing}>
            <Avatar name={user.name} size={88} color={colors.primary} />
          </View>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{user.name}</Text>
            {status === 'verified' ? (
              <Icon name="checkmark-circle" size={20} color={colors.primary} style={styles.nameBadge} />
            ) : null}
          </View>
          <Text style={styles.role}>{user.preferredRole || 'Open to work'}</Text>
          <View style={styles.heroMeta}>
            {user.city ? (
              <View style={styles.metaChip}>
                <Icon name="location-outline" size={14} color={colors.gray} />
                <Text style={styles.metaText}>{user.city}</Text>
              </View>
            ) : null}
            <View style={styles.metaChip}>
              <Icon name="briefcase-outline" size={14} color={colors.gray} />
              <Text style={styles.metaText}>{experienceLabel(user.experience)}</Text>
            </View>
          </View>
          {preferences.profileVisibleToRecruiters ? (
            <View style={styles.openToWork}>
              <View style={styles.greenDot} />
              <Text style={styles.openToWorkText}>Open to work · Visible to recruiters</Text>
            </View>
          ) : null}
        </View>

        {/* Verification */}
        {status === 'verified' ? (
          <View style={[styles.verifyCard, styles.verifiedCard]}>
            <View style={[styles.verifyIcon, { backgroundColor: colors.success }]}>
              <Icon name="shield-checkmark" size={22} color={colors.white} />
            </View>
            <View style={styles.verifyText}>
              <Text style={styles.verifyTitle}>Identity verified</Text>
              <Text style={styles.verifyBody}>
                Recruiters see a Verified badge on your profile and applications.
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.verifyCard}>
            <View style={styles.verifyTop}>
              <View style={[styles.verifyIcon, { backgroundColor: colors.warning }]}>
                <Icon name="finger-print" size={22} color={colors.white} />
              </View>
              <View style={styles.verifyText}>
                <Text style={styles.verifyTitle}>
                  {status === 'pending' ? 'Verification pending' : 'Get verified'}
                </Text>
                <Text style={styles.verifyBody}>
                  Verified profiles get up to 3x more calls from recruiters. It takes less than a minute.
                </Text>
              </View>
            </View>
            {verifying ? (
              <View style={styles.verifyingRow}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.verifyingText}>Verifying with Aadhaar…</Text>
              </View>
            ) : (
              <Button
                title="Verify with Aadhaar"
                icon="shield-checkmark-outline"
                size="medium"
                onPress={verify}
                fullWidth
                style={styles.verifyButton}
              />
            )}
          </View>
        )}

        {/* About */}
        <Section
          title={`About ${firstName}`}
          icon="person-outline"
          action={{ label: 'Edit', onPress: () => navigation.navigate('ProfileEdit') }}
        >
          {user.about ? (
            <Text style={styles.about}>{user.about}</Text>
          ) : (
            <Text style={styles.placeholder}>
              Add a short introduction so recruiters know what you are good at.
            </Text>
          )}
        </Section>

        {/* Skills */}
        <Section title="Skills" icon="construct-outline">
          {user.skills.length ? (
            <View style={styles.chips}>
              {user.skills.map((skill) => (
                <View key={skill} style={styles.chip}>
                  <Text style={styles.chipText}>{skill}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.placeholder}>No skills added yet.</Text>
          )}
        </Section>

        {/* Experience & education */}
        <Section title="Experience & education" icon="school-outline">
          <InfoRow icon="briefcase-outline" label="Total experience" value={experienceLabel(user.experience)} />
          <InfoRow
            icon="ribbon-outline"
            label="Highest education"
            value={user.education || 'Not added'}
            muted={!user.education}
          />
        </Section>

        {/* Languages */}
        <Section title="Languages" icon="language-outline">
          {user.languages.length ? (
            <View style={styles.chips}>
              {user.languages.map((lang) => (
                <View key={lang} style={[styles.chip, styles.chipNeutral]}>
                  <Text style={[styles.chipText, styles.chipTextNeutral]}>{lang}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.placeholder}>No languages added yet.</Text>
          )}
        </Section>

        {/* Job preferences */}
        <Section title="Job preferences" icon="options-outline">
          <InfoRow
            icon="person-circle-outline"
            label="Preferred role"
            value={user.preferredRole || 'Any role'}
          />
          {preferences.showSalaryExpectation ? (
            <InfoRow
              icon="cash-outline"
              label="Expected salary"
              value={
                user.salary
                  ? `${rupees(user.salary.min)} – ${rupees(user.salary.max)} / month`
                  : 'Not added'
              }
              muted={!user.salary}
            />
          ) : (
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Icon name="eye-off-outline" size={17} color={colors.gray} />
              </View>
              <View style={styles.infoText}>
                <Text style={styles.infoLabel}>Expected salary</Text>
                <Text style={[styles.infoValue, styles.infoMuted]}>Hidden from recruiters</Text>
              </View>
              <TouchableOpacity onPress={() => navigation.navigate('Settings')} hitSlop={8}>
                <Text style={styles.sectionAction}>Change</Text>
              </TouchableOpacity>
            </View>
          )}
        </Section>

        {/* Work history */}
        <Section
          title="Work history"
          icon="briefcase-outline"
          action={{ label: workHistory.length ? 'Edit' : 'Add', onPress: () => navigation.navigate('ResumeBuilder') }}
        >
          {workHistory.length ? (
            workHistory.map((w, i) => (
              <View key={w.id} style={styles.timelineItem}>
                <View style={styles.timelineRail}>
                  <View style={[styles.timelineDot, i === 0 && styles.timelineDotActive]} />
                  {i < workHistory.length - 1 ? <View style={styles.timelineLine} /> : null}
                </View>
                <View style={styles.timelineBody}>
                  <Text style={styles.workRole}>{w.role}</Text>
                  <Text style={styles.workCompany}>{w.company}</Text>
                  <Text style={styles.workDates}>
                    {w.from} – {w.to}
                  </Text>
                  {w.description ? <Text style={styles.workDesc}>{w.description}</Text> : null}
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.placeholder}>
              Add your past jobs in the resume builder. Even helper or part-time work counts.
            </Text>
          )}
        </Section>

        {/* Resume */}
        <TouchableOpacity
          style={styles.resumeCard}
          onPress={() => navigation.navigate('ResumeBuilder')}
          activeOpacity={0.8}
        >
          <View style={styles.resumeIcon}>
            <Icon name="document-text" size={22} color={colors.error} />
          </View>
          <View style={styles.resumeText}>
            <Text style={styles.resumeName} numberOfLines={1}>
              {user.resume?.fileName ?? 'No resume yet'}
            </Text>
            <Text style={styles.resumeMeta}>
              {user.resume ? `Updated ${formatDate(user.resume.updatedAt)}` : 'Create one in 2 minutes'}
            </Text>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.grayMedium} />
        </TouchableOpacity>
      </ScrollView>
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
    paddingBottom: 32,
  },
  hiddenBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.warningLight,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 12,
  },
  hiddenText: {
    flex: 1,
    marginHorizontal: 8,
    fontSize: 13,
    color: colors.darkSecondary,
  },
  hero: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingBottom: 18,
    paddingHorizontal: 16,
    overflow: 'hidden',
    ...shadow.card,
  },
  heroBand: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 64,
    backgroundColor: colors.primaryLight,
  },
  avatarRing: {
    marginTop: 18,
    padding: 4,
    borderRadius: 48,
    backgroundColor: colors.white,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.dark,
  },
  nameBadge: {
    marginLeft: 6,
  },
  role: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
    marginTop: 3,
  },
  heroMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 12,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.backgroundSecondary,
    marginHorizontal: 4,
    marginBottom: 6,
  },
  metaText: {
    fontSize: 12,
    color: colors.darkSecondary,
    marginLeft: 4,
  },
  openToWork: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
    marginRight: 6,
  },
  openToWorkText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.success,
  },
  verifyCard: {
    marginTop: 12,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  verifiedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    borderColor: '#A7F3D0',
  },
  verifyTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  verifyIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyText: {
    flex: 1,
    marginLeft: 12,
  },
  verifyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  verifyBody: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.gray,
    marginTop: 2,
  },
  verifyButton: {
    marginTop: 12,
  },
  verifyingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 11,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  verifyingText: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  section: {
    marginTop: 12,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
  },
  sectionAction: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  about: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.darkSecondary,
  },
  placeholder: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.grayMedium,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: -8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    marginRight: 8,
    marginBottom: 8,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  chipNeutral: {
    backgroundColor: colors.grayLight,
  },
  chipTextNeutral: {
    color: colors.darkSecondary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.gray,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.dark,
    marginTop: 1,
  },
  infoMuted: {
    color: colors.grayMedium,
    fontWeight: '500',
  },
  timelineItem: {
    flexDirection: 'row',
  },
  timelineRail: {
    width: 18,
    alignItems: 'center',
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.grayMedium,
    backgroundColor: colors.white,
    marginTop: 4,
  },
  timelineDotActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  timelineBody: {
    flex: 1,
    marginLeft: 10,
    paddingBottom: 16,
  },
  workRole: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  workCompany: {
    fontSize: 14,
    color: colors.darkSecondary,
    marginTop: 1,
  },
  workDates: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 2,
  },
  workDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.gray,
    marginTop: 6,
  },
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resumeIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeText: {
    flex: 1,
    marginLeft: 12,
  },
  resumeName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  resumeMeta: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 2,
  },
});

export default ProfileViewScreen;
