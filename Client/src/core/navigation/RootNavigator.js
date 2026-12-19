import React, { useContext } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';

import { createStackNavigator } from '@react-navigation/stack';

import AppContext from '../context/AppContext';
import lightTheme from '../../shared/theme/theme';

import MainTabsNavigator from './MainTabsNavigator';

import CitySelectScreen from '../../features/cities/screens/CitySelectScreen';
import PlaceDetailsScreen from '../../features/places/screens/PlaceDetailsScreen';
import FeedbackScreen from '../../features/feedback/screens/FeedbackScreen';
import DayPlanDetailsScreen from '../../features/dayPlans/screens/DayPlanDetailsScreen';
import SuggestPlaceScreen from '../../features/places/screens/SuggestPlaceScreen';

const Stack = createStackNavigator();

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: lightTheme.text,
    background: lightTheme.bg,
    card: lightTheme.card,
    text: lightTheme.text,
    border: lightTheme.border,
    notification: lightTheme.accent,
  },
};

export default function RootNavigator() {
  const { selectedCity } = useContext(AppContext);

  return (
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
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center' },
});
