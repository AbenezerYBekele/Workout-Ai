import React, { useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity } from 'react-native';

import { useGoogleAuth } from '../hooks/useGoogleAuth';
import { styles, COLORS } from '../styles/login.styles';

/**
 * Google sign-in button. Kept in its own component so the auth-session hook is
 * only mounted when a client ID is configured (see isGoogleSignInConfigured).
 */
export default function GoogleSignInButton({ disabled, onPress, onError, onLoadingChange }) {
  const [loading, setLoading] = useState(false);
  const { promptGoogleLogin, ready } = useGoogleAuth(onError, (value) => {
    setLoading(value);
    onLoadingChange?.(value);
  });

  return (
    <TouchableOpacity
      style={styles.socialButton}
      onPress={() => {
        onPress?.();
        promptGoogleLogin();
      }}
      disabled={disabled || !ready}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
    >
      {loading ? (
        <ActivityIndicator color={COLORS.primary} size="small" />
      ) : (
        <Text style={styles.socialButtonText}>Google</Text>
      )}
    </TouchableOpacity>
  );
}
