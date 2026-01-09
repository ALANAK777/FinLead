import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Image,
  ActivityIndicator,
  Platform,
  Switch,
  Modal,
} from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useAuth } from "../../contexts/AuthContext";
import { useProfile } from "../../contexts/ProfileContext";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import { useModeSwitch } from "../../hooks/useModeSwitch";
import { autoModeSwitchService } from "../../services/autoModeSwitchService";
import { COLORS } from "../../constants/colors";

// Reusable Settings Item Component
const SettingsItem = ({
  icon,
  title,
  subtitle,
  onPress,
  type = "link", // link, switch, button, danger
  value,
  onValueChange,
  color = COLORS.text_primary,
  iconColor = COLORS.primary,
  showChevron = true,
}) => {
  return (
    <TouchableOpacity
      style={styles.settingsItem}
      onPress={type === "switch" ? () => onValueChange(!value) : onPress}
      disabled={type === "switch"}
      activeOpacity={type === "switch" ? 1 : 0.7}
    >
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: `${iconColor}15` }, // 15% opacity
        ]}
      >
        <Feather name={icon} size={20} color={iconColor} />
      </View>
      <View style={styles.itemContent}>
        <Text style={[styles.itemTitle, { color }]}>{title}</Text>
        {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
      </View>
      {type === "switch" ? (
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: "#334155", true: COLORS.primary }}
          thumbColor={Platform.OS === "ios" ? "#fff" : "#f4f3f4"}
        />
      ) : (
        showChevron && (
          <Feather
            name="chevron-right"
            size={20}
            color={COLORS.text_tertiary}
          />
        )
      )}
    </TouchableOpacity>
  );
};

// Section Header Component
const SectionHeader = ({ title }) => (
  <Text style={styles.sectionHeader}>{title}</Text>
);

