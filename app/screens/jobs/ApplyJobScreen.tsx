import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../../components/Icon';
import { Avatar, CompanyLogo } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { colors, radius, shadow } from '../../theme/colors';
import { useAuthStore } from '../../store/authStore';
import { findApplicationForJob, useJobsStore } from '../../store/jobsStore';
import { getRecruiter } from '../../data/jobs';
import { STATUS_META, formatDate, formatSalary, rupees, timeAgo } from '../../utils/format';
import { RootScreenProps } from '../../navigation/types';
import { Job } from '../../types';

const NOTICE_OPTIONS = ['Immediate', '15 days', '30 days', '60 days'];
const NOTE_LIMIT = 300;
const NOTE_SUGGESTIONS = [
  'I can join immediately.',
  'I live close to the job location.',
  'I have done similar work before.',
];

const NEXT_STEPS = [
  {
    icon: 'eye-outline',
    title: 'Recruiter reviews your profile',
    text: 'Most recruiters respond within 24 hours.',
  },
  {
    icon: 'notifications-outline',
    title: 'You get updates in the app',
    text: 'We notify you the moment your status changes.',
  },
  {
    icon: 'calendar-outline',
    title: 'Interview gets scheduled',
    text: 'Confirm or reschedule the slot right from BharatJobs.',
  },
];

const formatExperience = (years: number) =>
  years <= 0 ? 'Fresher' : `${years} year${years === 1 ? '' : 's'} experience`;

