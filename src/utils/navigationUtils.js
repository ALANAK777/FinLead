import { Easing } from "react-native";

/**
 * Enhanced navigation utilities for smooth page transitions
 * Provides custom transition configurations and navigation helpers
 */

/**
 * Advanced transition configurations for different navigation patterns
 */
export const advancedTransitions = {
  // Smooth slide with parallax effect
  slideParallax: {
    gestureEnabled: true,
    gestureDirection: "horizontal",
    transitionSpec: {
      open: {
        animation: "timing",
        config: {
          duration: 400,
          easing: Easing.bezier(0.25, 0.46, 0.45, 0.94), // easeOutQuart
        },
      },
      close: {
        animation: "timing",
        config: {
          duration: 350,
          easing: Easing.bezier(0.55, 0.06, 0.68, 0.19), // easeInQuart
        },
      },
    },
    cardStyleInterpolator: ({ current, next, layouts }) => {
      const translateX = current.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [layouts.screen.width, 0],
      });

      const scale = current.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0.95, 1],
      });

      const opacity = current.progress.interpolate({
        inputRange: [0, 0.3, 1],
        outputRange: [0, 0.5, 1],
      });

      // Parallax effect for the previous screen
      const prevTranslateX = next
        ? next.progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -layouts.screen.width * 0.3],
          })
        : 0;

      return {
        cardStyle: {
          transform: [{ translateX }, { scale }],
          opacity,
        },
        shadowStyle: {
          shadowColor: "#000",
          shadowOffset: {
            width: -5,
            height: 0,
          },
          shadowOpacity: current.progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 0.15],
          }),
          shadowRadius: 10,
          elevation: 5,
        },
        overlayStyle: {
          opacity: current.progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 0.1],
          }),
          backgroundColor: "#000",
        },
      };
    },
  },

  // Modal with backdrop blur effect
  modalBlur: {
    gestureEnabled: true,
    gestureDirection: "vertical",
    gestureResponseDistance: 300,
    transitionSpec: {
      open: {
        animation: "timing",
        config: {
          duration: 450,
          easing: Easing.bezier(0.25, 0.46, 0.45, 0.94),
        },
      },
      close: {
        animation: "timing",
        config: {
          duration: 400,
          easing: Easing.bezier(0.55, 0.06, 0.68, 0.19),
        },
      },
    },
    cardStyleInterpolator: ({ current, layouts }) => {
      const translateY = current.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [layouts.screen.height, 0],
      });

      const scale = current.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0.9, 1],
      });

      const borderRadius = current.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [20, 0],
      });

      return {
        cardStyle: {
          transform: [{ translateY }, { scale }],
          borderTopLeftRadius: borderRadius,
          borderTopRightRadius: borderRadius,
          overflow: "hidden",
        },
        overlayStyle: {
          opacity: current.progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 0.7],
          }),
          backgroundColor: "#000",
        },
      };
    },
  },

  // Smooth fade with scale
  fadeScale: {
    gestureEnabled: true,
    transitionSpec: {
      open: {
        animation: "timing",
        config: {
          duration: 400,
          easing: Easing.bezier(0.25, 0.46, 0.45, 0.94),
        },
      },
      close: {
        animation: "timing",
        config: {
          duration: 350,
          easing: Easing.bezier(0.55, 0.06, 0.68, 0.19),
        },
      },
    },
    cardStyleInterpolator: ({ current }) => {
      const opacity = current.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
      });

      const scale = current.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0.92, 1],
      });

      return {
        cardStyle: {
          opacity,
          transform: [{ scale }],
        },
      };
    },
  },

  // Flip transition
  flip: {
    gestureEnabled: false,
    transitionSpec: {
      open: {
        animation: "timing",
        config: {
          duration: 600,
          easing: Easing.inOut(Easing.ease),
        },
      },
      close: {
        animation: "timing",
        config: {
          duration: 600,
          easing: Easing.inOut(Easing.ease),
        },
      },
    },
    cardStyleInterpolator: ({ current, layouts }) => {
      const rotateY = current.progress.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: ["180deg", "90deg", "0deg"],
      });

      const scale = current.progress.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0.8, 0.9, 1],
      });

      return {
        cardStyle: {
          transform: [{ rotateY }, { scale }],
          backfaceVisibility: "hidden",
        },
      };
    },
  },
};

