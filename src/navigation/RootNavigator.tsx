import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { navigationRef } from './navigationRef';
import { FloatingGlassTabBar } from '../components/navigation/FloatingGlassTabBar';

// Screens
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { OnboardingScreen } from '../screens/auth/OnboardingScreen';
import { DashboardScreen } from '../screens/home/DashboardScreen';
import { ExpensesListScreen } from '../screens/expenses/ExpensesListScreen';
import { BudgetScreen } from '../screens/budget/BudgetScreen';
import { GoalsScreen } from '../screens/goals/GoalsScreen';
import { AICoachScreen } from '../screens/ai/AICoachScreen';
import { ReportsScreen } from '../screens/reports/ReportsScreen';
import { SavingsHistoryScreen } from '../screens/savings/SavingsHistoryScreen';
import { ProfileSettingsScreen } from '../screens/settings/ProfileSettingsScreen';
import { MarketMonitoringScreen } from '../screens/market/MarketMonitoringScreen';
import { TodoListScreen } from '../screens/todo/TodoListScreen';
import { NotificationsScreen } from '../screens/notifications/NotificationsScreen';
import { NotificationSettingsScreen } from '../screens/notifications/NotificationSettingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const MainTabNavigator = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingGlassTabBar {...props} />}
      screenOptions={{
        headerShown: false
      }}
    >
      <Tab.Screen name="Home" component={DashboardScreen} />
      <Tab.Screen name="Expenses" component={ExpensesListScreen} />
      <Tab.Screen name="Budget" component={BudgetScreen} />
      <Tab.Screen name="Goals" component={GoalsScreen} />
      <Tab.Screen name="AICoach" component={AICoachScreen} />
    </Tab.Navigator>
  );
};

export const RootNavigator = () => {
  const { isAuthenticated, onboardingCompleted, isLoading } = useAuth();
  const { onNavigationReady } = useNotifications();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.purple.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef} onReady={onNavigationReady} onStateChange={onNavigationReady}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {!isAuthenticated ? (
          // Auth Stack
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        ) : !onboardingCompleted ? (
          // Onboarding Flow
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          // Main App
          <>
            <Stack.Screen name="MainTabs" component={MainTabNavigator} />
            <Stack.Screen name="Reports" component={ReportsScreen} />
            <Stack.Screen name="Savings" component={SavingsHistoryScreen} />
            <Stack.Screen
              name="ProfileSettings"
              component={ProfileSettingsScreen}
            />
            <Stack.Screen
              name="MarketMonitoring"
              component={MarketMonitoringScreen}
            />
            <Stack.Screen
              name="TodoList"
              component={TodoListScreen}
            />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
