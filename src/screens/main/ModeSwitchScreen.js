import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  ScrollView,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import { useProfile } from "../../contexts/ProfileContext";
import { useModeSwitch } from "../../hooks/useModeSwitch";
import moment from "moment";

const ModeSwitchScreen = ({ navigation }) => {
  const { profile } = useProfile();
  const {
    isScheduling,
    scheduleModeSwitch,
    cancelScheduledSwitch,
    switchModeImmediately,
    getModeSwitchStatus,
    validateModeSwitch,
    getModeName,
    getModeDescription,
    checkDataConsistency,
  } = useModeSwitch();

  const [selectedMode, setSelectedMode] = useState(null);

  // Animation refs
  const headerAnimated = useRef(new Animated.Value(0)).current;
  const cardsAnimated = useRef(new Animated.Value(0)).current;
  const statusAnimated = useRef(new Animated.Value(0)).current;

  const modeSwitchStatus = getModeSwitchStatus();

  useEffect(() => {
    // Check and fix data consistency when screen loads
    const initializeScreen = async () => {
      const wasFixed = await checkDataConsistency();
      if (wasFixed) {
        console.log("🔧 Data inconsistency was detected and fixed");
      }
    };

    initializeScreen();

    // Start entrance animations
    Animated.stagger(200, [
      Animated.timing(headerAnimated, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(statusAnimated, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardsAnimated, {
        toValue: 1,
        duration: 1000,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [checkDataConsistency]);

  const handleModeSwitch = async (targetMode) => {
    const validation = validateModeSwitch(targetMode);

    if (!validation.isValid) {
      Alert.alert("Cannot Switch Mode", validation.reason);
      return;
    }

    const modeName = getModeName(targetMode);

    if (modeSwitchStatus.canSwitchNow) {
      // Can switch immediately
      Alert.alert("Switch Mode Now", `Switch to ${modeName} immediately?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Switch Now",
          onPress: async () => {
            const success = await switchModeImmediately(targetMode);
            if (success) {
              Alert.alert(
                "Mode Switched",
                `Successfully switched to ${modeName}!`
              );
              navigation.goBack();
            } else {
              Alert.alert("Error", "Failed to switch mode. Please try again.");
            }
          },
        },
      ]);
    } else {
      // Need to schedule for next month
      const nextDate = moment(modeSwitchStatus.nextAvailableDate).format(
        "MMMM D, YYYY"
      );

      Alert.alert(
        "Schedule Mode Switch",
        `You can only switch modes at the beginning of each month.\n\nSchedule switch to ${modeName} for ${nextDate}?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Schedule",
            onPress: async () => {
              const success = await scheduleModeSwitch(targetMode);
              if (success) {
                Alert.alert(
                  "Mode Switch Scheduled",
                  `Your app will automatically switch to ${modeName} on ${nextDate}.`
                );
              } else {
                Alert.alert(
                  "Error",
                  "Failed to schedule mode switch. Please try again."
                );
              }
            },
          },
        ]
      );
    }
  };

  const handleCancelScheduledSwitch = () => {
    Alert.alert(
      "Cancel Scheduled Switch",
      `Cancel your scheduled switch to ${getModeName(
        modeSwitchStatus.pendingMode
      )}?`,
      [
        { text: "Keep Schedule", style: "cancel" },
        {
          text: "Cancel Switch",
          style: "destructive",
          onPress: async () => {
            const success = await cancelScheduledSwitch();
            if (success) {
              Alert.alert(
                "Schedule Cancelled",
                "Your mode switch has been cancelled."
              );
            } else {
              Alert.alert(
                "Error",
                "Failed to cancel scheduled switch. Please try again."
              );
            }
          },
        },
      ]
    );
  };

  const ModeCard = ({
    mode,
    title,
    subtitle,
    description,
    icon,
    gradient,
    features,
    isCurrentMode = false,
    isPendingMode = false,
  }) => {
    const cardScale = useRef(new Animated.Value(1)).current;

    const handlePress = () => {
      if (isCurrentMode) return; // Can't switch to current mode

      handleModeSwitch(mode);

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

    return (
      <Animated.View
        style={[
          styles.modeCard,
          {
            transform: [{ scale: cardScale }],
            opacity: cardsAnimated,
            translateY: cardsAnimated.interpolate({
              inputRange: [0, 1],
              outputRange: [30, 0],
            }),
          },
        ]}
      >
        <TouchableOpacity
          onPress={handlePress}
          style={styles.modeCardTouchable}
          activeOpacity={isCurrentMode ? 1 : 0.9}
          disabled={isCurrentMode}
        >
          <BlurView
            intensity={isCurrentMode ? 40 : 20}
            style={styles.modeCardBlur}
          >
            <LinearGradient
              colors={
                isCurrentMode
                  ? [
                      "rgba(74, 222, 128, 0.3)",
                      "rgba(34, 197, 94, 0.2)",
                      "rgba(74, 222, 128, 0.1)",
                    ]
                  : isPendingMode
                  ? [
                      "rgba(251, 191, 36, 0.3)",
                      "rgba(245, 158, 11, 0.2)",
                      "rgba(251, 191, 36, 0.1)",
                    ]
                  : ["rgba(255,255,255,0.1)", "rgba(255,255,255,0.05)"]
              }
              style={[
                styles.modeCardGradient,
                isCurrentMode && styles.currentModeCard,
                isPendingMode && styles.pendingModeCard,
              ]}
            >
              {isCurrentMode && (
                <View style={styles.currentBadge}>
                  <MaterialCommunityIcons
                    name="check-circle"
                    size={16}
                    color="#4ADE80"
                  />
                  <Text style={styles.currentBadgeText}>Current</Text>
                </View>
              )}

              {isPendingMode && (
                <View style={styles.pendingBadge}>
                  <MaterialCommunityIcons
                    name="clock"
                    size={16}
                    color="#F59E0B"
                  />
                  <Text style={styles.pendingBadgeText}>Scheduled</Text>
                </View>
              )}

              <View style={styles.modeCardHeader}>
                <Animated.View style={styles.modeCardIcon}>
                  <LinearGradient colors={gradient} style={styles.iconGradient}>
                    <MaterialCommunityIcons
                      name={icon}
                      size={32}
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
                    <Feather name="check" size={14} color="#4ADE80" />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>

              {!isCurrentMode && (
                <View style={styles.switchButtonContainer}>
                  <Text style={styles.switchButtonText}>
                    {modeSwitchStatus.canSwitchNow
                      ? "Switch Now"
                      : "Schedule Switch"}
                  </Text>
                </View>
              )}
            </LinearGradient>
          </BlurView>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <ScreenWrapper>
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
                  outputRange: [-30, 0],
                }),
              },
            ],
          },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>App Mode</Text>
          <Text style={styles.headerSubtitle}>
            Choose how you want to manage your finances
          </Text>
        </View>
      </Animated.View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Current Status */}
        <Animated.View
          style={[
            styles.statusSection,
            {
              opacity: statusAnimated,
              transform: [
                {
                  translateY: statusAnimated.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <BlurView intensity={30} style={styles.statusBlur}>
            <LinearGradient
              colors={["rgba(96, 165, 250, 0.2)", "rgba(59, 130, 246, 0.1)"]}
              style={styles.statusGradient}
            >
              <View style={styles.statusHeader}>
                <MaterialCommunityIcons
                  name="information"
                  size={24}
                  color="#60A5FA"
                />
                <Text style={styles.statusTitle}>Current Status</Text>
              </View>

              <Text style={styles.statusText}>
                You're currently using{" "}
                <Text style={styles.statusHighlight}>
                  {getModeName(modeSwitchStatus.currentMode)}
                </Text>
              </Text>

              {modeSwitchStatus.hasPendingSwitch && (
                <View style={styles.pendingInfo}>
                  <Text style={styles.pendingText}>
                    Scheduled to switch to{" "}
                    <Text style={styles.pendingHighlight}>
                      {getModeName(modeSwitchStatus.pendingMode)}
                    </Text>{" "}
                    on{" "}
                    {moment(modeSwitchStatus.switchDate).format("MMMM D, YYYY")}
                  </Text>

                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={handleCancelScheduledSwitch}
                  >
                    <Text style={styles.cancelButtonText}>Cancel Schedule</Text>
                  </TouchableOpacity>
                </View>
              )}

              {!modeSwitchStatus.canSwitchNow &&
                !modeSwitchStatus.hasPendingSwitch && (
                  <Text style={styles.switchInfoText}>
                    Mode changes take effect on the 1st of each month
                  </Text>
                )}
            </LinearGradient>
          </BlurView>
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
            ]}
            isCurrentMode={modeSwitchStatus.currentMode === "normal"}
            isPendingMode={modeSwitchStatus.pendingMode === "normal"}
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
            isCurrentMode={modeSwitchStatus.currentMode === "pro"}
            isPendingMode={modeSwitchStatus.pendingMode === "pro"}
          />
        </View>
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
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#8899A6",
    marginTop: 4,
  },
  statusSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  statusBlur: {
    borderRadius: 16,
    overflow: "hidden",
  },
  statusGradient: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.3)",
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 10,
  },
  statusText: {
    fontSize: 16,
    color: "#ccc",
    lineHeight: 24,
    marginBottom: 15,
  },
  statusHighlight: {
    color: "#60A5FA",
    fontWeight: "600",
  },
  pendingInfo: {
    backgroundColor: "rgba(251, 191, 36, 0.1)",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.3)",
  },
  pendingText: {
    fontSize: 14,
    color: "#ccc",
    marginBottom: 10,
  },
  pendingHighlight: {
    color: "#FBBF24",
    fontWeight: "600",
  },
  cancelButton: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(239, 68, 68, 0.2)",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  cancelButtonText: {
    color: "#EF4444",
    fontSize: 14,
    fontWeight: "600",
  },
  switchInfoText: {
    fontSize: 14,
    color: "#8899A6",
    fontStyle: "italic",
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
  currentModeCard: {
    borderColor: "#4ADE80",
    borderWidth: 2,
  },
  pendingModeCard: {
    borderColor: "#FBBF24",
    borderWidth: 2,
  },
  currentBadge: {
    position: "absolute",
    top: 15,
    right: 15,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(74, 222, 128, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(74, 222, 128, 0.3)",
  },
  currentBadgeText: {
    color: "#4ADE80",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 4,
  },
  pendingBadge: {
    position: "absolute",
    top: 15,
    right: 15,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(251, 191, 36, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.3)",
  },
  pendingBadgeText: {
    color: "#FBBF24",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 4,
  },
  modeCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  modeCardIcon: {
    marginRight: 15,
    borderRadius: 25,
    overflow: "hidden",
  },
  iconGradient: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
  modeCardTitleContainer: {
    flex: 1,
  },
  modeCardTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 4,
  },
  modeCardSubtitle: {
    fontSize: 14,
    color: "#60A5FA",
    fontWeight: "600",
  },
  modeCardDescription: {
    fontSize: 14,
    color: "#ccc",
    lineHeight: 20,
    marginBottom: 15,
  },
  featuresContainer: {
    gap: 6,
    marginBottom: 15,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  featureText: {
    fontSize: 13,
    color: "#fff",
    fontWeight: "500",
  },
  switchButtonContainer: {
    alignItems: "center",
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  switchButtonText: {
    color: "#60A5FA",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default ModeSwitchScreen;
