import React, { useRef } from "react";
import { TouchableOpacity, Animated, Easing } from "react-native";

/**
 * Enhanced TouchableOpacity with smooth press animations
 * Provides consistent button feedback throughout the app
 */
const AnimatedTouchable = ({
  children,
  onPress,
  style,
  scaleValue = 0.95,
  duration = 100,
  easing = Easing.out(Easing.quad),
  springBack = true,
  springConfig = { tension: 50, friction: 8 },
  disabled = false,
  delayPress = 50,
  ...props
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled) return;

    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: scaleValue,
        duration,
        easing,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0.8,
        duration,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    if (disabled) return;

    if (springBack) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          ...springConfig,
        }),
        Animated.spring(opacityAnim, {
          toValue: 1,
          useNativeDriver: true,
          ...springConfig,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: duration + 50,
          easing: Easing.out(Easing.back(1.1)),
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: duration + 50,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  const handlePress = () => {
    if (disabled || !onPress) return;

    // Add a small delay to show the press animation
    if (delayPress > 0) {
      setTimeout(() => {
        onPress();
      }, delayPress);
    } else {
      onPress();
    }
  };

  return (
    <TouchableOpacity
      {...props}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      activeOpacity={1} // Disable default opacity change since we handle it ourselves
      style={style}
    >
      <Animated.View
        style={{
          transform: [{ scale: scaleAnim }],
          opacity: opacityAnim,
        }}
      >
        {children}
      </Animated.View>
    </TouchableOpacity>
  );
};

export default AnimatedTouchable;
