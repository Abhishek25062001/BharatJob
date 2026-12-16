import { ApplicationStatus } from '../types';
import { colors } from '../theme/colors';

/** 25 -> "₹25,000" (salary values are stored in thousands) */
export const rupees = (thousands: number) =>
  '₹' + Math.round(thousands * 1000).toLocaleString('en-IN');

/** { min: 22, max: 30 } -> "₹22k – 30k / month" */
export const formatSalary = (salary: { min: number; max: number }, suffix = ' / month') =>
  `₹${salary.min}k – ${salary.max}k${suffix}`;

export const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr${hours > 1 ? 's' : ''} ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  const weeks = Math.round(days / 7);
  if (weeks < 5) return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  return formatDate(iso);
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "16 Dec 2026" */
export const formatDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/** "11:00 AM" */
export const formatTime = (iso: string) => {
  const d = new Date(iso);
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m.toString().padStart(2, '0')} ${ampm}`;
};

/** "Thu, 17 Dec" */
export const formatDayShort = (iso: string) => {
  const d = new Date(iso);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

/** "Today", "Tomorrow", or "Thu, 17 Dec" */
export const relativeDay = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOf(d) - startOf(today)) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  return formatDayShort(iso);
};

/** Time for chat bubbles / inbox rows: "10:45 AM" today, otherwise "Yesterday" / "12 Dec" */
export const chatTime = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return formatTime(iso);
  const rel = relativeDay(iso);
  if (rel === 'Yesterday') return rel;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

export const STATUS_META: Record<
  ApplicationStatus,
  { label: string; color: string; bg: string; icon: string }
> = {
  submitted: { label: 'Applied', color: colors.info, bg: '#EFF6FF', icon: 'paper-plane' },
  viewed: { label: 'Viewed', color: '#7C3AED', bg: '#F5F3FF', icon: 'eye' },
  shortlisted: { label: 'Shortlisted', color: colors.warning, bg: '#FFFBEB', icon: 'star' },
  interview: { label: 'Interview', color: colors.success, bg: '#ECFDF5', icon: 'calendar' },
  offered: { label: 'Offer received', color: '#059669', bg: '#D1FAE5', icon: 'trophy' },
  rejected: { label: 'Not selected', color: colors.error, bg: '#FEF2F2', icon: 'close-circle' },
  withdrawn: { label: 'Withdrawn', color: colors.gray, bg: colors.grayLight, icon: 'arrow-undo' },
};

/** Ordered pipeline used for the progress tracker */
export const STATUS_PIPELINE: ApplicationStatus[] = ['submitted', 'viewed', 'shortlisted', 'interview', 'offered'];
