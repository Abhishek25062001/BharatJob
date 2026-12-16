import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { JobCard } from '../../components/JobCard';
import { colors, radius, shadow } from '../../theme/colors';
import { getJob, getRecruiter } from '../../data/jobs';
import { RootScreenProps } from '../../navigation/types';
import { AppNotification } from '../../types';
import { useNotificationsStore } from '../../store/notificationsStore';
import { useJobsStore } from '../../store/jobsStore';
import { useInboxStore } from '../../store/inboxStore';
import { useAuthStore } from '../../store/authStore';
import {
  STATUS_META,
  formatDate,
  formatTime,
  relativeDay,
  timeAgo,
} from '../../utils/format';
import { NOTIFICATION_META } from './NotificationsScreen';

interface Action {
  label: string;
  icon: string;
  onPress: () => void;
}

const NotificationDetailScreen = ({ navigation, route }: RootScreenProps<'NotificationDetail'>) => {
  const { notificationId } = route.params;
  const notification = useNotificationsStore((s) =>
    s.notifications.find((n) => n.id === notificationId),
  );
  const markRead = useNotificationsStore((s) => s.markRead);
  const remove = useNotificationsStore((s) => s.remove);
  const interviews = useJobsStore((s) => s.interviews);
  const applications = useJobsStore((s) => s.applications);
  const conversations = useInboxStore((s) => s.conversations);
  const getOrCreateConversation = useInboxStore((s) => s.getOrCreateConversation);
  const profileStrength = useAuthStore((s) => s.user?.profileStrength ?? 0);

  // Keeps the content on screen while the pop animation runs after deleting.
  const [deleted, setDeleted] = useState<AppNotification | null>(null);

  const isUnread = notification ? !notification.read : false;
  useEffect(() => {
    if (isUnread) markRead(notificationId);
  }, [isUnread, markRead, notificationId]);

  const n = notification ?? deleted;

  if (!n) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <Header title="Notification" showBackButton onBackPress={() => navigation.goBack()} />
        <EmptyState
          icon="notifications-off-outline"
          title="Notification not found"
          message="It may have been deleted. Your latest updates are in the notifications list."
          actionLabel="Go back"
          onAction={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  const meta = NOTIFICATION_META[n.type];
  const job = n.jobId ? getJob(n.jobId) : undefined;
  const interview = n.interviewId ? interviews.find((i) => i.id === n.interviewId) : undefined;
  const application = n.applicationId
    ? applications.find((a) => a.id === n.applicationId)
    : undefined;
  const conversation = n.conversationId
    ? conversations.find((c) => c.id === n.conversationId)
    : undefined;
  const sender = conversation ? getRecruiter(conversation.recruiterId) : undefined;

  const goJob = (jobId: string) => navigation.navigate('JobDetails', { jobId });
  const goApplication = (applicationId: string) =>
    navigation.navigate('AppliedJobDetail', { applicationId });
  const goSearch = () =>
    navigation.navigate('Main', {
      screen: 'Search',
      params: job ? { category: job.category } : undefined,
    });

  let primary: Action | null = null;
  let secondary: Action | null = null;

  switch (n.type) {
    case 'interview':
      if (interview) {
        primary = {
          label: 'View interview',
          icon: 'calendar',
          onPress: () => navigation.navigate('InterviewSchedule', { interviewId: interview.id }),
        };
        secondary = {
          label: 'Message recruiter',
          icon: 'chatbubble-ellipses-outline',
          onPress: () =>
            navigation.navigate('ChatDetail', {
              conversationId: getOrCreateConversation(interview.recruiterId, interview.jobId),
            }),
        };
      } else if (application) {
        primary = {
          label: 'Track application',
          icon: 'document-text',
          onPress: () => goApplication(application.id),
        };
      }
      break;
    case 'message':
      if (conversation) {
        primary = {
          label: 'Open chat',
          icon: 'chatbubble-ellipses',
          onPress: () => navigation.navigate('ChatDetail', { conversationId: conversation.id }),
        };
      }
      break;
    case 'application':
      if (application) {
        primary = {
          label: 'Track application',
          icon: 'document-text',
          onPress: () => goApplication(application.id),
        };
      }
      if (job) {
        const viewJob = { label: 'View job', icon: 'briefcase-outline', onPress: () => goJob(job.id) };
        if (primary) secondary = viewJob;
        else primary = viewJob;
      }
      break;
    case 'job':
      primary = job
        ? { label: 'View job', icon: 'briefcase', onPress: () => goJob(job.id) }
        : { label: 'Browse jobs', icon: 'search', onPress: goSearch };
      if (job) {
        secondary = { label: `More ${job.category} jobs`, icon: 'search', onPress: goSearch };
      }
      break;
    case 'profile':
      primary = {
        label: 'Complete profile',
        icon: 'person',
        onPress: () => navigation.navigate('ProfileView'),
      };
      secondary = {
        label: 'Edit profile',
        icon: 'create-outline',
        onPress: () => navigation.navigate('ProfileEdit'),
      };
      break;
  }

  const onDelete = () => {
    setDeleted(n);
    remove(n.id);
    navigation.goBack();
  };

  const appMeta = application ? STATUS_META[application.status] : undefined;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header title="Notification" showBackButton onBackPress={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.heroTop}>
            <View style={[styles.heroIcon, { backgroundColor: meta.color + '1A' }]}>
              <Icon name={meta.icon} size={28} color={meta.color} />
            </View>
            <View style={[styles.typeChip, { backgroundColor: meta.color + '14' }]}>
              <Text style={[styles.typeChipText, { color: meta.color }]}>{meta.label}</Text>
            </View>
          </View>
          <Text style={styles.title}>{n.title}</Text>
          <View style={styles.dateRow}>
            <Icon name="time-outline" size={14} color={colors.grayMedium} />
            <Text style={styles.dateText}>
              {formatDate(n.createdAt)} · {formatTime(n.createdAt)} · {timeAgo(n.createdAt)}
            </Text>
          </View>
          <View style={styles.divider} />
          <Text style={styles.body}>{n.body}</Text>

          {sender ? (
            <View style={styles.sender}>
              <Avatar name={sender.name} color={sender.color} size={36} online={sender.isOnline} />
              <View style={styles.senderInfo}>
                <Text style={styles.senderName}>{sender.name}</Text>
                <Text style={styles.senderRole} numberOfLines={1}>
                  {sender.role} · {sender.company}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        {interview ? (
          <TouchableOpacity
            style={[styles.card, styles.linkCard]}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('InterviewSchedule', { interviewId: interview.id })}
          >
            <View style={[styles.linkIcon, { backgroundColor: colors.successLight }]}>
              <Icon name="calendar" size={20} color={colors.success} />
            </View>
            <View style={styles.linkBody}>
              <Text style={styles.linkTitle}>
                {relativeDay(interview.scheduledAt)}, {formatTime(interview.scheduledAt)}
              </Text>
              <Text style={styles.linkSub} numberOfLines={1}>
                {interview.round}
                {interview.status === 'cancelled' ? ' · Cancelled' : ''}
                {interview.status === 'confirmed' ? ' · Confirmed' : ''}
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.grayMedium} />
          </TouchableOpacity>
        ) : null}

        {application && appMeta && n.type !== 'interview' ? (
          <TouchableOpacity
            style={[styles.card, styles.linkCard]}
            activeOpacity={0.85}
            onPress={() => goApplication(application.id)}
          >
            <View style={[styles.linkIcon, { backgroundColor: appMeta.bg }]}>
              <Icon name={appMeta.icon} size={20} color={appMeta.color} />
            </View>
            <View style={styles.linkBody}>
              <Text style={styles.linkTitle}>Application status: {appMeta.label}</Text>
              <Text style={styles.linkSub}>Updated {timeAgo(application.lastUpdated).toLowerCase()}</Text>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.grayMedium} />
          </TouchableOpacity>
        ) : null}

        {n.type === 'profile' ? (
          <View style={styles.card}>
            <View style={styles.strengthHeader}>
              <Text style={styles.strengthTitle}>Profile strength</Text>
              <Text style={styles.strengthValue}>{profileStrength}%</Text>
            </View>
            <View style={styles.strengthTrack}>
              <View style={[styles.strengthFill, { width: `${profileStrength}%` }]} />
            </View>
            <Text style={styles.strengthHint}>
              Complete profiles get up to 3x more calls from recruiters.
            </Text>
          </View>
        ) : null}

        {job ? (
          <>
            <Text style={styles.sectionTitle}>Related job</Text>
            <JobCard job={job} onPress={(j) => goJob(j.id)} />
          </>
        ) : null}

        <View style={styles.actions}>
          {primary ? (
            <Button title={primary.label} icon={primary.icon} fullWidth onPress={primary.onPress} />
          ) : null}
          {secondary ? (
            <Button
              title={secondary.label}
              icon={secondary.icon}
              variant="outline"
              fullWidth
              onPress={secondary.onPress}
            />
          ) : null}
          <Button
            title="Delete notification"
            icon="trash-outline"
            variant="danger"
            fullWidth
            onPress={onDelete}
          />
        </View>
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
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.dark,
    lineHeight: 27,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  dateText: {
    fontSize: 12,
    color: colors.grayMedium,
    flexShrink: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: 14,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.darkSecondary,
  },
  sender: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSecondary,
  },
  senderInfo: {
    flex: 1,
    marginLeft: 10,
  },
  senderName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  senderRole: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 1,
  },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  linkIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkBody: {
    flex: 1,
    marginHorizontal: 12,
  },
  linkTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  linkSub: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 2,
  },
  strengthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  strengthTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  strengthValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  strengthTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.grayLight,
    marginTop: 10,
    overflow: 'hidden',
  },
  strengthFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  strengthHint: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gray,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 6,
    marginBottom: 10,
  },
  actions: {
    gap: 10,
    marginTop: 8,
  },
});

export default NotificationDetailScreen;
