import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import AppContext from '../../src/core/context/AppContext';

import DayPlans from '../../src/features/dayPlans/screens/DayPlansScreen';

import theme from '../../src/shared/theme/theme';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null, MaterialCommunityIcons: () => null }));
jest.mock('../../src/features/cities/components/CityHeader', () => () => null);

function renderPlans(plans = []) {
  const navigation = { navigate: jest.fn() };
  const createDayPlan = jest.fn(() => ({ id: 'new' }));
  render(<AppContext.Provider value={{ theme, dayPlans: plans, createDayPlan, deleteDayPlan: jest.fn() }}><DayPlans navigation={navigation} /></AppContext.Provider>);
  return { navigation, createDayPlan };
}

test('opens a selected plan through the detail route rather than the plans tab', () => {
  const { navigation } = renderPlans([{ id: 'trip-1', title: 'Weekend', date: null, stops: [] }]);
  fireEvent.press(screen.getByRole('button', { name: 'Відкрити план Weekend' }));
  expect(navigation.navigate).toHaveBeenCalledWith('PlanDetails', { planId: 'trip-1' });
});

test('creates a named plan and clears its title field', () => {
  const { createDayPlan } = renderPlans();
  fireEvent.changeText(screen.getByPlaceholderText('Назва подорожі...'), 'Weekend');
  fireEvent.press(screen.getByText('Створити план'));
  expect(createDayPlan).toHaveBeenCalledWith({ title: 'Weekend', date: '' });
  expect(screen.getByPlaceholderText('Назва подорожі...').props.value).toBe('');
});

test('warns about an empty plan and lets the user try again', () => {
  const { createDayPlan } = renderPlans();
  const createButton = screen.getByRole('button', { name: 'Створити план' });

  fireEvent.press(createButton);

  expect(screen.getByText('Вкажіть назву плану або дату подорожі.')).toBeOnTheScreen();
  expect(createDayPlan).not.toHaveBeenCalled();

  fireEvent.changeText(screen.getByPlaceholderText('Назва подорожі...'), 'Weekend');
  fireEvent.press(createButton);

  expect(screen.queryByText('Вкажіть назву плану або дату подорожі.')).not.toBeOnTheScreen();
  expect(createDayPlan).toHaveBeenCalledWith({ title: 'Weekend', date: '' });
});
