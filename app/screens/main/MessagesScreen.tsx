import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { Avatar } from '../../components/Avatar';
import { EmptyState } from '../../components/EmptyState';
import { Icon } from '../../components/Icon';
import { getJob, getRecruiter } from '../../data/jobs';
import { AppNavigation } from '../../navigation/types';
import {
  lastMessage,
  selectUnreadMessages,
  sortConversations,
  unreadInConversation,
  useInboxStore,
} from '../../store/inboxStore';
import { colors, radius } from '../../theme/colors';
import { Conversation } from '../../types';
import { chatTime } from '../../utils/format';

type Filter = 'all' | 'unread';

const recruiterFor = (c: Conversation) =>
  getRecruiter(c.recruiterId) ?? {
    id: c.recruiterId,
    name: 'Recruiter',
    role: 'Hiring team',
    company: 'BharatJobs Partner',
    color: colors.primary,
    isOnline: false,
  };

const previewText = (c: Conversation) => {
  const last = lastMessage(c);
  if (!last) return null;
  const prefix = last.senderId === 'me' ? 'You: ' : '';
  if (last.attachment) {
    const label = last.attachment.type === 'pdf' ? 'Resume' : last.attachment.name;
    return { prefix, text: last.text || label, attachment: true };
  }
  return { prefix, text: last.text, attachment: false };
};

