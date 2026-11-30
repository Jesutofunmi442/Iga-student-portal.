import React from 'react';
import { Lock } from 'lucide-react';
import { formatDateShort } from '../lib/utils';
import { StudentAvatar } from './StudentAvatar';
import type { StudentPortalBundle } from '../types/portal';

interface ProfileSectionProps {
  bundle: StudentPortalBundle;
}

export const ProfileSection: React.FC<ProfileSectionProps> = ({ bundle }) => {
  const { student, schoolClass, academicSession, schoolProfile } = bundle;

  const personalFields: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: 'Full Name', value: student.full_name },
    { label: 'Student ID', value: student.student_code, mono: true },
    { label: 'Assigned Class', value: schoolClass?.name || student.class_name || '—' },
    { label: 'Class Teacher', value: schoolClass?.teacher_name || '—' },
    { label: 'Academic Session', value: academicSession?.name || '—', mono: true },
    { label: 'Active Term', value: academicSession?.active_term || '—' },
    { label: 'Gender', value: student.gender || 'Not specified' },
    { label: 'Enrollment Category', value: student.student_type || 'Day Student' },
    {
      label: 'Parent / Guardian Phone',
      value: student.parent_phone || 'Not provided',
      mono: true,
    },
    {
      label: 'Date Enrolled',
      value: formatDateShort(student.created_at),
      mono: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-4 sm:gap-5">
            <StudentAvatar
              photoUrl={student.photo_url}
              fullName={student.full_name}
              sizeClass="w-24 h-24 sm:w-28 sm:h-28"
              textSizeClass="text-2xl sm:text-3xl"
            />
            <div>
              <p className="text-xs font-medium text-sky-700 inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                Official Read-Only Student Record
              </p>
              <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">
                {student.full_name}
              </h2>
              <p className="mt-1 text-sm text-slate-600 font-mono tabular-nums">
                {student.student_code} · {schoolClass?.name || student.class_name || '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Official Details Grid */}
        <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
          {personalFields.map((field) => (
            <div
              key={field.label}
              className="py-2.5 border-b border-slate-100 flex flex-col gap-1"
            >
              <dt className="text-xs font-medium text-slate-500">{field.label}</dt>
              <dd
                className={`text-sm sm:text-base font-medium text-[#0B1F3A] ${
                  field.mono ? 'font-mono tabular-nums' : ''
                }`}
              >
                {field.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* School Contact Information for Corrections */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <h3 className="text-base font-semibold text-[#0B1F3A]">
          Record Verification & School Administration
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          Student profile information is maintained strictly by Indomitable Genius Academy
          administration and cannot be edited from the Student Portal. If any detail above
          requires updating, please contact the school office.
        </p>

        {schoolProfile && (
          <dl className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">School Address</dt>
              <dd className="mt-0.5 font-medium text-slate-800">
                {schoolProfile.address || 'Indomitable Genius Academy'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Administration Phone</dt>
              <dd className="mt-0.5 font-medium font-mono tabular-nums text-slate-800">
                {schoolProfile.phone || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Official Email</dt>
              <dd className="mt-0.5 font-medium text-slate-800 break-all">
                {schoolProfile.email || '—'}
              </dd>
            </div>
          </dl>
        )}
      </section>
    </div>
  );
};
