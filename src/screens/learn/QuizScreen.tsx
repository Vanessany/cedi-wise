import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useUserStore } from '../../store/userStore';
import { useQuizStore } from '../../store/quizStore';
import { ALL_QUESTIONS, QUIZ_LEVELS, QuizQuestion } from '../../data/quizQuestions';

export default function QuizScreen({ route, navigation }: any) {
  const { colors, isDark } = useTheme();
  const { levelId, isDaily } = route.params || {};
  const { user } = useUserStore();
  const { completeLevel, completeDailyQuiz, getDailyQuestion } = useQuizStore();

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [xpEarned, setXpEarned] = useState(0);

  const levelInfo = isDaily ? { title: 'Daily Challenge', emoji: '📅' } : QUIZ_LEVELS.find(l => l.level === levelId);

  useEffect(() => {
    if (isDaily) {
      setQuestions([getDailyQuestion()]);
    } else {
      setQuestions(ALL_QUESTIONS.filter(q => q.level === levelId));
    }
  }, [levelId, isDaily]);

  function handleSelect(opt: string) {
    if (isRevealed) return; // Prevent changing answer after reveal
    if (selectedOption === opt) {
      // Tap again to confirm
      setIsRevealed(true);
      const isCorrect = opt === questions[currentIndex].correctAnswer;
      
      if (isCorrect) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setScore(s => s + 1);
        setXpEarned(xp => xp + (isDaily ? 15 : 10)); // 10 XP per normal correct, 15 for daily
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        if (isDaily) setXpEarned(xp => xp + 5); // 5 XP base for daily even if wrong
      }
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectedOption(opt);
    }
  }

  async function handleNext() {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(c => c + 1);
      setSelectedOption(null);
      setIsRevealed(false);
    } else {
      // Finish quiz
      if (!user) return;
      if (isDaily) {
        await completeDailyQuiz(user.id, score === 1);
      } else {
        const finalScore = isRevealed && selectedOption === questions[currentIndex].correctAnswer ? score + 1 : score;
        await completeLevel(user.id, levelId, finalScore, xpEarned);
      }
      setIsFinished(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }

  if (questions.length === 0) return <View style={styles.container} />;

  const currentQ = questions[currentIndex];
  const isCorrectChoice = selectedOption === currentQ.correctAnswer;

  if (isFinished) {
    const stars = isDaily ? (score > 0 ? 3 : 0) : (score === 5 ? 3 : score >= 4 ? 2 : score >= 3 ? 1 : 0);
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.finishCard}>
          <Text style={{ fontSize: 60, textAlign: 'center', marginBottom: 20 }}>
            {stars === 3 ? '🏆' : stars > 0 ? '👏' : '📚'}
          </Text>
          <Text style={[styles.finishTitle, { color: colors.text }]}>
            {stars === 3 ? 'Perfect Score!' : stars > 0 ? 'Good Job!' : 'Keep Learning!'}
          </Text>
          
          {!isDaily && (
            <Text style={[styles.finishScore, { color: colors.textSecondary }]}>{score} / 5 Correct</Text>
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 20 }}>
            {[1, 2, 3].map(i => (
              <Text key={i} style={{ fontSize: 40, color: i <= stars ? colors.secondary : colors.border }}>★</Text>
            ))}
          </View>
          <View style={[styles.xpBadge, { backgroundColor: isDark ? 'rgba(123, 31, 162, 0.2)' : '#F3E5F5' }]}>
            <Text style={[styles.xpText, { color: colors.primary }]}>+{xpEarned} XP Earned</Text>
          </View>
          <TouchableOpacity style={[styles.btnPrimary, { backgroundColor: colors.primary }]} onPress={() => navigation.goBack()}>
            <Text style={styles.btnPrimaryTxt}>Back to Learning Hub</Text>
          </TouchableOpacity>
          {!isDaily && stars < 3 && (
            <TouchableOpacity 
              style={styles.btnSecondary}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setIsFinished(false); setCurrentIndex(0); setScore(0); setXpEarned(0); setSelectedOption(null); setIsRevealed(false);
              }}
            >
              <Text style={[styles.btnSecondaryTxt, { color: colors.primary }]}>Retry Level</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity 
          onPress={() => { navigation.goBack(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} 
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{levelInfo?.emoji} {levelInfo?.title}</Text>
        <Text style={[styles.headerCount, { color: colors.primary, backgroundColor: isDark ? 'rgba(123, 31, 162, 0.2)' : '#F3E5F5' }]}>{currentIndex + 1} / {questions.length}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.questionCard, { backgroundColor: colors.card, borderColor: colors.border, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
          <Text style={[styles.questionText, { color: colors.text }]}>{currentQ.question}</Text>
        </View>

        <View style={styles.optionsWrap}>
          {(['A', 'B', 'C', 'D'] as const).map(opt => {
            const isSelected = selectedOption === opt;
            const isCorrectAnswer = currentQ.correctAnswer === opt;
            
            // Determine styling if revealed
            let bg = colors.card;
            let border = colors.border;
            let textColor = colors.text;

            if (isRevealed) {
              if (isCorrectAnswer) {
                bg = isDark ? 'rgba(76, 175, 80, 0.15)' : '#E8F5E9'; border = colors.success; textColor = isDark ? '#81C784' : '#2E7D32';
              } else if (isSelected) {
                bg = isDark ? 'rgba(244, 67, 54, 0.15)' : '#FFEBEE'; border = colors.error; textColor = isDark ? '#E57373' : '#C62828';
              } else {
                bg = colors.background; border = colors.border; textColor = colors.textTertiary;
              }
            } else if (isSelected) {
              bg = isDark ? 'rgba(123, 31, 162, 0.15)' : '#F3E5F5'; border = colors.primary; textColor = colors.primary;
            }

            return (
              <TouchableOpacity
                key={opt}
                style={[styles.optionBtn, { backgroundColor: bg, borderColor: border }]}
                onPress={() => handleSelect(opt)}
                activeOpacity={0.7}
                disabled={isRevealed}
              >
                <View style={[styles.optLetterBox, { backgroundColor: isRevealed && isCorrectAnswer ? colors.success : isRevealed && isSelected && !isCorrectAnswer ? colors.error : isSelected ? colors.primary : isDark ? colors.background : '#F5F5F5' }]}>
                  <Text style={[styles.optLetterTxt, (isSelected || isRevealed && (isCorrectAnswer || isSelected)) ? { color: '#FFF' } : { color: colors.textTertiary }]}>{opt}</Text>
                </View>
                <Text style={[styles.optionText, { color: textColor, fontWeight: isSelected || isRevealed ? '700' : '500' }]}>
                  {currentQ.options[opt]}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {!isRevealed && selectedOption && (
          <Text style={[styles.hintTxt, { color: colors.textTertiary }]}>Tap again to confirm</Text>
        )}

        {isRevealed && (
          <View style={[styles.explanationBox, { 
            backgroundColor: isCorrectChoice ? (isDark ? 'rgba(76, 175, 80, 0.15)' : '#E8F5E9') : (isDark ? 'rgba(255, 152, 0, 0.15)' : '#FFF3E0'), 
            borderColor: isCorrectChoice ? colors.success : '#FFCC80' 
          }]}>
            <Text style={[styles.explTitle, { color: isCorrectChoice ? (isDark ? '#81C784' : '#2E7D32') : (isDark ? '#FFB74D' : '#E65100') }]}>
              {isCorrectChoice ? '✅ Correct!' : '❌ Incorrect'}
            </Text>
            <Text style={[styles.explText, { color: isCorrectChoice ? (isDark ? colors.text : '#1B5E20') : (isDark ? colors.text : '#E65100') }]}>
              {currentQ.explanation}
            </Text>
          </View>
        )}

      </ScrollView>

      {isRevealed && (
        <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
          <TouchableOpacity style={[styles.nextBtn, { backgroundColor: colors.primary }]} onPress={handleNext}>
            <Text style={styles.nextBtnTxt}>{currentIndex === questions.length - 1 ? 'Finish Quiz' : 'Next Question →'}</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 },
  backBtn: { marginBottom: 15, marginLeft: -5 },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  headerCount: { fontSize: 13, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },

  scroll: { padding: 20, paddingBottom: 100 },
  questionCard: { padding: 24, borderRadius: 20, marginBottom: 24, borderWidth: 1, elevation: 4, shadowOffset: { width: 0, height: 4 }, shadowRadius: 10 },
  questionText: { fontSize: 18, fontWeight: '700', lineHeight: 28 },

  optionsWrap: { gap: 12 },
  optionBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, borderWidth: 2 },
  optLetterBox: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  optLetterTxt: { fontSize: 14, fontWeight: '800' },
  optionText: { flex: 1, fontSize: 15, lineHeight: 22 },

  hintTxt: { textAlign: 'center', marginTop: 16, fontStyle: 'italic', fontWeight: '500' },

  explanationBox: { marginTop: 24, padding: 20, borderRadius: 16, borderWidth: 1 },
  explTitle: { fontSize: 16, fontWeight: '800', marginBottom: 6 },
  explText: { fontSize: 14, lineHeight: 22, fontWeight: '500' },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, borderTopWidth: 1 },
  nextBtn: { paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  nextBtnTxt: { color: '#FFF', fontSize: 16, fontWeight: '800' },

  finishCard: { flex: 1, padding: 30, justifyContent: 'center', alignItems: 'center' },
  finishTitle: { fontSize: 28, fontWeight: '900', marginBottom: 8 },
  finishScore: { fontSize: 18, fontWeight: '700' },
  btnPrimary: { paddingVertical: 16, paddingHorizontal: 32, borderRadius: 14, width: '100%', alignItems: 'center', marginTop: 30 },
  btnPrimaryTxt: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  btnSecondary: { backgroundColor: 'transparent', paddingVertical: 16, paddingHorizontal: 32, width: '100%', alignItems: 'center', marginTop: 10 },
  btnSecondaryTxt: { fontSize: 16, fontWeight: '700' },
  xpBadge: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  xpText: { fontWeight: '800', fontSize: 16 },
});
