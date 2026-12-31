import { Student, ScreeningScore, Appointment, CounselorNote, Resource } from '../types';

// Mock data
const mockStudents: Student[] = [
  {
    id: '1',
    name: 'Sarah Johnson',
    email: 'sarah.johnson@university.edu',
    phone: '(555) 123-4567',
    dateOfBirth: '2001-03-15',
    major: 'Psychology',
    year: 'Junior',
    emergencyContact: 'Mom - (555) 987-6543',
    riskLevel: 'medium',
    lastSession: '2025-01-10',
    totalSessions: 8
  },
  {
    id: '2',
    name: 'Michael Chen',
    email: 'michael.chen@university.edu',
    phone: '(555) 234-5678',
    dateOfBirth: '2000-11-22',
    major: 'Computer Science',
    year: 'Senior',
    emergencyContact: 'Dad - (555) 876-5432',
    riskLevel: 'high',
    lastSession: '2025-01-08',
    totalSessions: 12
  },
  {
    id: '3',
    name: 'Emma Rodriguez',
    email: 'emma.rodriguez@university.edu',
    phone: '(555) 345-6789',
    dateOfBirth: '2002-07-08',
    major: 'Biology',
    year: 'Sophomore',
    emergencyContact: 'Sister - (555) 765-4321',
    riskLevel: 'low',
    lastSession: '2025-01-05',
    totalSessions: 3
  }
];

const mockScreeningScores: ScreeningScore[] = [
  {
    id: '1',
    studentId: '1',
    testType: 'PHQ-9',
    score: 12,
    severity: 'moderate',
    dateTaken: '2025-01-08'
  },
  {
    id: '2',
    studentId: '1',
    testType: 'GAD-7',
    score: 8,
    severity: 'mild',
    dateTaken: '2025-01-08'
  },
  {
    id: '3',
    studentId: '2',
    testType: 'PHQ-9',
    score: 16,
    severity: 'severe',
    dateTaken: '2025-01-06'
  },
  {
    id: '4',
    studentId: '2',
    testType: 'GAD-7',
    score: 14,
    severity: 'severe',
    dateTaken: '2025-01-06'
  },
  {
    id: '5',
    studentId: '3',
    testType: 'PHQ-9',
    score: 4,
    severity: 'minimal',
    dateTaken: '2025-01-03'
  }
];

const mockAppointments: Appointment[] = [
  {
    id: '1',
    studentId: '1',
    studentName: 'Sarah Johnson',
    date: '2025-01-15',
    time: '10:00',
    duration: 50,
    status: 'pending',
    type: 'follow-up'
  },
  {
    id: '2',
    studentId: '2',
    studentName: 'Michael Chen',
    date: '2025-01-15',
    time: '14:00',
    duration: 50,
    status: 'confirmed',
    type: 'follow-up'
  },
  {
    id: '3',
    studentId: '3',
    studentName: 'Emma Rodriguez',
    date: '2025-01-16',
    time: '09:00',
    duration: 50,
    status: 'pending',
    type: 'initial'
  }
];

const mockNotes: CounselorNote[] = [
  {
    id: '1',
    studentId: '1',
    date: '2025-01-10',
    content: 'Student reported improved sleep patterns after implementing relaxation techniques. Continuing to work on stress management strategies.',
    isConfidential: true,
    sessionType: 'individual'
  },
  {
    id: '2',
    studentId: '2',
    date: '2025-01-08',
    content: 'Discussed academic pressures and time management. Student expressed concerns about upcoming exams. Developed coping strategies.',
    isConfidential: true,
    sessionType: 'individual'
  }
];

const mockResources: Resource[] = [
  {
    id: '1',
    title: 'Mindfulness Meditation Guide',
    description: 'A comprehensive guide to mindfulness meditation techniques for stress reduction',
    category: 'stress',
    type: 'pdf',
    url: '/resources/mindfulness-guide.pdf',
    uploadDate: '2025-01-01'
  },
  {
    id: '2',
    title: 'Sleep Hygiene Checklist',
    description: 'Practical tips for improving sleep quality and establishing healthy sleep habits',
    category: 'sleep',
    type: 'worksheet',
    url: '/resources/sleep-hygiene.pdf',
    uploadDate: '2025-01-02'
  },
  {
    id: '3',
    title: 'Anxiety Management Techniques',
    description: 'Video series covering various anxiety management and coping strategies',
    category: 'anxiety',
    type: 'video',
    url: '/resources/anxiety-management.mp4',
    uploadDate: '2025-01-03'
  }
];

// Mock API functions
export const mockApi = {
  // Students
  getStudents: (): Promise<Student[]> => 
    Promise.resolve([...mockStudents]),

  getStudent: (id: string): Promise<Student | null> => 
    Promise.resolve(mockStudents.find(s => s.id === id) || null),

  // Screening Scores
  getScreeningScores: (studentId: string): Promise<ScreeningScore[]> => 
    Promise.resolve(mockScreeningScores.filter(s => s.studentId === studentId)),

  // Appointments
  getAppointments: (): Promise<Appointment[]> => 
    Promise.resolve([...mockAppointments]),

  updateAppointmentStatus: (id: string, status: Appointment['status']): Promise<Appointment> => {
    const appointment = mockAppointments.find(a => a.id === id);
    if (appointment) {
      appointment.status = status;
    }
    return Promise.resolve(appointment!);
  },

  // Notes
  getNotes: (studentId: string): Promise<CounselorNote[]> => 
    Promise.resolve(mockNotes.filter(n => n.studentId === studentId)),

  addNote: (note: Omit<CounselorNote, 'id'>): Promise<CounselorNote> => {
    const newNote = { ...note, id: Date.now().toString() };
    mockNotes.push(newNote);
    return Promise.resolve(newNote);
  },

  // Resources
  getResources: (): Promise<Resource[]> => 
    Promise.resolve([...mockResources]),

  addResource: (resource: Omit<Resource, 'id' | 'uploadDate'>): Promise<Resource> => {
    const newResource = { 
      ...resource, 
      id: Date.now().toString(),
      uploadDate: new Date().toISOString().split('T')[0]
    };
    mockResources.push(newResource);
    return Promise.resolve(newResource);
  }
};