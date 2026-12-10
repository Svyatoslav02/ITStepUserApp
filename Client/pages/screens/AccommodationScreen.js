import React from 'react';
import PlacesScreen from './PlacesScreen';

const CATEGORIES = [
  { id: 'hotel', icon: 'office-building', name: 'Готелі' },
  { id: 'motel', icon: 'caravan', name: 'Мотелі' },
  { id: 'hostel', icon: 'bunk-bed', name: 'Хостели' },
];

export default function AccommodationScreen({ accommodation, ...props }) {
  return <PlacesScreen {...props} places={accommodation} categories={CATEGORIES} accommodation />;
}
