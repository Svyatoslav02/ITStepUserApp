import React from 'react';
import { Linking } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import AppContext from '../../src/core/context/AppContext';
import FavoritesScreen from '../../src/features/favorites/screens/FavoritesScreen';
import PlaceDetailsScreen from '../../src/features/places/screens/PlaceDetailsScreen';
import { getPlaceReviews } from '../../src/features/cities/services/cityService';
import usePlace from '../../src/features/places/hooks/usePlace';
import theme from '../../src/shared/theme/theme';

jest.mock('../../src/features/cities/services/cityService', () => ({ getPlaceReviews: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));
jest.mock('../../src/features/cities/components/CityHeader', () => () => null);
jest.mock('../../src/features/dayPlans/components/PlanPickerModal', () => () => null);
jest.mock('../../src/features/places/hooks/usePlace', () => jest.fn());

test('saved places show guidance only for an empty collection, and keep search available for no matches', () => {
  const saved = (ids) => (
    <FavoritesScreen
      places={[{ id: 1, name: 'Ратуша' }, { id: 2, name: 'Парк' }]}
      categories={[]}
      city="Івано-Франківськ"
      theme={theme}
      dayPlanKeys={new Set()}
      likedPlaces={new Set(ids)}
    />
  );
  const view = render(saved([]));
  expect(screen.getByText(/Натисніть сердечко/)).toBeOnTheScreen();
  expect(screen.queryByPlaceholderText('Назва місця')).toBeNull();
  expect(screen.getByText('Місто в Google Maps')).toBeOnTheScreen();

  view.rerender(saved([1]));
  fireEvent.changeText(screen.getByPlaceholderText('Назва місця'), 'Парк');
  expect(screen.getByText(/Нічого не знайдено/)).toBeOnTheScreen();
  expect(screen.queryByText(/Натисніть сердечко/)).toBeNull();
  fireEvent.press(screen.getByLabelText('Очистити пошук'));
  expect(screen.getByText('Ратуша')).toBeOnTheScreen();

  fireEvent.changeText(screen.getByPlaceholderText('Назва місця'), 'Ратуша');
  view.rerender(saved([]));
  view.rerender(saved([2]));
  expect(screen.getByText('Парк')).toBeOnTheScreen();
  expect(screen.getByPlaceholderText('Назва місця').props.value).toBe('');
});

test('saved accommodation filters use the subtype returned by the hotels endpoint', () => {
  const places = [
    { id: 1, name: 'Hostel A', category: 'hotels', accommodationType: 'hostel' },
    { id: 2, name: 'Hotel B', category: 'hotels', accommodationType: 'hotel' },
    { id: 3, name: 'Motel C', category: 'hotels', accommodationType: 'motel' },
  ];
  const open = jest.fn();
  render(
    <FavoritesScreen
      places={places}
      categories={[]}
      city="Львів"
      theme={theme}
      dayPlanKeys={new Set()}
      likedPlaces={new Set([1, 2])}
      onPlacePress={open}
    />
  );
  expect(screen.queryByText('Motel C')).toBeNull();
  fireEvent.press(screen.getByRole('button', { name: 'Фільтр: Хостели' }));
  expect(screen.queryByText('Hotel B')).toBeNull();
  fireEvent.press(screen.getByText('Hostel A'));
  expect(open).toHaveBeenCalledWith(places[0]);
});

function openDetails(fields) {
  usePlace.mockReturnValue({ place: { id: 1, name: 'Музей', ...fields } });
  render(
    <AppContext.Provider value={{ selectedCity: 'Київ', theme, dayPlans: [] }}>
      <PlaceDetailsScreen route={{ params: { placeId: 1 } }} navigation={{}} />
    </AppContext.Provider>
  );
}

test('saved cards show the preview and place details add the full text', () => {
  const place = { id: 1, name: 'Ратуша', summary: 'Вежа з годинником.', description: 'Опівдні грає сурмач.' };
  const legacy = { id: 2, name: 'Театр', description: 'Камерна сцена.' };
  const list = render(
    <FavoritesScreen
      places={[place, legacy]}
      categories={[]}
      city="Чернівці"
      theme={theme}
      dayPlanKeys={new Set()}
      likedPlaces={new Set([1, 2])}
      onPlacePress={jest.fn()}
    />
  );
  expect(screen.getByText(place.summary)).toBeTruthy();
  expect(screen.queryByText(place.description)).toBeNull();
  expect(screen.getByText(legacy.description)).toBeTruthy();
  list.unmount();

  openDetails(place);
  expect(screen.getByText(place.summary)).toBeTruthy();
  expect(screen.getByText(place.description)).toBeTruthy();
});

test('saved cards show community reviews only for their city and update after deletion', () => {
  const place = { id: 1, name: 'Ратуша', community: { count: 1, rating: 4, preview: 'Новий відгук' } };
  const list = (reviewSummaries) => (
    <AppContext.Provider value={{ reviewSummaries }}>
      <FavoritesScreen places={[place]} categories={[]} city="Чернівці" theme={theme}
        dayPlanKeys={new Set()} likedPlaces={new Set([1])} onPlacePress={jest.fn()} />
    </AppContext.Provider>
  );
  const empty = { 1: { count: 0, rating: null, preview: null } };
  const view = render(list({ Київ: empty }));
  expect(screen.getByText('4 / 5 · 1 відгук')).toBeTruthy();
  expect(screen.getByText('«Новий відгук»')).toBeTruthy();
  view.rerender(list({ Чернівці: empty }));
  expect(screen.queryByText('«Новий відгук»')).toBeNull();
  expect(screen.queryByLabelText('Оцінка 4 з 5')).toBeNull();
});

test('details do not repeat a description supplied as the preview', () => {
  openDetails({ summary: 'Камерна сцена.', description: 'Камерна сцена.' });
  expect(screen.getAllByText('Камерна сцена.')).toHaveLength(1);
});

test('a minimal place does not acquire fictional reviews or empty sections', () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  openDetails({ reviewCount: 0, contacts: [], workingHours: ' ' });
  fireEvent.press(screen.getByText('Відгуки в Google Maps'));
  expect(decodeURIComponent(openURL.mock.calls[0][0])).toContain('query=Музей, Київ');
  expect(getPlaceReviews).not.toHaveBeenCalled();
  expect(screen.queryByText('ВІДГУКИ')).toBeNull();
  expect(screen.queryByText('КОНТАКТИ')).toBeNull();
  expect(screen.queryByText('ГОДИНИ РОБОТИ')).toBeNull();
});

