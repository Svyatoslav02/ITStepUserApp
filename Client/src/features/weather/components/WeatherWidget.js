import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';

import { Feather as Icon } from '@expo/vector-icons';

import {
  ErrorState,
  LoadingState,
} from '../../../shared/components/StateViews';

import WeatherIcon from './WeatherIcon';

import useWeather from '../hooks/useWeather';

const WeatherWidget = ({ theme, t, coordinates }) => {
  const { width } = useWindowDimensions();

  const compact = width < 380;

  const {
    weatherData,
    error,
    isLoading,
    retry,
    canRetry,
  } = useWeather(coordinates);

  if (isLoading) {
    return (
      <LoadingState
        message="Р—Р°РІР°РЅС‚Р°Р¶РµРЅРЅСЏ РїРѕРіРѕРґРёвЂ¦"
        theme={theme}
      />
    );
  }

  if (error || !weatherData) {
    return (
      <ErrorState
        message={error || `${t.weather} ${t.unavailable}.`}
        onRetry={canRetry ? retry : undefined}
        theme={theme}
      />
    );
  }

  return (
    <View style={[s.frame, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
      <View style={s.banner}>
        <View style={[s.weatherIcon, { width: compact ? 48 : 60 }]}>
          <WeatherIcon code={weatherData.icon} size={compact ? 34 : 40} theme={theme} />
        </View>
        <View style={s.details}>
          <View style={s.summary}>
            <Text accessibilityLabel={`${t.temperature}: ${weatherData.temp}`} style={[s.temperature, { fontSize: compact ? 27 : 30, color: theme.text, fontFamily: theme.fonts.heading }]}>{weatherData.temp}</Text>
            <View style={[s.metrics, { gap: compact ? 8 : 12 }]}>
              <View style={s.metric} accessibilityLabel={`${t.humidity}: ${weatherData.humidity}`}>
                <Icon name="droplet" size={compact ? 20 : 24} color={theme.text} />
                <Text style={[s.value, { fontSize: compact ? 14 : 16, color: theme.text, fontFamily: theme.fonts.heading }]}>{weatherData.humidity}</Text>
              </View>
              <View style={s.metric} accessibilityLabel={`${t.wind}: ${weatherData.wind}`}>
                <Icon name="wind" size={compact ? 20 : 24} color={theme.text} />
                <Text style={[s.value, { fontSize: compact ? 14 : 16, color: theme.text, fontFamily: theme.fonts.heading }]}>{weatherData.wind}</Text>
              </View>
            </View>
          </View>
          {weatherData.description ? (
            <Text style={[s.condition, { color: theme.text2, fontFamily: theme.fonts.heading }]}>
              {weatherData.description.charAt(0).toLocaleUpperCase('uk-UA') + weatherData.description.slice(1)}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  frame: { borderWidth: 2, marginHorizontal: 20, marginBottom: 24 },
  banner: { flexDirection: 'row', minHeight: 58 },
  weatherIcon: { alignItems: 'center', justifyContent: 'center', paddingLeft: 8 },
  details: { flex: 1, minWidth: 0, paddingHorizontal: 10, paddingVertical: 4, justifyContent: 'center' },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  temperature: { lineHeight: 30, includeFontPadding: false, flexShrink: 0 },
  condition: { fontSize: 14, lineHeight: 18 },
  metrics: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
  metric: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  value: { lineHeight: 22 },
});

export default WeatherWidget;
