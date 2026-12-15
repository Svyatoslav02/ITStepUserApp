const API_URL = process.env.EXPO_PUBLIC_CITY_API_URL;

function getApiBaseUrl() {
  const baseUrl = API_URL?.trim().replace(/\/+$/, '');
  if (!baseUrl) {
    throw new Error('Адрес сервера міських даних не налаштовано. Вкажіть EXPO_PUBLIC_CITY_API_URL у Client/.env.');
  }
  return baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
}

async function request(path, params = {}) {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
  const url = `${getApiBaseUrl()}/${path}${query ? `?${query}` : ''}`;

  let response;
  try {
    response = await fetch(url);
  } catch (_error) {
    throw new Error('Не вдалося з’єднатися із сервером. Перевірте інтернет і адресу API.');
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || 'Не вдалося завантажити дані. Спробуйте ще раз.');
  }

  return response.json();
}

function normalizePlace(place, categoryOverride) {
  return {
    ...place,
    id: place.id,
    name: place.name || place.title || 'Місце без назви',
    category: categoryOverride || place.category || place.type || '',
    photos: place.photos || (place.image ? [place.image] : []),
    reviewCount: place.reviewCount ?? place.reviews?.length ?? 0,
    coordinates: place.coordinates ?? null,
    contacts: place.contacts ?? null,
    workingHours: place.workingHours ?? null,
  };
}

export async function getCities() {
  const cities = await request('cities/');
  return cities.map((city) => (typeof city === 'string' ? city : city.name)).filter(Boolean);
}

export async function getCategories(language = 'uk') {
  return request('categories/', { lang: language });
}

export async function getAccommodation(city, language = 'uk') {
  const hotels = await request('hotels/', { city, lang: language });
  return hotels.map((hotel) => normalizePlace(hotel, 'hotels'));
}

export async function getPlaces(city, language = 'uk') {
  const [places, hotels] = await Promise.all([
    request('places/', { city, lang: language }),
    request('hotels/', { city, lang: language }),
  ]);
  return [
    ...places.map((place) => normalizePlace(place)),
    ...hotels.map((hotel) => normalizePlace(hotel, 'hotels')),
  ];
}

export async function getPlace(city, placeId, language = 'uk') {
  const place = await request('place/', { city, id: placeId, lang: language });
  return place ? normalizePlace(place) : null;
}

export async function getCityHistory(city, language = 'uk') {
  return request('history/', { city, lang: language });
}

export async function getCityContent(city, language = 'uk') {
  return request('city-content/', { city, lang: language });
}
