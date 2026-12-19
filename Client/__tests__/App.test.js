import React from 'react';

import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import App from '../App';

const KEY = '@ITStepUserApp:savedPlaces:v1';
const CITY_KEY = '@ITStepUserApp:savedPlacesByCity:v2';

jest.mock('expo-font', () => ({
  useFonts: () => [true, null],
}));

jest.mock('../src/features/location/hooks/useUserLocation', () => () => ({
  permissionStatus: 'unknown',
  locationStatus: 'idle',
  coordinates: null,
  canAskAgain: true,
  requestLocation: jest.fn(),
  openLocationSettings: jest.fn(),
  refreshLocation: jest.fn(),
}));

jest.mock('../src/features/dayPlans/hooks/useDayPlans', () => () => ({
  plans: [],
  isReady: true,
  storageError: false,
  createPlan: jest.fn(),
  deletePlan: jest.fn(),
  addStopToPlan: jest.fn(),
  removeStopFromPlan: jest.fn(),
  moveStopInPlan: jest.fn(),
  updateVisitMinutesInPlan: jest.fn(),
}));

jest.mock('../src/features/cities/services/cityService', () => ({
  getCities: jest.fn(async () => ['City']),
}));

jest.mock('../src/core/navigation/RootNavigator', () => {
  const React = require('react');
  const AppContext = require('../src/core/context/AppContext').default;
  const StorageNotice = require('../src/shared/components/StorageNotice').default;
  const { Text, Button, View } = require('react-native');

  return function MockRootNavigator() {
    const {
      likedPlaces,
      setLikedPlaces,
      favoriteStorage,
      theme,
      toggleTheme,
      selectedCity,
    } = React.useContext(AppContext);

    if (!selectedCity) {
      return (
        <Text accessibilityRole="header">
          КУДИ ЇДЕМО?
        </Text>
      );
    }

    return (
      <View>
        <Text>{selectedCity}</Text>
        <Button title={theme.dark ? 'Light mode' : 'Dark mode'} onPress={toggleTheme} />
        <StorageNotice storage={favoriteStorage} label="Обране" theme={theme} />

        <Text testID="favorites">
          {JSON.stringify([...likedPlaces])}
        </Text>

        <Button
          title="Save place"
          onPress={() =>
            setLikedPlaces((ids) =>
              new Set([...ids, 'place-2'])
            )
          }
        />

        <Button
          title="Remove place"
          onPress={() =>
            setLikedPlaces((ids) =>
              new Set(
                [...ids].filter((id) => id !== 'place-1')
              )
            )
          }
        />
      </View>
    );
  };
});

// Simulate a failure or delay only for favourites, regardless of startup read order.
const readItem = AsyncStorage.getItem.getMockImplementation();
afterEach(() => AsyncStorage.getItem.mockImplementation(readItem));

beforeEach(async () => {
  await AsyncStorage.setItem('selectedCity', 'City');
});

test('restores favorites before persisting and opens the saved city', async () => {
  await AsyncStorage.setItem(KEY, '["place-1"]');

  const { unmount } = render(<App />);

  expect(await screen.findByText('City')).toBeOnTheScreen();

  expect(screen.getByTestId('favorites')).toHaveTextContent(
    '["place-1"]'
  );

  await waitFor(() =>
    expect(AsyncStorage.setItem).toHaveBeenLastCalledWith(
      KEY,
      '["place-1"]'
    )
  );

  expect(AsyncStorage.setItem).not.toHaveBeenCalledWith(KEY, '[]');

  unmount();
});

test('waits for saved favorites before opening the city or writing to storage', async () => {
  let resolveFavorites;

  AsyncStorage.getItem.mockImplementation((key) =>
    key === KEY ? new Promise((resolve) => { resolveFavorites = resolve; }) : readItem(key)
  );

  render(<App />);

  await act(async () => {});

  expect(screen.queryByTestId('favorites')).not.toBeOnTheScreen();

  expect(
    AsyncStorage.setItem.mock.calls.filter(
      ([key]) => key === KEY
    )
  ).toEqual([]);

  await act(async () => resolveFavorites('["place-1"]'));

  expect(
    await screen.findByTestId('favorites')
  ).toHaveTextContent('["place-1"]');

  expect(AsyncStorage.setItem).not.toHaveBeenCalledWith(KEY, '[]');
});

