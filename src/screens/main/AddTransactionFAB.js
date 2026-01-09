import React, { useState } from "react";
import { View, TouchableOpacity, StyleSheet, Animated } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

const AddTransactionFAB = () => {
  const navigation = useNavigation();
  const [isOpen, setIsOpen] = useState(false);
  const animation = useState(new Animated.Value(0))[0];

  const toggleMenu = () => {
    const toValue = isOpen ? 0 : 1;
    Animated.spring(animation, {
      toValue,
      friction: 6,
      useNativeDriver: true,
    }).start();
    setIsOpen(!isOpen);
  };

  const formStyle = {
    transform: [
      { scale: animation },
      {
        translateY: animation.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -70],
        }),
      },
    ],
  };

  const voiceStyle = {
    transform: [
      { scale: animation },
      {
        translateY: animation.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -130],
        }),
      },
    ],
  };

  const cameraStyle = {
    transform: [
      { scale: animation },
      {
        translateY: animation.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -190],
        }),
      },
    ],
  };

  const rotation = {
    transform: [
      {
        rotate: animation.interpolate({
          inputRange: [0, 1],
          outputRange: ["0deg", "45deg"],
        }),
      },
    ],
  };

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.secondaryButton, cameraStyle]}>
        <TouchableOpacity
          onPress={() => {
            toggleMenu();
            navigation.navigate("CameraInput");
          }}
        >
          <Feather name="camera" size={24} color="#fff" />
        </TouchableOpacity>
      </Animated.View>
      <Animated.View style={[styles.secondaryButton, voiceStyle]}>
        <TouchableOpacity
          onPress={() => {
            toggleMenu();
            navigation.navigate("VoiceInput");
          }}
        >
          <Feather name="mic" size={24} color="#fff" />
        </TouchableOpacity>
      </Animated.View>
      <Animated.View style={[styles.secondaryButton, formStyle]}>
        <TouchableOpacity
          onPress={() => {
            toggleMenu();
            navigation.navigate("AddTransaction");
          }}
        >
          <Feather name="edit-3" size={24} color="#fff" />
        </TouchableOpacity>
      </Animated.View>
      <TouchableOpacity style={styles.mainButton} onPress={toggleMenu}>
        <Animated.View style={rotation}>
          <Feather name="plus" size={30} color="#fff" />
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 30,
    right: 30,
    alignItems: "center",
  },
  mainButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#007BFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#007BFF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 10,
  },
  secondaryButton: {
    position: "absolute",
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#00AFFF",
    justifyContent: "center",
    alignItems: "center",
  },
});

export default AddTransactionFAB;
