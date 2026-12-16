import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { EmptyState } from '../../components/EmptyState';
import { colors, radius, shadow } from '../../theme/colors';
import { RootScreenProps } from '../../navigation/types';
import { AppNotification, NotificationType } from '../../types';
import { useNotificationsStore } from '../../store/notificationsStore';
import { useInboxStore } from '../../store/inboxStore';
import { useJobsStore } from '../../store/jobsStore';
import { getJob } from '../../data/jobs';
import { timeAgo } from '../../utils/format';

/** Icon, colour and label per notification type (shared with NotificationDetail). */
export const NOTIFICATION_META: Record<
  NotificationType,
  { icon: string; color: string; label: string }
> = {
  interview: { icon: 'calendar', color: colors.success, label: 'Interview' },
  message: { icon: 'chatbubble-ellipses', color: colors.primary, label: 'Message' },
  job: { icon: 'briefcase', color: colors.accent, label: 'Job alert' },
  application: { icon: 'document-text', color: '#7C3AED', label: 'Application' },
  profile: { icon: 'person', color: '#0891B2', label: 'Profile' },
};

type FilterKey = 'all' | 'jobs' | 'applications' | 'messages' | 'interviews';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'jobs', label: 'Jobs' },
  { key: 'applications', label: 'Applications' },
  { key: 'messages', label: 'Messages' },
  { key: 'interviews', label: 'Interviews' },
];

const TYPE_FILTER: Record<NotificationType, FilterKey> = {
  job: 'jobs',
  application: 'applications',
  profile: 'applications',
  message: 'messages',
  interview: 'interviews',
};

const inFilter = (n: AppNotification, f: FilterKey) => f === 'all' || TYPE_FILTER[n.type] === f;

const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