const ApplyJobScreen = ({ route, navigation }: RootScreenProps<'ApplyJob'>) => {
  const { jobId } = route.params;
  const insets = useSafeAreaInsets();

  const job = useJobsStore((s) => s.jobs.find((j) => j.id === jobId));
  const existing = useJobsStore((s) => findApplicationForJob(s.applications, jobId));
  const applyToJob = useJobsStore((s) => s.applyToJob);
  const user = useAuthStore((s) => s.user);

  const [salaryText, setSalaryText] = useState(() => {
    if (!job || !user?.salary) return '';
    return String(Math.round(Math.min(user.salary.max, job.salary.max) * 1000));
  });
  const [notice, setNotice] = useState(NOTICE_OPTIONS[0]);
  const [coverNote, setCoverNote] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [kavOffset, setKavOffset] = useState(0);

  const rootRef = useRef<View>(null);
  const scrollRef = useRef<ScrollView>(null);
  const submitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const checkScale = useRef(new Animated.Value(0)).current;
  const contentFade = useRef(new Animated.Value(0)).current;

  // The sheet sits below the top of the screen, so tell KeyboardAvoidingView where it starts.
  const measureOffset = () => {
    rootRef.current?.measureInWindow((_x, y) => {
      if (typeof y === 'number' && !Number.isNaN(y)) setKavOffset(y);
    });
  };

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
      if (submitTimer.current) clearTimeout(submitTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!submittedId) return;
    checkScale.setValue(0);
    contentFade.setValue(0);
    Animated.parallel([
      Animated.spring(checkScale, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.timing(contentFade, { toValue: 1, duration: 450, delay: 180, useNativeDriver: true }),
    ]).start();
  }, [submittedId, checkScale, contentFade]);

  const close = () => navigation.goBack();
  const track = (applicationId: string) => {
    navigation.goBack();
    navigation.navigate('AppliedJobDetail', { applicationId });
  };

  if (!job) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ModalHeader title="Apply for job" onClose={close} />
        <EmptyState
          icon="briefcase-outline"
          title="This job is no longer available"
          message="It may have been filled or removed by the employer."
          actionLabel="Close"
          onAction={close}
        />
      </SafeAreaView>
    );
  }

  const recruiter = getRecruiter(job.recruiterId);
  const bottomPad = keyboardVisible ? 12 : Math.max(insets.bottom, 16);

  // ---- Success ------------------------------------------------------------
  if (submittedId) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ModalHeader title="" onClose={close} />
        <ScrollView contentContainerStyle={styles.successContent} showsVerticalScrollIndicator={false}>
          <Animated.View style={[styles.successHalo, { transform: [{ scale: checkScale }] }]}>
            <View style={styles.successCircle}>
              <Icon name="checkmark" size={46} color={colors.white} />
            </View>
          </Animated.View>
          <Animated.View style={[styles.successBody, { opacity: contentFade }]}>
            <Text style={styles.successTitle}>Application sent!</Text>
            <Text style={styles.successText}>
              Your application for <Text style={styles.bold}>{job.title}</Text> at{' '}
              <Text style={styles.bold}>{job.company}</Text> is on its way
              {recruiter ? ` to ${recruiter.name}` : ''}.
            </Text>

            <View style={styles.nextCard}>
              <Text style={styles.nextTitle}>What happens next</Text>
              {NEXT_STEPS.map((step, i) => (
                <View key={step.title} style={styles.step}>
                  <View style={styles.stepRail}>
                    <View style={styles.stepIcon}>
                      <Icon name={step.icon} size={17} color={colors.primary} />
                    </View>
                    {i < NEXT_STEPS.length - 1 && <View style={styles.stepLine} />}
                  </View>
                  <View style={styles.stepBody}>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    <Text style={styles.stepText}>{step.text}</Text>
                  </View>
                </View>
              ))}
            </View>
          </Animated.View>
        </ScrollView>
        <View style={[styles.bottomBar, styles.stackedBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Button title="Track application" icon="pulse-outline" onPress={() => track(submittedId)} fullWidth />
          <Button title="Keep browsing" variant="ghost" onPress={close} fullWidth />
        </View>
      </SafeAreaView>
    );
  }

  // ---- Already applied ------------------------------------------------------
  if (existing) {
    const meta = STATUS_META[existing.status];
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ModalHeader title="Application status" onClose={close} />
        <ScrollView contentContainerStyle={styles.formContent}>
          <JobSummary job={job} />
          <View style={[styles.card, styles.appliedCard]}>
            <View style={[styles.appliedIcon, { backgroundColor: meta.bg }]}>
              <Icon name={meta.icon} size={28} color={meta.color} />
            </View>
            <Text style={styles.appliedTitle}>You've already applied</Text>
            <Text style={styles.appliedText}>
              Applied on {formatDate(existing.appliedAt)} · updated {timeAgo(existing.lastUpdated).toLowerCase()}
            </Text>
            <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
              <Text style={[styles.statusPillText, { color: meta.color }]}>{meta.label}</Text>
            </View>
          </View>
        </ScrollView>
        <View style={[styles.bottomBar, styles.stackedBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Button title="View application" onPress={() => track(existing.id)} fullWidth />
          <Button title="Close" variant="ghost" onPress={close} fullWidth />
        </View>
      </SafeAreaView>
    );
  }

  // ---- Form -----------------------------------------------------------------
  const digits = salaryText.replace(/[^0-9]/g, '');
  const salaryValue = digits ? Number(digits) : 0;
  const salaryError =
    salaryValue > 0 && salaryValue < 1000
      ? 'Enter your monthly salary in rupees, e.g. 25000'
      : salaryValue > 500000
      ? 'That looks too high for a monthly salary'
      : null;
  const salaryWarning =
    !salaryError && salaryValue > job.salary.max * 1000 * 1.2
      ? "This is well above the job's range, which may lower your chances."
      : null;
  const noteLeft = NOTE_LIMIT - coverNote.length;
  const canSubmit = consent && !salaryError && !submitting;

  const addSuggestion = (text: string) => {
    setCoverNote((prev) => {
      if (prev.includes(text)) return prev;
      const next = prev.trim() ? `${prev.trim()} ${text}` : text;
      return next.slice(0, NOTE_LIMIT);
    });
  };

  const submit = () => {
    if (!canSubmit) return;
    Keyboard.dismiss();
    setSubmitting(true);
    // Short pause so the hand-off feels like a real network request
    submitTimer.current = setTimeout(() => {
      const application = applyToJob(job.id, {
        coverNote: coverNote.trim() || undefined,
        expectedSalary: salaryValue ? Math.round(salaryValue / 100) / 10 : undefined,
        noticePeriod: notice,
      });
      setSubmitting(false);
      setSubmittedId(application.id);
    }, 700);
  };

  return (
    <View ref={rootRef} style={styles.flex} onLayout={measureOffset}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={kavOffset}
      >
        <SafeAreaView style={styles.container} edges={['top']}>
          <ModalHeader title="Apply for job" onClose={close} />

          <ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.formContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <JobSummary job={job} />

            {/* Profile snapshot */}
            <SectionTitle title="Your profile" actionLabel="Edit" onAction={() => navigation.navigate('ProfileEdit')} />
            <View style={styles.card}>
              {user ? (
                <>
                  <View style={styles.profileTop}>
                    <Avatar name={user.name} size={46} />
                    <View style={styles.flex}>
                      <Text style={styles.profileName}>{user.name}</Text>
                      <Text style={styles.profilePhone}>{user.phone}</Text>
                    </View>
                    {user.verificationStatus === 'verified' && (
                      <Icon name="shield-checkmark" size={20} color={colors.success} />
                    )}
                  </View>
                  <View style={styles.profileFacts}>
                    <ProfileFact icon="location-outline" text={user.city || 'Add your city'} />
                    <ProfileFact icon="briefcase-outline" text={formatExperience(user.experience)} />
                    {user.education ? <ProfileFact icon="school-outline" text={user.education} /> : null}
                  </View>
                  {user.skills.length > 0 && (
                    <View style={styles.skillWrap}>
                      {user.skills.slice(0, 4).map((s) => (
                        <View key={s} style={styles.skill}>
                          <Text style={styles.skillText}>{s}</Text>
                        </View>
                      ))}
                      {user.skills.length > 4 && (
                        <View style={styles.skill}>
                          <Text style={styles.skillText}>+{user.skills.length - 4}</Text>
                        </View>
                      )}
                    </View>
                  )}
                </>
              ) : (
                <TouchableOpacity style={styles.profileTop} onPress={() => navigation.navigate('ProfileEdit')}>
                  <Icon name="person-circle-outline" size={40} color={colors.grayMedium} />
                  <Text style={styles.profileName}>Complete your profile</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Resume */}
            <SectionTitle title="Resume" />
            {user?.resume ? (
              <View style={[styles.card, styles.resumeRow]}>
                <View style={styles.resumeIcon}>
                  <Icon name="document-text" size={22} color={colors.error} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.resumeName} numberOfLines={1}>
                    {user.resume.fileName}
                  </Text>
                  <Text style={styles.resumeMeta}>Updated {timeAgo(user.resume.updatedAt).toLowerCase()}</Text>
                </View>
                <TouchableOpacity onPress={() => navigation.navigate('ResumeBuilder')} hitSlop={8}>
                  <Text style={styles.link}>Update</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.card, styles.resumeRow, styles.resumeEmpty]}
                onPress={() => navigation.navigate('ResumeBuilder')}
                activeOpacity={0.85}
              >
                <View style={[styles.resumeIcon, { backgroundColor: colors.primaryLight }]}>
                  <Icon name="add" size={24} color={colors.primary} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.resumeName}>Add resume</Text>
                  <Text style={styles.resumeMeta}>Applications with a resume get 2x more replies</Text>
                </View>
                <Icon name="chevron-forward" size={18} color={colors.grayMedium} />
              </TouchableOpacity>
            )}

            {/* Expected salary */}
            <SectionTitle title="Expected salary" hint="Optional" />
            <View style={[styles.inputBox, salaryError && styles.inputError]}>
              <Text style={styles.rupee}>₹</Text>
              <TextInput
                style={styles.salaryInput}
                value={digits ? Number(digits).toLocaleString('en-IN') : ''}
                onChangeText={(t) => setSalaryText(t.replace(/[^0-9]/g, '').slice(0, 7))}
                placeholder={(job.salary.max * 1000).toLocaleString('en-IN')}
                placeholderTextColor={colors.grayMedium}
                keyboardType="number-pad"
                returnKeyType="done"
                onFocus={measureOffset}
              />
              <Text style={styles.perMonth}>/ month</Text>
            </View>
            <Text style={[styles.helper, salaryError ? styles.helperError : salaryWarning ? styles.helperWarn : null]}>
              {salaryError ??
                salaryWarning ??
                `This job pays ${rupees(job.salary.min)} – ${rupees(job.salary.max)} per month`}
            </Text>

            {/* Notice period */}
            <SectionTitle title="When can you join?" />
            <View style={styles.chipRow}>
              {NOTICE_OPTIONS.map((opt) => {
                const selected = opt === notice;
                return (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setNotice(opt)}
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{opt}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Cover note */}
            <SectionTitle title="Note to recruiter" hint="Optional" />
            <View style={styles.noteBox}>
              <TextInput
                style={styles.noteInput}
                value={coverNote}
                onChangeText={(t) => setCoverNote(t.slice(0, NOTE_LIMIT))}
                placeholder={`Tell ${recruiter?.name.split(' ')[0] ?? 'the recruiter'} why you are a good fit…`}
                placeholderTextColor={colors.grayMedium}
                multiline
                maxLength={NOTE_LIMIT}
                textAlignVertical="top"
                onFocus={() => {
                  measureOffset();
                  setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 300);
                }}
              />
              <Text style={[styles.counter, noteLeft < 30 && { color: colors.warning }]}>
                {coverNote.length}/{NOTE_LIMIT}
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.suggestions}
              keyboardShouldPersistTaps="handled"
            >
              {NOTE_SUGGESTIONS.map((s) => {
                const used = coverNote.includes(s);
                return (
                  <TouchableOpacity
                    key={s}
                    style={[styles.suggestion, used && styles.suggestionUsed]}
                    onPress={() => addSuggestion(s)}
                    disabled={used}
                  >
                    <Icon name={used ? 'checkmark' : 'add'} size={14} color={used ? colors.success : colors.primary} />
                    <Text style={[styles.suggestionText, used && { color: colors.success }]}>{s}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Consent */}
            <TouchableOpacity
              style={[styles.consent, consent && styles.consentOn]}
              onPress={() => setConsent((v) => !v)}
              activeOpacity={0.85}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consent }}
            >
              <Icon
                name={consent ? 'checkbox' : 'square-outline'}
                size={24}
                color={consent ? colors.primary : colors.grayMedium}
              />
              <Text style={styles.consentText}>
                Share my profile and resume with <Text style={styles.bold}>{job.company}</Text>
              </Text>
            </TouchableOpacity>
            <View style={styles.privacy}>
              <Icon name="lock-closed-outline" size={14} color={colors.gray} />
              <Text style={styles.privacyText}>
                Only this employer sees your phone number. BharatJobs never charges job seekers.
              </Text>
            </View>
          </ScrollView>

          <View style={[styles.bottomBar, { paddingBottom: bottomPad }]}>
            <Button
              title="Send application"
              icon="paper-plane"
              onPress={submit}
              loading={submitting}
              disabled={!canSubmit}
              fullWidth
            />
            {!consent && <Text style={styles.barHint}>Tick the consent box above to send</Text>}
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
};

