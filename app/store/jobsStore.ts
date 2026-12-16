import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Application, ApplicationStatus, Interview, Job } from '../types';
import { JOBS, getJob as findJob } from '../data/jobs';
import {
  SEED_SAVED_JOB_IDS,
  buildSeedApplications,
  buildSeedInterviews,
} from '../data/seed';
import { appStorage, newId } from './storage';
import { useNotificationsStore } from './notificationsStore';
import { simulateRecruiterMessage, useInboxStore } from './inboxStore';

export interface ApplyDetails {
  coverNote?: string;
  expectedSalary?: number; // thousands / month
  noticePeriod?: string;
}

interface JobsState {
  /** The full job catalogue (static demo data, never persisted) */
  jobs: Job[];
  savedJobIds: string[];
  applications: Application[];
  interviews: Interview[];
  recentSearches: string[];

  getJob: (id: string) => Job | undefined;
  toggleSave: (jobId: string) => void;
  applyToJob: (jobId: string, details?: ApplyDetails) => Application;
  withdrawApplication: (applicationId: string) => void;
  confirmInterview: (interviewId: string) => void;
  rescheduleInterview: (interviewId: string, scheduledAt: string) => void;
  cancelInterview: (interviewId: string) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  reset: () => void;
}

const pushStatus = (
  app: Application,
  status: ApplicationStatus,
  note?: string,
): Application => {
  const at = new Date().toISOString();
  return { ...app, status, lastUpdated: at, timeline: [...app.timeline, { status, at, note }] };
};

export const useJobsStore = create<JobsState>()(
  persist(
    (set, get) => ({
      jobs: JOBS,
      savedJobIds: SEED_SAVED_JOB_IDS,
      applications: buildSeedApplications(),
      interviews: buildSeedInterviews(),
      recentSearches: ['Delivery', 'Driver near Baner', 'Work from home'],

      getJob: (id) => findJob(id),

      toggleSave: (jobId) =>
        set((s) => ({
          savedJobIds: s.savedJobIds.includes(jobId)
            ? s.savedJobIds.filter((id) => id !== jobId)
            : [jobId, ...s.savedJobIds],
        })),

      applyToJob: (jobId, details = {}) => {
        const existing = get().applications.find(
          (a) => a.jobId === jobId && a.status !== 'withdrawn',
        );
        if (existing) return existing;

        const now = new Date().toISOString();
        const application: Application = {
          id: newId('a'),
          jobId,
          status: 'submitted',
          appliedAt: now,
          lastUpdated: now,
          coverNote: details.coverNote,
          expectedSalary: details.expectedSalary,
          noticePeriod: details.noticePeriod,
          timeline: [{ status: 'submitted', at: now }],
        };
        set((s) => ({ applications: [application, ...s.applications] }));

        const job = findJob(jobId);
        if (job) {
          useNotificationsStore.getState().add({
            type: 'application',
            title: 'Application sent',
            body: `Your application for ${job.title} at ${job.company} was sent to the recruiter.`,
            applicationId: application.id,
            jobId,
          });

          // Demo simulation: the recruiter opens the application a few seconds later
          // and sends a message, so the full loop can be seen without a backend.
          setTimeout(() => {
            const current = get().applications.find((a) => a.id === application.id);
            if (!current || current.status !== 'submitted') return;
            set((s) => ({
              applications: s.applications.map((a) =>
                a.id === application.id ? pushStatus(a, 'viewed', 'The recruiter viewed your application') : a,
              ),
            }));
            useNotificationsStore.getState().add({
              type: 'application',
              title: 'Recruiter viewed your application',
              body: `${job.company} viewed your application for ${job.title}.`,
              applicationId: application.id,
              jobId,
            });
          }, 8000);

          setTimeout(() => {
            const current = get().applications.find((a) => a.id === application.id);
            if (!current || current.status === 'withdrawn') return;
            simulateRecruiterMessage(
              job.recruiterId,
              jobId,
              `Hi! Thanks for applying for ${job.title}. Your profile looks good — when are you available for a quick call?`,
            );
          }, 15000);
        }
        return application;
      },

      withdrawApplication: (applicationId) =>
        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === applicationId ? pushStatus(a, 'withdrawn', 'You withdrew this application') : a,
          ),
          interviews: s.interviews.map((i) =>
            i.applicationId === applicationId ? { ...i, status: 'cancelled' } : i,
          ),
        })),

      confirmInterview: (interviewId) => {
        const interview = get().interviews.find((i) => i.id === interviewId);
        set((s) => ({
          interviews: s.interviews.map((i) =>
            i.id === interviewId ? { ...i, status: 'confirmed' } : i,
          ),
        }));
        if (interview) {
          const inbox = useInboxStore.getState();
          const convoId = inbox.getOrCreateConversation(interview.recruiterId, interview.jobId);
          inbox.receiveMessage(convoId, 'Thanks for confirming! See you at the interview. All the best 👍');
        }
      },

      rescheduleInterview: (interviewId, scheduledAt) =>
        set((s) => ({
          interviews: s.interviews.map((i) =>
            i.id === interviewId ? { ...i, scheduledAt, status: 'pending' } : i,
          ),
        })),

      cancelInterview: (interviewId) =>
        set((s) => ({
          interviews: s.interviews.map((i) =>
            i.id === interviewId ? { ...i, status: 'cancelled' } : i,
          ),
        })),

      addRecentSearch: (query) => {
        const q = query.trim();
        if (!q) return;
        set((s) => ({
          recentSearches: [q, ...s.recentSearches.filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, 6),
        }));
      },
      clearRecentSearches: () => set({ recentSearches: [] }),

      reset: () =>
        set({
          savedJobIds: SEED_SAVED_JOB_IDS,
          applications: buildSeedApplications(),
          interviews: buildSeedInterviews(),
          recentSearches: [],
        }),
    }),
    {
      name: 'bj-jobs',
      storage: appStorage,
      version: 1,
      // The catalogue always comes from code, only user data is saved.
      partialize: (s) => ({
        savedJobIds: s.savedJobIds,
        applications: s.applications,
        interviews: s.interviews,
        recentSearches: s.recentSearches,
      }),
    },
  ),
);

// ---- Helpers -------------------------------------------------------------

/** The active (not withdrawn) application for a job, if any. */
export const findApplicationForJob = (applications: Application[], jobId: string) =>
  applications.find((a) => a.jobId === jobId && a.status !== 'withdrawn');

export const findInterviewForApplication = (interviews: Interview[], applicationId: string) =>
  interviews.find((i) => i.applicationId === applicationId && i.status !== 'cancelled');

/** Upcoming (not cancelled/completed) interviews, soonest first. */
export const upcomingInterviews = (interviews: Interview[]) =>
  interviews
    .filter((i) => i.status === 'pending' || i.status === 'confirmed')
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
