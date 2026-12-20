import React, { useContext } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppContext from '../../context/AppContext';

const ICONS = {
  Places: 'map-marker-outline',
  Accommodation: 'bed-outline',
  DayPlan: 'calendar-month-outline',
  History: 'book-open-outline',
  Events: 'calendar-star',
};

export default function CityTabBar({ state, descriptors, navigation }) {
  const { theme } = useContext(AppContext);
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const showLabels = width >= 360 && fontScale <= 1.25;
  const compact = width < 390 || fontScale > 1.1;

  return (
    <View style={[styles.bar, { backgroundColor: theme.bg, paddingBottom: Math.max(insets.bottom, 6) }]}>
      <View style={styles.items}>
        {state.routes.map((route, index) => {
          if (!ICONS[route.name]) return null;
          const selected = state.index === index;
          const isPlan = route.name === 'DayPlan';
          const { options } = descriptors[route.key];
          const color = isPlan ? '#FFFFFF' : theme.text;
          const iconColor = isPlan ? '#FFFFFF' : selected ? theme.red : theme.text;

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!selected && !event.defaultPrevented) navigation.navigate(route.name, route.params);
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              accessibilityRole="tab"
              accessibilityLabel={options.title}
              accessibilityState={{ selected }}
              style={({ pressed }) => [styles.tab, { opacity: pressed ? 0.7 : 1 }]}
            >
              <View style={[
                styles.button,
                isPlan ? styles.planButton : styles.standardButton,
                isPlan && { backgroundColor: selected ? theme.red : theme.text },
              ]}>
                <MaterialCommunityIcons name={ICONS[route.name]} size={compact ? 27 : 30} color={iconColor} />
                {showLabels ? <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={[styles.label, compact && styles.compactLabel, { color, fontFamily: theme.fonts.heading }]}>
                  {options.title.toLocaleUpperCase('uk-UA')}
                </Text> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingTop: 6, paddingHorizontal: 8, borderTopWidth: 2, borderTopColor: '#111111' },
  items: { flexDirection: 'row', width: '100%', maxWidth: 560, alignSelf: 'center' },
  tab: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center' },
  button: { alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  standardButton: { width: '100%', maxWidth: 66, height: 56 },
  planButton: { width: '100%', maxWidth: 64, height: 60 },
  label: { fontSize: 14, lineHeight: 17, marginTop: 2, includeFontPadding: false },
  compactLabel: { fontSize: 12, lineHeight: 16 },
});
