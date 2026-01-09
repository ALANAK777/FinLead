import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import { Feather } from "@expo/vector-icons";
import { useProfile } from "../contexts/ProfileContext";
import { navigationTransitions } from "../utils/animations";
import {
  advancedTransitions,
  getTransitionForScreen,
} from "../utils/navigationUtils";

// Import all screens
import DashboardScreen from "../screens/main/DashboardScreen";
import TransactionsScreen from "../screens/main/TransactionsScreen";
import BudgetsScreen from "../screens/main/BudgetsScreen";
import GoalsScreen from "../screens/main/GoalsScreen";
import SettingsScreen from "../screens/main/SettingsScreen";
import ChatScreen from "../screens/main/ChatScreen";
import AddTransactionScreen from "../screens/main/AddTransactionScreen";
import CreateBudgetScreen from "../screens/main/CreateBudgetScreen";
import CreateGoalScreen from "../screens/main/CreateGoalScreen";
import VoiceInputScreen from "../screens/main/VoiceInputScreen";
import CameraInputScreen from "../screens/main/CameraInputScreen";
import PreviewTransactionScreen from "../screens/main/PreviewTransactionScreen";
import AddFundsScreen from "../screens/main/AddFundsScreen";
import ManageCategoriesScreen from "../screens/main/ManageCategoriesScreen";
import ExportDataScreen from "../screens/main/ExportDataScreen";
import AddCategoryBudgetScreen from "../screens/main/AddCategoryBudgetScreen";
import EditCategoryScreen from "../screens/main/EditCategoryScreen";
import EditCategoryBudgetScreen from "../screens/main/EditCategoryBudgetScreen";
// --- Import the new Notifications screen ---
import NotificationsScreen from "../screens/main/NotificationsScreen";
// --- Import the new Pro Mode screens ---
import PreviousMonthAnalysisScreen from "../screens/main/PreviousMonthAnalysisScreen";
import ModeSwitchScreen from "../screens/main/ModeSwitchScreen";
// --- Import the new Goal Management screens ---
import GoalTrackingScreen from "../screens/main/GoalTrackingScreen";
import GoalDistributionScreen from "../screens/main/GoalDistributionScreen";
import TransferFundsScreen from "../screens/main/TransferFundsScreen";
import ProModeSetupScreen from "../screens/ProModeSetupScreen";

const Tab = createBottomTabNavigator();
const MainStack = createStackNavigator();

const TabNavigator = () => {
  const { profile } = useProfile();
  const appMode = profile?.app_mode || "normal";

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === "Dashboard") iconName = "home";
          else if (route.name === "Transactions") iconName = "list";
          else if (route.name === "Budgets") iconName = "pie-chart";
          else if (route.name === "Goals") iconName = "target";

          return (
            <Feather name={iconName} size={focused ? 26 : 24} color={color} />
          );
        },
        tabBarStyle: {
          backgroundColor: "#0A192F",
          borderTopWidth: 0,
          height: 90,
          paddingBottom: 30,
          paddingTop: 10,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarActiveTintColor: "#00AFFF",
        tabBarInactiveTintColor: "#8899A6",
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
        },
        // Add smooth tab transitions
        tabBarHideOnKeyboard: true,
        tabBarVisibilityAnimationConfig: {
          show: {
            animation: "timing",
            config: {
              duration: 300,
            },
          },
          hide: {
            animation: "timing",
            config: {
              duration: 200,
            },
          },
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} />
      {appMode === "pro" && (
        <Tab.Screen name="Budgets" component={BudgetsScreen} />
      )}
      {appMode === "pro" && <Tab.Screen name="Goals" component={GoalsScreen} />}
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  return (
    <MainStack.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        ...getTransitionForScreen(route.name),
      })}
    >
      <MainStack.Screen name="MainTabs" component={TabNavigator} />

      {/* Modal Screens with enhanced modal transitions */}
      <MainStack.Screen
        name="AddTransaction"
        component={AddTransactionScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />
      <MainStack.Screen
        name="CreateBudget"
        component={CreateBudgetScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />
      <MainStack.Screen
        name="CreateGoal"
        component={CreateGoalScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />
      <MainStack.Screen
        name="VoiceInput"
        component={VoiceInputScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />
      <MainStack.Screen
        name="CameraInput"
        component={CameraInputScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />
      <MainStack.Screen
        name="PreviewTransaction"
        component={PreviewTransactionScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />
      <MainStack.Screen
        name="AddFunds"
        component={AddFundsScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />
      <MainStack.Screen
        name="AddCategoryBudget"
        component={AddCategoryBudgetScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />
      <MainStack.Screen
        name="EditCategory"
        component={EditCategoryScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />
      <MainStack.Screen
        name="EditCategoryBudget"
        component={EditCategoryBudgetScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />

      {/* Regular Full-Screen Pages with smooth parallax slide transitions */}
      <MainStack.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          ...advancedTransitions.slideParallax,
        }}
      />
      <MainStack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          ...advancedTransitions.slideParallax,
        }}
      />
      <MainStack.Screen
        name="ManageCategories"
        component={ManageCategoriesScreen}
        options={{
          ...advancedTransitions.slideParallax,
        }}
      />
      <MainStack.Screen
        name="ExportData"
        component={ExportDataScreen}
        options={{
          ...advancedTransitions.slideParallax,
        }}
      />
      {/* --- Add the new Notifications screen to the navigator --- */}
      <MainStack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          ...advancedTransitions.slideParallax,
        }}
      />

      {/* --- Add the new Pro Mode screens to the navigator --- */}
      <MainStack.Screen
        name="PreviousMonthAnalysis"
        component={PreviousMonthAnalysisScreen}
        options={{
          ...advancedTransitions.slideParallax,
        }}
      />
      <MainStack.Screen
        name="ModeSwitch"
        component={ModeSwitchScreen}
        options={{
          ...advancedTransitions.slideParallax,
        }}
      />
      <MainStack.Screen
        name="ProModeSetup"
        component={ProModeSetupScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />

      {/* Goal Management Screens */}
      <MainStack.Screen
        name="GoalTracking"
        component={GoalTrackingScreen}
        options={{
          presentation: "card",
          ...advancedTransitions.slideHorizontal,
        }}
      />
      <MainStack.Screen
        name="GoalDistribution"
        component={GoalDistributionScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />
      <MainStack.Screen
        name="TransferFunds"
        component={TransferFundsScreen}
        options={{
          presentation: "modal",
          ...advancedTransitions.modalBlur,
        }}
      />
    </MainStack.Navigator>
  );
};

export default AppNavigator;
