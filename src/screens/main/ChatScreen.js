import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  PermissionsAndroid,
  Keyboard,
  ScrollView,
  Animated,
  Alert,
  Clipboard,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { PanGestureHandler, State } from "react-native-gesture-handler";
import { useTransactions } from "../../hooks/useTransactions";
import { useProfile } from "../../contexts/ProfileContext";
import { askGemini, translateText } from "../../api/gemini";
import { useAuth } from "../../contexts/AuthContext";

// --- NEW: List of suggested questions ---
const suggestedQueries = [
  "What was my biggest expense this month?",
  "How much did I spend on Food?",
];

// Storage key for persisting chat messages
const CHAT_STORAGE_KEY = "@finmate_chat_messages";

// Enhanced Message Bubble with Swipe Gestures and Voice Features
const MessageBubble = ({
  message,
  onPlaySpeech,
  isPlaying,
  onTranslate,
  translating,
  translatedText,
  speechDisabled,
}) => {
  const isUser = message.role === "user";
  const [showTranslation, setShowTranslation] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const translateX = useRef(new Animated.Value(0)).current;
  const quickActionsOpacity = useRef(new Animated.Value(0)).current;

  const handleTranslate = async (targetLanguage) => {
    if (showTranslation && translatedText) {
      setShowTranslation(false);
      return;
    }

    // Show translation state immediately for instant feedback
    setShowTranslation(true);

    // Start translation in background
    onTranslate(message.text, targetLanguage, message.id);
    hideQuickActions();
  };

  const detectLanguage = (text) => {
    const tamilRegex = /[\u0B80-\u0BFF]/;
    return tamilRegex.test(text) ? "tamil" : "english";
  };

  const copyToClipboard = () => {
    const textToCopy =
      showTranslation && translatedText ? translatedText : message.text;
    Clipboard.setString(textToCopy);
    Alert.alert("Copied!", "Message copied to clipboard");
    hideQuickActions();
  };

  const speakMessage = () => {
    const textToSpeak =
      showTranslation && translatedText ? translatedText : message.text;
    onPlaySpeech(textToSpeak, message.id);
    hideQuickActions();
  };

  const showQuickActionsMenu = () => {
    setShowQuickActions(true);
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: -120,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(quickActionsOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const hideQuickActions = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(quickActionsOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setShowQuickActions(false);
    });
  };

  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationX: translateX } }],
    { useNativeDriver: true }
  );

  const onHandlerStateChange = (event) => {
    if (event.nativeEvent.oldState === State.ACTIVE) {
      const { translationX } = event.nativeEvent;

      if (!isUser && translationX < -50) {
        // Swipe left to show quick actions (only for AI messages)
        showQuickActionsMenu();
      } else {
        // Return to original position
        hideQuickActions();
      }
    }
  };

  const currentLanguage = detectLanguage(message.text);

  if (isUser) {
    // User messages - simple without swipe actions
    return (
      <View style={[styles.messageRow, styles.userMessageRow]}>
        <View style={[styles.messageBubble, styles.userMessageBubble]}>
          <Text style={styles.messageText}>{message.text}</Text>
        </View>
      </View>
    );
  }

  // AI messages with swipe gestures
  return (
    <View style={[styles.messageRow, styles.aiMessageRow]}>
      <View style={styles.messageContainer}>
        <PanGestureHandler
          onGestureEvent={onGestureEvent}
          onHandlerStateChange={onHandlerStateChange}
          activeOffsetX={[-10, 10]}
        >
          <Animated.View
            style={[
              styles.messageBubble,
              styles.aiMessageBubble,
              { transform: [{ translateX }] },
            ]}
          >
            <Text style={styles.messageText}>
              {showTranslation && translatedText
                ? translatedText
                : message.text}
            </Text>

            {/* Regular action buttons (always visible) */}
            <View style={styles.messageActions}>
              <View style={styles.translateButtons}>
                {currentLanguage === "english" && (
                  <TouchableOpacity
                    style={[styles.actionButton, styles.translateButton]}
                    onPress={() => handleTranslate("tamil")}
                    disabled={translating}
                  >
                    <Feather
                      name="globe"
                      size={14}
                      color="rgba(255,255,255,0.7)"
                    />
                    <Text style={styles.translateButtonText}>
                      {translating ? "..." : showTranslation ? "EN" : "தமிழ்"}
                    </Text>
                  </TouchableOpacity>
                )}

                {currentLanguage === "tamil" && (
                  <TouchableOpacity
                    style={[styles.actionButton, styles.translateButton]}
                    onPress={() => handleTranslate("english")}
                    disabled={translating}
                  >
                    <Feather
                      name="globe"
                      size={14}
                      color="rgba(255,255,255,0.7)"
                    />
                    <Text style={styles.translateButtonText}>
                      {translating ? "..." : showTranslation ? "தமிழ்" : "EN"}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  styles.speakButton,
                  speechDisabled && styles.disabledButton,
                ]}
                onPress={speakMessage}
                disabled={speechDisabled}
              >
                <Feather
                  name={isPlaying ? "pause" : "volume-2"}
                  size={16}
                  color={
                    speechDisabled
                      ? "rgba(255,255,255,0.3)"
                      : "rgba(255,255,255,0.7)"
                  }
                />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </PanGestureHandler>

        {/* Enhanced Quick Actions Menu (appears on swipe) */}
        {showQuickActions && (
          <Animated.View
            style={[styles.quickActionsMenu, { opacity: quickActionsOpacity }]}
          >
            {/* Copy Action */}
            <TouchableOpacity
              style={[styles.quickActionButton, styles.copyAction]}
              onPress={copyToClipboard}
            >
              <View style={styles.actionIconContainer}>
                <Feather name="copy" size={20} color="#fff" />
              </View>
              <Text style={styles.quickActionText}>Copy</Text>
            </TouchableOpacity>

            {/* Speak Action */}
            <TouchableOpacity
              style={[
                styles.quickActionButton,
                styles.speakAction,
                speechDisabled && styles.disabledQuickAction,
              ]}
              onPress={speakMessage}
              disabled={speechDisabled}
            >
              <View style={styles.actionIconContainer}>
                <Feather
                  name={isPlaying ? "pause" : "volume-2"}
                  size={20}
                  color={speechDisabled ? "rgba(255,255,255,0.3)" : "#fff"}
                />
              </View>
              <Text
                style={[
                  styles.quickActionText,
                  speechDisabled && { color: "rgba(255,255,255,0.3)" },
                ]}
              >
                {isPlaying ? "Pause" : "Speak"}
              </Text>
            </TouchableOpacity>

            {/* Translate Action */}
            {currentLanguage === "english" && (
              <TouchableOpacity
                style={[styles.quickActionButton, styles.translateAction]}
                onPress={() => handleTranslate("tamil")}
                disabled={translating}
              >
                <View style={styles.actionIconContainer}>
                  <Feather name="globe" size={20} color="#fff" />
                </View>
                <Text style={styles.quickActionText}>
                  {translating ? "..." : "தமிழ்"}
                </Text>
              </TouchableOpacity>
            )}

            {currentLanguage === "tamil" && (
              <TouchableOpacity
                style={[styles.quickActionButton, styles.translateAction]}
                onPress={() => handleTranslate("english")}
                disabled={translating}
              >
                <View style={styles.actionIconContainer}>
                  <Feather name="globe" size={20} color="#fff" />
                </View>
                <Text style={styles.quickActionText}>
                  {translating ? "..." : "EN"}
                </Text>
              </TouchableOpacity>
            )}
          </Animated.View>
        )}

        {/* Swipe hint */}
        <View style={styles.swipeHint}>
          <Text style={styles.swipeHintText}>← Swipe for quick actions</Text>
        </View>
      </View>
    </View>
  );
};

