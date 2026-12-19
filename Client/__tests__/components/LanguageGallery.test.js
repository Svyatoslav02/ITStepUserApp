import React from 'react';
import { PanResponder } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LanguageProvider from '../../src/core/i18n/LanguageProvider';
import HeaderActions from '../../src/features/cities/components/HeaderActions';
import PlaceGallery from '../../src/features/places/components/PlaceGallery';
import AppContext from '../../src/core/context/AppContext';
import { formatDistance } from '../../src/shared/utils/dayPlanDistance';
import reviewSummary from '../../src/features/places/utils/reviewSummary';

jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: 'Icon' }));

const theme = { fonts: {} };
const place = { name: 'Test', photos: ['a', null, 'a', 'b', 'c'] };
const button = (name) => screen.getByRole('button', { name });
const mount = () => render(
  <LanguageProvider>
    <AppContext.Provider value={{ theme }}>
      <HeaderActions />
      <PlaceGallery place={place} theme={theme} />
    </AppContext.Provider>
  </LanguageProvider>
);

test('switches languages without losing the current photo and restores English on the next launch', async () => {
  const { unmount } = mount();
  await screen.findByText('1 / 3');
  fireEvent.press(button('Наступне фото'));
  fireEvent.press(button('Switch to English'));
  expect(screen.getByText('2 / 3')).toBeTruthy();
  fireEvent.press(button('Previous photo'));
  expect(screen.getByText('1 / 3')).toBeTruthy();
  await waitFor(() => expect(AsyncStorage.setItem).toHaveBeenCalledWith('itstep.language.v1', 'en'));
  unmount();
  mount();
  await screen.findByRole('button', { name: 'Open gallery' });
  fireEvent.press(button('Перейти на українську'));
  expect(button('Відкрити галерею')).toBeTruthy();
});

test('wraps in both directions, resets zoom on the next photo and keeps the selection on close', () => {
  render(<PlaceGallery place={place} theme={theme} />);
  fireEvent.press(button('Попереднє фото'));
  expect(screen.getByText('3 / 3')).toBeTruthy();
  fireEvent.press(button('Відкрити галерею'));
  fireEvent.press(screen.getAllByRole('button', { name: 'Збільшити' }).at(-1));
  expect(screen.getByText('150%')).toBeTruthy();
  fireEvent.press(screen.getAllByRole('button', { name: 'Наступне фото' }).at(-1));
  expect(screen.getByText('100%')).toBeTruthy();
  fireEvent.press(button('Закрити'));
  expect(screen.getByText('1 / 3')).toBeTruthy();
});

test('swipes across photos, ignores vertical scrolling and keeps a pinch on the same photo', () => {
  const responder = jest.spyOn(PanResponder, 'create');
  try {
    render(<PlaceGallery place={place} theme={theme} />);
    const inline = responder.mock.calls.at(-1)[0];
    expect(inline.onMoveShouldSetPanResponderCapture(null, { dx: 5, dy: 60 })).toBe(false);
    expect(inline.onMoveShouldSetPanResponderCapture(null, { dx: -60, dy: 5 })).toBe(true);
    act(() => {
      inline.onPanResponderGrant();
      inline.onPanResponderRelease(null, { dx: -60, dy: 5 });
    });
    expect(screen.getByText('2 / 3')).toBeTruthy();
    fireEvent.press(button('Відкрити галерею'));
    const viewer = responder.mock.calls.at(-1)[0];
    const pinch = (distance) => viewer.onPanResponderMove({
      nativeEvent: { touches: [{ pageX: 0, pageY: 0 }, { pageX: distance, pageY: 0 }] },
    }, { dx: 60, dy: 0 });
    act(() => {
      viewer.onPanResponderGrant();
      pinch(100);
      pinch(200);
    });
    expect(screen.getByText('200%')).toBeTruthy();
    act(() => viewer.onPanResponderRelease(null, { dx: 60, dy: 0 }));
    expect(screen.getByText('200%')).toBeTruthy();
    fireEvent.press(button('Закрити'));
    expect(screen.getByText('2 / 3')).toBeTruthy();
  } finally {
    responder.mockRestore();
  }
});

test('failed images drop out of navigation and leave a placeholder when none load', () => {
  render(<PlaceGallery place={{ name: 'Test', photos: ['a', 'b'] }} theme={theme} />);
  fireEvent(screen.getByLabelText('Test · 1 / 2'), 'error');
  expect(screen.queryByRole('button', { name: 'Наступне фото' })).toBeNull();
  fireEvent(screen.getByLabelText('Test · 1 / 1'), 'error');
  expect(screen.getByText('Фото поки немає')).toBeTruthy();
});

test('English distance units and review counts use the correct locale', () => {
  expect(formatDistance(500, 'en')).toBe('500 m');
  expect(formatDistance(1280, 'en')).toBe('1.3 km');
  expect(reviewSummary({ rating: 4.5, count: 21 }, 'en')).toBe('4.5 / 5 · 21 reviews');
  expect(reviewSummary({ rating: 5, count: 1 }, 'en')).toBe('5 / 5 · 1 review');
});
