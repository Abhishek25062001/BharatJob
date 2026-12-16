import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { AuthScreenProps } from '../../navigation/types';
import { computeProfileStrength, useAuthStore } from '../../store/authStore';
import { colors, radius, shadow } from '../../theme/colors';
import { User } from '../../types';
import { LANGUAGES } from './LanguageSelectionScreen';

const LANGUAGE_NAMES = LANGUAGES.map((l) => l.name);

const QUALIFICATIONS = ['10th Pass', '12th Pass', 'ITI', 'Diploma', 'Graduate', 'Post Graduate'];

const EXPERIENCE = [
  { label: 'Fresher', value: 0 },
  { label: '< 1 yr', value: 0.5 },
  { label: '1–2 yrs', value: 1.5 },
  { label: '2–5 yrs', value: 3 },
  { label: '5+ yrs', value: 6 },
];

const SALARY = [
  { label: '₹10–15k', min: 10, max: 15 },
  { label: '₹15–20k', min: 15, max: 20 },
  { label: '₹20–30k', min: 20, max: 30 },
  { label: '₹30–50k', min: 30, max: 50 },
  { label: '₹50k+', min: 50, max: 80 },
];

const SKILLS = [
  'Delivery',
  'Driving',
  'Sales',
  'Customer Service',
  'Data Entry',
  'Cooking',
  'Warehouse',
  'Telecalling',
  'Accounting',
  'Graphic Design',
  'Electrical',
  'Security',
];

const ROLE_SUGGESTIONS = [
  'Delivery Executive',
  'Driver',
  'Sales Executive',
  'Telecaller',
  'Data Entry Operator',
  'Warehouse Associate',
];

const experienceBucket = (years: number) =>
  years <= 0 ? 0 : years < 1 ? 1 : years < 2 ? 2 : years < 5 ? 3 : 4;

const salaryBucket = (salary?: { min: number; max: number }) => {
  if (!salary) return null;
  const i = SALARY.findIndex((s) => salary.min >= s.min && salary.min < s.max);
  return i === -1 ? SALARY.length - 1 : i;
};

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: string;
}

const Chip = ({ label, selected, onPress, icon }: ChipProps) => (
  <TouchableOpacity
    style={[styles.chip, selected && styles.chipSelected]}
    onPress={onPress}
    activeOpacity={0.75}
    accessibilityRole="button"
    accessibilityState={{ selected }}
  >
    {selected ? (
      <Icon name="checkmark" size={14} color={colors.primary} style={styles.chipIcon} />
    ) : icon ? (
      <Icon name={icon} size={14} color={colors.gray} style={styles.chipIcon} />
    ) : null}
    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
  </TouchableOpacity>
);

