import { Animated, Easing } from "react-native";

/**
 * Utility functions for consistent animations throughout the app
 */

/**
 * Creates a smooth button press animation
 * @param {Animated.Value} scaleValue - The animated value for scaling
 * @param {function} onComplete - Callback function to execute after animation
 */
export const createButtonPressAnimation = (scaleValue, onComplete) => {
  return Animated.sequence([
    Animated.timing(scaleValue, {
      toValue: 0.95,
      duration: 100,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }),
    Animated.timing(scaleValue, {
      toValue: 1,
      duration: 150,
      easing: Easing.out(Easing.back(1.1)),
      useNativeDriver: true,
    }),
  ]).start(onComplete);
};

/**
 * Creates a smooth fade in animation
 * @param {Animated.Value} opacityValue - The animated value for opacity
 * @param {number} duration - Animation duration in milliseconds
 * @param {number} delay - Delay before animation starts
 */
export const createFadeInAnimation = (
  opacityValue,
  duration = 600,
  delay = 0
) => {
  return Animated.timing(opacityValue, {
    toValue: 1,
    duration,
    delay,
    easing: Easing.out(Easing.cubic),
    useNativeDriver: true,
  });
};

/**
 * Creates a smooth slide animation
 * @param {Animated.Value} translateValue - The animated value for translation
 * @param {number} fromValue - Starting position
 * @param {number} toValue - Ending position
 * @param {number} duration - Animation duration in milliseconds
 * @param {number} delay - Delay before animation starts
 */
export const createSlideAnimation = (
  translateValue,
  fromValue,
  toValue,
  duration = 600,
  delay = 0
) => {
  translateValue.setValue(fromValue);
  return Animated.timing(translateValue, {
    toValue,
    duration,
    delay,
    easing: Easing.out(Easing.cubic),
    useNativeDriver: true,
  });
};

/**
 * Creates a smooth scale animation
 * @param {Animated.Value} scaleValue - The animated value for scaling
 * @param {number} fromValue - Starting scale
 * @param {number} toValue - Ending scale
 * @param {number} duration - Animation duration in milliseconds
 * @param {number} delay - Delay before animation starts
 */
export const createScaleAnimation = (
  scaleValue,
  fromValue,
  toValue,
  duration = 600,
  delay = 0
) => {
  scaleValue.setValue(fromValue);
  return Animated.timing(scaleValue, {
    toValue,
    duration,
    delay,
    easing: Easing.out(Easing.back(1.7)),
    useNativeDriver: true,
  });
};

/**
 * Creates a staggered animation for multiple elements
 * @param {Array} animations - Array of animation objects
 * @param {number} stagger - Delay between each animation
 */
export const createStaggeredAnimation = (animations, stagger = 200) => {
  return Animated.stagger(stagger, animations);
};

/**
 * Creates a spring animation for bouncy effects
 * @param {Animated.Value} animatedValue - The animated value
 * @param {number} toValue - Target value
 * @param {object} config - Spring configuration
 */
export const createSpringAnimation = (animatedValue, toValue, config = {}) => {
  return Animated.spring(animatedValue, {
    toValue,
    tension: 50,
    friction: 8,
    useNativeDriver: true,
    ...config,
  });
};

/**
 * Navigation transition configurations
 */
export const navigationTransitions = {
  // Smooth fade transition
  fade: {
    gestureEnabled: true,
    transitionSpec: {
      open: {
        animation: "timing",
        config: {
          duration: 400,
          easing: Easing.out(Easing.poly(4)),
        },
      },
      close: {
        animation: "timing",
        config: {
          duration: 300,
          easing: Easing.in(Easing.poly(4)),
        },
      },
    },
    cardStyleInterpolator: ({ current, layouts }) => ({
      cardStyle: {
        opacity: current.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
        }),
        transform: [
          {
            scale: current.progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0.9, 1],
            }),
          },
        ],
      },
    }),
  },

  // Slide from right transition
  slideFromRight: {
    gestureEnabled: true,
    gestureDirection: "horizontal",
    transitionSpec: {
      open: {
        animation: "timing",
        config: {
          duration: 350,
          easing: Easing.out(Easing.poly(4)),
        },
      },
      close: {
        animation: "timing",
        config: {
          duration: 300,
          easing: Easing.in(Easing.poly(4)),
        },
      },
    },
    cardStyleInterpolator: ({ current, layouts }) => ({
      cardStyle: {
        transform: [
          {
            translateX: current.progress.interpolate({
              inputRange: [0, 1],
              outputRange: [layouts.screen.width, 0],
            }),
          },
        ],
      },
    }),
  },

  // Slide from bottom transition (for modals)
  slideFromBottom: {
    gestureEnabled: true,
    gestureDirection: "vertical",
    transitionSpec: {
      open: {
        animation: "timing",
        config: {
          duration: 400,
          easing: Easing.out(Easing.poly(4)),
        },
      },
      close: {
        animation: "timing",
        config: {
          duration: 350,
          easing: Easing.in(Easing.poly(4)),
        },
      },
    },
    cardStyleInterpolator: ({ current, layouts }) => ({
      cardStyle: {
        transform: [
          {
            translateY: current.progress.interpolate({
              inputRange: [0, 1],
              outputRange: [layouts.screen.height, 0],
            }),
          },
        ],
      },
    }),
  },
};

/**
 * Preset animation combinations
 */
export const presetAnimations = {
  // Card entrance animation
  cardEntrance: (animatedValues, index = 0) => {
    const { opacity, translateY, scale } = animatedValues;

    return Animated.parallel([
      createFadeInAnimation(opacity, 600, index * 200),
      createSlideAnimation(translateY, 30, 0, 600, index * 200),
      createScaleAnimation(scale, 0.9, 1, 600, index * 200),
    ]);
  },

  // Button press feedback
  buttonPress: (scaleValue, onComplete) => {
    return createButtonPressAnimation(scaleValue, onComplete);
  },

  // Loading spinner
  loadingSpinner: (rotateValue) => {
    return Animated.loop(
      Animated.timing(rotateValue, {
        toValue: 1,
        duration: 2000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
  },
};
