import '../polyfills';

import React, { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AuthProvider, useAuth } from '../context/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useUserStore } from '../store/useUserStore';

function RootLayoutNav() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const segments = useSegments(); // e.g. ['login'], ['onboarding'], ['(tabs)', 'workout']

  const userProfile = useUserStore((state) => state.userProfile);
  const setUserProfile = useUserStore((state) => state.setUserProfile);
  const clearUserProfile = useUserStore((state) => state.clearUserProfile);

  // uid whose profile has finished loading (null = not loaded yet). Tracking
  // the uid rather than a boolean means a different account signing in is
  // never routed using the previous account's profile.
  const [profileLoadedFor, setProfileLoadedFor] = useState(null);
  const [profileError, setProfileError] = useState(null);

  // 1. Load the Firestore profile once per signed-in user (not on every navigation).
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      clearUserProfile();
      setProfileLoadedFor(null);
      return;
    }

    let cancelled = false;
    setProfileError(null);
    getDoc(doc(db, 'users', user.uid))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) setUserProfile(snap.data());
        else clearUserProfile();
        setProfileLoadedFor(user.uid);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('Error fetching user profile:', error);
        setProfileError(error);
      });

    return () => {
      cancelled = true;
    };
  }, [user, authLoading, setUserProfile, clearUserProfile]);

  // 2. Route guard: send the user to the one place they're allowed to be.
  const profileReady = !!user && profileLoadedFor === user.uid;
  useEffect(() => {
    if (authLoading) return;
    const current = segments[0];

    if (!user || profileError) {
      if (current !== 'login' && current !== 'register') router.replace('/login');
      return;
    }
    if (!profileReady) return;

    if (userProfile?.onboardingCompleted) {
      if (current !== '(tabs)') router.replace('/(tabs)');
    } else if (current !== 'onboarding') {
      router.replace('/onboarding');
    }
  }, [user, authLoading, profileReady, profileError, userProfile, segments, router]);

  if (authLoading || (user && !profileReady && !profileError)) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#38bdf8" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
});

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}