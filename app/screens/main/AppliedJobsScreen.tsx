import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { Icon } from '../../components/Icon';
import { CompanyLogo } from '../../components/Avatar';
import { EmptyState } from '../../components/EmptyState';
import { colors, radius, shadow } from '../../theme/colors';
import { getJob } from '../../data/jobs';
import { AppNavigation } from '../../navigation/types';
import { Application, ApplicationStatus, Interview } from '../../types';
import { useJobsStore, upcomingInterviews } from '../../store/jobsStore';
import { useNotificationsStore, selectUnreadNotifications } from '../../store/notificationsStore';
import {
  STATUS_META,
  STATUS_PIPELINE,
  formatDate,
  formatTime,
  relativeDay,
  timeAgo,
} from '../../utils/format';

type FilterKey = 'all' | 'active' | 'interviews' | 'closed';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'interviews', label: 'Interviews' },
  { key: 'closed', label: 'Closed' },
];

const isClosed = (status: ApplicationStatus) => status === 'rejected' || status === 'withdrawn';

const matchesFilter = (app: Application, filter: FilterKey) => {
  switch (filter) {
    case 'active':
      return !isClosed(app.status);
    case 'interviews':
      return app.status === 'interview';
    case 'closed':
      return isClosed(app.status);
    default:
      return true;
  }
};

/** Furthest pipeline step this application has reached (0-based). */
const reachedStep = (app: Application) =>
  Math.max(
    STATUS_PIPELINE.indexOf(app.status),
    ...app.timeline.map((e) => STATUS_PIPELINE.indexOf(e.status)),
  );

const EMPTY_FILTER_COPY: Record<FilterKey, { icon: string; title: string; message: string }> = {
  all: { icon: 'document-text-outline', title: 'No applications yet', message: '' },
  active: {
    icon: 'hourglass-outline',
    title: 'No active applications',
    message: 'Applications that are still in progress will show up here.',
  },
  interviews: {
    icon: 'calendar-outline',
    title: 'No interviews yet',
    message: 'When a recruiter invites you for an interview, you’ll find it here.',
  },
  closed: {
    icon: 'archive-outline',
    title: 'Nothing closed',
    message: 'Applications that were not selected or withdrawn will appear here.',
  },
};

const ProgressBar = ({ app }: { app: Application }) => {
  const reached = reachedStep(app);
  const fill =
    app.status === 'rejected'
      ? colors.error
      : app.status === 'withdrawn'
      ? colors.grayMedium
      : STATUS_META[app.status].color;
  return (
    <View style={styles.progressRow}>
      {STATUS_PIPELINE.map((step, i) => (
        <View
          key={step}
          style={[styles.progressSegment, { backgroundColor: i <= reached ? fill : colors.border }]}
        />
      ))}
    </View>
  );
};

