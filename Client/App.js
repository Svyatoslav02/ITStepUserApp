import 'react-native-gesture-handler';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import MainPage from './pages/MainPage';
import PlaceDetails from './pages/PlaceDetails';
import Contacts from './pages/Contacts';
import DayPlan from './pages/DayPlan';
import DayPlans from './pages/DayPlans';
import CitySelectScreen from './pages/CitySelectScreen';
import SuggestPlace from './pages/SuggestPlace';
import AppContext from './AppContext';
import lightTheme from './theme';
import useUserLocation from './services/useUserLocation';
import useDayPlan from './services/useDayPlan';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCities } from './services/cityService';
import { LoadingState } from './pages/components/StateViews';
import {
  loadSavedPlacesByCity,
  loadSavedPlaceIds,
  saveSavedPlacesByCity,
  saveSavedPlaceIds,
} from './services/savedPlacesStorage';

const Stack = createStackNavigator();
const SELECTED_CITY_KEY = 'selectedCity';
const DEFAULT_CITY = 'Івано-Франківськ';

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

export default function App() {
  const userLocation = useUserLocation();
  const [fontsLoaded, fontError] = useFonts({
    RobotoCondensedBlack: require('@expo-google-fonts/roboto-condensed/900Black/RobotoCondensed_900Black.ttf'),
    RobotoRegular: require('@expo-google-fonts/roboto/400Regular/Roboto_400Regular.ttf'),
  });
  const [savedPlacesByCity, setSavedPlacesByCity] = useState({});
  const [isSavedPlacesReady, setIsSavedPlacesReady] = useState(false);
  const [canPersistSavedPlaces, setCanPersistSavedPlaces] = useState(false);
  const [savedPlacesError, setSavedPlacesError] = useState(false);
  const [isRetryingSavedPlaces, setIsRetryingSavedPlaces] = useState(false);
  const savedPlacesWriteQueue = useRef(Promise.resolve());
  const {
    plans: dayPlans,
    isReady: isDayPlanReady,
    storageError: dayPlanStorageError,
    createPlan: createDayPlan,
    deletePlan: deleteDayPlan,
    addStopToPlan: addDayPlanStopToPlan,
    removeStopFromPlan: removeDayPlanStopFromPlan,
    moveStopInPlan: moveDayPlanStopInPlan,
    updateVisitMinutesInPlan: updateDayPlanVisitMinutesInPlan,
  } = useDayPlan();
  const [selectedCity, setSelectedCityState] = useState(null);
  const [isCityReady, setIsCityReady] = useState(false);
  const likedPlaces = useMemo(
    () => new Set(savedPlacesByCity[selectedCity || DEFAULT_CITY] || []),
    [savedPlacesByCity, selectedCity]
  );
  useEffect(() => {
    let isActive = true;
    Promise.all([AsyncStorage.getItem(SELECTED_CITY_KEY), getCities()])
      .then(([storedCity, cities]) => {
        if (!isActive) return;
        setSelectedCityState(cities.includes(storedCity) ? storedCity : null);
        setIsCityReady(true);
      })
      .catch(() => { if (isActive) setIsCityReady(true); });
    return () => { isActive = false; };
  }, []);
  const restoreSavedPlaces = useCallback(async ({ isRetry = false } = {}) => {
    setSavedPlacesError(false);
    if (isRetry) setIsRetryingSavedPlaces(true);

    try {
      const [savedIds, placesByCity, cities] = await Promise.all([
        loadSavedPlaceIds(),
        loadSavedPlacesByCity(),
        getCities(),
      ]);
      const legacyCity = cities.includes(DEFAULT_CITY) ? DEFAULT_CITY : cities[0];
      if (savedIds.length && legacyCity && !placesByCity[legacyCity]) {
        placesByCity[legacyCity] = savedIds;
      }
      setSavedPlacesByCity(placesByCity);
      setCanPersistSavedPlaces(true);
    } catch (error) {
      console.error('Невдалося завантажити збережені місця:', error);
      setSavedPlacesError(true);
    } finally {
      setIsSavedPlacesReady(true);
      if (isRetry) setIsRetryingSavedPlaces(false);
    }
  }, []);
  useEffect(() => {
    restoreSavedPlaces();
  }, [restoreSavedPlaces]);
  const retrySavedPlaces = useCallback(
    () => restoreSavedPlaces({ isRetry: true }),
    [restoreSavedPlaces]
  );
  useEffect(() => {
    if (!canPersistSavedPlaces || !isCityReady) return;

    const savedIds = [...likedPlaces];

    savedPlacesWriteQueue.current = savedPlacesWriteQueue.current
      .catch(() => undefined)
      .then(() => saveSavedPlacesByCity(savedPlacesByCity))
      .then(() => saveSavedPlaceIds(savedIds))
      .catch((error) => {
        console.error('Невдалося зберегти збережені місця:', error);
      });
  }, [likedPlaces, savedPlacesByCity, canPersistSavedPlaces, isCityReady]);
  const setLikedPlaces = useCallback((updater, cityOverride = selectedCity) => {
    const city = cityOverride || DEFAULT_CITY;
    setSavedPlacesByCity((current) => {
      const existingIds = new Set(current[city] || []);
      const nextIds = typeof updater === 'function' ? updater(existingIds) : updater;
      const normalizedIds = [...new Set(nextIds || [])];
      if (
        normalizedIds.length === existingIds.size &&
        normalizedIds.every((id) => existingIds.has(id))
      ) return current;
      return { ...current, [city]: normalizedIds };
    });
  }, [selectedCity]);
  const setSelectedCity = useCallback(async (city) => {
    await AsyncStorage.setItem(SELECTED_CITY_KEY, city);
    setSelectedCityState(city);
  }, []);
  const theme = useMemo(() => fontsLoaded ? lightTheme : {
    ...lightTheme,
    fonts: { heading: undefined, body: undefined },
  }, [fontsLoaded]);
  const contextValue = useMemo(() => ({
    likedPlaces,
    savedPlacesByCity,
    setLikedPlaces,
    userLocation,
    savedPlacesError,
    isRetryingSavedPlaces,
    retrySavedPlaces,
    dayPlans,
    createDayPlan,
    deleteDayPlan,
    dayPlanStorageError,
    addDayPlanStopToPlan,
    removeDayPlanStopFromPlan,
    moveDayPlanStopInPlan,
    updateDayPlanVisitMinutesInPlan,
    selectedCity,
    setSelectedCity,
    theme,
  }), [
    addDayPlanStopToPlan,
    dayPlans,
    createDayPlan,
    deleteDayPlan,
    dayPlanStorageError,
    likedPlaces,
    savedPlacesByCity,
    savedPlacesError,
    isRetryingSavedPlaces,
    retrySavedPlaces,
    moveDayPlanStopInPlan,
    removeDayPlanStopFromPlan,
    selectedCity,
    setSelectedCity,
    theme,
    userLocation,
    updateDayPlanVisitMinutesInPlan,
  ]);

  return (
    <SafeAreaProvider>
      <AppContext.Provider value={contextValue}>
        {!isCityReady || !isSavedPlacesReady || !isDayPlanReady || (!fontsLoaded && !fontError) ? (
          <View style={[styles.container, styles.loading, { backgroundColor: theme.bg }]}>
            <LoadingState message="Підготовка застосунку…" theme={theme} />
          </View>
        ) : (
          <NavigationContainer theme={navigationTheme}>
            <Stack.Navigator
              initialRouteName={selectedCity ? 'Main' : 'CitySelect'}
              screenOptions={{ headerShown: false, headerMode: 'float' }}
            >
              <Stack.Screen name="CitySelect" component={CitySelectScreen} />
              <Stack.Screen name="Main" component={MainPage} initialParams={{ city: selectedCity }} />
              <Stack.Screen name="PlaceDetails" component={PlaceDetails} />
              <Stack.Screen name="Contacts" component={Contacts} />
              <Stack.Screen name="PlanDetails" component={DayPlan} />
              <Stack.Screen name="DayPlans" component={DayPlans} />
              <Stack.Screen name="SuggestPlace" component={SuggestPlace} />
            </Stack.Navigator>
          </NavigationContainer>
        )}
      </AppContext.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { alignItems: 'center', justifyContent: 'center' },
});
