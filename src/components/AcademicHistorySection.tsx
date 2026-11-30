import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  GraduationCap,
  Loader2,
  Lock,
} from 'lucide-react';
import {
  computeTermResults,
  fetchAcademicSessionsList,
  getPerformanceStanding,
  TERM_ORDER,
  type TermResultSummary,
} from '../lib/academicHelpers';
import { downloadReportCardPdf } from '../lib/reportCardPdf';
import { formatDateShort } from '../lib/utils';
import type { AcademicSession, StudentPortalBundle, TermName } from '../types/portal';

interface AcademicHistorySectionProps {
  bundle: StudentPortalBundle;
}

export const AcademicHistorySection: React.FC<AcademicHistorySectionProps> = ({
  bundle,
}) => {
  const [sessions, setSessions] = useState<AcademicSession[]>(() =>
    bundle.academicSession ? [bundle.academicSession] : []
  );
  const [expandedTerm, setExpandedTerm] = useState<TermName | null>(() => {
    for (const term of TERM_ORDER) {
      const s = computeTermResults(bundle, term);
      if (s.isPublished && s.results.length > 0) return term;
    }
    return null;
  });
  const [downloadingTerm, setDownloadingTerm] = useState<TermName | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAcademicSessionsList(bundle.academicSession).then((list) => {
      if (active && list.length > 0) {
        setSessions(list);
      }
    });
    return () => {
      active = false;
    };
  }, [bundle.academicSession]);

  const termSummaries = TERM_ORDER.map((term) => computeTermResults(bundle, term));
  const publishedTerms = termSummaries.filter(
    (t) => t.isPublished && t.results.length > 0
  );

  const cumulativeAverage =
    publishedTerms.length > 0
      ? Number(
          (
            publishedTerms.reduce((sum, t) => sum + (t.average ?? 0), 0) /
            publishedTerms.length
          ).toFixed(1)
        )
      : null;

  const bestTerm =
    publishedTerms.length > 0
      ? [...publishedTerms].sort((a, b) => (b.average ?? 0) - (a.average ?? 0))[0]
      : null;

  const handleDownloadPdf = async (summary: TermResultSummary) => {
    setDownloadingTerm(summary.term);
    setDownloadError(null);
    try {
      await downloadReportCardPdf(bundle, summary);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Unable to download PDF report card.'
      );
    } finally {
      setDownloadingTerm(null);
    }
  };

  const enrolledSessionId = bundle.academicSession?.id || bundle.sessionInfo.session_id;
  const orderedSessions = [
    ...sessions.filter((s) => s.id === enrolledSessionId),
    ...sessions.filter((s) => s.id !== enrolledSessionId),
  ];

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0B1F3A] tracking-tight">
              Academic History
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              Published results organized by academic session and term for{' '}
              {bundle.student.full_name} ({bundle.student.student_code})
            </p>
          </div>
          <div className="text-xs sm:text-sm text-slate-600 tabular-nums">
            Class: <span className="font-semibold text-[#0B1F3A]">{bundle.schoolClass?.name || '—'}</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-slate-500">Published Terms</p>
            <p className="mt-1 text-xl font-bold text-[#0B1F3A] font-mono tabular-nums">
              {publishedTerms.length} / 3
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Cumulative Session Average</p>
            <p className="mt-1 text-xl font-bold text-sky-700 font-mono tabular-nums">
              {cumulativeAverage !== null ? `${cumulativeAverage}%` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Highest Performing Term</p>
            <p className="mt-1 text-xl font-bold text-[#0B1F3A]">
              {bestTerm ? `${bestTerm.term} (${bestTerm.average}%)` : '—'}
            </p>
          </div>
        </div>
      </section>

      {downloadError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {downloadError}
        </div>
      )}

      {/* Enrolled Academic Session & Terms */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[#0B1F3A]">
            Session {bundle.academicSession?.name || 'Current'} ·{' '}
            {bundle.academicSession?.is_active ? 'Active Session' : 'Archived Session'}
          </h3>
          <span className="text-xs text-slate-500">
            {bundle.schoolClass?.name || bundle.student.class_name || ''}
          </span>
        </div>

        {termSummaries.map((summary) => {
          const isExpanded = expandedTerm === summary.term;
          const standing = getPerformanceStanding(summary.average);
          const hasScores = summary.isPublished && summary.results.length > 0;

          return (
            <article
              key={summary.term}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
            >
              <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h4 className="text-base font-semibold text-[#0B1F3A]">
                      {summary.term}
                    </h4>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {bundle.academicSession?.name || 'Current Session'}
                    </span>
                    {summary.publication?.published_at && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-slate-500">
                          Published {formatDateShort(summary.publication.published_at)}
                        </span>
                      </>
                    )}
                  </div>

                  {hasScores ? (
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-600 tabular-nums">
                      Average:{' '}
                      <span className="font-mono font-semibold text-[#0B1F3A]">
                        {summary.average}%
                      </span>{' '}
                      · Grade:{' '}
                      <span className="font-mono font-semibold text-[#0B1F3A]">
                        {summary.overallGrade}
                      </span>{' '}
                      · {standing.label} · {summary.results.length} subjects
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-slate-500 inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      {summary.isPublished
                        ? 'Published with no recorded subject scores'
                        : 'Awaiting administrator result publication'}
                    </p>
                  )}
                </div>

                {hasScores && (
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(summary)}
                      disabled={downloadingTerm === summary.term}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-[#0B1F3A] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {downloadingTerm === summary.term ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      PDF
                    </button>

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedTerm(isExpanded ? null : summary.term)
                      }
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isExpanded ? 'Hide Scores' : 'View Scores'}
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              {isExpanded && hasScores && (
                <div className="border-t border-slate-200 overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 text-xs font-semibold border-b border-slate-200">
                        <th className="py-2.5 px-5">Subject</th>
                        <th className="py-2.5 px-4 text-right">CA (30)</th>
                        <th className="py-2.5 px-4 text-right">Exam (70)</th>
                        <th className="py-2.5 px-4 text-right">Total (100)</th>
                        <th className="py-2.5 px-4 text-center">Grade</th>
                        <th className="py-2.5 px-5">Remark</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {summary.results.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 px-5 font-medium text-slate-800">
                            {r.subject_name}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                            {r.test_score}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                            {r.exam_score}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                            {r.total_score}
                          </td>
                          <td
                            className={`py-2.5 px-4 text-center font-mono font-bold ${
                              r.grade === 'F' ? 'text-red-600' : 'text-[#0B1F3A]'
                            }`}
                          >
                            {r.grade}
                          </td>
                          <td className="py-2.5 px-5 text-slate-600 text-xs sm:text-sm">
                            {r.remark}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Other School Sessions Directory (if present in database) */}
      {orderedSessions.filter((s) => s.id !== enrolledSessionId).length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <GraduationCap className="w-4 h-4 text-sky-700" />
            <h3 className="text-sm font-semibold text-[#0B1F3A]">
              Other Academic Sessions on Record
            </h3>
          </div>
          <p className="mt-2 text-xs text-slate-500 leading-relaxed">
            Your current access code ({bundle.student.student_code}) is scoped to the{' '}
            {bundle.academicSession?.name || 'current'} academic session. To view records from
            an earlier or promoted session enrollment, sign in with the access code issued for
            that session.
          </p>
          <div className="mt-3 divide-y divide-slate-100 text-sm">
            {orderedSessions
              .filter((s) => s.id !== enrolledSessionId)
              .map((sess) => (
                <div
                  key={sess.id}
                  className="py-2.5 flex items-center justify-between gap-4"
                >
                  <span className="font-medium text-slate-800 tabular-nums">
                    {sess.name}
                  </span>
                  <span className="text-xs text-slate-500">
                    {sess.is_active ? `Active · ${sess.active_term}` : 'Archived Session'}
                  </span>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
};
