import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { GoogleUserProfile } from '../types/file';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

let isSigningIn = false;
// Access token is cached strictly in memory (never in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;

export function toGoogleUserProfile(user: User): GoogleUserProfile {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Google User',
    email: user.email || '',
    photoURL: user.photoURL,
  };
}

export function initAuth(
  onAuthSuccess: (user: GoogleUserProfile, token: string) => void,
  onAuthMissingOrSignedOut: (firebaseUserPresentWithoutToken: boolean) => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      onAuthSuccess(toGoogleUserProfile(user), cachedAccessToken);
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      onAuthMissingOrSignedOut(Boolean(user));
    }
  });
}

export async function googleSignIn(
  selectAccount = false
): Promise<{ user: GoogleUserProfile; accessToken: string }> {
  const provider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({
    prompt: selectAccount ? 'select_account' : 'consent select_account',
  });

  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Google Drive permission was not granted. Please allow Google Drive access to continue.'
      );
    }
    cachedAccessToken = credential.accessToken;
    return {
      user: toGoogleUserProfile(result.user),
      accessToken: cachedAccessToken,
    };
  } finally {
    isSigningIn = false;
  }
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export function getCurrentUserUid(): string | null {
  return auth.currentUser?.uid ?? null;
}

export function clearInMemoryToken(): void {
  cachedAccessToken = null;
}

export async function logoutGoogle(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}
