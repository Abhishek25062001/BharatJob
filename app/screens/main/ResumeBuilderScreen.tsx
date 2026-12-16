import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreventRemove } from '@react-navigation/native';

import { Button } from '../../components/Button';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { RootScreenProps } from '../../navigation/types';
import { newId } from '../../store/storage';
import { useAuthStore } from '../../store/authStore';
import { colors, radius, shadow } from '../../theme/colors';
import { User, WorkHistoryItem } from '../../types';
import { formatDate, timeAgo } from '../../utils/format';

const SUMMARY_MAX = 400;

type Tab = 'edit' | 'preview';

interface EntryForm {
  role: string;
  company: string;
  from: string;
  to: string;
  current: boolean;
  description: string;
}

const EMPTY_FORM: EntryForm = { role: '', company: '', from: '', to: '', current: false, description: '' };

const resumeFileName = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? 'My';
  const last = parts.length > 1 ? parts[parts.length - 1] : '';
  return last ? `${first}_${last}_Resume.pdf` : `${first}_Resume.pdf`;
};

const experienceText = (years: number) =>
  years === 0 ? 'Fresher' : `${years} ${years === 1 ? 'year' : 'years'} of experience`;

const suggestedSummary = (u: User) => {
  const role = u.preferredRole || 'Hard-working professional';
  const exp = u.experience > 0 ? ` with ${u.experience} ${u.experience === 1 ? 'year' : 'years'} of experience` : '';
  const city = u.city ? ` in ${u.city.split(',')[0]}` : '';
  const skills = u.skills.length ? ` Skilled in ${u.skills.slice(0, 3).join(', ')}.` : '';
  const langs = u.languages.length ? ` Speaks ${u.languages.join(', ')}.` : '';
  return `${role}${exp}${city}.${skills}${langs} Punctual, honest and ready to join immediately.`;
};

const buildPlainText = (u: User, summary: string, work: WorkHistoryItem[]) => {
  const lines: string[] = [u.name.toUpperCase()];
  if (u.preferredRole) lines.push(u.preferredRole);
  lines.push([u.phone, u.email, u.city].filter(Boolean).join(' | '));
  if (summary.trim()) lines.push('', 'SUMMARY', summary.trim());
  if (work.length) {
    lines.push('', 'EXPERIENCE');
    work.forEach((w) => {
      lines.push(`• ${w.role} — ${w.company} (${w.from} – ${w.to})`);
      if (w.description) lines.push(`  ${w.description}`);
    });
  }
  if (u.skills.length) lines.push('', 'SKILLS', u.skills.join(', '));
  if (u.education) lines.push('', 'EDUCATION', u.education);
  if (u.languages.length) lines.push('', 'LANGUAGES', u.languages.join(', '));
  lines.push('', 'Created with BharatJobs');
  return lines.join('\n');
};

