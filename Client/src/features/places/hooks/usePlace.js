import { useCallback, useEffect, useState } from 'react';
import { getPlace } from '../../cities/services/cityService';

export default function usePlace(city, placeId) {
  const [result, setResult] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let isActive = true;
    getPlace(city, placeId).then((place) => {
      if (isActive) setResult({ city, placeId, reloadKey, place, error: null });
    }).catch((error) => {
      if (isActive) setResult({ city, placeId, reloadKey, place: null, error });
    });
    return () => { isActive = false; };
  }, [city, placeId, reloadKey]);

  const matches = result?.city === city && result?.placeId === placeId && result?.reloadKey === reloadKey;
  return {
    place: matches ? result.place : null,
    error: matches ? result.error : null,
    isLoading: !matches,
    retry,
  };
}
