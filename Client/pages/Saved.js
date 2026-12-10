import React, { useContext, useMemo, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import AppContext from '../AppContext';
import CityHeader from '../navigation/CityHeader';
import useCityData from '../services/useCityData';
import { getDayPlanStopKey } from '../services/useDayPlan';
import { openPlaceInMaps } from '../utils/placeActions';
import { ErrorState, LoadingState } from './components/StateViews';
import PlacesScreen from './screens/PlacesScreen';

const ACCOMMODATION_CATEGORIES = [
  { id: 'hotel', icon: 'office-building', name: 'Готелі' },
  { id: 'motel', icon: 'caravan', name: 'Мотелі' },
  { id: 'hostel', icon: 'bunk-bed', name: 'Хостели' },
];

export default function Saved({ navigation, route }) {
  const { likedPlaces, setLikedPlaces, selectedCity, theme, savedPlacesError, isRetryingSavedPlaces, retrySavedPlaces, dayPlan, addDayPlanStop, removeDayPlanStop } = useContext(AppContext);
  const city = route.params?.city || selectedCity || 'Івано-Франківськ';
  const { data, categories, isLoading, error, retry } = useCityData(city, 'uk');
  const [filter, setFilter] = useState('all');
  const dayPlanKeys = useMemo(() => new Set(dayPlan.map((stop) => getDayPlanStopKey(stop.city, stop.placeId))), [dayPlan]);
  const favorites = useMemo(() => {
    const all = [...(data?.places || []), ...(data?.accommodation || [])];
    return [...new Map(all.filter((place) => likedPlaces.has(place.id)).map((place) => [place.id, place])).values()];
  }, [data, likedPlaces]);

  const toggleLike = (id) => {
    if (filter !== 'all' && favorites.filter((place) => (place.category || place.type) === filter).length === 1) setFilter('all');
    setLikedPlaces((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };
  const togglePlan = (place) => {
    if (dayPlanKeys.has(getDayPlanStopKey(city, place.id))) removeDayPlanStop(city, place.id);
    else addDayPlanStop(city, place);
  };
  const filters = [...categories.filter((category) => category.id !== 'hotels'), ...ACCOMMODATION_CATEGORIES]
    .filter((category) => favorites.some((place) => (place.category || place.type) === category.id));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <CityHeader city={city} navigation={navigation} />
      {isRetryingSavedPlaces ? <LoadingState message="Завантаження обраних місць…" theme={theme} /> :
        savedPlacesError ? <ErrorState message="Не вдалося прочитати збережені місця з пристрою. Спробуйте ще раз." onRetry={retrySavedPlaces} theme={theme} /> :
        isLoading ? <LoadingState message="Завантаження даних міста…" theme={theme} /> :
        error || !data ? <ErrorState message="Не вдалося завантажити обрані місця. Перевірте інтернет-з’єднання." onRetry={retry} theme={theme} /> :
        <PlacesScreen
          saved
          places={favorites}
          city={city}
          categories={filters}
          theme={theme}
          likedPlaces={likedPlaces}
          dayPlanKeys={dayPlanKeys}
          onToggleDayPlan={togglePlan}
          onToggleLike={toggleLike}
          onPlacePress={(place) => navigation.navigate('PlaceDetails', { placeId: place.id, city })}
          selectedFilter={filter}
          onFilterChange={setFilter}
          header={<Pressable
            onPress={() => openPlaceInMaps({ name: city }, city)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.mapButton, {
              backgroundColor: theme.card,
              borderColor: theme.border,
              boxShadow: pressed ? '0px 0px 0px transparent' : '3px 3px 0px ' + theme.border,
              transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
            }]}
          >
            <Icon name="map-marker-outline" size={26} color={theme.red} />
            <Text style={[styles.mapText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Місто в Google Maps</Text>
            <Icon name="open-in-new" size={20} color={theme.text} />
          </Pressable>}
        />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, minHeight: 0 },
  mapButton: { minHeight: 48, marginHorizontal: 20, marginBottom: 20, paddingHorizontal: 12, borderWidth: 2, flexDirection: 'row', alignItems: 'center', gap: 10 },
  mapText: { flex: 1, fontSize: 18 },
});
