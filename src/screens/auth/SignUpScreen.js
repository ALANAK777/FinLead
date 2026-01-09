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
import { useAuth } from "../../contexts/AuthContext";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import {
  createFadeInAnimation,
  createSlideAnimation,
  createScaleAnimation,
  createStaggeredAnimation,
  createButtonPressAnimation,
} from "../../utils/animations";

const SignUpScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { signUp } = useAuth();

  // Refs
  const scrollViewRef = useRef(null);
  const fullNameInputRef = useRef(null);
  const emailInputRef = useRef(null);
  const phoneInputRef = useRef(null);
  const passwordInputRef = useRef(null);
  const confirmPasswordInputRef = useRef(null);

  // Animation values
  const fadeInAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(30)).current;
  const logoScaleAnim = useRef(new Animated.Value(0.5)).current;
  const formSlideAnim = useRef(new Animated.Value(50)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;

  // Individual input animation values for staggered effect
  const input1Anim = useRef(new Animated.Value(40)).current;
  const input2Anim = useRef(new Animated.Value(40)).current;
  const input3Anim = useRef(new Animated.Value(40)).current;
  const input4Anim = useRef(new Animated.Value(40)).current;
  const input5Anim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    // Start entrance animations
    const logoAnimation = createScaleAnimation(logoScaleAnim, 0.5, 1, 800, 200);
    const fadeAnimation = createFadeInAnimation(fadeInAnim, 600, 100);
    const slideAnimation = createSlideAnimation(slideUpAnim, 30, 0, 600, 300);

    // Staggered input animations
    const inputAnimations = [
      createSlideAnimation(input1Anim, 40, 0, 500, 600),
      createSlideAnimation(input2Anim, 40, 0, 500, 700),
      createSlideAnimation(input3Anim, 40, 0, 500, 800),
      createSlideAnimation(input4Anim, 40, 0, 500, 900),
      createSlideAnimation(input5Anim, 40, 0, 500, 1000),
    ];

    Animated.parallel([
      fadeAnimation,
      slideAnimation,
      logoAnimation,
      ...inputAnimations,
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

  const handleSignUp = async () => {
    if (
      !fullName.trim() ||
      !email.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters long");
      return;
    }

    // Button press animation
    createButtonPressAnimation(buttonScaleAnim, async () => {
      setLoading(true);
      try {
        await signUp(email.trim(), password, {
          full_name: fullName.trim(),
          phone: phone.trim() || null,
        });
        Alert.alert("Success", "Account created successfully!", [
          { text: "OK", onPress: () => navigation.navigate("SignIn") },
        ]);
      } catch (error) {
        console.error("❌ Sign-up error:", error);
        Alert.alert(
          "Sign Up Error",
          error.message || "Failed to create account"
        );
      } finally {
        setLoading(false);
      }
    });
  };

  return (
    <LinearGradient colors={["#004e92", "#000428"]} style={styles.container}>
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
          <View style={styles.content}>
            <Animated.View
              style={[
                styles.header,
                {
                  opacity: fadeInAnim,
                  transform: [{ translateY: slideUpAnim }],
                },
              ]}
            >
              <Text style={styles.title}>Join FinLead</Text>
              <Text style={styles.subtitle}>
                Start your financial journey today
              </Text>
            </Animated.View>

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

            <View style={styles.form}>
              <Animated.View
                style={[
                  styles.inputContainer,
                  {
                    opacity: fadeInAnim,
                    transform: [{ translateY: input1Anim }],
                  },
                ]}
              >
                <Feather
                  name="user"
                  size={20}
                  color="#666"
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={fullNameInputRef}
                  style={styles.input}
                  placeholder="Full Name"
                  placeholderTextColor="#666"
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                  autoCorrect={false}
                  onFocus={() => scrollToInput(fullNameInputRef)}
                />
              </Animated.View>

              <Animated.View
                style={[
                  styles.inputContainer,
                  {
                    opacity: fadeInAnim,
                    transform: [{ translateY: input2Anim }],
                  },
                ]}
              >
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
              </Animated.View>

              <Animated.View
                style={[
                  styles.inputContainer,
                  {
                    opacity: fadeInAnim,
                    transform: [{ translateY: input3Anim }],
                  },
                ]}
              >
                <Feather
                  name="phone"
                  size={20}
                  color="#666"
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={phoneInputRef}
                  style={styles.input}
                  placeholder="Phone"
                  placeholderTextColor="#666"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onFocus={() => scrollToInput(phoneInputRef)}
                />
              </Animated.View>

              <Animated.View
                style={[
                  styles.inputContainer,
                  {
                    opacity: fadeInAnim,
                    transform: [{ translateY: input4Anim }],
                  },
                ]}
              >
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
              </Animated.View>

              <Animated.View
                style={[
                  styles.inputContainer,
                  {
                    opacity: fadeInAnim,
                    transform: [{ translateY: input5Anim }],
                  },
                ]}
              >
                <Feather
                  name="lock"
                  size={20}
                  color="#666"
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={confirmPasswordInputRef}
                  style={styles.input}
                  placeholder="Confirm Password"
                  placeholderTextColor="#666"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  onFocus={() => scrollToInput(confirmPasswordInputRef)}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={styles.eyeIcon}
                >
                  <Feather
                    name={showConfirmPassword ? "eye" : "eye-off"}
                    size={20}
                    color="#666"
                  />
                </TouchableOpacity>
              </Animated.View>

              <Animated.View
                style={{
                  opacity: fadeInAnim,
                  transform: [
                    { scale: buttonScaleAnim },
                    { translateY: input5Anim },
                  ],
                }}
              >
                <TouchableOpacity
                  style={styles.signUpButton}
                  onPress={handleSignUp}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.signUpButtonText}>Create Account</Text>
                  )}
                </TouchableOpacity>
              </Animated.View>
            </View>

            <Animated.View
              style={[
                styles.footer,
                {
                  opacity: fadeInAnim,
                  transform: [{ translateY: input5Anim }],
                },
              ]}
            >
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate("SignIn")}>
                <Text style={styles.link}>Sign In</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  header: {
    alignItems: "center",
    marginBottom: 30,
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
  logoContainer: {
    marginBottom: 30,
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
  signUpButton: {
    width: "100%",
    backgroundColor: "#00AFFF",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  signUpButtonText: {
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

export default SignUpScreen;
