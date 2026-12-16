import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './context/AuthContext';
import { MonthProvider } from './context/MonthContext';
import { NotificationProvider } from './context/NotificationContext';
import { RootNavigator } from './navigation/RootNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NotificationProvider>
          <MonthProvider>
            <StatusBar style="dark" />
            <RootNavigator />
          </MonthProvider>
        </NotificationProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
