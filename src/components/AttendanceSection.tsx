import React, { useState } from 'react';
import { CalendarCheck, CheckCircle2, XCircle } from 'lucide-react';
import { computeAttendanceStats, TERM_ORDER } from '../lib/academicHelpers';
import { formatDateShort } from '../lib/utils';
import type { StudentPortalBundle, TermName } from '../types/portal';

interface AttendanceSectionProps {
  bundle: StudentPortalBundle;
}

export const AttendanceSection: React.FC<AttendanceSectionProps> = ({ bundle }) => {
  const [termFilter, setTermFilter] = useState<TermName | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Present' | 'Absent'>('ALL');

  const stats = computeAttendanceStats(bundle.attendance, termFilter);

  const visibleRecords = bundle.attendance.filter((record) => {
    if (termFilter !== 'ALL' && record.term !== termFilter) return false;
    if (statusFilter !== 'ALL' && record.status !== statusFilter) return false;
    return true;
  });

  const termBreakdown = TERM_ORDER.map((term) => ({
    term,
    ...computeAttendanceStats(bundle.attendance, term),
  }));

  return (
    <div className="space-y-6">
      {/* Header & Term Filter */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0B1F3A] tracking-tight">
              Attendance Record
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              {bundle.academicSession?.name || 'Academic Session'} ·{' '}
              {bundle.schoolClass?.name || bundle.student.class_name || 'Class'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter attendance by term"
            className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
          >
            <button
              type="button"
              role="tab"
              aria-selected={termFilter === 'ALL'}
              onClick={() => setTermFilter('ALL')}
              className={`min-h-[40px] px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                termFilter === 'ALL'
                  ? 'bg-[#0B1F3A] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              All Terms
            </button>
            {TERM_ORDER.map((term) => {
              const active = termFilter === term;
              return (
                <button
                  key={term}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTermFilter(term)}
                  className={`min-h-[40px] px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0B1F3A] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  <span className="sm:hidden">{term.replace(' Term', '')}</span>
                  <span className="hidden sm:inline">{term}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4 Attendance Metrics */}
      <section aria-label="Attendance Summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total School Days</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1F3A] font-mono tabular-nums">
            {stats.totalDays}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {termFilter === 'ALL' ? 'Across entire session' : termFilter}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Present Days</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-sky-700 font-mono tabular-nums">
            {stats.presentDays}
          </p>
          <p className="mt-1 text-xs text-slate-500">Days marked present</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Absent Days</p>
          <p
            className={`mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
              stats.absentDays > 0 ? 'text-red-600' : 'text-[#0B1F3A]'
            }`}
          >
            {stats.absentDays}
          </p>
          <p className="mt-1 text-xs text-slate-500">Days marked absent</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Attendance Percentage</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1F3A] font-mono tabular-nums">
            {stats.percentage !== null ? `${stats.percentage}%` : '—'}
          </p>
          <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-600 rounded-full transition-all duration-300"
              style={{ width: `${stats.percentage ?? 0}%` }}
            />
          </div>
        </div>
      </section>

      {/* Term Breakdown + Daily Attendance Register */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Term Breakdown */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <h3 className="text-base font-semibold text-[#0B1F3A] pb-3 border-b border-slate-100">
            Term Breakdown
          </h3>
          <div className="mt-3 divide-y divide-slate-100">
            {termBreakdown.map((item) => (
              <div key={item.term} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-900">{item.term}</p>
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                    {item.totalDays > 0
                      ? `${item.presentDays} present · ${item.absentDays} absent (${item.totalDays} days)`
                      : 'No days recorded'}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-sm font-bold text-[#0B1F3A]">
                  {item.percentage !== null ? `${item.percentage}%` : '—'}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Daily Attendance Log */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 sm:px-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[#0B1F3A]">
                Daily Attendance Register
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Read-only official class attendance entries
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80 self-start sm:self-auto">
              {(['ALL', 'Present', 'Absent'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    statusFilter === status
                      ? 'bg-white text-[#0B1F3A] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status === 'ALL' ? 'All' : status}
                </button>
              ))}
            </div>
          </div>

          {visibleRecords.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-800">
                No Attendance Records Found
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                {bundle.attendance.length === 0
                  ? 'Your class teacher has not recorded daily attendance for this session yet.'
                  : 'No attendance entries match the selected term or status filter.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 text-xs font-semibold border-b border-slate-200">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-4">Term</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRecords.map((record) => {
                    const isPresent = record.status === 'Present';
                    return (
                      <tr key={record.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-5 font-mono tabular-nums text-slate-800">
                          {formatDateShort(record.attendance_date)}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{record.term}</td>
                        <td className="py-3 px-5 text-right">
                          <span
                            className={`inline-flex items-center justify-end gap-1.5 font-medium ${
                              isPresent ? 'text-sky-700' : 'text-red-600'
                            }`}
                          >
                            {isPresent ? (
                              <CheckCircle2 className="w-4 h-4" />
                            ) : (
                              <XCircle className="w-4 h-4" />
                            )}
                            {record.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
