import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { theme } from '../utils/constants';
import { withTabTransition, withCustomTabTransition } from './withTabTransition';

// Import screens
import { PerformanceDashboardScreen } from '../screens/PerformanceDashboardScreen';
import { PerformanceSettingsScreen } from '../screens/PerformanceSettingsScreen';

export type PerformanceTabStackParamList = {
  PerformanceDashboard: undefined;
  PerformanceSettings: undefined;
};

const Stack = createStackNavigator<PerformanceTabStackParamList>();

// Enhanced screens with smooth tab transitions
const AnimatedPerformanceDashboardScreen = withTabTransition(PerformanceDashboardScreen);
const AnimatedPerformanceSettingsScreen = withCustomTabTransition(PerformanceSettingsScreen, {
  duration: 280,
  slideDistance: 25,
  scaleRange: [0.96, 1],
});

export const PerformanceTabStack: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="PerformanceDashboard"
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
          borderBottomWidth: 1,
          ...theme.elevation.low,
        },
        headerTintColor: theme.colors.text,
        headerTitleStyle: {
          ...theme.typography.h3,
          fontWeight: '600',
        },
        headerBackTitleVisible: false,
        cardStyle: {
          backgroundColor: theme.colors.background,
        },
      }}
    >
      <Stack.Screen
        name="PerformanceDashboard"
        component={AnimatedPerformanceDashboardScreen}
        options={{
          title: 'Performance',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="PerformanceSettings"
        component={AnimatedPerformanceSettingsScreen}
        options={{
          title: 'Performance Settings',
          headerShown: true,
        }}
      />
    </Stack.Navigator>
  );
};