import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { Icon } from '../../components/Icon';
import { JobCard } from '../../components/JobCard';
import { EmptyState } from '../../components/EmptyState';
import { Button } from '../../components/Button';
import { colors, radius, shadow } from '../../theme/colors';
import { useAuthStore } from '../../store/authStore';
import { useJobsStore } from '../../store/jobsStore';
import { CATEGORIES, CITIES } from '../../data/jobs';
import {
  EMPTY_FILTERS,
  ExperienceFilter,
  JobFilters,
  SORT_LABELS,
  SortOption,
  countActiveFilters,
  matchScore,
  searchJobs,
} from '../../utils/jobSearch';
import { AppNavigation, MainTabParamList } from '../../navigation/types';
import { Job, JobCategory, JobType, Shift } from '../../types';

const SALARY_PRESETS: { label: string; value: number }[] = [
  { label: 'Any', value: 0 },
  { label: '₹10k+', value: 10 },
  { label: '₹15k+', value: 15 },
  { label: '₹20k+', value: 20 },
  { label: '₹30k+', value: 30 },
  { label: '₹50k+', value: 50 },
];
const JOB_TYPES: JobType[] = ['Full-time', 'Part-time', 'Contract', 'Remote'];
const SHIFTS: Shift[] = ['Day Shift', 'Night Shift', 'Rotational'];
const EXPERIENCE: { label: string; value: ExperienceFilter }[] = [
  { label: 'Any', value: 'any' },
  { label: 'Fresher', value: 'fresher' },
  { label: '1–3 years', value: '1-3' },
  { label: '3+ years', value: '3+' },
];
const SORTS: SortOption[] = ['relevant', 'newest', 'salary', 'distance'];
const SORT_ICONS: Record<SortOption, string> = {
  relevant: 'sparkles-outline',
  newest: 'time-outline',
  salary: 'cash-outline',
  distance: 'navigate-outline',
};
const POPULAR_SEARCHES = ['Delivery', 'Driver', 'Telecaller', 'Data entry', 'Security guard', 'Nurse'];

const toggleIn = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

interface ActiveChip {
  key: string;
  label: string;
  remove: () => void;
}

