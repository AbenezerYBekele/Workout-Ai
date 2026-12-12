import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth } from '../services/firebase';

WebBrowser.maybeCompleteAuthSession();

const CLIENT_IDS = {
  clientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
};

/**
 * Whether a Google OAuth client ID is configured for the current platform.
 * expo-auth-session throws if the platform's ID is missing, so callers must
 * only mount components that use `useGoogleAuth` when this is true.
 */
export const isGoogleSignInConfigured = () => {
  const key = { ios: 'iosClientId', android: 'androidClientId' }[Platform.OS] ?? 'clientId';
  return Boolean(CLIENT_IDS[key]);
};

/**
 * Wraps expo-auth-session's Google ID-token flow and exchanges the resulting
 * id_token for a Firebase credential.
 *
 * @param {(code: string) => void} onError - receives a Firebase error code or message
 * @param {(loading: boolean) => void} setLoading - toggles the caller's spinner
 * @returns {{ promptGoogleLogin: () => void, ready: boolean }}
 */
export function useGoogleAuth(onError, setLoading) {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest(CLIENT_IDS);

  useEffect(() => {
    if (response?.type === 'success') {
      const credential = GoogleAuthProvider.credential(response.params.id_token);
      setLoading?.(true);
      signInWithCredential(auth, credential)
        .catch((error) => onError?.(error.code || 'Google Sign-In failed.'))
        .finally(() => setLoading?.(false));
    } else if (response?.type === 'error') {
      onError?.('Google Sign-In was cancelled or failed.');
    }
    // onError / setLoading are callbacks from the caller; re-running on their
    // identity would re-submit the same credential.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);

  return {
    ready: Boolean(request),
    promptGoogleLogin: () => {
      if (request) promptAsync();
    },
  };
}
