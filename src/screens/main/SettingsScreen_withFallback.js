import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ScrollView,
  Image,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../contexts/AuthContext";
import { useProfile } from "../../contexts/ProfileContext";
import { supabase } from "../../config/supabase";

const SettingsScreen = ({ navigation }) => {
  const { signOut, user, resetApp } = useAuth();
  const { profile, updateProfile } = useProfile();
  const [uploadingImage, setUploadingImage] = useState(false);

  // Fallback method: Store as base64 if Supabase Storage fails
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

  const uploadImageToSupabase = async (imageUri) => {
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();

      // Create a unique filename
      const fileExt = imageUri.split(".").pop();
      const fileName = `${user.id}/avatar-${Date.now()}.${fileExt}`;

      // First, check if the bucket exists and create it if needed
      try {
        const { data: buckets, error: listError } =
          await supabase.storage.listBuckets();

        if (listError) {
          console.log("Error listing buckets:", listError.message);
          throw new Error("Storage service unavailable");
        }

        const avatarsBucket = buckets?.find(
          (bucket) => bucket.id === "avatars"
        );

        if (!avatarsBucket) {
          console.log("Creating avatars bucket...");
          const { data: newBucket, error: createError } =
            await supabase.storage.createBucket("avatars", {
              public: true,
              allowedMimeTypes: [
                "image/png",
                "image/jpeg",
                "image/jpg",
                "image/webp",
              ],
              fileSizeLimit: 5242880, // 5MB
            });

          if (createError) {
            console.log("Bucket creation failed:", createError.message);
            throw new Error(
              `Storage bucket not available. Please check the setup guide.`
            );
          }
          console.log("Avatars bucket created successfully");
        }
      } catch (bucketError) {
        console.log("Bucket setup error:", bucketError.message);
        throw bucketError;
      }

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from("avatars")
        .upload(fileName, blob, {
          contentType: `image/${fileExt}`,
          upsert: true,
        });

      if (error) {
        console.error("Upload error details:", error);
        throw new Error(`Upload failed: ${error.message}`);
      }

      // Get the public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(fileName);

      return publicUrl;
    } catch (error) {
      console.error("Error uploading image:", error);

      // Fallback to base64 storage
      console.log("Falling back to base64 storage...");
      const base64Image = await storeImageAsBase64(imageUri);
      return base64Image;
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
            quality: 0.7, // Reduced quality for base64 fallback
            allowsEditing: true,
            aspect: [1, 1],
          })
        : await ImagePicker.launchImageLibraryAsync({
            quality: 0.7, // Reduced quality for base64 fallback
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
          let errorMessage = "Failed to upload image. Please try again.";

          if (error.message.includes("Network request failed")) {
            errorMessage =
              "Network error. Please check your internet connection and try again.";
          } else if (error.message.includes("Storage bucket")) {
            errorMessage =
              "Storage not configured. Please check the setup guide (MANUAL_STORAGE_SETUP.md).";
          } else if (error.message.includes("Upload failed")) {
            errorMessage = error.message;
          }

          Alert.alert("Upload Error", errorMessage);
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

  // Rest of your existing code remains the same...
  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Yes", onPress: () => signOut(), style: "destructive" },
    ]);
  };

  const handleResetApp = () => {
    Alert.alert(
      "Reset App",
      "This will clear all login details and reset the app. You'll need to sign in again.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          onPress: () => {
            resetApp();
            Alert.alert(
              "Reset Complete",
              "App has been reset. Please restart the app."
            );
          },
          style: "destructive",
        },
      ]
    );
  };

  const handleModeChange = () => {
    navigation.navigate("ModeSwitch");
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

  const AppModeSelector = () => (
    <TouchableOpacity style={styles.modeSelector} onPress={handleModeChange}>
      <View style={styles.modeInfo}>
        <View style={styles.modeIconContainer}>
          <Feather
            name={profile?.app_mode === "pro" ? "pie-chart" : "activity"}
            size={24}
            color="#60A5FA"
          />
        </View>
        <View style={styles.modeDetails}>
          <Text style={styles.currentModeText}>
            {getModeName(profile?.app_mode)}
          </Text>
          <Text style={styles.modeDescriptionText}>
            {getModeDescription(profile?.app_mode)}
          </Text>
        </View>
      </View>
      <View style={styles.modeChangeButton}>
        <Text style={styles.modeChangeText}>Change</Text>
        <Feather name="chevron-right" size={20} color="#60A5FA" />
      </View>
    </TouchableOpacity>
  );

  return (
    <LinearGradient colors={["#071B26", "#09203F"]} style={{ flex: 1 }}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Feather name="chevron-left" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView>
          <View style={styles.profileSection}>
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
              <View style={styles.cameraIcon}>
                <Feather name="camera" size={16} color="#fff" />
              </View>
            </TouchableOpacity>
            <Text style={styles.profileName}>{profile?.full_name}</Text>
            <Text style={styles.profileEmail}>
              {user?.email || user?.phone}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>App Mode</Text>
            <AppModeSelector />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Customization</Text>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigation.navigate("ManageCategories")}
            >
              <Feather name="grid" size={22} color="#fff" />
              <Text style={styles.menuItemText}>Manage Categories</Text>
              <Feather name="chevron-right" size={22} color="#8899A6" />
            </TouchableOpacity>
          </View>

          {/* --- NEW FEATURE: Export Data --- */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Data</Text>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigation.navigate("ExportData")}
            >
              <Feather name="download" size={22} color="#fff" />
              <Text style={styles.menuItemText}>Export Data as PDF</Text>
              <Feather name="chevron-right" size={22} color="#8899A6" />
            </TouchableOpacity>
          </View>
        </ScrollView>

        <TouchableOpacity style={styles.resetButton} onPress={handleResetApp}>
          <Text style={styles.resetText}>Reset App</Text>
          <Feather name="refresh-ccw" size={20} color="#FF6B6B" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
          <Feather name="log-out" size={20} color="#E74C3C" />
        </TouchableOpacity>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  profileSection: { alignItems: "center", paddingVertical: 30 },
  avatarContainer: {
    position: "relative",
    marginBottom: 15,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#007BFF",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  cameraIcon: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#007BFF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#071B26",
  },
  avatarText: { color: "#fff", fontSize: 40, fontWeight: "bold" },
  profileName: { color: "#fff", fontSize: 24, fontWeight: "bold" },
  profileEmail: { color: "#ccc", fontSize: 16, marginTop: 5 },
  section: { paddingHorizontal: 20, marginTop: 20 },
  sectionTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },
  modeSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 15,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  modeInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  modeIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(96, 165, 250, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  modeDetails: {
    flex: 1,
  },
  currentModeText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  modeDescriptionText: {
    color: "#8899A6",
    fontSize: 14,
  },
  modeChangeButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(96, 165, 250, 0.1)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.3)",
  },
  modeChangeText: {
    color: "#60A5FA",
    fontSize: 14,
    fontWeight: "600",
    marginRight: 4,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 20,
    borderRadius: 15,
  },
  menuItemText: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
    marginLeft: 15,
  },
  resetButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 20,
    marginBottom: 10,
    marginTop: 30,
    padding: 18,
    borderRadius: 15,
    backgroundColor: "rgba(255, 107, 107, 0.1)",
  },
  resetText: {
    color: "#FF6B6B",
    fontSize: 16,
    fontWeight: "bold",
    marginRight: 10,
  },
  signOutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    margin: 20,
    padding: 18,
    borderRadius: 15,
    backgroundColor: "rgba(231, 76, 60, 0.1)",
  },
  signOutText: {
    color: "#E74C3C",
    fontSize: 16,
    fontWeight: "bold",
    marginRight: 10,
  },
});

export default SettingsScreen;
