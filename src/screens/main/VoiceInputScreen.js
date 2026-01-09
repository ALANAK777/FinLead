import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
  Platform,
  PermissionsAndroid,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Audio } from "expo-av";
import * as MediaLibrary from "expo-media-library";
import moment from "moment";
import {
  transcribeAndParseAudio,
  parseTextToTransaction,
} from "../../api/gemini";
import { useCategories } from "../../hooks/useCategories";
import { COLORS } from "../../constants/colors";
import { BlurView } from "expo-blur";

// Professional Header Component removed in favor of inline header

const translations = {
  "ta-IN": {
    voiceInput: "குரல் உள்ளீடு",
    permissionRequired: "அனுமதி தேவை",
    permissionMessage:
      "இந்த அம்சத்தை பயன்படுத்த உங்கள் அமைப்புகளில் மைக்ரோஃபோன் அனுமதிகளை வழங்கவும்.",
    cancel: "ரத்து",
    useTextInput: "உரை உள்ளீட்டை பயன்படுத்தவும்",
    recordingError: "பதிவு பிழை",
    recordingErrorMsg:
      "பதிவை தொடங்க முடியவில்லை. உரை உள்ளீட்டை பயன்படுத்த விரும்புகிறீர்களா?",
    recording: "பதிவு செய்யப்படுகிறது... விடுவிக்கவும்",
    tapMic: "பதிவு செய்ய அழுத்திப் பிடிக்கவும்",
    example:
      "இதைப் போல சொல்லுங்கள்: 'நான் ஸ்டார்பக்ஸில் காபிக்கு 250 ரூபாய் செலவிட்டேன்'",
    note: "💡 பதிவுக்குப் பிறகு, நீங்கள் கூறியதை உறுதிப்படுத்த உரை உள்ளீடு செய்ய வேண்டும்.",
    processing: "உங்கள் உள்ளீட்டை செயலாக்குகிறது...",
    processingLabel: "செயலாக்குகிறது...",
    tapToStop: "செயலாக்க விடுவிக்கவும்",
    tapToRecord: "பதிவு செய்ய அழுத்திப் பிடிக்கவும்",
    orType: "அல்லது கைமுறையாக உள்ளிடவும்",
    enterTransaction: "பரிவர்த்தனையை உள்ளிடவும்",
    describeTransaction: "உங்கள் பரிவர்த்தனையை விவரிக்கவும்:",
    placeholder: "உ.தா., ஸ்டார்பக்ஸில் காபிக்கு 250 ரூபாய் செலவிட்டேன்",
    process: "செயலாக்கவும்",
    voiceProcessingComplete: "குரல் செயலாக்கம் முடிந்தது",
    confirmAccuracy:
      "உறுதிப்படுத்த, நீங்கள் கூறியதை உள்ளிடவும். இது துல்லியத்தை உறுதிப்படுத்த உதவுகிறது.",
    typeIt: "உள்ளிடவும்",
    error: "பிழை",
    enterDescription: "பரிவர்த்தனை விவரத்தை உள்ளிடவும்.",
    processingError: "செயலாக்க பிழை",
    couldNotParse:
      "பரிவர்த்தனை விவரங்களை பகுப்பாய்வு செய்ய முடியவில்லை. வேறு வடிவத்தை முயற்சிக்கவும்.",
    tryAgain: "மீண்டும் முயற்சிக்கவும்",
    selectLanguage: "மொழியை தேர்ந்தெடுக்கவும்:",
    cancelBtn: "ரத்து",
    processBtn: "செயலாக்கவும்",
  },
  "en-US": {
    voiceInput: "Voice Input",
    permissionRequired: "Permission Required",
    permissionMessage:
      "Please grant microphone permissions in your settings to use this feature.",
    cancel: "Cancel",
    useTextInput: "Use Text Input",
    recordingError: "Recording Error",
    recordingErrorMsg:
      "Could not start recording. Would you like to use text input instead?",
    recording: "Recording... Release to stop",
    tapMic: "Hold to record your transaction.",
    example: "Say something like: 'I spent 250 rupees on coffee at Starbucks'",
    note: "💡 After recording, you'll type what you said to confirm accuracy.",
    processing: "Processing your input...",
    processingLabel: "Processing...",
    tapToStop: "Release to Process",
    tapToRecord: "Hold to Record",
    orType: "Or type manually",
    enterTransaction: "Enter Transaction",
    describeTransaction: "Describe your transaction:",
    placeholder: "e.g., Spent 250 rupees on coffee at Starbucks",
    process: "Process",
    voiceProcessingComplete: "Voice Processing Complete",
    confirmAccuracy:
      "Please type what you said to confirm the transaction details. This helps ensure accuracy.",
    typeIt: "Type It",
    error: "Error",
    enterDescription: "Please enter a transaction description.",
    processingError: "Processing Error",
    couldNotParse:
      "Could not parse the transaction details. Please try a different format.",
    tryAgain: "Try Again",
    selectLanguage: "Select Language:",
    cancelBtn: "Cancel",
    processBtn: "Process",
  },
  "hi-IN": {
    voiceInput: "वॉयस इनपुट",
    permissionRequired: "अनुमति आवश्यक",
    permissionMessage:
      "इस सुविधा का उपयोग करने के लिए कृपया अपनी सेटिंग्स में माइक्रोफोन अनुमति दें।",
    cancel: "रद्द करें",
    useTextInput: "टेक्स्ट इनपुट का उपयोग करें",
    recordingError: "रिकॉर्डिंग त्रुटि",
    recordingErrorMsg:
      "रिकॉर्डिंग शुरू नहीं हो सकी। क्या आप टेक्स्ट इनपुट का उपयोग करना चाहेंगे?",
    recording: "रिकॉर्डिंग हो रही है... रोकने के लिए छोड़ें",
    tapMic: "रिकॉर्ड करने के लिए दबाकर रखें।",
    example: "ऐसा कुछ कहें: 'मैंने स्टारबक्स में कॉफी पर 250 रुपये खर्च किए'",
    note: "💡 रिकॉर्डिंग के बाद, आप जो बोले उसे पुष्टि करने के लिए टाइप करेंगे।",
    processing: "आपका इनपुट प्रोसेस हो रहा है...",
    processingLabel: "प्रोसेस हो रहा है...",
    tapToStop: "प्रोसेस करने के लिए छोड़ें",
    tapToRecord: "रिकॉर्ड करने के लिए दबाकर रखें",
    orType: "या मैन्युअली टाइप करें",
    enterTransaction: "लेन-देन दर्ज करें",
    describeTransaction: "अपने लेन-देन का विवरण दें:",
    placeholder: "उदा., स्टारबक्स में कॉफी पर 250 रुपये खर्च किए",
    process: "प्रोसेस करें",
    voiceProcessingComplete: "वॉयस प्रोसेसिंग पूर्ण",
    confirmAccuracy:
      "कृपया लेन-देन विवरण की पुष्टि के लिए जो कहा वह टाइप करें। यह सटीकता सुनिश्चित करता है।",
    typeIt: "टाइप करें",
    error: "त्रुटि",
    enterDescription: "कृपया लेन-देन विवरण दर्ज करें।",
    processingError: "प्रोसेसिंग त्रुटि",
    couldNotParse:
      "लेन-देन विवरण प्रोसेस नहीं हो सका। कृपया एक अलग प्रारूप आज़माएं।",
    tryAgain: "फिर से प्रयास करें",
    selectLanguage: "भाषा चुनें:",
    cancelBtn: "रद्द करें",
    processBtn: "प्रोसेस करें",
  },
};

