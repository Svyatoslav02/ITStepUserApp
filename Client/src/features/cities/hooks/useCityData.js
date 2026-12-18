import { useCallback, useEffect, useState } from 'react';

export default function useCityData(city, load) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    const complete = (data, error) => {
      if (active) setResult({ city, load, attempt, data, error });
    };
    load(city).then((data) => complete(data, null), (error) => complete(null, error));
    return () => { active = false; };
  }, [city, load, attempt]);

  const current = result?.city === city && result?.load === load && result?.attempt === attempt;
  return {
    data: current ? result.data : null,
    error: current ? result.error : null,
    isLoading: !current,
    retry,
  };
}
