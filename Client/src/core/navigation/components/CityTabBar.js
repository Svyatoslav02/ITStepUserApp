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
  Saved: 'heart-outline',
};

export default function CityTabBar({ state, descriptors, navigation }) {
  const { theme } = useContext(AppContext);
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const showLabels = width >= 320 && fontScale <= (width < 360 ? 1.1 : 1.25);

  return (
    <View style={[styles.bar, { backgroundColor: theme.bg, borderTopColor: theme.border, paddingBottom: Math.max(insets.bottom, 6) }]}>
      <View style={styles.items}>
        {state.routes.map((route, index) => {
          if (!ICONS[route.name]) return null;
          const selected = state.index === index;
          const { options } = descriptors[route.key];
          const color = selected ? theme.onAccent : theme.text2;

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
                selected && { backgroundColor: theme.accent },
              ]}>
                <MaterialCommunityIcons name={ICONS[route.name]} size={25} color={color} />
                {showLabels ? <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={[styles.label, width < 360 && styles.compactLabel, { color, fontFamily: theme.fonts.heading }]}>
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
  bar: { paddingTop: 6, paddingHorizontal: 8, borderTopWidth: 2 },
  items: { flexDirection: 'row', width: '100%', maxWidth: 560, alignSelf: 'center' },
  tab: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center' },
  button: { width: '100%', maxWidth: 64, minHeight: 54, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  compactLabel: { fontSize: 11 },
  label: { fontSize: 12, lineHeight: 16, marginTop: 2, includeFontPadding: false },
});
