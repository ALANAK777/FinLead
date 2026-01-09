import { Dimensions } from "react-native";
const { width, height } = Dimensions.get("window");

// This file centralizes design system values like spacing, border radius, and font sizes.
// It helps maintain a consistent visual language throughout the app.

export const SIZES = {
  // Global sizes
  base: 8,
  font: 14,
  radius: 15, // Standard border radius for cards and inputs
  padding: 20, // Standard padding for screens

  // Font sizes
  h1: 36,
  h2: 28,
  h3: 20,
  h4: 18,
  body1: 16,
  body2: 14,
  body3: 12,

  // App dimensions
  width,
  height,
};

export const FONTS = {
  h1: { fontSize: SIZES.h1, fontWeight: "bold" },
  h2: { fontSize: SIZES.h2, fontWeight: "bold" },
  h3: { fontSize: SIZES.h3, fontWeight: "bold" },
  h4: { fontSize: SIZES.h4, fontWeight: "bold" },
  body1: { fontSize: SIZES.body1, fontWeight: "normal" },
  body2: { fontSize: SIZES.body2, fontWeight: "normal" },
  body3: { fontSize: SIZES.body3, fontWeight: "normal" },
};

const appTheme = { COLORS, SIZES, FONTS };

export default appTheme;
