import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { callAI, buildUserContext } from '../../services/aiService';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../types';
import { LinearGradient } from 'expo-linear-gradient';

interface Scenario {
  id: string;
  title: string;
  emoji: string;
  scripts: string[];
}

const SCENARIOS: Scenario[] = [
  {
    id: 'clubbing',
    title: 'Friends want to go clubbing',
    emoji: '🕺',
    scripts: [
      "I'm saving for something important right now, but let's hang at someone's place instead! 🏠",
      "I already ate/can't make it tonight, but next time for sure! Have fun! 🙌",
      "How about we do something free? Beach day or game night? 🏖️",
      "Chale, my budget for outings this week is finished. Let's link up next week! ✌️"
    ]
  },
  {
    id: 'food',
    title: 'Everyone ordering expensive food',
    emoji: '🍕',
    scripts: [
      "I already ate at home, I'll just get a small drink while we vibe! 🥤",
      "Let me check the menu... I think I'll just go with the light options today. 🥗",
      "I'm actually on a specific diet/budget challenge this month, gotta stick to it! 💪",
      "The food looks great, but I'm skipping this round. I'll join for the conversation! 😊"
    ]
  },
  {
    id: 'borrowing',
    title: 'Someone asks to borrow money',
    emoji: '💸',
    scripts: [
      "I wish I could help, but I'm really tight this month too. Things are hard for everyone. 😅",
      "I can do GH₵10 but that's really all I can spare right now, hope you understand. 🙏",
      "I have a personal rule not to lend money while I'm still building my own emergency fund. Nothing personal! 🛡️",
      "My budget is strictly locked for my academic/project fees this month. Can't touch it. 📚"
    ]
  },
  {
    id: 'shopping',
    title: 'Shopping trip pressure',
    emoji: '🛍️',
    scripts: [
      "I'm just window shopping today! Just came for the vibes. ✨",
      "I'm on a spending freeze — my accountability partner is watching me like a hawk! 😂",
      "I'll come look, but I'm not buying anything. I've already met my shopping quota! 🚫"
    ]
  },
  {
    id: 'contribution',
    title: 'Contribution request',
    emoji: '🎂',
    scripts: [
      "I can contribute GH₵20 — is that okay? That's what I have in my 'social' envelope. ✉️",
      "I'll bring some food or drinks instead of cash if that helps the group! 🥤",
      "When is the deadline? Let me check my next month's budget and see if I can fit it in. 🗓️"
    ]
  }
];

