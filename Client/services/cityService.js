import cityData from '../data/cityData';

const categories = [
  { id: 'food', icon: 'silverware-fork-knife', uk: 'Їжа', en: 'Food' },
  { id: 'culture', icon: 'drama-masks', uk: 'Культура', en: 'Culture' },
  { id: 'nature', icon: 'tree', uk: 'Природа', en: 'Nature' },
  { id: 'shopping', icon: 'shopping', uk: 'Шопінг', en: 'Shopping' },
  { id: 'entertainment', icon: 'movie-open', uk: 'Розваги', en: 'Entertainment' },
  { id: 'hotels', icon: 'bed', uk: 'Готелі', en: 'Hotels' },
];

const cityCoordinates = {
  'Івано-Франківськ': { latitude: 48.9226, longitude: 24.7111 },
  'Київ': { latitude: 50.4501, longitude: 30.5234 },
  'Львів': { latitude: 49.8397, longitude: 24.0297 },
};

const getLocalized = (section, language) => section?.[language] ?? section?.uk;

export async function getCities() {
  return Object.keys(cityData);
}

export async function getCategories(language = 'uk') {
  return categories.map(({ id, icon, uk, en }) => ({ id, icon, name: language === 'en' ? en : uk }));
}

export async function getAccommodation(city, language = 'uk') {
  const hotels = getLocalized(cityData[city]?.hotels, language) ?? [];
  return hotels.map((hotel) => ({
    ...hotel,
    name: hotel.name || hotel.title || 'Місце без назви',
    category: hotel.category || hotel.type || 'hotel',
    photos: hotel.photos || (hotel.image ? [hotel.image] : []),
    reviewCount: hotel.reviewCount ?? hotel.reviews?.length ?? 0,
    coordinates: hotel.coordinates ?? null,
    contacts: hotel.contacts ?? null,
    workingHours: hotel.workingHours ?? null,
  }));
}

export async function getPlaces(city, language = 'uk') {
  const places = getLocalized(cityData[city]?.places, language) ?? [];
  const accommodation = await getAccommodation(city, language);
  return [...places, ...accommodation.map((hotel) => ({ ...hotel, category: 'hotels' }))];
}

export async function getPlace(city, placeId, language = 'uk') {
  const places = await getPlaces(city, language);
  return places.find((place) => String(place.id) === String(placeId)) ?? null;
}

export async function getCityHistory(city, language = 'uk') {
  return getLocalized(cityData[city]?.history, language) ?? [];
}

export async function getCityContent(city, language = 'uk') {
  const cityRecord = cityData[city];
  return {
    coordinates: cityCoordinates[city] ?? null,
    weather: getLocalized(cityRecord?.weather, language) ?? null,
    events: getLocalized(cityRecord?.events, language) ?? [],
  };
}
