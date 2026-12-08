import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const PRIMARY_ADMIN_EMAIL = 'cosanellilucasjesus@gmail.com';
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface FirebaseProjectMeta {
  projectId: string;
  firestoreDatabaseId: string;
}

let cachedMeta: FirebaseProjectMeta | null = null;

function getFirebaseProjectMeta(): FirebaseProjectMeta {
  if (cachedMeta) return cachedMeta;
  let fileProjectId = '';
  let fileDatabaseId = '(default)';
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
        projectId?: string;
        firestoreDatabaseId?: string;
      };
      if (parsed.projectId) fileProjectId = String(parsed.projectId).trim();
      if (parsed.firestoreDatabaseId) {
        fileDatabaseId = String(parsed.firestoreDatabaseId).trim();
      }
    }
  } catch {
    // Fallback to environment variables
  }

  const projectId =
    (process.env.FIREBASE_PROJECT_ID || fileProjectId || '').trim();
  const firestoreDatabaseId =
    (process.env.FIREBASE_DATABASE_ID || fileDatabaseId || '(default)').trim();

  cachedMeta = { projectId, firestoreDatabaseId };
  return cachedMeta;
}

let certCache: { certs: Record<string, string>; expiresAtMs: number } | null =
  null;

function parseMaxAgeMs(cacheControlHeader: string | null): number {
  if (!cacheControlHeader) return 60 * 60 * 1000;
  const match = cacheControlHeader.match(/max-age=(\d+)/i);
  if (!match) return 60 * 60 * 1000;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds <= 0) return 60 * 60 * 1000;
  return Math.min(24 * 60 * 60 * 1000, seconds * 1000);
}

async function fetchGooglePublicCerts(
  forceRefresh = false
): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache && certCache.expiresAtMs > now) {
    return certCache.certs;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(GOOGLE_CERTS_URL, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`No se pudieron obtener certificados de Firebase (${res.status}).`);
    }
    const certs = (await res.json()) as Record<string, string>;
    if (!certs || typeof certs !== 'object') {
      throw new Error('Respuesta inválida de certificados de Firebase.');
    }
    const ttlMs = parseMaxAgeMs(res.headers.get('cache-control'));
    certCache = {
      certs,
      expiresAtMs: Date.now() + ttlMs,
    };
    return certs;
  } finally {
    clearTimeout(timer);
  }
}

function decodeBase64UrlJson<T>(segment: string): T {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    '='
  );
  const decoded = Buffer.from(padded, 'base64').toString('utf8');
  return JSON.parse(decoded) as T;
}

function decodeBase64UrlBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    '='
  );
  return Buffer.from(padded, 'base64');
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  token: string;
}

export type AuthGuardResult =
  | { ok: true; user: VerifiedFirebaseUser }
  | { ok: false; statusCode: 401 | 403 | 500; error: string };

export function extractBearerTokenFromHeaders(
  headers: Record<string, string | string[] | undefined>
): string {
  const raw = headers.authorization ?? headers.Authorization;
  const headerStr = Array.isArray(raw) ? String(raw[0] || '') : String(raw || '');
  const match = headerStr.trim().match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

export async function verifyFirebaseBearerToken(
  headers: Record<string, string | string[] | undefined>
): Promise<AuthGuardResult> {
  const token = extractBearerTokenFromHeaders(headers);
  if (!token) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Autenticación requerida. Iniciá sesión con tu cuenta verificada.',
    };
  }

  const { projectId } = getFirebaseProjectMeta();
  if (!projectId) {
    return {
      ok: false,
      statusCode: 500,
      error: 'Configuración de proyecto Firebase no disponible en el servidor.',
    };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Token de sesión con formato inválido.',
    };
  }

  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };

  try {
    header = decodeBase64UrlJson(parts[0]);
    payload = decodeBase64UrlJson(parts[1]);
  } catch {
    return {
      ok: false,
      statusCode: 401,
      error: 'No se pudo interpretar el token de sesión.',
    };
  }

  if (header.alg !== 'RS256' || !header.kid) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Algoritmo o identificador de clave inválido en el token.',
    };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    payload.aud !== projectId ||
    payload.iss !== `https://securetoken.google.com/${projectId}` ||
    typeof payload.sub !== 'string' ||
    !payload.sub ||
    payload.sub.length > 128
  ) {
    return {
      ok: false,
      statusCode: 401,
      error: 'El token no corresponde a este proyecto.',
    };
  }

  if (
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300
  ) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Tu sesión expiró. Volvé a iniciar sesión e intentá de nuevo.',
    };
  }

  let certs: Record<string, string>;
  try {
    certs = await fetchGooglePublicCerts(false);
    if (!certs[header.kid]) {
      certs = await fetchGooglePublicCerts(true);
    }
  } catch {
    return {
      ok: false,
      statusCode: 401,
      error: 'No se pudo validar la firma del token de sesión.',
    };
  }

  const pem = certs[header.kid];
  if (!pem) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Certificado de sesión no reconocido.',
    };
  }

  const signedContent = `${parts[0]}.${parts[1]}`;
  const signature = decodeBase64UrlBuffer(parts[2]);
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(signedContent);
  verifier.end();
  const isValidSig = verifier.verify(pem, signature);

  if (!isValidSig) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Firma de token de sesión inválida.',
    };
  }

  return {
    ok: true,
    user: {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.trim() : '',
      emailVerified: payload.email_verified === true,
      token,
    },
  };
}

