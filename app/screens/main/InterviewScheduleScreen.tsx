import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { Avatar, CompanyLogo } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { colors, radius, shadow } from '../../theme/colors';
import { getJob, getRecruiter } from '../../data/jobs';
import { RootScreenProps } from '../../navigation/types';
import { Interview, InterviewStatus, InterviewType } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { useInboxStore } from '../../store/inboxStore';
import { upcomingInterviews, useJobsStore } from '../../store/jobsStore';
import { formatDate, formatDayShort, formatTime, relativeDay } from '../../utils/format';

type Props = RootScreenProps<'InterviewSchedule'>;

const TYPE_META: Record<InterviewType, { icon: string; label: string }> = {
  video: { icon: 'videocam', label: 'Video interview' },
  call: { icon: 'call', label: 'Phone interview' },
  'in-person': { icon: 'business', label: 'In-person interview' },
};

const STATUS: Record<InterviewStatus, { label: string; color: string; bg: string; icon: string }> = {
  pending: { label: 'Not confirmed', color: '#B45309', bg: colors.warningLight, icon: 'alert-circle' },
  confirmed: { label: 'Confirmed', color: '#047857', bg: colors.successLight, icon: 'checkmark-circle' },
  completed: { label: 'Completed', color: colors.darkSecondary, bg: colors.grayLight, icon: 'checkmark-done' },
  cancelled: { label: 'Cancelled', color: colors.error, bg: colors.errorLight, icon: 'close-circle' },
};

const SLOTS = [
  { hour: 10, minute: 0 },
  { hour: 12, minute: 30 },
  { hour: 16, minute: 0 },
];

const isActive = (i: Interview) => i.status === 'pending' || i.status === 'confirmed';

const endTime = (i: Interview) =>
  formatTime(new Date(new Date(i.scheduledAt).getTime() + i.durationMins * 60000).toISOString());

const countdown = (iso: string) => {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return null;
  const mins = Math.round(diff / 60000);
  if (mins < 60) return `Starts in ${mins} min`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `Starts in ${hrs} hr${hrs > 1 ? 's' : ''}`;
  const days = Math.round(hrs / 24);
  return `Starts in ${days} day${days > 1 ? 's' : ''}`;
};

/** Next 5 days (from tomorrow) × 3 fixed slots, as ISO strings. */
const buildSlotDays = () =>
  Array.from({ length: 5 }, (_, d) => {
    const day = new Date();
    day.setDate(day.getDate() + d + 1);
    return SLOTS.map(({ hour, minute }) => {
      const slot = new Date(day);
      slot.setHours(hour, minute, 0, 0);
      return slot.toISOString();
    });
  });

const StatusBadge = ({ status, inverted }: { status: InterviewStatus; inverted?: boolean }) => {
  const s = STATUS[status];
  return (
    <View style={[styles.badge, { backgroundColor: inverted ? colors.white : s.bg }]}>
      <Icon name={s.icon} size={13} color={s.color} />
      <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
    </View>
  );
};

const DateBlock = ({ iso, muted }: { iso: string; muted?: boolean }) => (
  <View style={[styles.dateBlock, muted && styles.dateBlockMuted]}>
    <Text style={[styles.dateBlockMonth, muted && styles.mutedText]}>
      {formatDate(iso).split(' ')[1].toUpperCase()}
    </Text>
    <Text style={[styles.dateBlockDay, muted && styles.mutedText]}>{new Date(iso).getDate()}</Text>
  </View>
);

// ---------------------------------------------------------------------------
// List of interviews (no id passed)
// ---------------------------------------------------------------------------

