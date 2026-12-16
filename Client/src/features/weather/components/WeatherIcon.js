import React from 'react';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SvgXml } from 'react-native-svg';
import iconSources from '../../../../assets/weather/ionicons.json';

const SYMBOLS = {
  '01d': 'sunny',
  '01n': 'moon',
  '02d': 'partly-sunny',
  '02n': 'cloudy-night',
  '03d': 'cloud',
  '03n': 'cloud',
  '04d': 'cloud',
  '04n': 'cloud',
  '09d': 'rainy',
  '09n': 'rainy',
  '10d': 'rainy',
  '10n': 'rainy',
  '11d': 'thunderstorm',
  '11n': 'thunderstorm',
};

export default function WeatherIcon({ code, size = 44, theme }) {
  if (code === '50d' || code === '50n') {
    return <MaterialCommunityIcons name="weather-fog" size={size} color={theme.text} />;
  }

  if (code === '13d' || code === '13n') {
    return <Ionicons name="snow-outline" size={size} color={theme.text} />;
  }

  return <SvgXml xml={iconSources[SYMBOLS[code] || 'cloud']} width={size} height={size} color={theme.red} />;
}
