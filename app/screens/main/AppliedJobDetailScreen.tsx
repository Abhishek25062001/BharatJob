import React from 'react';
import { Alert, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { Avatar, CompanyLogo } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { colors, radius, shadow } from '../../theme/colors';
import { getJob, getRecruiter } from '../../data/jobs';
import { RootScreenProps } from '../../navigation/types';
import { ApplicationStatus } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { useInboxStore } from '../../store/inboxStore';
import { findInterviewForApplication, useJobsStore } from '../../store/jobsStore';
import {
  STATUS_META,
  STATUS_PIPELINE,
  formatDate,
  formatSalary,
  formatTime,
  relativeDay,
  rupees,
} from '../../utils/format';

/** Wording used in the timeline for each status. */
const EVENT_TITLE: Record<ApplicationStatus, string> = {
  submitted: 'Application sent',
  viewed: 'Viewed by recruiter',
  shortlisted: 'Shortlisted',
  interview: 'Interview scheduled',
  offered: 'Offer received',
  rejected: 'Not selected',
  withdrawn: 'Application withdrawn',
};

/** Hint shown for steps the application hasn't reached yet. */
const UPCOMING_HINT: Partial<Record<ApplicationStatus, string>> = {
  viewed: 'The recruiter will review your profile',
  shortlisted: 'Shortlisted candidates get a call from the recruiter',
  interview: 'The recruiter will schedule an interview',
  offered: 'Final step — the job offer',
};

const STATUS_MESSAGE: Record<ApplicationStatus, { icon: string; text: string }> = {
  submitted: {
    icon: 'time-outline',
    text: 'Your application was sent. Most recruiters respond within 24 hours.',
  },
  viewed: {
    icon: 'eye-outline',
    text: 'The recruiter has seen your profile. Keep your phone handy — they may call you.',
  },
  shortlisted: {
    icon: 'star-outline',
    text: 'Great news! You are shortlisted. Expect a call or message from the recruiter soon.',
  },
  interview: {
    icon: 'calendar-outline',
    text: 'Your interview is scheduled. Confirm your attendance and go through the checklist.',
  },
  offered: {
    icon: 'trophy-outline',
    text: 'Congratulations! You have an offer. Message the recruiter to discuss joining.',
  },
  rejected: {
    icon: 'information-circle-outline',
    text: 'This position is closed. Don’t lose heart — similar jobs are posted every day.',
  },
  withdrawn: {
    icon: 'arrow-undo-outline',
    text: 'You withdrew this application. You can apply again any time while the job is open.',
  },
};

const INTERVIEW_TYPE: Record<string, { icon: string; label: string }> = {
  video: { icon: 'videocam', label: 'Video interview' },
  call: { icon: 'call', label: 'Phone interview' },
  'in-person': { icon: 'business', label: 'In-person interview' },
};

const AppliedJobDetailScreen = ({ navigation, route }: RootScreenProps<'AppliedJobDetail'>) => {
  const { applicationId } = route.params;
  const application = useJobsStore((s) => s.applications.find((a) => a.id === applicationId));
  const interviews = useJobsStore((s) => s.interviews);
  const withdrawApplication = useJobsStore((s) => s.withdrawApplication);
  const getOrCreateConversation = useInboxStore((s) => s.getOrCreateConversation);
  const sendMessage = useInboxStore((s) => s.sendMessage);
  const user = useAuthStore((s) => s.user);

  if (!application) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <Header title="Application" showBackButton onBackPress={() => navigation.goBack()} />
        <EmptyState
          icon="document-text-outline"
          title="Application not found"
          message="This application may have been removed. Check My Applications for the latest status."
          actionLabel="Go back"
          onAction={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  const job = getJob(application.jobId);
  const recruiter = job ? getRecruiter(job.recruiterId) : undefined;
  const interview = findInterviewForApplication(interviews, application.id);
  const meta = STATUS_META[application.status];
  const closed = application.status === 'rejected' || application.status === 'withdrawn';
  const canWithdraw = !closed && application.status !== 'offered';
  const contactUnlocked = ['shortlisted', 'interview', 'offered'].includes(application.status);

  const events = [...application.timeline].sort((a, b) => a.at.localeCompare(b.at));
  const reached = Math.max(
    STATUS_PIPELINE.indexOf(application.status),
    ...events.map((e) => STATUS_PIPELINE.indexOf(e.status)),
  );
  const upcomingSteps = closed ? [] : STATUS_PIPELINE.slice(reached + 1);
  const message = STATUS_MESSAGE[application.status];

  const openChat = () => {
    if (!job) return;
    const conversationId = getOrCreateConversation(job.recruiterId, job.id);
    navigation.navigate('ChatDetail', { conversationId });
  };

  const onCall = () => {
    if (!job || !recruiter) return;
    if (!contactUnlocked) {
      Alert.alert(
        'Number not shared yet',
        `${recruiter.name}'s phone number is shared once you are shortlisted. You can message them in the meantime.`,
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Send message', onPress: openChat },
        ],
      );
      return;
    }
    const phone = user?.phone ? `+91 ${user.phone}` : 'your registered number';
    Alert.alert(
      'Request a call back?',
      `We'll ask ${recruiter.name} to call you on ${phone}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Request call',
          onPress: () => {
            const conversationId = getOrCreateConversation(job.recruiterId, job.id);
            sendMessage(
              conversationId,
              `Hello ${recruiter.name.split(' ')[0]}, could you please call me about the ${job.title} role when you are free? My number is ${phone}.`,
            );
            Alert.alert(
              'Call back requested',
              `${recruiter.name} has been notified and will call you on ${phone}.`,
            );
          },
        },
      ],
    );
  };

  const onWithdraw = () =>
    Alert.alert(
      'Withdraw application?',
      `The recruiter at ${job?.company ?? 'this company'} will no longer see your application${
        interview ? ' and your interview will be cancelled' : ''
      }. You can apply again later.`,
      [
        { text: 'Keep application', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: () => withdrawApplication(application.id),
        },
      ],
    );

  const onShare = () => {
    if (!job) return;
    Share.share({
      message: `${job.title} at ${job.company}, ${job.location} — ${formatSalary(
        job.salary,
      )}. Found it on BharatJobs.`,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header
        title="Application status"
        showBackButton
        onBackPress={() => navigation.goBack()}
        rightActions={job ? [{ icon: 'share-social-outline', onPress: onShare }] : undefined}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Job summary */}
        <TouchableOpacity
          style={styles.card}
          activeOpacity={job ? 0.85 : 1}
          disabled={!job}
          onPress={() => job && navigation.navigate('JobDetails', { jobId: job.id })}
        >
          <View style={styles.jobRow}>
            <CompanyLogo
              company={job?.company ?? '?'}
              color={job?.companyColor ?? colors.primary}
              size={54}
            />
            <View style={styles.jobInfo}>
              <Text style={styles.jobTitle} numberOfLines={2}>
                {job?.title ?? 'Job no longer available'}
              </Text>
              <View style={styles.companyRow}>
                <Text style={styles.company} numberOfLines={1}>
                  {job?.company ?? 'This listing was removed'}
                </Text>
                {job?.isVerified && (
                  <Icon name="checkmark-circle" size={14} color={colors.primary} />
                )}
              </View>
            </View>
          </View>
          {job ? (
            <View style={styles.jobMeta}>
              <View style={styles.metaItem}>
                <Icon name="location-outline" size={14} color={colors.gray} />
                <Text style={styles.metaText} numberOfLines={1}>
                  {job.location}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Icon name="cash-outline" size={14} color={colors.gray} />
                <Text style={styles.metaText}>{formatSalary(job.salary)}</Text>
              </View>
            </View>
          ) : null}
          <View style={styles.jobFooter}>
            <View style={[styles.pill, { backgroundColor: meta.bg }]}>
              <Icon name={meta.icon} size={13} color={meta.color} />
              <Text style={[styles.pillText, { color: meta.color }]}>{meta.label}</Text>
            </View>
            <Text style={styles.appliedOn}>Applied {formatDate(application.appliedAt)}</Text>
            {job ? (
              <View style={styles.viewJob}>
                <Text style={styles.viewJobText}>View job</Text>
                <Icon name="chevron-forward" size={14} color={colors.primary} />
              </View>
            ) : null}
          </View>
        </TouchableOpacity>

        {/* Status message */}
        <View style={[styles.statusBanner, { backgroundColor: meta.bg, borderColor: meta.color + '33' }]}>
          <Icon name={message.icon} size={20} color={meta.color} />
          <Text style={styles.statusBannerText}>{message.text}</Text>
        </View>
        {application.status === 'rejected' && job ? (
          <Button
            title={`Browse ${job.category} jobs`}
            icon="search"
            variant="secondary"
            size="medium"
            fullWidth
            onPress={() =>
              navigation.navigate('Main', { screen: 'Search', params: { category: job.category } })
            }
            style={styles.bannerAction}
          />
        ) : null}
        {application.status === 'withdrawn' && job ? (
          <Button
            title="Apply again"
            icon="refresh"
            variant="secondary"
            size="medium"
            fullWidth
            onPress={() => navigation.navigate('ApplyJob', { jobId: job.id })}
            style={styles.bannerAction}
          />
        ) : null}

        {/* Interview */}
        {interview ? (
          <TouchableOpacity
            style={[styles.card, styles.interviewCard]}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('InterviewSchedule', { interviewId: interview.id })}
          >
            <View style={styles.interviewIcon}>
              <Icon name={INTERVIEW_TYPE[interview.type].icon} size={22} color={colors.success} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.interviewEyebrow}>
                {INTERVIEW_TYPE[interview.type].label.toUpperCase()}
              </Text>
              <Text style={styles.interviewTitle}>
                {relativeDay(interview.scheduledAt)}, {formatTime(interview.scheduledAt)}
              </Text>
              <Text style={styles.interviewSub} numberOfLines={1}>
                {interview.round}
              </Text>
            </View>
            <View
              style={[
                styles.smallBadge,
                interview.status === 'pending' ? styles.badgeWarning : styles.badgeSuccess,
              ]}
            >
              <Text
                style={[
                  styles.smallBadgeText,
                  interview.status === 'pending' ? styles.badgeWarningText : styles.badgeSuccessText,
                ]}
              >
                {interview.status === 'pending'
                  ? 'Confirm'
                  : interview.status === 'completed'
                  ? 'Done'
                  : 'Confirmed'}
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.grayMedium} />
          </TouchableOpacity>
        ) : null}

        {/* Timeline */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Application progress</Text>
          {events.map((e, idx) => {
            const m = STATUS_META[e.status];
            const isLast = idx === events.length - 1 && upcomingSteps.length === 0;
            const isCurrent = idx === events.length - 1;
            return (
              <View key={`${e.status}-${e.at}`} style={styles.tlRow}>
                <View style={styles.tlRail}>
                  <View
                    style={[
                      styles.tlDot,
                      { backgroundColor: isCurrent ? m.color : m.bg, borderColor: m.color },
                    ]}
                  >
                    <Icon name={m.icon} size={14} color={isCurrent ? colors.white : m.color} />
                  </View>
                  {!isLast && <View style={[styles.tlLine, { backgroundColor: m.color + '55' }]} />}
                </View>
                <View style={styles.tlBody}>
                  <Text style={[styles.tlTitle, isCurrent && { color: m.color }]}>
                    {EVENT_TITLE[e.status]}
                  </Text>
                  <Text style={styles.tlDate}>
                    {formatDate(e.at)} · {formatTime(e.at)}
                  </Text>
                  {e.note ? <Text style={styles.tlNote}>{e.note}</Text> : null}
                </View>
              </View>
            );
          })}
          {upcomingSteps.map((step, idx) => {
            const m = STATUS_META[step];
            const isLast = idx === upcomingSteps.length - 1;
            return (
              <View key={step} style={styles.tlRow}>
                <View style={styles.tlRail}>
                  <View style={[styles.tlDot, styles.tlDotUpcoming]}>
                    <Icon name={m.icon} size={14} color={colors.grayMedium} />
                  </View>
                  {!isLast && <View style={[styles.tlLine, styles.tlLineUpcoming]} />}
                </View>
                <View style={styles.tlBody}>
                  <View style={styles.tlTitleRow}>
                    <Text style={[styles.tlTitle, styles.tlTitleUpcoming]}>{EVENT_TITLE[step]}</Text>
                    <Text style={styles.upcomingTag}>Upcoming</Text>
                  </View>
                  {UPCOMING_HINT[step] ? (
                    <Text style={styles.tlDate}>{UPCOMING_HINT[step]}</Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        {/* Your application */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Your application</Text>
          <DetailRow
            icon="wallet-outline"
            label="Expected salary"
            value={
              application.expectedSalary !== undefined
                ? `${rupees(application.expectedSalary)} / month`
                : 'Not specified'
            }
          />
          <DetailRow
            icon="timer-outline"
            label="Notice period"
            value={application.noticePeriod ?? 'Not specified'}
          />
          <DetailRow
            icon="document-attach-outline"
            label="Resume"
            value={user?.resume?.fileName ?? 'BharatJobs profile'}
          />
          <View style={styles.coverBlock}>
            <Text style={styles.detailLabel}>Cover note</Text>
            <Text style={[styles.coverText, !application.coverNote && styles.coverEmpty]}>
              {application.coverNote ?? 'You applied without a cover note.'}
            </Text>
          </View>
        </View>

        {/* Recruiter */}
        {recruiter && job ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Recruiter</Text>
            <View style={styles.recruiterRow}>
              <Avatar
                name={recruiter.name}
                color={recruiter.color}
                size={50}
                online={recruiter.isOnline}
              />
              <View style={styles.recruiterInfo}>
                <Text style={styles.recruiterName}>{recruiter.name}</Text>
                <Text style={styles.recruiterRole} numberOfLines={1}>
                  {recruiter.role} · {recruiter.company}
                </Text>
                <Text
                  style={[
                    styles.recruiterStatus,
                    { color: recruiter.isOnline ? colors.success : colors.grayMedium },
                  ]}
                >
                  {recruiter.isOnline ? 'Active now' : 'Usually replies within a few hours'}
                </Text>
              </View>
            </View>
            <View style={styles.recruiterActions}>
              <Button
                title="Message"
                icon="chatbubble-ellipses-outline"
                size="medium"
                onPress={openChat}
                style={styles.flex}
              />
              <Button
                title={contactUnlocked ? 'Request call' : 'Call'}
                icon="call-outline"
                size="medium"
                variant="outline"
                onPress={onCall}
                style={styles.flex}
              />
            </View>
          </View>
        ) : null}

        {canWithdraw ? (
          <Button
            title="Withdraw application"
            icon="close-circle-outline"
            variant="danger"
            fullWidth
            onPress={onWithdraw}
            style={styles.withdraw}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const DetailRow = ({ icon, label, value }: { icon: string; label: string; value: string }) => (
  <View style={styles.detailRow}>
    <View style={styles.detailIcon}>
      <Icon name={icon} size={16} color={colors.primary} />
    </View>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue} numberOfLines={1}>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: 16,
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
  jobRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  jobInfo: {
    flex: 1,
    marginLeft: 12,
  },
  jobTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.dark,
    lineHeight: 23,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  company: {
    fontSize: 14,
    color: colors.gray,
    flexShrink: 1,
  },
  jobMeta: {
    marginTop: 12,
    gap: 6,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    color: colors.darkSecondary,
    flex: 1,
  },
  jobFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  appliedOn: {
    flex: 1,
    fontSize: 12,
    color: colors.gray,
    marginLeft: 8,
  },
  viewJob: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewJobText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: 12,
  },
  statusBannerText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.darkSecondary,
  },
  bannerAction: {
    marginTop: -4,
    marginBottom: 12,
  },
  interviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderColor: colors.success + '55',
  },
  interviewIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  interviewEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.success,
    letterSpacing: 0.6,
  },
  interviewTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
    marginTop: 2,
  },
  interviewSub: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 1,
  },
  smallBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  badgeWarning: {
    backgroundColor: colors.warningLight,
  },
  badgeSuccess: {
    backgroundColor: colors.successLight,
  },
  smallBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeWarningText: {
    color: '#B45309',
  },
  badgeSuccessText: {
    color: '#047857',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
    marginBottom: 14,
  },
  tlRow: {
    flexDirection: 'row',
  },
  tlRail: {
    width: 30,
    alignItems: 'center',
  },
  tlDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tlDotUpcoming: {
    backgroundColor: colors.grayLight,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  tlLine: {
    width: 2,
    flex: 1,
    minHeight: 18,
    marginVertical: 3,
    borderRadius: 1,
  },
  tlLineUpcoming: {
    backgroundColor: colors.border,
  },
  tlBody: {
    flex: 1,
    marginLeft: 12,
    paddingBottom: 18,
    paddingTop: 4,
  },
  tlTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tlTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  tlTitleUpcoming: {
    color: colors.grayMedium,
  },
  upcomingTag: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.grayMedium,
    backgroundColor: colors.grayLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    letterSpacing: 0.3,
  },
  tlDate: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 2,
  },
  tlNote: {
    fontSize: 13,
    color: colors.darkSecondary,
    marginTop: 6,
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  detailIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  detailLabel: {
    fontSize: 13,
    color: colors.gray,
  },
  detailValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '600',
    color: colors.dark,
    marginLeft: 12,
  },
  coverBlock: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  coverText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.darkSecondary,
    marginTop: 4,
  },
  coverEmpty: {
    color: colors.grayMedium,
    fontStyle: 'italic',
  },
  recruiterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recruiterInfo: {
    flex: 1,
    marginLeft: 12,
  },
  recruiterName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
  },
  recruiterRole: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 1,
  },
  recruiterStatus: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },
  recruiterActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  withdraw: {
    marginTop: 4,
  },
});

export default AppliedJobDetailScreen;
