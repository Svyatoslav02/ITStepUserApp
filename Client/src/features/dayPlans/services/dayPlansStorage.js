import AsyncStorage from '@react-native-async-storage/async-storage';
import { decodeCollection } from '../../../shared/storage/readCollection';

import {
  normalizePlans,
  normalizeStop,
  normalizeStops,
} from '../utils/dayPlanUtils';

export const DAY_PLANS_KEY = '@ITStepUserApp:dayPlans:v1';
export const LEGACY_DAY_PLAN_KEY = '@ITStepUserApp:dayPlan:v1';

const validStops = (stops) => Array.isArray(stops) && stops.every((stop) => !!normalizeStop(stop));
const hasText = (value) => typeof value === 'string' && value.trim().length > 0;
const canRecoverPlan = (plan) =>
  hasText(plan?.title) || hasText(plan?.date) || hasText(plan?.id) ||
  (Array.isArray(plan?.stops) && plan.stops.some((stop) => !!normalizeStop(stop)));

function validPlans(plans) {
  if (!Array.isArray(plans)) return false;
  const ids = new Set();
  for (const plan of plans) {
    if (!hasText(plan?.id) || ids.has(plan.id) || !validStops(plan.stops)) return false;
    ids.add(plan.id);
  }
  return true;
}

export async function loadDayPlans(recover = false) {
  const storedPlans = await AsyncStorage.getItem(DAY_PLANS_KEY);

  if (storedPlans !== null) {
    const parsed = await decodeCollection(DAY_PLANS_KEY, storedPlans, validPlans, recover);
    const data = normalizePlans(Array.isArray(parsed) ? parsed.filter(canRecoverPlan) : []);
    return { data, needsSave: recover };
  }

  const legacyValue = await AsyncStorage.getItem(LEGACY_DAY_PLAN_KEY);

  if (legacyValue === null) {
    return { data: [] };
  }

  const legacyStops = await decodeCollection(LEGACY_DAY_PLAN_KEY, legacyValue, validStops, recover);
  const stops = normalizeStops(legacyStops);
  const data = stops.length
    ? [{ id: 'legacy-day-plan', title: 'Мій план', date: null, stops }]
    : [];
  return { data, needsSave: true };
}

export async function saveDayPlans(plans) {
  await AsyncStorage.setItem(
    DAY_PLANS_KEY,
    JSON.stringify(plans)
  );
}
