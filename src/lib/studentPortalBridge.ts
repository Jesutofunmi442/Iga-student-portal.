import { signInAnonymously, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { auth, db, isBlockedPortalEmail } from './firebase';
import { getSignedStorageUrl } from './portalApi';
import { isValidStudentAccessCodeFormat, normalizeStudentAccessCode, sha256Hex } from './utils';
import type {
  AcademicSession,
  Announcement,
  AttendanceRecord,
  ExamResult,
  GenderType,
  ResultPublication,
  SchoolClass,
  SchoolEvent,
  SchoolProfile,
  StudentPortalBundle,
  StudentPortalSessionInfo,
  StudentRecord,
  StudentType,
  SubjectRecord,
  TermName,
  TimetableEntry,
} from '../types/portal';

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toDate' in val &&
    typeof (val as { toDate: () => Date }).toDate === 'function'
  ) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return String(val);
}

function toOptIso(val: unknown): string | null {
  if (val == null) return null;
  return toIso(val);
}

export function normalizeStudentCodeInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

/**
 * Verifies a student's IGA-XXXXXX access code against Firestore's hashed verifier
 * and mints a server-validated session document at /student_portal_sessions/{auth.uid}.
 *
 * Security guarantees:
 * - Never queries or reads /student_access_secrets directly (Admin-only collection).
 * - Uses SHA-256 hash lookup on /student_access_verifiers/{codeHash}.
 * - Firestore Security Rules independently verify both student_access_verifiers/{codeHash}
 *   and student_access_secrets/{studentId} (status == 'active' and matching code_version)
 *   before permitting writes to student_portal_sessions/{auth.uid}.
 */
export async function verifyStudentAccessCode(input: {
  studentCode?: string;
  accessCode: string;
}): Promise<StudentPortalSessionInfo> {
  const normalizedAccessCode = normalizeStudentAccessCode(input.accessCode);
  if (!isValidStudentAccessCodeFormat(normalizedAccessCode)) {
    throw new Error('Invalid access code format. Access codes follow IGA-XXXXXX (6 characters).');
  }

  const normalizedStudentCode = input.studentCode
    ? normalizeStudentCodeInput(input.studentCode)
    : '';

  let user = auth.currentUser;
  if (user && (isBlockedPortalEmail(user.email) || user.isAnonymous === false)) {
    await signOut(auth).catch(() => undefined);
    user = null;
  }

  if (!user) {
    try {
      const credential = await signInAnonymously(auth);
      user = credential.user;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/admin-restricted-operation') {
        throw new Error(
          'Firebase rejected anonymous student sign-in (auth/admin-restricted-operation). Ensure Anonymous sign-in is enabled in Firebase Console -> Authentication -> Sign-in method.'
        );
      }
      throw err;
    }
  }

  if (!user || isBlockedPortalEmail(user.email)) {
    throw new Error('Unable to establish an authenticated student session.');
  }

  const codeHash = await sha256Hex(normalizedAccessCode);
  let verifierSnap;
  try {
    verifierSnap = await getDoc(doc(db, 'student_access_verifiers', codeHash));
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (code === 'permission-denied') {
      throw new Error(
        'Firestore security rules rejected access-code verification (permission-denied). Ensure the updated firestore.rules with anonymous token email-key guards are deployed.'
      );
    }
    throw new Error(
      err instanceof Error ? err.message : 'Unable to verify student access code.'
    );
  }

  if (!verifierSnap.exists()) {
    throw new Error('Invalid student access code. Please check with the School Administrator.');
  }

  const v = verifierSnap.data() as DocumentData;
  if (v.status !== 'active') {
    throw new Error('This student access code has been revoked. Contact the School Administrator.');
  }

  const recordStudentCode = String(v.student_code || '').toUpperCase();
  if (normalizedStudentCode && recordStudentCode !== normalizedStudentCode) {
    throw new Error('Student ID does not match the supplied access code.');
  }

  const studentId = String(v.student_id || '');
  const sessionId = String(v.session_id || '');
  const classId = String(v.class_id || '');
  const codeVersion = Number(v.code_version || 1);

  try {
    await setDoc(doc(db, 'student_portal_sessions', user.uid), {
      auth_uid: user.uid,
      student_id: studentId,
      student_code: recordStudentCode,
      session_id: sessionId,
      class_id: classId,
      code_hash: codeHash,
      code_version: codeVersion,
      verifiedAt: serverTimestamp(),
    });
  } catch {
    throw new Error(
      'Access code could not be verified. It may have been revoked or replaced.'
    );
  }

  return {
    auth_uid: user.uid,
    student_id: studentId,
    student_code: recordStudentCode,
    session_id: sessionId,
    class_id: classId,
    code_hash: codeHash,
    code_version: codeVersion,
    verified_at: new Date().toISOString(),
  };
}

