import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TextInput,
  Animated,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "../../contexts/AuthContext";
import { Feather } from "@expo/vector-icons";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import {
  createFadeInAnimation,
  createSlideAnimation,
  createScaleAnimation,
  createStaggeredAnimation,
  createButtonPressAnimation,
} from "../../utils/animations";

const SignInScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { signIn } = useAuth();

  // Refs
  const scrollViewRef = useRef(null);
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  // Animation values
  const fadeInAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(30)).current;
  const logoScaleAnim = useRef(new Animated.Value(0.5)).current;
  const formSlideAnim = useRef(new Animated.Value(50)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Start entrance animations
    const logoAnimation = createScaleAnimation(logoScaleAnim, 0.5, 1, 800, 200);
    const fadeAnimation = createFadeInAnimation(fadeInAnim, 600, 100);
    const slideAnimation = createSlideAnimation(slideUpAnim, 30, 0, 600, 300);
    const formAnimation = createSlideAnimation(formSlideAnim, 50, 0, 600, 500);

    Animated.parallel([
      fadeAnimation,
      slideAnimation,
      logoAnimation,
      formAnimation,
    ]).start();
  }, []);

  // Auto-scroll function when input is focused
  const scrollToInput = (inputRef) => {
    if (scrollViewRef.current && inputRef.current) {
      inputRef.current.measureInWindow((x, y, width, height) => {
        const scrollY = y - 200; // Offset to ensure input is visible above keyboard
        scrollViewRef.current.scrollTo({
          y: Math.max(0, scrollY),
          animated: true,
        });
      });
    }
  };

  const handleSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Error", "Please enter both email and password");
      return;
    }

    // Button press animation
    createButtonPressAnimation(buttonScaleAnim, async () => {
      setLoading(true);
      try {
        await signIn(email.trim(), password);
        // Navigation will be handled by AuthContext
      } catch (error) {
        console.error("❌ Sign-in error:", error);
        Alert.alert("Sign In Error", error.message || "Failed to sign in");
      } finally {
        setLoading(false);
      }
    });
  };

  return (
    <ScreenWrapper>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <Animated.View
              style={[
                styles.header,
                {
                  opacity: fadeInAnim,
                  transform: [{ translateY: slideUpAnim }],
                },
              ]}
            >
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>
                Sign in to continue to FinLead
              </Text>
            </Animated.View>

            <View style={styles.content}>
              <Animated.View
                style={[
                  styles.logoContainer,
                  {
                    transform: [{ scale: logoScaleAnim }],
                  },
                ]}
              >
                <Text style={styles.rupeeSymbol}>₹</Text>
              </Animated.View>

              <Animated.View
                style={[
                  styles.form,
                  {
                    opacity: fadeInAnim,
                    transform: [{ translateY: formSlideAnim }],
                  },
                ]}
              >
                <View style={styles.inputContainer}>
                  <Feather
                    name="mail"
                    size={20}
                    color="#666"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    ref={emailInputRef}
                    style={styles.input}
                    placeholder="Email"
                    placeholderTextColor="#666"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onFocus={() => scrollToInput(emailInputRef)}
                  />
                </View>

                <View style={styles.inputContainer}>
                  <Feather
                    name="lock"
                    size={20}
                    color="#666"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    ref={passwordInputRef}
                    style={styles.input}
                    placeholder="Password"
                    placeholderTextColor="#666"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    onFocus={() => scrollToInput(passwordInputRef)}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                  >
                    <Feather
                      name={showPassword ? "eye" : "eye-off"}
                      size={20}
                      color="#666"
                    />
                  </TouchableOpacity>
                </View>

                <Animated.View
                  style={{ transform: [{ scale: buttonScaleAnim }] }}
                >
                  <TouchableOpacity
                    style={styles.signInButton}
                    onPress={handleSignIn}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.signInButtonText}>Sign In</Text>
                    )}
                  </TouchableOpacity>
                </Animated.View>
              </Animated.View>

              <Animated.View
                style={[
                  styles.footer,
                  {
                    opacity: fadeInAnim,
                    transform: [{ translateY: formSlideAnim }],
                  },
                ]}
              >
                <Text style={styles.footerText}>Don't have an account? </Text>
                <TouchableOpacity onPress={() => navigation.navigate("SignUp")}>
                  <Text style={styles.link}>Sign Up</Text>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    minHeight: "100%",
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#eee",
    textAlign: "center",
  },
  content: {
    width: "100%",
    alignItems: "center",
  },
  logoContainer: {
    marginBottom: 40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  rupeeSymbol: {
    fontSize: 60,
    color: "#00AFFF",
    fontWeight: "bold",
    textAlign: "center",
  },
  form: {
    width: "100%",
    marginBottom: 30,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 56,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
  },
  eyeIcon: {
    padding: 8,
  },
  signInButton: {
    width: "100%",
    backgroundColor: "#00AFFF",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  signInButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
  },
  footerText: {
    color: "#ccc",
    fontSize: 16,
  },
  link: {
    color: "#00AFFF",
    fontWeight: "bold",
    fontSize: 16,
  },
});

export default SignInScreen;