const ChatScreen = ({ navigation }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentSpeakingId, setCurrentSpeakingId] = useState(null);
  const [translating, setTranslating] = useState(false);
  const [translations, setTranslations] = useState({}); // Store translations by message ID
  const [speechDisabled, setSpeechDisabled] = useState(false); // Disable speech for 1 sec after language switch
  const [chatLoaded, setChatLoaded] = useState(false); // Track if chat is loaded from storage

  const { transactions } = useTransactions();
  const { userProfile } = useAuth();
  const { profile } = useProfile();
  const flatListRef = useRef();

  // Check if user is pro - if not, show upgrade screen
  if (profile?.app_mode !== "pro") {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={["#0F172A", "#1E293B"]}
          style={styles.background}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              <Feather name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>💬 AI Assistant</Text>
            <View style={styles.backButton} />
          </View>

          {/* Premium Upgrade Content */}
          <View style={styles.premiumContainer}>
            <LinearGradient
              colors={["rgba(96, 165, 250, 0.2)", "rgba(59, 130, 246, 0.1)"]}
              style={styles.premiumCard}
            >
              <View style={styles.premiumHeader}>
                <MaterialIcons
                  name="workspace-premium"
                  size={60}
                  color="#FFD700"
                />
                <Text style={styles.premiumTitle}>Premium Feature</Text>
                <Text style={styles.premiumSubtitle}>
                  AI Financial Assistant is available for Pro users only
                </Text>
              </View>

              <View style={styles.featuresList}>
                <View style={styles.featureItem}>
                  <Feather name="message-circle" size={20} color="#60A5FA" />
                  <Text style={styles.featureText}>Smart expense analysis</Text>
                </View>
                <View style={styles.featureItem}>
                  <Feather name="trending-up" size={20} color="#60A5FA" />
                  <Text style={styles.featureText}>Spending insights</Text>
                </View>
                <View style={styles.featureItem}>
                  <Feather name="globe" size={20} color="#60A5FA" />
                  <Text style={styles.featureText}>Multi-language support</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.upgradeButton}
                onPress={() => {
                  navigation.navigate("Settings");
                }}
              >
                <LinearGradient
                  colors={["#FFD700", "#FFA500"]}
                  style={styles.upgradeButtonGradient}
                >
                  <MaterialIcons name="upgrade" size={24} color="#000" />
                  <Text style={styles.upgradeButtonText}>Upgrade to Pro</Text>
                </LinearGradient>
              </TouchableOpacity>
            </LinearGradient>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  // Load messages from storage on mount
  useEffect(() => {
    const loadChatFromStorage = async () => {
      try {
        const storedMessages = await AsyncStorage.getItem(CHAT_STORAGE_KEY);
        if (storedMessages) {
          const parsed = JSON.parse(storedMessages);
          if (parsed && parsed.length > 0) {
            setMessages(parsed);
          } else {
            // No stored messages, set welcome message
            setMessages([
              {
                id: "1",
                role: "ai",
                text: `Hi ${
                  userProfile?.full_name || "there"
                }! I'm your financial assistant. How can I help you understand your spending today?`,
              },
            ]);
          }
        } else {
          // First time user, set welcome message
          setMessages([
            {
              id: "1",
              role: "ai",
              text: `Hi ${
                userProfile?.full_name || "there"
              }! I'm your financial assistant. How can I help you understand your spending today?`,
            },
          ]);
        }
      } catch (error) {
        console.error("Error loading chat from storage:", error);
        setMessages([
          {
            id: "1",
            role: "ai",
            text: `Hi ${
              userProfile?.full_name || "there"
            }! I'm your financial assistant. How can I help you understand your spending today?`,
          },
        ]);
      } finally {
        setChatLoaded(true);
      }
    };

    loadChatFromStorage();
  }, [userProfile]);

  // Save messages to storage whenever they change
  useEffect(() => {
    if (chatLoaded && messages.length > 0) {
      const saveToStorage = async () => {
        try {
          await AsyncStorage.setItem(
            CHAT_STORAGE_KEY,
            JSON.stringify(messages)
          );
        } catch (error) {
          console.error("Error saving chat to storage:", error);
        }
      };
      saveToStorage();
    }
  }, [messages, chatLoaded]);

  // Clear chat function
  const handleClearChat = () => {
    Alert.alert(
      "Clear Chat",
      "Are you sure you want to clear all chat messages? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem(CHAT_STORAGE_KEY);
              setMessages([
                {
                  id: Date.now().toString(),
                  role: "ai",
                  text: `Hi ${
                    userProfile?.full_name || "there"
                  }! Chat cleared. How can I help you today?`,
                },
              ]);
              setTranslations({});
            } catch (error) {
              console.error("Error clearing chat:", error);
              Alert.alert("Error", "Failed to clear chat. Please try again.");
            }
          },
        },
      ]
    );
  };

  const handleSend = async (query) => {
    const textToSend = query || input;
    if (textToSend.trim() === "" || loading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: "user",
      text: textToSend,
    };
    setMessages((prev) => [userMessage, ...prev]);
    setInput("");
    setLoading(true);

    // Stop any current speech
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
      setCurrentSpeakingId(null);
    }

    const aiResponse = await askGemini(textToSend, transactions);

    // Handle both old string format and new object format
    const aiResponseText =
      typeof aiResponse === "string" ? aiResponse : aiResponse.text;
    const tokenInfo = typeof aiResponse === "object" ? aiResponse.tokens : null;

    const aiMessage = {
      id: (Date.now() + 1).toString(),
      role: "ai",
      text: aiResponseText,
      tokens: tokenInfo, // Store token info with message
    };
    setMessages((prev) => [aiMessage, ...prev]);
    setLoading(false);
  };

  const handlePlaySpeech = async (text, messageId) => {
    // Don't allow speech if it's disabled (during language switch)
    if (speechDisabled) {
      return;
    }

    if (isSpeaking && currentSpeakingId === messageId) {
      // Stop current speech
      Speech.stop();
      setIsSpeaking(false);
      setCurrentSpeakingId(null);
    } else {
      // Stop any current speech and start new one
      if (isSpeaking) {
        Speech.stop();
      }

      setIsSpeaking(true);
      setCurrentSpeakingId(messageId);

      Speech.speak(text, {
        language: "en-US",
        pitch: 1.0,
        rate: 0.9,
        onDone: () => {
          setIsSpeaking(false);
          setCurrentSpeakingId(null);
        },
        onError: () => {
          setIsSpeaking(false);
          setCurrentSpeakingId(null);
        },
      });
    }
  };

  const handleTranslate = async (text, targetLanguage, messageId) => {
    try {
      // Optimized: Set translating to true for minimal time
      setTranslating(true);

      // Quickly reset translating to false for better UX
      setTimeout(() => setTranslating(false), 300);

      const translatedText = await translateText(text, targetLanguage);

      // Only proceed if we actually got translated text
      if (translatedText && translatedText.trim()) {
        setTranslations((prev) => ({
          ...prev,
          [messageId]: translatedText,
        }));

        // Disable speech for 1 second AFTER language switch is complete
        setSpeechDisabled(true);
        setTimeout(() => {
          setSpeechDisabled(false);
        }, 1000);

        return translatedText;
      } else {
        throw new Error("No translation received");
      }
    } catch (error) {
      console.error("Translation error:", error);

      // Only show error for non-server errors
      if (
        !error.message.includes("503") &&
        !error.message.includes("Server temporarily busy")
      ) {
        Alert.alert(
          "Translation Error",
          "Failed to translate the message. Please try again."
        );
      }
    } finally {
      setTranslating(false);
    }
  };

  return (
    <LinearGradient colors={["#071B26", "#09203F"]} style={styles.container}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.container}
          keyboardVerticalOffset={Platform.OS === "ios" ? 60 : 0}
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Feather name="chevron-left" size={28} color="#fff" />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>AI Assistant</Text>
            </View>
            <TouchableOpacity
              onPress={handleClearChat}
              style={styles.clearChatButton}
            >
              <Feather name="trash-2" size={16} color="#EF4444" />
              <Text style={styles.clearChatText}>Clear</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={({ item }) => (
              <MessageBubble
                message={item}
                onPlaySpeech={handlePlaySpeech}
                isPlaying={isSpeaking && currentSpeakingId === item.id}
                onTranslate={handleTranslate}
                translating={translating}
                translatedText={translations[item.id]}
                speechDisabled={speechDisabled}
              />
            )}
            keyExtractor={(item) => item.id}
            inverted
            contentContainerStyle={styles.messageList}
            style={styles.flatList}
          />

          {loading && (
            <View style={styles.typingIndicator}>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={styles.typingText}>Assistant is typing...</Text>
            </View>
          )}

          {/* --- NEW: Suggested Queries --- */}
          {!input && !loading && (
            <View style={styles.suggestionsContainer}>
              <Text style={styles.suggestionTitle}>Try asking...</Text>
              <View style={styles.suggestionStack}>
                {suggestedQueries.map((q, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.suggestionChip}
                    onPress={() => handleSend(q)}
                  >
                    <Text style={styles.suggestionText}>{q}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder="Ask about your spending..."
              placeholderTextColor="#8899A6"
              value={input}
              onChangeText={setInput}
              multiline
            />

            <TouchableOpacity
              style={styles.sendButton}
              onPress={() => handleSend()}
              disabled={loading}
            >
              <Feather name="send" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 50 : 40,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  headerCenter: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  headerSpacer: {
    width: 28, // Same width as the back button for balance
  },
  clearChatButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    gap: 4,
  },
  clearChatText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#EF4444",
  },
  flatList: { flex: 1 },
  messageList: {
    paddingHorizontal: 10,
    paddingBottom: 10,
    flexGrow: 1,
    justifyContent: "flex-end",
  },
  messageRow: {
    flexDirection: "row",
    marginVertical: 5,
    width: "100%",
    overflow: "hidden",
  },
  userMessageRow: { justifyContent: "flex-end" },
  aiMessageRow: {
    justifyContent: "flex-start",
    overflow: "hidden",
  },
  messageBubble: {
    borderRadius: 20,
    padding: 15,
    maxWidth: "80%",
    position: "relative",
  },
  userMessageBubble: { backgroundColor: "#007BFF", borderBottomRightRadius: 5 },
  aiMessageBubble: { backgroundColor: "#2C3E50", borderBottomLeftRadius: 5 },
  messageText: {
    color: "#fff",
    fontSize: 16,
    paddingRight: 30,
    paddingBottom: 35,
  },
  messageActions: {
    flexDirection: "row",
    position: "absolute",
    bottom: 8,
    right: 8,
    alignItems: "center",
  },
  translateButtons: {
    flexDirection: "row",
    marginRight: 8,
  },
  actionButton: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
    marginHorizontal: 2,
  },
  translateButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  translateButtonText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 10,
    marginLeft: 2,
    fontWeight: "600",
  },
  speakButton: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  disabledButton: {
    opacity: 0.3,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  disabledQuickAction: {
    opacity: 0.3,
  },
  messageContainer: {
    position: "relative",
    flex: 1,
    overflow: "hidden",
  },
  quickActionsMenu: {
    position: "absolute",
    right: 10,
    top: 10,
    height: 60,
    maxWidth: 150,
    minWidth: 120,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    backgroundColor: "rgba(0,0,0,0.8)",
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  quickActionButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 16,
    minWidth: 32,
    maxWidth: 45,
    marginHorizontal: 2,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  copyAction: {
    backgroundColor: "#3498db",
  },
  speakAction: {
    backgroundColor: "#2ecc71",
  },
  translateAction: {
    backgroundColor: "#9b59b6",
  },
  actionIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  quickActionText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "700",
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    maxWidth: 40,
  },
  swipeHint: {
    position: "absolute",
    bottom: -20,
    right: 0,
    opacity: 0.5,
  },
  swipeHintText: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 10,
    fontStyle: "italic",
  },
  suggestionsContainer: {
    width: "100%",
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  suggestionTitle: {
    color: "#8899A6",
    fontSize: 14,
    marginBottom: 12,
  },
  suggestionStack: {
    width: "100%",
  },
  suggestionChip: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 10,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  suggestionText: {
    color: "#fff",
    fontSize: 15,
    textAlign: "center",
    fontWeight: "500",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  textInput: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 12,
    color: "#fff",
    fontSize: 16,
    marginRight: 10,
    maxHeight: 100,
  },
  sendButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#007BFF",
    justifyContent: "center",
    alignItems: "center",
  },
  typingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  typingText: {
    color: "#ccc",
    marginLeft: 10,
    fontStyle: "italic",
  },

  // Premium Upgrade Styles
  premiumContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  premiumCard: {
    width: "100%",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.3)",
  },
  premiumHeader: {
    alignItems: "center",
    marginBottom: 30,
  },
  premiumTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    marginTop: 15,
    marginBottom: 10,
    textAlign: "center",
  },
  premiumSubtitle: {
    fontSize: 16,
    color: "#8899A6",
    textAlign: "center",
    lineHeight: 24,
  },
  featuresList: {
    width: "100%",
    marginBottom: 30,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    paddingHorizontal: 10,
  },
  featureText: {
    fontSize: 16,
    color: "#fff",
    marginLeft: 15,
    fontWeight: "500",
  },
  upgradeButton: {
    borderRadius: 15,
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  upgradeButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 32,
    gap: 10,
  },
  upgradeButtonText: {
    color: "#000",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default ChatScreen;
