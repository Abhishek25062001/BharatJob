import { NavigatorScreenParams } from '@react-navigation/native';
import { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { JobCategory } from '../types';

export type AuthStackParamList = {
  LanguageSelection: undefined;
  Onboarding: undefined;
  SignIn: undefined;
  OtpVerify: { phone: string };
  ProfileSetup: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  /** Optional query/category so other screens can open Search pre-filled */
  Search: { query?: string; category?: JobCategory } | undefined;
  Applied: undefined;
  Messages: undefined;
  Profile: undefined;
};

/**
 * Root stack. Tab roots live inside "Main"; every detail screen is a sibling
 * of "Main" so it can be opened from anywhere and covers the tab bar.
 */
export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList> | undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;

  JobDetails: { jobId: string };
  ApplyJob: { jobId: string };
  JobCategory: { category: JobCategory };
  SavedJobs: undefined;

  Notifications: undefined;
  NotificationDetail: { notificationId: string };

  AppliedJobDetail: { applicationId: string };
  InterviewSchedule: { interviewId?: string } | undefined;

  ChatDetail: { conversationId: string };

  ProfileView: undefined;
  ProfileEdit: undefined;
  ResumeBuilder: undefined;
  Settings: undefined;
  HelpSupport: undefined;
  TermsOfService: undefined;
  PrivacyPolicy: undefined;
};

/** Navigation prop usable from any screen (root + auth + tab routes). */
export type AppNavigation = NativeStackNavigationProp<
  RootStackParamList & AuthStackParamList & MainTabParamList
>;

export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;

export type AuthScreenProps<T extends keyof AuthStackParamList> = NativeStackScreenProps<
  AuthStackParamList,
  T
>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
