import { Job, JobCategory, JobType, Shift, User } from '../types';

export type ExperienceFilter = 'any' | 'fresher' | '1-3' | '3+';
export type SortOption = 'relevant' | 'newest' | 'salary' | 'distance';

export interface JobFilters {
  categories: JobCategory[];
  city: string | null;
  /** Minimum monthly salary in thousands (0 = any) */
  minSalary: number;
  jobTypes: JobType[];
  shift: Shift | null;
  experience: ExperienceFilter;
  verifiedOnly: boolean;
}

export const EMPTY_FILTERS: JobFilters = {
  categories: [],
  city: null,
  minSalary: 0,
  jobTypes: [],
  shift: null,
  experience: 'any',
  verifiedOnly: false,
};

export const SORT_LABELS: Record<SortOption, string> = {
  relevant: 'Most relevant',
  newest: 'Newest first',
  salary: 'Highest salary',
  distance: 'Nearest first',
};

export const countActiveFilters = (f: JobFilters) =>
  f.categories.length +
  (f.city ? 1 : 0) +
  (f.minSalary > 0 ? 1 : 0) +
  f.jobTypes.length +
  (f.shift ? 1 : 0) +
  (f.experience !== 'any' ? 1 : 0) +
  (f.verifiedOnly ? 1 : 0);

/** How well a job matches the user's profile, 0–100. */
export const matchScore = (job: Job, user: User | null): number => {
  if (!user) return 50;
  const userSkills = user.skills.map((s) => s.toLowerCase());
  const overlap = job.skills.filter((s) => userSkills.includes(s.toLowerCase())).length;
  let score = 35 + Math.min(overlap, 3) * 15;
  if (user.city && user.city.toLowerCase().includes(job.city.toLowerCase())) score += 10;
  if (job.city === 'Remote') score += 5;
  if (user.experience >= job.minExperience) score += 8;
  else score -= 10;
  if (user.preferredRole && job.title.toLowerCase().includes(user.preferredRole.toLowerCase().split(' ')[0])) {
    score += 7;
  }
  return Math.max(10, Math.min(98, score));
};

const matchesQuery = (job: Job, q: string) => {
  if (!q) return true;
  const needle = q.toLowerCase();
  return (
    job.title.toLowerCase().includes(needle) ||
    job.company.toLowerCase().includes(needle) ||
    job.category.toLowerCase().includes(needle) ||
    job.location.toLowerCase().includes(needle) ||
    job.skills.some((s) => s.toLowerCase().includes(needle))
  );
};

export const searchJobs = (
  jobs: Job[],
  opts: { query?: string; location?: string; filters?: JobFilters; sort?: SortOption; user?: User | null },
): Job[] => {
  const { query = '', location = '', filters = EMPTY_FILTERS, sort = 'relevant', user = null } = opts;
  const loc = location.trim().toLowerCase();

  const result = jobs.filter((job) => {
    if (!matchesQuery(job, query.trim())) return false;
    if (loc && !job.location.toLowerCase().includes(loc) && !job.city.toLowerCase().includes(loc)) return false;
    if (filters.categories.length && !filters.categories.includes(job.category)) return false;
    if (filters.city && job.city !== filters.city) return false;
    if (filters.minSalary && job.salary.max < filters.minSalary) return false;
    if (filters.jobTypes.length && !filters.jobTypes.includes(job.jobType)) return false;
    if (filters.shift && job.shift !== filters.shift) return false;
    if (filters.verifiedOnly && !job.isVerified) return false;
    if (filters.experience === 'fresher' && job.minExperience > 0) return false;
    if (filters.experience === '1-3' && (job.minExperience < 1 || job.minExperience > 3)) return false;
    if (filters.experience === '3+' && job.minExperience < 3) return false;
    return true;
  });

  const sorted = [...result];
  switch (sort) {
    case 'newest':
      sorted.sort((a, b) => b.postedAt.localeCompare(a.postedAt));
      break;
    case 'salary':
      sorted.sort((a, b) => b.salary.max - a.salary.max);
      break;
    case 'distance':
      sorted.sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999));
      break;
    default:
      sorted.sort((a, b) => matchScore(b, user) - matchScore(a, user));
  }
  return sorted;
};

/** Top picks for the home screen, ranked by match score then freshness. */
export const recommendedJobs = (jobs: Job[], user: User | null, limit = 5) =>
  [...jobs]
    .sort((a, b) => matchScore(b, user) - matchScore(a, user) || b.postedAt.localeCompare(a.postedAt))
    .slice(0, limit);

/** Jobs within `km` of the user (ignores remote jobs). */
export const nearbyJobs = (jobs: Job[], km = 5) =>
  jobs.filter((j) => j.distance !== undefined && j.distance <= km).sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
