import React from 'react';
import { render, screen } from '@testing-library/react-native';
import AppContext from '../../src/core/context/AppContext';
import DayPlanDetailsScreen from '../../src/features/dayPlans/screens/DayPlanDetailsScreen';
import { getPlace } from '../../src/features/cities/services/cityService';
import theme from '../../src/shared/theme/theme';

jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));
jest.mock('../../src/features/cities/components/CityHeader', () => () => null);
jest.mock('../../src/features/cities/services/cityService', () => ({ getPlace: jest.fn() }));

const start = { latitude: 0, longitude: 0 };
const end = { latitude: 0, longitude: 0.001 };

function showRoute(coordinates) {
  const stops = [
    { city: 'Київ', placeId: '1', name: 'Парк', coordinates: start, visitMinutes: 30 },
    { city: 'Київ', placeId: '2', name: 'Музей', coordinates, visitMinutes: 45 },
  ];
  const dayPlans = [{ id: 'trip', title: 'Прогулянка', stops }];
  render(
    <AppContext.Provider value={{ dayPlans, theme, selectedCity: 'Київ' }}>
      <DayPlanDetailsScreen navigation={{}} route={{ params: { planId: 'trip' } }} />
    </AppContext.Provider>
  );
}

test('stops use catalog previews and fall back to the original description', async () => {
  getPlace.mockResolvedValueOnce({ summary: 'Стежка біля озера.', description: 'Довга розповідь про парк.' })
    .mockResolvedValueOnce({ description: 'Експозиція музею.' });
  showRoute(end);
  expect(await screen.findByText('Стежка біля озера.')).toBeTruthy();
  expect(screen.queryByText('Довга розповідь про парк.')).toBeNull();
  expect(screen.getByText('Експозиція музею.')).toBeTruthy();
});

test('a missing stop has no made-up distance', async () => {
  getPlace.mockResolvedValueOnce({ description: 'Опис парку' }).mockResolvedValueOnce(null);
  showRoute(null);
  expect(await screen.findByText('Опис парку')).toBeTruthy();
  expect(screen.getByText('Відстань до наступної зупинки невідома')).toBeTruthy();
  expect(screen.queryByText(/≈/)).toBeNull();
});

test('fills in missing coordinates from the catalog without changing visit times', async () => {
  getPlace.mockResolvedValueOnce(null).mockResolvedValueOnce({ coordinates: end });
  showRoute(null);
  expect(await screen.findByText('До наступної зупинки: ≈ 111 м по прямій')).toBeTruthy();
  expect(screen.getByText('1 год 15 хв')).toBeTruthy();
});

test('a failed detail request still allows distance calculation from saved stops', async () => {
  getPlace.mockResolvedValueOnce({ description: 'Опис парку' }).mockRejectedValueOnce(new Error('offline'));
  showRoute(end);
  expect(await screen.findByText('Опис парку')).toBeTruthy();
  expect(screen.getByText('До наступної зупинки: ≈ 111 м по прямій')).toBeTruthy();
});
