import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { AcademicHistorySection } from './components/AcademicHistorySection';
import { AcademyCrest } from './components/AcademyCrest';
import { AttendanceSection } from './components/AttendanceSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeSection, type PortalSectionId } from './components/HomeSection';
import { LoginView } from './components/LoginView';
import { PortalShell } from './components/PortalShell';
import { ProfileSection } from './components/ProfileSection';
import { ResultsSection } from './components/ResultsSection';
import { auth, isFirebaseConfigured } from './lib/firebase';
import {
  fetchStudentPortalBundle,
  getActiveStudentPortalSession,
  signOutStudentPortalSession,
  verifyStudentAccessCode,
} from './lib/studentPortalBridge';
import type { StudentPortalBundle, StudentPortalSessionInfo } from './types/portal';

function StudentPortalApp() {
  const [booting, setBooting] = useState(true);
  const [bundle, setBundle] = useState<StudentPortalBundle | null>(null);
  const [activeSection, setActiveSection] = useState<PortalSectionId>('home');
  const [authError, setAuthError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const loginInProgressRef = useRef(false);

  const loadSessionBundle = useCallback(
    async (sessionInfo: StudentPortalSessionInfo) => {
      try {
        const data = await fetchStudentPortalBundle(sessionInfo);
        setBundle(data);
        setAuthError(null);
      } catch (err) {
        // If access code was revoked or replaced, security rules deny access: clean up local session
        await signOutStudentPortalSession().catch(() => undefined);
        setBundle(null);
        const msg = err instanceof Error ? err.message : '';
        if (
          msg.toLowerCase().includes('permission') ||
          msg.toLowerCase().includes('insufficient')
        ) {
          setAuthError(
            'Your previous session is no longer active because your access code was revoked or replaced. Please sign in with a valid access code.'
          );
        } else {
          setAuthError(
            msg || 'Unable to load your student records. Please sign in again.'
          );
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setBooting(false);
      setAuthError('Firebase configuration is missing.');
      return;
    }

    let isMounted = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!isMounted) return;
      if (loginInProgressRef.current) {
        setBooting(false);
        return;
      }
      if (!user) {
        setBundle(null);
        setBooting(false);
        return;
      }

      try {
        const sessionInfo = await getActiveStudentPortalSession();
        if (!isMounted || loginInProgressRef.current) return;
        if (sessionInfo) {
          await loadSessionBundle(sessionInfo);
        } else {
          setBundle(null);
        }
      } finally {
        if (isMounted) {
          setBooting(false);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [loadSessionBundle]);

  const handleLoginWithAccessCode = async (accessCode: string) => {
    setAuthError(null);
    loginInProgressRef.current = true;
    try {
      const sessionInfo = await verifyStudentAccessCode({ accessCode });
      const data = await fetchStudentPortalBundle(sessionInfo);
      setBundle(data);
      setActiveSection('home');
    } finally {
      loginInProgressRef.current = false;
    }
  };

  const handleRefresh = async () => {
    if (!bundle) return;
    setRefreshing(true);
    try {
      await loadSessionBundle(bundle.sessionInfo);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOutStudentPortalSession();
      setBundle(null);
      setActiveSection('home');
      setAuthError(null);
    } finally {
      setSigningOut(false);
    }
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <AcademyCrest className="w-12 h-12 mb-4" />
        <div className="inline-flex items-center gap-2.5 text-sm font-medium text-[#0B1F3A]">
          <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
          <span>Verifying student portal session...</span>
        </div>
      </div>
    );
  }

  if (!bundle) {
    return (
      <LoginView
        onSubmitAccessCode={handleLoginWithAccessCode}
        initialError={authError}
      />
    );
  }

  return (
    <PortalShell
      bundle={bundle}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onRefresh={handleRefresh}
      refreshing={refreshing}
      onSignOut={handleSignOut}
      signingOut={signingOut}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeSection === 'home' && (
            <HomeSection bundle={bundle} onNavigate={setActiveSection} />
          )}
          {activeSection === 'results' && <ResultsSection bundle={bundle} />}
          {activeSection === 'history' && <AcademicHistorySection bundle={bundle} />}
          {activeSection === 'attendance' && <AttendanceSection bundle={bundle} />}
          {activeSection === 'profile' && <ProfileSection bundle={bundle} />}
        </motion.div>
      </AnimatePresence>
    </PortalShell>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <StudentPortalApp />
      </ErrorBoundary>
    </MotionConfig>
  );
}
