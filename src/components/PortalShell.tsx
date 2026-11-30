import React from 'react';
import {
  CalendarCheck,
  FileText,
  GraduationCap,
  Home,
  LogOut,
  RefreshCw,
  User,
} from 'lucide-react';
import { AcademyCrest } from './AcademyCrest';
import { StudentAvatar } from './StudentAvatar';
import type { PortalSectionId } from './HomeSection';
import type { StudentPortalBundle } from '../types/portal';

interface PortalShellProps {
  bundle: StudentPortalBundle;
  activeSection: PortalSectionId;
  onSelectSection: (section: PortalSectionId) => void;
  onRefresh: () => Promise<void>;
  refreshing: boolean;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: PortalSectionId;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', mobileLabel: 'Home', icon: Home },
  { id: 'results', label: 'My Results', mobileLabel: 'Results', icon: FileText },
  {
    id: 'history',
    label: 'Academic History',
    mobileLabel: 'History',
    icon: GraduationCap,
  },
  {
    id: 'attendance',
    label: 'Attendance',
    mobileLabel: 'Attendance',
    icon: CalendarCheck,
  },
  { id: 'profile', label: 'My Profile', mobileLabel: 'Profile', icon: User },
];

export const PortalShell: React.FC<PortalShellProps> = ({
  bundle,
  activeSection,
  onSelectSection,
  onRefresh,
  refreshing,
  onSignOut,
  signingOut,
  children,
}) => {
  const activeItem =
    NAV_ITEMS.find((item) => item.id === activeSection) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B1F3A] text-white border-r border-slate-800 z-30">
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
          <AcademyCrest className="w-9 h-9 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-tight text-white truncate">
              IGA Student Portal
            </p>
            <p className="text-[11px] text-sky-300 truncate">
              Indomitable Genius Academy
            </p>
          </div>
        </div>

        {/* 5 Navigation Sections ONLY */}
        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Student Portal Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeSection;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Student Footer & Sign Out */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-3">
            <StudentAvatar
              photoUrl={bundle.student.photo_url}
              fullName={bundle.student.full_name}
              sizeClass="w-10 h-10"
              textSizeClass="text-xs"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {bundle.student.full_name}
              </p>
              <p className="text-[11px] font-mono text-sky-300 tabular-nums">
                {bundle.student.student_code}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            disabled={signingOut}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-white/15 hover:bg-red-600/20 hover:border-red-400/40 text-xs font-medium text-slate-200 hover:text-white flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-3.5 h-3.5" />
            {signingOut ? 'Signing Out...' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar (Desktop & Compact Mobile) */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 h-14 lg:h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <AcademyCrest className="w-7 h-7 lg:hidden shrink-0" />
            <h1 className="text-base lg:text-lg font-bold text-[#0B1F3A] truncate">
              {activeItem.label}
            </h1>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
            <span>{bundle.academicSession?.name || 'Current Session'}</span>
            <span aria-hidden="true">·</span>
            <span>{bundle.academicSession?.active_term || 'Term'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#0B1F3A] font-medium">
              {bundle.student.student_code}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              title="Refresh academic records"
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-sky-700' : ''}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              disabled={signingOut}
              className="lg:hidden min-h-[40px] px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (5 Sections ONLY) */}
      <nav
        aria-label="Mobile Student Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeSection;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer ${
                  active ? 'text-sky-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