test('details show Google reviews on demand with their author, source and usable contacts', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  openDetails({
    contacts: ['Каса · +380 44 123 45 67', 'museum.example.org'],
    workingHours: 'Вт–нд 10:00–18:00',
    googleReviewsEnabled: true,
    reviews: [{ author: 'Гість', text: 'Старий коментар' }],
  });
  expect(screen.queryByText(/Старий коментар/)).toBeNull();
  expect(getPlaceReviews).not.toHaveBeenCalled();
  getPlaceReviews.mockResolvedValueOnce({
    ratingCount: 7, rating: 4.6, url: 'https://example.org/reviews',
    reviews: [{
      authorAttribution: { displayName: 'Оксана', uri: 'https://example.org/profile' },
      text: { text: 'Цікава виставка' }, rating: 5,
    }],
    attributions: [{ provider: 'Партнер', providerUri: 'https://example.org/source' }],
  });
  fireEvent.press(screen.getByText('Показати відгуки'));
  expect(await screen.findByText('Цікава виставка')).toBeOnTheScreen();
  expect(getPlaceReviews).toHaveBeenCalledWith('Київ', 1);
  expect(screen.getByText(/Оцінок 7/)).toBeOnTheScreen();
  fireEvent.press(screen.getByText('Оксана'));
  expect(openURL).toHaveBeenCalledWith('https://example.org/profile');
  fireEvent.press(screen.getByText('Партнер'));
  expect(openURL).toHaveBeenCalledWith('https://example.org/source');
  fireEvent.press(screen.getByText('Усі відгуки в Google Maps'));
  expect(openURL).toHaveBeenCalledWith('https://example.org/reviews');
  expect(screen.getByText('Вт–нд 10:00–18:00')).toBeOnTheScreen();
  fireEvent.press(screen.getByText('Каса · +380 44 123 45 67'));
  expect(openURL).toHaveBeenCalledWith('tel:+380441234567');
  fireEvent.press(screen.getByText('museum.example.org'));
  expect(openURL).toHaveBeenCalledWith('https://museum.example.org');
});

test('review failures leave the place usable and allow retry without fake ratings', async () => {
  getPlaceReviews.mockRejectedValueOnce(new Error('provider detail')).mockResolvedValueOnce({ reviews: [] });
  openDetails({ googleReviewsEnabled: true });
  fireEvent.press(screen.getByText('Показати відгуки'));
  fireEvent.press(await screen.findByText('Повторити'));
  expect(await screen.findByText(/ще немає доступних відгуків/)).toBeOnTheScreen();
  expect(screen.queryByText(/provider detail/)).toBeNull();
  expect(screen.queryByText(/Оцінок/)).toBeNull();
});
