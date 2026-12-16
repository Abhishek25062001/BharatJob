import React, { useMemo } from 'react';
import {
  Alert,
  FlatList,
  Linking,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { Avatar, CompanyLogo } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { JobCard } from '../../components/JobCard';
import { EmptyState } from '../../components/EmptyState';
import { colors, radius, shadow } from '../../theme/colors';
import { useAuthStore } from '../../store/authStore';
import { findApplicationForJob, useJobsStore } from '../../store/jobsStore';
import { useInboxStore } from '../../store/inboxStore';
import { getRecruiter } from '../../data/jobs';
import { matchScore } from '../../utils/jobSearch';
import { STATUS_META, formatSalary, rupees, timeAgo } from '../../utils/format';
import { RootScreenProps } from '../../navigation/types';
import { Job } from '../../types';

/** Picks a sensible icon for a free-text benefit such as "Fuel allowance ₹3,000". */
const benefitIcon = (benefit: string) => {
  const b = benefit.toLowerCase();
  if (/fuel|cng/.test(b)) return 'speedometer-outline';
  if (/meal|food|dinner|lunch/.test(b)) return 'restaurant-outline';
  if (/cab|bus|transport|travel/.test(b)) return 'bus-outline';
  if (/insurance|health|medical|cover/.test(b)) return 'medkit-outline';
  if (/payout|payment|bonus|incentive|commission|esop|overtime|pay\b|service charge/.test(b)) return 'cash-outline';
  if (/\bpf\b|esi/.test(b)) return 'wallet-outline';
  if (/hostel|accommodation/.test(b)) return 'bed-outline';
  if (/discount/.test(b)) return 'pricetag-outline';
  if (/learning|training|promotion/.test(b)) return 'school-outline';
  if (/laptop/.test(b)) return 'laptop-outline';
  if (/uniform/.test(b)) return 'shirt-outline';
  if (/home|remote|hybrid/.test(b)) return 'home-outline';
  if (/tool/.test(b)) return 'construct-outline';
  if (/recharge|mobile/.test(b)) return 'phone-portrait-outline';
  if (/wellness/.test(b)) return 'fitness-outline';
  if (/leave|off|week|hours|slots|flexible/.test(b)) return 'calendar-outline';
  return 'gift-outline';
};

const matchLabel = (score: number) => {
  if (score >= 75) return { label: 'Great match', color: colors.success, bg: colors.successLight };
  if (score >= 55) return { label: 'Good match', color: colors.primary, bg: colors.primaryLight };
  return { label: 'Partial match', color: colors.warning, bg: colors.warningLight };
};

const JobDetailsScreen = ({ route, navigation }: RootScreenProps<'JobDetails'>) => {
  const { jobId } = route.params;
  const insets = useSafeAreaInsets();

  const job = useJobsStore((s) => s.jobs.find((j) => j.id === jobId));
  const jobs = useJobsStore((s) => s.jobs);
  const isSaved = useJobsStore((s) => s.savedJobIds.includes(jobId));
  const toggleSave = useJobsStore((s) => s.toggleSave);
  const application = useJobsStore((s) => findApplicationForJob(s.applications, jobId));
  const user = useAuthStore((s) => s.user);
  const getOrCreateConversation = useInboxStore((s) => s.getOrCreateConversation);

  const similar = useMemo(
    () => (job ? jobs.filter((j) => j.category === job.category && j.id !== job.id).slice(0, 6) : []),
    [jobs, job],
  );

  if (!job) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <Header title="Job details" showBackButton onBackPress={() => navigation.goBack()} />
        <EmptyState
          icon="briefcase-outline"
          title="This job is no longer available"
          message="It may have been filled or removed by the employer."
          actionLabel="Browse jobs"
          onAction={() => navigation.navigate('Main', { screen: 'Search', params: {} })}
        />
      </SafeAreaView>
    );
  }

  const recruiter = getRecruiter(job.recruiterId);
  const score = matchScore(job, user);
  const match = matchLabel(score);
  const userSkills = (user?.skills ?? []).map((s) => s.toLowerCase());
  const haveSkills = job.skills.filter((s) => userSkills.includes(s.toLowerCase()));
  const missingSkills = job.skills.filter((s) => !userSkills.includes(s.toLowerCase()));
  const userExperience = user?.experience ?? 0;
  const expOk = userExperience >= job.minExperience;
  const userCity = user?.city?.toLowerCase() ?? '';
  const cityOk = job.city === 'Remote' || userCity.includes(job.city.toLowerCase());

  const facts: { icon: string; label: string; value: string }[] = [
    { icon: 'briefcase-outline', label: 'Experience', value: job.experienceLevel },
    { icon: 'layers-outline', label: 'Job type', value: job.jobType },
    {
      icon: job.shift === 'Night Shift' ? 'moon-outline' : job.shift === 'Rotational' ? 'repeat-outline' : 'sunny-outline',
      label: 'Shift',
      value: job.shift ?? 'Flexible',
    },
    { icon: 'school-outline', label: 'Education', value: job.education },
    { icon: 'people-outline', label: 'Openings', value: `${job.openings} opening${job.openings === 1 ? '' : 's'}` },
    { icon: 'person-outline', label: 'Applicants', value: `${job.applicants} applied` },
    { icon: 'calendar-outline', label: 'Posted', value: timeAgo(job.postedAt) },
    { icon: 'language-outline', label: 'Languages', value: job.languages.join(', ') },
  ];

  const openChat = () => {
    const conversationId = getOrCreateConversation(job.recruiterId, job.id);
    navigation.navigate('ChatDetail', { conversationId });
  };

  const shareJob = async () => {
    try {
      await Share.share({
        title: `${job.title} at ${job.company}`,
        message:
          `${job.title} at ${job.company}\n` +
          `${formatSalary(job.salary)} · ${job.jobType}\n` +
          `Location: ${job.location}\n\n` +
          'Found on BharatJobs. Apply for free in the app.',
      });
    } catch {
      Alert.alert('Could not share', 'Please try again in a moment.');
    }
  };

  const openMaps = async () => {
    const q = encodeURIComponent(job.location);
    const url = Platform.OS === 'ios' ? `https://maps.apple.com/?q=${q}` : `geo:0,0?q=${q}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Maps not available', job.location);
    }
  };

  const reportJob = () => {
    const thanks = () =>
      Alert.alert(
        'Thanks for reporting',
        'Our trust & safety team will review this job within 24 hours. We will never ask you for money.',
      );
    Alert.alert('Report this job', 'What is wrong with this job?', [
      { text: 'Asking for money / fees', onPress: thanks },
      { text: 'Fake job or company', onPress: thanks },
      { text: 'Wrong salary or details', onPress: thanks },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const status = application ? STATUS_META[application.status] : null;
  const statusText = application
    ? application.status === 'submitted'
      ? 'Applied · Awaiting review'
      : `Applied · ${STATUS_META[application.status].label}`
    : '';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header
        title="Job details"
        showBackButton
        onBackPress={() => navigation.goBack()}
        rightActions={[
          {
            icon: isSaved ? 'heart' : 'heart-outline',
            color: isSaved ? colors.error : colors.dark,
            onPress: () => toggleSave(job.id),
          },
          { icon: 'share-social-outline', onPress: shareJob },
        ]}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={[styles.card, styles.hero]}>
          <View style={styles.heroTop}>
            <CompanyLogo company={job.company} color={job.companyColor} size={60} />
            {job.isUrgent && (
              <View style={styles.urgent}>
                <Icon name="flash" size={12} color={colors.accent} />
                <Text style={styles.urgentText}>Urgent hiring</Text>
              </View>
            )}
          </View>
          <Text style={styles.title}>{job.title}</Text>
          <View style={styles.companyRow}>
            <Text style={styles.company}>{job.company}</Text>
            {job.isVerified && (
              <View style={styles.verified}>
                <Icon name="checkmark-circle" size={14} color={colors.primary} />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            )}
          </View>
          <View style={styles.locationRow}>
            <Icon name="location-outline" size={15} color={colors.gray} />
            <Text style={styles.locationText}>
              {job.location}
              {job.distance !== undefined ? ` · ${job.distance} km away` : ''}
            </Text>
          </View>

          <View style={styles.salaryBox}>
            <View style={styles.flex}>
              <Text style={styles.salary}>{formatSalary(job.salary, '')}</Text>
              <Text style={styles.salarySub}>
                {rupees(job.salary.min)} – {rupees(job.salary.max)} per month
              </Text>
            </View>
            <View style={styles.salaryIcon}>
              <Icon name="cash-outline" size={22} color={colors.success} />
            </View>
          </View>

          <View style={styles.heroMeta}>
            <View style={styles.heroMetaItem}>
              <Icon name="time-outline" size={13} color={colors.gray} />
              <Text style={styles.heroMetaText}>Posted {timeAgo(job.postedAt).toLowerCase()}</Text>
            </View>
            <View style={styles.heroMetaItem}>
              <Icon name="people-outline" size={13} color={colors.gray} />
              <Text style={styles.heroMetaText}>
                {job.applicants} applicants · {job.openings} opening{job.openings === 1 ? '' : 's'}
              </Text>
            </View>
          </View>
        </View>

        {/* Safety note for unverified employers */}
        {!job.isVerified && (
          <View style={styles.caution}>
            <Icon name="warning-outline" size={20} color={colors.warning} />
            <View style={styles.flex}>
              <Text style={styles.cautionTitle}>Employer not verified yet</Text>
              <Text style={styles.cautionText}>
                Never pay any fee to get a job. If anyone asks you for money, report this job.
              </Text>
              <TouchableOpacity onPress={reportJob} hitSlop={6}>
                <Text style={styles.cautionLink}>Report job</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Key facts */}
        <View style={[styles.card, styles.factsCard]}>
          {facts.map((f) => (
            <View key={f.label} style={styles.fact}>
              <View style={styles.factIcon}>
                <Icon name={f.icon} size={17} color={colors.primary} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.factLabel}>{f.label}</Text>
                <Text style={styles.factValue} numberOfLines={2}>
                  {f.value}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Match */}
        <View style={styles.card}>
          <View style={styles.matchHeader}>
            <View style={[styles.matchRing, { borderColor: match.color }]}>
              <Text style={[styles.matchPercent, { color: match.color }]}>{score}%</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Your profile match</Text>
              <View style={[styles.matchPill, { backgroundColor: match.bg }]}>
                <Icon name="sparkles" size={12} color={match.color} />
                <Text style={[styles.matchPillText, { color: match.color }]}>{match.label}</Text>
              </View>
            </View>
          </View>

          <MatchRow
            ok={haveSkills.length > 0}
            title={`You have ${haveSkills.length} of ${job.skills.length} key skills`}
          />
          <MatchRow
            ok={expOk}
            title={
              job.minExperience === 0
                ? 'Freshers welcome'
                : `Needs ${job.minExperience}+ yrs · you have ${userExperience} yrs`
            }
          />
          <MatchRow
            ok={cityOk}
            title={job.city === 'Remote' ? 'Work from anywhere' : cityOk ? `Job is in your city (${job.city})` : `Job is in ${job.city}`}
          />

          <View style={styles.skillWrap}>
            {haveSkills.map((s) => (
              <View key={s} style={[styles.skill, styles.skillHave]}>
                <Icon name="checkmark" size={13} color={colors.success} />
                <Text style={[styles.skillText, { color: colors.success }]}>{s}</Text>
              </View>
            ))}
            {missingSkills.map((s) => (
              <View key={s} style={[styles.skill, styles.skillMissing]}>
                <Icon name="add" size={13} color={colors.gray} />
                <Text style={styles.skillText}>{s}</Text>
              </View>
            ))}
          </View>
          {missingSkills.length > 0 && (
            <TouchableOpacity style={styles.inlineLink} onPress={() => navigation.navigate('ProfileEdit')}>
              <Text style={styles.inlineLinkText}>Add missing skills to your profile</Text>
              <Icon name="chevron-forward" size={14} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Description */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>About the job</Text>
          <Text style={styles.body}>{job.description}</Text>
        </View>

        {/* Requirements */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Requirements</Text>
          {job.requirements.map((r) => (
            <View key={r} style={styles.listRow}>
              <Icon name="checkmark-circle" size={18} color={colors.success} />
              <Text style={styles.listText}>{r}</Text>
            </View>
          ))}
        </View>

        {/* Benefits */}
        {job.benefits.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Benefits & perks</Text>
            {job.benefits.map((b) => (
              <View key={b} style={styles.benefitRow}>
                <View style={styles.benefitIcon}>
                  <Icon name={benefitIcon(b)} size={17} color={colors.accent} />
                </View>
                <Text style={styles.listText}>{b}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Skills */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Skills</Text>
          <View style={styles.skillWrap}>
            {job.skills.map((s) => (
              <View key={s} style={styles.tag}>
                <Text style={styles.tagText}>{s}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Location */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Job location</Text>
          <View style={styles.locationCard}>
            <View style={styles.mapPin}>
              <Icon name={job.city === 'Remote' ? 'home' : 'location'} size={22} color={colors.primary} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.locationTitle}>{job.location}</Text>
              <Text style={styles.locationSub}>
                {job.city === 'Remote'
                  ? 'Remote job · work from home'
                  : job.distance !== undefined
                  ? `${job.distance} km from you`
                  : job.city}
              </Text>
            </View>
          </View>
          {job.city !== 'Remote' && (
            <Button
              title="Open in Maps"
              icon="map-outline"
              variant="secondary"
              size="medium"
              onPress={openMaps}
              style={styles.mapButton}
            />
          )}
        </View>

        {/* Recruiter */}
        {recruiter && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>About the recruiter</Text>
            <View style={styles.recruiterRow}>
              <Avatar name={recruiter.name} color={recruiter.color} size={50} online={recruiter.isOnline} />
              <View style={styles.flex}>
                <Text style={styles.recruiterName}>{recruiter.name}</Text>
                <Text style={styles.recruiterRole} numberOfLines={1}>
                  {recruiter.role} · {recruiter.company}
                </Text>
                <Text style={[styles.recruiterActive, recruiter.isOnline && { color: colors.success }]}>
                  {recruiter.isOnline ? 'Active now' : 'Usually replies within a few hours'}
                </Text>
              </View>
              <TouchableOpacity style={styles.recruiterChat} onPress={openChat} accessibilityLabel="Message recruiter">
                <Icon name="chatbubble-ellipses-outline" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Similar jobs */}
        {similar.length > 0 && (
          <View style={styles.similar}>
            <Text style={[styles.cardTitle, styles.similarTitle]}>Similar jobs</Text>
            <FlatList
              horizontal
              data={similar}
              keyExtractor={(j) => j.id}
              renderItem={({ item }) => (
                <JobCard job={item} compact onPress={(j: Job) => navigation.push('JobDetails', { jobId: j.id })} />
              )}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.similarList}
            />
          </View>
        )}

        <TouchableOpacity style={styles.report} onPress={reportJob}>
          <Icon name="flag-outline" size={15} color={colors.gray} />
          <Text style={styles.reportText}>Report this job</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Sticky action bar */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {application && status ? (
          <>
            <TouchableOpacity
              style={[styles.statusPill, { backgroundColor: status.bg }]}
              onPress={() => navigation.navigate('AppliedJobDetail', { applicationId: application.id })}
              activeOpacity={0.85}
            >
              <Icon name={status.icon} size={16} color={status.color} />
              <Text style={[styles.statusText, { color: status.color }]} numberOfLines={1}>
                {statusText}
              </Text>
              <Icon name="chevron-forward" size={14} color={status.color} />
            </TouchableOpacity>
            <Button
              title="Message"
              icon="chatbubble-ellipses-outline"
              onPress={openChat}
              size="medium"
              style={styles.messageButton}
            />
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.chatButton} onPress={openChat} accessibilityLabel="Message recruiter">
              <Icon name="chatbubble-ellipses-outline" size={22} color={colors.primary} />
            </TouchableOpacity>
            <Button
              title="Apply now"
              icon="paper-plane"
              onPress={() => navigation.navigate('ApplyJob', { jobId: job.id })}
              style={styles.flex}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const MatchRow = ({ ok, title }: { ok: boolean; title: string }) => (
  <View style={styles.matchRow}>
    <Icon
      name={ok ? 'checkmark-circle' : 'alert-circle-outline'}
      size={18}
      color={ok ? colors.success : colors.warning}
    />
    <Text style={styles.matchRowText}>{title}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.dark,
    marginBottom: 10,
  },
  hero: {
    ...shadow.card,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  urgent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  urgentText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.dark,
    marginTop: 14,
    lineHeight: 28,
    letterSpacing: -0.2,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  company: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  verified: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
  },
  locationText: {
    fontSize: 14,
    color: colors.gray,
    flexShrink: 1,
  },
  salaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    borderRadius: radius.md,
    padding: 14,
    marginTop: 16,
  },
  salary: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.success,
  },
  salarySub: {
    fontSize: 12,
    color: colors.darkSecondary,
    marginTop: 2,
  },
  salaryIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  heroMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heroMetaText: {
    fontSize: 12,
    color: colors.gray,
  },
  caution: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.warningLight,
    borderWidth: 1,
    borderColor: colors.warning + '55',
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 12,
  },
  cautionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  cautionText: {
    fontSize: 13,
    color: colors.darkSecondary,
    marginTop: 3,
    lineHeight: 18,
  },
  cautionLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.warning,
    marginTop: 8,
  },
  factsCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  fact: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  factIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  factLabel: {
    fontSize: 11,
    color: colors.gray,
    fontWeight: '500',
  },
  factValue: {
    fontSize: 13,
    color: colors.dark,
    fontWeight: '700',
    marginTop: 1,
  },
  matchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 8,
  },
  matchRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchPercent: {
    fontSize: 16,
    fontWeight: '800',
  },
  matchPill: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    marginTop: -4,
  },
  matchPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
  },
  matchRowText: {
    fontSize: 14,
    color: colors.darkSecondary,
    flex: 1,
  },
  skillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  skill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  skillHave: {
    backgroundColor: colors.successLight,
    borderColor: colors.success + '40',
  },
  skillMissing: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  skillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gray,
  },
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 12,
  },
  inlineLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.darkSecondary,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 5,
  },
  listText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.darkSecondary,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  benefitIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    backgroundColor: colors.grayLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  tagText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: radius.md,
    padding: 12,
  },
  mapPin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  locationSub: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 2,
  },
  mapButton: {
    marginTop: 12,
  },
  recruiterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  recruiterName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  recruiterRole: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 2,
  },
  recruiterActive: {
    fontSize: 12,
    color: colors.grayMedium,
    marginTop: 3,
    fontWeight: '600',
  },
  recruiterChat: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  similar: {
    marginTop: 8,
    marginHorizontal: -16,
  },
  similarTitle: {
    marginHorizontal: 16,
  },
  similarList: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  report: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 16,
  },
  reportText: {
    fontSize: 13,
    color: colors.gray,
    fontWeight: '600',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  chatButton: {
    width: 54,
    height: 54,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary + '55',
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: radius.md,
  },
  statusText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  messageButton: {
    height: 46,
  },
});

export default JobDetailsScreen;
