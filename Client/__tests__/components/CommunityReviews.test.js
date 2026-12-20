import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppContext from '../../src/core/context/AppContext';
import CommunityReviews from '../../src/features/places/components/CommunityReviews';
import { readReviews, writeReview } from '../../src/features/places/services/communityReviews';
import reviewSummary from '../../src/features/places/utils/reviewSummary';
import theme from '../../src/shared/theme/theme';
import Toast from '../../src/shared/components/Toast';
import useToast from '../../src/shared/components/useToast';

jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));

const originalFetch = global.fetch;
const originalUrl = process.env.EXPO_PUBLIC_CITY_API_URL;
const city = 'Київ';
const id = 201;
const key = 'guest-key';
const empty = { mine: null, reviews: [], nextOffset: null, summary: { rating: null, count: 0, preview: null } };
const entry = { id: 7, rating: 4, author: 'Леся', text: 'Текст відгуку', updatedAt: '2026-01-15T14:00:00Z' };
const summary = { count: 1, rating: 4, preview: entry.text };

function reply(data) {
  global.fetch.mockResolvedValueOnce({ ok: true, json: async () => data });
}

function ReviewsWithToast() {
  const { notice, show, dismiss } = useToast();
  return (
    <>
      <CommunityReviews city={city} id={id} theme={theme} onError={show} clearError={dismiss} />
      <Toast notice={notice} onDismiss={dismiss} theme={theme} />
    </>
  );
}

function show() {
  const updateReviewSummary = jest.fn();
  render(
    <AppContext.Provider value={{ updateReviewSummary }}>
      <ReviewsWithToast />
    </AppContext.Provider>
  );
  return updateReviewSummary;
}

beforeEach(() => {
  process.env.EXPO_PUBLIC_CITY_API_URL = 'http://localhost:8000/api';
  global.fetch = jest.fn();
});

afterEach(() => {
  global.fetch = originalFetch;
  if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_CITY_API_URL;
  else process.env.EXPO_PUBLIC_CITY_API_URL = originalUrl;
});

test('validate and publish a trimmed review, edit it, then confirm removal', async () => {
  reply({ ...empty, newKey: key });
  const update = show();
  fireEvent.press(await screen.findByText('Написати відгук'));
  fireEvent.press(screen.getByText('Опублікувати'));
  expect(screen.getByText(/Оберіть оцінку/)).toBeTruthy();
  fireEvent.press(screen.getByLabelText('4 з 5'));
  fireEvent.changeText(screen.getByLabelText('Ваш відгук'), '   ');
  fireEvent.press(screen.getByText('Опублікувати'));
  expect(screen.getByText(/Напишіть кілька слів/)).toBeTruthy();
  expect(global.fetch).toHaveBeenCalledTimes(1);

  fireEvent.changeText(screen.getByLabelText('Ім’я автора'), ' Леся ');
  fireEvent.changeText(screen.getByLabelText('Ваш відгук'), '  Текст відгуку ');
  reply({ ...empty, mine: entry, summary });
  fireEvent.press(screen.getByText('Опублікувати'));
  expect(await screen.findByText('Леся (ви)')).toBeTruthy();
  expect(screen.getByText('4 / 5 · 1 відгук')).toBeTruthy();
  expect(update).toHaveBeenLastCalledWith(city, id, summary);
  const [url, post] = global.fetch.mock.calls[1];
  expect(url).not.toContain(key);
  expect(post.method).toBe('POST');
  expect(post.headers.Authorization).toBe('Bearer ' + key);
  expect(JSON.parse(post.body)).toEqual({ rating: 4, author: 'Леся', text: entry.text });

  fireEvent.press(screen.getByText('Редагувати'));
  fireEvent.changeText(screen.getByLabelText('Ваш відгук'), 'Оновлений текст');
  reply({ ...empty, summary, mine: { ...entry, text: 'Оновлений текст' } });
  fireEvent.press(screen.getByText('Зберегти зміни'));
  expect(await screen.findByText('Оновлений текст')).toBeTruthy();
  fireEvent.press(screen.getByText('Видалити'));
  fireEvent.press(screen.getByText('Скасувати'));
  expect(global.fetch).toHaveBeenCalledTimes(3);
  fireEvent.press(screen.getByText('Видалити'));
  reply(empty);
  fireEvent.press(screen.getByText('Так, видалити'));
  expect(await screen.findByText('Написати відгук')).toBeTruthy();
  expect(global.fetch.mock.calls[3][1].method).toBe('DELETE');
  expect(update).toHaveBeenLastCalledWith(city, id, empty.summary);
});

test('public comments show inline, page without duplication and cannot be edited by another reader', async () => {
  reply({ ...empty, newKey: key, summary, reviews: [entry], nextOffset: 1 });
  show();
  expect(await screen.findByText(entry.text)).toBeTruthy();
  expect(screen.queryByText('Редагувати')).toBeNull();
  expect(screen.queryByText('Видалити')).toBeNull();
  reply({ ...empty, summary, newKey: key, reviews: [entry, { ...entry, id: 8, text: 'Інша думка' }] });
  fireEvent.press(screen.getByText('Ще відгуки'));
  expect(await screen.findByText('Інша думка')).toBeTruthy();
  expect(screen.getAllByText(entry.text)).toHaveLength(1);
  expect(global.fetch.mock.calls[1][0]).toContain('offset=1');
});

test('retry loading, keep draft after a failed save, and reuse the key on the same entry only', async () => {
  global.fetch.mockRejectedValueOnce(new Error('internal data'));
  const mounted = render(<ReviewsWithToast />);
  reply({ ...empty, newKey: key });
  fireEvent.press(await screen.findByText('Повторити'));
  fireEvent.press(await screen.findByText('Написати відгук'));
  fireEvent.press(screen.getByLabelText('4 з 5'));
  fireEvent.changeText(screen.getByLabelText('Ваш відгук'), entry.text);
  global.fetch.mockRejectedValueOnce(new Error('internal data'));
  fireEvent.press(screen.getByText('Опублікувати'));
  expect(await screen.findByText(/Не вдалося зберегти/)).toBeTruthy();
  expect(screen.getByDisplayValue(entry.text)).toBeTruthy();
  expect(screen.queryByText(/internal data/)).toBeNull();
  mounted.unmount();
  for (const [name, placeId] of [[city, id], [city, id + 1], ['Львів', id]]) {
    reply(empty);
    await readReviews(name, placeId);
  }
  expect(global.fetch.mock.calls.slice(-3).map(([, options]) => options.headers.Authorization))
    .toEqual(['Bearer ' + key, undefined, undefined]);
});

test('storage failure leaves public reading available and prevents posting without an edit key', async () => {
  AsyncStorage.getItem.mockRejectedValueOnce(new Error('read failure'));
  reply({ ...empty, summary, reviews: [entry], newKey: key });
  show();
  expect(await screen.findByText(entry.text)).toBeTruthy();
  expect(screen.queryByText('Написати відгук')).toBeNull();
  AsyncStorage.setItem.mockRejectedValueOnce(new Error('write failure'));
  await expect(writeReview(city, id, key, entry)).rejects.toThrow('write failure');
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test.each([[2, 'відгуки'], [11, 'відгуків'], [21, 'відгук'], [24, 'відгуки']])(
  'localizes review count %i', (count, noun) => {
    expect(reviewSummary({ count, rating: 4 })).toContain(count + ' ' + noun);
  }
);
