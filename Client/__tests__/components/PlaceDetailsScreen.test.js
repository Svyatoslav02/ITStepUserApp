import React from 'react';
import { Linking, Share } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import AppContext from '../../src/core/context/AppContext';
import { getPlace } from '../../src/features/cities/services/cityService';
import PlaceDetailsScreen from '../../src/features/places/screens/PlaceDetailsScreen';
import theme from '../../src/shared/theme/theme';

jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null, Feather: () => null }));
jest.mock('../../src/features/cities/components/CityHeader', () => () => null);
jest.mock('../../src/features/cities/services/cityService', () => ({ getPlace: jest.fn() }));

const place = { id: 7, name: 'Парк', coordinates: { latitude: 0, longitude: 0.001 } };

function showDetails(options = {}) {
  const goBack = jest.fn();
  const setLikedPlaces = jest.fn();
  const value = {
    theme,
    dayPlans: [],
    selectedCity: 'Львів',
    savedPlacesByCity: { Львів: [7], Київ: [] },
    setLikedPlaces,
    ...options,
  };
  render(
    <AppContext.Provider value={value}>
      <PlaceDetailsScreen
        navigation={{ goBack }}
        route={{ params: { city: 'Київ', placeId: place.id } }}
      />
    </AppContext.Provider>
  );
  return { goBack, setLikedPlaces };
}

test('retries a failed request and saves to the city from the route', async () => {
  getPlace.mockRejectedValueOnce(new Error('internal detail')).mockResolvedValueOnce(place);
  const { setLikedPlaces } = showDetails();
  expect(screen.getByText('Завантаження місця…')).toBeTruthy();
  const retry = await screen.findByText('Повторити');
  expect(screen.queryByText(/internal detail/)).toBeNull();
  fireEvent.press(retry);
  expect(await screen.findByText('Парк')).toBeTruthy();
  expect(getPlace).toHaveBeenCalledTimes(2);
  expect(getPlace).toHaveBeenLastCalledWith('Київ', 7, 'uk');
  expect(screen.queryByText(/по прямій/)).toBeNull();
  fireEvent.press(screen.getByLabelText('Зберегти в обране'));
  const [toggle, city] = setLikedPlaces.mock.calls[0];
  expect(city).toBe('Київ');
  expect(toggle(new Set([1]))).toEqual(new Set([1, 7]));
});

test('a removed place keeps the back button and hides place actions', async () => {
  getPlace.mockResolvedValueOnce(null);
  const { goBack } = showDetails();
  expect(await screen.findByText('Це місце більше недоступне.')).toBeTruthy();
  expect(screen.queryByText('Google Maps')).toBeNull();
  fireEvent.press(screen.getByLabelText('Повернутися назад'));
  expect(goBack).toHaveBeenCalledTimes(1);
});

test('shows the distance and uses the same coordinates for Maps and Share', async () => {
  getPlace.mockResolvedValueOnce(place);
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction });
  showDetails({
    userLocation: { coordinates: { latitude: 0, longitude: 0 } },
    favoriteStorage: { blocked: true },
  });
  expect(await screen.findByText('Приблизно 111 м по прямій')).toBeTruthy();
  expect(screen.getByLabelText('Зберегти в обране')).toBeDisabled();
  fireEvent.press(screen.getByText('Google Maps'));
  fireEvent.press(screen.getByText('Поділитися'));
  const url = 'https://www.google.com/maps/search/?api=1&query=0%2C0.001';
  expect(open).toHaveBeenCalledWith(url);
  expect(share).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining(url) }));
});
