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
import FeedbackScreen from '../../features/feedback/screens/FeedbackScreen';

import WeatherWidget from '../../features/weather/components/WeatherWidget';
import LocationPermissionCard from '../../features/location/components/LocationPermissionCard';

import {
  ErrorState,
  LoadingState,
} from '../../shared/components/StateViews';

const Tab = createBottomTabNavigator();
const CityTabsContext = createContext(null);

const labels = {
  weather: 'Погода',
  temperature: 'Температура',
  humidity: 'Вологість',
  wind: 'Вітер',
  unavailable: 'недоступна',
  allEvents: 'Усі події',
  concert: 'Концерти',
  theatre: 'Вистави',
  exhibition: 'Виставки',
  noEvents: 'Найближчих подій поки немає.',
};

async function loadCatalog(city) {
  const [categories, places] = await Promise.all([getCategories(), getPlaces(city)]);
  return {
    categories: categories.filter((category) => category.id !== 'hotels'),
    places: places.filter((place) => place.category !== 'hotels'),
    accommodation: places.filter((place) => place.category === 'hotels'),
    all: places,
  };
}

function CitySection({ request, children, favoritesActive }) {
  const { selectedCity, theme, navigation } = useContext(CityTabsContext);
  const { isLoading, error, retry } = request;
  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: theme.bg }]}>
      <CityHeader city={selectedCity} navigation={navigation} favoritesActive={favoritesActive} />
      {isLoading ? <LoadingState message="Завантаження даних міста…" theme={theme} /> : error ? (
        <ErrorState message="Не вдалося завантажити дані. Перевірте з’єднання та спробуйте ще раз." onRetry={retry} theme={theme} />
      ) : children}
    </SafeAreaView>
  );
}

function PlacesTabScreen() {
  const { catalog, selectedCity, theme, userLocation, placeProps } = useContext(CityTabsContext);
  return (
    <CitySection request={catalog}>
      <PlacesScreen
        {...placeProps}
        places={catalog.data?.places}
        categories={catalog.data?.categories}
        header={(
          <View>
            <WeatherWidget city={selectedCity} theme={theme} t={labels} />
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
    <CitySection request={catalog} favoritesActive>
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
  const { theme, selectedCity } = useContext(CityTabsContext);
  const content = useCityData(selectedCity, getCityContent);
  const [filter, setFilter] = useState(null);
  return (
    <CitySection request={content}>
      <EventsScreen
        events={content.data?.events}
        theme={theme}
        t={labels}
        selectedFilter={filter}
        onFilterChange={setFilter}
      />
    </CitySection>
  );
}

export default function MainTabsNavigator({ navigation, route }) {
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
          <Tab.Screen name="Places" component={PlacesTabScreen} options={{ title: 'Місця' }} />
          <Tab.Screen name="Accommodation" component={AccommodationTabScreen} options={{ title: 'Ночівля' }} />
          <Tab.Screen name="DayPlan" component={DayPlansScreen} options={{ title: 'План' }} />
          <Tab.Screen name="History" component={HistoryTabScreen} options={{ title: 'Історія' }} />
          <Tab.Screen name="Events" component={EventsTabScreen} options={{ title: 'Події' }} />
          <Tab.Screen name="Saved" component={SavedTabScreen} options={{ title: 'Обране' }} />
          <Tab.Screen name="Contacts" component={FeedbackScreen} options={{ title: 'Контакти' }} />
        </Tab.Navigator>
      </CityTabsContext.Provider>
      {planPicker}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, minHeight: 0 },
});
