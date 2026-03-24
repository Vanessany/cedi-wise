import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Dimensions } from 'react-native';
import LottieView from 'lottie-react-native';
import * as Haptics from 'expo-haptics';
import { BadgeDefinition, getBadgeBorderColor } from '../data/badgeDefinitions';

interface Props {
  badge: BadgeDefinition | null;
  onDismiss: () => void;
}

const { width } = Dimensions.get('window');

export default function BadgeCelebration({ badge, onDismiss }: Props) {
  useEffect(() => {
    if (badge) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const timer = setTimeout(onDismiss, 5000);
      return () => clearTimeout(timer);
    }
  }, [badge]);

  if (!badge) return null;

  const borderColor = getBadgeBorderColor(badge.type);

  return (
    <Modal transparent visible={!!badge} animationType="fade">
      <View style={styles.overlay}>
        <View style={[styles.card, { borderColor }]}>
          <LottieView
            source={require('../assets/confetti.json')}
            autoPlay
            loop={false}
            style={styles.lottie}
          />
          
          <Text style={styles.emoji}>{badge.emoji}</Text>
          <Text style={styles.name}>{badge.name}</Text>
          
          <View style={[styles.typeBadge, { backgroundColor: borderColor }]}>
            <Text style={styles.typeText}>{badge.type.toUpperCase()}</Text>
          </View>
          
          <Text style={styles.description}>{badge.description}</Text>
          <Text style={styles.congrats}>You earned this! 🎉</Text>
          
          <TouchableOpacity style={[styles.button, { backgroundColor: borderColor }]} onPress={onDismiss}>
            <Text style={styles.buttonText}>Awesome! ✨</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  card: {
    width: width * 0.85,
    backgroundColor: '#FFF',
    borderRadius: 32,
    padding: 32,
    alignItems: 'center',
    borderWidth: 4,
  },
  lottie: { position: 'absolute', top: 0, left: 0, right: 0, height: 200, width: '100%' },
  emoji: { fontSize: 72, marginBottom: 16, marginTop: 20 },
  name: { fontSize: 28, fontWeight: '900', color: '#1A1A1A', textAlign: 'center', marginBottom: 8 },
  typeBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginBottom: 16 },
  typeText: { fontSize: 12, fontWeight: '800', color: '#FFF' },
  description: { fontSize: 16, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  congrats: { fontSize: 14, fontWeight: '700', color: '#2D8A4E', marginBottom: 32 },
  button: { width: '100%', height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: '#FFF', fontSize: 18, fontWeight: '800' }
});
