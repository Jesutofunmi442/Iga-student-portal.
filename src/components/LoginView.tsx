import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, ArrowRight, KeyRound, Loader2, X } from 'lucide-react';
import { SCHOOL_LOGO_SRC } from './AcademyCrest';
import {
  isValidStudentAccessCodeFormat,
  normalizeStudentAccessCode,
} from '../lib/utils';

interface LoginViewProps {
  onSubmitAccessCode: (accessCode: string) => Promise<void>;
  initialError?: string | null;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onSubmitAccessCode,
  initialError = null,
}) => {
  const [accessCode, setAccessCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  useEffect(() => {
    setError(initialError);
  }, [initialError]);

  const normalized = normalizeStudentAccessCode(accessCode);
  const isReady = isValidStudentAccessCodeFormat(normalized);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    setAccessCode(raw);
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!normalized) {
      setError('Please enter your school-issued access code.');
      return;
    }
    if (!isReady) {
      setError('Access codes follow the IGA-XXXXXX format (for example, IGA-729481).');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmitAccessCode(normalized);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to verify your access code. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#07162B] flex items-center justify-center px-4 py-8 sm:px-6">
      {/* Architectural Geometric Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {/* Deep navy tonal depth */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 18% 15%, rgba(14, 165, 233, 0.16) 0%, transparent 46%), radial-gradient(circle at 85% 85%, rgba(2, 132, 199, 0.14) 0%, transparent 44%), linear-gradient(155deg, #07162B 0%, #0B1F3A 52%, #0F294D 100%)',
          }}
        />

        {/* Crisp SVG geometric lines, facets, and rings */}
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <defs>
            <pattern
              id="iga-grid"
              width="72"
              height="72"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 72 0 L 0 0 0 72"
                stroke="rgba(186, 230, 253, 0.045)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect width="1440" height="900" fill="url(#iga-grid)" />

          {/* Concentric precision rings (top-right) */}
          <circle
            cx="1240"
            cy="140"
            r="340"
            stroke="rgba(56, 189, 248, 0.12)"
            strokeWidth="1"
          />
          <circle
            cx="1240"
            cy="140"
            r="240"
            stroke="rgba(56, 189, 248, 0.16)"
            strokeWidth="1"
            strokeDasharray="6 8"
          />
          <circle
            cx="1240"
            cy="140"
            r="140"
            stroke="rgba(220, 38, 38, 0.22)"
            strokeWidth="1.2"
          />

          {/* Concentric precision arcs (bottom-left) */}
          <circle
            cx="140"
            cy="790"
            r="360"
            stroke="rgba(56, 189, 248, 0.1)"
            strokeWidth="1"
          />
          <circle
            cx="140"
            cy="790"
            r="250"
            stroke="rgba(255, 255, 255, 0.07)"
            strokeWidth="1"
          />

          {/* Abstract geometric facets */}
          <polygon
            points="0,0 420,0 240,260 0,180"
            fill="rgba(19, 45, 82, 0.55)"
            stroke="rgba(56, 189, 248, 0.12)"
            strokeWidth="1"
          />
          <polygon
            points="1440,900 1020,900 1210,620 1440,710"
            fill="rgba(16, 42, 76, 0.6)"
            stroke="rgba(56, 189, 248, 0.12)"
            strokeWidth="1"
          />

          {/* Subtle diagonal architectural lines */}
          <line
            x1="-40"
            y1="610"
            x2="520"
            y2="50"
            stroke="rgba(56, 189, 248, 0.1)"
            strokeWidth="1"
          />
          <line
            x1="920"
            y1="880"
            x2="1480"
            y2="320"
            stroke="rgba(56, 189, 248, 0.1)"
            strokeWidth="1"
          />
          <line
            x1="960"
            y1="880"
            x2="1480"
            y2="360"
            stroke="rgba(220, 38, 38, 0.24)"
            strokeWidth="1"
          />

          {/* Small geometric diamond markers */}
          <rect
            x="232"
            y="252"
            width="10"
            height="10"
            transform="rotate(45 237 257)"
            fill="#38BDF8"
            fillOpacity="0.45"
          />
          <rect
            x="1205"
            y="615"
            width="10"
            height="10"
            transform="rotate(45 1210 620)"
            fill="#DC2626"
            fillOpacity="0.55"
          />
        </svg>
      </div>

      {/* Centered Login Experience */}
      <motion.main
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[430px]"
      >
        {/* Prominent School Logo & Identity at Top */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white p-2 border-2 border-sky-300/60 shadow-[0_14px_36px_-8px_rgba(2,132,199,0.45)] mb-3.5 overflow-hidden">
            <img
              src={SCHOOL_LOGO_SRC}
              alt="Indomitable Genius Academy logo"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <p className="text-base sm:text-lg font-bold tracking-tight text-white">
            Indomitable Genius Academy
          </p>
        </div>

        {/* Clean White Login Card */}
        <section className="relative bg-white rounded-3xl border border-white/80 shadow-[0_24px_60px_-15px_rgba(3,10,24,0.6)] overflow-hidden">
          {/* Top School Color Accent Bar (Sky Blue + Small Red Accent) */}
          <div className="h-1.5 w-full flex" aria-hidden="true">
            <div className="flex-1 bg-[#0284C7]" />
            <div className="w-16 bg-[#DC2626]" />
          </div>

          <div className="p-6 sm:p-8">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-[#0B1F3A]">
                Student Login
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Enter your school-issued access code.
              </p>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                <span>{error}</span>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label
                  htmlFor="student-access-code"
                  className="sr-only"
                >
                  School-issued access code
                </label>
                <div className="relative group">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 group-focus-within:text-[#0284C7] transition-colors">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <input
                    id="student-access-code"
                    name="accessCode"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={14}
                    placeholder="IGA-729481"
                    value={accessCode}
                    onChange={handleInputChange}
                    disabled={submitting}
                    className="w-full min-h-[56px] pl-12 pr-11 py-3.5 rounded-2xl border border-slate-300 bg-slate-50/70 hover:bg-white hover:border-slate-400 focus:bg-white font-mono text-lg font-medium tracking-widest text-[#0B1F3A] placeholder:text-slate-400 placeholder:tracking-wider focus:outline-none focus:border-[#0284C7] focus:ring-4 focus:ring-sky-500/15 transition-all disabled:opacity-60"
                  />
                  {accessCode.length > 0 && !submitting && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccessCode('');
                        setError(null);
                      }}
                      aria-label="Clear access code"
                      className="absolute inset-y-0 right-1.5 my-auto w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="group w-full min-h-[54px] px-6 py-3.5 rounded-2xl bg-[#0B1F3A] hover:bg-[#102A4C] active:scale-[0.985] text-white text-base font-semibold flex items-center justify-center gap-2.5 shadow-md shadow-[#0B1F3A]/20 hover:shadow-lg hover:shadow-[#0284C7]/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500/30 transition-all cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-sky-300" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>Login</span>
                    <ArrowRight className="w-4 h-4 text-sky-300 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>
          </div>
        </section>
      </motion.main>
    </div>
  );
};
