import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, Dimensions, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useGamificationStore } from '../../store/gamificationStore';
import { BADGE_DEFINITIONS, getBadgeBorderColor } from '../../data/badgeDefinitions';

const { width } = Dimensions.get('window');

export default function BadgesScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { earnedBadges } = useGamificationStore();

  const renderBadge = ({ item }: { item: any }) => {
    const earned = earnedBadges.find(b => b.id === item.id);
    const borderColor = getBadgeBorderColor(item.type);

    return (
      <View style={[
        styles.badgeCard, 
        { 
          backgroundColor: colors.card, 
          borderColor: earned ? borderColor : colors.border,
          opacity: earned ? 1 : 0.6 
        }
      ]}>
        <Text style={[styles.badgeEmoji, !earned && { opacity: 0.3 }]}>{item.emoji}</Text>
        {!earned && <Ionicons name="lock-closed" size={16} color={colors.textTertiary} style={styles.lockIcon} />}
        <View style={styles.badgeInfo}>
          <Text style={[styles.badgeName, { color: colors.text }]}>
            {earned ? item.name : 'Unlocked at Achievement'}
          </Text>
          <Text style={[styles.badgeDesc, { color: colors.textSecondary }]}>
            {item.description}
          </Text>
          {earned && (
            <Text style={styles.earnedDate}>
              Earned {new Date(earned.earned_at).toLocaleDateString()}
            </Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.goBack();
          }} 
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Badge Library</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={BADGE_DEFINITIONS}
        renderItem={renderBadge}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 16, 
    paddingVertical: 12 
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  list: { padding: 20 },
  badgeCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 20, 
    borderRadius: 24, 
    marginBottom: 16, 
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2
  },
  badgeEmoji: { fontSize: 40, marginRight: 20 },
  badgeInfo: { flex: 1 },
  badgeName: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  badgeDesc: { fontSize: 13, lineHeight: 18 },
  earnedDate: { fontSize: 11, fontWeight: '700', color: '#4CAF50', marginTop: 8 },
  lockIcon: { position: 'absolute', top: 15, left: 15 }
});
