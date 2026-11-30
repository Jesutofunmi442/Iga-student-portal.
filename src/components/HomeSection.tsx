import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  FileText,
  GraduationCap,
} from 'lucide-react';
import {
  computeAttendanceStats,
  computeTermResults,
  getPerformanceStanding,
  getPrimaryDisplayTerm,
} from '../lib/academicHelpers';
import { StudentAvatar } from './StudentAvatar';
import type { StudentPortalBundle } from '../types/portal';

export type PortalSectionId =
  | 'home'
  | 'results'
  | 'history'
  | 'attendance'
  | 'profile';

interface HomeSectionProps {
  bundle: StudentPortalBundle;
  onNavigate: (section: PortalSectionId) => void;
}

export const HomeSection: React.FC<HomeSectionProps> = ({ bundle, onNavigate }) => {
  const { student, schoolClass, academicSession } = bundle;
  const activeTerm = academicSession?.active_term || 'First Term';
  const displayTerm = getPrimaryDisplayTerm(bundle);
  const termSummary = computeTermResults(bundle, displayTerm);
  const standing = getPerformanceStanding(termSummary.average);
  const attendanceStats = computeAttendanceStats(bundle.attendance, 'ALL');

  return (
    <div className="space-y-6">
      {/* Student Hero Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 sm:gap-5">
            <StudentAvatar
              photoUrl={student.photo_url}
              fullName={student.full_name}
              sizeClass="w-20 h-20 sm:w-24 sm:h-24"
              textSizeClass="text-2xl"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-sky-700">
                {bundle.schoolProfile?.name || 'Indomitable Genius Academy'}
              </p>
              <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight truncate">
                {student.full_name}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-600">
                <span className="font-mono font-medium text-[#0B1F3A] tabular-nums">
                  {student.student_code}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>{schoolClass?.name || student.class_name || 'Assigned Class'}</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>{academicSession?.name || 'Academic Session'}</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>{activeTerm}</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {student.student_type}
                {schoolClass?.teacher_name ? ` · Class Teacher: ${schoolClass.teacher_name}` : ''}
              </p>
            </div>
          </div>

          <div className="flex sm:flex-col items-stretch sm:items-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132d52] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              View My Results
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Performance & Attendance KPI Strip */}
      <section aria-label="Academic Summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            {termSummary.term} Average
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1F3A] font-mono tabular-nums">
            {termSummary.average !== null ? `${termSummary.average}%` : '—'}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {termSummary.isPublished && termSummary.average !== null
              ? `Overall Grade: ${termSummary.overallGrade}`
              : 'Awaiting result publication'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Performance Summary</p>
          <p className="mt-2 text-lg sm:text-xl font-bold text-[#0B1F3A] leading-snug">
            {standing.label}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 line-clamp-2">{standing.summary}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Published Subjects</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1F3A] font-mono tabular-nums">
            {termSummary.isPublished ? termSummary.results.length : 0}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {bundle.subjects.length} registered class subjects
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Session Attendance</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1F3A] font-mono tabular-nums">
            {attendanceStats.percentage !== null ? `${attendanceStats.percentage}%` : '—'}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {attendanceStats.totalDays > 0
              ? `${attendanceStats.presentDays} present of ${attendanceStats.totalDays} days`
              : 'No attendance logged yet'}
          </p>
        </div>
      </section>

      {/* Main Content Split: Subject Performance Snapshot & Quick Academic Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Published Term Subject Snapshot */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-[#0B1F3A]">
                Performance Snapshot · {termSummary.term}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Administrator-published subject scores out of 100
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="text-xs font-semibold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 min-h-[36px] px-2 cursor-pointer whitespace-nowrap"
            >
              Full Report
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {termSummary.isPublished && termSummary.results.length > 0 ? (
            <div className="mt-4 space-y-3.5">
              {termSummary.results.slice(0, 6).map((item) => {
                const isLow = item.grade === 'F';
                return (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium text-slate-800 truncate">
                        {item.subject_name}
                      </span>
                      <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-xs sm:text-sm">
                        <span className="text-slate-700 font-semibold">
                          {item.total_score}/100
                        </span>
                        <span
                          className={`w-6 text-center font-bold ${
                            isLow ? 'text-red-600' : 'text-[#0B1F3A]'
                          }`}
                        >
                          {item.grade}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isLow ? 'bg-red-600' : 'bg-sky-600'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, item.total_score))}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {termSummary.results.length > 6 && (
                <p className="pt-2 text-xs text-slate-500">
                  Showing 6 of {termSummary.results.length} published subjects. Open My Results
                  to view all subjects and download your PDF report card.
                </p>
              )}
            </div>
          ) : (
            <div className="py-10 text-center">
              <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                <BookOpen className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-800">
                No Published Results for {termSummary.term} Yet
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                Terminal scores become visible as soon as the School Administrator publishes
                results for {schoolClass?.name || 'your class'}.
              </p>
            </div>
          )}
        </section>

        {/* Academic Summary & Shortcuts */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="pb-4 border-b border-slate-100">
            <h3 className="text-base font-semibold text-[#0B1F3A]">
              Academic Standing & Records
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Quick overview of your current enrollment
            </p>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4 py-1 border-b border-slate-100">
              <dt className="text-slate-500">Academic Session</dt>
              <dd className="font-medium text-slate-900 tabular-nums">
                {academicSession?.name || '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1 border-b border-slate-100">
              <dt className="text-slate-500">Active Term</dt>
              <dd className="font-medium text-slate-900">{activeTerm}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1 border-b border-slate-100">
              <dt className="text-slate-500">Class</dt>
              <dd className="font-medium text-slate-900">
                {schoolClass?.name || student.class_name || '—'}
              </dd>
            </div>
            {termSummary.highestSubject && (
              <div className="flex items-center justify-between gap-4 py-1 border-b border-slate-100">
                <dt className="text-slate-500">Top Subject ({termSummary.term})</dt>
                <dd className="font-medium text-[#0B1F3A] text-right">
                  {termSummary.highestSubject.subject_name} (
                  <span className="font-mono tabular-nums">
                    {termSummary.highestSubject.total_score}%
                  </span>
                  )
                </dd>
              </div>
            )}
          </dl>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 hover:border-sky-300 hover:bg-sky-50/50 text-left flex items-center justify-between text-sm font-medium text-slate-800 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <GraduationCap className="w-4 h-4 text-sky-700" />
                Academic History
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 hover:border-sky-300 hover:bg-sky-50/50 text-left flex items-center justify-between text-sm font-medium text-slate-800 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <CalendarCheck className="w-4 h-4 text-sky-700" />
                Attendance Record
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
