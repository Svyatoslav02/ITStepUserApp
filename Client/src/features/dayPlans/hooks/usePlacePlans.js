import React, {
  useContext,
  useMemo,
  useState,
} from 'react';

import AppContext from '../../../core/context/AppContext';

import PlanPickerModal from '../components/PlanPickerModal';

import {
  getDayPlanStopKey,
} from '../utils/dayPlanUtils';

export default function usePlacePlans(navigation, city) {
  const { dayPlans, addDayPlanStopToPlan, planStorage, theme } = useContext(AppContext);

  const [place, setPlace] = useState(null);

  const dayPlanKeys = useMemo(
    () => new Set(
      dayPlans.flatMap((plan) =>
        plan.stops.map((stop) =>
          getDayPlanStopKey(stop.city, stop.placeId)
        )
      )
    ),
    [dayPlans]
  );

  const planPicker = (
    <PlanPickerModal
      visible={!!place}
      plans={dayPlans}
      city={city}
      place={place}
      theme={theme}
      onClose={() => setPlace(null)}
      onSelect={(planId) => addDayPlanStopToPlan(planId, city, place)}
      onCreatePlan={() => {
        setPlace(null);
        navigation.navigate('Main', { screen: 'DayPlan' });
      }}
    />
  );

  return {
    dayPlanKeys,
    openPlanPicker: planStorage?.blocked ? undefined : setPlace,
    planPicker,
  };
}
