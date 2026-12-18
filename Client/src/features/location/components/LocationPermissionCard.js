import React from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import RaisedPressable from '../../../shared/components/RaisedPressable';
import { Feather as Icon } from '@expo/vector-icons';

function getStatus(location) {
  if (location.permissionStatus === 'unknown') {
    return { title: 'Перевіряємо доступ до геолокації…', detail: '', icon: 'map-pin' };
  }
  if (location.permissionStatus === 'denied') {
    return {
      title: 'Доступ до геолокації вимкнено',
      detail: Platform.OS === 'web'
        ? 'Щоб побачити відстані, дозвольте геолокацію в налаштуваннях сайту й повторіть спробу.'
        : 'Застосунок працює далі. За бажанням доступ можна дозволити пізніше.',
      icon: 'map-pin',
    };
  }
  if (location.permissionStatus === 'unavailable' || location.locationStatus === 'unavailable') {
    return {
      title: location.permissionStatus === 'granted' ? 'Не вдалося визначити місце' : 'Геолокація недоступна',
      detail: location.permissionStatus === 'granted'
        ? 'Доступ надано, але координати зараз недоступні. Перевірте геолокацію на пристрої та повторіть спробу.'
        : 'Перевірте налаштування геолокації на пристрої та спробуйте ще раз.',
      icon: 'alert-circle',
    };
  }
  if (location.locationStatus === 'loading') {
    return { title: 'Визначаємо місцезнаходження…', detail: '', icon: 'map-pin' };
  }
  if (location.locationStatus === 'available' && location.coordinates) {
    return {
      title: 'Місцезнаходження визначено',
      detail: 'Тепер біля місць відображається приблизна відстань від вас.',
      icon: 'check-circle',
    };
  }
  return {
    title: 'Відстань до місць',
    detail: 'Увімкніть геолокацію, щоб бачити відстані. Координати залишаються на пристрої.',
    icon: 'map-pin',
  };
}

export default function LocationPermissionCard({ location, theme }) {
  const status = getStatus(location);
  const isLoading = location.permissionStatus === 'unknown' || location.locationStatus === 'loading';
  const mustOpenSettings = location.permissionStatus === 'denied' && !location.canAskAgain;
  const buttonLabel = isLoading ? 'Зачекайте…'
    : mustOpenSettings ? 'Налаштування'
    : location.locationStatus === 'available' ? 'Оновити'
    : ['denied', 'unavailable'].includes(location.permissionStatus) || location.locationStatus === 'unavailable'
      ? 'Спробувати знову' : 'Увімкнути';

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
      <View style={styles.statusRow}>
        {isLoading ? <ActivityIndicator size="small" color={theme.text} />
          : <Icon name={status.icon} size={20} color={theme.text} />}
        <View style={styles.copy}>
          <Text style={[styles.title, { color: theme.text, fontFamily: theme.fonts.heading }]}>{status.title}</Text>
          {status.detail ? <Text style={[styles.detail, { color: theme.text2, fontFamily: theme.fonts.body }]}>{status.detail}</Text> : null}
        </View>
      </View>
      <RaisedPressable
        theme={theme}
        shadowColor={theme.red}
        accessibilityRole="button"
        accessibilityLabel={buttonLabel}
        accessibilityState={{ disabled: isLoading, busy: isLoading }}
        disabled={isLoading}
        onPress={mustOpenSettings ? location.openLocationSettings : location.requestLocation}
        style={[styles.button, { backgroundColor: theme.text }]}
      >
        <Text style={[styles.buttonText, { color: theme.card, fontFamily: theme.fonts.heading }]}>{buttonLabel}</Text>
      </RaisedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, marginHorizontal: 20, marginBottom: 24, padding: 10, gap: 12 },
  statusRow: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  copy: { flex: 1, minWidth: 0 },
  title: { fontSize: 17, lineHeight: 20 },
  detail: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  button: { paddingHorizontal: 10, flexShrink: 0 },
  buttonText: { fontSize: 16 },
});
