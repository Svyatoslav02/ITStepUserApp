import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AppContext from '../../src/core/context/AppContext';

import CitySelectScreen from '../../src/features/cities/screens/CitySelectScreen';

import useCities from '../../src/features/cities/hooks/useCities';

import theme, { darkTheme } from '../../src/shared/theme/theme';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null, MaterialCommunityIcons: () => null }));
jest.mock('../../src/features/cities/hooks/useCities');

beforeEach(() => {
  jest.useFakeTimers();
  useCities.mockReturnValue({ cities: ['Івано-Франківськ'], isLoading: false, error: null });
});

afterEach(() => {
  act(() => jest.runOnlyPendingTimers());
  jest.useRealTimers();
});

function renderSelection(setSelectedCity = jest.fn().mockResolvedValue(undefined)) {
  const navigation = { reset: jest.fn() };
  render(
    <AppContext.Provider value={{ theme, setSelectedCity }}>
      <CitySelectScreen navigation={navigation} />
    </AppContext.Provider>
  );
  return { navigation, setSelectedCity };
}

test('the initial city picker has a working theme control and recolors without losing search', () => {
  const toggleTheme = jest.fn();
  const picker = (palette) => (
    <AppContext.Provider value={{ theme: palette, toggleTheme }}>
      <CitySelectScreen navigation={{}} />
    </AppContext.Provider>
  );
  const { rerender } = render(picker(theme));
  fireEvent.changeText(screen.getByLabelText('Пошук міста'), 'Франк');
  fireEvent.press(screen.getByLabelText('Увімкнути темну тему'));
  expect(toggleTheme).toHaveBeenCalledTimes(1);
  rerender(picker(darkTheme));
  expect(screen.getByLabelText('Увімкнути світлу тему')).toBeOnTheScreen();
  expect(screen.getByDisplayValue('Франк')).toHaveStyle({ color: darkTheme.text });
  expect(screen.getByLabelText('Івано-Франківськ')).toHaveStyle({ backgroundColor: darkTheme.card });
});

test('shows only cities supplied by the service and filters them', () => {
  renderSelection();
  expect(screen.getAllByRole('button', { name: 'Івано-Франківськ' })).toHaveLength(1);
  fireEvent.changeText(screen.getByLabelText('Пошук міста'), '  ФРАНК  ');
  expect(screen.getByRole('button', { name: 'Івано-Франківськ' })).toBeOnTheScreen();
  fireEvent.changeText(screen.getByLabelText('Пошук міста'), 'Львів');
  expect(screen.queryByRole('button', { name: 'Івано-Франківськ' })).not.toBeOnTheScreen();
  expect(screen.getByText('Міст не знайдено. Спробуйте іншу назву.')).toBeOnTheScreen();
});

test('opens the selected city only after its choice has been saved', async () => {
  let finishSaving;
  const save = jest.fn(() => new Promise((resolve) => { finishSaving = resolve; }));
  const { navigation } = renderSelection(save);
  fireEvent.press(screen.getByRole('button', { name: 'Івано-Франківськ' }));
  expect(save).toHaveBeenCalledWith('Івано-Франківськ');
  expect(navigation.reset).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Івано-Франківськ' })).toBeDisabled();
  await act(async () => finishSaving());
  expect(navigation.reset).toHaveBeenCalledWith({
    index: 0, routes: [{ name: 'Main', params: { city: 'Івано-Франківськ' } }],
  });
});

test('keeps selection available for retry if storage fails', async () => {
  const save = jest.fn().mockRejectedValueOnce(new Error('Storage unavailable')).mockResolvedValueOnce(undefined);
  const { navigation } = renderSelection(save);
  fireEvent.press(screen.getByRole('button', { name: 'Івано-Франківськ' }));
  await waitFor(() => expect(screen.getByRole('alert')).toBeOnTheScreen());
  expect(navigation.reset).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Івано-Франківськ' }));
  await waitFor(() => expect(navigation.reset).toHaveBeenCalledTimes(1));
  expect(save).toHaveBeenCalledTimes(2);
});
