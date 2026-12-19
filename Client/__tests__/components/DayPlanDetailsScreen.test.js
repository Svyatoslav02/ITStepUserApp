import React from 'react';
import { PanResponder } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AppContext from '../../src/core/context/AppContext';
import DayPlanDetailsScreen from '../../src/features/dayPlans/screens/DayPlanDetailsScreen';
import { getPlace } from '../../src/features/cities/services/cityService';
import theme from '../../src/shared/theme/theme';

jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));
jest.mock('../../src/features/cities/components/CityHeader', () => () => null);
jest.mock('../../src/features/cities/services/cityService', () => ({ getPlace: jest.fn() }));

const start = { latitude: 0, longitude: 0 };
const end = { latitude: 0, longitude: 0.001 };

function showRoute(coordinates, actions = {}) {
  const stops = [
    { city: 'Київ', placeId: '1', name: 'Парк', coordinates: start, visitMinutes: 30 },
    { city: 'Київ', placeId: '2', name: 'Музей', coordinates, visitMinutes: 45 },
  ];
  const dayPlans = [{ id: 'trip', title: 'Прогулянка', stops }];
  render(
    <AppContext.Provider value={{ dayPlans, theme, selectedCity: 'Київ', ...actions }}>
      <DayPlanDetailsScreen navigation={{}} route={{ params: { planId: 'trip' } }} />
    </AppContext.Provider>
  );
}

const handle = (name) => screen.getByRole('button', { name: 'Змінити порядок: ' + name });

test('one stop has no reordering gesture and still allows editing its visit time', async () => {
  getPlace.mockResolvedValueOnce({ summary: 'Сад' });
  const stops = [{ city: 'Київ', placeId: '1', name: 'Парк', coordinates: start, visitMinutes: 30 }];
  showRoute(null, { dayPlans: [{ id: 'trip', title: 'Прогулянка', stops }] });
  await screen.findByText('Сад');
  expect(screen.queryByRole('button', { name: /Змінити порядок:/ })).toBeNull();
  expect(screen.getByLabelText('Перемістити зупинку вгору')).toBeDisabled();
  expect(screen.getByLabelText('Перемістити зупинку вниз')).toBeDisabled();
  expect(screen.getByLabelText('Час відвідування: Парк, хвилин')).toBeEnabled();
});

test('selecting a stop only moves it when a different position is chosen', async () => {
  getPlace.mockResolvedValueOnce({ summary: 'Сад' }).mockResolvedValueOnce(null);
  const moveDayPlanStopInPlan = jest.fn();
  showRoute(end, { moveDayPlanStopInPlan });
  await screen.findByText('Сад');
  fireEvent.press(handle('Парк'));
  expect(handle('Парк')).toBeSelected();
  expect(handle('Музей')).not.toBeSelected();
  fireEvent.press(handle('Парк'));
  expect(handle('Парк')).not.toBeSelected();
  expect(moveDayPlanStopInPlan).not.toHaveBeenCalled();
  fireEvent.press(handle('Музей'));
  fireEvent.press(handle('Парк'));
  expect(moveDayPlanStopInPlan).toHaveBeenCalledTimes(1);
  expect(moveDayPlanStopInPlan).toHaveBeenCalledWith('trip', 'Київ', '2', -1);
  expect(handle('Музей')).not.toBeSelected();
});

test('editing time cancels selection and the arrow buttons still work independently', async () => {
  getPlace.mockResolvedValueOnce({ summary: 'Сад' }).mockResolvedValueOnce(null);
  const moveDayPlanStopInPlan = jest.fn();
  const updateDayPlanVisitMinutesInPlan = jest.fn();
  showRoute(end, { moveDayPlanStopInPlan, updateDayPlanVisitMinutesInPlan });
  await screen.findByText('Сад');
  fireEvent.press(handle('Парк'));
  const input = screen.getByLabelText('Час відвідування: Музей, хвилин');
  fireEvent(input, 'focus');
  fireEvent.changeText(input, '85');
  fireEvent(input, 'blur');
  expect(handle('Парк')).not.toBeSelected();
  expect(updateDayPlanVisitMinutesInPlan).toHaveBeenCalledWith('trip', 'Київ', '2', 85);
  expect(moveDayPlanStopInPlan).not.toHaveBeenCalled();
  fireEvent.press(screen.getAllByLabelText('Перемістити зупинку вниз')[0]);
  expect(moveDayPlanStopInPlan).toHaveBeenCalledWith('trip', 'Київ', '1', 1);
});

test('touch scroll is free before selection and a cancelled drag does not change the route', async () => {
  const responder = jest.spyOn(PanResponder, 'create');
  const moveDayPlanStopInPlan = jest.fn();
  getPlace.mockResolvedValueOnce({ summary: 'Сад' }).mockResolvedValueOnce(null);
  showRoute(end, { moveDayPlanStopInPlan });
  await screen.findByText('Сад');
  const pan = responder.mock.calls[0][0];
  const touch = { nativeEvent: { pageY: 100 } };
  const gesture = { dx: 2, dy: 15, numberActiveTouches: 1 };
  pan.onStartShouldSetPanResponderCapture(touch);
  expect(pan.onMoveShouldSetPanResponderCapture(touch, gesture)).toBe(false);
  fireEvent(handle('Парк'), 'longPress');
  expect(pan.onMoveShouldSetPanResponderCapture(touch, gesture)).toBe(true);
  expect(pan.onMoveShouldSetPanResponderCapture(touch, { ...gesture, dx: 40 })).toBe(false);
  act(() => pan.onPanResponderTerminate());
  expect(handle('Парк')).not.toBeSelected();
  expect(moveDayPlanStopInPlan).not.toHaveBeenCalled();
});

test('a mouse drag moves a stop on release, without requiring a prior tap', async () => {
  const responder = jest.spyOn(PanResponder, 'create');
  const moveDayPlanStopInPlan = jest.fn();
  getPlace.mockResolvedValueOnce({ summary: 'Сад' }).mockResolvedValueOnce(null);
  showRoute(end, { moveDayPlanStopInPlan });
  await screen.findByText('Сад');
  for (const row of screen.getAllByTestId(/^plan-stop-/)) {
    fireEvent(row, 'layout', { nativeEvent: { layout: { height: 320 } } });
  }
  const pan = responder.mock.calls[0][0];
  const mouse = (type, pageY) => ({ nativeEvent: { type, pageY } });
  pan.onStartShouldSetPanResponderCapture(mouse('mousedown', 100));
  expect(pan.onMoveShouldSetPanResponderCapture(mouse('mousemove', 115),
    { dx: 1, dy: 15, numberActiveTouches: 1 })).toBe(true);
  act(() => pan.onPanResponderGrant(mouse('mousemove', 115)));
  act(() => pan.onPanResponderMove(mouse('mousemove', 330)));
  expect(handle('Парк')).toBeSelected();
  expect(moveDayPlanStopInPlan).not.toHaveBeenCalled();
  act(() => pan.onPanResponderRelease());
  expect(moveDayPlanStopInPlan).toHaveBeenCalledWith('trip', 'Київ', '1', 1);
  fireEvent.press(handle('Парк'), { nativeEvent: { type: 'click', detail: 1 } });
  expect(handle('Парк')).not.toBeSelected();
  pan.onStartShouldSetPanResponderCapture(mouse('mousedown', 330));
  fireEvent.press(handle('Парк'), { nativeEvent: { type: 'click', detail: 1 } });
  expect(handle('Парк')).toBeSelected();
});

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
