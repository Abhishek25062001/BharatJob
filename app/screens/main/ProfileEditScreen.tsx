import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreventRemove } from '@react-navigation/native';

import { Button } from '../../components/Button';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { RootScreenProps } from '../../navigation/types';
import { computeProfileStrength, useAuthStore } from '../../store/authStore';
import { colors, radius } from '../../theme/colors';
import { User } from '../../types';
import { rupees } from '../../utils/format';

const EDUCATION = ['10th Pass', '12th Pass', 'ITI', 'Diploma', 'Graduate', 'Post Graduate'];
const GENDERS: NonNullable<User['gender']>[] = ['Male', 'Female', 'Other'];
const LANGUAGES = [
  'Hindi',
  'English',
  'Marathi',
  'Tamil',
  'Telugu',
  'Bengali',
  'Kannada',
  'Malayalam',
  'Gujarati',
];
const SUGGESTED_SKILLS = [
  'Delivery',
  'Driving',
  'Navigation',
  'Customer Service',
  'Communication',
  'Sales',
  'Telecalling',
  'Data Entry',
  'MS Excel',
  'Computer Basics',
  'Cash Handling',
  'Inventory',
  'Packing',
  'Cooking',
  'Security',
  'Electrical Work',
];
const ROLE_SUGGESTIONS = [
  'Delivery Executive',
  'Driver',
  'Sales Executive',
  'Customer Support',
  'Warehouse Associate',
  'Office Assistant',
];
const ABOUT_MAX = 300;
const MAX_SKILLS = 15;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const experienceText = (years: number) =>
  years === 0 ? 'Fresher' : `${years} ${years === 1 ? 'year' : 'years'}`;

const strengthColor = (value: number) =>
  value >= 80 ? colors.success : value >= 50 ? colors.warning : colors.error;

/** The single most valuable thing left to add, mirroring computeProfileStrength. */
const nextTip = (u: User): string | null => {
  if (u.skills.length < 3) return 'Add at least 3 skills (+15%)';
  if (!u.about || u.about.length <= 30) return 'Write a short “About me” (+10%)';
  if (!u.city) return 'Add your city (+10%)';
  if (!u.education) return 'Select your education (+10%)';
  if (u.experience <= 0) return 'Add your work experience (+10%)';
  if (!u.resume) return 'Create your resume (+10%)';
  if (!u.preferredRole) return 'Add a preferred role (+5%)';
  if (!u.email) return 'Add your email (+5%)';
  if (u.verificationStatus !== 'verified') return 'Verify your profile from “View public profile” (+5%)';
  return null;
};

interface Draft {
  name: string;
  email: string;
  city: string;
  about: string;
  gender?: User['gender'];
  education: string;
  experience: number;
  preferredRole: string;
  salaryMin: string;
  salaryMax: string;
  skills: string[];
  languages: string[];
}

const draftFromUser = (u: User): Draft => ({
  name: u.name,
  email: u.email,
  city: u.city,
  about: u.about ?? '',
  gender: u.gender,
  education: u.education,
  experience: u.experience,
  preferredRole: u.preferredRole ?? '',
  salaryMin: u.salary ? String(u.salary.min) : '',
  salaryMax: u.salary ? String(u.salary.max) : '',
  skills: u.skills,
  languages: u.languages,
});

const toUpdates = (d: Draft): Partial<User> => {
  const min = parseInt(d.salaryMin, 10);
  const max = parseInt(d.salaryMax, 10);
  return {
    name: d.name.trim(),
    email: d.email.trim(),
    city: d.city.trim(),
    about: d.about.trim() || undefined,
    gender: d.gender,
    education: d.education,
    experience: d.experience,
    preferredRole: d.preferredRole.trim() || undefined,
    salary: Number.isFinite(min) && Number.isFinite(max) ? { min, max } : undefined,
    skills: d.skills,
    languages: d.languages,
  };
};

