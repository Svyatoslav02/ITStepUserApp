import React, { useContext } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';

import {
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';

import { createStackNavigator } from '@react-navigation/stack';

import AppContext from '../context/AppContext';

import MainTabsNavigator from './MainTabsNavigator';

import CitySelectScreen from '../../features/cities/screens/CitySelectScreen';
import PlaceDetailsScreen from '../../features/places/screens/PlaceDetailsScreen';
import FeedbackScreen from '../../features/feedback/screens/FeedbackScreen';
import DayPlanDetailsScreen from '../../features/dayPlans/screens/DayPlanDetailsScreen';
import SuggestPlaceScreen from '../../features/places/screens/SuggestPlaceScreen';

const Stack = createStackNavigator();

export default function RootNavigator() {
  const { selectedCity, theme } = useContext(AppContext);
  const navigationTheme = {
    ...DefaultTheme,
    dark: theme.dark,
    colors: {
      ...DefaultTheme.colors,
      primary: theme.text,
      background: theme.bg,
      card: theme.card,
      text: theme.text,
      border: theme.border,
      notification: theme.accent,
    },
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} backgroundColor={theme.bg} />
      <NavigationContainer theme={navigationTheme}>
        <View style={styles.viewport}>
          <Stack.Navigator
            initialRouteName={selectedCity ? 'Main' : 'CitySelect'}
            screenOptions={{
              headerShown: false,
              headerMode: 'float',
            }}
          >
            <Stack.Screen
              name="CitySelect"
              component={CitySelectScreen}
            />

            <Stack.Screen
              name="Main"
              component={MainTabsNavigator}
              initialParams={{ city: selectedCity }}
            />

            <Stack.Screen
              name="PlaceDetails"
              component={PlaceDetailsScreen}
            />

            <Stack.Screen
              name="Contacts"
              component={FeedbackScreen}
            />

            <Stack.Screen
              name="PlanDetails"
              component={DayPlanDetailsScreen}
            />

            <Stack.Screen
              name="SuggestPlace"
              component={SuggestPlaceScreen}
            />
          </Stack.Navigator>
        </View>
      </NavigationContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center' },
});