async function isDelegatedAdminInFirestore(
  user: VerifiedFirebaseUser
): Promise<boolean> {
  const { projectId, firestoreDatabaseId } = getFirebaseProjectMeta();
  if (!projectId) return false;
  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(
    firestoreDatabaseId || '(default)'
  )}/documents/admins/${encodeURIComponent(user.uid)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(docUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${user.token}`,
      },
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function requireVerifiedAdmin(
  headers: Record<string, string | string[] | undefined>
): Promise<AuthGuardResult> {
  const authResult = await verifyFirebaseBearerToken(headers);
  if (!authResult.ok) return authResult;

  const { user } = authResult;
  if (!user.emailVerified || !user.email) {
    return {
      ok: false,
      statusCode: 403,
      error: 'Tu cuenta debe tener el correo verificado para operar funciones de administración.',
    };
  }

  if (user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    return authResult;
  }

  const delegated = await isDelegatedAdminInFirestore(user);
  if (delegated) {
    return authResult;
  }

  return {
    ok: false,
    statusCode: 403,
    error: 'Permisos insuficientes: esta acción requiere una cuenta administradora verificada.',
  };
}

export async function authorizeOrderStatusEmailRequest(
  headers: Record<string, string | string[] | undefined>,
  rawBody: unknown
): Promise<
  | { ok: true; isAdmin: boolean; effectiveBody: Record<string, unknown> }
  | { ok: false; statusCode: 401 | 403; error: string }
> {
  const authResult = await verifyFirebaseBearerToken(headers);
  if (!authResult.ok) {
    return {
      ok: false,
      statusCode: authResult.statusCode === 500 ? 401 : authResult.statusCode,
      error: authResult.error,
    };
  }

  const { user } = authResult;
  const bodyObj =
    rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
      ? ({ ...(rawBody as Record<string, unknown>) } as Record<string, unknown>)
      : {};

  const isPrimaryAdmin =
    user.emailVerified &&
    Boolean(user.email) &&
    user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
  const isAdmin =
    isPrimaryAdmin ||
    (user.emailVerified && Boolean(user.email) && (await isDelegatedAdminInFirestore(user)));

  if (isAdmin) {
    return {
      ok: true,
      isAdmin: true,
      effectiveBody: bodyObj,
    };
  }

  const requestedStatus = String(bodyObj.newStatus || 'Pendiente').trim();
  const previousStatus =
    typeof bodyObj.previousStatus === 'string'
      ? bodyObj.previousStatus.trim()
      : '';

  if (previousStatus || requestedStatus !== 'Pendiente') {
    return {
      ok: false,
      statusCode: 403,
      error:
        'Solo administradores verificados pueden enviar notificaciones de cambio de estado.',
    };
  }

  const orderObj =
    bodyObj.order && typeof bodyObj.order === 'object' && !Array.isArray(bodyObj.order)
      ? (bodyObj.order as Record<string, unknown>)
      : {};
  const requestedTo = String(bodyObj.to || orderObj.customerEmail || '')
    .trim()
    .toLowerCase();
  const userEmail = user.email.toLowerCase();

  if (!userEmail || requestedTo !== userEmail) {
    return {
      ok: false,
      statusCode: 403,
      error:
        'Solo podés solicitar confirmaciones de pedido al correo asociado a tu sesión.',
    };
  }

  // Strip admin-only template/business overrides from non-admin customer confirmation calls
  delete bodyObj.customTemplate;
  delete bodyObj.businessInfo;
  delete bodyObj.storeName;

  return {
    ok: true,
    isAdmin: false,
    effectiveBody: bodyObj,
  };
}
