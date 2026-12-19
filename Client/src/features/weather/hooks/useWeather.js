import { useLanguage } from '../../../core/i18n/LanguageProvider';
import { useCallback, useEffect, useState } from 'react';

import { getWeatherData } from '../services/weatherService';

const UPDATE_INTERVAL_MS = 30 * 60 * 1000;

export default function useWeather(city) {
  const { tr, language } = useLanguage();
  const [weatherData, setWeatherData] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [retryKey, setRetryKey] = useState(0);
  const retry = useCallback(() => setRetryKey((key) => key + 1), []);

  useEffect(() => {
    setWeatherData(null);
    if (!city) {
      setError(tr('Для цього міста поки немає прогнозу погоди.'));
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    const refresh = async () => {
      try {
        const data = await getWeatherData(city, signal, language);
        if (signal.aborted) return;
        setWeatherData(data);
        setError(null);
      } catch {
        if (signal.aborted) return;
        setWeatherData(null);
        setError(tr('Погода тимчасово недоступна. Спробуйте пізніше.'));
      } finally {
        if (!signal.aborted) setIsLoading(false);
      }
    };

    setIsLoading(true);
    setError(null);
    refresh();
    const intervalId = setInterval(refresh, UPDATE_INTERVAL_MS);
    return () => {
      controller.abort();
      clearInterval(intervalId);
    };
  }, [city, retryKey, language, tr]);

  return { weatherData, error, isLoading, retry, canRetry: Boolean(city) };
}
