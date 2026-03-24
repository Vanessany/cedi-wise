import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Dimensions } from 'react-native';
import LottieView from 'lottie-react-native';
import * as Haptics from 'expo-haptics';
import { Level } from '../data/levelDefinitions';

interface Props {
  level: Level | null;
  onDismiss: () => void;
}

const { width } = Dimensions.get('window');

export default function LevelUpCelebration({ level, onDismiss }: Props) {
  useEffect(() => {
    if (level) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [level]);

  if (!level) return null;

  const getLevelMessage = (lvl: number) => {
    if (lvl <= 2) return "You're starting to see the money! 👀";
    if (lvl <= 5) return "Halfway to mastery! 📚";
    if (lvl === 10) return "FINANCIAL CHAMPION! You've conquered it all! 🏆";
    return "Keep climbing the ladder! 🏗️";
  };

  return (
    <Modal transparent visible={!!level} animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <LottieView
            source={require('../assets/confetti.json')}
            autoPlay
            loop={false}
            style={styles.lottie}
          />
          
          <Text style={styles.title}>LEVEL UP! 🎊</Text>
          <Text style={styles.emoji}>{level.emoji}</Text>
          <Text style={styles.levelLabel}>Level {level.level}</Text>
          <Text style={styles.levelTitle}>{level.title}</Text>
          
          <View style={styles.progressRow}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: '100%' }]} />
            </View>
          </View>
          
          <Text style={styles.message}>{getLevelMessage(level.level)}</Text>
          
          <TouchableOpacity style={styles.button} onPress={onDismiss}>
            <Text style={styles.buttonText}>Let's Go! 🚀</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' },
  card: {
    width: width * 0.9,
    backgroundColor: '#FFF',
    borderRadius: 32,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  lottie: { position: 'absolute', top: 0, left: 0, right: 0, height: 300, width: '100%' },
  title: { fontSize: 28, fontWeight: '900', color: '#FFD700', textAlign: 'center', marginBottom: 24 },
  emoji: { fontSize: 80, marginBottom: 16 },
  levelLabel: { fontSize: 16, fontWeight: '700', color: '#666', letterSpacing: 1 },
  levelTitle: { fontSize: 32, fontWeight: '900', color: '#1A1A1A', marginBottom: 24, textAlign: 'center' },
  progressRow: { width: '100%', height: 12, backgroundColor: '#EEE', borderRadius: 6, marginBottom: 24, overflow: 'hidden' },
  progressBar: { flex: 1 },
  progressFill: { height: '100%', backgroundColor: '#2D8A4E' },
  message: { fontSize: 18, color: '#444', textAlign: 'center', fontStyle: 'italic', marginBottom: 32 },
  button: { width: '100%', height: 60, borderRadius: 20, backgroundColor: '#1A1A1A', justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: '#FFF', fontSize: 20, fontWeight: '800' }
});
