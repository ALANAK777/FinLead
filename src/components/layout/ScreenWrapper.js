import React, { useEffect, useRef } from "react";
import { StyleSheet, StatusBar, Platform, View, Animated } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  createFadeInAnimation,
  createSlideAnimation,
} from "../../utils/animations";

/**
 * A reusable screen wrapper that applies a standard background gradient and safe area.
 * Handles notch/status bar spacing properly without making content static.
 * Now includes smooth enter animations for better UX.
 * @param {object} props - Component props.
 * @param {React.ReactNode} props.children - The content to be displayed inside the screen.
 * @param {object} [props.style] - Custom styles to apply to the container.
 * @param {boolean} [props.useGradient=true] - Whether to apply gradient background.
 * @param {boolean} [props.animateOnMount=true] - Whether to animate when screen mounts.
 * @param {string} [props.animationType="fade"] - Type of animation: "fade", "slide", or "none".
 * @param {number} [props.animationDuration=600] - Duration of enter animation.
 * @param {number} [props.animationDelay=0] - Delay before animation starts.
 */
const ScreenWrapper = ({
  children,
  style,
  useGradient = true,
  animateOnMount = true,
  animationType = "fade",
  animationDuration = 600,
  animationDelay = 0,
}) => {
  const insets = useSafeAreaInsets();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(animateOnMount ? 0 : 1)).current;
  const slideAnim = useRef(new Animated.Value(animateOnMount ? 20 : 0)).current;

  useEffect(() => {
    if (!animateOnMount) return;

    const animations = [];

    if (animationType === "fade" || animationType === "slide") {
      animations.push(
        createFadeInAnimation(fadeAnim, animationDuration, animationDelay)
      );
    }

    if (animationType === "slide") {
      animations.push(
        createSlideAnimation(
          slideAnim,
          20,
          0,
          animationDuration,
          animationDelay
        )
      );
    }

    if (animations.length > 0) {
      Animated.parallel(animations).start();
    }
  }, [animateOnMount, animationType, animationDuration, animationDelay]);

  const Container = useGradient ? LinearGradient : View;
  const containerProps = useGradient
    ? { colors: ["#071B26", "#09203F"], style: styles.gradient }
    : { style: [styles.gradient, styles.solidBackground] };

  const contentStyle = [styles.content, { paddingTop: insets.top }, style];

  if (animateOnMount && animationType !== "none") {
    const animatedStyle = {
      opacity: fadeAnim,
    };

    if (animationType === "slide") {
      animatedStyle.transform = [{ translateY: slideAnim }];
    }

    contentStyle.push(animatedStyle);
  }

  return (
    <>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent={true}
      />
      <Container {...containerProps}>
        <Animated.View style={contentStyle}>{children}</Animated.View>
      </Container>
    </>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  solidBackground: {
    backgroundColor: "#071B26",
  },
  content: {
    flex: 1,
  },
});

export default ScreenWrapper;
