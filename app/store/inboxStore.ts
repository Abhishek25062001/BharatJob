import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ChatMessage, Conversation } from '../types';
import { buildSeedConversations } from '../data/seed';
import { getRecruiter } from '../data/jobs';
import { appStorage, newId } from './storage';
import { useNotificationsStore } from './notificationsStore';

// Canned recruiter replies so the demo chat feels alive.
const AUTO_REPLIES = [
  'Thanks for the update! I will share this with the hiring manager.',
  'Noted. Our team will get back to you within 24 hours.',
  'Sounds good. Please keep your documents ready.',
  'Great, see you then! Call me if you face any issue finding the location.',
  'Thank you. Do you have any other questions about the role?',
];

interface InboxState {
  conversations: Conversation[];
  /** Conversation where the recruiter is currently "typing" (not persisted) */
  typingConversationId: string | null;

  sendMessage: (conversationId: string, text: string, attachment?: ChatMessage['attachment']) => void;
  /** Adds a message from the recruiter (used by the demo simulations) */
  receiveMessage: (conversationId: string, text: string) => void;
  markConversationRead: (conversationId: string) => void;
  /** Returns the existing conversation with this recruiter, or creates one */
  getOrCreateConversation: (recruiterId: string, jobId?: string) => string;
  deleteConversation: (conversationId: string) => void;
  reset: () => void;
}

export const useInboxStore = create<InboxState>()(
  persist(
    (set, get) => ({
      conversations: buildSeedConversations(),
      typingConversationId: null,

      sendMessage: (conversationId, text, attachment) => {
        const trimmed = text.trim();
        if (!trimmed && !attachment) return;
        const msg: ChatMessage = {
          id: newId('m'),
          conversationId,
          senderId: 'me',
          text: trimmed,
          attachment,
          timestamp: new Date().toISOString(),
          read: true,
        };
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === conversationId ? { ...c, messages: [...c.messages, msg] } : c,
          ),
        }));

        // Simulate the recruiter typing and replying.
        setTimeout(() => set({ typingConversationId: conversationId }), 700);
        setTimeout(() => {
          const reply = attachment
            ? `Got your ${attachment.type === 'pdf' ? 'resume' : 'file'}, thank you! I’ll review it today.`
            : AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)];
          set({ typingConversationId: null });
          get().receiveMessage(conversationId, reply);
          // The user is looking at this chat, so mark it read straight away.
          get().markConversationRead(conversationId);
        }, 2400);
      },

      receiveMessage: (conversationId, text) => {
        const convo = get().conversations.find((c) => c.id === conversationId);
        if (!convo) return;
        const msg: ChatMessage = {
          id: newId('m'),
          conversationId,
          senderId: convo.recruiterId,
          text,
          timestamp: new Date().toISOString(),
          read: false,
        };
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === conversationId ? { ...c, messages: [...c.messages, msg] } : c,
          ),
        }));
      },

      markConversationRead: (conversationId) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === conversationId
              ? { ...c, messages: c.messages.map((m) => (m.read ? m : { ...m, read: true })) }
              : c,
          ),
        })),

      getOrCreateConversation: (recruiterId, jobId) => {
        const existing = get().conversations.find((c) => c.recruiterId === recruiterId);
        if (existing) return existing.id;
        const id = newId('c');
        set((s) => ({ conversations: [{ id, recruiterId, jobId, messages: [] }, ...s.conversations] }));
        return id;
      },

      deleteConversation: (conversationId) =>
        set((s) => ({ conversations: s.conversations.filter((c) => c.id !== conversationId) })),

      reset: () => set({ conversations: buildSeedConversations(), typingConversationId: null }),
    }),
    {
      name: 'bj-inbox',
      storage: appStorage,
      version: 1,
      partialize: (s) => ({ conversations: s.conversations }),
    },
  ),
);

// ---- Selectors / helpers -------------------------------------------------

export const lastMessage = (c: Conversation) => c.messages[c.messages.length - 1];

export const unreadInConversation = (c: Conversation) =>
  c.messages.filter((m) => !m.read && m.senderId !== 'me').length;

export const selectUnreadMessages = (s: InboxState) =>
  s.conversations.reduce((sum, c) => sum + unreadInConversation(c), 0);

/** Conversations sorted by latest activity, newest first. */
export const sortConversations = (list: Conversation[]) =>
  [...list].sort((a, b) => {
    const at = lastMessage(a)?.timestamp ?? '';
    const bt = lastMessage(b)?.timestamp ?? '';
    return bt.localeCompare(at);
  });

/** Recruiter sends a message and a push-style notification is added. */
export const simulateRecruiterMessage = (recruiterId: string, jobId: string | undefined, text: string) => {
  const inbox = useInboxStore.getState();
  const id = inbox.getOrCreateConversation(recruiterId, jobId);
  inbox.receiveMessage(id, text);
  const recruiter = getRecruiter(recruiterId);
  useNotificationsStore.getState().add({
    type: 'message',
    title: `New message from ${recruiter?.name ?? 'recruiter'}`,
    body: `“${text}”`,
    conversationId: id,
  });
};
