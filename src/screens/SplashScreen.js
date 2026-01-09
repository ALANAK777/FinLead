import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated, Dimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";

const { width, height } = Dimensions.get("window");

const SplashScreen = () => {
  // Animation values
  const logoScaleAnim = useRef(new Animated.Value(0)).current;
  const logoRotateAnim = useRef(new Animated.Value(0)).current;
  const titleFadeAnim = useRef(new Animated.Value(0)).current;
  const subtitleSlideAnim = useRef(new Animated.Value(30)).current;
  const loadingFadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Animated dots
  const dot1Anim = useRef(new Animated.Value(0)).current;
  const dot2Anim = useRef(new Animated.Value(0)).current;
  const dot3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Modern staggered entrance animations
    const logoAppear = Animated.timing(logoScaleAnim, {
      toValue: 1,
      duration: 1200,
      useNativeDriver: true,
    });

    const logoFloat = Animated.timing(logoRotateAnim, {
      toValue: 1,
      duration: 2000,
      useNativeDriver: true,
    });

    const titleReveal = Animated.timing(titleFadeAnim, {
      toValue: 1,
      duration: 600,
      delay: 500, // Start while logo is still animating
      useNativeDriver: true,
    });

    const subtitleGlide = Animated.timing(subtitleSlideAnim, {
      toValue: 0,
      duration: 500,
      delay: 700, // Start shortly after title
      useNativeDriver: true,
    });

    const loadingAppear = Animated.timing(loadingFadeAnim, {
      toValue: 1,
      duration: 400,
      delay: 900, // Start shortly after subtitle
      useNativeDriver: true,
    });

    // Modern breathing pulse effect
    const createBreathingPulse = () => {
      return Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ]);
    };

    // Start entrance sequence - all animations start together with staggered delays
    Animated.parallel([
      logoAppear,
      logoFloat,
      titleReveal,
      subtitleGlide,
      loadingAppear,
    ]).start(() => {
      // Start gentle breathing animation
      Animated.loop(createBreathingPulse()).start();

      // Start animated loading dots
      const createDotAnimation = (dotAnim, delay) => {
        return Animated.loop(
          Animated.sequence([
            Animated.timing(dotAnim, {
              toValue: 1,
              duration: 600,
              delay,
              useNativeDriver: true,
            }),
            Animated.timing(dotAnim, {
              toValue: 0.3,
              duration: 600,
              useNativeDriver: true,
            }),
          ])
        );
      };

      createDotAnimation(dot1Anim, 0).start();
      createDotAnimation(dot2Anim, 200).start();
      createDotAnimation(dot3Anim, 400).start();
    });
  }, []);

  const logoFloatInterpolate = logoRotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });

  const logoScaleInterpolate = logoScaleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1],
  });

  return (
    <LinearGradient colors={["#000428", "#004e92"]} style={styles.container}>
      {/* Background decorative elements */}
      <View style={styles.backgroundDecoration}>
        <View style={[styles.circle, styles.circle1]} />
        <View style={[styles.circle, styles.circle2]} />
        <View style={[styles.circle, styles.circle3]} />
      </View>

      {/* Main content */}
      <View style={styles.content}>
        {/* Logo container */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              transform: [
                { scale: Animated.multiply(logoScaleInterpolate, pulseAnim) },
                { translateY: logoFloatInterpolate },
              ],
            },
          ]}
        >
          <Text style={styles.rupeeSymbol}>₹</Text>
        </Animated.View>

        {/* App title */}
        <Animated.View
          style={[
            styles.titleContainer,
            {
              opacity: titleFadeAnim,
            },
          ]}
        >
          <Text style={styles.appTitle}>FINLEAD</Text>
          <View style={styles.titleUnderline} />
        </Animated.View>

        {/* Subtitle */}
        <Animated.View
          style={[
            styles.subtitleContainer,
            {
              opacity: titleFadeAnim,
              transform: [{ translateY: subtitleSlideAnim }],
            },
          ]}
        >
          <Text style={styles.subtitle}>Your Smart Financial Companion</Text>
        </Animated.View>

        {/* Loading indicator */}
        <Animated.View
          style={[
            styles.loadingContainer,
            {
              opacity: loadingFadeAnim,
            },
          ]}
        >
          <View style={styles.loadingDots}>
            <Animated.View style={[styles.dot, { opacity: dot1Anim }]} />
            <Animated.View style={[styles.dot, { opacity: dot2Anim }]} />
            <Animated.View style={[styles.dot, { opacity: dot3Anim }]} />
          </View>
          <Text style={styles.loadingText}>Loading...</Text>
        </Animated.View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Powered by AI • Secure • Smart</Text>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  backgroundDecoration: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },
  circle: {
    position: "absolute",
    borderRadius: 1000,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  circle1: {
    width: 200,
    height: 200,
    top: height * 0.1,
    right: -50,
  },
  circle2: {
    width: 150,
    height: 150,
    bottom: height * 0.2,
    left: -30,
  },
  circle3: {
    width: 100,
    height: 100,
    top: height * 0.3,
    left: width * 0.1,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  logoContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 40,
    borderWidth: 2,
    borderColor: "rgba(0, 175, 255, 0.3)",
    shadowColor: "#00AFFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  rupeeSymbol: {
    fontSize: 70,
    color: "#00AFFF",
    fontWeight: "bold",
    textAlign: "center",
    textShadowColor: "rgba(0, 175, 255, 0.5)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  titleContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  appTitle: {
    fontSize: 42,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: 8,
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  titleUnderline: {
    width: 100,
    height: 4,
    backgroundColor: "#00AFFF",
    marginTop: 10,
    borderRadius: 2,
  },
  subtitleContainer: {
    marginBottom: 60,
  },
  subtitle: {
    fontSize: 18,
    color: "rgba(255, 255, 255, 0.8)",
    textAlign: "center",
    fontWeight: "300",
    letterSpacing: 1,
  },
  loadingContainer: {
    alignItems: "center",
  },
  loadingDots: {
    flexDirection: "row",
    marginBottom: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#00AFFF",
    marginHorizontal: 6,
    shadowColor: "#00AFFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 5,
  },
  loadingText: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.7)",
    fontWeight: "400",
  },
  footer: {
    position: "absolute",
    bottom: 50,
    alignItems: "center",
  },
  footerText: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.5)",
    fontWeight: "300",
    letterSpacing: 1,
  },
});

export default SplashScreen;
