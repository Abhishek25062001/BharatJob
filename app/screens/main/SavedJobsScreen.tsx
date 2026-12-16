import React, { useMemo } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { JobCard } from '../../components/JobCard';
import { EmptyState } from '../../components/EmptyState';
import { colors, radius } from '../../theme/colors';
import { useAuthStore } from '../../store/authStore';
import { findApplicationForJob, useJobsStore } from '../../store/jobsStore';
import { matchScore } from '../../utils/jobSearch';
import { RootScreenProps } from '../../navigation/types';
import { Job } from '../../types';

const SavedJobsScreen = ({ navigation }: RootScreenProps<'SavedJobs'>) => {
  const user = useAuthStore((s) => s.user);
  const jobs = useJobsStore((s) => s.jobs);
  const savedJobIds = useJobsStore((s) => s.savedJobIds);
  const applications = useJobsStore((s) => s.applications);
  const toggleSave = useJobsStore((s) => s.toggleSave);

  // Keep the order the jobs were saved in (most recent first)
  const saved = useMemo(
    () =>
      savedJobIds
        .map((id) => jobs.find((j) => j.id === id))
        .filter((j): j is Job => !!j),
    [savedJobIds, jobs],
  );
  const notApplied = saved.filter((j) => !findApplicationForJob(applications, j.id)).length;

  const openJob = (job: Job) => navigation.navigate('JobDetails', { jobId: job.id });
  const browse = () => navigation.navigate('Main', { screen: 'Search', params: {} });

  const confirmClear = () =>
    Alert.alert('Remove all saved jobs?', `${saved.length} job${saved.length === 1 ? '' : 's'} will be removed from your list.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove all',
        style: 'destructive',
        onPress: () => saved.forEach((j) => toggleSave(j.id)),
      },
    ]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header
        title="Saved jobs"
        subtitle={saved.length ? `${saved.length} job${saved.length === 1 ? '' : 's'}` : undefined}
        showBackButton
        onBackPress={() => navigation.goBack()}
        rightActions={saved.length ? [{ icon: 'trash-outline', onPress: confirmClear }] : []}
      />
      <FlatList
        data={saved}
        keyExtractor={(j) => j.id}
        renderItem={({ item }) => <JobCard job={item} onPress={openJob} matchPercent={matchScore(item, user)} />}
        ListHeaderComponent={
          saved.length ? (
            <View style={styles.banner}>
              <Icon name="bookmark-outline" size={18} color={colors.primary} />
              <Text style={styles.bannerText}>
                {notApplied > 0
                  ? `You haven't applied to ${notApplied} of these yet. Good jobs fill fast!`
                  : "You've applied to all your saved jobs. Nice work!"}
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            icon="heart-outline"
            title="No saved jobs yet"
            message="Tap the heart on any job to save it here and apply later."
            actionLabel="Browse jobs"
            onAction={browse}
          />
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  list: {
    padding: 20,
    flexGrow: 1,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 14,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    color: colors.darkSecondary,
    lineHeight: 18,
  },
});

export default SavedJobsScreen;
