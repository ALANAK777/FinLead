import React from "react";
import { View, StyleSheet } from "react-native";

/**
 * A reusable card component for wrapping content with consistent styling.
 * @param {object} props - Component props.
 * @param {React.ReactNode} props.children - The content to be displayed inside the card.
 * @param {object} [props.style] - Custom styles to apply to the card container.
 */
const Card = ({ children, style }) => {
  return <View style={[styles.card, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 15,
    padding: 20,
    width: "100%",
  },
});

export default Card;
