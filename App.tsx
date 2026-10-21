import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, StatusBar, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { ThemeProvider } from './src/context/ThemeContext';
import { ToastProvider } from './src/context/ToastContext';
import AppNavigator from './src/navigation/AppNavigator';
import { Toast } from './src/components/Toast';
import { OfflineBar } from './src/components/OfflineBar';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { FloatingChatButton } from './src/components/FloatingChatButton';
import { useNotifications } from './src/hooks/useNotifications';
import { navigationRef } from './src/services/navigation';
import { useGamificationStore } from './src/store/gamificationStore';
import BadgeCelebration from './src/components/BadgeCelebration';
import LevelUpCelebration from './src/components/LevelUpCelebration';

const linking = {
  prefixes: ['cediwise://'],
  config: {
    screens: {
      MainTabs: 'home',
      ReceivedMoney: 'received-money',
      Chat: 'chat',
      Stats: 'stats',
      Settings: 'settings',
      Debt: 'debt',
      Emergency: 'emergency',
    },
  },
};

export default function App() {
  const [isReady, setIsReady] = useState(false);

  const { permissionGranted } = useNotifications();
  const { pendingBadges, showLevelUp, levelUpDetails, dismissBadgeCelebration, dismissLevelUp } = useGamificationStore();

  useEffect(() => {
    // Simulate loading/initialization
    const timer = setTimeout(() => setIsReady(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const [navReady, setNavReady] = useState(false);

  if (!isReady) {
    return (
      <View style={styles.splash}>
        <StatusBar barStyle="light-content" backgroundColor="#2D8A4E" />
        <Text style={styles.splashEmoji}>🇬🇭</Text>
        <Text style={styles.splashTitle}>CEDI WISE</Text>
        <Text style={styles.splashSubtitle}>Your Money. Your Future. Your Rules.</Text>
        <ActivityIndicator color="#F4C430" size="small" style={{ marginTop: 40 }} />
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <ToastProvider>
            <NavigationContainer 
              ref={navigationRef}
              linking={linking}
              onReady={() => setNavReady(true)}
            >
              <View style={{ flex: 1 }}>
                <AppNavigator />
                {navReady && <FloatingChatButton />}
              </View>
              <Toast />
              <OfflineBar />
              {pendingBadges.length > 0 && (
                <BadgeCelebration 
                  badge={pendingBadges[0]} 
                  onDismiss={dismissBadgeCelebration} 
                />
              )}
              {showLevelUp && levelUpDetails && (
                <LevelUpCelebration 
                  level={levelUpDetails}
                  onDismiss={dismissLevelUp}
                />
              )}
            </NavigationContainer>
          </ToastProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: '#2D8A4E', alignItems: 'center', justifyContent: 'center' },
  splashEmoji: { fontSize: 80, marginBottom: 16 },
  splashTitle: { fontSize: 36, fontWeight: '900', color: '#F4C430', letterSpacing: 4 },
  splashSubtitle: { fontSize: 16, color: '#FFFFFF', marginTop: 8, opacity: 0.9 },
});
