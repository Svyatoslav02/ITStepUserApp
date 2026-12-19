import { Alert, Linking, Platform, Share } from 'react-native';

const getMapQuery = (place, city) => {
  const latitude = place?.latitude ?? place?.coordinates?.latitude;
  const longitude = place?.longitude ?? place?.coordinates?.longitude;

  if (Number.isFinite(latitude) && Math.abs(latitude) <= 90
    && Number.isFinite(longitude) && Math.abs(longitude) <= 180) {
    return `${latitude},${longitude}`;
  }

  const parts = [place?.name || place?.title, place?.address].filter(Boolean);
  if (city && !parts.some((part) => part.split(',').some((item) => item.trim() === city))) {
    parts.push(city);
  }
  return parts.join(', ');
};

export const getMapUrl = (place, city) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(getMapQuery(place, city))}`;

export function getContactUrl(line) {
  const value = line.replace(/^.+?(?: · |: )/, '').trim();
  if (/^\+?[\d ()-]+$/.test(value)) {
    const phone = value.replace(/[ ()-]/g, '');
    return /^\+?\d{7,15}$/.test(phone) ? 'tel:' + phone : null;
  }
  if (/^[^\s@:?]+@[^\s@:?]+\.[^\s@:?]+$/.test(value)) return 'mailto:' + value;
  if (/^(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/?#]\S*)?$/i.test(value)) {
    return /^https?:/i.test(value) ? value : 'https://' + value;
  }
  return null;
}

function notify(message) {
  if (Platform.OS === 'web') globalThis.alert(message);
  else Alert.alert(message);
}

const original = (text) => text;

export async function openExternalLink(url, tr = original) {
  try {
    await Linking.openURL(url);
  } catch {
    notify(tr('Не вдалося відкрити посилання. Перевірте доступні застосунки.'));
  }
}

export const openPlaceInMaps = (place, city, tr) => openExternalLink(getMapUrl(place, city), tr);

export async function sharePlace(place, city, tr = original) {
  const name = place?.name || place?.title || tr('Місце');
  const address = place?.address || city;
  const link = getMapUrl(place, city);
  const message = [name, address, link].filter(Boolean).join('\n');
  try {
    if (Platform.OS === 'web' && !globalThis.navigator?.share) {
      globalThis.prompt(tr('Скопіюйте посилання на місце'), link);
      return;
    }
    await Share.share({ title: name, message });
  } catch (error) {
    if (error?.name !== 'AbortError') notify(tr('Не вдалося поділитися місцем. Спробуйте ще раз.'));
  }
}
