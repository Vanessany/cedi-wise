import React, { useState, useRef, useEffect } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useUserStore } from '../../store/userStore';
import { useChatStore } from '../../store/chatStore';
import ChatBubble from '../../components/ChatBubble';
import TypingIndicator from '../../components/TypingIndicator';

const QUICK_ACTIONS = [
  { id: '1', text: '💼 Start a campus business', intent: 'campus_business' },
  { id: '2', text: '📈 Explain MTN shares & T-Bills', intent: 'investment_advice' },
  { id: '3', text: '🎯 Save for a new phone', intent: 'goal_savings' },
  { id: '4', text: '📊 How did my spending go this week?', intent: 'expense_analysis' },
  { id: '5', text: '🍳 Meal ideas under ₵15', intent: 'meal_suggestion' },
  { id: '6', text: '🛡️ Peer pressure help', intent: 'pressure_script' },
  { id: '7', text: '💪 Motivate me', intent: 'chat' },
];

export default function ChatScreen() {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const { user, updateUserField } = useUserStore();
  const { messages, isTyping, sendMessage, clearChat, loadHistory } = useChatStore();
  
  const initialSentRef = useRef(false);
  const [inputText, setInputText] = useState('');
  const [showPersonalityDrop, setShowPersonalityDrop] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customNameInput, setCustomNameInput] = useState(user?.custom_advisor_name || '');
  const flatListRef = useRef<FlatList>(null);

  const customDisplayName = user?.custom_advisor_name ? `${user.custom_advisor_name} (Mentor)` : 'My Custom Mentor';

  const personalityList = [
    { id: 'coach_esi', name: 'Coach Esi (Teacher)', emoji: '🧑🏾‍🏫' },
    { id: 'auntie_akosua', name: 'Auntie Akosua (Strict)', emoji: '🧓🏾' },
    { id: 'ama', name: 'Ama (Bestie)', emoji: '💅🏾' },
    { id: 'custom', name: customDisplayName, emoji: '🌟' }
  ];

  const currentP = personalityList.find(p => p.id === user?.personality) || personalityList[0];

  const handleSend = async (text: string, intent: string = 'chat') => {
    if (!text.trim() || !user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInputText('');
    await sendMessage(user.id, text, intent);
  };

  const handleSwitch = (id: string) => {
    if (id === 'custom' && !user?.custom_advisor_name) {
      setShowCustomModal(true);
      setShowPersonalityDrop(false);
      return;
    }
    updateUserField('personality', id);
    setShowPersonalityDrop(false);
    clearChat(); // clear chat when switching persona for clean UX
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleSaveCustomName = () => {
    const trimmed = customNameInput.trim();
    if (!trimmed) return;
    updateUserField('custom_advisor_name', trimmed);
    updateUserField('personality', 'custom');
    setShowCustomModal(false);
    clearChat();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  // Load history from Supabase on first open
  useEffect(() => {
    if (user?.id) {
      loadHistory(user.id);
    }
  }, [user?.id]);

  // Handle incoming 'Discuss with AI' requests so student never lands on an empty screen
  useEffect(() => {
    if (user?.id && route.params?.initialMessage && !initialSentRef.current) {
      initialSentRef.current = true;
      const initialMsg = String(route.params.initialMessage);
      const intent = route.params?.feature || 'income_advice';
      // Small timeout ensures history and state are cleanly initialized
      setTimeout(() => {
        sendMessage(user.id, initialMsg, intent);
      }, 350);
    }
  }, [user?.id, route.params?.initialMessage]);

  useEffect(() => {
    // scroll down on new messages
    setTimeout(() => {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    }, 100);
  }, [messages.length, isTyping]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      
      {/* HEADER */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.headerTitleBox}>
          <Text style={styles.headerEmoji}>{currentP.emoji}</Text>
          <View>
            <TouchableOpacity 
              style={styles.headerNameRow} 
              onPress={() => { setShowPersonalityDrop(!showPersonalityDrop); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            >
              <Text style={[styles.headerName, { color: colors.text }]}>{currentP.name}</Text>
              <Text style={[styles.headerArrow, { color: colors.textTertiary }]}>{showPersonalityDrop ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            <Text style={[styles.headerStatus, { color: colors.success }]}>● Online</Text>
          </View>
        </View>
        <TouchableOpacity style={[styles.closeBtn, { backgroundColor: colors.background }]} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* DROPDOWN MENU */}
      {showPersonalityDrop && (
        <View style={[styles.dropdown, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity, borderColor: colors.border, borderWidth: 1 }]}>
          {personalityList.map(p => (
            <TouchableOpacity key={p.id} style={[styles.dropItem, { borderBottomColor: colors.border }]} onPress={() => handleSwitch(p.id)}>
              <Text style={[styles.dropItemTxt, { color: colors.text }]}>{p.emoji} {p.name}</Text>
              {currentP.id === p.id && <Ionicons name="checkmark" size={18} color={colors.primary} />}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* CHAT MESSAGES */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.chatArea}>
        
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          inverted={true}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 16 }}
          renderItem={({ item }) => <ChatBubble message={item} />}
          ListHeaderComponent={isTyping ? <TypingIndicator /> : null}
        />

        {/* INPUT AREA */}
        <View style={[styles.inputContainer, { backgroundColor: isDark ? colors.card : '#FAFAFA', borderTopColor: colors.border }]}>
          
          {/* QUICK CHIPS */}
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={QUICK_ACTIONS}
            keyExtractor={item => item.id}
            style={styles.chipScroll}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
            renderItem={({ item }) => (
              <TouchableOpacity 
                style={[styles.chipBtn, { backgroundColor: colors.card, borderColor: colors.border }]} 
                onPress={() => handleSend(item.text, item.intent)}
                disabled={isTyping}
              >
                <Text style={[styles.chipTxt, { color: colors.textSecondary }]}>{item.text}</Text>
              </TouchableOpacity>
            )}
          />

          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              placeholder={`Ask ${currentP.name.split(' ')[0]} anything...`}
              placeholderTextColor={colors.textTertiary}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={1000}
              editable={!isTyping}
            />
            <TouchableOpacity 
              style={[styles.sendBtn, { backgroundColor: colors.primary }, (!inputText.trim() || isTyping) && styles.sendBtnDisabled]} 
              onPress={() => handleSend(inputText)}
              disabled={!inputText.trim() || isTyping}
            >
              <Ionicons name="arrow-up" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>

        </View>
      </KeyboardAvoidingView>

      {/* CUSTOM ADVISOR NAME MODAL */}
      <Modal
        visible={showCustomModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowCustomModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={styles.modalEmoji}>🌟</Text>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Name Your Custom Advisor</Text>
            <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
              Give your personal financial mentor a name (e.g. Uncle Yaw, Nana, Coach Dave).
            </Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              placeholder="e.g. Uncle Yaw"
              placeholderTextColor={colors.textTertiary}
              value={customNameInput}
              onChangeText={setCustomNameInput}
              maxLength={25}
              autoFocus
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: colors.border }]}
                onPress={() => setShowCustomModal(false)}
              >
                <Text style={[styles.modalCancelTxt, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveCustomName}
              >
                <Text style={styles.modalSaveTxt}>Save & Chat ✓</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, zIndex: 10
  },
  headerTitleBox: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerEmoji: { fontSize: 32 },
  headerNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerName: { fontSize: 16, fontWeight: '800', color: '#1A1A1A' },
  headerArrow: { fontSize: 10, color: '#9E9E9E' },
  headerStatus: { fontSize: 12, color: '#2D8A4E', fontWeight: '600', marginTop: 2 },
  closeBtn: { borderRadius: 20, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  
  dropdown: { 
    position: 'absolute', top: 60, left: 16, borderRadius: 12, padding: 8, zIndex: 100, 
    elevation: 10, shadowOffset: {width:0, height:4}, shadowRadius: 10 
  },
  dropItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1 },
  dropItemTxt: { fontSize: 15, fontWeight: '600' },

  chatArea: { flex: 1 },

  inputContainer: { paddingTop: 12, paddingBottom: Platform.OS === 'ios' ? 24 : 12, borderTopWidth: 1 },
  chipScroll: { marginBottom: 12, maxHeight: 36, minHeight: 36 },
  chipBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 1, justifyContent: 'center' },
  chipTxt: { fontSize: 13, fontWeight: '600' },

  inputRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 16, gap: 10 },
  input: { flex: 1, borderRadius: 20, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontSize: 15, maxHeight: 100, borderWidth: 1 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { opacity: 0.5 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalEmoji: { fontSize: 36, marginBottom: 8 },
  modalTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center', marginBottom: 6 },
  modalSub: { fontSize: 13, textAlign: 'center', lineHeight: 18, marginBottom: 16 },
  modalInput: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 20,
  },
  modalBtnRow: { flexDirection: 'row', gap: 12, width: '100%' },
  modalCancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  modalCancelTxt: { fontSize: 14, fontWeight: '600' },
  modalSaveBtn: { flex: 1.5, paddingVertical: 12, borderRadius: 14, alignItems: 'center' },
  modalSaveTxt: { color: '#FFF', fontSize: 14, fontWeight: '800' },
});
