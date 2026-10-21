import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, StatusBar, ActivityIndicator } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../hooks/useAuth';
import { useUserStore } from '../store/userStore';

import AuthNavigator from './AuthNavigator';
import OnboardingFlow from '../screens/onboarding/OnboardingFlow';
import MainNavigator from './MainNavigator';
import BudgetSetupScreen from '../screens/budget/BudgetSetupScreen';
import WealthNavigator from './WealthNavigator';
import EmergencyFundScreen from '../screens/emergency/EmergencyFundScreen';
import TitheScreen from '../screens/tithe/TitheScreen';
import GameSetupScreen from '../screens/game/GameSetupScreen';
import GamePlayScreen from '../screens/game/GamePlayScreen';
import GameResultScreen from '../screens/game/GameResultScreen';
import LearnScreen from '../screens/learn/LearnScreen';
import QuizScreen from '../screens/learn/QuizScreen';
import PortfolioScreen from '../screens/invest/PortfolioScreen';
import InvestmentSimulator from '../screens/invest/InvestmentSimulator';
import WealthScreen from '../screens/wealth/WealthScreen';
import ChatScreen from '../screens/chat/ChatScreen';
import DebtScreen from '../screens/debt/DebtScreen';
import MealPlannerScreen from '../screens/meals/MealPlannerScreen';
import PeerPressureScreen from '../screens/pressure/PeerPressureScreen';
import SideHustleScreen from '../screens/hustle/SideHustleScreen';
import FutureMeScreen from '../screens/hustle/FutureMeScreen';
import ChallengeScreen from '../screens/challenge/ChallengeScreen';
import ReceivedMoneyScreen from '../screens/income/ReceivedMoneyScreen';
import StatsScreen from '../screens/stats/StatsScreen';
import GradeDetailScreen from '../screens/stats/GradeDetailScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import SurvivalScreen from '../screens/survival/SurvivalScreen';
import BuddyScreen from '../screens/buddy/BuddyScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import BadgesScreen from '../screens/profile/BadgesScreen';

const Stack = createNativeStackNavigator();

function SplashScreen() {
  return (
    <View style={styles.splash}>
      <StatusBar barStyle="light-content" backgroundColor="#2D8A4E" />
      <Text style={styles.splashEmoji}>🇬🇭</Text>
      <Text style={styles.splashTitle}>CEDI WISE</Text>
      <ActivityIndicator color="#F4C430" size="small" style={{ marginTop: 24 }} />
    </View>
  );
}

export default function AppNavigator() {
  const { user, session, loading: authLoading } = useAuth();
  const { isOnboarded, checkOnboardingStatus, setUser } = useUserStore();
  const [onboardingChecked, setOnboardingChecked] = useState(false);

  useEffect(() => {
    checkOnboardingStatus().then(() => setOnboardingChecked(true));
  }, []);

  useEffect(() => {
    if (user) {
      setUser(user);
      // If user has a monthly_allowance, they've already onboarded in the past
      if (user.monthly_allowance > 0 && !isOnboarded) {
        useUserStore.getState().completeOnboarding();
      }
    }
  }, [user, isOnboarded]);

  if (authLoading || !onboardingChecked) return <SplashScreen />;

  if (!session) return <AuthNavigator />;

  if (!isOnboarded) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="OnboardingFlow" component={OnboardingFlow} />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainNavigator} />
      {/* Global screens */}
      <Stack.Screen name="BudgetSplit" component={BudgetSetupScreen} />
      <Stack.Screen name="Emergency"  component={EmergencyFundScreen} />
      <Stack.Screen name="Tithe"      component={TitheScreen} />
      <Stack.Screen name="GameSetup"  component={GameSetupScreen} />
      <Stack.Screen name="GamePlay"   component={GamePlayScreen} />
      <Stack.Screen name="GameResult" component={GameResultScreen} />
      <Stack.Screen name="Learn"      component={LearnScreen} />
      <Stack.Screen name="Quiz"       component={QuizScreen} />
      <Stack.Screen name="Invest"     component={PortfolioScreen} />
      <Stack.Screen name="Simulator"  component={InvestmentSimulator} />
      <Stack.Screen name="Chat"       component={ChatScreen} />
      <Stack.Screen name="Debt"       component={DebtScreen} />
      <Stack.Screen name="Meals"      component={MealPlannerScreen} />
      <Stack.Screen name="Pressure"   component={PeerPressureScreen} />
      <Stack.Screen name="Wealth"     component={WealthNavigator} />
      <Stack.Screen name="WealthTab"  component={WealthNavigator} />
      <Stack.Screen name="Hustle"     component={SideHustleScreen} />
      <Stack.Screen name="FutureMe"   component={FutureMeScreen} />
      <Stack.Screen name="Challenges" component={ChallengeScreen} />
      <Stack.Screen name="ReceivedMoney" component={ReceivedMoneyScreen} />
      <Stack.Screen name="Stats" component={StatsScreen} />
      <Stack.Screen name="GradeDetail" component={GradeDetailScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="Survival" component={SurvivalScreen} />
      <Stack.Screen name="Buddy" component={BuddyScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Badges" component={BadgesScreen} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: '#2D8A4E', alignItems: 'center', justifyContent: 'center' },
  splashEmoji: { fontSize: 64, marginBottom: 12 },
  splashTitle: { fontSize: 40, fontWeight: '800', color: '#F4C430', letterSpacing: 6 },
});
