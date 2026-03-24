import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function TypingIndicator() {
  const { colors } = useTheme();
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const bounce = (val: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: -8, duration: 300, delay, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay(400)
        ])
      ).start();
    };

    bounce(dot1, 0);
    bounce(dot2, 150);
    bounce(dot3, 300);
  }, []);

  return (
    <View style={styles.container}>
      <View style={[styles.bubble, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
        <Animated.View style={[styles.dot, { transform: [{ translateY: dot1 }], backgroundColor: colors.textTertiary }]} />
        <Animated.View style={[styles.dot, { transform: [{ translateY: dot2 }], backgroundColor: colors.textTertiary }]} />
        <Animated.View style={[styles.dot, { transform: [{ translateY: dot3 }], backgroundColor: colors.textTertiary }]} />
      </View>
      <Text style={[styles.text, { color: colors.textTertiary }]}>typing...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: 'flex-start', marginLeft: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center' },
  bubble: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { marginLeft: 8, fontSize: 12, fontStyle: 'italic', fontWeight: '500' }
});