const validate = (d: Draft) => {
  const errors: Partial<Record<'name' | 'email' | 'salary', string>> = {};
  if (!d.name.trim()) errors.name = 'Please enter your full name';
  else if (d.name.trim().length < 2) errors.name = 'Name looks too short';
  if (d.email.trim() && !EMAIL_RE.test(d.email.trim())) errors.email = 'Enter a valid email, e.g. name@example.com';
  const hasMin = d.salaryMin.trim() !== '';
  const hasMax = d.salaryMax.trim() !== '';
  if (hasMin !== hasMax) errors.salary = 'Enter both minimum and maximum salary';
  else if (hasMin && parseInt(d.salaryMin, 10) > parseInt(d.salaryMax, 10))
    errors.salary = 'Minimum salary can’t be more than maximum';
  return errors;
};

const FieldLabel: React.FC<{ label: string; required?: boolean; right?: string }> = ({
  label,
  required,
  right,
}) => (
  <View style={styles.labelRow}>
    <Text style={styles.label}>
      {label}
      {required ? <Text style={styles.required}> *</Text> : null}
    </Text>
    {right ? <Text style={styles.labelRight}>{right}</Text> : null}
  </View>
);

const Input: React.FC<TextInputProps & { icon?: string; error?: string }> = ({
  icon,
  error,
  style,
  ...props
}) => (
  <>
    <View style={[styles.inputWrap, !!error && styles.inputError, props.multiline && styles.inputWrapMulti]}>
      {icon ? <Icon name={icon} size={18} color={colors.grayMedium} style={styles.inputIcon} /> : null}
      <TextInput
        placeholderTextColor={colors.grayMedium}
        style={[styles.input, props.multiline && styles.inputMulti, style]}
        {...props}
      />
    </View>
    {error ? <Text style={styles.errorText}>{error}</Text> : null}
  </>
);

const Chip: React.FC<{
  label: string;
  selected?: boolean;
  icon?: string;
  onPress: () => void;
}> = ({ label, selected, icon, onPress }) => (
  <TouchableOpacity
    style={[styles.chip, selected && styles.chipSelected]}
    onPress={onPress}
    activeOpacity={0.75}
  >
    {icon ? (
      <Icon
        name={icon}
        size={14}
        color={selected ? colors.primary : colors.gray}
        style={styles.chipIcon}
      />
    ) : null}
    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
  </TouchableOpacity>
);

const Card: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <View style={styles.card}>
    <Text style={styles.cardTitle}>{title}</Text>
    {children}
  </View>
);