// ---- Pieces -----------------------------------------------------------------

const ModalHeader = ({ title, onClose }: { title: string; onClose: () => void }) => (
  <View style={styles.modalHeader}>
    <Text style={styles.modalTitle}>{title}</Text>
    <TouchableOpacity style={styles.closeButton} onPress={onClose} hitSlop={10} accessibilityLabel="Close">
      <Icon name="close" size={22} color={colors.dark} />
    </TouchableOpacity>
  </View>
);

const JobSummary = ({ job }: { job: Job }) => (
  <View style={[styles.card, styles.summary]}>
    <CompanyLogo company={job.company} color={job.companyColor} size={48} />
    <View style={styles.flex}>
      <Text style={styles.summaryTitle} numberOfLines={2}>
        {job.title}
      </Text>
      <View style={styles.summaryCompanyRow}>
        <Text style={styles.summaryCompany} numberOfLines={1}>
          {job.company}
        </Text>
        {job.isVerified && <Icon name="checkmark-circle" size={14} color={colors.primary} />}
      </View>
      <Text style={styles.summaryMeta} numberOfLines={1}>
        <Text style={styles.summarySalary}>{formatSalary(job.salary)}</Text> · {job.city}
      </Text>
    </View>
  </View>
);

const SectionTitle = ({
  title,
  hint,
  actionLabel,
  onAction,
}: {
  title: string;
  hint?: string;
  actionLabel?: string;
  onAction?: () => void;
}) => (
  <View style={styles.sectionTitleRow}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
    {actionLabel && onAction ? (
      <TouchableOpacity onPress={onAction} hitSlop={8} style={styles.sectionAction}>
        <Icon name="create-outline" size={15} color={colors.primary} />
        <Text style={styles.link}>{actionLabel}</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

const ProfileFact = ({ icon, text }: { icon: string; text: string }) => (
  <View style={styles.profileFact}>
    <Icon name={icon} size={15} color={colors.gray} />
    <Text style={styles.profileFactText} numberOfLines={1}>
      {text}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  flex: {
    flex: 1,
  },
  bold: {
    fontWeight: '700',
    color: colors.dark,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
    backgroundColor: colors.backgroundSecondary,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.dark,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...shadow.card,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.dark,
  },
  summaryCompanyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  summaryCompany: {
    fontSize: 13,
    color: colors.gray,
    flexShrink: 1,
  },
  summaryMeta: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 4,
  },
  summarySalary: {
    color: colors.success,
    fontWeight: '700',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.dark,
  },
  sectionHint: {
    fontSize: 12,
    color: colors.grayMedium,
    fontWeight: '600',
  },
  sectionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
  },
  link: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
  },
  profilePhone: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 2,
  },
  profileFacts: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: 8,
  },
  profileFact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileFactText: {
    fontSize: 14,
    color: colors.darkSecondary,
    flex: 1,
  },
  skillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  skill: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  skillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  resumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  resumeEmpty: {
    borderStyle: 'dashed',
    borderColor: colors.primary + '66',
  },
  resumeIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  resumeMeta: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 2,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    height: 52,
  },
  inputError: {
    borderColor: colors.error,
  },
  rupee: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.dark,
    marginRight: 6,
  },
  salaryInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: colors.dark,
    paddingVertical: 0,
  },
  perMonth: {
    fontSize: 14,
    color: colors.gray,
  },
  helper: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 6,
  },
  helperError: {
    color: colors.error,
  },
  helperWarn: {
    color: colors.warning,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  chipTextSelected: {
    color: colors.primary,
  },
  noteBox: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
  },
  noteInput: {
    minHeight: 96,
    fontSize: 15,
    lineHeight: 21,
    color: colors.dark,
    padding: 0,
  },
  counter: {
    alignSelf: 'flex-end',
    fontSize: 12,
    color: colors.grayMedium,
    marginTop: 6,
  },
  suggestions: {
    gap: 8,
    paddingTop: 10,
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primary + '40',
  },
  suggestionUsed: {
    borderColor: colors.success + '55',
    backgroundColor: colors.successLight,
  },
  suggestionText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  consent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  consentOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  consentText: {
    flex: 1,
    fontSize: 14,
    color: colors.darkSecondary,
    lineHeight: 20,
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 2,
  },
  privacyText: {
    flex: 1,
    fontSize: 12,
    color: colors.gray,
    lineHeight: 17,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  stackedBar: {
    gap: 4,
  },
  barHint: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.gray,
    marginTop: 8,
  },
  // Success
  successContent: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
  },
  successHalo: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.raised,
    shadowColor: colors.success,
    shadowOpacity: 0.35,
  },
  successBody: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.dark,
    marginTop: 22,
  },
  successText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.gray,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 8,
  },
  nextCard: {
    alignSelf: 'stretch',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 24,
  },
  nextTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.dark,
    marginBottom: 14,
  },
  step: {
    flexDirection: 'row',
    gap: 12,
  },
  stepRail: {
    alignItems: 'center',
  },
  stepIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLine: {
    width: 2,
    flex: 1,
    minHeight: 14,
    backgroundColor: colors.primaryLight,
    marginVertical: 4,
  },
  stepBody: {
    flex: 1,
    paddingBottom: 16,
    paddingTop: 6,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  stepText: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 2,
    lineHeight: 18,
  },
  appliedCard: {
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 24,
  },
  appliedIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appliedTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.dark,
    marginTop: 14,
  },
  appliedText: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 6,
    textAlign: 'center',
  },
  statusPill: {
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  statusPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
});

export default ApplyJobScreen;
