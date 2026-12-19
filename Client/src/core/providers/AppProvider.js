import { useLanguage } from '../i18n/LanguageProvider';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { StyleSheet, useColorScheme, View } from 'react-native';
import { useFonts } from 'expo-font';
import AsyncStorage from '@react-native-async-storage/async-storage';

import AppContext from '../context/AppContext';
import useStoredCollection from '../../shared/storage/useStoredCollection';
import lightTheme, { darkTheme } from '../../shared/theme/theme';

import useUserLocation from '../../features/location/hooks/useUserLocation';
import useDayPlans from '../../features/dayPlans/hooks/useDayPlans';

import { getCities } from '../../features/cities/services/cityService';

import {
  loadSavedPlacesByCity,
  saveSavedPlacesByCity,
} from '../../features/favorites/services/savedPlacesStorage';

import { LoadingState } from '../../shared/components/StateViews';

const THEME_KEY = '@ITStepUserApp:theme:v1';
const SELECTED_CITY_KEY = 'selectedCity';
const DEFAULT_CITY = 'Івано-Франківськ';

async function getLegacyCity() {
  const cities = await getCities();
  return cities.includes(DEFAULT_CITY) ? DEFAULT_CITY : cities[0] || DEFAULT_CITY;
}

const restoreFavorites = (recover) => loadSavedPlacesByCity(recover, getLegacyCity);

export default function AppProvider({ children }) {
  const { tr } = useLanguage();
  const [fontsLoaded, fontError] = useFonts({
    RobotoCondensedBlack: require('@expo-google-fonts/roboto-condensed/900Black/RobotoCondensed_900Black.ttf'),
    RobotoRegular: require('@expo-google-fonts/roboto/400Regular/Roboto_400Regular.ttf'),
  });

  const userLocation = useUserLocation();

  const {
    plans: dayPlans,
    isReady: isDayPlanReady,
    storage: planStorage,
    createPlan: createDayPlan,
    deletePlan: deleteDayPlan,
    addStopToPlan: addDayPlanStopToPlan,
    removeStopFromPlan: removeDayPlanStopFromPlan,
    moveStopInPlan: moveDayPlanStopInPlan,
    updateVisitMinutesInPlan: updateDayPlanVisitMinutesInPlan,
  } = useDayPlans();

  const [selectedCity, setSelectedCityState] = useState(null);
  const [isCityReady, setIsCityReady] = useState(false);

  useEffect(() => {
    let isActive = true;

    AsyncStorage.getItem(SELECTED_CITY_KEY)
      .then(async (storedCity) => {
        if (!storedCity || !isActive) return;
        try {
          const cities = await getCities();
          if (isActive && cities.includes(storedCity)) setSelectedCityState(storedCity);
        } catch {
          // A temporary outage must not lock the user out of locally saved plans.
          if (isActive) setSelectedCityState(storedCity);
        }
      })
      .catch(() => {
        // A failed read leaves the city picker available without overwriting storage.
      })
      .finally(() => {
        if (isActive) setIsCityReady(true);
      });

    return () => {
      isActive = false;
    };
  }, []);

  const {
    value: favorites,
    update: updateFavorites,
    isReady: isSavedPlacesReady,
    storage: favoriteStorage,
  } = useStoredCollection(restoreFavorites, saveSavedPlacesByCity);

  const savedPlacesByCity = favorites?.byCity ?? {};
  const likedPlaces = useMemo(
    () => new Set(savedPlacesByCity[selectedCity || DEFAULT_CITY] || []),
    [savedPlacesByCity, selectedCity]
  );

  const setLikedPlaces = useCallback(
    (updater, cityOverride = selectedCity) => {
      const city = cityOverride || DEFAULT_CITY;

      return updateFavorites((current) => {
        const existingIds = new Set(current.byCity[city] || []);

        const nextIds = typeof updater === 'function'
          ? updater(new Set(existingIds))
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
          byCity: { ...current.byCity, [city]: normalizedIds },
        };
      });
    },
    [selectedCity, updateFavorites]
  );

  const setSelectedCity = useCallback(async (city) => {
    await AsyncStorage.setItem(SELECTED_CITY_KEY, city);
    setSelectedCityState(city);
  }, []);

  const systemTheme = useColorScheme();
  const [preference, setPreference] = useState(undefined);
  const [savingTheme, setSavingTheme] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(THEME_KEY)
      .then((value) => {
        if (active) setPreference(value === 'dark' || value === 'light' ? value : null);
      })
      .catch(() => {
        if (active) setPreference(null);
      });
    return () => { active = false; };
  }, []);

  const palette = (preference ?? systemTheme) === 'dark' ? darkTheme : lightTheme;
  const toggleTheme = useCallback(async () => {
    if (savingTheme) return;
    const next = palette.dark ? 'light' : 'dark';
    setPreference(next);
    setSavingTheme(true);
    try {
      await AsyncStorage.setItem(THEME_KEY, next);
    } catch {
      // The selected theme still works for the current session.
    } finally {
      setSavingTheme(false);
    }
  }, [palette, savingTheme]);

  const theme = useMemo(
    () => fontsLoaded ? palette : { ...palette, fonts: {} },
    [fontsLoaded, palette]
  );

  const [reviewSummaries, setReviewSummaries] = useState({});
  const updateReviewSummary = useCallback((city, id, summary) => {
    setReviewSummaries((previous) => ({
      ...previous,
      [city]: { ...previous[city], [id]: summary },
    }));
  }, []);

  const contextValue = useMemo(() => ({
    reviewSummaries,
    updateReviewSummary,
    likedPlaces,
    savedPlacesByCity,
    setLikedPlaces,

    userLocation,

    favoriteStorage,

    dayPlans,
    createDayPlan,
    deleteDayPlan,
    planStorage,
    addDayPlanStopToPlan,
    removeDayPlanStopFromPlan,
    moveDayPlanStopInPlan,
    updateDayPlanVisitMinutesInPlan,

    selectedCity,
    setSelectedCity,

    theme,
    toggleTheme,
  }), [
    reviewSummaries,
    updateReviewSummary,
    likedPlaces,
    savedPlacesByCity,
    setLikedPlaces,
    userLocation,
    favoriteStorage,
    dayPlans,
    createDayPlan,
    deleteDayPlan,
    planStorage,
    addDayPlanStopToPlan,
    removeDayPlanStopFromPlan,
    moveDayPlanStopInPlan,
    updateDayPlanVisitMinutesInPlan,
    selectedCity,
    setSelectedCity,
    theme,
    toggleTheme,
  ]);

  const isAppReady =
    preference !== undefined &&
    isCityReady &&
    isSavedPlacesReady &&
    isDayPlanReady &&
    (fontsLoaded || fontError);

  return (
    <AppContext.Provider value={contextValue}>
      {!isAppReady ? (
        <View style={[styles.container, { backgroundColor: theme.bg }]}>
          <LoadingState
            message={tr('Підготовка застосунку…')}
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
