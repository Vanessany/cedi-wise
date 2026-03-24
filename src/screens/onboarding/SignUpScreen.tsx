/**
 * Cedi Wise — Sign Up Screen
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━
 * New user registration form.
 * Validates all fields before submitting.
 */

import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView,
  Platform, ActivityIndicator, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAuth } from '../../hooks/useAuth';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export default function SignUpScreen({ navigation }: Props) {
  const { signUp } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  function validateFields(): boolean {
    const errors: Record<string, string> = {};

    if (!name.trim()) {
      errors.name = 'Please enter your name';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address';
    }
    if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }
    if (password !== confirmPassword) {
      errors.confirm = 'Passwords do not match';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSignUp() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setError('');

    if (!validateFields()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setLoading(true);
    const { success, error: authError, sessionActive } = await signUp(email, password, name);
    setLoading(false);

    if (!success && authError) {
      setError(authError);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    if (sessionActive) {
      // App.tsx automatically routes logged-in users to OnboardingFlow, 
      // but we can also manually navigate if we want
      navigation.navigate('OnboardingFlow');
    } else {
      // Email confirmation is required
      setError('🎉 Account created! Please check your email and confirm your account before logging in.');
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FAFAFA" />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.backText}>← Back</Text>
            </TouchableOpacity>

            <View style={styles.headerSection}>
              <Text style={styles.headerEmoji}>🎓</Text>
              <Text style={styles.headerTitle}>Create Your Account</Text>
              <Text style={styles.headerSubtitle}>
                Join thousands of Ghanaian students managing money better
              </Text>
            </View>

            {/* Error Card */}
            {error ? (
              <View style={styles.errorCard}>
                <Text style={styles.errorIcon}>⚠️</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Form */}
            <View style={styles.form}>
              {/* Name */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>What should we call you? 👋</Text>
                <TextInput
                  style={[styles.input, fieldErrors.name ? styles.inputError : null]}
                  placeholder="e.g. Ama, Kofi, Abena..."
                  placeholderTextColor="#BDBDBD"
                  value={name}
                  onChangeText={(v) => { setName(v); setFieldErrors((p) => ({ ...p, name: '' })); }}
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                  autoCapitalize="words"
                />
                {fieldErrors.name ? <Text style={styles.fieldError}>{fieldErrors.name}</Text> : null}
              </View>

              {/* Email */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Email Address 📧</Text>
                <TextInput
                  ref={emailRef}
                  style={[styles.input, fieldErrors.email ? styles.inputError : null]}
                  placeholder="your@email.com"
                  placeholderTextColor="#BDBDBD"
                  value={email}
                  onChangeText={(v) => { setEmail(v); setFieldErrors((p) => ({ ...p, email: '' })); }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
                {fieldErrors.email ? <Text style={styles.fieldError}>{fieldErrors.email}</Text> : null}
              </View>

              {/* Password */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Password 🔒</Text>
                <View style={styles.passwordRow}>
                  <TextInput
                    ref={passwordRef}
                    style={[styles.input, styles.passwordInput, fieldErrors.password ? styles.inputError : null]}
                    placeholder="Min. 6 characters"
                    placeholderTextColor="#BDBDBD"
                    value={password}
                    onChangeText={(v) => { setPassword(v); setFieldErrors((p) => ({ ...p, password: '' })); }}
                    secureTextEntry={!showPassword}
                    returnKeyType="next"
                    onSubmitEditing={() => confirmRef.current?.focus()}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => { setShowPassword(!showPassword); Haptics.selectionAsync(); }}
                  >
                    <Text style={styles.eyeText}>{showPassword ? '🙈' : '👁️'}</Text>
                  </TouchableOpacity>
                </View>
                {fieldErrors.password ? <Text style={styles.fieldError}>{fieldErrors.password}</Text> : null}
              </View>

              {/* Confirm Password */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Confirm Password 🔒</Text>
                <View style={styles.passwordRow}>
                  <TextInput
                    ref={confirmRef}
                    style={[styles.input, styles.passwordInput, fieldErrors.confirm ? styles.inputError : null]}
                    placeholder="Repeat your password"
                    placeholderTextColor="#BDBDBD"
                    value={confirmPassword}
                    onChangeText={(v) => { setConfirmPassword(v); setFieldErrors((p) => ({ ...p, confirm: '' })); }}
                    secureTextEntry={!showConfirm}
                    returnKeyType="done"
                    onSubmitEditing={handleSignUp}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => { setShowConfirm(!showConfirm); Haptics.selectionAsync(); }}
                  >
                    <Text style={styles.eyeText}>{showConfirm ? '🙈' : '👁️'}</Text>
                  </TouchableOpacity>
                </View>
                {fieldErrors.confirm ? <Text style={styles.fieldError}>{fieldErrors.confirm}</Text> : null}
              </View>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.submitButton, loading && styles.submitButtonDisabled]}
              onPress={handleSignUp}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>Create Account 🚀</Text>
              )}
            </TouchableOpacity>

            {/* Sign In Link */}
            <TouchableOpacity
              style={styles.signInLink}
              onPress={() => { Haptics.selectionAsync(); navigation.navigate('SignIn'); }}
            >
              <Text style={styles.signInText}>
                Already have an account?{' '}
                <Text style={styles.signInAction}>Sign In →</Text>
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAFAFA' },
  safeArea: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  backButton: { paddingVertical: 16 },
  backText: { fontSize: 16, color: '#2D8A4E', fontWeight: '600' },

  headerSection: { alignItems: 'center', marginBottom: 28 },
  headerEmoji: { fontSize: 48, marginBottom: 12 },
  headerTitle: { fontSize: 26, fontWeight: '700', color: '#1A1A1A', marginBottom: 8 },
  headerSubtitle: { fontSize: 14, color: '#757575', textAlign: 'center', lineHeight: 21 },

  errorCard: {
    backgroundColor: '#FDEDEC',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#E74C3C',
  },
  errorIcon: { fontSize: 18 },
  errorText: { flex: 1, color: '#E74C3C', fontSize: 14, lineHeight: 20 },

  form: { gap: 16, marginBottom: 24 },
  fieldGroup: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: '#424242' },
  input: {
    height: 52,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#1A1A1A',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  inputError: { borderColor: '#E74C3C', backgroundColor: '#FDEDEC' },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  eyeButton: {
    height: 52,
    width: 52,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderLeftWidth: 0,
  },
  eyeText: { fontSize: 18 },
  fieldError: { fontSize: 12, color: '#E74C3C', marginTop: 2 },

  submitButton: {
    backgroundColor: '#2D8A4E',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#2D8A4E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  submitButtonDisabled: { opacity: 0.7 },
  submitText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },

  signInLink: { alignItems: 'center', paddingVertical: 8 },
  signInText: { fontSize: 14, color: '#757575' },
  signInAction: { color: '#2D8A4E', fontWeight: '700' },
});