import React, { useContext } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';

export default function CityLabel({ city, expanded }) {
  const { theme } = useContext(AppContext);
  const { width } = useWindowDimensions();
  const compact = (width < 480 && city?.length > 12) || (width < 395 && city?.length > 6);
  const showPin = expanded || width >= 370;

  return (
    <View style={styles.row}>
      {showPin && <View style={[styles.pin, { backgroundColor: theme.accent, borderColor: theme.border }]}>
        <MaterialCommunityIcons name="map-marker" size={28} color={theme.onAccent} />
      </View>}
      <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.name, compact && styles.compact, { color: theme.text, fontFamily: theme.fonts.heading }]}>
        {city?.toLocaleUpperCase('uk-UA')}
      </Text>
      <MaterialCommunityIcons name={expanded ? 'chevron-up' : 'chevron-down'} size={26} color={theme.text} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 44, flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  pin: { width: 40, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderRightWidth: 2 },
  compact: { fontSize: 15, lineHeight: 18, marginHorizontal: 5 },
  name: { flex: 1, minWidth: 0, marginHorizontal: 8, fontSize: 20, lineHeight: 24, includeFontPadding: false },
});
