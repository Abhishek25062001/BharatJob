import React, { useEffect, useState } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/colors';
import { AuthNavigator } from './AuthNavigator';
import { MainNavigator } from './MainNavigator';
import { RootStackParamList } from './types';
import SplashScreen from '../screens/auth/SplashScreen';

import JobDetailsScreen from '../screens/jobs/JobDetailsScreen';
import ApplyJobScreen from '../screens/jobs/ApplyJobScreen';
import JobCategoryScreen from '../screens/main/JobCategoryScreen';
import SavedJobsScreen from '../screens/main/SavedJobsScreen';
import NotificationsScreen from '../screens/main/NotificationsScreen';
import NotificationDetailScreen from '../screens/main/NotificationDetailScreen';
import AppliedJobDetailScreen from '../screens/main/AppliedJobDetailScreen';
import InterviewScheduleScreen from '../screens/main/InterviewScheduleScreen';
import ChatDetailScreen from '../screens/main/ChatDetailScreen';
import ProfileViewScreen from '../screens/main/ProfileViewScreen';
import ProfileEditScreen from '../screens/main/ProfileEditScreen';
import ResumeBuilderScreen from '../screens/main/ResumeBuilderScreen';
import SettingsScreen from '../screens/main/SettingsScreen';
import HelpSupportScreen from '../screens/main/HelpSupportScreen';
import TermsOfServiceScreen from '../screens/main/TermsOfServiceScreen';
import PrivacyPolicyScreen from '../screens/main/PrivacyPolicyScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.white },
};

const SPLASH_MIN_MS = 1600;

export const RootNavigator = () => {
  const hydrated = useAuthStore((s) => s.hydrated);
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const [minSplashDone, setMinSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinSplashDone(true), SPLASH_MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!hydrated || !minSplashDone) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.white },
        }}
      >
        {!isLoggedIn ? (
          <Stack.Screen name="Auth" component={AuthNavigator} options={{ animation: 'fade' }} />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainNavigator} options={{ animation: 'fade' }} />
            <Stack.Screen name="JobDetails" component={JobDetailsScreen} />
            <Stack.Screen
              name="ApplyJob"
              component={ApplyJobScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen name="JobCategory" component={JobCategoryScreen} />
            <Stack.Screen name="SavedJobs" component={SavedJobsScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="NotificationDetail" component={NotificationDetailScreen} />
            <Stack.Screen name="AppliedJobDetail" component={AppliedJobDetailScreen} />
            <Stack.Screen name="InterviewSchedule" component={InterviewScheduleScreen} />
            <Stack.Screen name="ChatDetail" component={ChatDetailScreen} />
            <Stack.Screen name="ProfileView" component={ProfileViewScreen} />
            <Stack.Screen name="ProfileEdit" component={ProfileEditScreen} />
            <Stack.Screen name="ResumeBuilder" component={ResumeBuilderScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
          </>
        )}
        {/* Legal pages are reachable both before and after sign-in */}
        <Stack.Screen name="TermsOfService" component={TermsOfServiceScreen} />
        <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
