import { useCallback, useEffect, useState } from 'react';

import { useLanguage } from '../../../core/i18n/LanguageProvider';

export default function useCityData(city, load) {
  const { language } = useLanguage();
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    const complete = (data, error) => {
      if (active) setResult({ city, language, load, attempt, data, error });
    };
    load(city, language).then((data) => complete(data, null), (error) => complete(null, error));
    return () => { active = false; };
  }, [city, language, load, attempt]);

  const current = result?.city === city && result.language === language && result?.load === load && result?.attempt === attempt;
  return {
    data: current ? result.data : null,
    error: current ? result.error : null,
    isLoading: !current,
    retry,
  };
}