const ProfileEditScreen = ({ navigation }: RootScreenProps<'ProfileEdit'>) => {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);

  const [draft, setDraft] = useState<Draft>(() =>
    user
      ? draftFromUser(user)
      : draftFromUser({
          id: '',
          name: '',
          email: '',
          phone: '',
          city: '',
          profileStrength: 0,
          skills: [],
          experience: 0,
          education: '',
          languages: [],
        }),
  );
  const [baseline, setBaseline] = useState(() => JSON.stringify(toUpdates(draft)));
  const [customSkill, setCustomSkill] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);

  const updates = useMemo(() => toUpdates(draft), [draft]);
  const dirty = JSON.stringify(updates) !== baseline;
  const errors = validate(draft);

  const preview = user ? { ...user, ...updates } : null;
  const strength = preview ? computeProfileStrength(preview) : 0;
  const tip = preview ? nextTip(preview) : null;

  usePreventRemove(dirty, ({ data }) => {
    Alert.alert('Discard changes?', 'You have unsaved changes to your profile.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const toggleIn = (key: 'skills' | 'languages', value: string) =>
    setDraft((d) => ({
      ...d,
      [key]: d[key].includes(value) ? d[key].filter((v) => v !== value) : [...d[key], value],
    }));

  const addCustomSkill = () => {
    const skill = customSkill.trim().replace(/\s+/g, ' ');
    if (!skill) return;
    if (draft.skills.some((s) => s.toLowerCase() === skill.toLowerCase())) {
      setCustomSkill('');
      return;
    }
    if (draft.skills.length >= MAX_SKILLS) {
      Alert.alert('Skill limit reached', `You can add up to ${MAX_SKILLS} skills. Remove one to add another.`);
      return;
    }
    set('skills', [...draft.skills, skill]);
    setCustomSkill('');
  };

  const addSkill = (skill: string) => {
    if (draft.skills.length >= MAX_SKILLS) {
      Alert.alert('Skill limit reached', `You can add up to ${MAX_SKILLS} skills. Remove one to add another.`);
      return;
    }
    set('skills', [...draft.skills, skill]);
  };

  const changeExperience = (delta: number) =>
    set('experience', Math.min(40, Math.max(0, Math.round((draft.experience + delta) * 2) / 2)));

  const save = () => {
    if (Object.keys(errors).length) {
      setShowErrors(true);
      Alert.alert('Check your details', Object.values(errors).join('\n'));
      return;
    }
    if (!dirty) {
      navigation.goBack();
      return;
    }
    updateUser(updates);
    setBaseline(JSON.stringify(updates));
    Alert.alert('Profile updated', 'Recruiters will now see your latest details.', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  if (!user) return null;

  const educationOptions = EDUCATION.includes(draft.education) || !draft.education
    ? EDUCATION
    : [...EDUCATION, draft.education];
  const languageOptions = [...LANGUAGES, ...draft.languages.filter((l) => !LANGUAGES.includes(l))];
  const suggestions = SUGGESTED_SKILLS.filter((s) => !draft.skills.includes(s));
  const salaryHint =
    draft.salaryMin && draft.salaryMax && !errors.salary
      ? `${rupees(parseInt(draft.salaryMin, 10))} – ${rupees(parseInt(draft.salaryMax, 10))} per month`
      : 'Enter amounts in thousands, e.g. 22 = ₹22,000';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title="Edit profile" showBackButton onBackPress={() => navigation.goBack()} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Strength preview */}
          <View style={styles.strengthCard}>
            <View style={styles.strengthTop}>
              <View>
                <Text style={styles.strengthLabel}>Profile strength</Text>
                <Text style={styles.strengthSub}>
                  {tip ? `Next: ${tip}` : 'Your profile is complete!'}
                </Text>
              </View>
              <Text style={[styles.strengthValue, { color: strengthColor(strength) }]}>{strength}%</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${strength}%`, backgroundColor: strengthColor(strength) }]} />
            </View>
          </View>

          <Card title="Basic details">
            <FieldLabel label="Full name" required />
            <Input
              icon="person-outline"
              value={draft.name}
              onChangeText={(v) => set('name', v)}
              placeholder="Your full name"
              autoCapitalize="words"
              error={showErrors ? errors.name : undefined}
            />

            <FieldLabel label="Phone number" />
            <View style={[styles.inputWrap, styles.inputDisabled]}>
              <Icon name="call-outline" size={18} color={colors.grayMedium} style={styles.inputIcon} />
              <Text style={styles.disabledText}>{user.phone}</Text>
              <Icon name="lock-closed" size={14} color={colors.grayMedium} />
            </View>
            <Text style={styles.hint}>Your phone number is verified and can’t be changed here.</Text>

            <FieldLabel label="Email" />
            <Input
              icon="mail-outline"
              value={draft.email}
              onChangeText={(v) => set('email', v)}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              onBlur={() => setEmailTouched(true)}
              error={showErrors || emailTouched ? errors.email : undefined}
            />

            <FieldLabel label="City" />
            <Input
              icon="location-outline"
              value={draft.city}
              onChangeText={(v) => set('city', v)}
              placeholder="e.g. Pune, Maharashtra"
              autoCapitalize="words"
            />

            <FieldLabel label="Gender" />
            <View style={styles.chips}>
              {GENDERS.map((g) => (
                <Chip
                  key={g}
                  label={g}
                  selected={draft.gender === g}
                  onPress={() => set('gender', draft.gender === g ? undefined : g)}
                />
              ))}
            </View>
          </Card>

          <Card title="About me">
            <FieldLabel label="Introduce yourself" right={`${draft.about.length}/${ABOUT_MAX}`} />
            <Input
              value={draft.about}
              onChangeText={(v) => set('about', v.slice(0, ABOUT_MAX))}
              placeholder="e.g. Reliable delivery partner with my own bike. I know the routes in my area well and always deliver on time."
              multiline
              maxLength={ABOUT_MAX}
              textAlignVertical="top"
            />
          </Card>

          <Card title="Education & experience">
            <FieldLabel label="Highest education" />
            <View style={styles.chips}>
              {educationOptions.map((e) => (
                <Chip key={e} label={e} selected={draft.education === e} onPress={() => set('education', e)} />
              ))}
            </View>

            <FieldLabel label="Total work experience" />
            <View style={styles.stepper}>
              <TouchableOpacity
                style={[styles.stepButton, draft.experience <= 0 && styles.stepDisabled]}
                onPress={() => changeExperience(-0.5)}
                disabled={draft.experience <= 0}
                accessibilityLabel="Decrease experience"
              >
                <Icon name="remove" size={22} color={colors.primary} />
              </TouchableOpacity>
              <View style={styles.stepValue}>
                <Text style={styles.stepValueText}>{experienceText(draft.experience)}</Text>
                <Text style={styles.stepValueHint}>in 6-month steps</Text>
              </View>
              <TouchableOpacity
                style={[styles.stepButton, draft.experience >= 40 && styles.stepDisabled]}
                onPress={() => changeExperience(0.5)}
                disabled={draft.experience >= 40}
                accessibilityLabel="Increase experience"
              >
                <Icon name="add" size={22} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </Card>

          <Card title="Job preferences">
            <FieldLabel label="Preferred role" />
            <Input
              icon="briefcase-outline"
              value={draft.preferredRole}
              onChangeText={(v) => set('preferredRole', v)}
              placeholder="e.g. Delivery Executive"
              autoCapitalize="words"
            />
            <View style={[styles.chips, styles.chipsTight]}>
              {ROLE_SUGGESTIONS.map((r) => (
                <Chip
                  key={r}
                  label={r}
                  selected={draft.preferredRole === r}
                  onPress={() => set('preferredRole', r)}
                />
              ))}
            </View>

            <FieldLabel label="Expected monthly salary" />
            <View style={styles.salaryRow}>
              <View style={[styles.inputWrap, styles.salaryInput, showErrors && !!errors.salary && styles.inputError]}>
                <Text style={styles.currency}>₹</Text>
                <TextInput
                  style={styles.input}
                  value={draft.salaryMin}
                  onChangeText={(v) => set('salaryMin', v.replace(/[^0-9]/g, '').slice(0, 3))}
                  placeholder="Min"
                  placeholderTextColor={colors.grayMedium}
                  keyboardType="number-pad"
                />
                <Text style={styles.unit}>k</Text>
              </View>
              <Text style={styles.salaryDash}>to</Text>
              <View style={[styles.inputWrap, styles.salaryInput, showErrors && !!errors.salary && styles.inputError]}>
                <Text style={styles.currency}>₹</Text>
                <TextInput
                  style={styles.input}
                  value={draft.salaryMax}
                  onChangeText={(v) => set('salaryMax', v.replace(/[^0-9]/g, '').slice(0, 3))}
                  placeholder="Max"
                  placeholderTextColor={colors.grayMedium}
                  keyboardType="number-pad"
                />
                <Text style={styles.unit}>k</Text>
              </View>
            </View>
            {showErrors && errors.salary ? (
              <Text style={styles.errorText}>{errors.salary}</Text>
            ) : (
              <Text style={styles.hint}>{salaryHint}</Text>
            )}
          </Card>

          <Card title="Skills">
            <FieldLabel label="Your skills" right={`${draft.skills.length}/${MAX_SKILLS}`} />
            {draft.skills.length ? (
              <View style={styles.chips}>
                {draft.skills.map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={styles.skillChip}
                    onPress={() => toggleIn('skills', s)}
                    accessibilityLabel={`Remove ${s}`}
                  >
                    <Text style={styles.skillChipText}>{s}</Text>
                    <Icon name="close" size={14} color={colors.white} style={styles.skillChipIcon} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <Text style={styles.hint}>Tap a suggestion below or type your own skill.</Text>
            )}

            <View style={styles.addSkillRow}>
              <View style={[styles.inputWrap, styles.flex]}>
                <Icon name="add-circle-outline" size={18} color={colors.grayMedium} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={customSkill}
                  onChangeText={setCustomSkill}
                  placeholder="Add a skill, e.g. Forklift"
                  placeholderTextColor={colors.grayMedium}
                  onSubmitEditing={addCustomSkill}
                  returnKeyType="done"
                  autoCapitalize="words"
                />
              </View>
              <TouchableOpacity
                style={[styles.addButton, !customSkill.trim() && styles.addButtonDisabled]}
                onPress={addCustomSkill}
                disabled={!customSkill.trim()}
              >
                <Text style={styles.addButtonText}>Add</Text>
              </TouchableOpacity>
            </View>

            {suggestions.length ? (
              <>
                <Text style={styles.subLabel}>Suggested for you</Text>
                <View style={styles.chips}>
                  {suggestions.map((s) => (
                    <Chip key={s} label={s} icon="add" onPress={() => addSkill(s)} />
                  ))}
                </View>
              </>
            ) : null}
          </Card>

          <Card title="Languages you speak">
            <View style={styles.chips}>
              {languageOptions.map((l) => {
                const selected = draft.languages.includes(l);
                return (
                  <Chip
                    key={l}
                    label={l}
                    selected={selected}
                    icon={selected ? 'checkmark' : undefined}
                    onPress={() => toggleIn('languages', l)}
                  />
                );
              })}
            </View>
          </Card>
        </ScrollView>

        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Button
            title={dirty ? 'Save changes' : 'Done'}
            icon={dirty ? 'checkmark' : undefined}
            onPress={save}
            fullWidth
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  content: {
    padding: 16,
    paddingBottom: 24,
  },
  strengthCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#CFE0FF',
  },
  strengthTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  strengthLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  strengthSub: {
    fontSize: 12,
    color: colors.darkSecondary,
    marginTop: 2,
    maxWidth: 260,
  },
  strengthValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  fill: {
    height: 8,
    borderRadius: 4,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    paddingTop: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
    marginBottom: 2,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  required: {
    color: colors.error,
  },
  labelRight: {
    fontSize: 12,
    color: colors.grayMedium,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.gray,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 8,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  inputWrapMulti: {
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  inputError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  inputDisabled: {
    backgroundColor: colors.backgroundSecondary,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.dark,
    paddingVertical: 12,
  },
  inputMulti: {
    minHeight: 104,
    lineHeight: 21,
  },
  disabledText: {
    flex: 1,
    fontSize: 15,
    color: colors.gray,
  },
  hint: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 6,
    lineHeight: 17,
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
    marginTop: 6,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: -8,
  },
  chipsTight: {
    marginTop: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    marginRight: 8,
    marginBottom: 8,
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
  skillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    paddingRight: 10,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    marginRight: 8,
    marginBottom: 8,
  },
  skillChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.white,
  },
  skillChipIcon: {
    marginLeft: 6,
  },
  addSkillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  addButton: {
    marginLeft: 8,
    height: 48,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonDisabled: {
    backgroundColor: colors.grayMedium,
  },
  addButtonText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 14,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 6,
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: {
    opacity: 0.4,
  },
  stepValue: {
    flex: 1,
    alignItems: 'center',
  },
  stepValueText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.dark,
  },
  stepValueHint: {
    fontSize: 11,
    color: colors.grayMedium,
    marginTop: 1,
  },
  salaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  salaryInput: {
    flex: 1,
  },
  currency: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.gray,
    marginRight: 6,
  },
  unit: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray,
  },
  salaryDash: {
    marginHorizontal: 10,
    fontSize: 13,
    color: colors.gray,
  },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});

export default ProfileEditScreen;
