import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { BadgeDefinition } from '../data/badges';

interface Props {
  visible: boolean;
  badge: BadgeDefinition | null;
  onClose: () => void;
}

export default function BadgeUnlockModal({ visible, badge, onClose }: Props) {
  const scaleAnim = new Animated.Value(0.5);
  const opacityAnim = new Animated.Value(0);

  useEffect(() => {
    if (visible && badge) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), 200);
      
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 3,
          tension: 40,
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

  if (!badge) return null;

  const rarity = ((badge as any).rarity || badge.type || 'common').toString();

  const getRarityColor = () => {
    switch (rarity.toLowerCase()) {
      case 'legendary': return '#FFB300';
      case 'epic': return '#9C27B0';
      case 'rare': return '#2196F3';
      default: return '#4CAF50';
    }
  };

  const getBgColor = () => {
    switch (rarity.toLowerCase()) {
      case 'legendary': return '#FFF8E1';
      case 'epic': return '#F3E5F5';
      case 'rare': return '#E3F2FD';
      default: return '#E8F5E9';
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={true}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.card, { opacity: opacityAnim, transform: [{ scale: scaleAnim }] }]}>
          
          <Text style={styles.stars}>✨💎✨</Text>
          <Text style={styles.title}>BADGE UNLOCKED!</Text>

          <View style={[styles.badgeCircle, { backgroundColor: getBgColor(), borderColor: getRarityColor() }]}>
            <Text style={styles.badgeEmoji}>{badge.emoji}</Text>
          </View>

          <View style={[styles.rarityPill, { backgroundColor: getRarityColor() }]}>
            <Text style={styles.rarityTxt}>{rarity.toUpperCase()}</Text>
          </View>

          <Text style={styles.badgeName}>{badge.name}</Text>
          <Text style={styles.badgeDesc}>{badge.description}</Text>

          <TouchableOpacity style={[styles.btn, { backgroundColor: getRarityColor() }]} onPress={() => { Haptics.selectionAsync(); onClose(); }}>
            <Text style={styles.btnTxt}>Collect Badge 🏆</Text>
          </TouchableOpacity>

        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { backgroundColor: '#FFF', borderRadius: 32, padding: 32, width: '100%', alignItems: 'center', shadowColor: '#FFF', shadowOffset: {width:0, height:0}, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10 },
  
  stars: { fontSize: 32, marginBottom: 12 },
  title: { fontSize: 24, fontWeight: '900', color: '#1A1A1A', letterSpacing: 2, marginBottom: 32 },
  
  badgeCircle: { width: 140, height: 140, borderRadius: 70, borderWidth: 4, alignItems: 'center', justifyContent: 'center', marginBottom: 20, shadowColor: '#000', shadowOffset: {width:0,height:10}, shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  badgeEmoji: { fontSize: 72 },
  
  rarityPill: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, marginBottom: 16 },
  rarityTxt: { color: '#FFF', fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  
  badgeName: { fontSize: 28, fontWeight: '900', color: '#1A1A1A', marginBottom: 12, textAlign: 'center' },
  badgeDesc: { fontSize: 16, color: '#616161', textAlign: 'center', lineHeight: 24, marginBottom: 32, paddingHorizontal: 10 },
  
  btn: { width: '100%', paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  btnTxt: { color: '#FFF', fontSize: 18, fontWeight: '800' }
});
