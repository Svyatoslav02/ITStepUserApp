import React from 'react';
import { Linking } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import AppContext from '../../src/core/context/AppContext';
import FavoritesScreen from '../../src/features/favorites/screens/FavoritesScreen';
import PlaceDetailsScreen from '../../src/features/places/screens/PlaceDetailsScreen';
import usePlace from '../../src/features/places/hooks/usePlace';
import theme from '../../src/shared/theme/theme';

jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));
jest.mock('../../src/features/cities/components/CityHeader', () => () => null);
jest.mock('../../src/features/dayPlans/components/PlanPickerModal', () => () => null);
jest.mock('../../src/features/places/hooks/usePlace', () => jest.fn());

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

test('a minimal place does not acquire fictional reviews or empty sections', () => {
  openDetails({ reviewCount: 0, contacts: [], workingHours: ' ' });
  expect(screen.queryByText('ВІДГУКИ')).toBeNull();
  expect(screen.queryByText('КОНТАКТИ')).toBeNull();
  expect(screen.queryByText('ГОДИНИ РОБОТИ')).toBeNull();
});

test('details show the total count, supplied reviews and usable contacts', () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  openDetails({
    contacts: ['Каса · +380 44 123 45 67', 'museum.example.org'],
    workingHours: 'Вт–нд 10:00–18:00',
    reviewCount: 7,
    reviews: [{ author: 'Оксана', text: 'Цікава виставка' }],
  });
  expect(screen.getByText('Відгуків: 7')).toBeOnTheScreen();
  expect(screen.getByText('«Цікава виставка»')).toBeOnTheScreen();
  expect(screen.getByText('Вт–нд 10:00–18:00')).toBeOnTheScreen();
  fireEvent.press(screen.getByText('Каса · +380 44 123 45 67'));
  expect(openURL).toHaveBeenCalledWith('tel:+380441234567');
  fireEvent.press(screen.getByText('museum.example.org'));
  expect(openURL).toHaveBeenCalledWith('https://museum.example.org');
});
