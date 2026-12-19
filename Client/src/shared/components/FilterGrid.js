import React from 'react';
import { StyleSheet, Text, useWindowDimensions } from 'react-native';
import ChoiceGrid from './ChoiceGrid';
import RaisedPressable from './RaisedPressable';

export default function FilterGrid({ items, selected, onSelect, theme, iconSet: Icon }) {
  const { width, fontScale } = useWindowDimensions();
  // Stack short labels under the icon when three normal buttons would not fit.
  const compact = items.length >= 3 && items.length !== 4 && width < 460 * (fontScale || 1);

  return (
    <ChoiceGrid minCellWidth={compact ? 94 : 140}>
      {items.map(({ id, name, icon, label }) => {
        const active = selected === id;
        const color = active ? theme.card : theme.text;
        return (
          <RaisedPressable
            key={id ?? 'all'}
            theme={theme}
            shadowColor={active ? theme.red : theme.border}
            onPress={() => onSelect(id)}
            accessibilityLabel={label || name}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.button, compact && styles.vertical, { backgroundColor: active ? theme.text : theme.card }]}
          >
            <Icon name={icon} size={20} color={color} />
            <Text style={[styles.text, compact && styles.compactText, { color, fontFamily: theme.fonts.heading }]}>
              {name}
            </Text>
          </RaisedPressable>
        );
      })}
    </ChoiceGrid>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', flexGrow: 1, gap: 5, minHeight: 48, paddingHorizontal: 6, paddingVertical: 8 },
  vertical: { flexDirection: 'column', gap: 3, paddingHorizontal: 3, paddingVertical: 7 },
  text: { fontSize: 16, lineHeight: 20, textAlign: 'center', flexShrink: 1 },
  compactText: { fontSize: 15, lineHeight: 18 },
});