const MessagesScreen = () => {
  const navigation = useNavigation<AppNavigation>();
  const conversations = useInboxStore((s) => s.conversations);
  const typingConversationId = useInboxStore((s) => s.typingConversationId);
  const unreadTotal = useInboxStore(selectUnreadMessages);
  const deleteConversation = useInboxStore((s) => s.deleteConversation);
  const markConversationRead = useInboxStore((s) => s.markConversationRead);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortConversations(conversations).filter((c) => {
      if (filter === 'unread' && unreadInConversation(c) === 0) return false;
      if (!q) return true;
      const r = recruiterFor(c);
      const job = c.jobId ? getJob(c.jobId) : undefined;
      return (
        r.name.toLowerCase().includes(q) ||
        r.company.toLowerCase().includes(q) ||
        (job?.title.toLowerCase().includes(q) ?? false) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q))
      );
    });
  }, [conversations, query, filter]);

  const markAllRead = () => {
    if (unreadTotal === 0) {
      Alert.alert('All caught up', 'You have no unread messages.');
      return;
    }
    conversations.forEach((c) => {
      if (unreadInConversation(c) > 0) markConversationRead(c.id);
    });
  };

  const confirmDelete = (c: Conversation) => {
    const r = recruiterFor(c);
    Alert.alert(
      'Delete chat?',
      `Your conversation with ${r.name} (${r.company}) will be removed from this device.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteConversation(c.id) },
      ],
    );
  };

  const renderItem = ({ item }: { item: Conversation }) => {
    const r = recruiterFor(item);
    const last = lastMessage(item);
    const unread = unreadInConversation(item);
    const preview = previewText(item);
    const isTyping = typingConversationId === item.id;
    const hasUnread = unread > 0;

    return (
      <TouchableOpacity
        style={styles.row}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('ChatDetail', { conversationId: item.id })}
        onLongPress={() => confirmDelete(item)}
        delayLongPress={350}
        accessibilityHint="Long press to delete this chat"
      >
        <Avatar name={r.name} color={r.color} size={52} online={r.isOnline} />
        <View style={styles.rowBody}>
          <View style={styles.rowTop}>
            <Text style={[styles.name, hasUnread && styles.nameUnread]} numberOfLines={1}>
              {r.name}
            </Text>
            {last ? (
              <Text style={[styles.time, hasUnread && styles.timeUnread]}>
                {chatTime(last.timestamp)}
              </Text>
            ) : null}
          </View>
          <Text style={styles.company} numberOfLines={1}>
            {r.company} · {r.role}
          </Text>
          <View style={styles.rowBottom}>
            {isTyping ? (
              <Text style={styles.typing} numberOfLines={1}>
                typing…
              </Text>
            ) : preview ? (
              <View style={styles.previewWrap}>
                {preview.prefix ? (
                  <Text style={styles.previewPrefix}>{preview.prefix}</Text>
                ) : null}
                {preview.attachment ? (
                  <Icon
                    name="document-attach"
                    size={14}
                    color={hasUnread ? colors.dark : colors.gray}
                    style={styles.previewIcon}
                  />
                ) : null}
                <Text
                  style={[styles.preview, hasUnread && styles.previewUnread]}
                  numberOfLines={1}
                >
                  {preview.text}
                </Text>
              </View>
            ) : (
              <Text style={styles.previewEmpty} numberOfLines={1}>
                Say hello to start the conversation
              </Text>
            )}
            {hasUnread ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
              </View>
            ) : last?.senderId === 'me' ? (
              <Icon name="checkmark-done" size={16} color={colors.primary} />
            ) : null}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const isSearching = query.trim().length > 0 || filter === 'unread';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Messages</Text>
          <Text style={styles.subtitle}>
            {unreadTotal > 0
              ? `${unreadTotal} unread message${unreadTotal > 1 ? 's' : ''}`
              : 'Chat directly with verified recruiters'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={markAllRead}
          accessibilityLabel="Mark all as read"
        >
          <Icon name="checkmark-done-outline" size={22} color={colors.dark} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchBox}>
        <Icon name="search-outline" size={18} color={colors.grayMedium} />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Search recruiters, companies, messages"
          placeholderTextColor={colors.grayMedium}
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="never"
        />
        {query ? (
          <TouchableOpacity onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
            <Icon name="close-circle" size={18} color={colors.grayMedium} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.filters}>
        {(['all', 'unread'] as Filter[]).map((f) => {
          const active = filter === f;
          return (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {f === 'all' ? 'All chats' : `Unread${unreadTotal ? ` (${unreadTotal})` : ''}`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={data}
        keyExtractor={(c) => c.id}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={data.length === 0 ? styles.emptyContainer : styles.listContent}
        ItemSeparatorComponent={Separator}
        ListFooterComponent={
          data.length > 0 ? (
            <View style={styles.safety}>
              <Icon name="shield-checkmark-outline" size={16} color={colors.success} />
              <Text style={styles.safetyText}>
                BharatJobs recruiters never ask for money. Long press a chat to delete it.
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          isSearching && conversations.length > 0 ? (
            <EmptyState
              icon="search-outline"
              title={filter === 'unread' && !query ? 'No unread messages' : 'No chats found'}
              message={
                filter === 'unread' && !query
                  ? 'You have read every message. Nice work!'
                  : 'Try a different recruiter name, company or keyword.'
              }
              actionLabel="Show all chats"
              onAction={() => {
                setQuery('');
                setFilter('all');
              }}
            />
          ) : (
            <EmptyState
              icon="chatbubbles-outline"
              title="No messages yet"
              message="When recruiters contact you about a job, your chats will appear here. Apply to jobs to get noticed."
              actionLabel="Browse jobs"
              onAction={() => navigation.navigate('Main', { screen: 'Search' })}
            />
          )
        }
      />
    </SafeAreaView>
  );
};

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.dark,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 2,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 15,
    color: colors.dark,
    paddingVertical: 0,
  },
  filters: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 6,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.backgroundSecondary,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gray,
  },
  filterTextActive: {
    color: colors.primary,
  },
  listContent: {
    paddingBottom: 24,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: colors.white,
  },
  rowBody: {
    flex: 1,
    marginLeft: 14,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.dark,
    marginRight: 8,
  },
  nameUnread: {
    fontWeight: '800',
  },
  time: {
    fontSize: 12,
    color: colors.grayMedium,
  },
  timeUnread: {
    color: colors.primary,
    fontWeight: '700',
  },
  company: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 2,
  },
  rowBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  previewWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  previewPrefix: {
    fontSize: 14,
    color: colors.gray,
    fontWeight: '600',
  },
  previewIcon: {
    marginRight: 3,
  },
  preview: {
    flex: 1,
    fontSize: 14,
    color: colors.gray,
  },
  previewUnread: {
    color: colors.dark,
    fontWeight: '600',
  },
  previewEmpty: {
    flex: 1,
    fontSize: 14,
    color: colors.grayMedium,
    fontStyle: 'italic',
    marginRight: 8,
  },
  typing: {
    flex: 1,
    fontSize: 14,
    color: colors.success,
    fontWeight: '600',
    fontStyle: 'italic',
    marginRight: 8,
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 86,
  },
  safety: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 16,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.successLight,
  },
  safetyText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 12,
    lineHeight: 17,
    color: colors.darkSecondary,
  },
});

export default MessagesScreen;
