import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';

interface Props {
  emoji: string;
  title: string;
  value?: string;
  subtitle?: string;
  color?: string;
  onPress: () => void;
}

export default function FeatureCard({ emoji, title, value, subtitle, color = '#2D8A4E', onPress }: Props) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.iconBox, { backgroundColor: color + '20' }]}>
        <Text style={styles.emoji}>{emoji}</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {value ? <Text style={[styles.value, { color }]} numberOfLines={1}>{value}</Text> : null}
        {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', 
    padding: 16, borderRadius: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4,
    elevation: 2,
  },
  iconBox: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  emoji: { fontSize: 24 },
  content: { flex: 1, justifyContent: 'center' },
  title: { fontSize: 14, fontWeight: '700', color: '#1A1A1A', marginBottom: 2 },
  value: { fontSize: 18, fontWeight: '800' },
  subtitle: { fontSize: 12, color: '#9E9E9E', marginTop: 2 }
});
