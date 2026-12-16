import {
  AppNotification,
  Application,
  Conversation,
  Interview,
  User,
} from '../types';
import { daysAgo, daysFromNowAt, hoursAgo, minutesAgo } from './time';

// Fictional demo content that makes a fresh install feel "lived in".
// Built as functions so dates are relative to the moment the user signs in.

export const DEMO_OTP = '1234';

export const buildDemoUser = (phone: string): User => ({
  id: 'u1',
  name: 'Rohan Verma',
  email: 'rohan.verma@example.com',
  phone,
  city: 'Pune, Maharashtra',
  profileStrength: 0, // computed by the store
  skills: ['Delivery', 'Driving', 'Customer Service', 'Navigation'],
  experience: 2.5,
  education: '12th Pass',
  preferredRole: 'Delivery Executive',
  salary: { min: 22, max: 30 },
  languages: ['Hindi', 'Marathi', 'English'],
  gender: 'Male',
  about:
    'Reliable delivery partner with 2.5 years of experience across food and parcel delivery in Pune. Own two-wheeler, knows Kothrud, Baner and Aundh routes well.',
  verificationStatus: 'pending',
  resume: {
    fileName: 'Rohan_Verma_Resume.pdf',
    updatedAt: daysAgo(12),
    summary:
      'Delivery professional with 2.5 years of last-mile experience, 98% on-time rate and 4.8★ customer rating.',
    workHistory: [
      {
        id: 'w1',
        role: 'Delivery Partner',
        company: 'Tiffin Wala Services',
        from: 'Jun 2024',
        to: 'Present',
        description: 'Delivered 40+ lunch orders a day across Kothrud and Karve Nagar.',
      },
      {
        id: 'w2',
        role: 'Store Helper',
        company: 'Sai Kirana Stores',
        from: 'Jan 2023',
        to: 'May 2024',
        description: 'Billing, stock arrangement and home delivery for nearby customers.',
      },
    ],
  },
});

export const buildSeedApplications = (): Application[] => [
  {
    id: 'a1',
    jobId: 'j5',
    status: 'interview',
    appliedAt: daysAgo(6),
    lastUpdated: hoursAgo(20),
    expectedSalary: 32,
    noticePeriod: 'Immediate',
    timeline: [
      { status: 'submitted', at: daysAgo(6) },
      { status: 'viewed', at: daysAgo(5), note: 'Suresh Reddy viewed your profile' },
      { status: 'shortlisted', at: daysAgo(3), note: 'You match 4 of 4 key requirements' },
      { status: 'interview', at: hoursAgo(20), note: 'In-person interview scheduled' },
    ],
  },
  {
    id: 'a2',
    jobId: 'j12',
    status: 'shortlisted',
    appliedAt: daysAgo(4),
    lastUpdated: daysAgo(1),
    expectedSalary: 26,
    noticePeriod: '15 days',
    timeline: [
      { status: 'submitted', at: daysAgo(4) },
      { status: 'viewed', at: daysAgo(2) },
      { status: 'shortlisted', at: daysAgo(1), note: 'Recruiter will call you soon' },
    ],
  },
  {
    id: 'a3',
    jobId: 'j2',
    status: 'viewed',
    appliedAt: daysAgo(2),
    lastUpdated: hoursAgo(10),
    expectedSalary: 22,
    noticePeriod: 'Immediate',
    timeline: [
      { status: 'submitted', at: daysAgo(2) },
      { status: 'viewed', at: hoursAgo(10) },
    ],
  },
  {
    id: 'a4',
    jobId: 'j17',
    status: 'rejected',
    appliedAt: daysAgo(14),
    lastUpdated: daysAgo(9),
    timeline: [
      { status: 'submitted', at: daysAgo(14) },
      { status: 'viewed', at: daysAgo(12) },
      { status: 'rejected', at: daysAgo(9), note: 'Position filled. Keep applying!' },
    ],
  },
];

export const buildSeedInterviews = (): Interview[] => [
  {
    id: 'i1',
    applicationId: 'a1',
    jobId: 'j5',
    scheduledAt: daysFromNowAt(1, 11, 0),
    durationMins: 30,
    type: 'in-person',
    round: 'Driving test & HR round',
    recruiterId: 'r5',
    location: 'Vayu Cabs Hub, Plot 14, Baner Road, Pune',
    status: 'pending',
    preparationNotes: [
      'Carry original driving licence and Aadhaar card',
      'Bring 2 passport-size photos',
      'Reach 15 minutes early for the road test',
      'Be ready to talk about the routes you know best',
    ],
  },
];

