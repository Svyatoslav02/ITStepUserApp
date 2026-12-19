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

export async function getCategories() {
  return request('categories/', { lang: 'uk' });
}

async function getAccommodation(city) {
  const hotels = await request('hotels/', { city, lang: 'uk' });
  return hotels.map((hotel) => normalizePlace(hotel, 'hotels'));
}

export async function getPlaces(city) {
  const [places, hotels] = await Promise.all([
    request('places/', { city, lang: 'uk' }),
    getAccommodation(city),
  ]);
  return [
    ...places.map((place) => normalizePlace(place)),
    ...hotels,
  ];
}

export async function getPlace(city, placeId) {
  const place = await request('place/', { city, id: placeId, lang: 'uk' });
  return place ? normalizePlace(place) : null;
}

export async function getPlaceReviews(city, id) {
  const result = await request('place-reviews/', { city, id });
  return result.place;
}

export async function getCityHistory(city) {
  return request('history/', { city, lang: 'uk' });
}

export async function getCityContent(city) {
  return request('city-content/', { city, lang: 'uk' });
}
