import React, { useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { Icon } from '../../components/Icon';
import { CompanyLogo } from '../../components/Avatar';
import { JobCard } from '../../components/JobCard';
import { colors, radius, shadow } from '../../theme/colors';
import { useAuthStore } from '../../store/authStore';
import {
  findApplicationForJob,
  upcomingInterviews,
  useJobsStore,
} from '../../store/jobsStore';
import {
  selectUnreadNotifications,
  useNotificationsStore,
} from '../../store/notificationsStore';
import { CATEGORIES } from '../../data/jobs';
import { matchScore, recommendedJobs } from '../../utils/jobSearch';
import { formatTime, relativeDay } from '../../utils/format';
import { AppNavigation } from '../../navigation/types';
import { InterviewType, Job, JobCategory } from '../../types';

const DAY_MS = 24 * 60 * 60 * 1000;
const NEARBY_KM = 6;
const GRID_GAP = 10;

const INTERVIEW_TYPE: Record<InterviewType, { label: string; icon: string }> = {
  video: { label: 'Video call', icon: 'videocam-outline' },
  call: { label: 'Phone call', icon: 'call-outline' },
  'in-person': { label: 'In person', icon: 'business-outline' },
};

const greetingFor = (date: Date) => {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

/** "Pune, Maharashtra" -> "Pune" */
const cityName = (city?: string) => (city ? city.split(',')[0].trim() : '');

const HomeScreen = () => {
  const navigation = useNavigation<AppNavigation>();
  const user = useAuthStore((s) => s.user);
  const jobs = useJobsStore((s) => s.jobs);
  const applications = useJobsStore((s) => s.applications);
  const interviews = useJobsStore((s) => s.interviews);
  const savedCount = useJobsStore((s) => s.savedJobIds.length);
  const addRecentSearch = useJobsStore((s) => s.addRecentSearch);
  const unreadNotifications = useNotificationsStore(selectUnreadNotifications);

  const { width } = useWindowDimensions();
  const gridItemWidth = Math.floor((width - 40 - GRID_GAP * 2) / 3);
  const [query, setQuery] = useState('');
  const [showAllCategories, setShowAllCategories] = useState(false);

  const firstName = user?.name?.split(' ')[0] || 'there';
  const city = cityName(user?.city);

  const upcoming = useMemo(() => upcomingInterviews(interviews), [interviews]);
  const nextInterview = upcoming[0];
  const nextInterviewJob = nextInterview ? jobs.find((j) => j.id === nextInterview.jobId) : undefined;

  const activeApplications = useMemo(
    () => applications.filter((a) => a.status !== 'withdrawn').length,
    [applications],
  );

  const recommended = useMemo(() => {
    const notApplied = jobs.filter((j) => !findApplicationForJob(applications, j.id));
    return recommendedJobs(notApplied, user, 4);
  }, [jobs, applications, user]);

  const nearby = useMemo(() => {
    const inCity = jobs.filter(
      (j) =>
        j.distance !== undefined &&
        j.distance <= NEARBY_KM &&
        (!city || j.city.toLowerCase() === city.toLowerCase()),
    );
    const list = inCity.length
      ? inCity
      : jobs.filter((j) => j.distance !== undefined && j.distance <= NEARBY_KM);
    return [...list].sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0)).slice(0, 8);
  }, [jobs, city]);

  const newToday = useMemo(
    () =>
      jobs.filter(
        (j) =>
          Date.now() - new Date(j.postedAt).getTime() < DAY_MS &&
          (!city || j.city.toLowerCase() === city.toLowerCase()),
      ).length,
    [jobs, city],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    jobs.forEach((j) => {
      counts[j.category] = (counts[j.category] ?? 0) + 1;
    });
    return counts;
  }, [jobs]);

  const topCategories = useMemo(
    () => [...CATEGORIES].sort((a, b) => (categoryCounts[b.name] ?? 0) - (categoryCounts[a.name] ?? 0)),
    [categoryCounts],
  );
  const visibleCategories = showAllCategories ? topCategories : topCategories.slice(0, 6);

  const openJob = (job: Job) => navigation.navigate('JobDetails', { jobId: job.id });
  const openCategory = (category: JobCategory) => navigation.navigate('JobCategory', { category });

  const runSearch = () => {
    const q = query.trim();
    if (q) {
      addRecentSearch(q);
      navigation.navigate('Search', { query: q });
      setQuery('');
    } else {
      navigation.navigate('Search', undefined);
    }
  };

  const subtitle =
    newToday > 0
      ? `${newToday} new job${newToday > 1 ? 's' : ''} posted${city ? ` in ${city}` : ''} today`
      : "Let's find your next job";

  const isVerified = user?.verificationStatus === 'verified';
  const strength = user?.profileStrength ?? 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.backgroundSecondary} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* Greeting */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.greeting} numberOfLines={1}>
              {greetingFor(new Date())}, {firstName} 👋
            </Text>
            <View style={styles.subtitleRow}>
              {city ? <Icon name="location" size={13} color={colors.primary} /> : null}
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.bell}
            onPress={() => navigation.navigate('Notifications')}
            accessibilityLabel={`Notifications, ${unreadNotifications} unread`}
          >
            <Icon name="notifications-outline" size={22} color={colors.dark} />
            {unreadNotifications > 0 && (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <Icon name="search" size={19} color={colors.grayMedium} />
            <TextInput
              style={styles.searchInput}
              placeholder="Job title, skill or company"
              placeholderTextColor={colors.grayMedium}
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              onSubmitEditing={runSearch}
              autoCorrect={false}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
                <Icon name="close-circle" size={18} color={colors.grayMedium} />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity style={styles.findButton} onPress={runSearch} activeOpacity={0.85}>
            <Text style={styles.findText}>Find</Text>
          </TouchableOpacity>
        </View>

        {/* Category chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsContent}
        >
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.name}
              style={styles.chip}
              onPress={() => openCategory(cat.name)}
              activeOpacity={0.8}
            >
              <Icon name={cat.icon} size={15} color={cat.color} />
              <Text style={styles.chipText}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Quick stats */}
        <View style={styles.statsRow}>
          <StatTile
            icon="paper-plane"
            color={colors.primary}
            value={activeApplications}
            label="Applied"
            onPress={() => navigation.navigate('Applied')}
          />
          <StatTile
            icon="heart"
            color={colors.error}
            value={savedCount}
            label="Saved"
            onPress={() => navigation.navigate('SavedJobs')}
          />
          <StatTile
            icon="calendar"
            color={colors.success}
            value={upcoming.length}
            label="Interviews"
            onPress={() =>
              navigation.navigate('InterviewSchedule', nextInterview ? { interviewId: nextInterview.id } : undefined)
            }
          />
        </View>

        {/* Upcoming interview */}
        {nextInterview && nextInterviewJob && (
          <TouchableOpacity
            style={styles.interviewCard}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('InterviewSchedule', { interviewId: nextInterview.id })}
          >
            <View style={styles.interviewTop}>
              <View style={styles.interviewLabelRow}>
                <Icon name="calendar" size={15} color={colors.white} />
                <Text style={styles.interviewLabel}>Upcoming interview</Text>
              </View>
              <View style={styles.interviewStatus}>
                <Text style={styles.interviewStatusText}>
                  {nextInterview.status === 'pending' ? 'Confirm now' : 'Confirmed'}
                </Text>
              </View>
            </View>
            <View style={styles.interviewJob}>
              <CompanyLogo
                company={nextInterviewJob.company}
                color={colors.white}
                size={44}
                style={styles.interviewLogo}
              />
              <View style={styles.flex}>
                <Text style={styles.interviewTitle} numberOfLines={1}>
                  {nextInterviewJob.title}
                </Text>
                <Text style={styles.interviewCompany} numberOfLines={1}>
                  {nextInterviewJob.company} · {nextInterview.round}
                </Text>
              </View>
            </View>
            <View style={styles.interviewMeta}>
              <View style={styles.interviewMetaItem}>
                <Icon name="time-outline" size={15} color={colors.white} />
                <Text style={styles.interviewMetaText}>
                  {relativeDay(nextInterview.scheduledAt)}, {formatTime(nextInterview.scheduledAt)}
                </Text>
              </View>
              <View style={styles.interviewMetaItem}>
                <Icon name={INTERVIEW_TYPE[nextInterview.type].icon} size={15} color={colors.white} />
                <Text style={styles.interviewMetaText}>{INTERVIEW_TYPE[nextInterview.type].label}</Text>
              </View>
              <Icon name="chevron-forward" size={18} color={colors.white} style={styles.interviewChevron} />
            </View>
          </TouchableOpacity>
        )}

        {/* Profile strength / verification */}
        {user && !isVerified && (
          <TouchableOpacity
            style={styles.verifyCard}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('ProfileView')}
          >
            <View style={styles.verifyIcon}>
              <Icon name="shield-checkmark" size={22} color={colors.accent} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.verifyTitle}>
                {user.verificationStatus === 'pending' ? 'Finish verifying your profile' : 'Verify your profile'}
              </Text>
              <Text style={styles.verifySubtitle}>Verified profiles get 3x more recruiter calls</Text>
              <View style={styles.progressRow}>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${strength}%` }]} />
                </View>
                <Text style={styles.progressText}>{strength}%</Text>
              </View>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.grayMedium} />
          </TouchableOpacity>
        )}

        {/* Recommended */}
        <SectionHeader
          title="Recommended for you"
          subtitle="Based on your skills and location"
          actionLabel="See all"
          onAction={() => navigation.navigate('Search', undefined)}
        />
        <View style={styles.padded}>
          {recommended.map((job) => (
            <JobCard key={job.id} job={job} onPress={openJob} matchPercent={matchScore(job, user)} />
          ))}
        </View>

        {/* Nearby */}
        {nearby.length > 0 && (
          <>
            <SectionHeader
              title="Jobs near you"
              subtitle={`Within ${NEARBY_KM} km${city ? ` in ${city}` : ''}`}
              actionLabel="See all"
              onAction={() => navigation.navigate('Search', city ? { query: city } : undefined)}
            />
            <FlatList
              horizontal
              data={nearby}
              keyExtractor={(j) => j.id}
              renderItem={({ item }) => <JobCard job={item} onPress={openJob} compact />}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.carousel}
            />
          </>
        )}

        {/* Top categories */}
        <SectionHeader
          title="Top categories"
          subtitle={`${jobs.length} open jobs across ${CATEGORIES.length} categories`}
          actionLabel={showAllCategories ? 'Show less' : 'View all'}
          onAction={() => setShowAllCategories((v) => !v)}
        />
        <View style={styles.grid}>
          {visibleCategories.map((cat) => (
            <TouchableOpacity
              key={cat.name}
              style={[styles.gridItem, { width: gridItemWidth }]}
              onPress={() => openCategory(cat.name)}
              activeOpacity={0.85}
            >
              <View style={[styles.gridIcon, { backgroundColor: cat.color + '1A' }]}>
                <Icon name={cat.icon} size={22} color={cat.color} />
              </View>
              <Text style={styles.gridName} numberOfLines={2}>
                {cat.name}
              </Text>
              <Text style={styles.gridCount}>
                {categoryCounts[cat.name] ?? 0} job{(categoryCounts[cat.name] ?? 0) === 1 ? '' : 's'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Trust note */}
        <View style={styles.trust}>
          <Icon name="shield-checkmark-outline" size={20} color={colors.success} />
          <Text style={styles.trustText}>
            BharatJobs is free for job seekers. Never pay anyone to get a job.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// ---- Small building blocks ------------------------------------------------

const SectionHeader = ({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) => (
  <View style={styles.sectionHeader}>
    <View style={styles.flex}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
    {actionLabel && onAction ? (
      <TouchableOpacity onPress={onAction} hitSlop={8} style={styles.sectionAction}>
        <Text style={styles.sectionActionText}>{actionLabel}</Text>
        <Icon name="chevron-forward" size={14} color={colors.primary} />
      </TouchableOpacity>
    ) : null}
  </View>
);

const StatTile = ({
  icon,
  color,
  value,
  label,
  onPress,
}: {
  icon: string;
  color: string;
  value: number;
  label: string;
  onPress: () => void;
}) => (
  <TouchableOpacity style={styles.stat} onPress={onPress} activeOpacity={0.85}>
    <View style={[styles.statIcon, { backgroundColor: color + '1A' }]}>
      <Icon name={icon} size={16} color={color} />
    </View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  scrollContent: {
    paddingBottom: 28,
  },
  flex: {
    flex: 1,
  },
  padded: {
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  headerText: {
    flex: 1,
    marginRight: 12,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.dark,
    letterSpacing: -0.3,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  subtitle: {
    fontSize: 14,
    color: colors.gray,
    flexShrink: 1,
  },
  bell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.error,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadgeText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: '800',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    height: 50,
    gap: 8,
    ...shadow.card,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.dark,
    paddingVertical: 0,
  },
  findButton: {
    height: 50,
    paddingHorizontal: 20,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  findText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  chipsContent: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
  },
  stat: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  statIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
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
    fontWeight: '500',
  },
  interviewCard: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: 16,
    ...shadow.raised,
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
  },
  interviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  interviewLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  interviewLabel: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
    opacity: 0.95,
  },
  interviewStatus: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  interviewStatusText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  interviewJob: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  interviewLogo: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderColor: 'rgba(255,255,255,0.3)',
  },
  interviewTitle: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '800',
  },
  interviewCompany: {
    color: colors.white,
    opacity: 0.85,
    fontSize: 13,
    marginTop: 2,
  },
  interviewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.35)',
    gap: 16,
  },
  interviewMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  interviewMetaText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '600',
  },
  interviewChevron: {
    marginLeft: 'auto',
  },
  verifyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 16,
    padding: 14,
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.accent + '40',
  },
  verifyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  verifySubtitle: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 2,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.grayLight,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.dark,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 2,
  },
  sectionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingBottom: 2,
  },
  sectionActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  carousel: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: GRID_GAP,
  },
  gridItem: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    minHeight: 112,
  },
  gridIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  gridName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.dark,
    lineHeight: 17,
  },
  gridCount: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 3,
  },
  trust: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 20,
    marginTop: 24,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.successLight,
  },
  trustText: {
    flex: 1,
    fontSize: 13,
    color: colors.darkSecondary,
    lineHeight: 18,
  },
});

export default HomeScreen;