export const buildSeedConversations = (): Conversation[] => [
  {
    id: 'c1',
    recruiterId: 'r5',
    jobId: 'j5',
    messages: [
      { id: 'c1m1', conversationId: 'c1', senderId: 'r5', text: 'Hi Rohan, thanks for applying for the Cab Driver role.', timestamp: daysAgo(3), read: true },
      { id: 'c1m2', conversationId: 'c1', senderId: 'me', text: 'Thank you sir. I have 2.5 years of driving experience in Pune.', timestamp: daysAgo(3), read: true },
      { id: 'c1m3', conversationId: 'c1', senderId: 'r5', text: 'Great. We would like to call you for a driving test and HR round.', timestamp: hoursAgo(20), read: true },
      { id: 'c1m4', conversationId: 'c1', senderId: 'r5', text: 'Your interview is scheduled for tomorrow at 11:00 AM at our Baner hub. Please confirm from the Applied tab.', timestamp: minutesAgo(35), read: false },
    ],
  },
  {
    id: 'c2',
    recruiterId: 'r12',
    jobId: 'j12',
    messages: [
      { id: 'c2m1', conversationId: 'c2', senderId: 'r12', text: 'Hello Rohan! Your profile is shortlisted for Field Sales Executive.', timestamp: daysAgo(1), read: true },
      { id: 'c2m2', conversationId: 'c2', senderId: 'r12', text: 'Can you share your updated resume? We will call you this week.', timestamp: hoursAgo(5), read: false },
    ],
  },
  {
    id: 'c3',
    recruiterId: 'r2',
    jobId: 'j2',
    messages: [
      { id: 'c3m1', conversationId: 'c3', senderId: 'me', text: 'Hello ma’am, is night shift compulsory for this role?', timestamp: daysAgo(2), read: true },
      { id: 'c3m2', conversationId: 'c3', senderId: 'r2', text: 'Shifts rotate every month. Cab facility is provided for night shifts.', timestamp: daysAgo(2), read: true },
    ],
  },
  {
    id: 'c4',
    recruiterId: 'r1',
    jobId: 'j1',
    messages: [
      { id: 'c4m1', conversationId: 'c4', senderId: 'r1', text: 'Namaste Rohan! We have 15 openings for Delivery Executive near Kothrud — 1.2 km from you. Interested?', timestamp: daysAgo(4), read: true },
    ],
  },
];

export const buildSeedNotifications = (): AppNotification[] => [
  {
    id: 'n1',
    type: 'interview',
    title: 'Interview scheduled',
    body: 'Vayu Cabs has scheduled your driving test & HR round for tomorrow, 11:00 AM.',
    createdAt: minutesAgo(30),
    read: false,
    interviewId: 'i1',
    applicationId: 'a1',
    jobId: 'j5',
  },
  {
    id: 'n2',
    type: 'message',
    title: 'New message from Sana Qureshi',
    body: '“Can you share your updated resume? We will call you this week.”',
    createdAt: hoursAgo(5),
    read: false,
    conversationId: 'c2',
  },
  {
    id: 'n3',
    type: 'job',
    title: '3 new delivery jobs near you',
    body: 'Based on your skills in Delivery & Driving, 3 new jobs were posted within 5 km.',
    createdAt: hoursAgo(2),
    read: false,
    jobId: 'j1',
  },
  {
    id: 'n4',
    type: 'application',
    title: 'You’re shortlisted!',
    body: 'Sutra Fashion House shortlisted you for Field Sales Executive.',
    createdAt: daysAgo(1),
    read: true,
    applicationId: 'a2',
    jobId: 'j12',
  },
  {
    id: 'n5',
    type: 'profile',
    title: '5 recruiters viewed your profile',
    body: 'Pragati BPO Services and 4 others viewed your profile this week. Verify your profile to get 3x more calls.',
    createdAt: daysAgo(2),
    read: true,
  },
  {
    id: 'n6',
    type: 'application',
    title: 'Application update',
    body: 'Packing Helper at Sahyadri Warehousing: the position has been filled.',
    createdAt: daysAgo(9),
    read: true,
    applicationId: 'a4',
    jobId: 'j17',
  },
];

export const SEED_SAVED_JOB_IDS = ['j1', 'j11', 'j14'];
