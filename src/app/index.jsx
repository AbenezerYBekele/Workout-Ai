import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

/**
 * Entry route. Shown only for a moment: the root layout redirects to /login,
 * /onboarding or /(tabs) once auth state and the profile have loaded.
 */
export default function Index() {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#38bdf8" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
});
