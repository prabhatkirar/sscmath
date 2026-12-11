import { initializeApp, getApps } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

let dbInstance: Firestore;
try {
  dbInstance = initializeFirestore(
    app,
    {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    },
    firebaseConfig.firestoreDatabaseId,
  );
} catch {
  try {
    dbInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  } catch {
    dbInstance = {} as Firestore;
  }
}
export const db = dbInstance;

let authInstance: any;
try {
  authInstance = getAuth(app);
  void setPersistence(authInstance, browserLocalPersistence).catch(() => {});
} catch {
  authInstance = {
    currentUser: null,
    onAuthStateChanged: (cb: (u: null) => void) => {
      cb(null);
      return () => {};
    },
  };
}
export const auth = authInstance;

export const OAUTH_CLIENT_ID = firebaseConfig.oAuthClientId ?? '';
let googleProviderInstance: GoogleAuthProvider | null = null;
try {
  googleProviderInstance = new GoogleAuthProvider();
  googleProviderInstance.setCustomParameters({ prompt: 'select_account' });
} catch {
  // Fallback if auth provider fails initialization
}
export const googleProvider = googleProviderInstance ?? ({} as GoogleAuthProvider);

async function testConnection(): Promise<void> {
  if (typeof window === 'undefined' || !db || typeof db.type !== 'string') return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    // Non-blocking catch for static hosting / offline
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase connection check: client is offline or unconfigured.');
    }
  }
}
void testConnection();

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
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: (auth.currentUser?.providerData ?? []).map((provider: { providerId?: string | null; email?: string | null }) => ({
        providerId: provider.providerId,
        email: provider.email,
      })),
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getReadableErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  if (!raw) return fallback;

  let extracted = raw.trim();
  if (extracted.startsWith('{')) {
    try {
      const parsed = JSON.parse(extracted) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        extracted = parsed.error.trim();
      }
    } catch {
      // Keep original message if not JSON
    }
  }

  const lower = extracted.toLowerCase();
  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied')) {
    return 'Permission denied while syncing your study data. Please refresh or sign in again.';
  }
  if (lower.includes('requires an index') || lower.includes('failed-precondition')) {
    return 'Study data query needs a quick sync. Please refresh the page and try again.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'Temporary sync limit reached. Please wait a moment and try again.';
  }
  if (lower.includes('no document to update') || lower.includes('not-found')) {
    return 'Session record could not be found. Please refresh and start a fresh session.';
  }
  if (lower.includes('client is offline') || lower.includes('unavailable') || lower.includes('network')) {
    return 'Network connection looks offline. Please check your internet and try again.';
  }
  return extracted || fallback;
}
