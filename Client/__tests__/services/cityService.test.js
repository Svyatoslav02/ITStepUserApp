process.env.EXPO_PUBLIC_CITY_API_URL = 'http://localhost:8000/api';

const { getCities, getCityHistory, getPlace, getPlaceReviews, getPlaces } = require('../../src/features/cities/services/cityService');

const place = { id: 1, name: 'Кафе', category: 'food' };
const hotel = { id: 2, title: 'Готель', image: 'hotel.jpg', reviews: ['good'] };
const response = (body, ok = true) => ({ ok, json: async () => body });

beforeEach(() => {
  global.fetch = jest.fn(async (url) => {
    const request = new URL(url);
    if (request.pathname.endsWith('/cities/')) return response([{ name: 'City' }]);
    if (request.pathname.endsWith('/places/')) {
      return request.searchParams.get('city') === 'Removed'
        ? response({ error: 'Місто не знайдено' }, false)
        : response([place]);
    }
    if (request.pathname.endsWith('/hotels/')) return response([hotel]);
    if (request.pathname.endsWith('/place/')) {
      return response(request.searchParams.get('id') === '1' ? place : null);
    }
    if (request.pathname.endsWith('/history/')) return response([{ title: 'Історія' }]);
    return response({ error: 'Not found' }, false);
  });
});

test('loads reviews only by catalog city and ID', async () => {
  const details = { ratingCount: 1, reviews: [] };
  global.fetch.mockResolvedValueOnce(response({ place: details }));
  await expect(getPlaceReviews('Київ', 201)).resolves.toEqual(details);
  const request = new URL(global.fetch.mock.calls[0][0]);
  expect(request.pathname).toBe('/api/place-reviews/');
  expect(Object.fromEntries(request.searchParams)).toEqual({ city: 'Київ', id: '201' });
});

test('lists available cities from the API', async () => {
  await expect(getCities()).resolves.toEqual(['City']);
});

test('combines API places and hotels with normalized hotel fields', async () => {
  const places = await getPlaces('City');
  expect(places).toHaveLength(2);
  expect(places[1]).toMatchObject({
    id: 2, name: 'Готель', category: 'hotels', photos: ['hotel.jpg'], reviewCount: 1,
  });
});

test('finds numeric IDs received as strings from navigation', async () => {
  await expect(getPlace('City', '1')).resolves.toMatchObject({ id: 1, name: 'Кафе' });
});

test('returns null for an unknown place', async () => {
  await expect(getPlace('City', 'missing')).resolves.toBeNull();
});

test('requests Ukrainian city history without requiring a language setting', async () => {
  await expect(getCityHistory('City')).resolves.toEqual([{ title: 'Історія' }]);
  expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('lang=uk'), expect.objectContaining({ signal: expect.anything() }));
});

test('surfaces API errors for an unavailable city so the screen can offer retry', async () => {
  await expect(getPlaces('Removed')).rejects.toThrow('Місто не знайдено');
});
