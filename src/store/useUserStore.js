import { create } from 'zustand';

/**
 * In-memory cache of the signed-in user's Firestore profile (users/{uid}).
 * Loaded once by the root layout so screens don't each re-read the document.
 */
export const useUserStore = create((set) => ({
  userProfile: null,
  setUserProfile: (profile) => set({ userProfile: profile }),
  clearUserProfile: () => set({ userProfile: null }),
}));
