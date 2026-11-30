import React, { useState } from 'react';

export const SCHOOL_LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/images__16__e7b201b6.jpeg`;

interface AcademyCrestProps {
  className?: string;
}

export const AcademyCrest: React.FC<AcademyCrestProps> = ({ className = 'w-9 h-9' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <div
        className={`${className} rounded-xl bg-white p-0.5 flex items-center justify-center overflow-hidden shadow-xs`}
      >
        <img
          src={SCHOOL_LOGO_SRC}
          alt="Indomitable Genius Academy crest"
          className="w-full h-full object-contain"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M24 3L6 10.2V23.4C6 34.1 13.7 42.9 24 45.5C34.3 42.9 42 34.1 42 23.4V10.2L24 3Z"
        fill="#0B1F3A"
        stroke="#38BDF8"
        strokeWidth="2"
      />
      <path
        d="M24 7.5L10 13.1V23.2C10 31.6 16 38.6 24 40.9C32 38.6 38 31.6 38 23.2V13.1L24 7.5Z"
        fill="#102A4C"
      />
      <path
        d="M15 21.5L24 16.5L33 21.5L24 26.5L15 21.5Z"
        fill="#38BDF8"
      />
      <path
        d="M18.5 24.5V30.5C18.5 31.8 21 33.2 24 33.2C27 33.2 29.5 31.8 29.5 30.5V24.5"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 22.5V29"
        stroke="#DC2626"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="32" cy="30.2" r="1.4" fill="#DC2626" />
    </svg>
  );
};
