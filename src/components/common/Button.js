import React from "react";
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";

/**
 * A customizable, reusable button component with consistent styling.
 * @param {object} props - Component props.
 * @param {string} props.title - The text to display on the button.
 * @param {function} props.onPress - The function to execute when the button is pressed.
 * @param {boolean} [props.loading=false] - If true, shows a loading indicator instead of text.
 * @param {object} [props.style] - Custom styles to apply to the button container.
 * @param {object} [props.textStyle] - Custom styles to apply to the button text.
 */
const CustomButton = ({
  title,
  onPress,
  loading = false,
  style,
  textStyle,
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading}
      style={[styles.container, style]}
    >
      <LinearGradient colors={["#00AFFF", "#007BFF"]} style={styles.gradient}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={[styles.text, textStyle]}>{title}</Text>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    borderRadius: 15,
    shadowColor: "#007BFF",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  gradient: {
    paddingVertical: 18,
    alignItems: "center",
    borderRadius: 15,
  },
  text: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default CustomButton;
