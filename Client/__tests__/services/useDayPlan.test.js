import { act, renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import useDayPlan from '../../src/features/dayPlans/hooks/useDayPlans';

const KEY = '@ITStepUserApp:dayPlans:v1';
const LEGACY_KEY = '@ITStepUserApp:dayPlan:v1';
const place = { id: 'place-1', name: 'Test place' };

beforeEach(async () => { await AsyncStorage.clear(); jest.clearAllMocks(); });

async function restore() {
  const hook = renderHook(() => useDayPlan());
  await waitFor(() => expect(hook.result.current.isReady).toBe(true));
  return hook;
}

test('migrates the old single plan without losing stops or visit duration', async () => {
  await AsyncStorage.setItem(LEGACY_KEY, JSON.stringify([{ city: 'City', placeId: '1', name: 'Old stop', visitMinutes: 90 }]));
  const { result } = await restore();
  expect(result.current.plans[0].id).toBe('legacy-day-plan');
  expect(result.current.plans[0].stops[0]).toMatchObject({ placeId: '1', visitMinutes: 90 });
  await waitFor(async () => expect(JSON.parse(await AsyncStorage.getItem(KEY))[0].stops).toHaveLength(1));
});

test('creates separate plans and prevents duplicates only within the selected plan', async () => {
  const { result } = await restore();
  let first, second;
  await act(async () => {
    first = result.current.createPlan({ title: 'First' });
    second = result.current.createPlan({ date: '2026-12-15' });
  });
  await act(async () => {
    expect(result.current.addStopToPlan(first.id, 'City', place)).toBe(true);
    expect(result.current.addStopToPlan(first.id, 'City', place)).toBe(false);
    expect(result.current.addStopToPlan(second.id, 'City', place)).toBe(true);
  });
  expect(result.current.plans.map((plan) => plan.stops.length)).toEqual([1, 1]);
  await act(async () => result.current.updateVisitMinutesInPlan(first.id, 'City', place.id, 90));
  expect(result.current.plans.map((plan) => plan.stops[0].visitMinutes)).toEqual([90, 60]);
  await act(async () => result.current.removeStopFromPlan(first.id, 'City', place.id));
  expect(result.current.plans.map((plan) => plan.stops.length)).toEqual([0, 1]);
});

test('reorders only the opened plan and removes only the chosen plan', async () => {
  const { result } = await restore();
  let first, second;
  await act(async () => {
    first = result.current.createPlan({ title: 'First' });
    second = result.current.createPlan({ title: 'Second' });
    for (const plan of [first, second]) {
      result.current.addStopToPlan(plan.id, 'City', place);
      result.current.addStopToPlan(plan.id, 'City', { id: 'place-2', name: 'Other place' });
    }
    result.current.moveStopInPlan(first.id, 'City', place.id, 1);
  });
  expect(result.current.plans.map((plan) => plan.stops[0].placeId)).toEqual(['place-2', 'place-1']);
  await act(async () => result.current.deletePlan(first.id));
  expect(result.current.plans.map((plan) => plan.id)).toEqual([second.id]);
});

test('restores saved plans after remount', async () => {
  const hook = await restore();
  await act(async () => hook.result.current.createPlan({ title: 'Saved trip' }));
  await waitFor(async () => expect(JSON.parse(await AsyncStorage.getItem(KEY))?.[0]?.title).toBe('Saved trip'));
  hook.unmount();
  const restored = await restore();
  expect(restored.result.current.plans[0].title).toBe('Saved trip');
});

test('does not replace unreadable saved plans with an empty list', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  await AsyncStorage.setItem(KEY, 'invalid json');
  const { result } = await restore();
  expect(result.current.storageError).toBe(true);
  expect(await AsyncStorage.getItem(KEY)).toBe('invalid json');
  log.mockRestore();
});
