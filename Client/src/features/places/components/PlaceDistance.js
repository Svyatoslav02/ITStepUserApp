import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import {
  calculateDistanceMeters,
  formatDistance,
} from '../../../shared/utils/dayPlanDistance';

export default function PlaceDistance({ place, userCoordinates, theme }) {
  const distance = formatDistance(calculateDistanceMeters(userCoordinates, place?.coordinates));

  if (!distance) return null;

  return (
    <View style={styles.container} accessibilityLabel={`Приблизна відстань до місця: ${distance}`}>
      <Icon name="map-marker-distance" size={18} color={theme.text2} />
      <View style={styles.copy}>
        <Text style={[styles.text, { color: theme.text2, fontFamily: theme.fonts.body }]}>Приблизно {distance} по прямій</Text>
        <Text style={[styles.attribution, { color: theme.text2, fontFamily: theme.fonts.body }]}>© OpenStreetMap contributors</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  copy: { flex: 1, gap: 2 },
  text: { fontSize: 14, lineHeight: 20 },
  attribution: { fontSize: 11, lineHeight: 15 },
});