export default function PeerPressureScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const [customSituation, setCustomSituation] = useState('');
  const [aiScripts, setAiScripts] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const handleCopy = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Script Copied!', 'Chale, go ahead and send it! 🚀');
  };

  const generateCustomScripts = async () => {
    if (!customSituation.trim()) return;
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const promptText = `A user in Ghana is facing peer pressure to spend money. Situation: "${customSituation}". 
      Generate 3 short, polite, and culturally appropriate "No" scripts in Ghanaian English/slang (using terms like 'chale', 'tight', 'vibes'). 
      Format: Give exactly 3 scripts separated by | characters.`;

      const response = await callAI({
        messages: [{ 
          id: '1', 
          role: 'user', 
          content: promptText, 
          timestamp: new Date().toISOString() 
        }],
        intent: 'general',
        userContext: buildUserContext()
      });
      
      const scripts = response.reply.split('|').map((s: string) => s.trim()).filter((s: string) => s.length > 0);
      setAiScripts(scripts);
    } catch (e) {
      Alert.alert('AI Error', 'Could not generate scripts right now. Try one of the presets!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24 }}>
            <View style={styles.navBar}>
              <TouchableOpacity 
                style={styles.backBtn} 
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  navigation.goBack();
                }}
              >
                <Ionicons name="chevron-back" size={28} color={colors.text} />
              </TouchableOpacity>
              <Text style={[styles.navTitle, { color: colors.text }]}>Pressure Defense</Text>
              <View style={{ width: 60 }} />
            </View>
            <View style={styles.subHeader}>
              <Text style={[styles.headerSub, { color: colors.textSecondary }]}>Chale, saying "No" isn't stingy — it's being SMART. Protect your bag! 🇬🇭🛡️</Text>
            </View>

            {/* Preset Scenarios */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>COMMON SITUATIONS</Text>
            {SCENARIOS.map((scenario) => (
              <ScenarioCard 
                key={scenario.id} 
                scenario={scenario} 
                onCopy={handleCopy} 
              />
            ))}

            {/* AI Generator */}
            <LinearGradient
              colors={[isDark ? '#1A1A1A' : '#F5F5F7', isDark ? '#2D2D2D' : '#E8E8ED']}
              style={[styles.customSection, { borderColor: colors.border }]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.aiHeader}>
                <Ionicons name="sparkles" size={20} color={colors.primary} />
                <Text style={[styles.aiTitle, { color: colors.text }]}>AI Defense Generator</Text>
              </View>
              <TextInput
                style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                placeholder="Describe the pressure..."
                placeholderTextColor={colors.textTertiary}
                multiline
                value={customSituation}
                onChangeText={setCustomSituation}
              />
              <TouchableOpacity 
                style={[styles.generateBtn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]} 
                onPress={generateCustomScripts}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="white" /> : <Text style={styles.generateBtnText}>Get Defense Scripts ✨</Text>}
              </TouchableOpacity>

              {aiScripts.map((script, idx) => (
                <TouchableOpacity 
                  key={idx} 
                  style={[styles.scriptItem, { backgroundColor: colors.card, borderColor: colors.primary + '30', marginTop: 12 }]} 
                  onPress={() => handleCopy(script)}
                >
                  <Text style={[styles.scriptText, { color: colors.text }]}>{script}</Text>
                  <Ionicons name="copy-outline" size={16} color={colors.primary} />
                </TouchableOpacity>
              ))}
            </LinearGradient>

            <View style={[styles.proTip, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '20' }]}>
              <Ionicons name="bulb-outline" size={24} color={colors.primary} />
              <Text style={[styles.proTipText, { color: colors.text }]}>
                Real friends who want to see you win will never pressure you into debt. Keep your eyes on the prize! 🎯
              </Text>
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ScenarioCard({ scenario, onCopy }: { scenario: Scenario; onCopy: (txt: string) => void }) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={[styles.scenarioCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <TouchableOpacity 
        style={styles.scenarioHeader} 
        onPress={() => {
          setExpanded(!expanded);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }}
      >
        <View style={styles.scenarioInfo}>
          <View style={[styles.emojiBox, { backgroundColor: colors.background }]}>
            <Text style={{ fontSize: 20 }}>{scenario.emoji}</Text>
          </View>
          <Text style={[styles.scenarioTitle, { color: colors.text }]}>{scenario.title}</Text>
        </View>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textTertiary} />
      </TouchableOpacity>
      
      {expanded && (
        <View style={[styles.scriptList, { borderTopColor: colors.border }]}>
          {scenario.scripts.map((script, idx) => (
            <TouchableOpacity 
              key={idx} 
              style={[styles.scriptItem, { backgroundColor: colors.background, borderColor: colors.border }]} 
              onCopy={() => onCopy(script)}
              onPress={() => onCopy(script)}
            >
              <Text style={[styles.scriptText, { color: colors.textSecondary }]}>{script}</Text>
              <Ionicons name="copy-outline" size={16} color={colors.primary} />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, marginTop: 10 },
  backBtn: { padding: 8, marginLeft: -12 },
  navTitle: { fontSize: 18, fontWeight: '800' },
  subHeader: { marginBottom: 32 },
  headerSub: { fontSize: 14, fontWeight: '500', marginTop: 4, lineHeight: 22 },
  sectionTitle: { fontSize: 12, fontWeight: '900', marginBottom: 16, letterSpacing: 1.5 },
  scenarioCard: { borderRadius: 24, marginBottom: 12, borderWidth: 1, overflow: 'hidden' },
  scenarioHeader: { padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scenarioInfo: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  emojiBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  scenarioTitle: { fontSize: 15, fontWeight: '700', flex: 1 },
  scriptList: { padding: 12, borderTopWidth: 1 },
  scriptItem: { flexDirection: 'row', padding: 16, borderRadius: 16, marginBottom: 8, alignItems: 'center', justifyContent: 'space-between', borderWidth: 1 },
  scriptText: { flex: 1, fontSize: 14, marginRight: 12, lineHeight: 20, fontWeight: '600' },
  customSection: { padding: 24, borderRadius: 32, borderWidth: 1, marginTop: 12 },
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  aiTitle: { fontSize: 16, fontWeight: '900' },
  input: { padding: 20, borderRadius: 16, fontSize: 15, minHeight: 100, marginBottom: 16, borderWidth: 1, fontWeight: '600', textAlignVertical: 'top' },
  generateBtn: { paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  generateBtnText: { color: 'white', fontSize: 16, fontWeight: '900' },
  proTip: { flexDirection: 'row', marginTop: 32, padding: 24, borderRadius: 24, alignItems: 'center', gap: 16, borderWidth: 1 },
  proTipText: { flex: 1, fontSize: 13, lineHeight: 20, fontWeight: '600', fontStyle: 'italic' },
});
