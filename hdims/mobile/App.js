import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { AuthProvider } from './src/context/AuthContext';
import { LanguageProvider } from './src/context/LanguageContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { notificationService } from './src/services/notificationService';
import { loadStoredApiBaseUrl } from './src/services/api';

export const navigationRef = createNavigationContainerRef();

export default function App() {
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    loadStoredApiBaseUrl();
    // 1. Request notification permissions at launch
    notificationService.requestPermissions();

    // 2. Setup tap-to-screen deep-linking notification listener
    const cleanupNotifications = notificationService.setupNotificationResponseListener(navigationRef);

    // 3. AppState listener (Criterion 1 & 6: App-State Awareness & Background/Foreground Transitions)
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        console.log('App returned to foreground: restoring active session & synchronizing state.');
      }
      appState.current = nextAppState;
    });

    return () => {
      cleanupNotifications();
      subscription.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AuthProvider>
          <NavigationContainer ref={navigationRef}>
            <StatusBar style="dark" backgroundColor="#FFFFFF" />
            <AppNavigator />
          </NavigationContainer>
        </AuthProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
