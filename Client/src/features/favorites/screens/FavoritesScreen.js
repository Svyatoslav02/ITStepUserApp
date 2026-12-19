import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { openPlaceInMaps } from '../../../shared/utils/placeActions';
import PlacesScreen, { getPlaceCategory } from '../../places/screens/PlacesScreen';
import { ACCOMMODATION_CATEGORIES } from '../../places/screens/AccommodationScreen';

export default function FavoritesScreen({ places, categories, ...props }) {
  const { tr } = useLanguage();
  const { city, likedPlaces, theme } = props;
  const favorites = places.filter((place) => likedPlaces.has(place.id));
  const types = new Set(favorites.map(getPlaceCategory));
  const filters = [...categories, ...ACCOMMODATION_CATEGORIES].filter(({ id }) => types.has(id));
  return (
    <PlacesScreen
      key={favorites.length ? 'saved' : 'empty'}
      {...props}
      saved
      places={favorites}
      categories={filters}
      header={(
        <Pressable
          onPress={() => openPlaceInMaps({ name: city }, city, tr)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.mapButton, {
            backgroundColor: theme.card,
            borderColor: theme.border,
            boxShadow: pressed ? '0px 0px 0px transparent' : '3px 3px 0px ' + theme.border,
            transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
          }]}
        >
          <Icon name="map-marker-outline" size={26} color={theme.red} />
          <Text style={[styles.mapText, { color: theme.text, fontFamily: theme.fonts.heading }]}>{tr('Місто в Google Maps')}</Text>
          <Icon name="open-in-new" size={20} color={theme.text} />
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  mapButton: { minHeight: 48, marginLeft: 20, marginRight: 23, marginBottom: 16, paddingHorizontal: 12, borderWidth: 2, flexDirection: 'row', alignItems: 'center', gap: 10 },
  mapText: { flex: 1, fontSize: 18 },
});
