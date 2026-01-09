import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Dimensions,
  ScrollView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import ScreenWrapper from "../components/layout/ScreenWrapper";
import { useProfile } from "../contexts/ProfileContext";
import { useAuth } from "../contexts/AuthContext";

const screenWidth = Dimensions.get("window").width;
const screenHeight = Dimensions.get("window").height;

const ModeSelectionScreen = ({ navigation = {}, onModeSelected }) => {
  const { updateProfile } = useProfile();
  const { refreshUserProfile } = useAuth();
  const [selectedMode, setSelectedMode] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [animationsReady, setAnimationsReady] = useState(false);

  // Animation refs
  const headerAnimated = useRef(new Animated.Value(0)).current;
  const cardsAnimated = useRef(new Animated.Value(0)).current;
  const buttonAnimated = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    console.log("🔄 ModeSelection: Starting animations...");

    // Start entrance animations
    Animated.stagger(300, [
      Animated.timing(headerAnimated, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.back(1.5)),
        useNativeDriver: true,
      }),
      Animated.timing(cardsAnimated, {
        toValue: 1,
        duration: 1000,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(buttonAnimated, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start((finished) => {
      console.log("✅ ModeSelection: Animations completed", { finished });
      setAnimationsReady(true);
    });

    // Fallback timeout to ensure cards show even if animation fails
    const fallbackTimer = setTimeout(() => {
      if (!animationsReady) {
        console.log("⚠️ Animation fallback triggered");
        headerAnimated.setValue(1);
        cardsAnimated.setValue(1);
        buttonAnimated.setValue(1);
        setAnimationsReady(true);
      }
    }, 2000);

    return () => clearTimeout(fallbackTimer);

    // Continuous pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const handleModeSelection = (mode) => {
    setSelectedMode(mode);

    // Animate selection
    Animated.spring(cardsAnimated, {
      toValue: 1.02,
      useNativeDriver: true,
    }).start(() => {
      Animated.spring(cardsAnimated, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleContinue = async () => {
    if (!selectedMode) return;

    setIsLoading(true);
    console.log("🔄 Updating user mode to:", selectedMode);

    try {
      // Update user profile with selected mode
      const updateResult = await updateProfile({ app_mode: selectedMode });
      console.log("✅ Profile update result:", updateResult);

      // Refresh the AuthContext profile to sync both contexts
      await refreshUserProfile();
      console.log("✅ Auth profile refreshed");

      // Call the onModeSelected callback
      if (onModeSelected) {
        onModeSelected(selectedMode);
      }

      // Navigate based on mode - navigation will be handled by App.js router
      if (selectedMode === "pro") {
        // For pro mode, we still need to go through ProModeSetup
        // The app will handle this automatically after profile update
      } else {
        // For normal mode, the app will automatically navigate to main app
        console.log("Mode updated to normal, app will navigate automatically");
      }
    } catch (error) {
      console.error("Error updating mode:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const ModeCard = ({
    mode,
    title,
    subtitle,
    description,
    icon,
    gradient,
    features,
    recommended,
  }) => {
    console.log(`🎨 Rendering ModeCard: ${mode} (${title})`);

    const isSelected = selectedMode === mode;
    const cardScale = useRef(new Animated.Value(1)).current;

    const handlePress = () => {
      handleModeSelection(mode);

      // Animate card press
      Animated.sequence([
        Animated.timing(cardScale, {
          toValue: 0.98,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(cardScale, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    };

    // Simple fallback rendering if animations are causing issues
    const cardStyle = animationsReady
      ? [
          styles.modeCard,
          {
            transform: [
              { scale: cardScale },
              {
                translateY: cardsAnimated.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0],
                }),
              },
            ],
            opacity: cardsAnimated,
          },
        ]
      : [styles.modeCard, { opacity: 1 }]; // Fallback with full opacity

    return (
      <Animated.View style={cardStyle}>
        <TouchableOpacity
          onPress={handlePress}
          style={styles.modeCardTouchable}
          activeOpacity={0.9}
        >
          <BlurView
            intensity={isSelected ? 40 : 20}
            style={styles.modeCardBlur}
          >
            <LinearGradient
              colors={
                isSelected
                  ? [...gradient, "rgba(96, 165, 250, 0.3)"]
                  : ["rgba(255,255,255,0.1)", "rgba(255,255,255,0.05)"]
              }
              style={[
                styles.modeCardGradient,
                isSelected && styles.selectedCard,
              ]}
            >
              {recommended && (
                <View style={styles.recommendedBadge}>
                  <Text style={styles.recommendedText}>Recommended</Text>
                </View>
              )}

              {isSelected && (
                <View style={styles.selectedIndicator}>
                  <Feather name="check-circle" size={24} color="#60A5FA" />
                </View>
              )}

              <View style={styles.modeCardHeader}>
                <Animated.View
                  style={[
                    styles.modeCardIcon,
                    { transform: [{ scale: pulseAnim }] },
                  ]}
                >
                  <LinearGradient colors={gradient} style={styles.iconGradient}>
                    <MaterialCommunityIcons
                      name={icon}
                      size={40}
                      color="#fff"
                    />
                  </LinearGradient>
                </Animated.View>

                <View style={styles.modeCardTitleContainer}>
                  <Text style={styles.modeCardTitle}>{title}</Text>
                  <Text style={styles.modeCardSubtitle}>{subtitle}</Text>
                </View>
              </View>

              <Text style={styles.modeCardDescription}>{description}</Text>

              <View style={styles.featuresContainer}>
                {features.map((feature, index) => (
                  <View key={index} style={styles.featureRow}>
                    <Feather name="check" size={16} color="#4ADE80" />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>
            </LinearGradient>
          </BlurView>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <ScreenWrapper>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <Animated.View
          style={[
            styles.header,
            {
              opacity: headerAnimated,
              transform: [
                {
                  translateY: headerAnimated.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-50, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.headerTitle}>Choose Your Experience</Text>
          <Text style={styles.headerSubtitle}>
            Select how you want to manage your finances
          </Text>
        </Animated.View>

        {/* Mode Cards */}
        <View style={styles.modesContainer}>
          <ModeCard
            mode="normal"
            title="Normal Mode"
            subtitle="Simple & Quick"
            description="Perfect for everyday expense tracking with AI-powered categorization and insights."
            icon="clipboard-text"
            gradient={["#4ECDC4", "#44A08D"]}
            features={[
              "Quick transaction logging",
              "AI-powered categorization",
              "Spending insights & reports",
              "Simple dashboard view",
            ]}
          />

          <ModeCard
            mode="pro"
            title="Pro Mode"
            subtitle="Advanced Financial Management"
            description="Complete budgeting system with category allocation, savings goals, and automatic fund transfers."
            icon="chart-line"
            gradient={["#667eea", "#764ba2"]}
            features={[
              "Monthly budget planning",
              "Category-wise allocation",
              "Unallocated funds buffer",
              "Savings goal tracking",
              "Automatic fund transfers",
              "Overspend management",
            ]}
            recommended={true}
          />
        </View>

        {/* Continue Button */}
        <Animated.View
          style={[
            styles.buttonContainer,
            {
              opacity: buttonAnimated,
              transform: [
                {
                  translateY: buttonAnimated.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.continueButton, { opacity: selectedMode ? 1 : 0.5 }]}
            onPress={handleContinue}
            disabled={!selectedMode || isLoading}
          >
            <LinearGradient
              colors={
                selectedMode ? ["#60A5FA", "#3B82F6"] : ["#374151", "#4B5563"]
              }
              style={styles.continueButtonGradient}
            >
              {isLoading ? (
                <Text style={styles.continueButtonText}>Setting up...</Text>
              ) : (
                <>
                  <Text style={styles.continueButtonText}>Continue</Text>
                  <Feather name="arrow-right" size={20} color="#fff" />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 80 : 60,
    paddingBottom: 30,
    alignItems: "center",
    marginTop: Platform.OS === "android" ? 20 : 0,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 8,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  headerSubtitle: {
    fontSize: 18,
    color: "#8899A6",
    textAlign: "center",
    fontWeight: "500",
  },
  modesContainer: {
    paddingHorizontal: 20,
    gap: 20,
  },
  modeCard: {
    borderRadius: 20,
    overflow: "hidden",
  },
  modeCardTouchable: {
    borderRadius: 20,
  },
  modeCardBlur: {
    borderRadius: 20,
    overflow: "hidden",
  },
  modeCardGradient: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    position: "relative",
  },
  selectedCard: {
    borderColor: "#60A5FA",
    borderWidth: 2,
    shadowColor: "#60A5FA",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  recommendedBadge: {
    position: "absolute",
    top: 15,
    right: 15,
    backgroundColor: "#FF6B6B",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  recommendedText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  selectedIndicator: {
    position: "absolute",
    top: 15,
    left: 15,
  },
  modeCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  modeCardIcon: {
    marginRight: 15,
    borderRadius: 30,
    overflow: "hidden",
  },
  iconGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  modeCardTitleContainer: {
    flex: 1,
  },
  modeCardTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 4,
  },
  modeCardSubtitle: {
    fontSize: 16,
    color: "#60A5FA",
    fontWeight: "600",
  },
  modeCardDescription: {
    fontSize: 16,
    color: "#ccc",
    lineHeight: 24,
    marginBottom: 15,
  },
  featuresContainer: {
    gap: 8,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  featureText: {
    fontSize: 14,
    color: "#fff",
    fontWeight: "500",
  },
  buttonContainer: {
    paddingHorizontal: 20,
    paddingTop: 30,
  },
  continueButton: {
    borderRadius: 16,
    overflow: "hidden",
  },
  continueButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 10,
  },
  continueButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default ModeSelectionScreen;
