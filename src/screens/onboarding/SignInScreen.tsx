import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView,
  Platform, ActivityIndicator, StatusBar, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabase';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export default function SignInScreen({ navigation }: Props) {
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState('');

  const passwordRef = useRef<TextInput>(null);

  async function handleSignIn() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setLoading(true);
    const { success, error: authError } = await signIn(email, password);
    setLoading(false);

    if (!success && authError) {
      setError(authError);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const onboarded = await AsyncStorage.getItem('@cedi_wise_onboarding_complete');
    if (onboarded !== 'true') {
      navigation.navigate('OnboardingFlow');
    }
    // else RootNavigator handles it automatically
  }

  async function handleForgotPassword() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!email.trim()) {
      setError('Please enter your email address first, then tap Forgot Password.');
      return;
    }

    setResetLoading(true);
    const redirectUrl = Linking.createURL('/reset-password');
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      { redirectTo: redirectUrl }
    );
    setResetLoading(false);

    if (resetError) {
      setError(resetError.message);
    } else {
      Alert.alert(
        '📧 Check Your Email',
        `We sent a password reset link to ${email}. Check your inbox and follow the link to reset your password.`,
        [{ text: 'OK' }]
      );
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
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.backText}>← Back</Text>
            </TouchableOpacity>

            <View style={styles.headerSection}>
              <Text style={styles.headerEmoji}>👋</Text>
              <Text style={styles.headerTitle}>Welcome Back!</Text>
              <Text style={styles.headerSubtitle}>
                Good to see you again. Let's check on your money 💚
              </Text>
            </View>

            {error ? (
              <View style={styles.errorCard}>
                <Text style={styles.errorIcon}>⚠️</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.form}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Email Address 📧</Text>
                <TextInput
                  style={styles.input}
                  placeholder="your@email.com"
                  placeholderTextColor="#BDBDBD"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Password 🔒</Text>
                  <TouchableOpacity
                    onPress={handleForgotPassword}
                    disabled={resetLoading}
                  >
                    {resetLoading
                      ? <ActivityIndicator size="small" color="#2D8A4E" />
                      : <Text style={styles.forgotText}>Forgot password?</Text>
                    }
                  </TouchableOpacity>
                </View>
                <View style={styles.passwordRow}>
                  <TextInput
                    ref={passwordRef}
                    style={[styles.input, styles.passwordInput]}
                    placeholder="Your password"
                    placeholderTextColor="#BDBDBD"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    returnKeyType="done"
                    onSubmitEditing={handleSignIn}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => { setShowPassword(!showPassword); Haptics.selectionAsync(); }}
                  >
                    <Text style={styles.eyeText}>{showPassword ? '🙈' : '👁️'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.submitButton, loading && styles.disabled]}
              onPress={handleSignIn}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading
                ? <ActivityIndicator color="#FFF" />
                : <Text style={styles.submitText}>Sign In 🚀</Text>
              }
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.signUpLink}
              onPress={() => { Haptics.selectionAsync(); navigation.navigate('SignUp'); }}
            >
              <Text style={styles.signUpText}>
                Don't have an account?{' '}
                <Text style={styles.signUpAction}>Sign Up →</Text>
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
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
  backButton: { paddingVertical: 16 },
  backText: { fontSize: 16, color: '#2D8A4E', fontWeight: '600' },
  headerSection: { alignItems: 'center', marginBottom: 32 },
  headerEmoji: { fontSize: 52, marginBottom: 12 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: '#1A1A1A', marginBottom: 8 },
  headerSubtitle: { fontSize: 14, color: '#757575', textAlign: 'center', lineHeight: 21 },
  errorCard: {
    backgroundColor: '#FDEDEC', borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginBottom: 20, borderLeftWidth: 4, borderLeftColor: '#E74C3C',
  },
  errorIcon: { fontSize: 18 },
  errorText: { flex: 1, color: '#E74C3C', fontSize: 14, lineHeight: 20 },
  form: { gap: 16, marginBottom: 28 },
  fieldGroup: { gap: 6 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 14, fontWeight: '600', color: '#424242' },
  forgotText: { fontSize: 13, color: '#2D8A4E', fontWeight: '600' },
  input: {
    height: 52, backgroundColor: '#F5F5F5', borderRadius: 12,
    paddingHorizontal: 16, fontSize: 15, color: '#1A1A1A',
    borderWidth: 1.5, borderColor: 'transparent',
  },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  eyeButton: {
    height: 52, width: 52, backgroundColor: '#F5F5F5',
    borderRadius: 12, borderTopLeftRadius: 0, borderBottomLeftRadius: 0,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'transparent', borderLeftWidth: 0,
  },
  eyeText: { fontSize: 18 },
  submitButton: {
    backgroundColor: '#2D8A4E', paddingVertical: 16, borderRadius: 14,
    alignItems: 'center', marginBottom: 16,
    shadowColor: '#2D8A4E', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
  },
  disabled: { opacity: 0.7 },
  submitText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
  signUpLink: { alignItems: 'center', paddingVertical: 8 },
  signUpText: { fontSize: 14, color: '#757575' },
  signUpAction: { color: '#2D8A4E', fontWeight: '700' },
});