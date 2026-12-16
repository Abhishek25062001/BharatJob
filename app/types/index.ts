export type LanguageCode = 'hi' | 'en' | 'ta' | 'te' | 'bn' | 'mr' | 'kn' | 'ml';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  profilePicture?: string;
  profileStrength: number;
  skills: string[];
  /** Total experience in years (decimals allowed, e.g. 2.5) */
  experience: number;
  education: string;
  preferredRole?: string;
  salary?: {
    min: number;
    max: number;
  };
  languages: string[];
  about?: string;
  gender?: 'Male' | 'Female' | 'Other';
  verificationStatus?: 'verified' | 'pending' | 'unverified';
  resume?: Resume;
}

export interface Resume {
  fileName: string;
  updatedAt: string; // ISO
  summary: string;
  workHistory: WorkHistoryItem[];
}

export interface WorkHistoryItem {
  id: string;
  role: string;
  company: string;
  from: string; // e.g. "Jan 2023"
  to: string; // e.g. "Present"
  description?: string;
}

export type JobCategory =
  | 'Delivery'
  | 'Driver'
  | 'Sales'
  | 'BPO / Support'
  | 'IT & Software'
  | 'Office Admin'
  | 'Warehouse'
  | 'Retail'
  | 'Healthcare'
  | 'Security'
  | 'Hospitality'
  | 'Technician'
  | 'Work from Home';

export type JobType = 'Full-time' | 'Part-time' | 'Contract' | 'Remote';
export type Shift = 'Day Shift' | 'Night Shift' | 'Rotational';

export interface Job {
  id: string;
  title: string;
  company: string;
  /** Hex colour used for the company's letter logo tile */
  companyColor: string;
  category: JobCategory;
  location: string;
  city: string;
  salary: {
    /** Monthly salary in thousands of rupees, e.g. 25 = ₹25,000 */
    min: number;
    max: number;
    currency: string;
  };
  jobType: JobType;
  description: string;
  requirements: string[];
  benefits: string[];
  skills: string[];
  experienceLevel: string;
  /** Minimum years of experience, 0 = freshers welcome */
  minExperience: number;
  /** ISO date the job was posted */
  postedAt: string;
  isVerified: boolean;
  distance?: number;
  shift?: Shift;
  openings: number;
  applicants: number;
  recruiterId: string;
  education: string;
  languages: string[];
  isUrgent?: boolean;
}

export interface Recruiter {
  id: string;
  name: string;
  role: string;
  company: string;
  color: string;
  isOnline: boolean;
}

export type ApplicationStatus =
  | 'submitted'
  | 'viewed'
  | 'shortlisted'
  | 'interview'
  | 'offered'
  | 'rejected'
  | 'withdrawn';

export interface ApplicationEvent {
  status: ApplicationStatus;
  at: string; // ISO
  note?: string;
}

export interface Application {
  id: string;
  jobId: string;
  status: ApplicationStatus;
  appliedAt: string; // ISO
  lastUpdated: string; // ISO
  coverNote?: string;
  expectedSalary?: number; // thousands per month
  noticePeriod?: string;
  timeline: ApplicationEvent[];
}

export type InterviewType = 'video' | 'call' | 'in-person';
export type InterviewStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';

export interface Interview {
  id: string;
  applicationId: string;
  jobId: string;
  /** ISO date-time of the interview slot */
  scheduledAt: string;
  durationMins: number;
  type: InterviewType;
  round: string;
  recruiterId: string;
  location?: string;
  meetingLink?: string;
  status: InterviewStatus;
  preparationNotes: string[];
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  /** 'me' for the signed-in user, otherwise the recruiter id */
  senderId: string;
  text: string;
  attachment?: {
    name: string;
    type: 'pdf' | 'image' | 'document';
    sizeKb: number;
  };
  timestamp: string; // ISO
  read: boolean;
}

export interface Conversation {
  id: string;
  recruiterId: string;
  jobId?: string;
  messages: ChatMessage[];
}

export type NotificationType = 'interview' | 'message' | 'job' | 'application' | 'profile';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string; // ISO
  read: boolean;
  /** Optional deep-link target */
  jobId?: string;
  applicationId?: string;
  conversationId?: string;
  interviewId?: string;
}

// Kept for backwards compatibility with older screens
export type Message = ChatMessage;
