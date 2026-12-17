import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

// Match the physical key press used by the catalogue filters and action buttons.
export default function RaisedPressable({ theme, shadowColor = theme.border, style, disabled, ...props }) {
  return (
    <Pressable
      {...props}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.card, borderColor: theme.border },
        typeof style === 'function' ? style({ pressed }) : style,
        {
          boxShadow: pressed ? '0px 0px 0px transparent' : `3px 3px 0px ${shadowColor}`,
          transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
          opacity: disabled ? 0.55 : 1,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 44, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
