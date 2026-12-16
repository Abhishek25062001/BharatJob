import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LanguageSelectionScreen from '../screens/auth/LanguageSelectionScreen';
import OnboardingScreen from '../screens/auth/OnboardingScreen';
import SignInScreen from '../screens/auth/SignInScreen';
import OtpVerifyScreen from '../screens/auth/OtpVerifyScreen';
import ProfileSetupScreen from '../screens/auth/ProfileSetupScreen';
import { useAuthStore } from '../store/authStore';
import { AuthStackParamList } from './types';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export const AuthNavigator = () => {
  const language = useAuthStore((s) => s.language);
  const hasSeenOnboarding = useAuthStore((s) => s.hasSeenOnboarding);
  const pendingProfile = useAuthStore((s) => !!s.user && !s.isLoggedIn);

  // Returning users skip the steps they have already done.
  const initialRouteName: keyof AuthStackParamList = !language
    ? 'LanguageSelection'
    : !hasSeenOnboarding
    ? 'Onboarding'
    : pendingProfile
    ? 'ProfileSetup'
    : 'SignIn';

  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'white' } }}
    >
      <Stack.Screen name="LanguageSelection" component={LanguageSelectionScreen} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="OtpVerify" component={OtpVerifyScreen} />
      <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
    </Stack.Navigator>
  );
};
