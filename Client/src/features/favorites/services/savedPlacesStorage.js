import AsyncStorage from '@react-native-async-storage/async-storage';
import { decodeCollection } from '../../../shared/storage/readCollection';

const SAVED_PLACES_KEY = '@ITStepUserApp:savedPlaces:v1';
const SAVED_PLACES_BY_CITY_KEY = '@ITStepUserApp:savedPlacesByCity:v2';

const isValidId = (id) =>
  (typeof id === 'string' && id.trim().length > 0) ||
  (typeof id === 'number' && Number.isFinite(id));

const validIds = (ids) => Array.isArray(ids) && ids.every(isValidId);
const uniqueIds = (ids) => Array.isArray(ids) ? [...new Set(ids.filter(isValidId))] : [];
const isMap = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const validCollections = (value) => isMap(value) && Object.entries(value).every(
  ([city, ids]) => city.trim() && validIds(ids)
);

const normalizeCollections = (value) => Object.fromEntries(
  Object.entries(value)
    .filter(([city]) => city.trim())
    .map(([city, ids]) => [city, uniqueIds(ids)])
);

export async function loadSavedPlaceIds() {
  const raw = await AsyncStorage.getItem(SAVED_PLACES_KEY);
  if (raw === null) return [];
  try {
    return uniqueIds(JSON.parse(raw));
  } catch {
    console.warn('Некоректні дані збережених місць.');
    return [];
  }
}

export async function saveSavedPlaceIds(ids) {
  await AsyncStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(uniqueIds([...ids])));
}

export async function loadSavedPlacesByCity(recover, getLegacyCity) {
  const [legacy, current] = await Promise.allSettled([
    AsyncStorage.getItem(SAVED_PLACES_KEY),
    AsyncStorage.getItem(SAVED_PLACES_BY_CITY_KEY),
  ]);

  // A complete city map is authoritative, including an intentionally empty map.
  // A failure reading that map must never trigger a migration from stale IDs.
  if (current.status === 'rejected') throw current.reason;
  if (current.value !== null) {
    const parsed = await decodeCollection(
      SAVED_PLACES_BY_CITY_KEY, current.value, validCollections, recover
    );
    // Legacy IDs have no city and may refer to places the user has removed.
    const byCity = isMap(parsed) ? normalizeCollections(parsed) : {};
    return { data: { byCity }, needsSave: recover };
  }

  if (legacy.status === 'rejected') throw legacy.reason;
  if (legacy.value === null) return { data: { byCity: {} }, needsSave: recover };

  const ids = uniqueIds(await decodeCollection(SAVED_PLACES_KEY, legacy.value, validIds, recover));
  if (!ids.length) return { data: { byCity: {} }, needsSave: true };

  const legacyCity = await getLegacyCity();
  return { data: { byCity: { [legacyCity]: ids }, legacyCity }, needsSave: true };
}

export async function saveSavedPlacesByCity({ byCity, legacyCity }) {
  await AsyncStorage.setItem(
    SAVED_PLACES_BY_CITY_KEY,
    JSON.stringify(normalizeCollections(byCity))
  );
  // During migration mirror only the original city, never the newly selected city.
  if (legacyCity) await saveSavedPlaceIds(byCity[legacyCity]);
}