const InterviewList = ({ navigation }: Pick<Props, 'navigation'>) => {
  const interviews = useJobsStore((s) => s.interviews);
  const upcoming = useMemo(() => upcomingInterviews(interviews), [interviews]);
  const past = useMemo(
    () =>
      interviews
        .filter((i) => !isActive(i))
        .sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt)),
    [interviews],
  );

  const renderCard = (i: Interview) => {
    const job = getJob(i.jobId);
    const muted = !isActive(i);
    return (
      <TouchableOpacity
        key={i.id}
        style={[styles.card, styles.listCard, muted && styles.listCardMuted]}
        activeOpacity={0.85}
        onPress={() => navigation.push('InterviewSchedule', { interviewId: i.id })}
      >
        <DateBlock iso={i.scheduledAt} muted={muted} />
        <View style={styles.listInfo}>
          <Text style={styles.listTitle} numberOfLines={1}>
            {job?.title ?? 'Interview'}
          </Text>
          <Text style={styles.listSub} numberOfLines={1}>
            {job?.company ?? ''}
          </Text>
          <View style={styles.listMeta}>
            <Icon name={TYPE_META[i.type].icon} size={13} color={colors.gray} />
            <Text style={styles.listMetaText} numberOfLines={1}>
              {relativeDay(i.scheduledAt)}, {formatTime(i.scheduledAt)}
            </Text>
          </View>
        </View>
        <View style={styles.listRight}>
          <StatusBadge status={i.status} />
          <Icon name="chevron-forward" size={16} color={colors.grayMedium} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header title="Interviews" showBackButton onBackPress={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {upcoming.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title="No upcoming interviews"
            message="When a recruiter schedules an interview with you, it will appear here with all the details."
            actionLabel="View my applications"
            onAction={() => navigation.navigate('Main', { screen: 'Applied' })}
          />
        ) : (
          <>
            <Text style={styles.listSection}>Upcoming · {upcoming.length}</Text>
            {upcoming.map(renderCard)}
          </>
        )}
        {past.length > 0 ? (
          <>
            <Text style={styles.listSection}>Past & cancelled</Text>
            {past.map(renderCard)}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

// ---------------------------------------------------------------------------
// Single interview
// ---------------------------------------------------------------------------

const InterviewDetail = ({
  interview,
  navigation,
}: {
  interview: Interview;
  navigation: Props['navigation'];
}) => {
  const insets = useSafeAreaInsets();
  const confirmInterview = useJobsStore((s) => s.confirmInterview);
  const rescheduleInterview = useJobsStore((s) => s.rescheduleInterview);
  const cancelInterview = useJobsStore((s) => s.cancelInterview);
  const getOrCreateConversation = useInboxStore((s) => s.getOrCreateConversation);
  const userPhone = useAuthStore((s) => s.user?.phone);

  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const [slotDays] = useState(buildSlotDays);
  const [dayIndex, setDayIndex] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const sheetAnim = useRef(new Animated.Value(0)).current;

  // Backdrop fades (Modal), the sheet itself slides up.
  useEffect(() => {
    if (!pickerOpen) return;
    sheetAnim.setValue(0);
    Animated.timing(sheetAnim, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [pickerOpen, sheetAnim]);
  const sheetTranslate = sheetAnim.interpolate({ inputRange: [0, 1], outputRange: [420, 0] });

  const job = getJob(interview.jobId);
  const recruiter = getRecruiter(interview.recruiterId);
  const active = isActive(interview);
  const type = TYPE_META[interview.type];
  const day = relativeDay(interview.scheduledAt);
  const startsIn = active ? countdown(interview.scheduledAt) : null;
  const doneCount = interview.preparationNotes.filter((_, i) => checked[i]).length;
  const totalNotes = interview.preparationNotes.length;
  const recruiterName = recruiter?.name ?? 'The recruiter';

  const openChat = () => {
    const conversationId = getOrCreateConversation(interview.recruiterId, interview.jobId);
    navigation.navigate('ChatDetail', { conversationId });
  };

  const openUrl = (url: string, failMessage: string) =>
    Linking.openURL(url).catch(() => Alert.alert('Could not open link', failMessage));

  const onConfirm = () => {
    confirmInterview(interview.id);
    Alert.alert(
      'Attendance confirmed',
      `${recruiterName} has been notified. We'll remind you an hour before your interview.`,
    );
  };

  const onAddToCalendar = () => {
    const where = interview.location
      ? `Venue: ${interview.location}`
      : interview.meetingLink
      ? `Join: ${interview.meetingLink}`
      : 'The recruiter will call you';
    Share.share({
      title: 'Add interview to calendar',
      message: [
        `Interview: ${job?.title ?? 'Job interview'}${job ? ` at ${job.company}` : ''}`,
        `${formatDayShort(interview.scheduledAt)} ${new Date(
          interview.scheduledAt,
        ).getFullYear()}, ${formatTime(interview.scheduledAt)} – ${endTime(interview)}`,
        `${type.label} · ${interview.round}`,
        where,
        recruiter ? `Contact: ${recruiter.name}, ${recruiter.role}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    });
  };

  const onReschedule = () => {
    if (!slot) return;
    rescheduleInterview(interview.id, slot);
    setPickerOpen(false);
    setSlot(null);
    Alert.alert(
      'New time requested',
      `${recruiterName} will confirm your new slot: ${formatDayShort(slot)} at ${formatTime(slot)}.`,
    );
  };

  const onCancel = () =>
    Alert.alert(
      'Cancel this interview?',
      `${recruiterName} will be informed. You may not get another slot for this job.`,
      [
        { text: 'Keep interview', style: 'cancel' },
        {
          text: 'Cancel interview',
          style: 'destructive',
          onPress: () => cancelInterview(interview.id),
        },
      ],
    );

  const quickActions = [
    { icon: 'calendar-outline', label: 'Add to\ncalendar', onPress: onAddToCalendar },
    { icon: 'time-outline', label: 'Reschedule', onPress: () => setPickerOpen(true) },
    { icon: 'chatbubble-ellipses-outline', label: 'Message\nrecruiter', onPress: openChat },
  ];

  const showConfirmBar = interview.status === 'pending';
  // The sticky confirm bar pads itself for the home indicator.
  const contentBottomPad = showConfirmBar ? 24 : 32 + insets.bottom;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header
        title="Interview details"
        showBackButton
        onBackPress={() => navigation.goBack()}
        rightActions={active ? [{ icon: 'share-outline', onPress: onAddToCalendar }] : undefined}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: contentBottomPad },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={[styles.hero, !active && styles.heroMuted]}>
          <View style={styles.heroTop}>
            <View style={styles.heroType}>
              <Icon name={type.icon} size={16} color={colors.white} />
              <Text style={styles.heroTypeText}>{type.label}</Text>
            </View>
            <StatusBadge status={interview.status} inverted />
          </View>
          <Text style={[styles.heroDay, interview.status === 'cancelled' && styles.strike]}>
            {day}
          </Text>
          <Text style={styles.heroDate}>
            {day === 'Today' || day === 'Tomorrow' || day === 'Yesterday'
              ? `${formatDayShort(interview.scheduledAt)} ${new Date(
                  interview.scheduledAt,
                ).getFullYear()}`
              : formatDate(interview.scheduledAt)}
          </Text>
          <View style={styles.heroDivider} />
          <View style={styles.heroRow}>
            <View style={styles.heroStat}>
              <Icon name="time-outline" size={16} color="rgba(255,255,255,0.85)" />
              <Text style={styles.heroStatText}>
                {formatTime(interview.scheduledAt)} – {endTime(interview)}
              </Text>
            </View>
            <View style={styles.heroStat}>
              <Icon name="hourglass-outline" size={15} color="rgba(255,255,255,0.85)" />
              <Text style={styles.heroStatText}>{interview.durationMins} min</Text>
            </View>
          </View>
          {startsIn ? (
            <View style={styles.countdown}>
              <Icon name="alarm-outline" size={13} color={colors.primary} />
              <Text style={styles.countdownText}>{startsIn}</Text>
            </View>
          ) : null}
        </View>

        {/* Read-only notice */}
        {!active ? (
          <View
            style={[
              styles.notice,
              interview.status === 'cancelled' ? styles.noticeError : styles.noticeNeutral,
            ]}
          >
            <Icon
              name={interview.status === 'cancelled' ? 'close-circle-outline' : 'checkmark-done'}
              size={20}
              color={interview.status === 'cancelled' ? colors.error : colors.darkSecondary}
            />
            <Text style={styles.noticeText}>
              {interview.status === 'cancelled'
                ? 'This interview was cancelled. If this was a mistake, message the recruiter to ask for a new slot.'
                : 'This interview is complete. The recruiter usually shares the result within 2–3 days.'}
            </Text>
          </View>
        ) : null}

        {/* Quick actions */}
        {active ? (
          <View style={styles.quickRow}>
            {quickActions.map((a) => (
              <TouchableOpacity
                key={a.icon}
                style={styles.quickTile}
                onPress={a.onPress}
                activeOpacity={0.8}
              >
                <View style={styles.quickIcon}>
                  <Icon name={a.icon} size={20} color={colors.primary} />
                </View>
                <Text style={styles.quickLabel}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {/* Job */}
        <TouchableOpacity
          style={[styles.card, styles.jobCard]}
          activeOpacity={0.85}
          onPress={() =>
            navigation.navigate('AppliedJobDetail', { applicationId: interview.applicationId })
          }
        >
          <CompanyLogo
            company={job?.company ?? '?'}
            color={job?.companyColor ?? colors.primary}
            size={48}
          />
          <View style={styles.flexGap}>
            <Text style={styles.jobTitle} numberOfLines={1}>
              {job?.title ?? 'Job interview'}
            </Text>
            <Text style={styles.jobCompany} numberOfLines={1}>
              {job?.company ?? ''}
            </Text>
            <View style={styles.roundTag}>
              <Icon name="flag-outline" size={12} color={colors.primary} />
              <Text style={styles.roundText} numberOfLines={1}>
                {interview.round}
              </Text>
            </View>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.grayMedium} />
        </TouchableOpacity>

        {/* Where */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {interview.type === 'in-person'
              ? 'Venue'
              : interview.type === 'video'
              ? 'Meeting link'
              : 'How to join'}
          </Text>
          {interview.location ? (
            <>
              <View style={styles.whereRow}>
                <View style={styles.whereIcon}>
                  <Icon name="location" size={18} color={colors.error} />
                </View>
                <Text style={styles.whereText}>{interview.location}</Text>
              </View>
              <Button
                title="Open in Maps"
                icon="navigate-outline"
                variant="outline"
                size="medium"
                fullWidth
                onPress={() =>
                  openUrl(
                    'https://maps.google.com/?q=' + encodeURIComponent(interview.location ?? ''),
                    'Please search for the address in your maps app.',
                  )
                }
                style={styles.whereButton}
              />
            </>
          ) : interview.meetingLink ? (
            <>
              <View style={styles.whereRow}>
                <View style={[styles.whereIcon, styles.whereIconBlue]}>
                  <Icon name="link" size={18} color={colors.primary} />
                </View>
                <Text style={styles.whereText} numberOfLines={1}>
                  {interview.meetingLink}
                </Text>
              </View>
              {active ? (
                <Button
                  title="Join meeting"
                  icon="videocam"
                  size="medium"
                  fullWidth
                  onPress={() =>
                    openUrl(interview.meetingLink ?? '', 'The meeting link could not be opened.')
                  }
                  style={styles.whereButton}
                />
              ) : null}
            </>
          ) : (
            <View style={styles.whereRow}>
              <View style={[styles.whereIcon, styles.whereIconBlue]}>
                <Icon name={type.icon} size={18} color={colors.primary} />
              </View>
              <Text style={styles.whereText}>
                {interview.type === 'call'
                  ? `${recruiterName} will call you on ${
                      userPhone ? `+91 ${userPhone}` : 'your registered number'
                    }. Keep your phone reachable.`
                  : 'The meeting link will be shared in chat before the interview.'}
              </Text>
            </View>
          )}
        </View>

        {/* Recruiter */}
        {recruiter ? (
          <View style={[styles.card, styles.recruiterCard]}>
            <Avatar
              name={recruiter.name}
              color={recruiter.color}
              size={46}
              online={recruiter.isOnline}
            />
            <View style={styles.flexGap}>
              <Text style={styles.recruiterLabel}>INTERVIEWER</Text>
              <Text style={styles.recruiterName}>{recruiter.name}</Text>
              <Text style={styles.recruiterRole} numberOfLines={1}>
                {recruiter.role} · {recruiter.company}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.chatButton}
              onPress={openChat}
              accessibilityLabel="Message recruiter"
            >
              <Icon name="chatbubble-ellipses" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Checklist */}
        {totalNotes > 0 ? (
          <View style={styles.card}>
            <View style={styles.checklistHeader}>
              <Text style={[styles.sectionTitle, styles.noMargin]}>Preparation checklist</Text>
              <Text style={styles.checklistCount}>
                {doneCount}/{totalNotes}
              </Text>
            </View>
            <View style={styles.checklistTrack}>
              <View
                style={[
                  styles.checklistFill,
                  { width: `${Math.round((doneCount / totalNotes) * 100)}%` },
                ]}
              />
            </View>
            {interview.preparationNotes.map((note, idx) => {
              const done = !!checked[idx];
              return (
                <TouchableOpacity
                  key={note}
                  style={styles.checkRow}
                  activeOpacity={0.7}
                  onPress={() => setChecked((c) => ({ ...c, [idx]: !c[idx] }))}
                >
                  <Icon
                    name={done ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={done ? colors.success : colors.grayMedium}
                  />
                  <Text style={[styles.checkText, done && styles.checkTextDone]}>{note}</Text>
                </TouchableOpacity>
              );
            })}
            {doneCount === totalNotes ? (
              <View style={styles.allSet}>
                <Icon name="sparkles" size={14} color={colors.success} />
                <Text style={styles.allSetText}>You’re all set. Best of luck!</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {active ? (
          <Button
            title="Cancel interview"
            icon="close-circle-outline"
            variant="danger"
            fullWidth
            onPress={onCancel}
            style={styles.cancelButton}
          />
        ) : (
          <Button
            title="Message recruiter"
            icon="chatbubble-ellipses-outline"
            variant="secondary"
            fullWidth
            onPress={openChat}
            style={styles.cancelButton}
          />
        )}
      </ScrollView>

      {showConfirmBar ? (
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={styles.flex}>
            <Text style={styles.bottomTitle}>Will you attend?</Text>
            <Text style={styles.bottomSub}>Let {recruiterName.split(' ')[0]} know you’re coming</Text>
          </View>
          <Button title="Confirm" icon="checkmark-circle" size="medium" onPress={onConfirm} />
        </View>
      ) : null}

      {/* Reschedule sheet */}
      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable style={styles.backdrop} onPress={() => setPickerOpen(false)} />
          <Animated.View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16), transform: [{ translateY: sheetTranslate }] },
            ]}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Pick a new time</Text>
              <TouchableOpacity
                onPress={() => setPickerOpen(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel="Close"
              >
                <Icon name="close" size={24} color={colors.gray} />
              </TouchableOpacity>
            </View>
            <Text style={styles.sheetSub}>
              Currently {relativeDay(interview.scheduledAt).toLowerCase()} at{' '}
              {formatTime(interview.scheduledAt)}. {recruiterName} will confirm the new slot.
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dayRow}
            >
              {slotDays.map((slots, idx) => {
                const [weekday, date] = formatDayShort(slots[0]).split(', ');
                const selected = idx === dayIndex;
                return (
                  <TouchableOpacity
                    key={slots[0]}
                    style={[styles.dayChip, selected && styles.dayChipActive]}
                    onPress={() => {
                      setDayIndex(idx);
                      setSlot(null);
                    }}
                  >
                    <Text style={[styles.dayWeek, selected && styles.dayTextActive]}>
                      {idx === 0 ? 'Tmrw' : weekday}
                    </Text>
                    <Text style={[styles.dayNum, selected && styles.dayTextActive]}>
                      {date.split(' ')[0]}
                    </Text>
                    <Text style={[styles.dayMonth, selected && styles.dayTextActive]}>
                      {date.split(' ')[1]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.slotLabel}>Available slots</Text>
            <View style={styles.slotRow}>
              {slotDays[dayIndex].map((iso) => {
                const current = iso === interview.scheduledAt;
                const selected = iso === slot;
                return (
                  <TouchableOpacity
                    key={iso}
                    disabled={current}
                    style={[
                      styles.slotChip,
                      selected && styles.slotChipActive,
                      current && styles.slotChipDisabled,
                    ]}
                    onPress={() => setSlot(iso)}
                  >
                    <Text style={[styles.slotText, selected && styles.dayTextActive]}>
                      {formatTime(iso)}
                    </Text>
                    {current ? <Text style={styles.slotCurrent}>Current</Text> : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Button
              title={slot ? `Request ${formatDayShort(slot)}, ${formatTime(slot)}` : 'Select a slot'}
              disabled={!slot}
              fullWidth
              onPress={onReschedule}
              style={styles.sheetButton}
            />
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// ---------------------------------------------------------------------------

const InterviewScheduleScreen = ({ navigation, route }: Props) => {
  const interviewId = route.params?.interviewId;
  const interview = useJobsStore((s) =>
    interviewId ? s.interviews.find((i) => i.id === interviewId) : undefined,
  );

  if (!interviewId) {
    return <InterviewList navigation={navigation} />;
  }

  if (!interview) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <Header title="Interview" showBackButton onBackPress={() => navigation.goBack()} />
        <EmptyState
          icon="calendar-outline"
          title="Interview not found"
          message="This interview may have been removed by the recruiter."
          actionLabel="See all interviews"
          onAction={() => navigation.replace('InterviewSchedule', undefined)}
        />
      </SafeAreaView>
    );
  }

  return <InterviewDetail key={interview.id} interview={interview} navigation={navigation} />;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  flex: {
    flex: 1,
  },
  flexGap: {
    flex: 1,
    marginHorizontal: 12,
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
    marginBottom: 12,
  },
  noMargin: {
    marginBottom: 0,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // List
  listSection: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gray,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginTop: 6,
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listCardMuted: {
    opacity: 0.75,
  },
  dateBlock: {
    width: 52,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBlockMuted: {
    backgroundColor: colors.grayLight,
  },
  dateBlockMonth: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  dateBlockDay: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.primary,
    lineHeight: 25,
  },
  mutedText: {
    color: colors.gray,
  },
  listInfo: {
    flex: 1,
    marginHorizontal: 12,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  listSub: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 1,
  },
  listMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
  },
  listMetaText: {
    fontSize: 12,
    color: colors.darkSecondary,
    fontWeight: '600',
  },
  listRight: {
    alignItems: 'flex-end',
    gap: 10,
  },

  // Hero
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: 20,
    marginBottom: 12,
    ...shadow.raised,
    shadowColor: colors.primary,
    shadowOpacity: 0.28,
  },
  heroMuted: {
    backgroundColor: '#64748B',
    shadowColor: '#0F172A',
    shadowOpacity: 0.1,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  heroType: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  heroTypeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  heroDay: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.5,
  },
  strike: {
    textDecorationLine: 'line-through',
  },
  heroDate: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
    fontWeight: '500',
  },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginVertical: 14,
  },
  heroRow: {
    flexDirection: 'row',
    gap: 20,
  },
  heroStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroStatText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  countdown: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    marginTop: 14,
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  countdownText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },

  notice: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: radius.md,
    marginBottom: 12,
    borderWidth: 1,
  },
  noticeError: {
    backgroundColor: colors.errorLight,
    borderColor: colors.error + '33',
  },
  noticeNeutral: {
    backgroundColor: colors.grayLight,
    borderColor: colors.border,
  },
  noticeText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.darkSecondary,
  },

  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  quickTile: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.darkSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },

  jobCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
  },
  jobCompany: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 1,
  },
  roundTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: 6,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
    maxWidth: '100%',
  },
  roundText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
    flexShrink: 1,
  },

  whereRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  whereIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whereIconBlue: {
    backgroundColor: colors.primaryLight,
  },
  whereText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.darkSecondary,
  },
  whereButton: {
    marginTop: 14,
  },

  recruiterCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recruiterLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.grayMedium,
    letterSpacing: 0.6,
  },
  recruiterName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
    marginTop: 1,
  },
  recruiterRole: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 1,
  },
  chatButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  checklistHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  checklistCount: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.success,
  },
  checklistTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.grayLight,
    marginTop: 10,
    marginBottom: 6,
    overflow: 'hidden',
  },
  checklistFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  checkText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.dark,
  },
  checkTextDone: {
    color: colors.grayMedium,
    textDecorationLine: 'line-through',
  },
  allSet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    padding: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.successLight,
  },
  allSetText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#047857',
  },
  cancelButton: {
    marginTop: 4,
  },

  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    ...shadow.raised,
  },
  bottomTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  bottomSub: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 1,
  },

  // Reschedule sheet
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.45)',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.dark,
  },
  sheetSub: {
    fontSize: 13,
    color: colors.gray,
    lineHeight: 19,
    marginTop: 4,
  },
  dayRow: {
    gap: 10,
    paddingVertical: 16,
  },
  dayChip: {
    width: 62,
    paddingVertical: 10,
    borderRadius: radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  dayChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dayWeek: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray,
  },
  dayNum: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.dark,
    marginVertical: 1,
  },
  dayMonth: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.gray,
  },
  dayTextActive: {
    color: colors.white,
  },
  slotLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.darkSecondary,
    marginBottom: 10,
  },
  slotRow: {
    flexDirection: 'row',
    gap: 10,
  },
  slotChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  slotChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  slotChipDisabled: {
    backgroundColor: colors.grayLight,
  },
  slotText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  slotCurrent: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.gray,
    marginTop: 2,
  },
  sheetButton: {
    marginTop: 20,
  },
});

export default InterviewScheduleScreen;
