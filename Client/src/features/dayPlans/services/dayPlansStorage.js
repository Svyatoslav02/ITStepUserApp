import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  normalizePlans,
  normalizeStops,
} from '../utils/dayPlanUtils';

export const DAY_PLANS_KEY = '@ITStepUserApp:dayPlans:v1';
export const LEGACY_DAY_PLAN_KEY = '@ITStepUserApp:dayPlan:v1';

export async function loadDayPlans() {
  const storedPlans = await AsyncStorage.getItem(DAY_PLANS_KEY);

  if (storedPlans !== null) {
    return normalizePlans(JSON.parse(storedPlans));
  }

  const legacyValue = await AsyncStorage.getItem(LEGACY_DAY_PLAN_KEY);

  if (legacyValue === null) {
    return [];
  }

  const legacyStops = JSON.parse(legacyValue);

  if (!Array.isArray(legacyStops)) {
    throw new Error('Legacy day plan must be an array.');
  }

  const stops = normalizeStops(legacyStops);

  if (stops.length === 0) {
    return [];
  }

  return [
    {
      id: 'legacy-day-plan',
      title: 'Мій план',
      date: null,
      stops,
    },
  ];
}

export async function saveDayPlans(plans) {
  await AsyncStorage.setItem(
    DAY_PLANS_KEY,
    JSON.stringify(plans)
  );
}