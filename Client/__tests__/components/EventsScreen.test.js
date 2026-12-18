import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import EventsScreen from '../../src/features/cities/screens/EventsScreen';
import theme from '../../src/shared/theme/theme';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const labels = {
  allEvents: 'Усі події',
  concert: 'Концерти',
  theatre: 'Вистави',
  noEvents: 'Найближчих подій поки немає.',
};

function Events({ events }) {
  const [filter, setFilter] = useState(null);
  return (
    <EventsScreen
      events={events}
      theme={theme}
      t={labels}
      selectedFilter={filter}
      onFilterChange={setFilter}
    />
  );
}

const events = [
  { title: 'Подія без дати', type: 'theatre' },
  { title: 'Подія завтра', type: 'concert', startsAt: '2026-01-02T10:00:00Z' },
  { title: 'Минула подія', type: 'exhibition', startsAt: '2025-12-31T23:00:00Z' },
  { title: 'Подія зараз', type: 'theatre', startsAt: '2026-01-01T10:00:00Z' },
];

beforeEach(() => {
  jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-01-01T10:00:00Z'));
});

test('orders upcoming events by time and puts undated events last', () => {
  render(<Events events={events} />);
  expect(screen.getByText('Подій: 3')).toBeTruthy();
  expect(screen.queryByText('Минула подія')).toBeNull();
  expect(screen.getAllByText(/^Подія /).map(node => node.props.children)).toEqual([
    'Подія зараз', 'Подія завтра', 'Подія без дати',
  ]);
});

test('changing and clearing a category updates both cards and count', () => {
  render(<Events events={events} />);
  fireEvent.press(screen.getByText('Концерти'));
  expect(screen.getByText('Подій: 1')).toBeTruthy();
  expect(screen.getByText('Подія завтра')).toBeTruthy();
  expect(screen.queryByText('Подія зараз')).toBeNull();
  fireEvent.press(screen.getByText('Усі події'));
  expect(screen.getByText('Подій: 3')).toBeTruthy();
  expect(screen.getByText('Подія зараз')).toBeTruthy();
});

test('an empty schedule has a message and no unusable filters', () => {
  render(<Events events={[null, events[2]]} />);
  expect(screen.getByText(labels.noEvents)).toBeTruthy();
  expect(screen.queryByText(labels.allEvents)).toBeNull();
});
