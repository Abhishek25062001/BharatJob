import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { JobCard } from '../../components/JobCard';
import { EmptyState } from '../../components/EmptyState';
import { colors, radius } from '../../theme/colors';
import { useAuthStore } from '../../store/authStore';
import { useJobsStore } from '../../store/jobsStore';
import { CATEGORIES, getCategory } from '../../data/jobs';
import { EMPTY_FILTERS, SortOption, matchScore, searchJobs } from '../../utils/jobSearch';
import { RootScreenProps } from '../../navigation/types';
import { Job } from '../../types';

const SORT_CHIPS: { value: SortOption; label: string; icon: string }[] = [
  { value: 'relevant', label: 'Best match', icon: 'sparkles-outline' },
  { value: 'newest', label: 'Newest', icon: 'time-outline' },
  { value: 'salary', label: 'Salary', icon: 'cash-outline' },
  { value: 'distance', label: 'Nearest', icon: 'navigate-outline' },
];

const JobCategoryScreen = ({ route, navigation }: RootScreenProps<'JobCategory'>) => {
  const { category } = route.params;
  const meta = getCategory(category) ?? { name: category, icon: 'briefcase', color: colors.primary };

  const user = useAuthStore((s) => s.user);
  const jobs = useJobsStore((s) => s.jobs);
  const [sort, setSort] = useState<SortOption>('relevant');

  const results = useMemo(
    () => searchJobs(jobs, { filters: { ...EMPTY_FILTERS, categories: [category] }, sort, user }),
    [jobs, category, sort, user],
  );

  const stats = useMemo(() => {
    if (!results.length) return null;
    const minSalary = Math.min(...results.map((j) => j.salary.min));
    const maxSalary = Math.max(...results.map((j) => j.salary.max));
    const openings = results.reduce((sum, j) => sum + j.openings, 0);
    const freshers = results.filter((j) => j.minExperience === 0).length;
    return { minSalary, maxSalary, openings, freshers };
  }, [results]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    jobs.forEach((j) => {
      c[j.category] = (c[j.category] ?? 0) + 1;
    });
    return c;
  }, [jobs]);

  const openJob = (job: Job) => navigation.navigate('JobDetails', { jobId: job.id });

  const header = (
    <View>
      {/* Category hero */}
      <View style={styles.hero}>
        <View style={[styles.heroIcon, { backgroundColor: meta.color + '1A' }]}>
          <Icon name={meta.icon} size={30} color={meta.color} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.heroTitle}>{category} jobs</Text>
          <Text style={styles.heroSubtitle}>
            {results.length} open job{results.length === 1 ? '' : 's'}
            {stats ? ` · ${stats.openings} openings` : ''}
          </Text>
        </View>
      </View>

      {stats && (
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              ₹{stats.minSalary}k–{stats.maxSalary}k
            </Text>
            <Text style={styles.statLabel}>Salary / month</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{stats.openings}</Text>
            <Text style={styles.statLabel}>Openings</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{stats.freshers}</Text>
            <Text style={styles.statLabel}>For freshers</Text>
          </View>
        </View>
      )}

      {/* Switch category */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryStrip}
      >
        {CATEGORIES.map((c) => {
          const active = c.name === category;
          return (
            <TouchableOpacity
              key={c.name}
              style={[styles.categoryChip, active && { backgroundColor: c.color, borderColor: c.color }]}
              onPress={() => {
                if (!active) {
                  navigation.setParams({ category: c.name });
                  setSort('relevant');
                }
              }}
              activeOpacity={0.8}
            >
              <Icon name={c.icon} size={14} color={active ? colors.white : c.color} />
              <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>
                {c.name}
              </Text>
              <Text style={[styles.categoryCount, active && styles.categoryChipTextActive]}>
                {counts[c.name] ?? 0}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Sort */}
      {results.length > 0 && (
        <View style={styles.sortRow}>
          {SORT_CHIPS.map((s) => {
            const active = s.value === sort;
            return (
              <TouchableOpacity
                key={s.value}
                style={[styles.sortChip, active && styles.sortChipActive]}
                onPress={() => setSort(s.value)}
              >
                <Icon name={s.icon} size={13} color={active ? colors.primary : colors.gray} />
                <Text style={[styles.sortText, active && styles.sortTextActive]}>{s.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header
        title="Jobs by category"
        showBackButton
        onBackPress={() => navigation.goBack()}
        rightActions={[
          {
            icon: 'search-outline',
            onPress: () => navigation.navigate('Main', { screen: 'Search', params: { category } }),
          },
        ]}
      />
      <FlatList
        data={results}
        keyExtractor={(j) => j.id}
        renderItem={({ item }) => (
          <View style={styles.cardWrap}>
            <JobCard job={item} onPress={openJob} matchPercent={matchScore(item, user)} />
          </View>
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            icon={meta.icon}
            title={`No ${category} jobs right now`}
            message="New jobs are added every day. Try another category or browse all jobs."
            actionLabel="Browse all jobs"
            onAction={() => navigation.navigate('Main', { screen: 'Search', params: {} })}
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
  flex: {
    flex: 1,
  },
  list: {
    paddingBottom: 24,
    flexGrow: 1,
  },
  cardWrap: {
    paddingHorizontal: 20,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: 20,
    marginTop: 16,
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.dark,
    letterSpacing: -0.2,
  },
  heroSubtitle: {
    fontSize: 14,
    color: colors.gray,
    marginTop: 3,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 16,
    paddingVertical: 14,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.dark,
  },
  statLabel: {
    fontSize: 11,
    color: colors.gray,
    marginTop: 3,
    fontWeight: '500',
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: colors.border,
  },
  categoryStrip: {
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  categoryChipTextActive: {
    color: colors.white,
  },
  categoryCount: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.grayMedium,
  },
  sortRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
  },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.grayLight,
  },
  sortChipActive: {
    backgroundColor: colors.primaryLight,
  },
  sortText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray,
  },
  sortTextActive: {
    color: colors.primary,
  },
});

export default JobCategoryScreen;
