import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  getWeatherData,
  isWeatherApiConfigured,
  isValidWeatherCoordinates,
} from '../services/weatherService';

const UPDATE_INTERVAL_MS = 30 * 60 * 1000;

export default function useWeather(coordinates) {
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
    if (!isWeatherApiConfigured()) {
      setWeatherData(null);
      setError('Прогноз погоди тимчасово недоступний.');
      setIsLoading(false);
      return;
    }

    if (!isValidWeatherCoordinates(coordinates)) {
      setWeatherData(null);
      setError('Для цього міста поки немає прогнозу погоди.');
      setIsLoading(false);
      return;
    }

    try {
      const data = await getWeatherData(coordinates, signal);

      setWeatherData(data);
      setError(null);
      setIsLoading(false);
    } catch (err) {
      if (err.name === 'AbortError') return;

      setWeatherData(null);
      setError(
        'Не вдалося завантажити погоду. Перевірте інтернет-з’єднання.'
      );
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

  const canRetry = Boolean(
    isWeatherApiConfigured() &&
    isValidWeatherCoordinates(coordinates)
  );

  return {
    weatherData,
    error,
    isLoading,
    retry,
    canRetry,
  };
}