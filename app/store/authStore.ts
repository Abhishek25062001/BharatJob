import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { LanguageCode, User } from '../types';
import { DEMO_OTP, buildDemoUser } from '../data/seed';
import { appStorage } from './storage';
import { useJobsStore } from './jobsStore';
import { useInboxStore } from './inboxStore';
import { useNotificationsStore } from './notificationsStore';

export interface Preferences {
  pushNotifications: boolean;
  jobAlerts: boolean;
  whatsappUpdates: boolean;
  interviewReminders: boolean;
  profileVisibleToRecruiters: boolean;
  showSalaryExpectation: boolean;
}

const DEFAULT_PREFERENCES: Preferences = {
  pushNotifications: true,
  jobAlerts: true,
  whatsappUpdates: true,
  interviewReminders: true,
  profileVisibleToRecruiters: true,
  showSalaryExpectation: false,
};

interface AuthState {
  /** True once AsyncStorage has been read on app start */
  hydrated: boolean;
  language: LanguageCode | null;
  hasSeenOnboarding: boolean;
  /** Phone number waiting for OTP verification ("98765 43210") */
  pendingPhone: string | null;
  user: User | null;
  isLoggedIn: boolean;
  token: string | null;
  preferences: Preferences;

  setLanguage: (code: LanguageCode) => void;
  completeOnboarding: () => void;
  /** Simulates sending an OTP. The demo code is always 1234. */
  requestOtp: (phone: string) => Promise<void>;
  /** Checks the code; on success creates the (not yet logged-in) user. */
  verifyOtp: (code: string) => Promise<boolean>;
  /** Google / email demo sign-in: logs straight in with the demo profile. */
  quickLogin: () => Promise<void>;
  /** Saves the profile from Profile Setup and enters the app. */
  completeProfile: (updates: Partial<User>) => void;
  updateUser: (updates: Partial<User>) => void;
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  logout: () => void;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const computeProfileStrength = (u: User): number => {
  let score = 20; // name + phone
  if (u.city) score += 10;
  if (u.email) score += 5;
  if (u.skills.length >= 3) score += 15;
  else if (u.skills.length > 0) score += 8;
  if (u.education) score += 10;
  if (u.experience > 0) score += 10;
  if (u.preferredRole) score += 5;
  if (u.about && u.about.length > 30) score += 10;
  if (u.resume) score += 10;
  if (u.verificationStatus === 'verified') score += 5;
  return Math.min(100, score);
};

const withStrength = (u: User): User => ({ ...u, profileStrength: computeProfileStrength(u) });

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      language: null,
      hasSeenOnboarding: false,
      pendingPhone: null,
      user: null,
      isLoggedIn: false,
      token: null,
      preferences: DEFAULT_PREFERENCES,

      setLanguage: (code) => set({ language: code }),
      completeOnboarding: () => set({ hasSeenOnboarding: true }),

      requestOtp: async (phone) => {
        await wait(900);
        set({ pendingPhone: phone });
      },

      verifyOtp: async (code) => {
        await wait(800);
        if (code !== DEMO_OTP) return false;
        const phone = get().pendingPhone ?? '';
        set({ user: withStrength(buildDemoUser(`+91 ${phone}`)), token: 'demo-token' });
        return true;
      },

      quickLogin: async () => {
        await wait(900);
        set({
          user: withStrength(buildDemoUser('+91 98765 43210')),
          token: 'demo-token',
          isLoggedIn: true,
        });
      },

      completeProfile: (updates) => {
        const base = get().user ?? buildDemoUser(`+91 ${get().pendingPhone ?? ''}`);
        set({ user: withStrength({ ...base, ...updates }), isLoggedIn: true, pendingPhone: null });
      },

      updateUser: (updates) =>
        set((s) => ({ user: s.user ? withStrength({ ...s.user, ...updates }) : null })),

      setPreference: (key, value) =>
        set((s) => ({ preferences: { ...s.preferences, [key]: value } })),

      logout: () => {
        set({ user: null, isLoggedIn: false, token: null, pendingPhone: null });
        // Fresh demo data for the next person who signs in.
        useJobsStore.getState().reset();
        useInboxStore.getState().reset();
        useNotificationsStore.getState().reset();
      },
    }),
    {
      name: 'bj-auth',
      storage: appStorage,
      version: 1,
      partialize: (s) => ({
        language: s.language,
        hasSeenOnboarding: s.hasSeenOnboarding,
        user: s.user,
        isLoggedIn: s.isLoggedIn,
        token: s.token,
        preferences: s.preferences,
      }),
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ hydrated: true });
      },
    },
  ),
);
