export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  major: string;
  year: string;
  emergencyContact: string;
  riskLevel: 'low' | 'medium' | 'high';
  lastSession?: string;
  totalSessions: number;
}

export interface ScreeningScore {
  id: string;
  studentId: string;
  testType: 'PHQ-9' | 'GAD-7';
  score: number;
  severity: 'minimal' | 'mild' | 'moderate' | 'severe';
  dateTaken: string;
}

export interface FirestoreTimestampLike {
  toDate: () => Date;
}

export interface Appointment {
  id: string;
  userId?: string;
  studentId?: string;
  studentName?: string;
  name?: string;
  email?: string;
  phone?: string;
  serviceType?: string;
  date: string | FirestoreTimestampLike;
  time: string;
  duration?: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rescheduled';
  type?: 'initial' | 'follow-up' | 'emergency';
  notes?: string;
  concerns?: string;
}

export interface CounselorNote {
  id: string;
  studentId: string;
  date: string;
  content: string;
  isConfidential: boolean;
  sessionType: 'individual' | 'group' | 'consultation';
}

export interface Resource {
  id: string;
  title: string;
  description: string;
  category: 'stress' | 'anxiety' | 'sleep' | 'depression' | 'relationships' | 'academic';
  type: 'pdf' | 'video' | 'article' | 'worksheet';
  url: string;
  uploadDate: string;
}