// Privacy Policy Modal Component
const PrivacyPolicyModal = ({ visible, onClose }) => (
  <Modal
    visible={visible}
    animationType="slide"
    transparent={true}
    onRequestClose={onClose}
  >
    <View style={styles.modalOverlay}>
      <View style={styles.privacyModalContent}>
        <View style={styles.privacyModalHeader}>
          <Text style={styles.privacyModalTitle}>Privacy Policy</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeModalButton}>
            <Feather name="x" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        
        <ScrollView 
          style={styles.privacyScrollView}
          showsVerticalScrollIndicator={true}
        >
          <Text style={styles.privacyLastUpdated}>Last Updated: December 2024</Text>
          
          <Text style={styles.privacySectionTitle}>1. Introduction</Text>
          <Text style={styles.privacyText}>
            Welcome to Finmate! We are committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, and safeguard your information when you use our mobile application.
          </Text>
          
          <Text style={styles.privacySectionTitle}>2. Information We Collect</Text>
          <Text style={styles.privacyText}>
            We collect information that you provide directly to us, including:{"\n"}
            • Account information (email, name, profile picture){"\n"}
            • Financial transaction data (amounts, descriptions, categories){"\n"}
            • Budget and savings goals{"\n"}
            • Voice recordings for transaction input (processed locally){"\n"}
            • Receipt images for scanning (processed via secure API)
          </Text>
          
          <Text style={styles.privacySectionTitle}>3. How We Use Your Information</Text>
          <Text style={styles.privacyText}>
            We use your information to:{"\n"}
            • Provide and maintain our services{"\n"}
            • Process and categorize your transactions{"\n"}
            • Generate financial insights and reports{"\n"}
            • Send important notifications about your budgets{"\n"}
            • Improve our app and user experience
          </Text>
          
          <Text style={styles.privacySectionTitle}>4. Data Storage & Security</Text>
          <Text style={styles.privacyText}>
            Your data is stored securely using Supabase, a trusted backend service. We implement industry-standard security measures including:{"\n"}
            • Encrypted data transmission (HTTPS/TLS){"\n"}
            • Secure authentication{"\n"}
            • Row-level security for database access{"\n"}
            • Regular security audits
          </Text>
          
          <Text style={styles.privacySectionTitle}>5. Third-Party Services</Text>
          <Text style={styles.privacyText}>
            We use the following third-party services:{"\n"}
            • Google Gemini AI for transaction parsing and insights{"\n"}
            • Supabase for data storage and authentication{"\n"}
            These services have their own privacy policies and data handling practices.
          </Text>
          
          <Text style={styles.privacySectionTitle}>6. Your Rights</Text>
          <Text style={styles.privacyText}>
            You have the right to:{"\n"}
            • Access your personal data{"\n"}
            • Export your transaction data{"\n"}
            • Delete your account and all associated data{"\n"}
            • Opt-out of non-essential communications
          </Text>
          
          <Text style={styles.privacySectionTitle}>7. Data Retention</Text>
          <Text style={styles.privacyText}>
            We retain your data for as long as your account is active. When you delete your account, all your data is permanently removed from our systems within 30 days.
          </Text>
          
          <Text style={styles.privacySectionTitle}>8. Contact Us</Text>
          <Text style={styles.privacyText}>
            If you have any questions about this Privacy Policy, please contact us through the app's support channels.
          </Text>
          
          <View style={{ height: 40 }} />
        </ScrollView>
        
        <TouchableOpacity style={styles.privacyCloseButton} onPress={onClose}>
          <Text style={styles.privacyCloseButtonText}>Close</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const SettingsScreen = ({ navigation }) => {
  const { signOut, user, deleteAccount } = useAuth();
  const { profile, updateProfile } = useProfile();
  const { isTestingMode, scheduleImmediateSwitch, getModeSwitchStatus } =
    useModeSwitch();
  const [uploadingImage, setUploadingImage] = useState(false);
  const [testingSwitch, setTestingSwitch] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);

  // Store image as base64 in database
  const storeImageAsBase64 = async (imageUri) => {
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();

      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = reader.result;
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      throw new Error(`Failed to convert image to base64: ${error.message}`);
    }
  };

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Yes", onPress: () => signOut(), style: "destructive" },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "⚠️ This action cannot be undone!\n\nThis will permanently delete:\n• All your transactions\n• All budgets and goals\n• Your profile and settings\n• Everything associated with your account",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Account",
          onPress: () => confirmDeleteAccount(),
          style: "destructive",
        },
      ]
    );
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      "Final Confirmation",
      "Are you absolutely sure? This will delete your account permanently and you'll be redirected to sign up.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, Delete Everything",
          onPress: async () => {
            setDeletingAccount(true);
            try {
              const deletePromise = deleteAccount();
              const timeoutPromise = new Promise((_, reject) =>
                setTimeout(
                  () => reject(new Error("Delete operation timed out")),
                  30000
                )
              );

              await Promise.race([deletePromise, timeoutPromise]);
            } catch (error) {
              console.error("Delete account error:", error);
              Alert.alert(
                "Error",
                error.message.includes("timed out")
                  ? "Delete operation is taking longer than expected. Please try again."
                  : "Failed to delete account. Please try again."
              );
            } finally {
              setDeletingAccount(false);
            }
          },
          style: "destructive",
        },
      ]
    );
  };

  const handleModeChange = () => {
    navigation.navigate("ModeSwitch");
  };

  const uploadImageToSupabase = async (imageUri) => {
    try {
      const base64Image = await storeImageAsBase64(imageUri);
      return base64Image;
    } catch (error) {
      console.error("Error converting image to base64:", error);
      throw error;
    }
  };

  const handleImagePick = async (useCamera = false) => {
    try {
      const permission = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Please grant permission to access the camera/gallery.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Settings",
              onPress: () => ImagePicker.openSettingsAsync(),
            },
          ]
        );
        return;
      }

      const result = useCamera
        ? await ImagePicker.launchCameraAsync({
            quality: 0.7,
            allowsEditing: true,
            aspect: [1, 1],
          })
        : await ImagePicker.launchImageLibraryAsync({
            quality: 0.7,
            allowsEditing: true,
            aspect: [1, 1],
          });

      if (!result.canceled && result.assets && result.assets[0]) {
        setUploadingImage(true);

        try {
          const avatarUrl = await uploadImageToSupabase(result.assets[0].uri);
          const success = await updateProfile({ avatar_url: avatarUrl });

          if (success) {
            Alert.alert("Success", "Profile image updated successfully!");
          } else {
            Alert.alert(
              "Error",
              "Failed to update profile image. Please try again."
            );
          }
        } catch (error) {
          console.error("Error updating profile image:", error);
          Alert.alert(
            "Upload Error",
            "Failed to upload image. Please try again."
          );
        } finally {
          setUploadingImage(false);
        }
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image. Please try again.");
      setUploadingImage(false);
    }
  };

  const handleProfileImagePress = () => {
    Alert.alert(
      "Update Profile Image",
      "Choose an option to update your profile image",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Take Photo", onPress: () => handleImagePick(true) },
        { text: "Choose from Gallery", onPress: () => handleImagePick(false) },
        ...(profile?.avatar_url
          ? [
              {
                text: "Remove Image",
                onPress: () => handleRemoveImage(),
                style: "destructive",
              },
            ]
          : []),
      ]
    );
  };

  const handleRemoveImage = async () => {
    Alert.alert(
      "Remove Profile Image",
      "Are you sure you want to remove your profile image?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          onPress: async () => {
            setUploadingImage(true);
            try {
              const success = await updateProfile({ avatar_url: null });
              if (success) {
                Alert.alert("Success", "Profile image removed successfully!");
              } else {
                Alert.alert(
                  "Error",
                  "Failed to remove profile image. Please try again."
                );
              }
            } catch (error) {
              console.error("Error removing profile image:", error);
              Alert.alert("Error", "Failed to remove image. Please try again.");
            } finally {
              setUploadingImage(false);
            }
          },
          style: "destructive",
        },
      ]
    );
  };

  const getModeName = (mode) => {
    switch (mode) {
      case "normal":
        return "Normal Mode";
      case "pro":
        return "Pro Mode";
      default:
        return "Normal Mode";
    }
  };

  const getModeDescription = (mode) => {
    switch (mode) {
      case "normal":
        return "Simple expense tracking";
      case "pro":
        return "Advanced budgeting & savings";
      default:
        return "Simple expense tracking";
    }
  };

  // Testing functions
  const handleTestModeSwitch = async (targetMode) => {
    if (!isTestingMode()) {
      Alert.alert("Testing Disabled", "Testing mode is not enabled.");
      return;
    }

    setTestingSwitch(true);
    try {
      const success = await scheduleImmediateSwitch(targetMode);
      if (success) {
        Alert.alert(
          "Test Scheduled",
          `Mode switch to ${targetMode} scheduled for 30 seconds from now. Check back in a minute!`,
          [
            { text: "OK" },
            {
              text: "Check Now",
              onPress: () => checkModeSwitch(),
            },
          ]
        );
      } else {
        Alert.alert("Test Failed", "Failed to schedule test mode switch.");
      }
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setTestingSwitch(false);
    }
  };

  const checkModeSwitch = async () => {
    try {
      const switched = await autoModeSwitchService.checkUserModeSwitch(user.id);
      if (switched) {
        Alert.alert("Success!", "Mode switch completed successfully!");
      } else {
        Alert.alert(
          "No Switch",
          "No pending mode switch found or not yet time."
        );
      }
    } catch (error) {
      Alert.alert("Error", "Failed to check mode switch: " + error.message);
    }
  };

  const showModeStatus = () => {
    const status = getModeSwitchStatus();
    const message = status.hasPendingSwitch
      ? `Pending switch to ${status.pendingMode} on ${status.switchDate}`
      : "No pending mode switches";

    Alert.alert("Mode Switch Status", message);
  };

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Feather name="arrow-left" size={24} color={COLORS.text_primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <LinearGradient
            colors={["rgba(59, 130, 246, 0.1)", "rgba(37, 99, 235, 0.05)"]}
            style={styles.profileGradient}
          >
            <TouchableOpacity
              style={styles.avatarContainer}
              onPress={handleProfileImagePress}
              disabled={uploadingImage}
            >
              {uploadingImage ? (
                <View style={styles.avatar}>
                  <ActivityIndicator size="large" color="#fff" />
                </View>
              ) : profile?.avatar_url ? (
                <Image
                  source={{ uri: profile.avatar_url }}
                  style={styles.avatarImage}
                />
              ) : (
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {profile?.full_name?.charAt(0) || "U"}
                  </Text>
                </View>
              )}
              <View style={styles.editBadge}>
                <Feather name="camera" size={12} color="#fff" />
              </View>
            </TouchableOpacity>

            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{profile?.full_name}</Text>
              <Text style={styles.profileEmail}>
                {user?.email || user?.phone}
              </Text>
              <View style={styles.accountBadge}>
                <Text style={styles.accountBadgeText}>Free Account</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* App Mode Section */}
        <SectionHeader title="App Experience" />
        <TouchableOpacity
          style={styles.modeCard}
          onPress={handleModeChange}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={
              profile?.app_mode === "pro"
                ? ["#3B82F6", "#2563EB"]
                : ["#1E293B", "#0F172A"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.modeCardGradient}
          >
            <View style={styles.modeCardContent}>
              <View style={styles.modeIconBubble}>
                <Feather
                  name={
                    profile?.app_mode === "pro" ? "trending-up" : "activity"
                  }
                  size={24}
                  color={profile?.app_mode === "pro" ? "#2563EB" : "#fff"}
                />
              </View>
              <View style={styles.modeCardText}>
                <Text style={styles.modeCardTitle}>
                  {getModeName(profile?.app_mode)}
                </Text>
                <Text style={styles.modeCardSubtitle}>
                  {getModeDescription(profile?.app_mode)}
                </Text>
              </View>
              <Feather
                name="chevron-right"
                size={24}
                color="rgba(255,255,255,0.5)"
              />
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Customization Section */}
        <SectionHeader title="Customization" />
        <View style={styles.settingsGroup}>
          <SettingsItem
            icon="grid"
            title="Manage Categories"
            subtitle="Customize your expense categories"
            onPress={() => navigation.navigate("ManageCategories")}
            iconColor="#8B5CF6"
          />
          <SettingsItem
            icon="bell"
            title="Notifications"
            subtitle="Manage alerts and reminders"
            onPress={() => navigation.navigate("Notifications")}
            iconColor="#F59E0B"
          />
        </View>

        {/* Data Section */}
        <SectionHeader title="Data & Privacy" />
        <View style={styles.settingsGroup}>
          <SettingsItem
            icon="download"
            title="Export Data"
            subtitle="Download your transaction history"
            onPress={() => navigation.navigate("ExportData")}
            iconColor="#10B981"
          />
          <SettingsItem
            icon="lock"
            title="Privacy Policy"
            subtitle="How we handle your data"
            onPress={() => setShowPrivacyPolicy(true)}
            iconColor="#64748B"
          />
        </View>
        
        {/* Privacy Policy Modal */}
        <PrivacyPolicyModal
          visible={showPrivacyPolicy}
          onClose={() => setShowPrivacyPolicy(false)}
        />

        {/* Testing Section (Conditional) */}
        {isTestingMode() && (
          <>
            <SectionHeader title="Developer Options" />
            <View style={styles.settingsGroup}>
              <SettingsItem
                icon="clock"
                title={`Test Switch to ${
                  profile?.app_mode === "normal" ? "Pro" : "Normal"
                }`}
                subtitle={testingSwitch ? "Scheduling..." : "Triggers in 30s"}
                onPress={() =>
                  handleTestModeSwitch(
                    profile?.app_mode === "normal" ? "pro" : "normal"
                  )
                }
                iconColor="#EC4899"
              />
              <SettingsItem
                icon="refresh-cw"
                title="Check Pending Switches"
                onPress={checkModeSwitch}
                iconColor="#EC4899"
              />
              <SettingsItem
                icon="info"
                title="Show Mode Status"
                onPress={showModeStatus}
                iconColor="#EC4899"
              />
            </View>
          </>
        )}

        {/* Account Actions */}
        <SectionHeader title="Account" />
        <View style={styles.settingsGroup}>
          <SettingsItem
            icon="log-out"
            title="Sign Out"
            onPress={handleSignOut}
            iconColor="#EF4444"
            color="#EF4444"
            showChevron={false}
          />
        </View>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDeleteAccount}
          disabled={deletingAccount}
        >
          {deletingAccount ? (
            <ActivityIndicator size="small" color="#EF4444" />
          ) : (
            <>
              <Feather name="trash-2" size={18} color="#EF4444" />
              <Text style={styles.deleteButtonText}>Delete Account</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.versionText}>Version 1.0.0 • Finmate</Text>
        <View style={{ height: 40 }} />
      </ScrollView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingBottom: 20,
  },
  headerTitle: {
    color: COLORS.text_primary,
    fontSize: 20,
    fontWeight: "bold",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  profileCard: {
    marginBottom: 24,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  profileGradient: {
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  avatarContainer: {
    position: "relative",
    marginRight: 16,
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.1)",
  },
  avatarImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.1)",
  },
  avatarText: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "bold",
  },
  editBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.dark_bg,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 4,
  },
  profileEmail: {
    color: COLORS.text_secondary,
    fontSize: 14,
    marginBottom: 8,
  },
  accountBadge: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  accountBadgeText: {
    color: COLORS.text_secondary,
    fontSize: 12,
    fontWeight: "600",
  },
  sectionHeader: {
    color: COLORS.text_secondary,
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 12,
    marginLeft: 4,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  modeCard: {
    marginBottom: 24,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  modeCardGradient: {
    padding: 20,
  },
  modeCardContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  modeIconBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  modeCardText: {
    flex: 1,
  },
  modeCardTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  modeCardSubtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
  },
  settingsGroup: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 20,
    marginBottom: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  settingsItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  itemContent: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 2,
  },
  itemSubtitle: {
    color: COLORS.text_secondary,
    fontSize: 13,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    marginBottom: 20,
    opacity: 0.8,
  },
  deleteButtonText: {
    color: "#EF4444",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 8,
  },
  versionText: {
    textAlign: "center",
    color: COLORS.text_tertiary,
    fontSize: 12,
    marginBottom: 20,
  },
  // Privacy Policy Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  privacyModalContent: {
    backgroundColor: COLORS.dark_bg || "#0F172A",
    borderRadius: 20,
    width: "92%",
    maxHeight: "85%",
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  privacyModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  privacyModalTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
  },
  closeModalButton: {
    padding: 5,
  },
  privacyScrollView: {
    maxHeight: "80%",
  },
  privacyLastUpdated: {
    color: COLORS.text_secondary || "#8899A6",
    fontSize: 13,
    marginBottom: 20,
    fontStyle: "italic",
  },
  privacySectionTitle: {
    color: COLORS.primary || "#3B82F6",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 15,
    marginBottom: 8,
  },
  privacyText: {
    color: COLORS.text_secondary || "#CBD5E1",
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 10,
  },
  privacyCloseButton: {
    backgroundColor: COLORS.primary || "#3B82F6",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 15,
  },
  privacyCloseButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default SettingsScreen;
