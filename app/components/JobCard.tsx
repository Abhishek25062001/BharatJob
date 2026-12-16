import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Job } from '../types';
import { colors, radius, shadow } from '../theme/colors';
import { useJobsStore, findApplicationForJob } from '../store/jobsStore';
import { formatSalary, timeAgo } from '../utils/format';
import { CompanyLogo } from './Avatar';
import { Icon } from './Icon';

interface JobCardProps {
  job: Job;
  /** Called when the card (or Quick Apply) is pressed – usually opens Job Details */
  onPress: (job: Job) => void;
  /** Optional "% match" badge */
  matchPercent?: number;
  /** Smaller card used in horizontal carousels */
  compact?: boolean;
}

/**
 * Job listing card. Reads saved/applied state from the jobs store, so the
 * heart and the "Applied" badge stay in sync everywhere the card is shown.
 */
export const JobCard: React.FC<JobCardProps> = ({ job, onPress, matchPercent, compact = false }) => {
  const isSaved = useJobsStore((s) => s.savedJobIds.includes(job.id));
  const toggleSave = useJobsStore((s) => s.toggleSave);
  const applied = useJobsStore((s) => !!findApplicationForJob(s.applications, job.id));

  return (
    <TouchableOpacity
      style={[styles.container, compact && styles.compact]}
      onPress={() => onPress(job)}
      activeOpacity={0.85}
    >
      <View style={styles.header}>
        <CompanyLogo company={job.company} color={job.companyColor} size={compact ? 40 : 46} />
        <View style={styles.titleSection}>
          <Text style={styles.jobTitle} numberOfLines={compact ? 1 : 2}>
            {job.title}
          </Text>
          <View style={styles.companyRow}>
            <Text style={styles.company} numberOfLines={1}>
              {job.company}
            </Text>
            {job.isVerified && (
              <Icon name="checkmark-circle" size={14} color={colors.primary} style={styles.verified} />
            )}
          </View>
        </View>
        <TouchableOpacity
          onPress={() => toggleSave(job.id)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel={isSaved ? 'Remove from saved jobs' : 'Save job'}
        >
          <Icon
            name={isSaved ? 'heart' : 'heart-outline'}
            size={22}
            color={isSaved ? colors.error : colors.grayMedium}
          />
        </TouchableOpacity>
      </View>

      <Text style={styles.salary}>{formatSalary(job.salary)}</Text>

      <View style={styles.metaRow}>
        <Icon name="location-outline" size={14} color={colors.gray} />
        <Text style={styles.metaText} numberOfLines={1}>
          {job.location}
          {job.distance !== undefined ? ` · ${job.distance} km` : ''}
        </Text>
      </View>

      <View style={styles.tags}>
        {job.isUrgent && (
          <View style={[styles.tag, styles.urgentTag]}>
            <Icon name="flash" size={11} color={colors.accent} />
            <Text style={[styles.tagText, { color: colors.accent }]}>Urgent</Text>
          </View>
        )}
        <View style={styles.tag}>
          <Text style={styles.tagText}>{job.jobType}</Text>
        </View>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{job.experienceLevel}</Text>
        </View>
        {!compact && job.shift && (
          <View style={styles.tag}>
            <Text style={styles.tagText}>{job.shift}</Text>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <View style={styles.footerLeft}>
          <Text style={styles.posted}>{timeAgo(job.postedAt)}</Text>
          {matchPercent !== undefined && (
            <View style={styles.match}>
              <Icon name="sparkles" size={11} color={colors.success} />
              <Text style={styles.matchText}>{matchPercent}% match</Text>
            </View>
          )}
        </View>
        {applied ? (
          <View style={styles.appliedBadge}>
            <Icon name="checkmark-done" size={14} color={colors.success} />
            <Text style={styles.appliedText}>Applied</Text>
          </View>
        ) : (
          <TouchableOpacity style={styles.applyButton} onPress={() => onPress(job)}>
            <Text style={styles.applyText}>Quick Apply</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  compact: {
    width: 280,
    marginRight: 12,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleSection: {
    flex: 1,
    marginHorizontal: 12,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
    lineHeight: 21,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  company: {
    fontSize: 13,
    color: colors.gray,
    flexShrink: 1,
  },
  verified: {
    marginLeft: 4,
  },
  salary: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.success,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  metaText: {
    fontSize: 13,
    color: colors.gray,
    marginLeft: 4,
    flex: 1,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.grayLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
    gap: 3,
  },
  urgentTag: {
    backgroundColor: colors.accentLight,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  posted: {
    fontSize: 12,
    color: colors.grayMedium,
  },
  match: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
    gap: 3,
  },
  matchText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },
  applyButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  applyText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 13,
  },
  appliedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.sm,
    backgroundColor: colors.successLight,
  },
  appliedText: {
    color: colors.success,
    fontWeight: '700',
    fontSize: 13,
  },
});
