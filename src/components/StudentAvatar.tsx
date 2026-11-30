import React, { useState } from 'react';

interface StudentAvatarProps {
  photoUrl?: string | null;
  fullName: string;
  sizeClass?: string;
  textSizeClass?: string;
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  photoUrl,
  fullName,
  sizeClass = 'w-16 h-16',
  textSizeClass = 'text-lg',
}) => {
  const [failed, setFailed] = useState(false);

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'IG';

  if (photoUrl && !failed) {
    return (
      <div
        className={`${sizeClass} relative shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100`}
      >
        <img
          src={photoUrl}
          alt={`${fullName} portrait`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 rounded-xl border border-[#0B1F3A]/15 bg-[#0B1F3A] text-white flex items-center justify-center font-semibold tracking-wide select-none ${textSizeClass}`}
      aria-label={`${fullName} initials avatar`}
    >
      {initials}
    </div>
  );
};
