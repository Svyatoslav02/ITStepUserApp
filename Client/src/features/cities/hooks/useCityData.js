import { useCallback, useEffect, useState } from 'react';
import {
  getAccommodation,
  getCategories,
  getCityContent,
  getCityHistory,
  getPlaces,
} from '../services/cityService';

export default function useCityData(city, language = 'uk') {
  const [result, setResult] = useState({ data: null, categories: [], isLoading: true, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let isActive = true;
    setResult({ data: null, categories: [], isLoading: true, error: null });

    Promise.all([
      getCategories(language),
      getPlaces(city, language),
      getCityHistory(city, language),
      getCityContent(city, language),
      getAccommodation(city, language),
    ]).then(([categories, places, history, content, accommodation]) => {
      if (isActive) {
        setResult({
          categories,
          data: { ...content, places, history, accommodation },
          isLoading: false,
          error: null,
        });
      }
    }).catch((error) => {
      if (isActive) setResult({ data: null, categories: [], isLoading: false, error });
    });

    return () => { isActive = false; };
  }, [city, language, reloadKey]);

  return { ...result, retry };
}
