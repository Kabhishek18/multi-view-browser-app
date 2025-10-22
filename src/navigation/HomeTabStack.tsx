import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import HomeScreen from '../screens/HomeScreen';
import { withTabTransition } from './withTabTransition';

const Stack = createStackNavigator();

// Enhanced HomeScreen with smooth tab transitions
const AnimatedHomeScreen = withTabTransition(HomeScreen);

export const HomeTabStack: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false, // Remove navigation header as required
        // Add smooth screen transitions within the stack
        cardStyleInterpolator: ({ current, layouts }) => {
          return {
            cardStyle: {
              transform: [
                {
                  translateX: current.progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [layouts.screen.width, 0],
                  }),
                },
              ],
            },
          };
        },
        transitionSpec: {
          open: {
            animation: 'timing',
            config: {
              duration: 250,
              useNativeDriver: true,
            },
          },
          close: {
            animation: 'timing',
            config: {
              duration: 200,
              useNativeDriver: true,
            },
          },
        },
      }}
    >
      <Stack.Screen 
        name="HomeMain" 
        component={AnimatedHomeScreen}
        options={{
          title: 'Home',
        }}
      />
    </Stack.Navigator>
  );
};