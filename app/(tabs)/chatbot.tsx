import React, { useState, useRef, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Send, User as UserIcon, ArrowLeft } from "lucide-react-native";
import { chatWithGemini } from "../../services/geminiService";
import { globalStyles } from "../../constants/globalStyles";

// Theme Colors
const COLORS = {
  navy: "#1D2B8A",
  lilac: "#B1B2FF",
  lilacLight: "#E8EAF6",
  bgLight: "#F8F9FF",
  white: "#FFFFFF",
  gray: "#E5E7EB",
  botBubbleBg: "#E8EDF2",
  darkText: "#1A1A2E",
  mutedText: "#6B7280",
};

// Height of the custom tab bar so we can offset above it
const TAB_BAR_HEIGHT = 85;

interface Message {
  id: string;
  text: string;
  role: "user" | "model";
  isWelcome?: boolean; // UI-only flag — excluded from API history
}

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  text: "Hello! 👋 I'm your Lost Time Tracker Assistant — your personal productivity coach. Are you ready to start a Focus Session, or do you need help mastering your schedule today?",
  role: "model",
  isWelcome: true,
};

const quickReplies = [
  "I'm feeling distracted",
  "Help me focus",
  "I need motivation",
  "Track my progress",
];

const ChatbotScreen = () => {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // ── Auto-scroll whenever messages change ──
  useEffect(() => {
    const timeout = setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 150);
    return () => clearTimeout(timeout);
  }, [messages]);

  // ── Send message & call Gemini ──
  const handleSend = async (text?: string) => {
    const messageText = (text || input).trim();
    if (!messageText || isLoading) return;

    // 1. Immediately show user message
    const userMessage: Message = {
      id: Date.now().toString(),
      text: messageText,
      role: "user",
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    Keyboard.dismiss();
    setIsLoading(true);

    try {
      // 2. Build API history — exclude the welcome message (UI-only)
      const allMessages = [...messages, userMessage];
      const apiOnly = allMessages.filter((msg) => !msg.isWelcome);

      // Build history from all previous turns (exclude the latest user message)
      const apiHistory = apiOnly.slice(0, -1).map((msg) => ({
        role: msg.role as "user" | "model",
        parts: [{ text: msg.text }],
      }));

      // 3. Call Gemini API with separated history and current message
      const responseText = await chatWithGemini(apiHistory, messageText);

      // 4. Append AI response
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: responseText,
        role: "model",
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error("Chat Error:", error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "⚠️ I couldn't connect right now. Please check your network connection and API key, then try again.",
        role: "model",
        isWelcome: true, // Mark as UI-only so it doesn't pollute future API calls
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Render a single message bubble ──
  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.role === "user";
    return (
      <View style={[styles.messageRow, isUser ? styles.userRow : styles.botRow]}>
        {/* Bot Icon removed as requested */}
        <View
          style={[
            styles.messageBubble,
            isUser ? styles.userBubble : styles.botBubble,
          ]}
        >
          <Text style={isUser ? styles.userMessageText : styles.botMessageText}>
            {item.text}
          </Text>
        </View>
        {isUser && (
          <View style={[styles.avatarUser, { backgroundColor: COLORS.navy }]}>
            <UserIcon color={COLORS.white} size={14} />
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bgLight }}>
      {/* ── Header ── */}
      <SafeAreaView edges={["top"]} style={{ backgroundColor: COLORS.white, zIndex: 10 }}>
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color={COLORS.navy} />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={[globalStyles.mainTitle, { textAlign: 'left' }]}>AI Assistant</Text>
            <View style={styles.statusContainer}>
              <View style={[styles.statusDot, { backgroundColor: COLORS.navy }]} />
              <Text style={styles.statusText}>Productivity Coach • Online</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      {/* ── Chat Area with Keyboard Avoiding ── */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
          onLayout={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
        />

        {/* Quick Replies — only show at start */}
        {messages.length <= 2 && (
          <View style={styles.quickReplyContainer}>
            <Text style={styles.quickReplyLabel}>Quick replies:</Text>
            <View style={styles.quickReplyList}>
              {quickReplies.map((reply) => (
                <TouchableOpacity
                  key={reply}
                  style={styles.quickReplyButton}
                  onPress={() => handleSend(reply)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.quickReplyText}>{reply}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Typing Indicator */}
        {isLoading && (
          <View style={styles.typingContainer}>
            <View style={styles.typingBubble}>
              <ActivityIndicator color={COLORS.navy} size="small" />
              <Text style={styles.typingText}>Thinking...</Text>
            </View>
          </View>
        )}

        {/* ── Input Bar ── */}
        <View style={[styles.inputWrapper, { marginBottom: TAB_BAR_HEIGHT }]}>
          <TextInput
            style={styles.input}
            placeholder="Ask me anything..."
            value={input}
            onChangeText={setInput}
            placeholderTextColor={COLORS.mutedText}
            multiline
            maxLength={500}
            returnKeyType="default"
          />
          <TouchableOpacity
            onPress={() => handleSend()}
            disabled={!input.trim() || isLoading}
            activeOpacity={0.7}
          >
            {(!input.trim() || isLoading) ? (
              <View style={[styles.sendButton, styles.sendButtonDisabled]}>
                <Send color={COLORS.white} size={20} />
              </View>
            ) : (
              <View style={[styles.sendButton, { backgroundColor: COLORS.navy }]}>
                <Send color={COLORS.white} size={20} />
              </View>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgLight,
  },

  // ── Header ──
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: COLORS.white,
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerTitleContainer: {
    flex: 1,
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.navy,
    marginRight: 6,
  },
  statusText: {
    color: COLORS.mutedText,
    opacity: 0.9,
    fontSize: 12,
    fontWeight: "600",
  },
  headerSparkle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },

  // ── Messages ──
  listContent: {
    padding: 16,
    paddingBottom: 8,
  },
  messageRow: {
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "flex-end",
  },
  userRow: {
    justifyContent: "flex-end",
  },
  botRow: {
    justifyContent: "flex-start",
  },
  avatarBot: {
    display: 'none',
  },
  avatarUser: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.lilac,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  messageBubble: {
    maxWidth: "75%",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
  },
  userBubble: {
    backgroundColor: COLORS.lilacLight,
    borderBottomRightRadius: 4,
  },
  botBubble: {
    backgroundColor: COLORS.botBubbleBg,
    borderBottomLeftRadius: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  userMessageText: {
    color: COLORS.darkText,
    fontSize: 15,
    lineHeight: 22,
  },
  botMessageText: {
    color: COLORS.darkText,
    fontSize: 15,
    lineHeight: 22,
  },

  // ── Quick Replies ──
  quickReplyContainer: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  quickReplyLabel: {
    fontSize: 12,
    color: COLORS.mutedText,
    marginBottom: 8,
  },
  quickReplyList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  quickReplyButton: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  quickReplyText: {
    fontSize: 13,
    color: COLORS.white,
    fontWeight: "600",
  },

  // ── Typing Indicator ──
  typingContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  typingAvatarSmall: {
    display: 'none',
  },
  typingBubble: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.botBubbleBg,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 24,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  typingText: {
    fontSize: 13,
    color: COLORS.mutedText,
    fontStyle: "italic",
  },

  // ── Input Bar ──
  inputWrapper: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 10,
  },
  input: {
    flex: 1,
    minHeight: 50,
    maxHeight: 120,
    backgroundColor: COLORS.bgLight,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    marginRight: 10,
    fontSize: 16,
    color: COLORS.darkText,
  },
  sendButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.gray,
  },
});

export default ChatbotScreen;