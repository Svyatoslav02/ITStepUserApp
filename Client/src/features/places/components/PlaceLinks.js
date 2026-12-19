import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { openPlaceInMaps, sharePlace } from '../../../shared/utils/placeActions';

export default function PlaceLinks({ place, city, theme, labelSuffix = '' }) {
  const { tr } = useLanguage();
  const textStyle = [styles.text, { fontFamily: theme.fonts.heading, color: theme.text }];
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => openPlaceInMaps(place, city, tr)}
        accessibilityRole="button"
        accessibilityLabel={tr('Відкрити в Google Maps') + labelSuffix}
        style={actionStyle}
      >
        <Icon name="map-marker-outline" size={19} color={theme.red} />
        <Text style={textStyle}>Google Maps</Text>
      </Pressable>
      <View style={[styles.divider, { backgroundColor: theme.border }]} />
      <Pressable
        onPress={() => sharePlace(place, tr(city), tr)}
        accessibilityRole="button"
        accessibilityLabel={tr('Поділитися') + labelSuffix}
        style={actionStyle}
      >
        <Icon name="share-variant-outline" size={18} color={theme.red} />
        <Text style={textStyle}>{tr('Поділитися')}</Text>
      </Pressable>
    </View>
  );
}

const actionStyle = ({ pressed }) => [styles.action, pressed && styles.pressed];

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  action: { flex: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  text: { flexShrink: 1, fontSize: 15, lineHeight: 20, textAlign: 'center' },
  divider: { width: 1, height: 20, opacity: 0.35 },
  pressed: { opacity: 0.6 },
});
