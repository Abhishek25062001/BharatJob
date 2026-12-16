import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HomeScreen from '../screens/main/HomeScreen';
import SearchScreen from '../screens/main/SearchScreen';
import AppliedJobsScreen from '../screens/main/AppliedJobsScreen';
import MessagesScreen from '../screens/main/MessagesScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import { Icon } from '../components/Icon';
import { colors } from '../theme/colors';
import { useInboxStore, selectUnreadMessages } from '../store/inboxStore';
import { useJobsStore, upcomingInterviews } from '../store/jobsStore';
import { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_ICONS: Record<keyof MainTabParamList, [string, string]> = {
  Home: ['home', 'home-outline'],
  Search: ['search', 'search-outline'],
  Applied: ['document-text', 'document-text-outline'],
  Messages: ['chatbubbles', 'chatbubbles-outline'],
  Profile: ['person', 'person-outline'],
};

const renderTabIcon =
  (name: keyof MainTabParamList) =>
  ({ focused, color }: { focused: boolean; color: string }) => {
    const [active, inactive] = TAB_ICONS[name];
    return <Icon name={focused ? active : inactive} size={23} color={color} />;
  };

export const MainNavigator = () => {
  const insets = useSafeAreaInsets();
  const unreadMessages = useInboxStore(selectUnreadMessages);
  const pendingInterviews = useJobsStore(
    (s) => upcomingInterviews(s.interviews).filter((i) => i.status === 'pending').length,
  );

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: renderTabIcon(route.name),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.grayMedium,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarBadgeStyle: { backgroundColor: colors.error, fontSize: 10 },
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          height: 58 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Search" component={SearchScreen} options={{ tabBarLabel: 'Jobs' }} />
      <Tab.Screen
        name="Applied"
        component={AppliedJobsScreen}
        options={{ tabBarBadge: pendingInterviews || undefined }}
      />
      <Tab.Screen
        name="Messages"
        component={MessagesScreen}
        options={{ tabBarBadge: unreadMessages || undefined }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};
