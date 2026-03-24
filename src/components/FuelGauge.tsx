import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';

interface Props {
  percentage: number;
  height?: number;
  showLabel?: boolean;
}

export default function FuelGauge({ percentage, height = 16, showLabel = true }: Props) {
  const safePercent = Math.min(100, Math.max(0, percentage));
  const animWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animWidth, {
      toValue: safePercent,
      duration: 800,
      useNativeDriver: false,
    }).start();
  }, [safePercent]);

  let color = '#2D8A4E'; // Green
  if (safePercent > 50) color = '#FBC02D'; // Gold/Yellow
  if (safePercent > 75) color = '#E65100'; // Orange
  if (safePercent >= 90) color = '#D32F2F'; // Red

  const widthStyle = animWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%']
  });

  return (
    <View style={styles.container}>
      <View style={[styles.track, { height }]}>
        <Animated.View style={[styles.fill, { width: widthStyle, height, backgroundColor: color }]} />
      </View>
      {showLabel && (
        <Text style={styles.label}>{safePercent.toFixed(0)}% used</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%' },
  track: { width: '100%', backgroundColor: '#EEEEEE', borderRadius: 8, overflow: 'hidden' },
  fill: { borderRadius: 8 },
  label: { fontSize: 12, color: '#A5D6A7', fontWeight: '600', marginTop: 6, textAlign: 'right' }
});