const VoiceInputScreen = ({ navigation }) => {
  const [recording, setRecording] = useState();
  const [isRecording, setIsRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const isPressedRef = useRef(false); // Track if button is held down
  const [showTextInput, setShowTextInput] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("ta-IN"); // Default to Tamil
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Safe cleanup function to avoid "Recorder does not exist" errors
  const safeCleanupRecording = async (recordingToClean = recording) => {
    if (!recordingToClean) return;

    try {
      // Check if recording object and method exist before calling
      if (
        recordingToClean &&
        typeof recordingToClean.stopAndUnloadAsync === "function"
      ) {
        await recordingToClean.stopAndUnloadAsync();
      }
    } catch (error) {
      // Silently ignore expected cleanup errors
      const ignoredErrors = [
        "already been unloaded",
        "Recorder does not exist",
        "Recording is not prepared",
        "Recording has not been prepared",
      ];
      if (!ignoredErrors.some((msg) => error.message?.includes(msg))) {
        console.error("Unexpected recording cleanup error:", error);
      }
    }
  };
  const { categories } = useCategories();

  const languages = [
    { code: "ta-IN", name: "தமிழ் (Tamil)" },
    { code: "en-US", name: "English" },
    { code: "hi-IN", name: "हिन्दी (Hindi)" },
  ];

  // Date picker handlers
  const handleDateChange = (event, date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
    if (date) {
      // Prevent future dates
      const today = new Date();
      if (date > today) {
        Alert.alert("Invalid Date", "Cannot select future dates");
        return;
      }
      setSelectedDate(date);
    }
  };

  const openDatePicker = () => {
    setShowDatePicker(true);
  };

  // Request microphone permissions when the screen loads
  useEffect(() => {
    (async () => {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== "granted") {
        const t = translations[selectedLanguage];
        Alert.alert(t.permissionRequired, t.permissionMessage, [
          { text: t.cancel, onPress: () => navigation.goBack() },
          { text: t.useTextInput, onPress: () => setShowTextInput(true) },
        ]);
      }
    })();
  }, [selectedLanguage]);

  // Cleanup function to handle recording object when component unmounts
  useEffect(() => {
    return () => {
      // Cleanup any active recording when component unmounts
      if (recording && isRecording) {
        safeCleanupRecording(recording);
        setRecording(undefined);
        setIsRecording(false);
      }
    };
  }, [recording, isRecording]);

  // Handle navigation focus/blur to clean up recordings when navigating away
  useFocusEffect(
    React.useCallback(() => {
      return () => {
        // Cleanup when screen loses focus (user navigates away)
        if (recording && isRecording) {
          safeCleanupRecording(recording);
          setRecording(undefined);
          setIsRecording(false);
        }
      };
    }, [recording, isRecording])
  );

  async function startRecording() {
    try {
      isPressedRef.current = true; // Mark as pressed

      // Set audio mode for recording
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      // Request microphone permission on Android
      if (Platform.OS === "android") {
        const check = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
        );

        if (!check) {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
            {
              title: "Microphone Permission",
              message:
                "This app needs access to your microphone to record audio.",
              buttonNeutral: "Ask Me Later",
              buttonNegative: "Cancel",
              buttonPositive: "OK",
            }
          );
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            Alert.alert(
              "Permission denied",
              "Microphone permission is required to record audio."
            );
            return;
          }
        }
      }

      // If user released button while we were asking for permissions/setting up
      if (!isPressedRef.current) return;

      const { recording } = await Audio.Recording.createAsync({
        android: {
          extension: ".wav",
          outputFormat: Audio.RECORDING_OUTPUT_FORMAT_DEFAULT,
          audioEncoder: Audio.RECORDING_OPTION_ANDROID_AUDIO_ENCODER_DEFAULT,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        ios: {
          extension: ".wav",
          outputFormat: Audio.RECORDING_OUTPUT_FORMAT_LINEARPCM,
          audioQuality: Audio.RECORDING_OPTION_IOS_AUDIO_QUALITY_MEDIUM,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
      });

      // Check again if user released button during creation
      if (!isPressedRef.current) {
        await recording.stopAndUnloadAsync();
        return;
      }

      setRecording(recording);
      setIsRecording(true);
    } catch (err) {
      console.error("Failed to start recording", err);
      const t = translations[selectedLanguage];
      Alert.alert(t.recordingError, t.recordingErrorMsg, [
        { text: t.cancel, style: "cancel" },
        { text: t.useTextInput, onPress: () => setShowTextInput(true) },
      ]);
    }
  }

  async function stopRecording() {
    isPressedRef.current = false; // Mark as released

    if (!recording) {
      // If recording hasn't started yet (race condition), the check in startRecording
      // (if (!isPressedRef.current)) will handle the cleanup.
      return;
    }

    if (!isRecording) return;

    // Set recording state to false immediately to prevent double-stops
    setIsRecording(false);
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();

      // Clear the recording object reference immediately after stopping
      setRecording(undefined);

      setLoading(true);
      // Send the audio file to the Gemini API for processing
      const parsedData = await transcribeAndParseAudio(
        uri,
        categories,
        selectedLanguage
      );
      setLoading(false);

      const t = translations[selectedLanguage];
      if (parsedData) {
        // Use AI-parsed date if available, otherwise use manually selected date
        const transactionDate = parsedData.date
          ? new Date(parsedData.date)
          : selectedDate;

        // If successful, navigate to the preview screen with the appropriate date
        navigation.navigate("PreviewTransaction", {
          transactionData: parsedData,
          selectedDate: transactionDate,
        });
      } else {
        Alert.alert(t.voiceProcessingComplete, t.confirmAccuracy, [
          { text: t.cancel, style: "cancel" },
          {
            text: t.typeIt,
            onPress: () => {
              setShowTextInput(true);
              setTextInput(""); // Clear any previous text
            },
          },
        ]);
      }
    } catch (error) {
      console.error("Error in stopRecording:", error);
      setLoading(false);
      setRecording(undefined);

      const t = translations[selectedLanguage];
      Alert.alert(
        t.recordingError,
        "Failed to process recording. Please try again."
      );
    }
  }

  const handleTextSubmit = async () => {
    const t = translations[selectedLanguage];
    if (!textInput.trim()) {
      Alert.alert(t.error, t.enterDescription);
      return;
    }

    setLoading(true);
    const parsedData = await parseTextToTransaction(textInput, categories);
    setLoading(false);

    if (parsedData) {
      // Use AI-parsed date if available, otherwise use manually selected date
      const transactionDate = parsedData.date
        ? new Date(parsedData.date)
        : selectedDate;

      navigation.navigate("PreviewTransaction", {
        transactionData: parsedData,
        selectedDate: transactionDate,
      });
    } else {
      Alert.alert(t.processingError, t.couldNotParse, [
        { text: t.cancel, style: "cancel" },
        { text: t.tryAgain, onPress: () => setTextInput("") },
      ]);
    }
  };

  const t = translations[selectedLanguage];

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#0f172a", "#1e293b"]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <BlurView intensity={80} tint="dark" style={styles.blurButton}>
              <Feather name="arrow-left" size={24} color="#fff" />
            </BlurView>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t.voiceInput}</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Language Selector */}
          <View style={styles.languageContainer}>
            <Text style={styles.sectionTitle}>{t.selectLanguage}</Text>
            <View style={styles.languageRow}>
              {languages.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  onPress={() => setSelectedLanguage(lang.code)}
                  style={styles.langWrapper}
                >
                  <BlurView
                    intensity={selectedLanguage === lang.code ? 100 : 30}
                    tint="dark"
                    style={[
                      styles.langButton,
                      selectedLanguage === lang.code && styles.langButtonActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.langText,
                        selectedLanguage === lang.code && styles.langTextActive,
                      ]}
                    >
                      {lang.name}
                    </Text>
                  </BlurView>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Main Mic Section */}
          <View style={styles.micSection}>
            <View style={styles.statusContainer}>
              <Text style={styles.statusText}>
                {loading ? t.processing : isRecording ? t.recording : t.tapMic}
              </Text>
            </View>

            <TouchableOpacity
              onPressIn={startRecording}
              onPressOut={stopRecording}
              disabled={loading}
              style={styles.micWrapper}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={
                  isRecording ? ["#ef4444", "#b91c1c"] : ["#3b82f6", "#2563eb"]
                }
                style={styles.micGradient}
              >
                {loading ? (
                  <ActivityIndicator size="large" color="#fff" />
                ) : (
                  <Feather
                    name={isRecording ? "square" : "mic"}
                    size={40}
                    color="#fff"
                  />
                )}
              </LinearGradient>
              {isRecording && (
                <View
                  style={[styles.rippleRing, { transform: [{ scale: 1.2 }] }]}
                />
              )}
            </TouchableOpacity>

            <Text style={styles.hintText}>
              {isRecording ? t.tapToStop : t.tapToRecord}
            </Text>
          </View>

          {/* Examples Card */}
          <BlurView intensity={30} tint="dark" style={styles.card}>
            <View style={styles.cardHeader}>
              <Feather name="info" size={20} color="#3b82f6" />
              <Text style={styles.cardTitle}>Tips</Text>
            </View>
            <Text style={styles.exampleText}>"{t.example}"</Text>
            <Text style={styles.noteText}>{t.note}</Text>
          </BlurView>

          {/* Manual Input Button */}
          <TouchableOpacity
            style={styles.textLinkButton}
            onPress={() => navigation.navigate("AddTransaction")}
          >
            <Text style={styles.textLink}>{t.orType}</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Modal */}
        <Modal visible={showTextInput} animationType="slide" transparent={true}>
          <BlurView intensity={100} tint="dark" style={styles.modalContainer}>
            <SafeAreaView style={styles.modalContentWrapper}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{t.enterTransaction}</Text>
                  <TouchableOpacity
                    onPress={() => setShowTextInput(false)}
                    style={styles.closeButton}
                  >
                    <Feather name="x" size={24} color="#fff" />
                  </TouchableOpacity>
                </View>

                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.textInput}
                    placeholder={t.placeholder}
                    placeholderTextColor="#94a3b8"
                    value={textInput}
                    onChangeText={setTextInput}
                    multiline
                    autoFocus
                  />
                </View>

                <TouchableOpacity
                  style={styles.processButton}
                  onPress={handleTextSubmit}
                  disabled={loading}
                >
                  <LinearGradient
                    colors={["#3b82f6", "#2563eb"]}
                    style={styles.processGradient}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.processText}>{t.processBtn}</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </BlurView>
        </Modal>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a",
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  backButton: {
    borderRadius: 12,
    overflow: "hidden",
  },
  blurButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#fff",
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  languageContainer: {
    marginBottom: 40,
  },
  sectionTitle: {
    color: "#94a3b8",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  languageRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  langWrapper: {
    borderRadius: 20,
    overflow: "hidden",
  },
  langButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  langButtonActive: {
    backgroundColor: "rgba(59, 130, 246, 0.2)",
  },
  langText: {
    color: "#94a3b8",
    fontSize: 14,
    fontWeight: "500",
  },
  langTextActive: {
    color: "#3b82f6",
    fontWeight: "600",
  },
  micSection: {
    alignItems: "center",
    marginBottom: 40,
  },
  statusContainer: {
    marginBottom: 30,
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  statusText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "600",
    textAlign: "center",
  },
  micWrapper: {
    width: 120,
    height: 120,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  micGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2,
    shadowColor: "#3b82f6",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  rippleRing: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(239, 68, 68, 0.3)",
    zIndex: 1,
  },
  hintText: {
    color: "#94a3b8",
    fontSize: 16,
  },
  card: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  cardTitle: {
    color: "#3b82f6",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  exampleText: {
    color: "#fff",
    fontSize: 16,
    fontStyle: "italic",
    marginBottom: 12,
    lineHeight: 24,
  },
  noteText: {
    color: "#94a3b8",
    fontSize: 13,
  },
  manualButton: {
    borderRadius: 16,
    overflow: "hidden",
    marginTop: 10,
  },
  manualBlur: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  manualButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 10,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalContentWrapper: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#1e293b",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    minHeight: 400,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  modalTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "600",
  },
  closeButton: {
    padding: 4,
  },
  inputContainer: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  textInput: {
    color: "#fff",
    fontSize: 16,
    minHeight: 120,
    textAlignVertical: "top",
  },
  processButton: {
    borderRadius: 16,
    overflow: "hidden",
  },
  processGradient: {
    paddingVertical: 16,
    alignItems: "center",
  },
  processText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  textLinkButton: {
    alignItems: "center",
    padding: 15,
    marginTop: 10,
  },
  textLink: {
    color: "#94a3b8",
    fontSize: 14,
    textDecorationLine: "underline",
  },
});

export default VoiceInputScreen;
