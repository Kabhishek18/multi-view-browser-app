import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { theme } from '../utils/constants';
import { withTabTransition, withCustomTabTransition } from './withTabTransition';

// Import screens
import HistoryListScreen from '../screens/HistoryListScreen';
import HistoryDetailScreen from '../screens/HistoryDetailScreen';

// Stack parameter list
export type HistoryStackParamList = {
  HistoryList: undefined;
  HistoryDetail: { entryId: string };
};

const Stack = createStackNavigator<HistoryStackParamList>();

// Enhanced screens with smooth tab transitions
const AnimatedHistoryListScreen = withTabTransition(HistoryListScreen);
const AnimatedHistoryDetailScreen = withCustomTabTransition(HistoryDetailScreen, {
  duration: 300,
  slideDistance: 30,
  scaleRange: [0.95, 1],
});

export const HistoryTabStack: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="HistoryList"
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
          borderBottomWidth: 1,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: theme.colors.text,
        headerTitleStyle: {
          ...theme.typography.h3,
          color: theme.colors.text,
        },
        headerBackTitleVisible: false,
        cardStyle: {
          backgroundColor: theme.colors.background,
        },
      }}
    >
      <Stack.Screen
        name="HistoryList"
        component={AnimatedHistoryListScreen}
        options={{
          title: 'History',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="HistoryDetail"
        component={AnimatedHistoryDetailScreen}
        options={{
          title: 'History Details',
          headerShown: true,
        }}
      />
    </Stack.Navigator>
  );
};