test('persists saving, duplicate prevention and removal through app state', async () => {
  await AsyncStorage.setItem(KEY, '["place-1"]');

  const { unmount } = render(<App />);

  await screen.findByText('City');

  fireEvent.press(screen.getByText('Save place'));
  fireEvent.press(screen.getByText('Save place'));

  await waitFor(() =>
    expect(AsyncStorage.setItem).toHaveBeenLastCalledWith(
      KEY,
      '["place-1","place-2"]'
    )
  );

  fireEvent.press(screen.getByText('Remove place'));

  await waitFor(() =>
    expect(AsyncStorage.setItem).toHaveBeenLastCalledWith(
      KEY,
      '["place-2"]'
    )
  );

  unmount();

  render(<App />);

  await screen.findByText('City');

  expect(screen.getByTestId('favorites')).toHaveTextContent(
    '["place-2"]'
  );
});

test('does not overwrite existing favorites if restoring storage fails', async () => {
  const errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});

  AsyncStorage.getItem.mockImplementation((key) =>
    key === KEY ? Promise.reject(new Error('Storage unavailable')) : readItem(key)
  );

  render(<App />);

  await screen.findByText('City');

  fireEvent.press(screen.getByText('Save place'));

  await waitFor(() => expect(errorLog).toHaveBeenCalled());

  expect(
    AsyncStorage.setItem.mock.calls.filter(
      ([key]) => key === KEY
    )
  ).toEqual([]);

  errorLog.mockRestore();
});

test('returns to city selection if the saved city is no longer available', async () => {
  await AsyncStorage.setItem('selectedCity', 'Removed city');

  render(<App />);

  expect(
    await screen.findByRole('header', { name: 'КУДИ ЇДЕМО?' })
  ).toBeOnTheScreen();

  expect(screen.queryByTestId('favorites')).not.toBeOnTheScreen();
});

test('shows a retry for a failed favorites write and saves edits without losing other cities', async () => {
  await AsyncStorage.setItem(CITY_KEY, JSON.stringify({ City: ['place-1'], Other: [3] }));
  render(<App />);
  await screen.findByText('City');
  AsyncStorage.setItem.mockRejectedValueOnce(new Error('Full'));
  fireEvent.press(screen.getByText('Save place'));
  const retry = await screen.findByRole('button', { name: 'Обране. Повторити' });
  expect(screen.getByTestId('favorites')).toHaveTextContent('["place-1","place-2"]');
  fireEvent.press(retry);
  await waitFor(() => expect(screen.queryByText('Повторити')).toBeNull());
  expect(JSON.parse(await AsyncStorage.getItem(CITY_KEY))).toEqual({
    City: ['place-1', 'place-2'], Other: [3],
  });
});

test('recovers malformed favorites without resurrecting stale legacy IDs', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await AsyncStorage.setItem(KEY, '["removed"]');
  await AsyncStorage.setItem(CITY_KEY, '{broken');
  render(<App />);
  const recover = await screen.findByRole('button', { name: 'Обране. Відновити' });
  fireEvent.press(screen.getByText('Save place'));
  expect(await AsyncStorage.getItem(CITY_KEY)).toBe('{broken');
  fireEvent.press(recover);
  await waitFor(() => expect(screen.queryByText('Відновити')).toBeNull());
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(expect.stringContaining(CITY_KEY + ':backup:'), '{broken');
  fireEvent.press(screen.getByText('Save place'));
  await waitFor(async () => expect(JSON.parse(await AsyncStorage.getItem(CITY_KEY))).toEqual({ City: ['place-2'] }));
});

test('a manual theme selection survives reopening the app', async () => {
  const key = '@ITStepUserApp:theme:v1';
  await AsyncStorage.setItem(key, 'light');
  const app = render(<App />);
  fireEvent.press(await screen.findByText('Dark mode'));
  expect(await screen.findByText('Light mode')).toBeOnTheScreen();
  await waitFor(() => expect(AsyncStorage.setItem).toHaveBeenCalledWith(key, 'dark'));
  app.unmount();
  render(<App />);
  expect(await screen.findByText('Light mode')).toBeOnTheScreen();
  fireEvent.press(screen.getByText('Light mode'));
  await waitFor(() => expect(AsyncStorage.setItem).toHaveBeenCalledWith(key, 'light'));
});
