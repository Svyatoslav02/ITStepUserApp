import { useLanguage } from '../i18n/LanguageProvider';
import React, {
  createContext,
  useCallback,
  useContext,
  useState,
} from 'react';

import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import AppContext from '../context/AppContext';

import CityTabBar from './components/CityTabBar';
import MainScreenBackHandler from './components/MainScreenBackHandler';

import CityHeader from '../../features/cities/components/CityHeader';
import useCityData from '../../features/cities/hooks/useCityData';
import { getCategories, getCityContent, getCityHistory, getPlaces } from '../../features/cities/services/cityService';
import HistoryScreen from '../../features/cities/screens/HistoryScreen';
import EventsScreen from '../../features/cities/screens/EventsScreen';

import PlacesScreen from '../../features/places/screens/PlacesScreen';
import AccommodationScreen from '../../features/places/screens/AccommodationScreen';

import DayPlansScreen from '../../features/dayPlans/screens/DayPlansScreen';
import usePlacePlans from '../../features/dayPlans/hooks/usePlacePlans';

import FavoritesScreen from '../../features/favorites/screens/FavoritesScreen';

import WeatherWidget from '../../features/weather/components/WeatherWidget';
import LocationPermissionCard from '../../features/location/components/LocationPermissionCard';

import {
  ErrorState,
  LoadingState,
} from '../../shared/components/StateViews';

const Tab = createBottomTabNavigator();
const CityTabsContext = createContext(null);

const labels = (tr) => ({
  weather: tr('Погода'),
  temperature: tr('Температура'),
  humidity: tr('Вологість'),
  wind: tr('Вітер'),
  unavailable: tr('недоступна'),
  allEvents: tr('Усі події'),
  concert: tr('Концерти'),
  theatre: tr('Вистави'),
  exhibition: tr('Виставки'),
  noEvents: tr('Найближчих подій поки немає.'),
});

async function loadCatalog(city, language) {
  const [categories, places] = await Promise.all([getCategories(language), getPlaces(city, language)]);
  return {
    categories: categories.filter((category) => category.id !== 'hotels'),
    places: places.filter((place) => place.category !== 'hotels'),
    accommodation: places.filter((place) => place.category === 'hotels'),
    all: places,
  };
}

function CitySection({ request, children }) {
  const { tr } = useLanguage();
  const { selectedCity, theme, navigation } = useContext(CityTabsContext);
  const { isLoading, error, retry } = request;
  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: theme.bg }]}>
      <CityHeader city={selectedCity} navigation={navigation} />
      {isLoading ? <LoadingState message={tr('Завантаження даних міста…')} theme={theme} /> : error ? (
        <ErrorState message={tr('Не вдалося завантажити дані. Перевірте з’єднання та спробуйте ще раз.')} onRetry={retry} theme={theme} />
      ) : children}
    </SafeAreaView>
  );
}

function PlacesTabScreen() {
  const { tr } = useLanguage();
  const { catalog, selectedCity, theme, userLocation, placeProps } = useContext(CityTabsContext);
  return (
    <CitySection request={catalog}>
      <PlacesScreen
        {...placeProps}
        places={catalog.data?.places}
        categories={catalog.data?.categories}
        header={(
          <View>
            <WeatherWidget city={selectedCity} theme={theme} t={labels(tr)} />
            <LocationPermissionCard location={userLocation} theme={theme} />
          </View>
        )}
      />
    </CitySection>
  );
}

function AccommodationTabScreen() {
  const { catalog, placeProps } = useContext(CityTabsContext);
  return (
    <CitySection request={catalog}>
      <AccommodationScreen {...placeProps} accommodation={catalog.data?.accommodation} />
    </CitySection>
  );
}

function SavedTabScreen() {
  const { catalog, placeProps, favoriteStorage } = useContext(CityTabsContext);
  return (
    <CitySection request={catalog}>
      {!favoriteStorage?.blocked && (
        <FavoritesScreen {...placeProps} places={catalog.data?.all} categories={catalog.data?.categories} />
      )}
    </CitySection>
  );
}

function HistoryTabScreen() {
  const { theme, selectedCity } = useContext(CityTabsContext);
  const history = useCityData(selectedCity, getCityHistory);
  return (
    <CitySection request={history}>
      <HistoryScreen items={history.data} theme={theme} city={selectedCity} />
    </CitySection>
  );
}

function EventsTabScreen() {
  const { tr } = useLanguage();
  const { theme, selectedCity } = useContext(CityTabsContext);
  const content = useCityData(selectedCity, getCityContent);
  const [filter, setFilter] = useState(null);
  return (
    <CitySection request={content}>
      <EventsScreen
        events={content.data?.events}
        theme={theme}
        t={labels(tr)}
        selectedFilter={filter}
        onFilterChange={setFilter}
      />
    </CitySection>
  );
}

export default function MainTabsNavigator({ navigation, route }) {
  const { tr } = useLanguage();
  const { likedPlaces, setLikedPlaces, favoriteStorage, selectedCity: storedCity, theme, userLocation } = useContext(AppContext);
  const selectedCity = storedCity || route.params?.city;
  const catalog = useCityData(selectedCity, loadCatalog);
  const { dayPlanKeys, openPlanPicker: toggleDayPlan, planPicker } = usePlacePlans(navigation, selectedCity);

  const toggleLike = useCallback((id) => {
    setLikedPlaces((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    }, selectedCity);
  }, [setLikedPlaces, selectedCity]);

  const openPlaceDetails = useCallback(
    (place) => navigation.navigate('PlaceDetails', { placeId: place.id, city: selectedCity }),
    [navigation, selectedCity]
  );

  const contextValue = {
    catalog, selectedCity, navigation, theme, userLocation, favoriteStorage,
    placeProps: {
      city: selectedCity,
      theme,
      likedPlaces,
      dayPlanKeys,
      userCoordinates: userLocation?.coordinates,
      onToggleLike: favoriteStorage?.blocked ? undefined : toggleLike,
      onToggleDayPlan: toggleDayPlan,
      onPlacePress: openPlaceDetails,
    },
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <MainScreenBackHandler navigation={navigation} />
      <CityTabsContext.Provider value={contextValue}>
        <Tab.Navigator
          key={selectedCity}
          initialRouteName="Places"
          backBehavior="history"
          detachInactiveScreens={false}
          tabBar={(props) => <CityTabBar {...props} />}
          screenOptions={{ headerShown: false, animation: 'none', sceneStyle: { backgroundColor: theme.bg } }}
        >
          <Tab.Screen name="Places" component={PlacesTabScreen} options={{ title: tr('Місця') }} />
          <Tab.Screen name="Accommodation" component={AccommodationTabScreen} options={{ title: tr('Ночівля') }} />
          <Tab.Screen name="DayPlan" component={DayPlansScreen} options={{ title: tr('План') }} />
          <Tab.Screen name="History" component={HistoryTabScreen} options={{ title: tr('Історія') }} />
          <Tab.Screen name="Events" component={EventsTabScreen} options={{ title: tr('Події') }} />
          <Tab.Screen name="Saved" component={SavedTabScreen} options={{ title: tr('Обране') }} />
        </Tab.Navigator>
      </CityTabsContext.Provider>
      {planPicker}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, minHeight: 0 },
});
