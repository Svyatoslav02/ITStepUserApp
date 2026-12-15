import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AppContext from '../AppContext';
import CityTabBar from '../navigation/CityTabBar';
import CityHeader from '../navigation/CityHeader';
import useCityData from '../services/useCityData';
import { ErrorState, LoadingState } from './components/StateViews';
import AccommodationScreen from './screens/AccommodationScreen';
import HistoryScreen from './screens/HistoryScreen';
import EventsScreen from './screens/EventsScreen';
import PlacesScreen from './screens/PlacesScreen';
import DayPlans from './DayPlans';
import usePlacePlans from '../services/usePlacePlans';
import Saved from './Saved';
import WeatherWidget from './Weather';
import Contacts from './Contacts';
import LocationPermissionCard from './components/LocationPermissionCard';
import MainScreenBackHandler from './components/MainScreenBackHandler';

const Tab = createBottomTabNavigator();
const CityTabsContext = createContext(null);

const labels = {
  history: 'Історія',
  places: 'Місця',
  accommodation: 'Ночівля',
  emptyPlaces: 'За цим фільтром місць поки немає.',
  placesUnavailable: 'За цим фільтром житла поки немає.',
  weather: 'Погода',
  currentWeather: 'Поточна погода',
  temperature: 'Температура',
  humidity: 'Вологість',
  wind: 'Вітер',
  unavailable: 'недоступна',
  events: 'Події',
  allEvents: 'Усі події',
  concert: 'Концерти',
  theatre: 'Вистави',
  exhibition: 'Виставки',
  noEvents: 'Найближчих подій поки немає.',
};

function CitySection({ children }) {
  const { selectedCity, theme, navigation, isLoading, error, data, retry } = useContext(CityTabsContext);

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: theme.bg }]}>
      <CityHeader city={selectedCity} navigation={navigation} />
      {isLoading ? <LoadingState message="Завантаження даних міста…" theme={theme} /> : error || !data ? (
        <ErrorState message="Не вдалося завантажити дані міста. Перевірте інтернет-з’єднання." onRetry={retry} theme={theme} />
      ) : children}
    </SafeAreaView>
  );
}

function PlacesTabScreen() {
  const context = useContext(CityTabsContext);
  const { data, selectedCity, theme, placesFilter, setPlacesFilter } = context;

  return (
    <CitySection>
      <PlacesScreen
        places={data?.places.filter((place) => place.category !== 'hotels') || []}
        userCoordinates={context.userLocation?.coordinates}
        city={selectedCity}
        categories={context.categories.filter((category) => category.id !== 'hotels')}
        likedPlaces={context.likedPlaces}
        dayPlanKeys={context.dayPlanKeys}
        onToggleDayPlan={context.toggleDayPlan}
        onToggleLike={context.toggleLike}
        onPlacePress={context.openPlaceDetails}
        selectedFilter={placesFilter}
        onFilterChange={setPlacesFilter}
        header={(
          <View>
            <WeatherWidget coordinates={data?.coordinates} theme={theme} t={labels} />
            <LocationPermissionCard location={context.userLocation} theme={theme} />
          </View>
        )}
        theme={theme}
        t={labels}
      />
    </CitySection>
  );
}

function AccommodationTabScreen() {
  const context = useContext(CityTabsContext);

  return (
    <CitySection>
      <AccommodationScreen
        accommodation={context.data?.accommodation || []}
        userCoordinates={context.userLocation?.coordinates}
        city={context.selectedCity}
        selectedFilter={context.accommodationFilter}
        onFilterChange={context.setAccommodationFilter}
        onPlacePress={context.openPlaceDetails}
        likedPlaces={context.likedPlaces}
        dayPlanKeys={context.dayPlanKeys}
        onToggleDayPlan={context.toggleDayPlan}
        onToggleLike={context.toggleLike}
        theme={context.theme}
        t={labels}
      />
    </CitySection>
  );
}

function HistoryTabScreen() {
  const { data, theme, selectedCity } = useContext(CityTabsContext);
  return <CitySection><HistoryScreen items={data?.history} theme={theme} city={selectedCity} t={labels} /></CitySection>;
}

function EventsTabScreen() {
  const { data, theme, eventsFilter, setEventsFilter } = useContext(CityTabsContext);
  return (
    <CitySection>
      <EventsScreen
        events={data?.events || []}
        theme={theme}
        t={labels}
        selectedFilter={eventsFilter}
        onFilterChange={setEventsFilter}
      />
    </CitySection>
  );
}

export default function MainPage({ navigation, route }) {
  const { likedPlaces, setLikedPlaces, selectedCity: storedCity, theme, userLocation } = useContext(AppContext);
  const selectedCity = storedCity || route.params?.city;
  const [placesFilter, setPlacesFilter] = useState('all');
  const [accommodationFilter, setAccommodationFilter] = useState('all');
  const [eventsFilter, setEventsFilter] = useState(null);
  useEffect(() => setEventsFilter(null), [selectedCity]);
  const cityData = useCityData(selectedCity, 'uk');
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

  const contextValue = useMemo(() => ({
    ...cityData,
    selectedCity,
    navigation,
    theme,
    userLocation,
    likedPlaces,
    dayPlanKeys,
    placesFilter,
    setPlacesFilter,
    accommodationFilter,
    setAccommodationFilter,
    eventsFilter,
    setEventsFilter,
    toggleLike,
    openPlaceDetails,
    toggleDayPlan,
  }), [cityData.data, cityData.categories, cityData.isLoading, cityData.error, cityData.retry, selectedCity, navigation, theme, userLocation, likedPlaces, dayPlanKeys, placesFilter, accommodationFilter, eventsFilter, toggleLike, openPlaceDetails, toggleDayPlan]);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <MainScreenBackHandler navigation={navigation} />
      <CityTabsContext.Provider value={contextValue}>
        <Tab.Navigator
          initialRouteName="Places"
          backBehavior="history"
          detachInactiveScreens={false}
          tabBar={(props) => <CityTabBar {...props} />}
          screenOptions={{ headerShown: false, animation: 'none', sceneStyle: { backgroundColor: theme.bg } }}
        >
          <Tab.Screen name="Places" component={PlacesTabScreen} options={{ title: 'Місця' }} />
          <Tab.Screen name="Accommodation" component={AccommodationTabScreen} options={{ title: 'Ночівля' }} />
          <Tab.Screen name="DayPlan" component={DayPlans} options={{ title: 'План' }} />
          <Tab.Screen name="History" component={HistoryTabScreen} options={{ title: 'Історія' }} />
          <Tab.Screen name="Events" component={EventsTabScreen} options={{ title: 'Події' }} />
          <Tab.Screen name="Saved" component={Saved} options={{ title: 'Обране' }} />
          <Tab.Screen name="Contacts" component={Contacts} options={{ title: 'Контакти' }} />
        </Tab.Navigator>
      </CityTabsContext.Provider>
      {planPicker}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, minHeight: 0 },
});
