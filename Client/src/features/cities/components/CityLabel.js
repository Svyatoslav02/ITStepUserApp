import React, { useContext } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';

export default function CityLabel({ city, expanded }) {
  const { theme } = useContext(AppContext);

  return (
    <View style={styles.row}>
      <View style={[styles.pin, { backgroundColor: theme.accent, borderColor: theme.border }]}>
        <MaterialCommunityIcons name="map-marker" size={28} color={theme.text} />
      </View>
      <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.name, { color: theme.text, fontFamily: theme.fonts.heading }]}>
        {city?.toLocaleUpperCase('uk-UA')}
      </Text>
      <MaterialCommunityIcons name={expanded ? 'chevron-up' : 'chevron-down'} size={26} color={theme.text} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 44, flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  pin: { width: 40, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderRightWidth: 2 },
  name: { flex: 1, minWidth: 0, marginHorizontal: 8, fontSize: 20, lineHeight: 24, includeFontPadding: false },
});
