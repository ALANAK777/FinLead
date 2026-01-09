import React from "react";
import { createStackNavigator } from "@react-navigation/stack";
import SignInScreen from "../screens/auth/SignInScreen";
import SignUpScreen from "../screens/auth/SignUpScreen";
import CreateProfileScreen from "../screens/auth/CreateProfileScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";
import { navigationTransitions } from "../utils/animations";
import { advancedTransitions } from "../utils/navigationUtils";

const Stack = createStackNavigator();

/**
 * The AuthNavigator handles all screens related to the authentication flow.
 * It's a stack navigator, so users can move forward and backward between
 * sign-in, sign-up, and OTP verification.
 */
const AuthNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false, // Hides the default header for a cleaner, custom look
        cardStyle: { backgroundColor: "transparent" },
        // Enhanced smooth fade animation with scale for screen transitions
        ...advancedTransitions.fadeScale,
      }}
    >
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      {/* The CreateProfileScreen is shown after Google OAuth login for profile completion */}
      <Stack.Screen name="CreateProfile" component={CreateProfileScreen} />
    </Stack.Navigator>
  );
};

export default AuthNavigator;
