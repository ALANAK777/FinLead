import React, { useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
  Dimensions,
  StatusBar,
  Animated,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { PanGestureHandler, State } from "react-native-gesture-handler";
import {
  parseImageToTransaction,
  parseTextToTransaction,
} from "../../api/gemini";
import { useCategories } from "../../hooks/useCategories";
import { COLORS } from "../../constants/colors";

const { width, height } = Dimensions.get("window");

const CameraInputScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [isCropping, setIsCropping] = useState(false);
  const [imageLayout, setImageLayout] = useState({ width: width - 40, height: (width - 40) * 1.33 });
  const [originalImageSize, setOriginalImageSize] = useState({ width: 0, height: 0 });
  
  // Crop region state
  const [cropRegion, setCropRegion] = useState({
    x: 20,
    y: 20,
    width: width - 80,
    height: (width - 40) * 1.33 - 40,
  });
  
  // Refs for drag tracking
  const startCrop = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const dragType = useRef(null); // 'topLeft', 'topRight', 'bottomLeft', 'bottomRight', 'move'
  const { categories } = useCategories();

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
            quality: 0.8,
            base64: true,
            allowsEditing: false, // Disable for custom cropping
          })
        : await ImagePicker.launchImageLibraryAsync({
            quality: 0.8,
            base64: true,
            allowsEditing: false, // Disable for custom cropping
          });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        setSelectedImage(asset);
        setOriginalImageSize({ width: asset.width, height: asset.height });
        
        // Set default crop region
        const displayWidth = width - 40;
        const displayHeight = displayWidth * 1.33;
        setCropRegion({
          x: 20,
          y: 20,
          width: displayWidth - 40,
          height: displayHeight - 40,
        });
        setImageLayout({ width: displayWidth, height: displayHeight });
        setIsCropping(true);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image. Please try again.");
    }
  };

  // Handle corner drag gesture
  const createCornerHandler = (corner) => ({
    onGestureEvent: (event) => {
      const { translationX, translationY } = event.nativeEvent;
      
      setCropRegion(prev => {
        let newRegion = { ...prev };
        const minSize = 50;
        
        switch (corner) {
          case 'topLeft':
            const newX = Math.max(0, startCrop.current.x + translationX);
            const newY = Math.max(0, startCrop.current.y + translationY);
            const newWidth = startCrop.current.width - translationX;
            const newHeight = startCrop.current.height - translationY;
            if (newWidth >= minSize && newHeight >= minSize) {
              newRegion = { x: newX, y: newY, width: newWidth, height: newHeight };
            }
            break;
          case 'topRight':
            const trY = Math.max(0, startCrop.current.y + translationY);
            const trWidth = Math.min(imageLayout.width - startCrop.current.x, startCrop.current.width + translationX);
            const trHeight = startCrop.current.height - translationY;
            if (trWidth >= minSize && trHeight >= minSize) {
              newRegion = { ...prev, y: trY, width: trWidth, height: trHeight };
            }
            break;
          case 'bottomLeft':
            const blX = Math.max(0, startCrop.current.x + translationX);
            const blWidth = startCrop.current.width - translationX;
            const blHeight = Math.min(imageLayout.height - startCrop.current.y, startCrop.current.height + translationY);
            if (blWidth >= minSize && blHeight >= minSize) {
              newRegion = { ...prev, x: blX, width: blWidth, height: blHeight };
            }
            break;
          case 'bottomRight':
            const brWidth = Math.min(imageLayout.width - startCrop.current.x, startCrop.current.width + translationX);
            const brHeight = Math.min(imageLayout.height - startCrop.current.y, startCrop.current.height + translationY);
            if (brWidth >= minSize && brHeight >= minSize) {
              newRegion = { ...prev, width: brWidth, height: brHeight };
            }
            break;
        }
        return newRegion;
      });
    },
    onHandlerStateChange: (event) => {
      if (event.nativeEvent.state === State.BEGAN) {
        startCrop.current = { ...cropRegion };
      }
    },
  });

  // Apply crop and process
  const applyCrop = async () => {
    if (!selectedImage) return;
    
    setLoading(true);
    setIsCropping(false);
    
    try {
      const scaleX = originalImageSize.width / imageLayout.width;
      const scaleY = originalImageSize.height / imageLayout.height;
      
      const cropX = Math.round(cropRegion.x * scaleX);
      const cropY = Math.round(cropRegion.y * scaleY);
      const cropWidth = Math.round(cropRegion.width * scaleX);
      const cropHeight = Math.round(cropRegion.height * scaleY);

      const croppedImage = await ImageManipulator.manipulateAsync(
        selectedImage.uri,
        [{
          crop: {
            originX: Math.max(0, cropX),
            originY: Math.max(0, cropY),
            width: Math.min(cropWidth, originalImageSize.width - cropX),
            height: Math.min(cropHeight, originalImageSize.height - cropY),
          },
        }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );

      await processImage(croppedImage.base64);
    } catch (error) {
      console.error("Error cropping:", error);
      setLoading(false);
      Alert.alert("Error", "Failed to crop image.");
    }
  };

  const skipCrop = async () => {
    if (!selectedImage?.base64) return;
    setIsCropping(false);
    await processImage(selectedImage.base64);
  };

  const processImage = async (base64Image) => {
    setLoading(true);
    try {
      console.log("🔍 Processing image with OCR...");
      const parsedData = await parseImageToTransaction(base64Image, categories);
      setLoading(false);

      if (parsedData) {
        console.log("✅ OCR successful:", parsedData);
        navigation.navigate("PreviewTransaction", {
          transactionData: parsedData,
        });
      } else {
        console.log("❌ OCR failed, showing fallback options");
        showFallbackOptions();
      }
    } catch (error) {
      setLoading(false);
      console.error("Error processing image:", error);
      Alert.alert(
        "Processing Error",
        "Could not extract details from the image. Please try a clearer picture.",
        [{ text: "OK", style: "cancel" }]
      );
    }
  };

  const showFallbackOptions = () => {
    Alert.alert(
      "OCR Results",
      "Could not automatically extract all details from the receipt. Please try again with a clearer image.",
      [
        { text: "Try Again", onPress: () => setSelectedImage(null) },
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  const showManualInput = () => {
    Alert.prompt(
      "Manual Entry",
      "Please describe the transaction (e.g., 'Spent 250 rupees on coffee at Starbucks'):",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Process",
          onPress: async (text) => {
            if (text && text.trim()) {
              setLoading(true);
              const parsedData = await parseTextToTransaction(
                text.trim(),
                categories
              );
              setLoading(false);

              if (parsedData) {
                navigation.navigate("PreviewTransaction", {
                  transactionData: parsedData,
                });
              } else {
                Alert.alert(
                  "Error",
                  "Could not parse the transaction details. Please try a different format."
                );
              }
            }
          },
        },
      ],
      "plain-text"
    );
  };

  const retakePhoto = () => {
    setSelectedImage(null);
    setIsCropping(false);
  };

  // Corner handle handlers
  const topLeftHandler = createCornerHandler('topLeft');
  const topRightHandler = createCornerHandler('topRight');
  const bottomLeftHandler = createCornerHandler('bottomLeft');
  const bottomRightHandler = createCornerHandler('bottomRight');

  return (
    <LinearGradient colors={["#0f172a", "#1e293b"]} style={styles.container}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => {
              if (isCropping) {
                setIsCropping(false);
                setSelectedImage(null);
              } else {
                navigation.goBack();
              }
            }}
            style={styles.backButton}
          >
            <Feather name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isCropping ? "Crop Receipt" : "Scan Receipt"}</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.content}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <View style={styles.loadingIconContainer}>
                <ActivityIndicator size="large" color="#38bdf8" />
              </View>
              <Text style={styles.loadingText}>Analyzing Receipt...</Text>
              <Text style={styles.loadingSubtext}>
                Extracting amount, date, and details
              </Text>
            </View>
          ) : isCropping && selectedImage ? (
            <View style={styles.cropContainer}>
              <Text style={styles.cropInstructions}>
                Drag corners to select receipt area
              </Text>
              
              <View style={styles.cropImageWrapper}>
                <Image
                  source={{ uri: selectedImage.uri }}
                  style={styles.cropImagePreview}
                  resizeMode="cover"
                />
                
                {/* Dark overlay outside crop area */}
                <View style={styles.cropOverlayContainer} pointerEvents="none">
                  <View style={[styles.cropDarkOverlay, { top: 0, left: 0, right: 0, height: cropRegion.y }]} />
                  <View style={[styles.cropDarkOverlay, { top: cropRegion.y + cropRegion.height, left: 0, right: 0, bottom: 0 }]} />
                  <View style={[styles.cropDarkOverlay, { top: cropRegion.y, left: 0, width: cropRegion.x, height: cropRegion.height }]} />
                  <View style={[styles.cropDarkOverlay, { top: cropRegion.y, right: 0, left: cropRegion.x + cropRegion.width, height: cropRegion.height }]} />
                </View>
                
                {/* Crop border */}
                <View 
                  style={[styles.cropBorder, {
                    left: cropRegion.x,
                    top: cropRegion.y,
                    width: cropRegion.width,
                    height: cropRegion.height,
                  }]}
                  pointerEvents="none"
                />
                
                {/* Corner handles */}
                <PanGestureHandler
                  onGestureEvent={topLeftHandler.onGestureEvent}
                  onHandlerStateChange={topLeftHandler.onHandlerStateChange}
                >
                  <Animated.View style={[styles.cropHandle, { left: cropRegion.x - 15, top: cropRegion.y - 15 }]}>
                    <View style={styles.cropHandleInner} />
                  </Animated.View>
                </PanGestureHandler>
                
                <PanGestureHandler
                  onGestureEvent={topRightHandler.onGestureEvent}
                  onHandlerStateChange={topRightHandler.onHandlerStateChange}
                >
                  <Animated.View style={[styles.cropHandle, { left: cropRegion.x + cropRegion.width - 15, top: cropRegion.y - 15 }]}>
                    <View style={styles.cropHandleInner} />
                  </Animated.View>
                </PanGestureHandler>
                
                <PanGestureHandler
                  onGestureEvent={bottomLeftHandler.onGestureEvent}
                  onHandlerStateChange={bottomLeftHandler.onHandlerStateChange}
                >
                  <Animated.View style={[styles.cropHandle, { left: cropRegion.x - 15, top: cropRegion.y + cropRegion.height - 15 }]}>
                    <View style={styles.cropHandleInner} />
                  </Animated.View>
                </PanGestureHandler>
                
                <PanGestureHandler
                  onGestureEvent={bottomRightHandler.onGestureEvent}
                  onHandlerStateChange={bottomRightHandler.onHandlerStateChange}
                >
                  <Animated.View style={[styles.cropHandle, { left: cropRegion.x + cropRegion.width - 15, top: cropRegion.y + cropRegion.height - 15 }]}>
                    <View style={styles.cropHandleInner} />
                  </Animated.View>
                </PanGestureHandler>
              </View>
              
              {/* Action buttons */}
              <View style={styles.cropActions}>
                <TouchableOpacity style={styles.cropSecondaryButton} onPress={skipCrop}>
                  <Feather name="maximize" size={20} color="#94a3b8" />
                  <Text style={styles.cropSecondaryButtonText}>Full Image</Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.cropPrimaryButton} onPress={applyCrop}>
                  <LinearGradient
                    colors={["#3b82f6", "#2563eb"]}
                    style={styles.cropPrimaryButtonGradient}
                  >
                    <Feather name="check" size={20} color="#fff" />
                    <Text style={styles.cropPrimaryButtonText}>Apply Crop</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          ) : selectedImage ? (
            <View style={styles.previewContainer}>
              <View style={styles.imageWrapper}>
                <Image
                  source={{ uri: selectedImage.uri }}
                  style={styles.imagePreview}
                  resizeMode="cover"
                />
                <LinearGradient
                  colors={["transparent", "rgba(0,0,0,0.8)"]}
                  style={styles.imageOverlay}
                />
              </View>
              <TouchableOpacity
                style={styles.retakeButton}
                onPress={retakePhoto}
              >
                <BlurView intensity={30} tint="dark" style={styles.retakeBlur}>
                  <Feather name="refresh-cw" size={20} color="#fff" />
                  <Text style={styles.retakeText}>Retake Photo</Text>
                </BlurView>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.optionsContainer}>
              <View style={styles.heroSection}>
                <View style={styles.heroIconContainer}>
                  <MaterialCommunityIcons
                    name="line-scan"
                    size={64}
                    color="#38bdf8"
                  />
                </View>
                <Text style={styles.heroTitle}>Scan & Track</Text>
                <Text style={styles.heroSubtitle}>
                  Instantly convert your paper receipts into digital expenses
                  using AI.
                </Text>
              </View>

              <View style={styles.cardsContainer}>
                <TouchableOpacity
                  style={styles.card}
                  onPress={() => handleImagePick(true)}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={["#3b82f6", "#2563eb"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.cardGradient}
                  >
                    <View style={styles.cardIconBg}>
                      <Feather name="camera" size={32} color="#fff" />
                    </View>
                    <View style={styles.cardContent}>
                      <Text style={styles.cardTitle}>Take Photo</Text>
                      <Text style={styles.cardDescription}>
                        Use camera to scan receipt
                      </Text>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={24}
                      color="rgba(255,255,255,0.5)"
                    />
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.card}
                  onPress={() => handleImagePick(false)}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={["#8b5cf6", "#7c3aed"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.cardGradient}
                  >
                    <View style={styles.cardIconBg}>
                      <Feather name="image" size={32} color="#fff" />
                    </View>
                    <View style={styles.cardContent}>
                      <Text style={styles.cardTitle}>Upload Image</Text>
                      <Text style={styles.cardDescription}>
                        Select from your gallery
                      </Text>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={24}
                      color="rgba(255,255,255,0.5)"
                    />
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.textLinkButton}
                  onPress={() => navigation.navigate("AddTransaction")}
                >
                  <Text style={styles.textLink}>
                    Or type description manually
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 40 : 10,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(56, 189, 248, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  loadingText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  loadingSubtext: {
    fontSize: 14,
    color: "#94a3b8",
  },
  previewContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  imageWrapper: {
    width: width - 40,
    height: (width - 40) * 1.33,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#000",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  imagePreview: {
    width: "100%",
    height: "100%",
  },
  imageOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  retakeButton: {
    position: "absolute",
    bottom: 40,
    borderRadius: 30,
    overflow: "hidden",
  },
  retakeBlur: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  retakeText: {
    color: "#fff",
    fontWeight: "600",
    marginLeft: 8,
  },
  optionsContainer: {
    flex: 1,
    justifyContent: "center",
  },
  heroSection: {
    alignItems: "center",
    marginBottom: 50,
  },
  heroIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(56, 189, 248, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.2)",
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 10,
  },
  heroSubtitle: {
    fontSize: 16,
    color: "#94a3b8",
    textAlign: "center",
    paddingHorizontal: 20,
    lineHeight: 24,
  },
  cardsContainer: {
    gap: 20,
  },
  card: {
    borderRadius: 24,
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  cardGradient: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
  },
  cardIconBg: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 20,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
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
  // Crop styles
  cropContainer: {
    flex: 1,
    alignItems: "center",
  },
  cropInstructions: {
    color: "#94a3b8",
    fontSize: 14,
    marginBottom: 15,
    textAlign: "center",
  },
  cropImageWrapper: {
    width: width - 40,
    height: (width - 40) * 1.33,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  cropImagePreview: {
    width: "100%",
    height: "100%",
  },
  cropOverlayContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cropDarkOverlay: {
    position: "absolute",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  cropBorder: {
    position: "absolute",
    borderWidth: 2,
    borderColor: "#3b82f6",
    borderStyle: "dashed",
  },
  cropHandle: {
    position: "absolute",
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  cropHandleInner: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#3b82f6",
    borderWidth: 3,
    borderColor: "#fff",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  cropActions: {
    flexDirection: "row",
    marginTop: 20,
    gap: 15,
  },
  cropSecondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: "rgba(148, 163, 184, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.3)",
    gap: 8,
  },
  cropSecondaryButtonText: {
    color: "#94a3b8",
    fontSize: 14,
    fontWeight: "600",
  },
  cropPrimaryButton: {
    borderRadius: 16,
    overflow: "hidden",
  },
  cropPrimaryButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 24,
    gap: 8,
  },
  cropPrimaryButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
});

export default CameraInputScreen;
