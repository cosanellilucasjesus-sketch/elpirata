import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  checkUserIsAdmin,
  formatGoogleAuthError,
  GoogleAuthIntent,
  GoogleSignInResult,
  isPrimaryAdminUser,
  PRIMARY_ADMIN_EMAIL,
  registerWithEmailPassword,
  resetPasswordWithEmail,
  resolveGoogleRedirectOnStartup,
  signInWithEmailPassword,
  signInWithGoogleSmart,
  signOutFirebase,
} from '../firebase';

export type UserRole = 'admin' | 'cliente';

export interface RedirectAuthEvent {
  user: User | null;
  intent: GoogleAuthIntent | null;
  isAdmin: boolean;
  errorMessage: string | null;
}

interface FirebaseContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  isCloudAdmin: boolean;
  userRole: UserRole;
  isAuthActionPending: boolean;
  redirectAuthEvent: RedirectAuthEvent | null;
  clearRedirectAuthEvent: () => void;
  signInWithGoogle: (intent?: GoogleAuthIntent) => Promise<GoogleSignInResult>;
  signUpWithEmail: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<User>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOutCloud: () => Promise<void>;
  refreshAdminStatus: () => Promise<boolean>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [isAuthActionPending, setIsAuthActionPending] = useState(false);
  const [redirectAuthEvent, setRedirectAuthEvent] =
    useState<RedirectAuthEvent | null>(null);
  const latestUidRef = useRef<string | null>(null);

  const evaluateAdminStatus = useCallback(async (user: User | null) => {
    const targetUid = user?.uid ?? null;
    latestUidRef.current = targetUid;

    if (!user) {
      setIsCloudAdmin(false);
      return false;
    }

    await user.getIdToken().catch(() => {});

    if (isPrimaryAdminUser(user)) {
      if (latestUidRef.current === targetUid) {
        setIsCloudAdmin(true);
      }
      return true;
    }

    setIsCloudAdmin(false);
    const admin = await checkUserIsAdmin(user);
    if (latestUidRef.current === targetUid) {
      setIsCloudAdmin(admin);
    }
    return admin;
  }, []);

  useEffect(() => {
    let active = true;

    void resolveGoogleRedirectOnStartup().then(
      async ({ user, intent, error }) => {
        if (!active) return;
        if (error) {
          setRedirectAuthEvent({
            user: null,
            intent,
            isAdmin: false,
            errorMessage: formatGoogleAuthError(error),
          });
          return;
        }
        if (user) {
          latestUidRef.current = user.uid;
          const isAdmin = await evaluateAdminStatus(user);
          if (!active) return;
          setFirebaseUser(user);
          setAuthReady(true);
          let errorMessage: string | null = null;
          if (intent === 'admin' && !isAdmin) {
            errorMessage = `La cuenta ${user.email || ''} no tiene permisos de administrador. Iniciá sesión con ${PRIMARY_ADMIN_EMAIL}.`;
          }
          setRedirectAuthEvent({
            user,
            intent,
            isAdmin,
            errorMessage,
          });
        }
      }
    );

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      latestUidRef.current = user?.uid ?? null;
      if (!user) {
        setIsCloudAdmin(false);
      } else if (isPrimaryAdminUser(user)) {
        setIsCloudAdmin(true);
      } else {
        setIsCloudAdmin(false);
      }
      setFirebaseUser(user);
      if (active) {
        setAuthReady(true);
      }

      if (user) {
        void evaluateAdminStatus(user);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [evaluateAdminStatus]);

  const clearRedirectAuthEvent = useCallback(() => {
    setRedirectAuthEvent(null);
  }, []);

  const signInWithGoogle = useCallback(
    async (intent: GoogleAuthIntent = 'customer'): Promise<GoogleSignInResult> => {
      setIsAuthActionPending(true);
      try {
        const result = await signInWithGoogleSmart(intent);
        if (result.redirected || !result.user) {
          return result;
        }

        const user = result.user;
        latestUidRef.current = user.uid;
        if (isPrimaryAdminUser(user)) {
          setIsCloudAdmin(true);
        }
        setFirebaseUser(user);
        await evaluateAdminStatus(user);
        setAuthReady(true);
        return result;
      } finally {
        setIsAuthActionPending(false);
      }
    },
    [evaluateAdminStatus]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName?: string) => {
      setIsAuthActionPending(true);
      try {
        const user = await registerWithEmailPassword(email, password, displayName);
        latestUidRef.current = user.uid;
        setIsCloudAdmin(false);
        setFirebaseUser(user);
        await evaluateAdminStatus(user);
        setAuthReady(true);
        return user;
      } finally {
        setIsAuthActionPending(false);
      }
    },
    [evaluateAdminStatus]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      setIsAuthActionPending(true);
      try {
        const user = await signInWithEmailPassword(email, password);
        latestUidRef.current = user.uid;
        if (isPrimaryAdminUser(user)) {
          setIsCloudAdmin(true);
        }
        setFirebaseUser(user);
        await evaluateAdminStatus(user);
        setAuthReady(true);
        return user;
      } finally {
        setIsAuthActionPending(false);
      }
    },
    [evaluateAdminStatus]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    setIsAuthActionPending(true);
    try {
      await resetPasswordWithEmail(email);
    } finally {
      setIsAuthActionPending(false);
    }
  }, []);

  const signOutCloud = useCallback(async () => {
    setIsAuthActionPending(true);
    try {
      latestUidRef.current = null;
      await signOutFirebase();
      setIsCloudAdmin(false);
      setFirebaseUser(null);
      setRedirectAuthEvent(null);
    } finally {
      setIsAuthActionPending(false);
    }
  }, []);

  const refreshAdminStatus = useCallback(async () => {
    return evaluateAdminStatus(auth.currentUser);
  }, [evaluateAdminStatus]);

  const userRole: UserRole = authReady && isCloudAdmin ? 'admin' : 'cliente';

  const value = useMemo<FirebaseContextValue>(
    () => ({
      firebaseUser,
      authReady,
      isCloudAdmin,
      userRole,
      isAuthActionPending,
      redirectAuthEvent,
      clearRedirectAuthEvent,
      signInWithGoogle,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      signOutCloud,
      refreshAdminStatus,
    }),
    [
      firebaseUser,
      authReady,
      isCloudAdmin,
      userRole,
      isAuthActionPending,
      redirectAuthEvent,
      clearRedirectAuthEvent,
      signInWithGoogle,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      signOutCloud,
      refreshAdminStatus,
    ]
  );

  return (
    <FirebaseContext.Provider value={value}>
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase debe usarse dentro de FirebaseProvider');
  }
  return ctx;
}
