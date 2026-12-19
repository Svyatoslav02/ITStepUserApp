import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import RaisedPressable from '../../../shared/components/RaisedPressable';
import { Feather as Icon } from '@expo/vector-icons';

function getStatus(location) {
  if (location.permissionStatus === 'unknown') {
    return { title: 'Перевіряємо доступ до геолокації…', loading: true };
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
    return { title: 'Шукаємо вас на карті…', loading: true };
  }
  if (location.locationStatus === 'available' && location.coordinates) {
    return {
      title: 'Локацію знайдено',
      detail: 'У картках видно відстань від вас.',
      icon: 'check-circle',
      available: true,
    };
  }
  return {
    title: 'Відстань до місць',
    detail: 'Увімкніть геолокацію, щоб бачити відстані. Координати залишаються на пристрої.',
    icon: 'map-pin',
  };
}

export default function LocationPermissionCard({ location, theme }) {
  const { tr } = useLanguage();
  const status = getStatus(location);
  if (status.loading || status.available) {
    return (
      <View style={styles.compact}>
        {status.loading
          ? <ActivityIndicator size="small" color={theme.text2} />
          : <Icon name={status.icon} size={18} color={theme.red} />}
        <Text
          accessibilityLiveRegion="polite"
          accessibilityHint={tr(status.detail)}
          style={[styles.summary, { color: theme.text2, fontFamily: theme.fonts.body }]}
        >
          {tr(status.title)}
        </Text>
        {status.available && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Оновити')}
            onPress={location.requestLocation}
            style={({ pressed }) => [styles.refresh, pressed && { opacity: 0.65 }]}
          >
            <Icon name="refresh-cw" size={16} color={theme.text} />
            <Text style={[styles.refreshText, { color: theme.text, fontFamily: theme.fonts.heading }]}>{tr('Оновити')}</Text>
          </Pressable>
        )}
      </View>
    );
  }

  const mustOpenSettings = location.permissionStatus === 'denied' && !location.canAskAgain;
  const buttonLabel = mustOpenSettings ? tr('Налаштування')
    : ['denied', 'unavailable'].includes(location.permissionStatus) || location.locationStatus === 'unavailable'
      ? tr('Спробувати знову') : tr('Увімкнути');

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
      <View style={styles.statusRow}>
        <Icon name={status.icon} size={20} color={theme.text} />
        <View style={styles.copy}>
          <Text style={[styles.title, { color: theme.text, fontFamily: theme.fonts.heading }]}>{tr(status.title)}</Text>
          {status.detail ? <Text style={[styles.detail, { color: theme.text2, fontFamily: theme.fonts.body }]}>{tr(status.detail)}</Text> : null}
        </View>
      </View>
      <RaisedPressable
        theme={theme}
        shadowColor={theme.red}
        accessibilityRole="button"
        accessibilityLabel={buttonLabel}
        onPress={mustOpenSettings ? location.openLocationSettings : location.requestLocation}
        style={[styles.button, { backgroundColor: theme.text }]}
      >
        <Text style={[styles.buttonText, { color: theme.card, fontFamily: theme.fonts.heading }]}>{buttonLabel}</Text>
      </RaisedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  compact: { minHeight: 44, marginHorizontal: 20, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  summary: { flex: 1, fontSize: 14, lineHeight: 20 },
  refresh: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  refreshText: { fontSize: 15, lineHeight: 20 },
  card: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', borderWidth: 2, marginLeft: 20, marginRight: 24, marginTop: 8, marginBottom: 20, padding: 10, gap: 12 },
  statusRow: { flexGrow: 1, flexBasis: 150, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  copy: { flex: 1, minWidth: 0 },
  title: { fontSize: 17, lineHeight: 20 },
  detail: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  button: { paddingHorizontal: 10, flexShrink: 0 },
  buttonText: { fontSize: 16 },
});
