import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  Animated,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';

import { Avatar, CompanyLogo } from '../../components/Avatar';
import { EmptyState } from '../../components/EmptyState';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { getJob, getRecruiter } from '../../data/jobs';
import { RootScreenProps } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { unreadInConversation, useInboxStore } from '../../store/inboxStore';
import { findApplicationForJob, useJobsStore } from '../../store/jobsStore';
import { colors, radius, shadow } from '../../theme/colors';
import { ChatMessage } from '../../types';
import { STATUS_META, formatSalary, formatTime, relativeDay } from '../../utils/format';

const QUICK_REPLIES = [
  'Yes, I’m available',
  'Please share the address',
  'What is the salary?',
  'Thank you!',
];

const GROUP_GAP_MS = 5 * 60 * 1000;

type ListItem =
  | { kind: 'date'; key: string; label: string }
  | {
      kind: 'msg';
      key: string;
      message: ChatMessage;
      mine: boolean;
      firstInGroup: boolean;
      lastInGroup: boolean;
      seen: boolean;
    };

const sameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();

const buildItems = (messages: ChatMessage[]): ListItem[] => {
  const items: ListItem[] = [];
  messages.forEach((m, i) => {
    const prev = messages[i - 1];
    const next = messages[i + 1];
    if (!prev || !sameDay(prev.timestamp, m.timestamp)) {
      items.push({ kind: 'date', key: `d-${m.id}`, label: relativeDay(m.timestamp) });
    }
    const continuesFrom = (a?: ChatMessage, b?: ChatMessage) =>
      !!a &&
      !!b &&
      a.senderId === b.senderId &&
      sameDay(a.timestamp, b.timestamp) &&
      Math.abs(new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()) < GROUP_GAP_MS;
    const mine = m.senderId === 'me';
    items.push({
      kind: 'msg',
      key: m.id,
      message: m,
      mine,
      firstInGroup: !continuesFrom(prev, m),
      lastInGroup: !continuesFrom(m, next),
      // A message counts as "seen" once the recruiter has replied after it.
      seen: mine && messages.slice(i + 1).some((later) => later.senderId !== 'me'),
    });
  });
  return items;
};

const formatSize = (kb: number) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);

