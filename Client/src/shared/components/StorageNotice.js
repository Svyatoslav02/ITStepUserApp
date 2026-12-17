import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import RaisedPressable from './RaisedPressable';

const messages = {
  read: 'Не вдалося завантажити дані. Редагування тимчасово недоступне.',
  corrupt: 'Дані пошкоджено. Збережемо копію та відновимо вцілілі записи.',
  backup: 'Не вдалося створити копію. Оригінал не змінено. Перевірте вільне місце.',
  write: 'Зміни ще не збережено на пристрої. Спробуйте знову перед виходом.',
};

export default function StorageNotice({ storage, label, theme }) {
  if (!storage?.error) return null;
  const { error, retry, retrying } = storage;
  const action = error === 'corrupt' ? 'Відновити' : 'Повторити';

  return (
    <View style={[styles.notice, { backgroundColor: theme.card, borderColor: theme.red }]}>
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.message, { color: theme.text, fontFamily: theme.fonts.body }]}>
        <Text style={{ fontFamily: theme.fonts.heading }}>{label}. </Text>
        {messages[error]}
      </Text>
      <RaisedPressable
        theme={theme}
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${action}`}
        accessibilityState={{ busy: retrying, disabled: retrying }}
        disabled={retrying}
        onPress={retry}
        style={[styles.action, { backgroundColor: theme.text }]}
      >
        <Text style={{ color: theme.card, fontFamily: theme.fonts.heading }}>
          {retrying ? 'Зачекайте…' : action}
        </Text>
      </RaisedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10,
    borderWidth: 2, padding: 10, marginHorizontal: 20, marginBottom: 12,
  },
  message: { flexGrow: 1, flexBasis: 150, fontSize: 14, lineHeight: 19 },
  action: { paddingHorizontal: 10 },
});
