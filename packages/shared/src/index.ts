// Resume Schema
export interface ContactInfo {
  name: string;
  email: string;
  phone?: string;
  linkedin?: string;
  location?: string;
  website?: string;
}

export interface ExperienceItem {
  company: string;
  title: string;
  dates: string;
  location?: string;
  bullets: string[];
}

export interface EducationItem {
  school: string;
  degree: string;
  field: string;
  dates: string;
  gpa?: string;
}

export interface SkillsSection {
  technical: string[];
  soft: string[];
  tools: string[];
}

export interface ProjectItem {
  name: string;
  description: string;
  technologies?: string[];
  url?: string;
  dates?: string;
}

export interface CertificationItem {
  name: string;
  issuer?: string;
  date?: string;
}

export interface ResumeSchema {
  contact: ContactInfo;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: SkillsSection;
  certifications: CertificationItem[];
  projects: ProjectItem[];
}

// ATS Score
export interface ATSScoreBreakdown {
  keywordMatch: number;      // 30% weight
  formatting: number;        // 20% weight
  quantification: number;    // 20% weight
  completeness: number;      // 15% weight
  readability: number;       // 15% weight
}

export interface ATSScoreReport {
  overallScore: number;
  breakdown: ATSScoreBreakdown;
  topIssues: string[];
  suggestions: string[];
  keywordsFound?: string[];
  keywordsMissing?: string[];
}

// Transform / Alignment
export type ResumeTemplate = 'classic' | 'modern' | 'compact';

export interface AlignmentResult {
  alignedResume: ResumeSchema;
  atsScore: ATSScoreReport;
  aiSuggestedQuantifications: string[]; // bullet indices flagged as AI-suggested
  skillsGap: string[];
}

// Subscription
export type SubscriptionTier = 'free' | 'pay_per_use' | 'pulse_monthly' | 'pulse_annual';

export interface UserCredits {
  transformsRemaining: number;
  subscriptionTier: SubscriptionTier;
  atsScoresUsedToday: number;
  canAtsScore: boolean;
}

// Job search
export type JobFreshness = '1hr' | '2hr' | '24hr';

export interface FreshJobsQuery {
  title: string;
  location?: string;
  freshness: JobFreshness;
}

export interface FreshJobsResult {
  linkedinUrl: string;
  searchTitle: string;
  location?: string;
  freshness: JobFreshness;
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
