import React, { useEffect, useState } from 'react';
import { TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import * as Haptics from 'expo-haptics';
import { navigationRef } from '../services/navigation';

export const FloatingChatButton: React.FC = () => {
  const { colors } = useTheme();
  const [currentRouteName, setCurrentRouteName] = useState<string | null>(null);
  const scale = React.useRef(new Animated.Value(1)).current;
  
  useEffect(() => {
    // Initial check
    if (navigationRef.isReady()) {
      setCurrentRouteName(navigationRef.getCurrentRoute()?.name || null);
    }

    const unsubscribe = navigationRef.addListener('state', () => {
      const route = navigationRef.getCurrentRoute();
      setCurrentRouteName(route?.name || null);
    });

    return unsubscribe;
  }, []);

  // Don't show if route is not determined yet
  if (!currentRouteName) return null;

  // Don't show on Chat screen or Auth screens
  const hideOnScreens = ['Chat', 'Login', 'Register', 'Onboarding', 'ForgotPassword', 'Splash'];
  if (hideOnScreens.includes(currentRouteName)) return null;

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: 0.9,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (navigationRef.isReady()) {
      navigationRef.navigate('Chat');
    }
  };

  return (
    <Animated.View style={[styles.container, { transform: [{ scale }] }]}>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: colors.primary }]}
        onPress={handlePress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        activeOpacity={0.8}
      >
        <Ionicons name="chatbubble-ellipses" size={28} color="#FFF" />
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    zIndex: 999,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4.65,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  button: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
