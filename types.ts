
export enum UserRole {
  ALUMNI = 'ALUMNI',
  PARTNER = 'PARTNER',
  ADMIN = 'ADMIN'
}

export enum UserStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE'
}

export enum BadgeTier {
  NEWBIE = 'Newbie',
  SPECIALIST = 'Specialist',
  EXPERT = 'Expert',
  LEGEND = 'Legend'
}

export interface Certificate {
  id: string;
  name: string;
  issuer: string;
  issueDate: string;
  credentialUrl?: string;
  imageUrl?: string;
}

export interface User {
  id: string;
  name: string;
  email?: string;
  role: UserRole;
  status?: UserStatus;
  points: number;
  streak: number;
  trustScore: number;
  badge: BadgeTier;
  skills: string[];
  subskillProgress?: Record<string, boolean>;
  certificates?: Certificate[];
  batch?: string;
  trainingProgram?: string;
  bio?: string;
  avatarUrl?: string;
  // New Fields
  linkedin?: string;
  portfolio?: string;
  location?: string;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  description: string;
  salary: string;
  postedAt: string;
  reactions: number;
  matchScore?: number;
  tags?: string[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
}
