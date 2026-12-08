import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  signOut,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDoc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const app = initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const PRIMARY_ADMIN_EMAIL = 'cosanellilucasjesus@gmail.com';
const PENDING_AUTH_REDIRECT_KEY = 'pirata_pending_auth_redirect';

export type GoogleAuthIntent = 'admin' | 'customer';

export interface GoogleSignInResult {
  user: User | null;
  redirected: boolean;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  const scheduleProbe = () => {
    window.setTimeout(() => {
      void testConnection();
    }, 5000);
  };
  if ('requestIdleCallback' in window) {
    (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(scheduleProbe, { timeout: 6000 });
  } else {
    scheduleProbe();
  }
} else {
  void testConnection();
}

export function isPrimaryAdminUser(user: User | null): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
}

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isPrimaryAdminUser(user)) return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function getFirebaseAuthHeaders(
  extra?: Record<string, string>
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...(extra || {}) };
  const user = auth.currentUser;
  if (user) {
    try {
      const token = await user.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore transient token errors
    }
  }
  return headers;
}

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
}

function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(display-mode: standalone)').matches) return true;
    const nav = window.navigator as Navigator & { standalone?: boolean };
    return Boolean(nav.standalone);
  } catch {
    return false;
  }
}

function isAndroidWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /; wv\)/i.test(ua) || (/Android/i.test(ua) && /Version\/[\d.]+/i.test(ua) && !/Chrome\/[\d.]+ Mobile/i.test(ua));
}

function shouldPreferRedirectOnTopLevel(): boolean {
  if (isEmbeddedIframe()) return false;
  return isAndroidWebView() || (isAndroidDevice() && isStandaloneDisplayMode());
}

export function extractFirebaseErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = String((err as { code?: unknown }).code || '').trim();
    if (code) return code;
  }
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/\b(auth\/[a-z0-9-]+)\b/i);
  return match ? match[1] : '';
}

export function formatGoogleAuthError(err: unknown): string {
  const code = extractFirebaseErrorCode(err);
  const msg = err instanceof Error ? err.message : String(err);
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    msg.includes('popup-closed-by-user') ||
    msg.includes('cancelled-popup-request')
  ) {
    return isAndroidDevice()
      ? 'Se cerró la ventana de Google antes de completar el ingreso. Si usás Android, verificá permitir ventanas emergentes o abrí la tienda directamente en Chrome.'
      : 'Cerraste la ventana de Google antes de completar el ingreso.';
  }

  if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
    return 'El navegador bloqueó la ventana emergente de Google. Permití ventanas emergentes para este sitio e intentá de nuevo.';
  }

  if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
    return `Este dominio (${host || 'actual'}) no está autorizado en Firebase Authentication (Authorized domains) para iniciar sesión con Google.`;
  }

  if (code === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
    return 'El acceso con Google no está habilitado en Firebase Authentication (Sign-in method).';
  }

  if (
    code === 'auth/operation-not-supported-in-this-environment' ||
    msg.includes('operation-not-supported-in-this-environment')
  ) {
    return 'Este navegador interno no permite ventanas emergentes de Google. Abrí la tienda en Google Chrome e intentá nuevamente.';
  }

  if (
    code === 'auth/web-storage-unsupported' ||
    msg.includes('web-storage-unsupported')
  ) {
    return 'Tu navegador tiene bloqueado el almacenamiento local o cookies necesarias para iniciar sesión. Habilitá cookies/almacenamiento e intentá de nuevo.';
  }

  if (
    code === 'auth/network-request-failed' ||
    msg.includes('network-request-failed')
  ) {
    return 'Sin conexión o red inestable al conectar con Google. Verificá tu internet e intentá nuevamente.';
  }

  if (
    code === 'auth/user-disabled' ||
    msg.includes('user-disabled')
  ) {
    return 'Esta cuenta fue deshabilitada en Firebase Authentication.';
  }

  return code
    ? `No pudimos conectar con Google (${code}). Intentá nuevamente.`
    : 'No pudimos iniciar sesión con Google. Intentá nuevamente.';
}

export function setPendingAuthRedirectIntent(intent: GoogleAuthIntent): void {
  try {
    sessionStorage.setItem(PENDING_AUTH_REDIRECT_KEY, intent);
  } catch {}
}

export function consumePendingAuthRedirectIntent(): GoogleAuthIntent | null {
  try {
    const val = sessionStorage.getItem(PENDING_AUTH_REDIRECT_KEY);
    if (val === 'admin' || val === 'customer') {
      sessionStorage.removeItem(PENDING_AUTH_REDIRECT_KEY);
      return val;
    }
  } catch {}
  return null;
}

export function clearPendingAuthRedirectIntent(): void {
  try {
    sessionStorage.removeItem(PENDING_AUTH_REDIRECT_KEY);
  } catch {}
}

function hasPossibleAuthRedirectParams(): boolean {
  if (typeof window === 'undefined') return false;
  const raw = `${window.location.search || ''}${window.location.hash || ''}`;
  return /(?:^|[?&#])(code|state|authRedirect|apiKey|mode)=/i.test(raw);
}

export async function resolveGoogleRedirectOnStartup(): Promise<{
  user: User | null;
  intent: GoogleAuthIntent | null;
  error: unknown;
}> {
  const savedIntent = consumePendingAuthRedirectIntent();
  if (!savedIntent && !hasPossibleAuthRedirectParams()) {
    return { user: null, intent: null, error: null };
  }
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      await result.user.getIdToken().catch(() => {});
      return {
        user: result.user,
        intent: savedIntent,
        error: null,
      };
    }
    return { user: null, intent: null, error: null };
  } catch (err) {
    return {
      user: null,
      intent: savedIntent,
      error: err,
    };
  }
}

export async function signInWithGoogleSmart(
  intent: GoogleAuthIntent = 'customer'
): Promise<GoogleSignInResult> {
  if (shouldPreferRedirectOnTopLevel()) {
    setPendingAuthRedirectIntent(intent);
    await signInWithRedirect(auth, googleProvider);
    return { user: null, redirected: true };
  }

  try {
    const credential = await signInWithPopup(auth, googleProvider);
    clearPendingAuthRedirectIntent();
    await credential.user.getIdToken().catch(() => {});
    return { user: credential.user, redirected: false };
  } catch (err) {
    const code = extractFirebaseErrorCode(err);
    const canFallbackToRedirect =
      !isEmbeddedIframe() &&
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported' ||
        (isAndroidDevice() && code === 'auth/internal-error'));

    if (canFallbackToRedirect) {
      setPendingAuthRedirectIntent(intent);
      await signInWithRedirect(auth, googleProvider);
      return { user: null, redirected: true };
    }

    throw err;
  }
}

export async function signInWithGooglePopup(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  await credential.user.getIdToken().catch(() => {});
  return credential.user;
}

export async function registerWithEmailPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName && displayName.trim()) {
    await updateProfile(credential.user, {
      displayName: displayName.trim(),
    }).catch(() => {});
  }
  void sendEmailVerification(credential.user).catch(() => {});
  await credential.user.getIdToken().catch(() => {});
  return credential.user;
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await credential.user.getIdToken().catch(() => {});
  return credential.user;
}

export async function resetPasswordWithEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

export async function signOutFirebase(): Promise<void> {
  clearPendingAuthRedirectIntent();
  await signOut(auth);
}