export async function getActiveStudentPortalSession(): Promise<StudentPortalSessionInfo | null> {
  const user = auth.currentUser;
  if (!user || isBlockedPortalEmail(user.email)) return null;

  try {
    const snap = await getDoc(doc(db, 'student_portal_sessions', user.uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      auth_uid: String(d.auth_uid || user.uid),
      student_id: String(d.student_id || ''),
      student_code: String(d.student_code || ''),
      session_id: String(d.session_id || ''),
      class_id: String(d.class_id || ''),
      code_hash: String(d.code_hash || ''),
      code_version: Number(d.code_version || 1),
      verified_at: toIso(d.verifiedAt),
    };
  } catch {
    return null;
  }
}

export async function signOutStudentPortalSession(): Promise<void> {
  const user = auth.currentUser;
  if (user) {
    await deleteDoc(doc(db, 'student_portal_sessions', user.uid)).catch(() => undefined);
    await signOut(auth).catch(() => undefined);
  }
}

/**
 * Fetches all scoped data for the authenticated student ONLY:
 * - School profile & academic session info
 * - Own student record & class metadata
 * - Class subjects & class timetable
 * - Own attendance records
 * - Published examination results ONLY (where is_published == true & result_publications.is_published == true)
 * - Session announcements & events
 */
export async function fetchStudentPortalBundle(
  sessionInfo: StudentPortalSessionInfo
): Promise<StudentPortalBundle> {
  const [
    schoolSnap,
    academicSessionSnap,
    studentSnap,
    classSnap,
    subjectsSnap,
    publicationsSnap,
    resultsSnap,
    attendanceSnap,
    timetableSnap,
    announcementsSnap,
    eventsSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'school_profile', 'singleton')),
    getDoc(doc(db, 'academic_sessions', sessionInfo.session_id)),
    getDoc(doc(db, 'students', sessionInfo.student_id)),
    getDoc(doc(db, 'classes', sessionInfo.class_id)),
    getDocs(
      query(
        collection(db, 'subjects'),
        where('session_id', '==', sessionInfo.session_id),
        where('class_id', '==', sessionInfo.class_id)
      )
    ),
    getDocs(
      query(
        collection(db, 'result_publications'),
        where('session_id', '==', sessionInfo.session_id),
        where('class_id', '==', sessionInfo.class_id)
      )
    ),
    getDocs(
      query(
        collection(db, 'exam_results'),
        where('student_id', '==', sessionInfo.student_id),
        where('is_published', '==', true)
      )
    ),
    getDocs(
      query(
        collection(db, 'attendance_records'),
        where('student_id', '==', sessionInfo.student_id)
      )
    ),
    getDocs(
      query(
        collection(db, 'timetable_entries'),
        where('session_id', '==', sessionInfo.session_id),
        where('class_id', '==', sessionInfo.class_id)
      )
    ),
    getDocs(
      query(
        collection(db, 'announcements'),
        where('session_id', '==', sessionInfo.session_id)
      )
    ),
    getDocs(
      query(
        collection(db, 'events'),
        where('session_id', '==', sessionInfo.session_id)
      )
    ),
  ]);

  if (!studentSnap.exists()) {
    throw new Error('Student profile record was not found.');
  }

  const sd = studentSnap.data();
  const resolvedStudentPhotoUrl =
    (await getSignedStorageUrl('student-photos', sd.photo_path as string | null | undefined)) ||
    (typeof sd.photo_url === 'string' && sd.photo_url.startsWith('https://') ? sd.photo_url : null);

  const schoolClass: SchoolClass | null = classSnap.exists()
    ? {
        id: classSnap.id,
        session_id: String(classSnap.data().session_id || ''),
        name: String(classSnap.data().name || ''),
        teacher_name: String(classSnap.data().teacher_name || ''),
        created_by: (classSnap.data().created_by as string | null) ?? null,
        created_at: toIso(classSnap.data().createdAt),
      }
    : null;

  const student: StudentRecord = {
    id: studentSnap.id,
    student_code: String(sd.student_code || ''),
    session_id: String(sd.session_id || ''),
    class_id: String(sd.class_id || ''),
    class_name: schoolClass?.name || undefined,
    full_name: String(sd.full_name || ''),
    gender: (sd.gender as GenderType) || 'Not specified',
    student_type: (sd.student_type as StudentType) || 'Day Student',
    parent_phone: String(sd.parent_phone || ''),
    photo_path: (sd.photo_path as string | null) ?? null,
    photo_url: resolvedStudentPhotoUrl,
    created_at: toIso(sd.createdAt),
  };

  const schoolProfile: SchoolProfile | null = schoolSnap.exists()
    ? {
        id: 1,
        name: String(schoolSnap.data().name || 'Indomitable Genius Academy'),
        motto: String(schoolSnap.data().motto || ''),
        address: String(schoolSnap.data().address || ''),
        phone: String(schoolSnap.data().phone || ''),
        email: String(schoolSnap.data().email || ''),
        about: String(schoolSnap.data().about || ''),
        updated_at: toIso(schoolSnap.data().updatedAt),
      }
    : null;

  const academicSession: AcademicSession | null = academicSessionSnap.exists()
    ? {
        id: academicSessionSnap.id,
        name: String(academicSessionSnap.data().name || ''),
        active_term: (academicSessionSnap.data().active_term as TermName) || 'First Term',
        is_active: Boolean(academicSessionSnap.data().is_active),
        archived_at: toOptIso(academicSessionSnap.data().archived_at),
        created_at: toIso(academicSessionSnap.data().createdAt),
      }
    : null;

  const subjects: SubjectRecord[] = subjectsSnap.docs
    .map((d) => ({
      id: d.id,
      session_id: String(d.data().session_id || ''),
      class_id: String(d.data().class_id || ''),
      name: String(d.data().name || ''),
      teachers: Array.isArray(d.data().teachers) ? d.data().teachers.map(String) : [],
      created_at: toIso(d.data().createdAt),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));

  const resultPublications: ResultPublication[] = publicationsSnap.docs.map((d) => ({
    id: d.id,
    session_id: String(d.data().session_id || ''),
    term: d.data().term as TermName,
    class_id: String(d.data().class_id || ''),
    is_published: Boolean(d.data().is_published),
    published_by: String(d.data().published_by || ''),
    published_by_name: String(d.data().published_by_name || ''),
    published_at: toOptIso(d.data().published_at),
    updated_at: toIso(d.data().updatedAt),
  }));

  const publishedTermsSet = new Set(
    resultPublications.filter((p) => p.is_published).map((p) => `${p.session_id}:${p.term}:${p.class_id}`)
  );

  const publishedExamResults: Array<ExamResult & { subject_name: string }> = resultsSnap.docs
    .map((d) => {
      const r = d.data();
      return {
        id: d.id,
        session_id: String(r.session_id || ''),
        term: r.term as TermName,
        class_id: String(r.class_id || ''),
        subject_id: String(r.subject_id || ''),
        student_id: String(r.student_id || ''),
        test_score: Number(r.test_score || 0),
        exam_score: Number(r.exam_score || 0),
        total_score: Number(r.total_score || 0),
        grade: String(r.grade || 'F'),
        is_published: Boolean(r.is_published),
        published_at: toOptIso(r.published_at),
        published_by: (r.published_by as string | null) ?? null,
        updated_at: toIso(r.updatedAt),
        subject_name: subjectMap.get(String(r.subject_id || '')) || 'Subject',
      };
    })
    .filter(
      (r) =>
        r.is_published &&
        r.session_id === sessionInfo.session_id &&
        publishedTermsSet.has(`${r.session_id}:${r.term}:${r.class_id}`)
    );

  const attendance: AttendanceRecord[] = attendanceSnap.docs
    .map((d) => ({
      id: d.id,
      session_id: String(d.data().session_id || ''),
      term: d.data().term as TermName,
      class_id: String(d.data().class_id || ''),
      student_id: String(d.data().student_id || ''),
      attendance_date: String(d.data().attendance_date || ''),
      status: d.data().status as 'Present' | 'Absent',
    }))
    .filter((a) => a.session_id === sessionInfo.session_id)
    .sort((a, b) => b.attendance_date.localeCompare(a.attendance_date));

  const timetable: TimetableEntry[] = timetableSnap.docs.map((d) => ({
    id: d.id,
    session_id: String(d.data().session_id || ''),
    class_id: String(d.data().class_id || ''),
    day_of_week: d.data().day_of_week as TimetableEntry['day_of_week'],
    period_time: String(d.data().period_time || ''),
    subject_name: String(d.data().subject_name || ''),
    teacher_name: String(d.data().teacher_name || ''),
  }));

  const announcements: Announcement[] = announcementsSnap.docs
    .map((d) => ({
      id: d.id,
      session_id: String(d.data().session_id || ''),
      title: String(d.data().title || ''),
      body: String(d.data().body || ''),
      created_at: toIso(d.data().createdAt),
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const events: SchoolEvent[] = (
    await Promise.all(
      eventsSnap.docs.map(async (d) => {
        const ev = d.data();
        const imagePath = (ev.image_path as string | null) ?? null;
        const storedUrl =
          typeof ev.image_url === 'string' && ev.image_url.startsWith('https://')
            ? ev.image_url
            : null;
        return {
          id: d.id,
          session_id: String(ev.session_id || ''),
          title: String(ev.title || ''),
          event_date: String(ev.event_date || ''),
          location: String(ev.location || ''),
          description: String(ev.description || ''),
          image_path: imagePath,
          image_url: (await getSignedStorageUrl('event-photos', imagePath)) || storedUrl || null,
          image_name: (ev.image_name as string | null) ?? null,
          image_content_type: (ev.image_content_type as string | null) ?? null,
          image_size: typeof ev.image_size === 'number' ? ev.image_size : null,
          image_updated_at: (ev.image_updated_at as string | null) ?? null,
        };
      })
    )
  ).sort((a, b) => a.event_date.localeCompare(b.event_date));

  return {
    sessionInfo,
    schoolProfile,
    academicSession,
    student,
    schoolClass,
    subjects,
    resultPublications,
    publishedExamResults,
    attendance,
    timetable,
    announcements,
    events,
  };
}