const Section = ({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) => (
  <View style={styles.section}>
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
    </View>
    {children}
  </View>
);

const ProfileSetupScreen = ({ navigation }: AuthScreenProps<'ProfileSetup'>) => {
  const user = useAuthStore((s) => s.user);
  const pendingPhone = useAuthStore((s) => s.pendingPhone);
  const appLanguage = useAuthStore((s) => s.language);
  const completeProfile = useAuthStore((s) => s.completeProfile);

  const scrollRef = useRef<ScrollView>(null);

  // Initial values come from the profile created at OTP verification.
  const initial = useMemo(() => {
    const appLanguageName = LANGUAGES.find((l) => l.code === appLanguage)?.name;
    const customSkills = (user?.skills ?? []).filter(
      (s) => !SKILLS.some((option) => sameText(option, s)),
    );
    return {
      name: user?.name ?? '',
      city: user?.city ?? '',
      language: user?.languages?.[0] ?? (user ? appLanguageName ?? null : null),
      education: user && QUALIFICATIONS.includes(user.education) ? user.education : null,
      experience: user ? experienceBucket(user.experience) : null,
      role: user?.preferredRole ?? '',
      salary: salaryBucket(user?.salary),
      skills: user?.skills ?? [],
      customSkills,
    };
    // Only computed once, when the screen opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [name, setName] = useState(initial.name);
  const [city, setCity] = useState(initial.city);
  const [language, setLanguage] = useState<string | null>(initial.language);
  const [education, setEducation] = useState<string | null>(initial.education);
  const [experienceIdx, setExperienceIdx] = useState<number | null>(initial.experience);
  const [role, setRole] = useState(initial.role);
  const [salaryIdx, setSalaryIdx] = useState<number | null>(initial.salary);
  const [skills, setSkills] = useState<string[]>(initial.skills);
  const [customSkills, setCustomSkills] = useState<string[]>(initial.customSkills);
  const [newSkill, setNewSkill] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  const phone = user?.phone || (pendingPhone ? `+91 ${pendingPhone}` : '');
  const nameError = name.trim().length < 2 ? 'Please enter your full name' : null;
  const showNameError = nameTouched && nameError;

  // Keep the precise stored values when the user leaves a bucket unchanged (e.g. 2.5 yrs).
  const experienceValue =
    experienceIdx === null
      ? 0
      : user && experienceIdx === initial.experience
      ? user.experience
      : EXPERIENCE[experienceIdx].value;

  const salaryValue =
    salaryIdx === null
      ? undefined
      : user?.salary && salaryIdx === initial.salary
      ? user.salary
      : { min: SALARY[salaryIdx].min, max: SALARY[salaryIdx].max };

  const languages = useMemo(() => {
    const others = (user?.languages ?? []).filter((l) => l !== language);
    return language ? [language, ...others] : others;
  }, [language, user]);

  const draft: User = {
    id: user?.id ?? 'u1',
    email: user?.email ?? '',
    phone,
    profileStrength: 0,
    ...user,
    name: name.trim(),
    city: city.trim(),
    languages,
    education: education ?? '',
    experience: experienceValue,
    preferredRole: role.trim() || undefined,
    salary: salaryValue,
    skills,
  };
  const strength = computeProfileStrength(draft);

  const strengthAnim = useRef(new Animated.Value(strength)).current;
  useEffect(() => {
    Animated.timing(strengthAnim, {
      toValue: strength,
      duration: 350,
      useNativeDriver: false,
    }).start();
  }, [strength, strengthAnim]);

  const strengthColor =
    strength >= 80 ? colors.success : strength >= 50 ? colors.primary : colors.accent;
  const strengthLabel = strength >= 80 ? 'Excellent' : strength >= 50 ? 'Good' : 'Getting started';

  const nextTip = !draft.city
    ? 'Add your city to see jobs near you'
    : skills.length < 3
    ? 'Add at least 3 skills to get better matches'
    : !draft.education
    ? 'Add your qualification'
    : !draft.preferredRole
    ? 'Tell recruiters the role you want'
    : 'Looking good! Recruiters can now find you easily';

  const allSkills = [...SKILLS, ...customSkills];

  const toggleSkill = (skill: string) =>
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );

  const addSkill = () => {
    const value = newSkill.trim().replace(/\s+/g, ' ');
    if (!value) return;
    const existing = allSkills.find((s) => sameText(s, value));
    if (existing) {
      if (!skills.includes(existing)) setSkills((prev) => [...prev, existing]);
    } else {
      setCustomSkills((prev) => [...prev, value]);
      setSkills((prev) => [...prev, value]);
    }
    setNewSkill('');
  };

  const handleBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('SignIn');
  };

  const handleSave = () => {
    setNameTouched(true);
    if (nameError) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    setSaving(true);
    // A short beat so the button feedback is visible; then RootNavigator
    // swaps to the main app on its own once the user is logged in.
    setTimeout(() => {
      completeProfile({
        name: name.trim(),
        city: city.trim(),
        languages,
        education: education ?? '',
        experience: experienceValue,
        preferredRole: role.trim() || undefined,
        salary: salaryValue,
        skills,
      });
    }, 400);
  };

  const strengthWidth = strengthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header title="Set up your profile" showBackButton onBackPress={handleBack} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Identity + strength */}
          <View style={styles.card}>
            <View style={styles.identity}>
              {name.trim() ? (
                <Avatar name={name.trim()} size={60} color={colors.primary} />
              ) : (
                <View style={styles.avatarEmpty}>
                  <Icon name="person" size={28} color={colors.primary} />
                </View>
              )}
              <View style={styles.identityText}>
                <Text style={styles.greeting} numberOfLines={1}>
                  {name.trim() ? `Hi, ${name.trim().split(' ')[0]}!` : 'Welcome!'}
                </Text>
                {phone ? (
                  <View style={styles.phoneRow}>
                    <Text style={styles.phoneText}>{phone}</Text>
                    <View style={styles.verifiedPill}>
                      <Icon name="shield-checkmark" size={12} color={colors.success} />
                      <Text style={styles.verifiedText}>Verified</Text>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.phoneText}>Tell employers about yourself</Text>
                )}
              </View>
            </View>

            <View style={styles.strengthHead}>
              <Text style={styles.strengthTitle}>Profile strength</Text>
              <Text style={[styles.strengthValue, { color: strengthColor }]}>
                {strength}% · {strengthLabel}
              </Text>
            </View>
            <View style={styles.track}>
              <Animated.View
                style={[styles.fill, { width: strengthWidth, backgroundColor: strengthColor }]}
              />
            </View>
            <View style={styles.tipRow}>
              <Icon name="bulb-outline" size={14} color={colors.gray} />
              <Text style={styles.tipText}>{nextTip}</Text>
            </View>
          </View>

          {/* Basic details */}
          <Section title="Full name *">
            <View style={[styles.inputRow, showNameError ? styles.inputRowError : null]}>
              <Icon name="person-outline" size={18} color={colors.grayMedium} />
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                onBlur={() => setNameTouched(true)}
                placeholder="e.g. Priya Sharma"
                placeholderTextColor={colors.grayMedium}
                autoCapitalize="words"
                textContentType="name"
                autoComplete="name"
                returnKeyType="next"
              />
            </View>
            {showNameError ? (
              <View style={styles.errorRow}>
                <Icon name="alert-circle" size={14} color={colors.error} />
                <Text style={styles.errorText}>{nameError}</Text>
              </View>
            ) : null}
          </Section>

          <Section title="City">
            <View style={styles.inputRow}>
              <Icon name="location-outline" size={18} color={colors.grayMedium} />
              <TextInput
                style={styles.input}
                value={city}
                onChangeText={setCity}
                placeholder="e.g. Pune, Maharashtra"
                placeholderTextColor={colors.grayMedium}
                autoCapitalize="words"
                textContentType="addressCity"
                returnKeyType="done"
              />
            </View>
          </Section>

          <Section title="Primary language">
            <View style={styles.chips}>
              {LANGUAGE_NAMES.map((l) => (
                <Chip key={l} label={l} selected={language === l} onPress={() => setLanguage(l)} />
              ))}
            </View>
          </Section>

          <Section title="Highest qualification">
            <View style={styles.chips}>
              {QUALIFICATIONS.map((q) => (
                <Chip
                  key={q}
                  label={q}
                  selected={education === q}
                  onPress={() => setEducation(q)}
                />
              ))}
            </View>
          </Section>

          <Section title="Work experience">
            <View style={styles.chips}>
              {EXPERIENCE.map((e, i) => (
                <Chip
                  key={e.label}
                  label={e.label}
                  selected={experienceIdx === i}
                  onPress={() => setExperienceIdx(i)}
                />
              ))}
            </View>
          </Section>

          <Section title="Preferred role">
            <View style={styles.inputRow}>
              <Icon name="briefcase-outline" size={18} color={colors.grayMedium} />
              <TextInput
                style={styles.input}
                value={role}
                onChangeText={setRole}
                placeholder="e.g. Delivery Executive"
                placeholderTextColor={colors.grayMedium}
                autoCapitalize="words"
                returnKeyType="done"
              />
            </View>
            <View style={[styles.chips, styles.suggestions]}>
              {ROLE_SUGGESTIONS.map((r) => (
                <Chip
                  key={r}
                  label={r}
                  selected={sameText(role, r)}
                  onPress={() => setRole(r)}
                />
              ))}
            </View>
          </Section>

          <Section title="Monthly salary expectation">
            <View style={styles.chips}>
              {SALARY.map((s, i) => (
                <Chip
                  key={s.label}
                  label={s.label}
                  selected={salaryIdx === i}
                  onPress={() => setSalaryIdx(i)}
                />
              ))}
            </View>
          </Section>

          <Section title="Skills" hint={`${skills.length} selected`}>
            <View style={styles.chips}>
              {allSkills.map((s) => (
                <Chip
                  key={s}
                  label={s}
                  selected={skills.includes(s)}
                  onPress={() => toggleSkill(s)}
                  icon="add"
                />
              ))}
            </View>
            <View style={[styles.inputRow, styles.addSkillRow]}>
              <Icon name="construct-outline" size={18} color={colors.grayMedium} />
              <TextInput
                style={styles.input}
                value={newSkill}
                onChangeText={setNewSkill}
                onSubmitEditing={addSkill}
                placeholder="Add skill, e.g. Forklift"
                placeholderTextColor={colors.grayMedium}
                autoCapitalize="words"
                returnKeyType="done"
                submitBehavior="submit"
                maxLength={30}
              />
              <TouchableOpacity
                style={[styles.addButton, !newSkill.trim() && styles.addButtonDisabled]}
                onPress={addSkill}
                disabled={!newSkill.trim()}
                accessibilityRole="button"
                accessibilityLabel="Add skill"
              >
                <Icon name="add" size={20} color={colors.white} />
              </TouchableOpacity>
            </View>
          </Section>
        </ScrollView>

        <View style={styles.footer}>
          <Button title="Save & see jobs" onPress={handleSave} loading={saving} fullWidth />
          <Text style={styles.footerNote}>You can edit this anytime from your profile</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  card: {
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarEmpty: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
    marginLeft: 14,
  },
  greeting: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.dark,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  phoneText: {
    fontSize: 14,
    color: colors.gray,
    marginTop: 2,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.successLight,
  },
  verifiedText: {
    marginLeft: 3,
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },
  strengthHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
  },
  strengthTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.darkSecondary,
  },
  strengthValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.grayLight,
    marginTop: 8,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  tipText: {
    flex: 1,
    marginLeft: 6,
    fontSize: 12,
    color: colors.gray,
  },
  section: {
    marginTop: 22,
  },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  sectionHint: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    paddingLeft: 14,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  inputRowError: {
    borderColor: colors.error,
  },
  input: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 10,
    fontSize: 15,
    color: colors.dark,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  errorText: {
    marginLeft: 5,
    fontSize: 12,
    fontWeight: '500',
    color: colors.error,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestions: {
    marginTop: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  chipIcon: {
    marginRight: 4,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  chipTextSelected: {
    color: colors.primary,
  },
  addSkillRow: {
    marginTop: 12,
    paddingRight: 5,
  },
  addButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonDisabled: {
    backgroundColor: colors.grayMedium,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
  footerNote: {
    fontSize: 12,
    color: colors.grayMedium,
    textAlign: 'center',
    marginTop: 8,
  },
});

export default ProfileSetupScreen;
