import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';

type Props = { navigation: any; };

export default function WelcomeScreen({ navigation }: Props) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <Text style={styles.flag}>🇬🇭</Text>
      <Text style={styles.title}>CEDI WISE</Text>
      <Text style={styles.tagline}>Your Money. Your Future. Your Rules.</Text>
      <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('SignUp')}>
        <Text style={styles.buttonText}>Get Started →</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#2D8A4E', alignItems: 'center', justifyContent: 'center', padding: 24 },
  flag: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 42, fontWeight: '800', color: '#F4C430', letterSpacing: 6, marginBottom: 8 },
  tagline: { fontSize: 16, color: 'rgba(255,255,255,0.9)', textAlign: 'center', marginBottom: 40 },
  button: { backgroundColor: '#F4C430', paddingVertical: 16, borderRadius: 14, width: '100%', alignItems: 'center' },
  buttonText: { fontSize: 17, fontWeight: '700', color: '#1A1A1A' },
});