const ResumeBuilderScreen = ({ navigation }: RootScreenProps<'ResumeBuilder'>) => {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);

  const [tab, setTab] = useState<Tab>('edit');
  const [summary, setSummary] = useState(user?.resume?.summary ?? '');
  const [work, setWork] = useState<WorkHistoryItem[]>(user?.resume?.workHistory ?? []);
  const [baseline, setBaseline] = useState(() =>
    JSON.stringify({ summary: user?.resume?.summary ?? '', work: user?.resume?.workHistory ?? [] }),
  );

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EntryForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const dirty = JSON.stringify({ summary, work }) !== baseline;

  usePreventRemove(dirty, ({ data }) => {
    Alert.alert('Discard changes?', 'Your resume has unsaved changes.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  if (!user) return null;

  const fileName = resumeFileName(user.name);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalVisible(true);
  };

  const openEdit = (item: WorkHistoryItem) => {
    setEditingId(item.id);
    setForm({
      role: item.role,
      company: item.company,
      from: item.from,
      to: item.to === 'Present' ? '' : item.to,
      current: item.to === 'Present',
      description: item.description ?? '',
    });
    setFormError(null);
    setModalVisible(true);
  };

  const saveEntry = () => {
    if (!form.role.trim() || !form.company.trim() || !form.from.trim()) {
      setFormError('Job title, company and start date are required.');
      return;
    }
    if (!form.current && !form.to.trim()) {
      setFormError('Add an end date, or turn on “I currently work here”.');
      return;
    }
    const entry: WorkHistoryItem = {
      id: editingId ?? newId('w'),
      role: form.role.trim(),
      company: form.company.trim(),
      from: form.from.trim(),
      to: form.current ? 'Present' : form.to.trim(),
      description: form.description.trim() || undefined,
    };
    setWork((list) =>
      editingId ? list.map((w) => (w.id === editingId ? entry : w)) : [entry, ...list],
    );
    setModalVisible(false);
  };

  const removeEntry = (item: WorkHistoryItem) =>
    Alert.alert('Remove experience?', `${item.role} at ${item.company} will be removed from your resume.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => setWork((l) => l.filter((w) => w.id !== item.id)) },
    ]);

  const writeSummary = () => {
    const next = suggestedSummary(user);
    if (!summary.trim()) {
      setSummary(next.slice(0, SUMMARY_MAX));
      return;
    }
    Alert.alert('Replace your summary?', 'We’ll write a new summary from your profile details.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Replace', onPress: () => setSummary(next.slice(0, SUMMARY_MAX)) },
    ]);
  };

  const save = () => {
    if (!summary.trim()) {
      Alert.alert('Add a summary', 'Write 2–3 lines about yourself so recruiters know what you’re good at.');
      setTab('edit');
      return;
    }
    updateUser({
      resume: {
        fileName,
        updatedAt: new Date().toISOString(),
        summary: summary.trim(),
        workHistory: work,
      },
    });
    setBaseline(JSON.stringify({ summary: summary.trim(), work }));
    setSummary(summary.trim());
    Alert.alert('Resume saved', `${fileName} is ready. Recruiters can see it when you apply or share it in chat.`);
  };

  const share = () =>
    Share.share({ title: fileName, message: buildPlainText(user, summary, work) }).catch(() => undefined);

  const renderEditor = () => (
    <>
      <View style={styles.fileCard}>
        <View style={styles.fileIcon}>
          <Icon name="document-text" size={24} color={colors.error} />
          <Text style={styles.fileExt}>PDF</Text>
        </View>
        <View style={styles.fileText}>
          <Text style={styles.fileName} numberOfLines={1}>
            {user.resume?.fileName ?? fileName}
          </Text>
          <Text style={styles.fileMeta}>
            {dirty
              ? 'Unsaved changes'
              : user.resume
              ? `Saved ${formatDate(user.resume.updatedAt)}`
              : 'Not saved yet'}
          </Text>
        </View>
        <TouchableOpacity style={styles.previewLink} onPress={() => setTab('preview')}>
          <Text style={styles.linkText}>Preview</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Professional summary</Text>
          <TouchableOpacity style={styles.inlineAction} onPress={writeSummary} hitSlop={8}>
            <Icon name="sparkles" size={14} color={colors.primary} />
            <Text style={styles.linkText}> Write it for me</Text>
          </TouchableOpacity>
        </View>
        <TextInput
          style={styles.summaryInput}
          value={summary}
          onChangeText={(v) => setSummary(v.slice(0, SUMMARY_MAX))}
          placeholder="2–3 lines about your experience, strengths and the work you want."
          placeholderTextColor={colors.grayMedium}
          multiline
          maxLength={SUMMARY_MAX}
          textAlignVertical="top"
        />
        <Text style={styles.counter}>
          {summary.length}/{SUMMARY_MAX}
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Work experience</Text>
          <Text style={styles.cardCount}>{work.length}</Text>
        </View>
        {work.length === 0 ? (
          <Text style={styles.emptyText}>
            No work history yet. Helper, part-time or family-business work counts too.
          </Text>
        ) : (
          work.map((w, i) => (
            <View key={w.id} style={[styles.entry, i > 0 && styles.entryBorder]}>
              <View style={styles.entryIcon}>
                <Icon name="briefcase-outline" size={18} color={colors.primary} />
              </View>
              <View style={styles.entryBody}>
                <Text style={styles.entryRole}>{w.role}</Text>
                <Text style={styles.entryCompany}>{w.company}</Text>
                <Text style={styles.entryDates}>
                  {w.from} – {w.to}
                </Text>
                {w.description ? <Text style={styles.entryDesc}>{w.description}</Text> : null}
              </View>
              <View style={styles.entryActions}>
                <TouchableOpacity
                  style={styles.iconButton}
                  onPress={() => openEdit(w)}
                  accessibilityLabel={`Edit ${w.role}`}
                >
                  <Icon name="create-outline" size={18} color={colors.gray} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.iconButton}
                  onPress={() => removeEntry(w)}
                  accessibilityLabel={`Remove ${w.role}`}
                >
                  <Icon name="trash-outline" size={18} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
        <TouchableOpacity style={styles.addEntry} onPress={openAdd} activeOpacity={0.75}>
          <Icon name="add-circle-outline" size={20} color={colors.primary} />
          <Text style={styles.addEntryText}>Add work experience</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>From your profile</Text>
          <TouchableOpacity onPress={() => navigation.navigate('ProfileEdit')} hitSlop={8}>
            <Text style={styles.linkText}>Edit profile</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.profileNote}>
          Skills, education and languages are added to your resume automatically.
        </Text>
        <View style={styles.profileRow}>
          <Icon name="construct-outline" size={16} color={colors.gray} />
          <Text style={styles.profileRowText} numberOfLines={2}>
            {user.skills.length ? user.skills.join(', ') : 'No skills added'}
          </Text>
        </View>
        <View style={styles.profileRow}>
          <Icon name="school-outline" size={16} color={colors.gray} />
          <Text style={styles.profileRowText}>{user.education || 'Education not added'}</Text>
        </View>
        <View style={styles.profileRow}>
          <Icon name="language-outline" size={16} color={colors.gray} />
          <Text style={styles.profileRowText}>
            {user.languages.length ? user.languages.join(', ') : 'No languages added'}
          </Text>
        </View>
      </View>
    </>
  );

  const renderPreview = () => (
    <View style={styles.paper}>
      <View style={styles.paperAccent} />
      <Text style={styles.paperName}>{user.name}</Text>
      {user.preferredRole ? <Text style={styles.paperRole}>{user.preferredRole}</Text> : null}
      <View style={styles.paperContacts}>
        {user.phone ? (
          <View style={styles.paperContact}>
            <Icon name="call-outline" size={12} color={colors.gray} />
            <Text style={styles.paperContactText}>{user.phone}</Text>
          </View>
        ) : null}
        {user.email ? (
          <View style={styles.paperContact}>
            <Icon name="mail-outline" size={12} color={colors.gray} />
            <Text style={styles.paperContactText}>{user.email}</Text>
          </View>
        ) : null}
        {user.city ? (
          <View style={styles.paperContact}>
            <Icon name="location-outline" size={12} color={colors.gray} />
            <Text style={styles.paperContactText}>{user.city}</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.paperHeading}>Summary</Text>
      <Text style={styles.paperBody}>
        {summary.trim() || 'Add a professional summary in the Edit tab.'}
      </Text>

      <Text style={styles.paperHeading}>Experience · {experienceText(user.experience)}</Text>
      {work.length ? (
        work.map((w) => (
          <View key={w.id} style={styles.paperEntry}>
            <View style={styles.paperEntryTop}>
              <Text style={styles.paperEntryRole}>{w.role}</Text>
              <Text style={styles.paperEntryDates}>
                {w.from} – {w.to}
              </Text>
            </View>
            <Text style={styles.paperEntryCompany}>{w.company}</Text>
            {w.description ? <Text style={styles.paperBody}>{w.description}</Text> : null}
          </View>
        ))
      ) : (
        <Text style={styles.paperBody}>No work history added.</Text>
      )}

      {user.skills.length ? (
        <>
          <Text style={styles.paperHeading}>Skills</Text>
          <View style={styles.paperSkills}>
            {user.skills.map((s) => (
              <View key={s} style={styles.paperSkill}>
                <Text style={styles.paperSkillText}>{s}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      <View style={styles.paperColumns}>
        <View style={styles.paperColumn}>
          <Text style={styles.paperHeading}>Education</Text>
          <Text style={styles.paperBody}>{user.education || '—'}</Text>
        </View>
        <View style={styles.paperColumn}>
          <Text style={styles.paperHeading}>Languages</Text>
          <Text style={styles.paperBody}>{user.languages.join(', ') || '—'}</Text>
        </View>
      </View>

      <Text style={styles.paperFooter}>Created with BharatJobs</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header
        title="My resume"
        subtitle={user.resume ? `Updated ${timeAgo(user.resume.updatedAt).toLowerCase()}` : 'Free resume builder'}
        showBackButton
        onBackPress={() => navigation.goBack()}
        rightActions={[{ icon: 'share-social-outline', onPress: share }]}
      />

      <View style={styles.segmentWrap}>
        <View style={styles.segment}>
          {(['edit', 'preview'] as Tab[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.segmentItem, tab === t && styles.segmentActive]}
              onPress={() => setTab(t)}
            >
              <Icon
                name={t === 'edit' ? 'create-outline' : 'eye-outline'}
                size={16}
                color={tab === t ? colors.primary : colors.gray}
              />
              <Text style={[styles.segmentText, tab === t && styles.segmentTextActive]}>
                {t === 'edit' ? 'Edit' : 'Preview'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {tab === 'edit' ? renderEditor() : renderPreview()}
        </ScrollView>

        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Button
            title="Share"
            icon="share-social-outline"
            variant="outline"
            onPress={share}
            style={styles.shareButton}
          />
          <Button
            title={dirty || !user.resume ? 'Save resume' : 'Saved'}
            icon={dirty || !user.resume ? 'cloud-upload-outline' : 'checkmark'}
            onPress={save}
            style={styles.flex}
          />
        </View>
      </KeyboardAvoidingView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalVisible(false)} hitSlop={8}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{editingId ? 'Edit experience' : 'Add experience'}</Text>
            <TouchableOpacity onPress={saveEntry} hitSlop={8}>
              <Text style={styles.modalSave}>Save</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            contentContainerStyle={[styles.modalContent, { paddingBottom: insets.bottom + 24 }]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {formError ? (
              <View style={styles.formError}>
                <Icon name="alert-circle-outline" size={16} color={colors.error} />
                <Text style={styles.formErrorText}>{formError}</Text>
              </View>
            ) : null}

            <Text style={styles.fieldLabel}>Job title *</Text>
            <TextInput
              style={styles.field}
              value={form.role}
              onChangeText={(v) => setForm((f) => ({ ...f, role: v }))}
              placeholder="e.g. Delivery Partner"
              placeholderTextColor={colors.grayMedium}
              autoCapitalize="words"
            />

            <Text style={styles.fieldLabel}>Company / employer *</Text>
            <TextInput
              style={styles.field}
              value={form.company}
              onChangeText={(v) => setForm((f) => ({ ...f, company: v }))}
              placeholder="e.g. Sai Kirana Stores"
              placeholderTextColor={colors.grayMedium}
              autoCapitalize="words"
            />

            <View style={styles.dateRow}>
              <View style={styles.flex}>
                <Text style={styles.fieldLabel}>From *</Text>
                <TextInput
                  style={styles.field}
                  value={form.from}
                  onChangeText={(v) => setForm((f) => ({ ...f, from: v }))}
                  placeholder="Jan 2023"
                  placeholderTextColor={colors.grayMedium}
                  autoCapitalize="words"
                />
              </View>
              <View style={styles.dateGap} />
              <View style={styles.flex}>
                <Text style={styles.fieldLabel}>To</Text>
                <TextInput
                  style={[styles.field, form.current && styles.fieldDisabled]}
                  value={form.current ? 'Present' : form.to}
                  onChangeText={(v) => setForm((f) => ({ ...f, to: v }))}
                  placeholder="May 2024"
                  placeholderTextColor={colors.grayMedium}
                  editable={!form.current}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>I currently work here</Text>
              <Switch
                value={form.current}
                onValueChange={(v) => setForm((f) => ({ ...f, current: v }))}
                trackColor={{ true: colors.primary, false: colors.border }}
              />
            </View>

            <Text style={styles.fieldLabel}>What did you do? (optional)</Text>
            <TextInput
              style={[styles.field, styles.fieldMulti]}
              value={form.description}
              onChangeText={(v) => setForm((f) => ({ ...f, description: v.slice(0, 240) }))}
              placeholder="e.g. Delivered 40+ orders a day with a 98% on-time rate."
              placeholderTextColor={colors.grayMedium}
              multiline
              textAlignVertical="top"
            />

            <Button
              title={editingId ? 'Update experience' : 'Add to resume'}
              onPress={saveEntry}
              fullWidth
              style={styles.modalButton}
            />
          </ScrollView>
        </View>
      </Modal>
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
  segmentWrap: {
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.grayLight,
    borderRadius: radius.md,
    padding: 4,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 9,
  },
  segmentActive: {
    backgroundColor: colors.white,
    ...shadow.card,
  },
  segmentText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray,
  },
  segmentTextActive: {
    color: colors.primary,
  },
  content: {
    padding: 16,
    paddingBottom: 24,
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fileIcon: {
    width: 46,
    height: 52,
    borderRadius: 10,
    backgroundColor: colors.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileExt: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.error,
    marginTop: -2,
  },
  fileText: {
    flex: 1,
    marginLeft: 12,
  },
  fileName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  fileMeta: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 3,
  },
  previewLink: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
  },
  cardCount: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gray,
    backgroundColor: colors.grayLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  inlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryInput: {
    minHeight: 110,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    paddingTop: 12,
    fontSize: 15,
    lineHeight: 21,
    color: colors.dark,
  },
  counter: {
    alignSelf: 'flex-end',
    fontSize: 12,
    color: colors.grayMedium,
    marginTop: 6,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.gray,
    marginBottom: 4,
  },
  entry: {
    flexDirection: 'row',
    paddingVertical: 12,
  },
  entryBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  entryIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryBody: {
    flex: 1,
    marginLeft: 12,
  },
  entryRole: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  entryCompany: {
    fontSize: 14,
    color: colors.darkSecondary,
    marginTop: 1,
  },
  entryDates: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 2,
  },
  entryDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.gray,
    marginTop: 6,
  },
  entryActions: {
    marginLeft: 6,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundSecondary,
    marginBottom: 6,
  },
  addEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#B3CFFF',
    backgroundColor: colors.primaryLight,
  },
  addEntryText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  profileNote: {
    fontSize: 13,
    color: colors.gray,
    marginBottom: 8,
    lineHeight: 18,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  profileRowText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: colors.darkSecondary,
  },
  paper: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: 22,
    paddingTop: 26,
    overflow: 'hidden',
    ...shadow.raised,
  },
  paperAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    backgroundColor: colors.primary,
  },
  paperName: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.dark,
    letterSpacing: -0.3,
  },
  paperRole: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
    marginTop: 2,
  },
  paperContacts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  paperContact: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 14,
    marginBottom: 4,
  },
  paperContactText: {
    marginLeft: 4,
    fontSize: 12,
    color: colors.gray,
  },
  paperHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginTop: 18,
    marginBottom: 6,
  },
  paperBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.darkSecondary,
  },
  paperEntry: {
    marginBottom: 10,
  },
  paperEntryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  paperEntryRole: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
    marginRight: 8,
  },
  paperEntryDates: {
    fontSize: 11,
    color: colors.gray,
  },
  paperEntryCompany: {
    fontSize: 13,
    fontStyle: 'italic',
    color: colors.gray,
    marginBottom: 3,
  },
  paperSkills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  paperSkill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: colors.grayLight,
    marginRight: 6,
    marginBottom: 6,
  },
  paperSkillText: {
    fontSize: 12,
    color: colors.darkSecondary,
  },
  paperColumns: {
    flexDirection: 'row',
  },
  paperColumn: {
    flex: 1,
    paddingRight: 8,
  },
  paperFooter: {
    marginTop: 22,
    fontSize: 10,
    color: colors.grayMedium,
    textAlign: 'center',
  },
  bottomBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  shareButton: {
    marginRight: 10,
    paddingHorizontal: 18,
  },
  modal: {
    flex: 1,
    backgroundColor: colors.white,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  modalCancel: {
    fontSize: 16,
    color: colors.gray,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.dark,
  },
  modalSave: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  modalContent: {
    padding: 16,
  },
  formError: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.errorLight,
    marginBottom: 4,
  },
  formErrorText: {
    flex: 1,
    marginLeft: 6,
    fontSize: 13,
    color: colors.error,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.darkSecondary,
    marginTop: 14,
    marginBottom: 8,
  },
  field: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colors.dark,
  },
  fieldDisabled: {
    backgroundColor: colors.backgroundSecondary,
    color: colors.gray,
  },
  fieldMulti: {
    minHeight: 96,
    paddingTop: 12,
    lineHeight: 21,
  },
  dateRow: {
    flexDirection: 'row',
  },
  dateGap: {
    width: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  switchLabel: {
    fontSize: 15,
    color: colors.dark,
  },
  modalButton: {
    marginTop: 24,
  },
});

export default ResumeBuilderScreen;
