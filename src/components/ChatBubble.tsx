import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export default function ChatBubble({ message }: { message: ChatMessage }) {
  const { colors } = useTheme();
  const isUser = message.role === 'user';
  
  const formattedTime = new Intl.DateTimeFormat('en-GB', {
    hour: 'numeric', minute: '2-digit', hour12: true
  }).format(new Date(message.timestamp));

  return (
    <View style={[styles.container, isUser ? styles.userContainer : styles.aiContainer]}>
      <View style={[
        styles.bubble, 
        isUser ? [styles.userBubble, { backgroundColor: colors.primary }] : [styles.aiBubble, { backgroundColor: colors.card, borderColor: colors.border, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]
      ]}>
        <Text style={[styles.text, isUser ? styles.userText : [styles.aiText, { color: colors.text }]]}>
          {message.content}
        </Text>
        <Text style={[styles.time, isUser ? styles.userTime : [styles.aiTime, { color: colors.textTertiary }]]}>
          {formattedTime}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', marginVertical: 4, paddingHorizontal: 16 },
  userContainer: { alignItems: 'flex-end' },
  aiContainer: { alignItems: 'flex-start' },
  
  bubble: { maxWidth: '80%', padding: 12, borderRadius: 16 },
  userBubble: { borderBottomRightRadius: 4 },
  aiBubble: { borderBottomLeftRadius: 4, borderWidth: 1, elevation: 1, shadowOffset: {width:0, height:1}, shadowRadius: 2 },
  
  text: { fontSize: 15, lineHeight: 22 },
  userText: { color: '#FFF' },
  aiText: { },
  
  time: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  userTime: { color: 'rgba(255,255,255,0.7)' },
  aiTime: { }
});
