import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { StyleSheet, View } from 'react-native';
import { useFonts } from 'expo-font';
import AsyncStorage from '@react-native-async-storage/async-storage';

import AppContext from '../context/AppContext';
import lightTheme from '../../shared/theme/theme';

import useUserLocation from '../../features/location/hooks/useUserLocation';
import useDayPlans from '../../features/dayPlans/hooks/useDayPlans';

import { getCities } from '../../features/cities/services/cityService';

import {
  loadSavedPlacesByCity,
  loadSavedPlaceIds,
  saveSavedPlacesByCity,
  saveSavedPlaceIds,
} from '../../features/favorites/services/savedPlacesStorage';

import { LoadingState } from '../../shared/components/StateViews';

const SELECTED_CITY_KEY = 'selectedCity';
const DEFAULT_CITY = 'Івано-Франківськ';

export default function AppProvider({ children }) {
  const [fontsLoaded, fontError] = useFonts({
    RobotoCondensedBlack: require('@expo-google-fonts/roboto-condensed/900Black/RobotoCondensed_900Black.ttf'),
    RobotoRegular: require('@expo-google-fonts/roboto/400Regular/Roboto_400Regular.ttf'),
  });

  const userLocation = useUserLocation();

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
  } = useDayPlans();

  const [selectedCity, setSelectedCityState] = useState(null);
  const [isCityReady, setIsCityReady] = useState(false);

  const likedPlaces = useMemo(
    () => new Set(savedPlacesByCity[selectedCity || DEFAULT_CITY] || []),
    [savedPlacesByCity, selectedCity]
  );

  useEffect(() => {
    let isActive = true;

    Promise.all([
      AsyncStorage.getItem(SELECTED_CITY_KEY),
      getCities(),
    ])
      .then(([storedCity, cities]) => {
        if (!isActive) return;

        setSelectedCityState(
          cities.includes(storedCity) ? storedCity : null
        );

        setIsCityReady(true);
      })
      .catch((error) => {
        console.error('Не вдалося відновити вибране місто:', error);

        if (isActive) {
          setIsCityReady(true);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const restoreSavedPlaces = useCallback(async ({ isRetry = false } = {}) => {
    setSavedPlacesError(false);

    if (isRetry) {
      setIsRetryingSavedPlaces(true);
    }

    try {
      const [savedIds, placesByCity, cities] = await Promise.all([
        loadSavedPlaceIds(),
        loadSavedPlacesByCity(),
        getCities(),
      ]);

      const legacyCity = cities.includes(DEFAULT_CITY)
        ? DEFAULT_CITY
        : cities[0];

      if (savedIds.length && legacyCity && !placesByCity[legacyCity]) {
        placesByCity[legacyCity] = savedIds;
      }

      setSavedPlacesByCity(placesByCity);
      setCanPersistSavedPlaces(true);
    } catch (error) {
      console.error('Не вдалося завантажити збережені місця:', error);
      setSavedPlacesError(true);
    } finally {
      setIsSavedPlacesReady(true);

      if (isRetry) {
        setIsRetryingSavedPlaces(false);
      }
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
        console.error('Не вдалося зберегти збережені місця:', error);
      });
  }, [
    likedPlaces,
    savedPlacesByCity,
    canPersistSavedPlaces,
    isCityReady,
  ]);

  const setLikedPlaces = useCallback(
    (updater, cityOverride = selectedCity) => {
      const city = cityOverride || DEFAULT_CITY;

      setSavedPlacesByCity((current) => {
        const existingIds = new Set(current[city] || []);

        const nextIds = typeof updater === 'function'
          ? updater(existingIds)
          : updater;

        const normalizedIds = [...new Set(nextIds || [])];

        if (
          normalizedIds.length === existingIds.size &&
          normalizedIds.every((id) => existingIds.has(id))
        ) {
          return current;
        }

        return {
          ...current,
          [city]: normalizedIds,
        };
      });
    },
    [selectedCity]
  );

  const setSelectedCity = useCallback(async (city) => {
    await AsyncStorage.setItem(SELECTED_CITY_KEY, city);
    setSelectedCityState(city);
  }, []);

  const theme = useMemo(
    () => fontsLoaded
      ? lightTheme
      : {
          ...lightTheme,
          fonts: {
            heading: undefined,
            body: undefined,
          },
        },
    [fontsLoaded]
  );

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
  ]);

  const isAppReady =
    isCityReady &&
    isSavedPlacesReady &&
    isDayPlanReady &&
    (fontsLoaded || fontError);

  return (
    <AppContext.Provider value={contextValue}>
      {!isAppReady ? (
        <View style={[styles.container, { backgroundColor: theme.bg }]}>
          <LoadingState
            message="Підготовка застосунку…"
            theme={theme}
          />
        </View>
      ) : children}
    </AppContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});