import { useNavigation } from "@react-navigation/native";
import {
  navigateWithTransition,
  goBackWithTransition,
  replaceWithTransition,
  resetWithTransition,
} from "../utils/navigationUtils";

/**
 * Custom hook for smooth navigation transitions
 * Provides enhanced navigation methods with smooth animations
 */
export const useSmoothNavigation = () => {
  const navigation = useNavigation();

  const navigateSmooth = (
    screenName,
    params = {},
    animationType = "default"
  ) => {
    return navigateWithTransition(
      navigation,
      screenName,
      params,
      animationType
    );
  };

  const goBackSmooth = (animationType = "default") => {
    return goBackWithTransition(navigation, animationType);
  };

  const replaceSmooth = (screenName, params = {}) => {
    return replaceWithTransition(navigation, screenName, params);
  };

  const resetSmooth = (screenName, params = {}) => {
    return resetWithTransition(navigation, screenName, params);
  };

  const navigateToModal = (screenName, params = {}) => {
    return navigation.navigate(screenName, params);
  };

  const closeModal = () => {
    return navigation.goBack();
  };

  // Helper methods for common navigation patterns
  const navigateToTab = (tabName) => {
    return navigation.navigate("MainTabs", { screen: tabName });
  };

  const navigateToAuth = (screenName = "SignIn") => {
    return resetSmooth(screenName);
  };

  const navigateToMain = () => {
    return resetSmooth("MainTabs");
  };

  return {
    // Enhanced navigation methods
    navigateSmooth,
    goBackSmooth,
    replaceSmooth,
    resetSmooth,

    // Modal navigation
    navigateToModal,
    closeModal,

    // Helper methods
    navigateToTab,
    navigateToAuth,
    navigateToMain,

    // Original navigation object for compatibility
    navigation,
  };
};

export default useSmoothNavigation;
