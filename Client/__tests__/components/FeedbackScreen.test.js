import React from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import FeedbackScreen from '../../src/features/feedback/screens/FeedbackScreen';
import AppContext from '../../src/core/context/AppContext';
import theme from '../../src/shared/theme/theme';
import { submitFeedback } from '../../src/features/feedback/services/feedbackService';

jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));
jest.mock('../../src/features/cities/components/CityHeader', () => () => null);
jest.mock('../../src/features/feedback/services/feedbackService', () => ({
  ...jest.requireActual('../../src/features/feedback/services/feedbackService'), submitFeedback: jest.fn(),
}));

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  jest.spyOn(Animated, 'timing').mockImplementation((value, config) => ({ start: (callback) => { value.setValue(config.toValue); callback?.({ finished: true }); } }));
  submitFeedback.mockReset().mockResolvedValue({ id: 'receipt' });
});

afterEach(() => { jest.clearAllTimers(); jest.useRealTimers(); jest.restoreAllMocks(); });

async function showForm() {
  render(<AppContext.Provider value={{ theme, selectedCity: 'Київ' }}><FeedbackScreen navigation={{ navigate: jest.fn() }} /></AppContext.Provider>);
  await act(async () => {});
}

function fillForm() {
  fireEvent.changeText(screen.getByLabelText('Контакт для відповіді'), 'user@example.com');
  fireEvent.changeText(screen.getByLabelText('Повідомлення'), 'Повідомлення для команди.');
}

test('shows validation in a dismissible toast instead of inline error text', async () => {
  await showForm();
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Надіслати' })); });
  expect(screen.getAllByText('Вкажіть email або номер телефону.')).toHaveLength(1);
  expect(submitFeedback).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Закрити повідомлення' }));
  expect(screen.queryByText('Вкажіть email або номер телефону.')).not.toBeOnTheScreen();
});

test('keeps the draft on failure, retries with the same id, then clears only after success', async () => {
  submitFeedback.mockRejectedValueOnce(new Error('Немає зв’язку із сервером.'));
  await showForm();
  fillForm();
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Надіслати' })); });
  await screen.findByText('Немає зв’язку із сервером.');
  expect(screen.getByLabelText('Повідомлення').props.value).toBe('Повідомлення для команди.');
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Спробувати ще раз' })); });
  await screen.findByText('Дякуємо! Ваше звернення надіслано.');
  expect(submitFeedback.mock.calls[1][1]).toBe(submitFeedback.mock.calls[0][1]);
  expect(screen.getByLabelText('Повідомлення').props.value).toBe('');
  expect(screen.getByLabelText('Контакт для відповіді').props.value).toBe('');
  await act(async () => jest.advanceTimersByTime(4500));
  expect(screen.queryByText('Дякуємо! Ваше звернення надіслано.')).not.toBeOnTheScreen();
});

test('blocks repeated taps during submission and unlocks after failure', async () => {
  let rejectRequest;
  submitFeedback.mockImplementation(() => new Promise((resolve, reject) => { rejectRequest = reject; }));
  await showForm();
  fillForm();
  const button = screen.getByRole('button', { name: 'Надіслати' });
  fireEvent.press(button);
  fireEvent.press(button);
  expect(submitFeedback).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText('Повідомлення').props.editable).toBe(false);
  await act(async () => rejectRequest(new Error('Помилка надсилання.')));
  expect(screen.getByRole('button', { name: 'Спробувати ще раз' })).not.toBeDisabled();
});

test('validates stars and submits a review without contact information', async () => {
  await showForm();
  fireEvent.press(screen.getByRole('radio', { name: 'Залишити відгук' }));
  expect(screen.queryByLabelText('Контакт для відповіді')).not.toBeOnTheScreen();
  fireEvent.changeText(screen.getByLabelText('Повідомлення'), 'Зручний і корисний застосунок.');
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Надіслати' })); });
  expect(screen.getByText('Оберіть оцінку від 1 до 5 зірок.')).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('radio', { name: '4 з 5' }));
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Надіслати' })); });
  await waitFor(() => expect(submitFeedback).toHaveBeenCalled());
  expect(submitFeedback.mock.calls[0][0]).toEqual({ topic: 'review', rating: 4, message: 'Зручний і корисний застосунок.' });
});

test('includes place fields and makes a new request id when the failed draft changes', async () => {
  submitFeedback.mockRejectedValue(new Error('Не надіслано.'));
  await showForm();
  fireEvent.press(screen.getByRole('radio', { name: 'Порадити місце' }));
  fireEvent.changeText(screen.getByLabelText('Назва місця'), 'Парк');
  fireEvent.changeText(screen.getByLabelText('Адреса або орієнтир (необов’язково)'), 'Біля річки');
  fillForm();
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Надіслати' })); });
  await screen.findByText('Не надіслано.');
  expect(submitFeedback.mock.calls[0][0].place).toEqual({ name: 'Парк', city: 'Київ', address: 'Біля річки' });
  fireEvent.changeText(screen.getByLabelText('Повідомлення'), 'Інше повідомлення для команди.');
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Надіслати' })); });
  await waitFor(() => expect(submitFeedback).toHaveBeenCalledTimes(2));
  expect(submitFeedback.mock.calls[0][1]).not.toBe(submitFeedback.mock.calls[1][1]);
});
