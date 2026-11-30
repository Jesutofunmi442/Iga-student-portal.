import { collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import { calculateGrade } from './utils';
import type {
  AcademicSession,
  AttendanceRecord,
  ExamResult,
  ResultPublication,
  StudentPortalBundle,
  TermName,
} from '../types/portal';

export const TERM_ORDER: TermName[] = ['First Term', 'Second Term', 'Third Term'];

export function getGradeRemark(grade: string): string {
  switch (grade.toUpperCase()) {
    case 'A':
      return 'Excellent';
    case 'B':
      return 'Very Good';
    case 'C':
      return 'Good';
    case 'D':
      return 'Fair';
    case 'E':
      return 'Pass';
    default:
      return 'Needs Improvement';
  }
}

export function getPerformanceStanding(average: number | null): {
  label: string;
  summary: string;
} {
  if (average === null) {
    return {
      label: 'Awaiting Publication',
      summary: 'Published terminal assessment scores will appear here once released by the school administrator.',
    };
  }
  if (average >= 75) {
    return {
      label: 'Distinction',
      summary: 'Outstanding academic mastery across evaluated subjects.',
    };
  }
  if (average >= 65) {
    return {
      label: 'Merit',
      summary: 'Strong, consistent academic performance across subjects.',
    };
  }
  if (average >= 50) {
    return {
      label: 'Credit Standing',
      summary: 'Satisfactory progress with solid foundational understanding.',
    };
  }
  if (average >= 40) {
    return {
      label: 'Pass Standing',
      summary: 'Minimum pass standard achieved; focused revision advised.',
    };
  }
  return {
    label: 'Academic Support Advised',
    summary: 'Additional guided study recommended across core subjects.',
  };
}

export interface TermResultSummary {
  term: TermName;
  publication: ResultPublication | null;
  isPublished: boolean;
  results: Array<ExamResult & { subject_name: string; remark: string }>;
  totalObtained: number;
  totalPossible: number;
  average: number | null;
  overallGrade: string;
  highestSubject: (ExamResult & { subject_name: string }) | null;
  lowestSubject: (ExamResult & { subject_name: string }) | null;
}

export function computeTermResults(
  bundle: StudentPortalBundle,
  term: TermName
): TermResultSummary {
  const publication =
    bundle.resultPublications.find(
      (p) =>
        p.session_id === bundle.sessionInfo.session_id &&
        p.class_id === bundle.sessionInfo.class_id &&
        p.term === term
    ) || null;

  const isPublished = Boolean(publication?.is_published);

  if (!isPublished) {
    return {
      term,
      publication,
      isPublished: false,
      results: [],
      totalObtained: 0,
      totalPossible: 0,
      average: null,
      overallGrade: '—',
      highestSubject: null,
      lowestSubject: null,
    };
  }

  const results = bundle.publishedExamResults
    .filter((r) => r.term === term && r.is_published)
    .map((r) => ({
      ...r,
      remark: getGradeRemark(r.grade),
    }))
    .sort((a, b) => a.subject_name.localeCompare(b.subject_name));

  if (results.length === 0) {
    return {
      term,
      publication,
      isPublished: true,
      results: [],
      totalObtained: 0,
      totalPossible: 0,
      average: null,
      overallGrade: '—',
      highestSubject: null,
      lowestSubject: null,
    };
  }

  const totalObtained = results.reduce((sum, item) => sum + item.total_score, 0);
  const totalPossible = results.length * 100;
  const average = Number((totalObtained / results.length).toFixed(1));
  const overallGrade = calculateGrade(average);

  const sortedByScore = [...results].sort((a, b) => b.total_score - a.total_score);

  return {
    term,
    publication,
    isPublished: true,
    results,
    totalObtained,
    totalPossible,
    average,
    overallGrade,
    highestSubject: sortedByScore[0] || null,
    lowestSubject: sortedByScore[sortedByScore.length - 1] || null,
  };
}

export interface AttendanceStats {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  percentage: number | null;
}

export function computeAttendanceStats(
  records: AttendanceRecord[],
  termFilter?: TermName | 'ALL'
): AttendanceStats {
  const filtered =
    termFilter && termFilter !== 'ALL'
      ? records.filter((r) => r.term === termFilter)
      : records;

  const totalDays = filtered.length;
  if (totalDays === 0) {
    return {
      totalDays: 0,
      presentDays: 0,
      absentDays: 0,
      percentage: null,
    };
  }

  const presentDays = filtered.filter((r) => r.status === 'Present').length;
  const absentDays = filtered.filter((r) => r.status === 'Absent').length;
  const percentage = Number(((presentDays / totalDays) * 100).toFixed(1));

  return {
    totalDays,
    presentDays,
    absentDays,
    percentage,
  };
}

export function getPrimaryDisplayTerm(bundle: StudentPortalBundle): TermName {
  const activeTerm = bundle.academicSession?.active_term || 'First Term';
  const activeSummary = computeTermResults(bundle, activeTerm);
  if (activeSummary.isPublished && activeSummary.results.length > 0) {
    return activeTerm;
  }

  for (const term of [...TERM_ORDER].reverse()) {
    const summary = computeTermResults(bundle, term);
    if (summary.isPublished && summary.results.length > 0) {
      return term;
    }
  }

  return activeTerm;
}

export async function fetchAcademicSessionsList(
  fallbackSession: AcademicSession | null
): Promise<AcademicSession[]> {
  try {
    const snap = await getDocs(collection(db, 'academic_sessions'));
    const list: AcademicSession[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        active_term: (data.active_term as TermName) || 'First Term',
        is_active: Boolean(data.is_active),
        archived_at: typeof data.archived_at === 'string' ? data.archived_at : null,
        created_at:
          typeof data.createdAt === 'string'
            ? data.createdAt
            : data.createdAt &&
              typeof data.createdAt === 'object' &&
              'toDate' in data.createdAt
            ? (data.createdAt as { toDate: () => Date }).toDate().toISOString()
            : new Date().toISOString(),
      };
    });

    if (list.length === 0 && fallbackSession) {
      return [fallbackSession];
    }
    return list.sort((a, b) => b.name.localeCompare(a.name));
  } catch {
    return fallbackSession ? [fallbackSession] : [];
  }
}
