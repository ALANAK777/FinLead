import React, { useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";

const { width, height } = Dimensions.get("window");

const slides = [
  {
    key: "1",
    title: "Welcome to FinTrack AI",
    text: "Your personal guide to financial clarity. Take control of your money with smart tracking and AI insights.",
    icon: "bar-chart-2",
    backgroundColor: ["#000428", "#004e92"],
  },
  {
    key: "2",
    title: "Track with Ease",
    text: "Effortlessly log every transaction. Understand your spending at a glance with simple, clear reports.",
    icon: "edit-3",
    backgroundColor: ["#141E30", "#243B55"],
  },
  {
    key: "3",
    title: "Plan for Success",
    text: "Go beyond tracking. Set category-wise budgets and get smart alerts to control your spending.",
    icon: "pie-chart",
    backgroundColor: ["#0f2027", "#203a43"],
  },
  {
    key: "4",
    title: "Achieve Your Dreams",
    text: "Define your financial goals and let our AI guide you with smart saving strategies to get there faster.",
    icon: "target",
    backgroundColor: ["#16222A", "#3A6073"],
  },
];

const OnboardingScreen = ({ onDone }) => {
  const flatListRef = useRef(null);

  const renderItem = ({ item }) => {
    return (
      <LinearGradient colors={item.backgroundColor} style={styles.slide}>
        <Feather name={item.icon} size={100} color="rgba(255, 255, 255, 0.8)" />
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.text}>{item.text}</Text>
      </LinearGradient>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
      />
      <TouchableOpacity style={styles.doneButton} onPress={onDone}>
        <Text style={styles.doneButtonText}>Get Started</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.skipButton} onPress={onDone}>
        <Text style={styles.skipButtonText}>Skip</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  slide: {
    width,
    height,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginTop: 40,
    marginBottom: 15,
  },
  text: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.8)",
    textAlign: "center",
    lineHeight: 24,
  },
  doneButton: {
    position: "absolute",
    bottom: 60,
    right: 30,
    backgroundColor: "#007BFF",
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 30,
  },
  doneButtonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  skipButton: { position: "absolute", bottom: 60, left: 30 },
  skipButtonText: { color: "rgba(255, 255, 255, 0.7)", fontSize: 16 },
});

export default OnboardingScreen;
