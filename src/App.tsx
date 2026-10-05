import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './context/AuthContext';
import { MonthProvider } from './context/MonthContext';
import { RootNavigator } from './navigation/RootNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <MonthProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </MonthProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