const NotificationRow = ({
  item,
  onPress,
  onLongPress,
}: {
  item: AppNotification;
  onPress: () => void;
  onLongPress: () => void;
}) => {
  const meta = NOTIFICATION_META[item.type];
  const job = item.jobId ? getJob(item.jobId) : undefined;
  return (
    <TouchableOpacity
      style={[styles.row, !item.read && styles.rowUnread]}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      activeOpacity={0.8}
    >
      <View style={[styles.rowIcon, { backgroundColor: meta.color + '1A' }]}>
        <Icon name={meta.icon} size={20} color={meta.color} />
      </View>
      <View style={styles.rowBody}>
        <View style={styles.rowTitleLine}>
          <Text style={[styles.rowTitle, !item.read && styles.rowTitleUnread]} numberOfLines={1}>
            {item.title}
          </Text>
          {!item.read && <View style={styles.unreadDot} />}
        </View>
        <Text style={styles.rowText} numberOfLines={2}>
          {item.body}
        </Text>
        <View style={styles.rowMeta}>
          <Text style={[styles.rowType, { color: meta.color }]}>{meta.label}</Text>
          <Text style={styles.rowDot}>·</Text>
          <Text style={styles.rowTime}>{timeAgo(item.createdAt)}</Text>
          {job ? (
            <>
              <Text style={styles.rowDot}>·</Text>
              <Text style={styles.rowTime} numberOfLines={1}>
                {job.company}
              </Text>
            </>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const NotificationsScreen = ({ navigation }: RootScreenProps<'Notifications'>) => {
  const notifications = useNotificationsStore((s) => s.notifications);
  const markRead = useNotificationsStore((s) => s.markRead);
  const markAllRead = useNotificationsStore((s) => s.markAllRead);
  const remove = useNotificationsStore((s) => s.remove);
  const [filter, setFilter] = useState<FilterKey>('all');

  const sorted = useMemo(
    () => [...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [notifications],
  );

  const unreadByFilter = useMemo(() => {
    const counts = { all: 0, jobs: 0, applications: 0, messages: 0, interviews: 0 } as Record<
      FilterKey,
      number
    >;
    sorted.forEach((n) => {
      if (n.read) return;
      counts.all += 1;
      counts[TYPE_FILTER[n.type]] += 1;
    });
    return counts;
  }, [sorted]);

  const sections = useMemo(() => {
    const visible = sorted.filter((n) => inFilter(n, filter));
    return [
      { title: 'Today', data: visible.filter((n) => isToday(n.createdAt)) },
      { title: 'Earlier', data: visible.filter((n) => !isToday(n.createdAt)) },
    ].filter((s) => s.data.length > 0);
  }, [sorted, filter]);

  const open = (n: AppNotification) => {
    if (!n.read) markRead(n.id);
    const { conversations } = useInboxStore.getState();
    const { interviews, applications } = useJobsStore.getState();

    if (n.conversationId && conversations.some((c) => c.id === n.conversationId)) {
      navigation.navigate('ChatDetail', { conversationId: n.conversationId });
    } else if (n.interviewId && interviews.some((i) => i.id === n.interviewId)) {
      navigation.navigate('InterviewSchedule', { interviewId: n.interviewId });
    } else if (n.applicationId && applications.some((a) => a.id === n.applicationId)) {
      navigation.navigate('AppliedJobDetail', { applicationId: n.applicationId });
    } else if (n.jobId && getJob(n.jobId)) {
      navigation.navigate('JobDetails', { jobId: n.jobId });
    } else {
      navigation.navigate('NotificationDetail', { notificationId: n.id });
    }
  };

  const confirmDelete = (n: AppNotification) =>
    Alert.alert('Delete notification?', `“${n.title}” will be removed from your list.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove(n.id) },
    ]);

  const onMarkAll = () => {
    if (unreadByFilter.all === 0) {
      Alert.alert('All caught up', 'You have no unread notifications.');
      return;
    }
    markAllRead();
  };

  const activeLabel = FILTERS.find((f) => f.key === filter)?.label.toLowerCase();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header
        title="Notifications"
        subtitle={unreadByFilter.all ? `${unreadByFilter.all} unread` : 'All caught up'}
        showBackButton
        onBackPress={() => navigation.goBack()}
        rightActions={[
          {
            icon: 'checkmark-done-outline',
            onPress: onMarkAll,
            color: unreadByFilter.all ? colors.primary : colors.grayMedium,
          },
        ]}
        borderless
      />

      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            const count = unreadByFilter[f.key];
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setFilter(f.key)}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
                {count > 0 ? (
                  <View style={[styles.chipBadge, active && styles.chipBadgeActive]}>
                    <Text style={[styles.chipBadgeText, active && styles.chipBadgeTextActive]}>
                      {count}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(n) => n.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{section.title}</Text>
        )}
        renderItem={({ item }) => (
          <NotificationRow
            item={item}
            onPress={() => open(item)}
            onLongPress={() => confirmDelete(item)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="notifications-outline"
            title="You're all caught up"
            message={
              filter === 'all'
                ? 'Job alerts, recruiter messages and interview updates will show up here.'
                : `No ${activeLabel} notifications right now.`
            }
            actionLabel={filter === 'all' ? 'Browse jobs' : 'Show all'}
            onAction={() =>
              filter === 'all'
                ? navigation.navigate('Main', { screen: 'Search' })
                : setFilter('all')
            }
          />
        }
        ListFooterComponent={
          sections.length > 0 ? (
            <View style={styles.hint}>
              <Icon name="information-circle-outline" size={14} color={colors.grayMedium} />
              <Text style={styles.hintText}>Press and hold a notification to delete it</Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  filterBar: {
    backgroundColor: colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  filters: {
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.grayLight,
  },
  chipActive: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  chipTextActive: {
    color: colors.white,
  },
  chipBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    marginLeft: 6,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipBadgeActive: {
    backgroundColor: colors.white,
  },
  chipBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.white,
  },
  chipBadgeTextActive: {
    color: colors.primary,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    flexGrow: 1,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gray,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 18,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  rowUnread: {
    backgroundColor: '#F5F9FF',
    borderColor: colors.primary + '40',
  },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    marginLeft: 12,
  },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  rowTitleUnread: {
    fontWeight: '700',
    color: colors.dark,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary,
    marginLeft: 8,
  },
  rowText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.gray,
    marginTop: 3,
  },
  rowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 7,
  },
  rowType: {
    fontSize: 12,
    fontWeight: '700',
  },
  rowDot: {
    fontSize: 12,
    color: colors.grayMedium,
    marginHorizontal: 5,
  },
  rowTime: {
    fontSize: 12,
    color: colors.grayMedium,
    flexShrink: 1,
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 8,
  },
  hintText: {
    fontSize: 12,
    color: colors.grayMedium,
  },
});

export default NotificationsScreen;
