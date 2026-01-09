import "react-native-gesture-handler";
import React, { useState, useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import SafeAreaWrapper from "./src/components/common/SafeAreaWrapper";
import ErrorBoundary from "./src/components/common/ErrorBoundary";
import { AuthProvider, useAuth } from "./src/contexts/AuthContext";
import { ProfileProvider, useProfile } from "./src/contexts/ProfileContext";
import AuthNavigator from "./src/navigation/AuthNavigator";
import AppNavigator from "./src/navigation/AppNavigator";
import SplashScreen from "./src/screens/SplashScreen";
import OnboardingScreen from "./src/screens/OnboardingScreen";
import ModeSelectionScreen from "./src/screens/ModeSelectionScreen";
import ProModeSetupScreen from "./src/screens/ProModeSetupScreen";
import { StatusBar } from "expo-status-bar";
import { StatusBar as RNStatusBar } from "react-native";
import { autoModeSwitchService } from "./src/services/autoModeSwitchService";

// The main router component
const AppRouter = () => {
  const { session, loading: authLoading, refreshUserProfile } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const [showOnboarding, setShowOnboarding] = useState(null); // null, true, or false
  const [showSplash, setShowSplash] = useState(true);

  // Add minimum splash screen display time
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 4500); // Increased from 3 seconds to 4.5 seconds

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      try {
        const value = await AsyncStorage.getItem("@viewedOnboarding");
        if (value === null) {
          setShowOnboarding(true);
        } else {
          setShowOnboarding(false);
        }
      } catch (err) {
        setShowOnboarding(true); // Show onboarding if there's an error
      }
    };
    checkOnboardingStatus();
  }, []);

  // Check for mode switches when app becomes active
  useEffect(() => {
    const handleAppStateChange = async (nextAppState) => {
      if (nextAppState === "active" && session?.user) {
        // Check if user has scheduled mode switches when app becomes active
        const wasProcessed = await autoModeSwitchService.checkUserModeSwitch(
          session.user.id
        );
        if (wasProcessed) {
          // Refresh profile to reflect the mode change
          await refreshUserProfile();
        }
      }
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );
    return () => subscription?.remove();
  }, [session, refreshUserProfile]);

  const handleOnboardingDone = async () => {
    try {
      await AsyncStorage.setItem("@viewedOnboarding", "true");
      setShowOnboarding(false);
    } catch (err) {
      console.error("Error saving onboarding status", err);
    }
  };

  // Show a splash screen while checking auth and onboarding status OR for minimum time
  if (authLoading || profileLoading || showOnboarding === null || showSplash) {
    return <SplashScreen />;
  }

  // If it's a new user, show the onboarding flow
  if (showOnboarding) {
    return <OnboardingScreen onDone={handleOnboardingDone} />;
  }

  // Once onboarding is done, proceed with the normal auth flow
  if (session && session.user) {
    // Check if user needs to select app mode (new users without mode)
    if (!profile?.app_mode) {
      return <ModeSelectionScreen />;
    }

    // Check if user selected pro mode but hasn't completed setup
    if (profile?.app_mode === "pro" && !profile?.pro_setup_completed) {
      return <ProModeSetupScreen />;
    }

    return <AppNavigator />;
  }

  return <AuthNavigator />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaWrapper>
        <AuthProvider>
          <ProfileProvider>
            <NavigationContainer>
              {StatusBar ? (
                <StatusBar style="light" />
              ) : (
                <RNStatusBar barStyle="light-content" backgroundColor="#0A192F" />
              )}
              <AppRouter />
            </NavigationContainer>
          </ProfileProvider>
        </AuthProvider>
      </SafeAreaWrapper>
    </ErrorBoundary>
  );
}