/**
 * Navigation helper functions
 */

/**
 * Navigate with smooth transition and optional animation type
 * @param {object} navigation - React Navigation navigation object
 * @param {string} screenName - Name of the screen to navigate to
 * @param {object} params - Parameters to pass to the screen
 * @param {string} animationType - Type of animation to use
 */
export const navigateWithTransition = (
  navigation,
  screenName,
  params = {},
  animationType = "default"
) => {
  // You can add custom logic here to handle different animation types
  navigation.navigate(screenName, params);
};

/**
 * Go back with custom animation
 * @param {object} navigation - React Navigation navigation object
 * @param {string} animationType - Type of animation to use
 */
export const goBackWithTransition = (navigation, animationType = "default") => {
  navigation.goBack();
};

/**
 * Replace screen with smooth transition
 * @param {object} navigation - React Navigation navigation object
 * @param {string} screenName - Name of the screen to replace with
 * @param {object} params - Parameters to pass to the screen
 */
export const replaceWithTransition = (navigation, screenName, params = {}) => {
  navigation.replace(screenName, params);
};

/**
 * Reset navigation stack with smooth transition
 * @param {object} navigation - React Navigation navigation object
 * @param {string} screenName - Name of the screen to reset to
 * @param {object} params - Parameters to pass to the screen
 */
export const resetWithTransition = (navigation, screenName, params = {}) => {
  navigation.reset({
    index: 0,
    routes: [{ name: screenName, params }],
  });
};

/**
 * Screen-specific transition configurations
 */
export const screenTransitions = {
  // Auth screens use fade transition
  auth: advancedTransitions.fadeScale,

  // Main app screens use slide parallax
  main: advancedTransitions.slideParallax,

  // Modal screens use modal blur
  modal: advancedTransitions.modalBlur,

  // Settings and profile screens use smooth slide
  settings: advancedTransitions.slideParallax,

  // Special screens like camera or voice input use flip
  special: advancedTransitions.flip,
};

/**
 * Get transition configuration based on screen name
 * @param {string} screenName - Name of the screen
 * @returns {object} Transition configuration
 */
export const getTransitionForScreen = (screenName) => {
  const modalScreens = [
    "AddTransaction",
    "CreateBudget",
    "CreateGoal",
    "VoiceInput",
    "CameraInput",
    "PreviewTransaction",
    "AddFunds",
    "AddCategoryBudget",
    "EditCategory",
    "EditCategoryBudget",
  ];

  const authScreens = ["SignIn", "SignUp", "CreateProfile"];

  const specialScreens = ["VoiceInput", "CameraInput"];

  if (specialScreens.includes(screenName)) {
    return screenTransitions.special;
  } else if (modalScreens.includes(screenName)) {
    return screenTransitions.modal;
  } else if (authScreens.includes(screenName)) {
    return screenTransitions.auth;
  } else {
    return screenTransitions.main;
  }
};

/**
 * Custom gesture configuration for smooth swipe gestures
 */
export const gestureConfig = {
  // Enhanced horizontal swipe
  horizontalSwipe: {
    gestureEnabled: true,
    gestureDirection: "horizontal",
    gestureResponseDistance: 50,
    gestureVelocityImpact: 0.3,
  },

  // Enhanced vertical swipe for modals
  verticalSwipe: {
    gestureEnabled: true,
    gestureDirection: "vertical",
    gestureResponseDistance: 100,
    gestureVelocityImpact: 0.4,
  },

  // Disabled gestures for specific screens
  disabled: {
    gestureEnabled: false,
  },
};

export default {
  advancedTransitions,
  screenTransitions,
  navigateWithTransition,
  goBackWithTransition,
  replaceWithTransition,
  resetWithTransition,
  getTransitionForScreen,
  gestureConfig,
};
