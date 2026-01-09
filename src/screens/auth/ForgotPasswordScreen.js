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
  createButtonPressAnimation,
} from "../../utils/animations";

const ForgotPasswordScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const { resetPassword, checkEmailExists } = useAuth();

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

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleResetPassword = async () => {
    if (!email.trim()) {
      Alert.alert("Error", "Please enter your email address");
      return;
    }

    if (!validateEmail(email.trim())) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }

    // Button press animation
    createButtonPressAnimation(buttonScaleAnim, async () => {
      setLoading(true);
      try {
        // First check if email exists
        console.log("🔍 Checking if email exists...");
        const { exists, error: checkError } = await checkEmailExists(
          email.trim()
        );

        if (checkError) {
          throw new Error("Unable to verify email. Please try again.");
        }

        if (!exists) {
          Alert.alert(
            "Email Not Found",
            "This email address is not registered with us. Would you like to create an account?",
            [
              {
                text: "Cancel",
                style: "cancel",
              },
              {
                text: "Sign Up",
                onPress: () => navigation.navigate("SignUp"),
              },
            ]
          );
          return;
        }

        // If email exists, send reset password email
        console.log("📧 Sending password reset email...");
        await resetPassword(email.trim());

        setEmailSent(true);

        Alert.alert(
          "Reset Email Sent",
          "We've sent a password reset link to your email address. Please check your inbox and follow the instructions to reset your password.",
          [
            {
              text: "OK",
              onPress: () => navigation.navigate("SignIn"),
            },
          ]
        );
      } catch (error) {
        console.error("❌ Password reset error:", error);
        Alert.alert(
          "Reset Failed",
          error.message || "Failed to send reset email. Please try again."
        );
      } finally {
        setLoading(false);
      }
    });
  };

  if (emailSent) {
    return (
      <ScreenWrapper>
        <View style={styles.container}>
          <Animated.View
            style={[
              styles.successContainer,
              {
                opacity: fadeInAnim,
                transform: [{ translateY: slideUpAnim }],
              },
            ]}
          >
            <View style={styles.successIconContainer}>
              <Feather name="check-circle" size={80} color="#00AFFF" />
            </View>
            <Text style={styles.successTitle}>Email Sent!</Text>
            <Text style={styles.successMessage}>
              We've sent a password reset link to{"\n"}
              <Text style={styles.emailText}>{email}</Text>
            </Text>
            <Text style={styles.instructionText}>
              Check your email and follow the link to reset your password.
            </Text>

            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.navigate("SignIn")}
            >
              <Text style={styles.backButtonText}>Back to Sign In</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButtonHeader}
            onPress={() => navigation.goBack()}
          >
            <Feather name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Animated.View
            style={[
              styles.titleContainer,
              {
                opacity: fadeInAnim,
                transform: [{ translateY: slideUpAnim }],
              },
            ]}
          >
            <Text style={styles.title}>Forgot Password?</Text>
            <Text style={styles.subtitle}>
              Don't worry! Enter your email address and we'll send you a link to
              reset your password.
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
                style={styles.input}
                placeholder="Enter your email address"
                placeholderTextColor="#666"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
            </View>

            <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
              <TouchableOpacity
                style={[styles.resetButton, loading && styles.disabledButton]}
                onPress={handleResetPassword}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.resetButtonText}>Send Reset Link</Text>
                )}
              </TouchableOpacity>
            </Animated.View>

            <TouchableOpacity
              style={styles.backToSignIn}
              onPress={() => navigation.navigate("SignIn")}
            >
              <Text style={styles.backToSignInText}>
                Remember your password? Sign In
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 40,
    paddingBottom: 20,
  },
  backButtonHeader: {
    padding: 8,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  titleContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 12,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#eee",
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 20,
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
    alignItems: "center",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    marginBottom: 24,
    paddingHorizontal: 16,
    height: 56,
    width: "100%",
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
  },
  resetButton: {
    width: "100%",
    backgroundColor: "#00AFFF",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  disabledButton: {
    backgroundColor: "#666",
  },
  resetButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
    paddingEnd: 20,
    paddingStart: 20,
  },
  backToSignIn: {
    alignItems: "center",
    paddingVertical: 12,
  },
  backToSignInText: {
    color: "#00AFFF",
    fontSize: 16,
    textDecorationLine: "underline",
  },
  // Success screen styles
  successContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  successIconContainer: {
    marginBottom: 30,
  },
  successTitle: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 20,
    textAlign: "center",
  },
  successMessage: {
    fontSize: 18,
    color: "#eee",
    textAlign: "center",
    lineHeight: 26,
    marginBottom: 20,
  },
  emailText: {
    color: "#00AFFF",
    fontWeight: "600",
  },
  instructionText: {
    fontSize: 16,
    color: "#ccc",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 40,
  },
  backButton: {
    backgroundColor: "#00AFFF",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
});

export default ForgotPasswordScreen;
