import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useUserStore } from '../../store/userStore';
import { useQuizStore, LevelProgress } from '../../store/quizStore';
import { QUIZ_LEVELS } from '../../data/quizQuestions';
import { LESSONS, Lesson } from '../../data/lessons';

const { width } = Dimensions.get('window');

function StarDisplay({ stars }: { stars: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.starRow}>
      {[1, 2, 3].map(i => (
        <Ionicons 
          key={i} 
          name={i <= stars ? "star" : "star-outline"} 
          size={14} 
          color={i <= stars ? "#FFD700" : colors.border} 
        />
      ))}
    </View>
  );
}

function LevelCard({ level, progress, onPress }: { level: typeof QUIZ_LEVELS[0]; progress?: LevelProgress; onPress: () => void }) {
  const { colors, isDark } = useTheme();
  const isUnlocked = progress?.isUnlocked || false;
  const isComplete = (progress?.stars || 0) > 0;

  return (
    <TouchableOpacity
      style={[
        styles.levelCard,
        { backgroundColor: colors.card, borderColor: colors.border },
        !isUnlocked && { opacity: 0.6, backgroundColor: colors.background },
        isComplete && { borderColor: colors.primary, borderWidth: 1.5 }
      ]}
      onPress={() => {
        if (isUnlocked) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        } else {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      }}
      disabled={!isUnlocked}
      activeOpacity={0.8}
    >
      <View style={[styles.levelIconBox, { backgroundColor: isUnlocked ? (isDark ? colors.gray100 : colors.primaryLight) : colors.border }]}>
        <Text style={styles.levelEmoji}>{isUnlocked ? level.emoji : '🔒'}</Text>
      </View>
      <View style={{ flex: 1, marginLeft: 16 }}>
        <Text style={[styles.levelTitle, { color: colors.text }]}>
          Level {level.level}: {level.title}
        </Text>
        <View style={styles.levelMeta}>
          <Text style={[styles.levelStatus, { color: colors.textSecondary }]}>
            {isComplete ? `${progress!.score}/5 Correct` : isUnlocked ? 'Ready to Start' : 'Locked'}
          </Text>
          {isUnlocked && <StarDisplay stars={progress?.stars || 0} />}
        </View>
      </View>
      {isUnlocked && <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />}
    </TouchableOpacity>
  );
}

function LessonCard({ lesson }: { lesson: Lesson }) {
  const { colors, isDark } = useTheme();
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={[styles.lessonCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <TouchableOpacity 
        style={styles.lessonHeader}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setExpanded(!expanded);
        }}
        activeOpacity={0.8}
      >
        <View style={[styles.lessonEmojiBox, { backgroundColor: isDark ? colors.gray100 : '#F5F5F5' }]}>
          <Text style={styles.lessonEmoji}>{lesson.emoji}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.lessonTitle, { color: colors.text }]}>{lesson.title}</Text>
          <Text style={[styles.lessonSubtitle, { color: colors.textTertiary }]}>
            Quick Read • 2 min
          </Text>
        </View>
        <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={20} color={colors.textTertiary} />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.lessonBody}>
          <View style={[styles.lessonContentLine, { backgroundColor: colors.border }]} />
          {lesson.content.map((p, idx) => (
            <Text key={idx} style={[styles.lessonParagraph, { color: colors.textSecondary }]}>{p}</Text>
          ))}
          <View style={[styles.takeawayBox, { backgroundColor: isDark ? 'rgba(76, 175, 80, 0.1)' : '#E8F5E9' }]}>
            <View style={styles.takeawayHeader}>
              <Ionicons name="bulb" size={16} color={colors.primary} />
              <Text style={[styles.takeawayLabel, { color: colors.primary }]}>PRO TIP</Text>
            </View>
            <Text style={[styles.takeawayText, { color: colors.text }]}>{lesson.keyTakeaway}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

