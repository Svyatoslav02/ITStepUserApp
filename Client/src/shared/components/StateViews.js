import { useLanguage } from '../../core/i18n/LanguageProvider';
import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import RaisedPressable from './RaisedPressable';

export function LoadingState({ message = 'Завантаження…', theme }) {
  const { tr } = useLanguage();
  return (
    <View style={styles.state}>
      <ActivityIndicator color={theme.text} />
      <Text style={[styles.title, { color: theme.text, fontFamily: theme.fonts.body }]}>{tr(message)}</Text>
    </View>
  );
}

export function ErrorState({
  message = 'Не вдалося завантажити дані. Перевірте інтернет-з’єднання та спробуйте ще раз.',
  onRetry,
  retryLabel = 'Повторити',
  theme,
}) {
  const { tr } = useLanguage();
  return (
    <View style={[styles.state, styles.card, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
      <Text style={[styles.title, { color: theme.text, fontFamily: theme.fonts.body }]}>{tr(message)}</Text>
      {onRetry ? (
        <RaisedPressable
          theme={theme}
          shadowColor={theme.red}
          accessibilityRole="button"
          onPress={onRetry}
          style={[styles.button, { backgroundColor: theme.text }]}
        >
          <Text style={[styles.buttonText, { color: theme.card, fontFamily: theme.fonts.heading }]}>{tr(retryLabel)}</Text>
        </RaisedPressable>
      ) : null}
    </View>
  );
}

export function EmptyState({ message = 'Тут поки нічого немає.', theme, framed = true }) {
  const { tr } = useLanguage();
  return (
    <View style={[styles.state, framed && styles.card, framed && { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
      <Text style={[styles.title, { color: theme.text, fontFamily: theme.fonts.body }]}>{tr(message)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  state: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  card: {
    borderWidth: 2,
    marginHorizontal: 20,
    marginVertical: 12,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
  button: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  buttonText: {
    fontSize: 18,
  },
});
