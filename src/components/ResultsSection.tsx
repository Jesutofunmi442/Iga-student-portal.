import React, { useState } from 'react';
import {
  AlertCircle,
  Download,
  FileCheck2,
  Loader2,
  Lock,
  Printer,
} from 'lucide-react';
import {
  computeTermResults,
  getPerformanceStanding,
  getPrimaryDisplayTerm,
  TERM_ORDER,
} from '../lib/academicHelpers';
import { downloadReportCardPdf, printReportCardHtml } from '../lib/reportCardPdf';
import { formatDateShort } from '../lib/utils';
import type { StudentPortalBundle, TermName } from '../types/portal';

interface ResultsSectionProps {
  bundle: StudentPortalBundle;
}

export const ResultsSection: React.FC<ResultsSectionProps> = ({ bundle }) => {
  const [selectedTerm, setSelectedTerm] = useState<TermName>(() =>
    getPrimaryDisplayTerm(bundle)
  );
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const termSummary = computeTermResults(bundle, selectedTerm);
  const standing = getPerformanceStanding(termSummary.average);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setPdfError(null);
    try {
      await downloadReportCardPdf(bundle, termSummary);
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? err.message
          : 'Could not generate your PDF report card. Please try again.'
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    setPdfError(null);
    const ok = printReportCardHtml(bundle, termSummary);
    if (!ok) {
      setPdfError('Print preview could not be opened on this device. Use Download PDF instead.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Term Filter Bar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0B1F3A] tracking-tight">
              Terminal Examination Results
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              {bundle.academicSession?.name || 'Current Session'} ·{' '}
              {bundle.schoolClass?.name || bundle.student.class_name || 'Class'} ·{' '}
              Published records only
            </p>
          </div>

          {/* Interactive Term Segmented Control */}
          <div
            role="tablist"
            aria-label="Select Academic Term"
            className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
          >
            {TERM_ORDER.map((term) => {
              const active = term === selectedTerm;
              const shortLabel = term.replace(' Term', '');
              return (
                <button
                  key={term}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedTerm(term);
                    setPdfError(null);
                  }}
                  className={`min-h-[40px] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0B1F3A] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  <span className="sm:hidden">{shortLabel}</span>
                  <span className="hidden sm:inline">{term}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {pdfError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{pdfError}</span>
        </div>
      )}

      {/* Publication Gate */}
      {!termSummary.isPublished ? (
        <section className="bg-white border border-slate-200 rounded-2xl px-6 py-14 text-center">
          <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-[#0B1F3A]">
            {selectedTerm} Results Not Yet Published
          </h3>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
            Scores for {selectedTerm} ({bundle.academicSession?.name || 'current session'}) have
            not been released by the School Administrator yet. Once published, your CA scores,
            examination scores, grades, remarks, and PDF report card will appear here.
          </p>
        </section>
      ) : termSummary.results.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-2xl px-6 py-14 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-[#0B1F3A]">
            No Subject Scores Recorded for {selectedTerm}
          </h3>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
            {selectedTerm} results are marked as published, but no individual subject scores
            were recorded under your student ID ({bundle.student.student_code}). Please
            contact the School Administrator if this looks unexpected.
          </p>
        </section>
      ) : (
        <>
          {/* Summary Strip + PDF Actions */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <p className="text-xs font-medium text-sky-700">
                  Official Published Statement · {selectedTerm}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {standing.summary}
                  {termSummary.publication?.published_at
                    ? ` · Released ${formatDateShort(termSummary.publication.published_at)}`
                    : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-4 h-4 text-slate-600" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132d52] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {downloadingPdf ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      Download PDF Report Card
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-slate-500">Subjects Assessed</p>
                <p className="mt-1 text-xl font-bold text-[#0B1F3A] font-mono tabular-nums">
                  {termSummary.results.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Score</p>
                <p className="mt-1 text-xl font-bold text-[#0B1F3A] font-mono tabular-nums">
                  {termSummary.totalObtained} / {termSummary.totalPossible}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Term Average</p>
                <p className="mt-1 text-xl font-bold text-sky-700 font-mono tabular-nums">
                  {termSummary.average !== null ? `${termSummary.average}%` : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Overall Grade</p>
                <p
                  className={`mt-1 text-xl font-bold font-mono tabular-nums ${
                    termSummary.overallGrade === 'F' ? 'text-red-600' : 'text-[#0B1F3A]'
                  }`}
                >
                  {termSummary.overallGrade} · {standing.label}
                </p>
              </div>
            </div>
          </section>

          {/* Desktop & Tablet Data Table */}
          <section className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0B1F3A] text-white text-xs font-semibold tracking-wide">
                    <th className="py-3.5 px-5">Subject</th>
                    <th className="py-3.5 px-4 text-right">Test / CA (30)</th>
                    <th className="py-3.5 px-4 text-right">Exam (70)</th>
                    <th className="py-3.5 px-4 text-right">Total (100)</th>
                    <th className="py-3.5 px-4 text-center">Grade</th>
                    <th className="py-3.5 px-5">Remark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {termSummary.results.map((item) => {
                    const isFail = item.grade === 'F';
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-5 font-medium text-slate-900">
                          {item.subject_name}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                          {item.test_score}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                          {item.exam_score}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                          {item.total_score}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-center font-mono font-bold ${
                            isFail ? 'text-red-600' : 'text-[#0B1F3A]'
                          }`}
                        >
                          {item.grade}
                        </td>
                        <td
                          className={`py-3.5 px-5 text-sm ${
                            isFail ? 'text-red-700 font-medium' : 'text-slate-600'
                          }`}
                        >
                          {item.remark}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t border-slate-200 text-sm font-semibold text-[#0B1F3A]">
                    <td className="py-3.5 px-5">Aggregate Summary</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                      {termSummary.results.reduce((s, r) => s + r.test_score, 0)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                      {termSummary.results.reduce((s, r) => s + r.exam_score, 0)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {termSummary.totalObtained} / {termSummary.totalPossible}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      {termSummary.overallGrade}
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-sky-700">
                      {termSummary.average !== null ? `${termSummary.average}% Avg` : '—'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Mobile Card List (Android & narrow viewports) */}
          <section className="md:hidden space-y-3" aria-label="Published Subject Results">
            {termSummary.results.map((item) => {
              const isFail = item.grade === 'F';
              return (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4"
                >
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#0B1F3A] truncate">
                        {item.subject_name}
                      </h3>
                      <p
                        className={`mt-0.5 text-xs ${
                          isFail ? 'text-red-700 font-medium' : 'text-slate-500'
                        }`}
                      >
                        {item.remark}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`text-lg font-bold font-mono ${
                          isFail ? 'text-red-600' : 'text-[#0B1F3A]'
                        }`}
                      >
                        {item.grade}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 block">Test (30)</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-800">
                        {item.test_score}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Exam (70)</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-800">
                        {item.exam_score}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Total (100)</span>
                      <span className="font-mono tabular-nums font-bold text-[#0B1F3A]">
                        {item.total_score}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
};
