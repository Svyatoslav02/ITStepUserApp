import React from 'react';

import {
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

export default function PageIntro({
  title,
  description,
  theme,
}) {
  const { width } = useWindowDimensions();

  const fontSize = Math.min(
    40,
    Math.max(30, (width - 40) * 0.104)
  );

  return (
    <View>
      <Text
        accessibilityRole="header"
        style={[
          styles.title,
          {
            color: theme.text,
            fontFamily: theme.fonts.heading,
            fontSize,
            lineHeight: fontSize * 1.1,
          },
        ]}
      >
        {title}
      </Text>

      {description ? (
        <Text
          style={[
            styles.description,
            {
              color: theme.text2,
              fontFamily: theme.fonts.body,
            },
          ]}
        >
          {description}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    letterSpacing: -0.6,
    includeFontPadding: false,
  },
  description: {
    fontSize: 16,
    lineHeight: 22,
    marginTop: 6,
  },
});
