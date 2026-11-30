export type UserRole = 'admin' | 'staff';
export type UserStatus = 'pending' | 'approved' | 'rejected' | 'deactivated';
export type TermName = 'First Term' | 'Second Term' | 'Third Term';
export type StudentType = 'Day Student' | 'Boarder';
export type GenderType = 'Not specified' | 'Female' | 'Male';

export type NavPageId =
  | 'home'
  | 'school'
  | 'administration'
  | 'students'
  | 'staff'
  | 'classes'
  | 'subjects'
  | 'timetable'
  | 'sessions'
  | 'exams'
  | 'attendance'
  | 'idcards'
  | 'documents'
  | 'audit'
  | 'announcements'
  | 'events'
  | 'reports'
  | 'pdf'
  | 'notifications'
  | 'student_codes'
  | 'settings';

export interface Profile {
  id: string;
  staff_code: string;
  full_name: string;
  email: string;
  role: UserRole;
  department: string;
  phone: string;
  status: UserStatus;
  photo_path: string | null;
  photo_url?: string | null;
  created_at: string;
}

export interface SchoolProfile {
  id: number;
  name: string;
  motto: string;
  address: string;
  phone: string;
  email: string;
  about: string;
  updated_at: string;
}

export interface LeadershipProfile {
  id: string;
  role_title: string;
  display_order: number;
  full_name: string;
  subtitle: string;
  bio: string;
  photo_path: string | null;
  photo_url?: string | null;
  photo_name?: string | null;
  photo_content_type?: string | null;
  photo_size?: number | null;
  photo_updated_at?: string | null;
}

export interface AcademicSession {
  id: string;
  name: string;
  active_term: TermName;
  is_active: boolean;
  archived_at: string | null;
  created_at: string;
}

export interface SchoolClass {
  id: string;
  session_id: string;
  name: string;
  teacher_name: string;
  created_by: string | null;
  created_at: string;
  passcode?: string;
}

export interface StudentRecord {
  id: string;
  student_code: string;
  session_id: string;
  class_id: string;
  class_name?: string;
  full_name: string;
  gender: GenderType;
  student_type: StudentType;
  parent_phone: string;
  photo_path: string | null;
  photo_url?: string | null;
  created_at: string;
}

export interface SubjectRecord {
  id: string;
  session_id: string;
  class_id: string;
  name: string;
  teachers: string[];
  created_at: string;
}

export interface ExamResult {
  id: string;
  session_id: string;
  term: TermName;
  class_id: string;
  subject_id: string;
  student_id: string;
  test_score: number;
  exam_score: number;
  total_score: number;
  grade: string;
  is_published?: boolean;
  published_at?: string | null;
  published_by?: string | null;
  updated_at: string;
}

export type StudentAccessCodeStatus = 'active' | 'revoked';

export interface StudentAccessSecret {
  student_id: string;
  student_code: string;
  session_id: string;
  class_id: string;
  access_code: string;
  code_hash: string;
  code_version: number;
  status: StudentAccessCodeStatus;
  created_at: string;
  updated_at: string;
  revoked_at: string | null;
}

export interface ResultPublication {
  id: string;
  session_id: string;
  term: TermName;
  class_id: string;
  is_published: boolean;
  published_by: string;
  published_by_name: string;
  published_at: string | null;
  updated_at: string;
}

export interface StudentPortalSessionInfo {
  auth_uid: string;
  student_id: string;
  student_code: string;
  session_id: string;
  class_id: string;
  code_hash: string;
  code_version: number;
  verified_at: string;
}

export interface StudentPortalBundle {
  sessionInfo: StudentPortalSessionInfo;
  schoolProfile: SchoolProfile | null;
  academicSession: AcademicSession | null;
  student: StudentRecord;
  schoolClass: SchoolClass | null;
  subjects: SubjectRecord[];
  resultPublications: ResultPublication[];
  publishedExamResults: Array<ExamResult & { subject_name: string }>;
  attendance: AttendanceRecord[];
  timetable: TimetableEntry[];
  announcements: Announcement[];
  events: SchoolEvent[];
}

export interface AttendanceRecord {
  id: string;
  session_id: string;
  term: TermName;
  class_id: string;
  student_id: string;
  attendance_date: string;
  status: 'Present' | 'Absent';
}

export interface TimetableEntry {
  id: string;
  session_id: string;
  class_id: string;
  day_of_week: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  period_time: string;
  subject_name: string;
  teacher_name: string;
}

export interface Announcement {
  id: string;
  session_id: string;
  title: string;
  body: string;
  created_at: string;
}

export interface SchoolEvent {
  id: string;
  session_id: string;
  title: string;
  event_date: string;
  location: string;
  description: string;
  image_path: string | null;
  image_url?: string | null;
  image_name?: string | null;
  image_content_type?: string | null;
  image_size?: number | null;
  image_updated_at?: string | null;
}

export interface GalleryPhoto {
  id: string;
  caption: string;
  image_path: string;
  image_url?: string | null;
  created_at: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  category: string;
  storage_path: string | null;
  external_url: string | null;
  file_name: string | null;
  file_size: number | null;
  mime_type: string | null;
  created_at: string;
}

export interface PortalNotification {
  id: string;
  session_id: string | null;
  title: string;
  body: string;
  type: 'info' | 'notice' | 'event' | 'timetable' | 'hostel' | 'security';
  created_at: string;
  read?: boolean;
}

export interface AuditLogEntry {
  id: string;
  actor_name: string;
  actor_role: string;
  action: string;
  details: string;
  created_at: string;
}
