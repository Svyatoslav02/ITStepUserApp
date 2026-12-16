import React from 'react';
import { render, screen } from '@testing-library/react-native';
import WeatherWidget from '../../src/features/weather/components/WeatherWidget';
import useWeather from '../../src/features/weather/hooks/useWeather';

jest.mock('../../src/features/weather/hooks/useWeather');

test('displays the weather loading message', () => {
  useWeather.mockReturnValue({ isLoading: true });
  render(<WeatherWidget theme={{ accent: '#ffd700', text: '#eeeeee' }} />);
  expect(screen.getByText('Завантаження погоди…')).toBeOnTheScreen();
});