const StatusPill = ({ status }: { status: ApplicationStatus }) => {
  const meta = STATUS_META[status];
  return (
    <View style={[styles.pill, { backgroundColor: meta.bg }]}>
      <Icon name={meta.icon} size={12} color={meta.color} />
      <Text style={[styles.pillText, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
};

const ApplicationCard = ({
  app,
  interview,
  onPress,
}: {
  app: Application;
  interview?: Interview;
  onPress: () => void;
}) => {
  const job = getJob(app.jobId);
  const closed = isClosed(app.status);
  const reached = reachedStep(app);
  const stepLabel = closed
    ? app.status === 'rejected'
      ? 'Closed by recruiter'
      : 'You withdrew'
    : `Step ${reached + 1} of ${STATUS_PIPELINE.length}`;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.cardTop}>
        <CompanyLogo
          company={job?.company ?? '?'}
          color={job?.companyColor ?? colors.primary}
          size={46}
          style={closed ? styles.dimmed : undefined}
        />
        <View style={styles.cardInfo}>
          <Text style={styles.jobTitle} numberOfLines={1}>
            {job?.title ?? 'Job no longer available'}
          </Text>
          <Text style={styles.company} numberOfLines={1}>
            {job ? `${job.company} · ${job.city}` : '—'}
          </Text>
        </View>
        <StatusPill status={app.status} />
      </View>

      <ProgressBar app={app} />

      <View style={styles.cardFooter}>
        <Text style={styles.footerText}>{stepLabel}</Text>
        <Text style={styles.footerDot}>·</Text>
        <Text style={styles.footerText}>Applied {timeAgo(app.appliedAt).toLowerCase()}</Text>
        <View style={styles.flex} />
        <Icon name="chevron-forward" size={16} color={colors.grayMedium} />
      </View>

      {interview ? (
        <View style={styles.interviewHint}>
          <Icon name="calendar" size={14} color={colors.success} />
          <Text style={styles.interviewHintText}>
            Interview · {relativeDay(interview.scheduledAt)}, {formatTime(interview.scheduledAt)}
          </Text>
          {interview.status === 'pending' && (
            <View style={styles.actionNeeded}>
              <Text style={styles.actionNeededText}>Confirm</Text>
            </View>
          )}
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

const AppliedJobsScreen = () => {
  const navigation = useNavigation<AppNavigation>();
  const applications = useJobsStore((s) => s.applications);
  const interviews = useJobsStore((s) => s.interviews);
  const unreadNotifications = useNotificationsStore(selectUnreadNotifications);
  const [filter, setFilter] = useState<FilterKey>('all');

  const upcoming = useMemo(() => upcomingInterviews(interviews), [interviews]);
  const nextInterview = upcoming[0];
  const nextJob = nextInterview ? getJob(nextInterview.jobId) : undefined;

  const sorted = useMemo(
    () => [...applications].sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated)),
    [applications],
  );
  const visible = useMemo(() => sorted.filter((a) => matchesFilter(a, filter)), [sorted, filter]);

  const counts = useMemo(
    () =>
      FILTERS.reduce(
        (acc, f) => ({ ...acc, [f.key]: applications.filter((a) => matchesFilter(a, f.key)).length }),
        {} as Record<FilterKey, number>,
      ),
    [applications],
  );
  const shortlisted = applications.filter((a) =>
    ['shortlisted', 'interview', 'offered'].includes(a.status),
  ).length;

  const goToSearch = () => navigation.navigate('Search', undefined);

  const stats = [
    { label: 'Applied', value: applications.length, icon: 'paper-plane', color: colors.primary },
    { label: 'Shortlisted', value: shortlisted, icon: 'star', color: colors.warning },
    { label: 'Interviews', value: upcoming.length, icon: 'calendar', color: colors.success },
  ];

  const header = (
    <View>
      <View style={styles.statsRow}>
        {stats.map((s) => (
          <View key={s.label} style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: s.color + '1A' }]}>
              <Icon name={s.icon} size={16} color={s.color} />
            </View>
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {nextInterview && nextJob ? (
        <TouchableOpacity
          style={styles.banner}
          activeOpacity={0.9}
          onPress={() =>
            navigation.navigate('InterviewSchedule', { interviewId: nextInterview.id })
          }
        >
          <View style={styles.bannerDate}>
            <Text style={styles.bannerDay}>{new Date(nextInterview.scheduledAt).getDate()}</Text>
            <Text style={styles.bannerMonth}>
              {formatDate(nextInterview.scheduledAt).split(' ')[1].toUpperCase()}
            </Text>
          </View>
          <View style={styles.bannerBody}>
            <Text style={styles.bannerEyebrow}>
              {nextInterview.status === 'pending' ? 'ACTION NEEDED · INTERVIEW' : 'UPCOMING INTERVIEW'}
            </Text>
            <Text style={styles.bannerTitle} numberOfLines={1}>
              {relativeDay(nextInterview.scheduledAt)}, {formatTime(nextInterview.scheduledAt)}
            </Text>
            <Text style={styles.bannerSub} numberOfLines={1}>
              {nextJob.title} · {nextJob.company}
            </Text>
          </View>
          <View style={styles.bannerCta}>
            <Text style={styles.bannerCtaText}>
              {nextInterview.status === 'pending' ? 'Confirm' : 'View'}
            </Text>
            <Icon name="chevron-forward" size={14} color={colors.primary} />
          </View>
        </TouchableOpacity>
      ) : null}

      {upcoming.length > 1 ? (
        <TouchableOpacity
          style={styles.moreInterviews}
          onPress={() => navigation.navigate('InterviewSchedule', undefined)}
        >
          <Text style={styles.moreInterviewsText}>
            +{upcoming.length - 1} more upcoming interview{upcoming.length > 2 ? 's' : ''}
          </Text>
          <Icon name="arrow-forward" size={14} color={colors.primary} />
        </TouchableOpacity>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setFilter(f.key)}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>{f.label}</Text>
              <View style={[styles.filterCount, active && styles.filterCountActive]}>
                <Text style={[styles.filterCountText, active && styles.filterCountTextActive]}>
                  {counts[f.key]}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const emptyCopy = EMPTY_FILTER_COPY[filter];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <View style={styles.flex}>
          <Text style={styles.screenTitle}>My Applications</Text>
          <Text style={styles.screenSubtitle}>
            {applications.length
              ? `${counts.active} active · ${counts.closed} closed`
              : 'Track every job you apply to'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.topButton}
          onPress={() => navigation.navigate('Notifications')}
          accessibilityLabel="Notifications"
        >
          <Icon name="notifications-outline" size={22} color={colors.dark} />
          {unreadNotifications > 0 && (
            <View style={styles.topBadge}>
              <Text style={styles.topBadgeText}>
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {applications.length === 0 ? (
        <EmptyState
          icon="document-text-outline"
          title="No applications yet"
          message="Jobs you apply to will appear here so you can track every step — from application to offer."
          actionLabel="Find jobs"
          onAction={goToSearch}
        />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(a) => a.id}
          ListHeaderComponent={header}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ApplicationCard
              app={item}
              interview={upcoming.find((i) => i.applicationId === item.id)}
              onPress={() => navigation.navigate('AppliedJobDetail', { applicationId: item.id })}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={emptyCopy.icon}
              title={emptyCopy.title}
              message={emptyCopy.message}
              actionLabel={filter === 'closed' ? undefined : 'Find more jobs'}
              onAction={goToSearch}
            />
          }
          ListFooterComponent={
            visible.length > 0 ? (
              <TouchableOpacity style={styles.footerCta} onPress={goToSearch} activeOpacity={0.8}>
                <Icon name="search" size={18} color={colors.primary} />
                <Text style={styles.footerCtaText}>Find more jobs that match your profile</Text>
                <Icon name="chevron-forward" size={16} color={colors.primary} />
              </TouchableOpacity>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.dark,
    letterSpacing: -0.4,
  },
  screenSubtitle: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 2,
  },
  topButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  topBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.dark,
  },
  statLabel: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 1,
    fontWeight: '500',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 8,
    ...shadow.raised,
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
  },
  bannerDate: {
    width: 54,
    height: 58,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerDay: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
    lineHeight: 26,
  },
  bannerMonth: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  bannerBody: {
    flex: 1,
    marginHorizontal: 12,
  },
  bannerEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
    letterSpacing: 0.6,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.white,
    marginTop: 3,
  },
  bannerSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  bannerCta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    paddingVertical: 6,
    paddingLeft: 10,
    paddingRight: 6,
  },
  bannerCtaText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    marginRight: 2,
  },
  moreInterviews: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  moreInterviewsText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  filters: {
    gap: 8,
    paddingVertical: 10,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingLeft: 14,
    paddingRight: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.dark,
    borderColor: colors.dark,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  filterTextActive: {
    color: colors.white,
  },
  filterCount: {
    minWidth: 22,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    marginLeft: 6,
    backgroundColor: colors.grayLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  filterCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.gray,
  },
  filterCountTextActive: {
    color: colors.white,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    marginTop: 4,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dimmed: {
    opacity: 0.6,
  },
  cardInfo: {
    flex: 1,
    marginHorizontal: 12,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
  },
  company: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  progressRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 14,
  },
  progressSegment: {
    flex: 1,
    height: 5,
    borderRadius: 3,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  footerText: {
    fontSize: 12,
    color: colors.gray,
  },
  footerDot: {
    fontSize: 12,
    color: colors.grayMedium,
    marginHorizontal: 6,
  },
  interviewHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.successLight,
  },
  interviewHintText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#047857',
  },
  actionNeeded: {
    backgroundColor: colors.warning,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  actionNeededText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.white,
  },
  footerCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary + '66',
    backgroundColor: colors.primaryLight,
  },
  footerCtaText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
});

export default AppliedJobsScreen;
