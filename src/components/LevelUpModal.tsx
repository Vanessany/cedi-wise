import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Level } from '../data/badges';

interface Props {
  visible: boolean;
  oldLevel: number;
  newLevelData: Level | null;
  xpEarned: number;
  onClose: () => void;
}

export default function LevelUpModal({ visible, oldLevel, newLevelData, xpEarned, onClose }: Props) {
  const scaleAnim = new Animated.Value(0.5);
  const opacityAnim = new Animated.Value(0);

  useEffect(() => {
    if (visible && newLevelData) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 300);
      
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          tension: 50,
          useNativeDriver: true
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true
        })
      ]).start();
    } else {
      scaleAnim.setValue(0.5);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  if (!newLevelData) return null;

  return (
    <Modal visible={visible} animationType="fade" transparent={true}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.card, { opacity: opacityAnim, transform: [{ scale: scaleAnim }] }]}>
          
          <Text style={styles.confetti}>🎉🎊✨</Text>
          <Text style={styles.title}>LEVEL UP!</Text>
          
          <View style={styles.levelRow}>
            <View style={styles.levelBox}>
              <Text style={styles.levelNum}>Lv.{oldLevel}</Text>
            </View>
            <Text style={styles.arrow}>➔</Text>
            <View style={[styles.levelBox, styles.levelBoxActive]}>
              <Text style={styles.levelNumActive}>Lv.{newLevelData.level}</Text>
            </View>
          </View>

          <Text style={styles.emojiHero}>{newLevelData.emoji}</Text>
          <Text style={styles.rankName}>{newLevelData.title}</Text>
          
          <View style={styles.xpPill}>
            <Text style={styles.xpTxt}>+{xpEarned} XP Earned</Text>
          </View>

          <TouchableOpacity style={styles.btn} onPress={() => { Haptics.selectionAsync(); onClose(); }}>
            <Text style={styles.btnTxt}>Awesome! 🎉</Text>
          </TouchableOpacity>

        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { backgroundColor: '#FFF', borderRadius: 32, padding: 32, width: '100%', alignItems: 'center', shadowColor: '#F4C430', shadowOffset: {width:0, height:0}, shadowOpacity: 0.5, shadowRadius: 30, elevation: 10 },
  confetti: { fontSize: 40, marginBottom: 16 },
  title: { fontSize: 32, fontWeight: '900', color: '#1A1A1A', letterSpacing: 2, marginBottom: 24 },
  
  levelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  levelBox: { backgroundColor: '#F5F5F5', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  levelNum: { fontSize: 18, fontWeight: '800', color: '#9E9E9E' },
  arrow: { fontSize: 24, color: '#2D8A4E', marginHorizontal: 16, fontWeight: '800' },
  levelBoxActive: { backgroundColor: '#E8F5E9', borderWidth: 2, borderColor: '#2D8A4E' },
  levelNumActive: { fontSize: 20, fontWeight: '900', color: '#2D8A4E' },
  
  emojiHero: { fontSize: 80, marginBottom: 16, textShadowColor: 'rgba(0,0,0,0.1)', textShadowOffset: {width:0, height:4}, textShadowRadius: 10 },
  rankName: { fontSize: 28, fontWeight: '800', color: '#2D8A4E', marginBottom: 16, textAlign: 'center' },
  
  xpPill: { backgroundColor: '#FFF3E0', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, marginBottom: 32 },
  xpTxt: { color: '#E65100', fontSize: 16, fontWeight: '800' },
  
  btn: { backgroundColor: '#2D8A4E', width: '100%', paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  btnTxt: { color: '#FFF', fontSize: 18, fontWeight: '800' }
});
