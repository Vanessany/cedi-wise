import * as React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import NetWorthScreen from '../screens/wealth/NetWorthScreen';
import AssetScreen from '../screens/wealth/AssetScreen';
import WealthGoalsScreen from '../screens/wealth/WealthGoalsScreen';
import BusinessScreen from '../screens/wealth/BusinessScreen';
import PortfolioScreen from '../screens/invest/PortfolioScreen';
import EmergencyFundScreen from '../screens/emergency/EmergencyFundScreen';
import DebtScreen from '../screens/debt/DebtScreen';
import TrackScreen from '../screens/track/TrackScreen';
import CashBreakdownScreen from '../screens/wealth/CashBreakdownScreen';
import SnapshotEntryScreen from '../screens/wealth/SnapshotEntryScreen';
import { useTheme } from '../ThemeContext';

const Stack = createStackNavigator();

export default function WealthNavigator() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerTitleStyle: { fontWeight: '800', fontSize: 18 },
        headerStyle: { 
          backgroundColor: colors.background, 
          elevation: 0, 
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: colors.border
        },
        headerTintColor: colors.text,
      }}
    >
      <Stack.Screen 
        name="NetWorthHome" 
        component={NetWorthScreen} 
        options={{ title: 'Wealth Center' }}
      />
      <Stack.Screen 
        name="AssetList" 
        component={AssetScreen} 
        options={{ title: 'Assets' }}
      />
      <Stack.Screen 
        name="WealthGoals" 
        component={WealthGoalsScreen} 
        options={{ title: 'Wealth Goals' }}
      />
      <Stack.Screen 
        name="BusinessHub" 
        component={BusinessScreen} 
        options={{ title: 'Business Tracker' }}
      />
      <Stack.Screen 
        name="Portfolio" 
        component={PortfolioScreen} 
        options={{ title: 'Portfolio' }}
      />
      <Stack.Screen 
        name="Emergency" 
        component={EmergencyFundScreen} 
        options={{ title: 'Emergency Fund' }}
      />
      <Stack.Screen 
        name="Debt" 
        component={DebtScreen} 
        options={{ title: 'Debt Tracker' }}
      />
      <Stack.Screen 
        name="CashBreakdown" 
        component={CashBreakdownScreen} 
        options={{ title: 'Liquid Cash' }}
      />
      <Stack.Screen 
        name="SnapshotEntry" 
        component={SnapshotEntryScreen} 
        options={{ title: 'New Snapshot', presentation: 'transparentModal', headerShown: false }}
      />
    </Stack.Navigator>
  );
}
