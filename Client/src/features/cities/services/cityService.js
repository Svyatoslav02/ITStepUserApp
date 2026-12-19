import { getApiBaseUrl } from '../../../shared/api/apiConfig';

async function request(path, params = {}) {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
  const url = `${getApiBaseUrl()}/${path}${query ? `?${query}` : ''}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    const body = await response.json();
    if (!response.ok) throw new Error(body?.error || 'Не вдалося завантажити дані.');
    return body;
  } finally {
    clearTimeout(timeout);
  }
}

function normalizePlace(place, categoryOverride) {
  return {
    ...place,
    id: place.id,
    name: place.name || place.title || 'Місце без назви',
    category: categoryOverride || place.category || place.type || '',
    photos: Array.isArray(place.photos) ? place.photos : (place.image ? [place.image] : []),
    reviewCount: place.reviewCount ?? place.reviews?.length ?? 0,
    coordinates: place.coordinates ?? null,
    contacts: place.contacts ?? null,
    workingHours: place.workingHours ?? null,
  };
}

export async function getCities() {
  const cities = await request('cities/');
  const names = cities.map((city) => (typeof city === 'string' ? city : city?.name));
  return [...new Set(names.filter((name) => typeof name === 'string' && name.trim()))];
}

export async function getCategories(language = 'uk') {
  return request('categories/', { lang: language });
}

async function getAccommodation(city, language = 'uk') {
  const hotels = await request('hotels/', { city, lang: language });
  return hotels.map((hotel) => normalizePlace(hotel, 'hotels'));
}

export async function getPlaces(city, language = 'uk') {
  const [places, hotels] = await Promise.all([
    request('places/', { city, lang: language }),
    getAccommodation(city, language),
  ]);
  return [
    ...places.map((place) => normalizePlace(place)),
    ...hotels,
  ];
}

export async function getPlace(city, placeId, language = 'uk') {
  const place = await request('place/', { city, id: placeId, lang: language });
  return place ? normalizePlace(place) : null;
}

export async function getPlaceReviews(city, id) {
  const result = await request('place-reviews/', { city, id });
  return result.place;
}

export async function getCityHistory(city, language = 'uk') {
  return request('history/', { city, lang: language });
}

export async function getCityContent(city, language = 'uk') {
  return request('city-content/', { city, lang: language });
}
