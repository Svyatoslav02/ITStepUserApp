import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';
import { ErrorState, LoadingState } from './components/StateViews';
import WeatherIcon from './components/WeatherIcon';

const API_KEY = process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY;
const UPDATE_INTERVAL_MS = 30 * 60 * 1000;

const isValidCoordinate = (value) => Number.isFinite(Number(value));

const buildWeatherUrl = ({ latitude, longitude }) => {
  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    appid: API_KEY,
    units: 'metric',
    lang: 'uk',
  });

  return `https://api.openweathermap.org/data/2.5/weather?${params.toString()}`;
};

const toWeatherViewModel = (data) => {
  const temperature = data?.main?.temp;
  const humidity = data?.main?.humidity;
  const windSpeed = data?.wind?.speed;
  const weather = data?.weather?.[0];

  if (!Number.isFinite(temperature) || !Number.isFinite(humidity) || !Number.isFinite(windSpeed) || !weather) {
    throw new Error('Отримано неповні дані про погоду');
  }

  return {
    temp: `${Math.round(temperature) > 0 ? '+' : ''}${Math.round(temperature)}°C`,
    humidity: `${humidity}%`,
    wind: `${Math.round(windSpeed * 3.6)} км/год`,
    icon: weather.icon,
    description: weather.description,
  };
};

const WeatherWidget = ({ theme, t, coordinates }) => {
  const { width } = useWindowDimensions();
  const compact = width < 380;
  const [weatherData, setWeatherData] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [retryKey, setRetryKey] = useState(0);

  const retry = useCallback(() => {
    setWeatherData(null);
    setError(null);
    setIsLoading(true);
    setRetryKey((key) => key + 1);
  }, []);

  const fetchWeather = useCallback(async (signal) => {
    if (!API_KEY) {
      setWeatherData(null);
      setError('Прогноз погоди тимчасово недоступний.');
      setIsLoading(false);
      return;
    }

    const hasCoordinates = coordinates && isValidCoordinate(coordinates.latitude) && isValidCoordinate(coordinates.longitude);
    if (!hasCoordinates) {
      setWeatherData(null);
      setError('Для цього міста поки немає прогнозу погоди.');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(buildWeatherUrl(coordinates), { signal });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || 'Не вдалося отримати дані про погоду');
      }

      setWeatherData(toWeatherViewModel(data));
      setError(null);
      setIsLoading(false);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setWeatherData(null);
      setError('Не вдалося завантажити погоду. Перевірте інтернет-з’єднання.');
      setIsLoading(false);
    }
  }, [coordinates]);

  useEffect(() => {
    const controller = new AbortController();
    fetchWeather(controller.signal);

    const intervalId = setInterval(() => {
      fetchWeather(controller.signal);
    }, UPDATE_INTERVAL_MS);

    return () => {
      controller.abort();
      clearInterval(intervalId);
    };
  }, [fetchWeather, retryKey]);

  const canRetry = Boolean(API_KEY && coordinates && isValidCoordinate(coordinates.latitude) && isValidCoordinate(coordinates.longitude));

  if (isLoading) return <LoadingState message="Завантаження погоди…" theme={theme} />;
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
