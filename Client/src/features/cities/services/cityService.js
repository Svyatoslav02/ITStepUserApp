import request from '../../../shared/api/request';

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
