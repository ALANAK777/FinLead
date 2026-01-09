// This file centralizes the color palette for the entire application.
// Using a central color file makes it easy to update the app's theme
// and ensures consistency across all screens.

export const COLORS = {
  // Primary Colors
  primary: "#007BFF", // A vibrant blue for main actions and highlights
  primary_light: "#00AFFF", // A lighter shade of blue for secondary actions

  // Accent Colors
  accent: "#FBBF24", // A warm yellow/gold for special highlights or calls to action

  // Neutral Colors
  dark_blue: "#071B26", // Deep navy, used as the primary background start color
  dark_navy: "#09203F", // Darker navy, used as the primary background end color
  dark_surface: "#0A192F", // The color for tab bars and other surfaces
  surface_light: "rgba(255, 255, 255, 0.05)", // A very light, transparent white for cards
  surface_medium: "rgba(255, 255, 255, 0.1)", // A slightly more opaque white for inputs

  // Text Colors
  text_primary: "#FFFFFF", // White for main text
  text_secondary: "#CCCCCC", // Light gray for subtitles and secondary text
  text_tertiary: "#8899A6", // Darker gray for placeholders and inactive elements

  // Semantic Colors
  success: "#2ECC71", // Green for income, success messages, and positive indicators
  danger: "#E74C3C", // Red for expenses and error messages
  warning: "#F39C12", // Orange for warnings or medium-priority alerts

  // Chart Colors (A predefined palette for charts)
  chart_blue: "#60A5FA",
  chart_red: "#F87171",
  chart_green: "#4ADE80",
  chart_yellow: "#FBBF24",
  chart_purple: "#A78BFA",
  chart_pink: "#F472B6",
};
