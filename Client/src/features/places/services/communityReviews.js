import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBaseUrl } from '../../../shared/api/apiConfig';
import request from '../../../shared/api/request';

const endpoint = 'community-reviews/';

// A different API, city or place must never receive another review's edit key.
function storageKey(city, id) {
  return '@ITStepUserApp:review:' + JSON.stringify([getApiBaseUrl(), city, id]);
}

export async function readReviews(city, id, offset = 0) {
  let key;
  let canEdit = true;
  try {
    key = await AsyncStorage.getItem(storageKey(city, id));
  } catch {
    // Still show public reviews, but do not overwrite a key we couldn't read.
    canEdit = false;
  }
  const headers = key ? { Authorization: 'Bearer ' + key } : {};
  const { newKey, ...page } = await request(endpoint, { city, id, offset }, { headers });
  return { ...page, editKey: canEdit ? key || newKey : null };
}

export async function writeReview(city, id, editKey, fields) {
  if (!editKey) throw new Error('Немає ключа відгуку.');
  const slot = storageKey(city, id);
  const savedKey = await AsyncStorage.getItem(slot);
  if (savedKey && savedKey !== editKey) throw new Error('Оновіть відгуки.');
  // Persist before publishing so a failed write or a timeout cannot orphan a review.
  if (!savedKey) await AsyncStorage.setItem(slot, editKey);
  const result = await request(endpoint, { city, id }, {
    method: fields ? 'POST' : 'DELETE',
    headers: { Authorization: 'Bearer ' + editKey, 'Content-Type': 'application/json' },
    ...(fields ? { body: JSON.stringify(fields) } : {}),
  });
  return { ...result, editKey };
}