export default function LearnScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const { levels, totalXP, dailyStreak, lastDailyQuizDate, loadProgress } = useQuizStore();

  const todayStr = new Date().toISOString().split('T')[0];
  const dailyDone = lastDailyQuizDate === todayStr;

  useEffect(() => {
    if (user?.id) loadProgress(user.id);
  }, [user?.id]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerInfo}>
          <TouchableOpacity 
            onPress={() => { navigation.goBack(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} 
            style={[styles.backCircle, { backgroundColor: colors.card }]}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <View style={{ marginLeft: 16 }}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Master Finance</Text>
            <Text style={[styles.headerSubtitle, { color: colors.primary }]}>Learn & Earn XP</Text>
          </View>
        </View>
        <View style={[styles.xpContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={styles.xpValue}>{totalXP}</Text>
          <Text style={styles.xpLabel}>XP</Text>
          <View style={styles.xpIcon}>
            <Ionicons name="flash" size={14} color="#FF9800" />
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* DAILY QUIZ HERO */}
        <TouchableOpacity 
          style={[styles.dailyCard, { backgroundColor: isDark ? colors.gray100 : colors.primaryLight, borderColor: colors.primary + '30' }]}
          onPress={() => {
            if (!dailyDone) {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              navigation.navigate('Quiz', { isDaily: true });
            }
          }}
          disabled={dailyDone}
          activeOpacity={0.9}
        >
          <View style={styles.dailyInfo}>
            <View style={styles.streakBadge}>
              <Text style={styles.streakText}>{dailyStreak} Day Streak 🔥</Text>
            </View>
            <Text style={[styles.dailyTitle, { color: colors.text }]}>
              {dailyDone ? "Nicely done! Come back tomorrow." : "Daily Triple XP Challenge"}
            </Text>
            <Text style={[styles.dailySubtitle, { color: colors.textSecondary }]}>
              {dailyDone ? "You've earned 50 XP today!" : "3 minutes • 3 questions • 3x Points"}
            </Text>
          </View>
          <View style={[styles.dailyAction, { backgroundColor: dailyDone ? colors.success : colors.primary }]}>
            <Ionicons name={dailyDone ? "checkmark" : "play"} size={24} color="#FFF" />
          </View>
        </TouchableOpacity>

        {/* PROGRESS LEVELS */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Journey</Text>
          <Text style={[styles.sectionLink, { color: colors.primary }]}>View Badges</Text>
        </View>
        
        <View style={styles.levelsList}>
          {QUIZ_LEVELS.map(level => {
            const prog = levels.find(l => l.levelId === level.level);
            return (
              <LevelCard 
                key={level.level} 
                level={level} 
                progress={prog} 
                onPress={() => navigation.navigate('Quiz', { levelId: level.level, isDaily: false })} 
              />
            );
          })}
        </View>

        {/* MINI LESSONS */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Mini Lessons</Text>
        </View>
        
        <View style={styles.lessonList}>
          {LESSONS.map(lesson => (
            <LessonCard key={lesson.id} lesson={lesson} />
          ))}
        </View>

        <View style={styles.footerSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16 },
  headerInfo: { flexDirection: 'row', alignItems: 'center' },
  backCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  headerTitle: { fontSize: 22, fontWeight: '900' },
  headerSubtitle: { fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  xpContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, gap: 4 },
  xpValue: { fontSize: 16, fontWeight: '900', color: '#FF9800' },
  xpLabel: { fontSize: 10, fontWeight: '800', color: '#757575' },
  xpIcon: { marginLeft: 2 },

  scroll: { paddingHorizontal: 20, paddingBottom: 40 },

  dailyCard: { borderRadius: 24, padding: 20, marginBottom: 32, flexDirection: 'row', alignItems: 'center', borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 },
  dailyInfo: { flex: 1 },
  streakBadge: { backgroundColor: 'rgba(0,0,0,0.05)', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginBottom: 10 },
  streakText: { fontSize: 11, fontWeight: '800' },
  dailyTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  dailySubtitle: { fontSize: 13, fontWeight: '600' },
  dailyAction: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginLeft: 16 },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16, marginTop: 8 },
  sectionTitle: { fontSize: 20, fontWeight: '900' },
  sectionLink: { fontSize: 14, fontWeight: '700' },

  levelsList: { gap: 12, marginBottom: 32 },
  levelCard: { flexDirection: 'row', borderRadius: 20, padding: 16, alignItems: 'center', borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  levelIconBox: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  levelEmoji: { fontSize: 24 },
  levelTitle: { fontSize: 16, fontWeight: '800' },
  levelMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 12 },
  levelStatus: { fontSize: 13, fontWeight: '600' },
  starRow: { flexDirection: 'row', gap: 2 },

  lessonList: { gap: 16 },
  lessonCard: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  lessonHeader: { flexDirection: 'row', padding: 16, alignItems: 'center', gap: 14 },
  lessonEmojiBox: { width: 50, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  lessonEmoji: { fontSize: 30 },
  lessonTitle: { fontSize: 16, fontWeight: '800' },
  lessonSubtitle: { fontSize: 12, marginTop: 2, fontWeight: '600' },
  lessonBody: { paddingHorizontal: 16, paddingBottom: 20 },
  lessonContentLine: { height: 1, marginBottom: 16, opacity: 0.5 },
  lessonParagraph: { fontSize: 15, lineHeight: 24, marginBottom: 12, fontWeight: '500' },
  takeawayBox: { padding: 16, borderRadius: 16, marginTop: 8 },
  takeawayHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  takeawayLabel: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  takeawayText: { fontSize: 15, fontWeight: '700', lineHeight: 22 },
  footerSpacer: { height: 60 }
});
