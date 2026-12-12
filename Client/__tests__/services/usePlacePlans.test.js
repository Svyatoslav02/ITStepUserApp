import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import AppContext from '../../AppContext';
import usePlacePlans from '../../services/usePlacePlans';
import { getDayPlanStopKey } from '../../services/useDayPlan';
import theme from '../../theme';

jest.mock('../../pages/components/PlanPickerModal', () => () => null);

test('passes the chosen place and plan to the new API and links creation to the plans tab', () => {
  const addDayPlanStopToPlan = jest.fn(() => true);
  const navigation = { navigate: jest.fn() };
  const value = { theme, addDayPlanStopToPlan, dayPlans: [{ id: 'trip', stops: [{ city: 'City', placeId: 'old' }] }] };
  const wrapper = ({ children }) => <AppContext.Provider value={value}>{children}</AppContext.Provider>;
  const { result } = renderHook(() => usePlacePlans(navigation, 'City'), { wrapper });
  expect(result.current.dayPlanKeys.has(getDayPlanStopKey('City', 'old'))).toBe(true);
  const place = { id: 'new', name: 'New place' };
  act(() => result.current.openPlanPicker(place));
  expect(result.current.planPicker.props.visible).toBe(true);
  result.current.planPicker.props.onSelect('trip');
  expect(addDayPlanStopToPlan).toHaveBeenCalledWith('trip', 'City', place);
  act(() => result.current.planPicker.props.onCreatePlan());
  expect(navigation.navigate).toHaveBeenCalledWith('Main', { screen: 'DayPlan' });
  expect(result.current.planPicker.props.visible).toBe(false);
});
