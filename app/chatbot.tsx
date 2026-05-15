import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Keyboard,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Send, Bot, User, ArrowLeft, Trash2 } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { chatWithGemini } from '../services/geminiService';
import { auth } from '../firebaseConfig';
import { getTodayAppLogs } from '../services/databaseService';
import { AppLog } from '../types/database';

// Theme Colors — Deep Blue & Teal
const COLORS = {
  primary: '#0F172A',      // Midnight Navy (Header/Buttons)
  accent: '#2DD4BF',       // Teal (Highlights)
  warning: '#FB7185',      // Soft Rose (Urgency)
  background: '#F1F5F9',   // Light Steel (Background)
  white: '#FFFFFF',
  gray: '#E2E8F0',
  darkText: '#1E293B',
  mutedText: '#64748B',
};

type Message = {
  id: string;
  role: 'user' | 'model';
  text: string;
};

// UI-only welcome message — NEVER sent to the Gemini API.
const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'model',
  text: "Hello! 👋 I'm your Lost Time Tracker Assistant — your personal productivity coach. Are you ready to start a Focus Session, or do you need help mastering your schedule today?",
};

export default function ChatbotScreen() {
  const router = useRouter();

  // ── UI state: includes the welcome message for display only ──
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // ── API history: completely separate from UI messages ──
  // Starts as [] and only grows with real user↔model conversation turns.
  // The welcome message is NEVER added here.
  const apiHistoryRef = useRef<
    { role: 'user' | 'model'; parts: { text: string }[] }[]
  >([]);

  // ── Usage context for AI: fetched from Firestore on mount ──
  const usageContextRef = useRef<string>('');

  // Fetch today's app logs to build context for the AI
  useEffect(() => {
    const fetchUsageContext = async () => {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      try {
        const logs = await getTodayAppLogs(uid);
        if (logs.length > 0) {
          const totalMin = logs.reduce((s, l) => s + (l.timeSpent || 0), 0);
          const h = Math.floor(totalMin / 60);
          const m = totalMin % 60;
          const lines = logs.map(
            (l) => `${l.appName}: ${Math.floor(l.timeSpent / 60)}h ${l.timeSpent % 60}m`
          );
          usageContextRef.current =
            lines.join(', ') + `. Total: ${h}h ${m}m.`;
        }
      } catch (e) {
        console.log('[Chatbot] Could not fetch usage context:', e);
      }
    };
    fetchUsageContext();
  }, []);

  // ── Auto-scroll whenever messages change ──
  useEffect(() => {
    const timeout = setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 150);
    return () => clearTimeout(timeout);
  }, [messages]);

  // ── Clear Chat: resets both UI and API history ──
  const clearChat = () => {
    Alert.alert(
      'Clear Chat',
      'This will reset the entire conversation. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            setMessages([WELCOME_MESSAGE]);
            apiHistoryRef.current = [];
            setInputText('');
            console.log('[Chatbot] Chat cleared — UI and API history reset.');
          },
        },
      ]
    );
  };

  // ── Send message & call Gemini ──
  const handleSend = async () => {
    const trimmed = inputText.trim();
    if (!trimmed || isLoading) return;

    // 1. Show user message in UI immediately
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    Keyboard.dismiss();
    setIsLoading(true);

    try {
      // 2. Call Gemini with the ref-based API history.
      //    First call: apiHistoryRef.current is [] → startChat gets history: []
      //    Subsequent: [user, model, user, model, …] → strictly alternating
      console.log('[Chatbot] API history length:', apiHistoryRef.current.length);

      const responseText = await chatWithGemini(
        apiHistoryRef.current,
        trimmed,
        usageContextRef.current || undefined
      );

      // 3. On success, append both turns to API history
      apiHistoryRef.current = [
        ...apiHistoryRef.current,
        { role: 'user', parts: [{ text: trimmed }] },
        { role: 'model', parts: [{ text: responseText }] },
      ];

      // 4. Show AI response in UI
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error: any) {
      console.error('Chat Error:', error);
      const errorMsg = error?.message || '';
      const isRateLimit = errorMsg.includes('429') || errorMsg.includes('quota') || errorMsg.includes('temporarily busy');

      if (isRateLimit) {
        // Rate limit — don't reset history, just show a friendly wait message
        const rateLimitMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          text: "⏳ I'm getting a lot of requests right now! Please wait about 30 seconds and try your message again. Your conversation is still saved.",
        };
        setMessages((prev) => [...prev, rateLimitMsg]);
      } else {
        // Other error — reset history so next message starts clean
        apiHistoryRef.current = [];
        console.log('[Chatbot] API history RESET due to error.');
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          text: "⚠️ Something went wrong. Your chat history has been reset — please try sending your message again.",
        };
        setMessages((prev) => [...prev, errorMessage]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ── Render a single message bubble ──
  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.role === 'user';
    return (
      <View
        style={[
          styles.messageWrapper,
          isUser ? styles.messageWrapperUser : styles.messageWrapperModel,
        ]}
      >
        {!isUser && (
          <View style={styles.avatarModel}>
            <Bot color={COLORS.white} size={16} />
          </View>
        )}
        <View
          style={[
            styles.messageBubble,
            isUser ? styles.messageBubbleUser : styles.messageBubbleModel,
          ]}
        >
          <Text
            style={[
              styles.messageText,
              isUser ? styles.messageTextUser : styles.messageTextModel,
            ]}
          >
            {item.text}
          </Text>
        </View>
        {isUser && (
          <View style={styles.avatarUser}>
            <User color={COLORS.primary} size={16} />
          </View>
        )}
      </View>
    );
  };

  // ── Main Layout ──
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <ArrowLeft color={COLORS.white} size={22} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <View style={styles.headerTitleContainer}>
              <View style={styles.headerBotIcon}>
                <Bot color={COLORS.white} size={20} />
              </View>
              <Text style={styles.headerTitle}>AI Assistant</Text>
            </View>
            <Text style={styles.headerSubtitle}>Productivity Coach • Online</Text>
          </View>
          {/* ── Clear Chat Button ── */}
          <TouchableOpacity
            style={styles.clearButton}
            onPress={clearChat}
            activeOpacity={0.7}
          >
            <Trash2 color={COLORS.warning} size={18} />
          </TouchableOpacity>
        </View>

        {/* ── Message List ── */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          style={{ flex: 1 }}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
          onLayout={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
        />

        {/* ── Typing Indicator ── */}
        {isLoading && (
          <View style={styles.typingContainer}>
            <View style={styles.avatarModelSmall}>
              <Bot color={COLORS.white} size={12} />
            </View>
            <View style={styles.typingBubble}>
              <ActivityIndicator color={COLORS.accent} size="small" />
              <Text style={styles.typingText}>Thinking...</Text>
            </View>
          </View>
        )}

        {/* ── Input Bar ── */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Ask me anything..."
            placeholderTextColor={COLORS.mutedText}
            multiline
            maxLength={500}
            returnKeyType="default"
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!inputText.trim() || isLoading) && styles.sendButtonDisabled,
            ]}
            onPress={handleSend}
            disabled={!inputText.trim() || isLoading}
            activeOpacity={0.7}
          >
            <Send color={COLORS.white} size={20} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ── Header ──
  header: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerBotIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: COLORS.accent,
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  clearButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Message List ──
  messageList: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },
  messageWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 14,
  },
  messageWrapperUser: {
    justifyContent: 'flex-end',
  },
  messageWrapperModel: {
    justifyContent: 'flex-start',
  },
  avatarModel: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  avatarUser: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.gray,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  messageBubble: {
    maxWidth: '85%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
  },
  messageTextUser: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  messageBubbleUser: {
    backgroundColor: COLORS.accent,
    borderBottomRightRadius: 4,
  },
  messageBubbleModel: {
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'left',
    flexWrap: 'wrap',
  },

  messageTextModel: {
    color: COLORS.darkText,
  },

  // ── Typing indicator ──
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  avatarModelSmall: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 24,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  typingText: {
    fontSize: 13,
    color: COLORS.mutedText,
    fontStyle: 'italic',
  },

  // ── Input Bar ──
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 14,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    alignItems: 'flex-end',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    color: COLORS.darkText,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    maxHeight: 120,
    fontSize: 16,
    minHeight: 50,
  },
  sendButton: {
    backgroundColor: COLORS.primary,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.gray,
  },
});
