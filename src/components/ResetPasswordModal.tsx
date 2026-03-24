import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../services/supabase';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ResetPasswordModal({ visible, onClose, onSuccess }: Props) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpdatePassword = async () => {
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Success', 'Your password has been updated safely!');
      onSuccess();
      onClose();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Reset Your Password</Text>
          <Text style={styles.subtitle}>Enter your new safe password below.</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>New Password 🔒</Text>
          <TextInput
            style={styles.input}
            placeholder="Min. 6 characters"
            placeholderTextColor="#BDBDBD"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={true} // For simplicity, always obscure
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.disabled]}
            onPress={handleUpdatePassword}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>Update Password ✓</Text>}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAFAFA', padding: 24 },
  header: { marginTop: 40, marginBottom: 30 },
  title: { fontSize: 28, fontWeight: '700', color: '#1A1A1A', marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#757575' },
  form: { gap: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#424242', marginBottom: -8 },
  input: {
    height: 52, backgroundColor: '#F5F5F5', borderRadius: 12,
    paddingHorizontal: 16, fontSize: 16, color: '#1A1A1A',
  },
  button: {
    backgroundColor: '#2D8A4E', paddingVertical: 16, borderRadius: 14,
    alignItems: 'center', marginTop: 10,
  },
  disabled: { opacity: 0.7 },
  buttonText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
});
