import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { theme } from '../utils/constants';
import { withTabTransition, withCustomTabTransition } from './withTabTransition';

// Import screens
import SettingsMainScreen from '../screens/SettingsMainScreen';
import ProxySettingsScreen from '../screens/ProxySettingsScreen';
import AdvancedSettingsScreen from '../screens/AdvancedSettingsScreen';

export type SettingsTabStackParamList = {
  SettingsMain: undefined;
  ProxySettings: undefined;
  AdvancedSettings: undefined;
};

const Stack = createStackNavigator<SettingsTabStackParamList>();

// Enhanced screens with smooth tab transitions
const AnimatedSettingsMainScreen = withTabTransition(SettingsMainScreen);
const AnimatedProxySettingsScreen = withCustomTabTransition(ProxySettingsScreen, {
  duration: 300,
  slideDistance: 30,
  scaleRange: [0.95, 1],
});
const AnimatedAdvancedSettingsScreen = withCustomTabTransition(AdvancedSettingsScreen, {
  duration: 320,
  slideDistance: 35,
  scaleRange: [0.94, 1],
});

export const SettingsTabStack: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="SettingsMain"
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
        name="SettingsMain"
        component={AnimatedSettingsMainScreen}
        options={{
          title: 'Settings',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="ProxySettings"
        component={AnimatedProxySettingsScreen}
        options={{
          title: 'Proxy Settings',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="AdvancedSettings"
        component={AnimatedAdvancedSettingsScreen}
        options={{
          title: 'Advanced Settings',
          headerShown: true,
        }}
      />
    </Stack.Navigator>
  );
};