const SearchScreen = () => {
  const navigation = useNavigation<AppNavigation>();
  const route = useRoute<RouteProp<MainTabParamList, 'Search'>>();
  const insets = useSafeAreaInsets();

  const user = useAuthStore((s) => s.user);
  const jobs = useJobsStore((s) => s.jobs);
  const recentSearches = useJobsStore((s) => s.recentSearches);
  const addRecentSearch = useJobsStore((s) => s.addRecentSearch);
  const clearRecentSearches = useJobsStore((s) => s.clearRecentSearches);
  const savedCount = useJobsStore((s) => s.savedJobIds.length);

  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [filters, setFilters] = useState<JobFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortOption>('relevant');

  const [filterOpen, setFilterOpen] = useState(false);
  const [draft, setDraft] = useState<JobFilters>(EMPTY_FILTERS);
  const [sortOpen, setSortOpen] = useState(false);

  // Other screens can open this tab pre-filled ("Find" on Home, category links…)
  const params = route.params;
  useEffect(() => {
    if (!params) return;
    if (params.query !== undefined) setQuery(params.query);
    if (params.category) {
      const category = params.category;
      setFilters({ ...EMPTY_FILTERS, categories: [category] });
      if (params.query === undefined) setQuery('');
    }
  }, [params]);

  const results = useMemo(
    () => searchJobs(jobs, { query, location, filters, sort, user }),
    [jobs, query, location, filters, sort, user],
  );
  const draftCount = useMemo(
    () => searchJobs(jobs, { query, location, filters: draft, sort, user }).length,
    [jobs, query, location, draft, sort, user],
  );

  const activeCount = countActiveFilters(filters);
  const isIdle = !query.trim() && !location.trim() && activeCount === 0;
  const userCity = user?.city ? user.city.split(',')[0].trim() : '';

  const submitSearch = (text = query) => {
    const q = text.trim();
    if (q) addRecentSearch(q);
  };

  const applyRecent = (q: string) => {
    setQuery(q);
    addRecentSearch(q);
  };

  const openFilters = () => {
    setDraft(filters);
    setFilterOpen(true);
  };

  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    setQuery('');
    setLocation('');
  };

  const activeChips: ActiveChip[] = [
    ...filters.categories.map((c) => ({
      key: `cat-${c}`,
      label: c,
      remove: () => setFilters((f) => ({ ...f, categories: f.categories.filter((x) => x !== c) })),
    })),
    ...(filters.city
      ? [{ key: 'city', label: filters.city, remove: () => setFilters((f) => ({ ...f, city: null })) }]
      : []),
    ...(filters.minSalary
      ? [
          {
            key: 'salary',
            label: `₹${filters.minSalary}k+ / month`,
            remove: () => setFilters((f) => ({ ...f, minSalary: 0 })),
          },
        ]
      : []),
    ...filters.jobTypes.map((t) => ({
      key: `type-${t}`,
      label: t,
      remove: () => setFilters((f) => ({ ...f, jobTypes: f.jobTypes.filter((x) => x !== t) })),
    })),
    ...(filters.shift
      ? [{ key: 'shift', label: filters.shift, remove: () => setFilters((f) => ({ ...f, shift: null })) }]
      : []),
    ...(filters.experience !== 'any'
      ? [
          {
            key: 'exp',
            label: EXPERIENCE.find((e) => e.value === filters.experience)?.label ?? '',
            remove: () => setFilters((f) => ({ ...f, experience: 'any' as ExperienceFilter })),
          },
        ]
      : []),
    ...(filters.verifiedOnly
      ? [
          {
            key: 'verified',
            label: 'Verified only',
            remove: () => setFilters((f) => ({ ...f, verifiedOnly: false })),
          },
        ]
      : []),
  ];

  const openJob = (job: Job) => navigation.navigate('JobDetails', { jobId: job.id });

  const listHeader = (
    <View>
      {isIdle && (
        <View style={styles.suggestions}>
          {recentSearches.length > 0 ? (
            <>
              <View style={styles.suggestionsHeader}>
                <Text style={styles.suggestionsTitle}>Recent searches</Text>
                <TouchableOpacity onPress={clearRecentSearches} hitSlop={8}>
                  <Text style={styles.clearText}>Clear all</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.wrap}>
                {recentSearches.map((r) => (
                  <TouchableOpacity key={r} style={styles.recentChip} onPress={() => applyRecent(r)}>
                    <Icon name="time-outline" size={14} color={colors.gray} />
                    <Text style={styles.recentText}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : (
            <>
              <View style={styles.suggestionsHeader}>
                <Text style={styles.suggestionsTitle}>Popular searches</Text>
              </View>
              <View style={styles.wrap}>
                {POPULAR_SEARCHES.map((r) => (
                  <TouchableOpacity key={r} style={styles.recentChip} onPress={() => applyRecent(r)}>
                    <Icon name="trending-up" size={14} color={colors.primary} />
                    <Text style={styles.recentText}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </View>
      )}
      <View style={styles.resultsHeader}>
        <Text style={styles.resultsCount}>
          {results.length} job{results.length === 1 ? '' : 's'} found
        </Text>
        <Text style={styles.resultsHint}>
          {isIdle ? 'Showing all jobs, best matches first' : SORT_LABELS[sort]}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      {/* Top area */}
      <View style={styles.top}>
        <View style={styles.titleRow}>
          <Text style={styles.screenTitle}>Find jobs</Text>
          <TouchableOpacity
            style={styles.savedButton}
            onPress={() => navigation.navigate('SavedJobs')}
            accessibilityLabel="Saved jobs"
          >
            <Icon name="heart-outline" size={18} color={colors.error} />
            <Text style={styles.savedText}>Saved{savedCount ? ` · ${savedCount}` : ''}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchCard}>
          <View style={styles.inputRow}>
            <Icon name="search" size={19} color={colors.primary} />
            <TextInput
              style={styles.input}
              placeholder="Job title, skill or company"
              placeholderTextColor={colors.grayMedium}
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              onSubmitEditing={() => submitSearch()}
              autoCorrect={false}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear keyword">
                <Icon name="close-circle" size={18} color={colors.grayMedium} />
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.inputDivider} />
          <View style={styles.inputRow}>
            <Icon name="location-outline" size={19} color={colors.primary} />
            <TextInput
              style={styles.input}
              placeholder="City or locality"
              placeholderTextColor={colors.grayMedium}
              value={location}
              onChangeText={setLocation}
              returnKeyType="search"
              onSubmitEditing={() => submitSearch()}
              autoCorrect={false}
            />
            {location.length > 0 ? (
              <TouchableOpacity onPress={() => setLocation('')} hitSlop={8} accessibilityLabel="Clear location">
                <Icon name="close-circle" size={18} color={colors.grayMedium} />
              </TouchableOpacity>
            ) : userCity ? (
              <TouchableOpacity style={styles.nearMe} onPress={() => setLocation(userCity)} hitSlop={6}>
                <Icon name="navigate" size={12} color={colors.primary} />
                <Text style={styles.nearMeText}>{userCity}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={styles.toolbar}>
          <TouchableOpacity
            style={[styles.toolButton, activeCount > 0 && styles.toolButtonActive]}
            onPress={openFilters}
          >
            <Icon name="options-outline" size={17} color={activeCount > 0 ? colors.primary : colors.dark} />
            <Text style={[styles.toolText, activeCount > 0 && styles.toolTextActive]}>Filters</Text>
            {activeCount > 0 && (
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{activeCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={[styles.toolButton, styles.sortButton]} onPress={() => setSortOpen(true)}>
            <Icon name="swap-vertical" size={17} color={colors.dark} />
            <Text style={styles.toolText} numberOfLines={1}>
              {SORT_LABELS[sort]}
            </Text>
            <Icon name="chevron-down" size={14} color={colors.gray} />
          </TouchableOpacity>
        </View>

        {activeChips.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.activeChips}
            keyboardShouldPersistTaps="handled"
          >
            {activeChips.map((c) => (
              <TouchableOpacity key={c.key} style={styles.activeChip} onPress={c.remove}>
                <Text style={styles.activeChipText}>{c.label}</Text>
                <Icon name="close" size={14} color={colors.primary} />
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.clearChip} onPress={() => setFilters(EMPTY_FILTERS)}>
              <Text style={styles.clearText}>Clear all</Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </View>

      <FlatList
        data={results}
        keyExtractor={(j) => j.id}
        renderItem={({ item }) => (
          <JobCard job={item} onPress={openJob} matchPercent={matchScore(item, user)} />
        )}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title="No jobs match your search"
            message="Try a different keyword, another city, or fewer filters."
            actionLabel="Clear filters"
            onAction={clearAll}
          />
        }
        style={styles.results}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />

      {/* Filter sheet (native page sheet on iOS) */}
      <Modal
        visible={filterOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setFilterOpen(false)}
      >
        <View style={styles.sheetPage}>
          {Platform.OS === 'ios' && <View style={styles.grabber} />}
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetTitle}>Filters</Text>
              <Text style={styles.sheetSubtitle}>
                {countActiveFilters(draft) ? `${countActiveFilters(draft)} selected` : 'Narrow down your results'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setFilterOpen(false)}
              hitSlop={10}
              accessibilityLabel="Close filters"
            >
              <Icon name="close" size={22} color={colors.dark} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.flex} contentContainerStyle={styles.sheetContent}>
            <FilterSection title="Category">
              {CATEGORIES.map((c) => {
                const on = draft.categories.includes(c.name);
                return (
                  <OptionChip
                    key={c.name}
                    label={c.name}
                    icon={c.icon}
                    iconColor={c.color}
                    selected={on}
                    onPress={() =>
                      setDraft((d) => ({ ...d, categories: toggleIn<JobCategory>(d.categories, c.name) }))
                    }
                  />
                );
              })}
            </FilterSection>

            <FilterSection title="City">
              <OptionChip
                label="Any city"
                selected={!draft.city}
                onPress={() => setDraft((d) => ({ ...d, city: null }))}
              />
              {CITIES.map((c) => (
                <OptionChip
                  key={c}
                  label={c}
                  selected={draft.city === c}
                  onPress={() => setDraft((d) => ({ ...d, city: d.city === c ? null : c }))}
                />
              ))}
            </FilterSection>

            <FilterSection title="Minimum salary" hint="Per month">
              {SALARY_PRESETS.map((p) => (
                <OptionChip
                  key={p.value}
                  label={p.label}
                  selected={draft.minSalary === p.value}
                  onPress={() => setDraft((d) => ({ ...d, minSalary: p.value }))}
                />
              ))}
            </FilterSection>

            <FilterSection title="Job type">
              {JOB_TYPES.map((t) => (
                <OptionChip
                  key={t}
                  label={t}
                  selected={draft.jobTypes.includes(t)}
                  onPress={() => setDraft((d) => ({ ...d, jobTypes: toggleIn<JobType>(d.jobTypes, t) }))}
                />
              ))}
            </FilterSection>

            <FilterSection title="Shift">
              <OptionChip
                label="Any shift"
                selected={!draft.shift}
                onPress={() => setDraft((d) => ({ ...d, shift: null }))}
              />
              {SHIFTS.map((s) => (
                <OptionChip
                  key={s}
                  label={s}
                  icon={s === 'Night Shift' ? 'moon-outline' : s === 'Day Shift' ? 'sunny-outline' : 'repeat-outline'}
                  iconColor={colors.gray}
                  selected={draft.shift === s}
                  onPress={() => setDraft((d) => ({ ...d, shift: d.shift === s ? null : s }))}
                />
              ))}
            </FilterSection>

            <FilterSection title="Experience">
              {EXPERIENCE.map((e) => (
                <OptionChip
                  key={e.value}
                  label={e.label}
                  selected={draft.experience === e.value}
                  onPress={() => setDraft((d) => ({ ...d, experience: e.value }))}
                />
              ))}
            </FilterSection>

            <View style={styles.switchRow}>
              <View style={styles.switchIcon}>
                <Icon name="shield-checkmark" size={18} color={colors.primary} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.switchTitle}>Verified employers only</Text>
                <Text style={styles.switchHint}>Companies checked by the BharatJobs team</Text>
              </View>
              <Switch
                value={draft.verifiedOnly}
                onValueChange={(v) => setDraft((d) => ({ ...d, verifiedOnly: v }))}
                trackColor={{ true: colors.primary, false: colors.border }}
              />
            </View>
          </ScrollView>

          <View style={[styles.sheetFooter, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <Button
              title="Reset"
              variant="outline"
              onPress={() => setDraft(EMPTY_FILTERS)}
              style={styles.resetButton}
            />
            <Button
              title={draftCount === 0 ? 'No jobs match' : `Show ${draftCount} job${draftCount === 1 ? '' : 's'}`}
              onPress={() => {
                setFilters(draft);
                setFilterOpen(false);
              }}
              style={styles.flex}
            />
          </View>
        </View>
      </Modal>

      {/* Sort picker */}
      <Modal visible={sortOpen} animationType="fade" transparent onRequestClose={() => setSortOpen(false)}>
        <View style={styles.sheetRoot}>
          <Pressable style={styles.backdrop} onPress={() => setSortOpen(false)} />
          <View style={[styles.sortSheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <View style={styles.grabber} />
            <Text style={[styles.sheetTitle, styles.sortTitle]}>Sort jobs by</Text>
            {SORTS.map((option) => {
              const selected = option === sort;
              return (
                <TouchableOpacity
                  key={option}
                  style={styles.sortRow}
                  onPress={() => {
                    setSort(option);
                    setSortOpen(false);
                  }}
                >
                  <View style={[styles.sortIcon, selected && styles.sortIconActive]}>
                    <Icon name={SORT_ICONS[option]} size={18} color={selected ? colors.primary : colors.gray} />
                  </View>
                  <Text style={[styles.sortLabel, selected && styles.sortLabelActive]}>{SORT_LABELS[option]}</Text>
                  <Icon
                    name={selected ? 'radio-button-on' : 'radio-button-off'}
                    size={22}
                    color={selected ? colors.primary : colors.grayMedium}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// ---- Filter sheet pieces -------------------------------------------------

const FilterSection = ({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) => (
  <View style={styles.filterSection}>
    <View style={styles.filterSectionHeader}>
      <Text style={styles.filterSectionTitle}>{title}</Text>
      {hint ? <Text style={styles.filterHint}>{hint}</Text> : null}
    </View>
    <View style={styles.wrap}>{children}</View>
  </View>
);

const OptionChip = ({
  label,
  selected,
  onPress,
  icon,
  iconColor,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: string;
  iconColor?: string;
}) => (
  <TouchableOpacity
    style={[styles.option, selected && styles.optionSelected]}
    onPress={onPress}
    activeOpacity={0.8}
    accessibilityState={{ selected }}
  >
    {selected ? (
      <Icon name="checkmark" size={14} color={colors.primary} />
    ) : icon ? (
      <Icon name={icon} size={14} color={iconColor ?? colors.gray} />
    ) : null}
    <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // White behind the status bar so it blends into the white search header.
    backgroundColor: colors.white,
  },
  results: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  flex: {
    flex: 1,
  },
  top: {
    backgroundColor: colors.white,
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 12,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.dark,
    letterSpacing: -0.3,
  },
  savedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.errorLight,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  savedText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.error,
  },
  searchCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  inputDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 43,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.dark,
    paddingVertical: 0,
  },
  nearMe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  nearMeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  toolbar: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  toolButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.white,
  },
  toolButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  sortButton: {
    flexShrink: 1,
  },
  toolText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.dark,
    flexShrink: 1,
  },
  toolTextActive: {
    color: colors.primary,
  },
  countBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  countBadgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  activeChips: {
    gap: 8,
    paddingTop: 12,
    alignItems: 'center',
  },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 6,
  },
  activeChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  clearChip: {
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.error,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    flexGrow: 1,
  },
  suggestions: {
    paddingTop: 18,
  },
  suggestionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  suggestionsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  recentChip: {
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
  recentText: {
    fontSize: 13,
    color: colors.darkSecondary,
    fontWeight: '500',
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingTop: 18,
    paddingBottom: 12,
  },
  resultsCount: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.dark,
  },
  resultsHint: {
    fontSize: 12,
    color: colors.gray,
  },
  // Sheets
  sheetRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.45)',
  },
  sheetPage: {
    flex: 1,
    backgroundColor: colors.white,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.grayLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSubtitle: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 2,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginTop: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  sheetTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.dark,
  },
  sheetContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 8,
  },
  filterSection: {
    marginBottom: 22,
  },
  filterSectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 10,
  },
  filterSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  filterHint: {
    fontSize: 12,
    color: colors.gray,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.white,
  },
  optionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  optionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  optionTextSelected: {
    color: colors.primary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSecondary,
    marginBottom: 8,
  },
  switchIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  switchHint: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 2,
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  resetButton: {
    paddingHorizontal: 22,
  },
  sortSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 20,
  },
  sortTitle: {
    marginTop: 14,
    marginBottom: 6,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  sortIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.grayLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortIconActive: {
    backgroundColor: colors.primaryLight,
  },
  sortLabel: {
    flex: 1,
    fontSize: 15,
    color: colors.dark,
    fontWeight: '500',
  },
  sortLabelActive: {
    fontWeight: '700',
    color: colors.primary,
  },
});

export default SearchScreen;