/** Three bouncing dots shown while the recruiter is "typing". */
const TypingIndicator = () => {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const animations = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(dot, { toValue: 1, duration: 280, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 280, useNativeDriver: true }),
          Animated.delay((2 - i) * 160 + 200),
        ]),
      ),
    );
    animations.forEach((a) => a.start());
    return () => animations.forEach((a) => a.stop());
  }, [dots]);

  return (
    <View style={[styles.bubbleRow, styles.rowTheirs, styles.typingRow]}>
      <View style={[styles.bubble, styles.bubbleTheirs, styles.typingBubble]}>
        {dots.map((dot, i) => (
          <Animated.View
            key={i}
            style={[
              styles.typingDot,
              {
                opacity: dot.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
                transform: [
                  { translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) },
                ],
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const ChatDetailScreen = ({ route, navigation }: RootScreenProps<'ChatDetail'>) => {
  const { conversationId } = route.params;
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const conversation = useInboxStore((s) =>
    s.conversations.find((c) => c.id === conversationId),
  );
  const isTyping = useInboxStore((s) => s.typingConversationId === conversationId);
  const sendMessage = useInboxStore((s) => s.sendMessage);
  const markConversationRead = useInboxStore((s) => s.markConversationRead);
  const deleteConversation = useInboxStore((s) => s.deleteConversation);
  const user = useAuthStore((s) => s.user);
  const applications = useJobsStore((s) => s.applications);

  const [text, setText] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const listRef = useRef<FlatList<ListItem>>(null);
  const hasScrolled = useRef(false);

  const recruiter = conversation ? getRecruiter(conversation.recruiterId) : undefined;
  const job = conversation?.jobId ? getJob(conversation.jobId) : undefined;
  const application = job ? findApplicationForJob(applications, job.id) : undefined;
  const unread = conversation ? unreadInConversation(conversation) : 0;
  const messages = conversation?.messages;
  const items = useMemo(() => (messages ? buildItems(messages) : []), [messages]);

  const name = recruiter?.name ?? 'Recruiter';
  const company = recruiter?.company ?? job?.company ?? 'BharatJobs Partner';

  // Keep the chat marked as read while it is on screen.
  useEffect(() => {
    if (isFocused && unread > 0) markConversationRead(conversationId);
  }, [isFocused, unread, conversationId, markConversationRead]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 250);
    });
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const scrollToEnd = useCallback(() => {
    listRef.current?.scrollToEnd({ animated: hasScrolled.current });
    hasScrolled.current = true;
  }, []);

  useEffect(() => {
    if (isTyping) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
  }, [isTyping]);

  const send = (value: string) => {
    if (!value.trim()) return;
    sendMessage(conversationId, value);
    setText('');
  };

  const shareResume = () => {
    if (!user) return;
    sendMessage(conversationId, '', {
      name: user.resume?.fileName ?? `${user.name.trim().replace(/\s+/g, '_')}_Resume.pdf`,
      type: 'pdf',
      sizeKb: 248,
    });
  };

  const openAttachMenu = () => {
    Keyboard.dismiss();
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: `Share with ${name}`,
          message: 'Your resume is sent as a PDF from your BharatJobs profile.',
          options: ['Share my resume', 'Cancel'],
          cancelButtonIndex: 1,
        },
        (index) => {
          if (index === 0) shareResume();
        },
      );
    } else {
      Alert.alert(`Share with ${name}`, 'Your resume is sent as a PDF from your BharatJobs profile.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Share my resume', onPress: shareResume },
      ]);
    }
  };

  const onCall = () =>
    Alert.alert(
      'Calls unlock after shortlisting',
      `You can call ${name} once ${company} shortlists you. Until then, keep chatting here — your phone number stays private.`,
    );

  const reportRecruiter = () =>
    Alert.alert(
      'Report recruiter?',
      `Report ${name} if they asked for money, personal documents over chat, or behaved inappropriately.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Thanks for reporting', 'Our trust & safety team will review this chat within 24 hours.'),
        },
      ],
    );

  const confirmDelete = () =>
    Alert.alert('Delete chat?', `Your conversation with ${name} will be removed from this device.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          navigation.goBack();
          deleteConversation(conversationId);
        },
      },
    ]);

  const openMenu = () => {
    if (Platform.OS === 'ios') {
      const options = [...(job ? ['View job details'] : []), 'Report recruiter', 'Delete chat', 'Cancel'];
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          destructiveButtonIndex: options.indexOf('Delete chat'),
          cancelButtonIndex: options.length - 1,
        },
        (index) => {
          const choice = options[index];
          if (choice === 'View job details' && job) navigation.navigate('JobDetails', { jobId: job.id });
          if (choice === 'Report recruiter') reportRecruiter();
          if (choice === 'Delete chat') confirmDelete();
        },
      );
    } else {
      Alert.alert(name, company, [
        { text: 'Report', onPress: reportRecruiter },
        { text: 'Delete chat', style: 'destructive', onPress: confirmDelete },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  if (!conversation) {
    return (
      <SafeAreaView style={styles.missing} edges={['top', 'bottom']}>
        <Header title="Chat" showBackButton onBackPress={() => navigation.goBack()} />
        <EmptyState
          icon="chatbubbles-outline"
          title="Chat not found"
          message="This conversation may have been deleted. Your other chats are still in Messages."
          actionLabel="Back to messages"
          onAction={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  const composerPadding = keyboardVisible ? 8 : Math.max(insets.bottom, 10);

  const statusLine = isTyping
    ? 'typing…'
    : recruiter?.isOnline
    ? `Online · ${company}`
    : `${recruiter?.role ?? 'Recruiter'} · ${company}`;

  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.kind === 'date') {
      return (
        <View style={styles.dateWrap}>
          <Text style={styles.dateText}>{item.label}</Text>
        </View>
      );
    }
    const { message, mine, firstInGroup, lastInGroup, seen } = item;
    return (
      <View
        style={[
          styles.bubbleRow,
          mine ? styles.rowMine : styles.rowTheirs,
          firstInGroup ? styles.groupStart : styles.groupContinue,
        ]}
      >
        <View
          style={[
            styles.bubble,
            mine ? styles.bubbleMine : styles.bubbleTheirs,
            lastInGroup && (mine ? styles.tailMine : styles.tailTheirs),
            message.attachment && styles.bubbleAttachment,
          ]}
        >
          {message.attachment ? (
            <View style={[styles.attachment, mine ? styles.attachmentMine : styles.attachmentTheirs]}>
              <View style={styles.fileIcon}>
                <Icon name="document-text" size={22} color={colors.error} />
                <Text style={styles.fileExt}>{message.attachment.type === 'pdf' ? 'PDF' : 'DOC'}</Text>
              </View>
              <View style={styles.fileInfo}>
                <Text style={[styles.fileName, mine && styles.textMine]} numberOfLines={1}>
                  {message.attachment.name}
                </Text>
                <Text style={[styles.fileMeta, mine && styles.fileMetaMine]}>
                  {message.attachment.type.toUpperCase()} · {formatSize(message.attachment.sizeKb)}
                </Text>
              </View>
            </View>
          ) : null}
          {message.text ? (
            <Text style={[styles.messageText, mine ? styles.textMine : styles.textTheirs]}>
              {message.text}
            </Text>
          ) : null}
        </View>
        {lastInGroup ? (
          <View style={[styles.metaRow, mine && styles.metaRowMine]}>
            <Text style={styles.metaTime}>{formatTime(message.timestamp)}</Text>
            {mine ? (
              <Icon
                name="checkmark-done"
                size={15}
                color={seen ? colors.primary : colors.grayMedium}
                style={styles.ticks}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          hitSlop={10}
          accessibilityLabel="Go back"
        >
          <Icon name="chevron-back" size={26} color={colors.dark} />
        </TouchableOpacity>
        <Avatar name={name} color={recruiter?.color} size={40} online={recruiter?.isOnline} />
        <View style={styles.headerText}>
          <Text style={styles.headerName} numberOfLines={1}>
            {name}
          </Text>
          <Text
            style={[
              styles.headerStatus,
              isTyping && styles.statusTyping,
              !isTyping && recruiter?.isOnline && styles.statusOnline,
            ]}
            numberOfLines={1}
          >
            {statusLine}
          </Text>
        </View>
        <TouchableOpacity style={styles.headerAction} onPress={onCall} accessibilityLabel="Call recruiter">
          <Icon name="call-outline" size={21} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.headerAction} onPress={openMenu} accessibilityLabel="More options">
          <Icon name="ellipsis-vertical" size={20} color={colors.dark} />
        </TouchableOpacity>
      </View>

      {/* Job context */}
      {job ? (
        <TouchableOpacity
          style={styles.jobStrip}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('JobDetails', { jobId: job.id })}
        >
          <CompanyLogo company={job.company} color={job.companyColor} size={38} />
          <View style={styles.jobInfo}>
            <Text style={styles.jobTitle} numberOfLines={1}>
              {job.title}
            </Text>
            <Text style={styles.jobSalary} numberOfLines={1}>
              {formatSalary(job.salary)}
              <Text style={styles.jobLocation}> · {job.location}</Text>
            </Text>
          </View>
          {application ? (
            <View style={[styles.statusPill, { backgroundColor: STATUS_META[application.status].bg }]}>
              <Text style={[styles.statusPillText, { color: STATUS_META[application.status].color }]}>
                {STATUS_META[application.status].label}
              </Text>
            </View>
          ) : null}
          <Icon name="chevron-forward" size={18} color={colors.grayMedium} />
        </TouchableOpacity>
      ) : null}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          ref={listRef}
          style={styles.list}
          data={items}
          keyExtractor={(i) => i.key}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={scrollToEnd}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          ListHeaderComponent={
            <View style={styles.privacyNote}>
              <Icon name="lock-closed" size={12} color={colors.gray} />
              <Text style={styles.privacyText}>
                Chats are private. Your phone number is shared only when you choose to.
              </Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.introCard}>
              <Avatar name={name} color={recruiter?.color} size={64} />
              <Text style={styles.introName}>{name}</Text>
              <Text style={styles.introRole}>
                {recruiter?.role ?? 'Recruiter'} · {company}
              </Text>
              <Text style={styles.introText}>
                Say hello to start the conversation. Recruiters usually reply within a few hours.
              </Text>
            </View>
          }
          ListFooterComponent={isTyping ? <TypingIndicator /> : null}
        />

        <View
          style={[styles.composer, { paddingBottom: composerPadding }]}
        >
          {!text ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="always"
              contentContainerStyle={styles.quickReplies}
            >
              {QUICK_REPLIES.map((reply) => (
                <TouchableOpacity key={reply} style={styles.quickChip} onPress={() => send(reply)}>
                  <Text style={styles.quickChipText}>{reply}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : null}

          <View style={styles.inputRow}>
            <TouchableOpacity
              style={styles.attachButton}
              onPress={openAttachMenu}
              accessibilityLabel="Attach resume"
            >
              <Icon name="attach" size={24} color={colors.gray} />
            </TouchableOpacity>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder="Type a message…"
              placeholderTextColor={colors.grayMedium}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity
              style={[styles.sendButton, !text.trim() && styles.sendDisabled]}
              onPress={() => send(text)}
              disabled={!text.trim()}
              accessibilityLabel="Send message"
            >
              <Icon name="send" size={18} color={colors.white} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  missing: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: colors.white,
  },
  backButton: {
    padding: 4,
    marginRight: 4,
  },
  headerText: {
    flex: 1,
    marginLeft: 10,
    marginRight: 4,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
  },
  headerStatus: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 1,
  },
  statusOnline: {
    color: colors.success,
  },
  statusTyping: {
    color: colors.primary,
    fontStyle: 'italic',
  },
  headerAction: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  jobStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  jobInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  jobTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  jobSalary: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.success,
    marginTop: 2,
  },
  jobLocation: {
    fontWeight: '400',
    color: colors.gray,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginRight: 6,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 12,
  },
  list: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    maxWidth: '88%',
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.warningLight,
  },
  privacyText: {
    marginLeft: 6,
    fontSize: 11,
    lineHeight: 15,
    color: colors.darkSecondary,
    flexShrink: 1,
    textAlign: 'center',
  },
  dateWrap: {
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 4,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.gray,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  bubbleRow: {
    maxWidth: '80%',
  },
  rowMine: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  rowTheirs: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  groupStart: {
    marginTop: 10,
  },
  groupContinue: {
    marginTop: 3,
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
  },
  bubbleTheirs: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tailMine: {
    borderBottomRightRadius: 6,
  },
  tailTheirs: {
    borderBottomLeftRadius: 6,
  },
  bubbleAttachment: {
    padding: 6,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 21,
  },
  textMine: {
    color: colors.white,
  },
  textTheirs: {
    color: colors.dark,
  },
  attachment: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 13,
    minWidth: 220,
    marginBottom: 0,
  },
  attachmentMine: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  attachmentTheirs: {
    backgroundColor: colors.backgroundSecondary,
  },
  fileIcon: {
    width: 42,
    height: 46,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileExt: {
    fontSize: 8,
    fontWeight: '800',
    color: colors.error,
    marginTop: -2,
  },
  fileInfo: {
    flex: 1,
    marginLeft: 10,
    marginRight: 4,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.dark,
  },
  fileMeta: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 2,
  },
  fileMetaMine: {
    color: 'rgba(255,255,255,0.8)',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginHorizontal: 4,
  },
  metaRowMine: {
    justifyContent: 'flex-end',
  },
  metaTime: {
    fontSize: 11,
    color: colors.grayMedium,
  },
  ticks: {
    marginLeft: 4,
  },
  typingRow: {
    marginTop: 10,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 6,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.grayMedium,
    marginHorizontal: 2.5,
  },
  introCard: {
    alignItems: 'center',
    marginTop: 24,
    marginHorizontal: 12,
    padding: 24,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    ...shadow.card,
  },
  introName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.dark,
    marginTop: 12,
  },
  introRole: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 3,
  },
  introText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.darkSecondary,
    textAlign: 'center',
    marginTop: 12,
  },
  composer: {
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 8,
  },
  quickReplies: {
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    marginRight: 8,
  },
  quickChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
  },
  attachButton: {
    width: 40,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    borderRadius: 21,
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 15,
    color: colors.dark,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sendDisabled: {
    backgroundColor: colors.grayMedium,
  },
});

export default ChatDetailScreen;
