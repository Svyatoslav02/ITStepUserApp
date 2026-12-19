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

test('persists one multi-stop move, retaining time, city and the order of the other stops', async () => {
  const hook = await restore();
  let trip;
  await act(async () => {
    trip = hook.result.current.createPlan({ title: 'Подорож' });
    hook.result.current.addStopToPlan(trip.id, 'Львів', { id: 1, name: 'Парк' });
    hook.result.current.addStopToPlan(trip.id, 'Львів', { id: 2, name: 'Кафе' });
    hook.result.current.addStopToPlan(trip.id, 'Київ', { id: 1, name: 'Музей' });
    hook.result.current.updateVisitMinutesInPlan(trip.id, 'Київ', 1, 95);
  });
  await waitFor(async () => expect(JSON.parse(await AsyncStorage.getItem(KEY))[0].stops[2].visitMinutes).toBe(95));
  AsyncStorage.setItem.mockClear();
  await act(async () => hook.result.current.moveStopInPlan(trip.id, 'Київ', 1, -2));
  await waitFor(() => expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1));
  hook.unmount();
  const { result } = await restore();
  const stops = () => result.current.plans[0].stops;
  expect(stops().map((stop) => stop.name)).toEqual(['Музей', 'Парк', 'Кафе']);
  expect(stops()[0]).toMatchObject({ city: 'Київ', visitMinutes: 95 });
  await act(async () => {
    result.current.moveStopInPlan(trip.id, 'Київ', 1, -1);
    result.current.moveStopInPlan(trip.id, 'Київ', 1, 1.5);
    result.current.moveStopInPlan(trip.id, 'Київ', 1, 3);
  });
  expect(stops().map((stop) => stop.name)).toEqual(['Музей', 'Парк', 'Кафе']);
  await act(async () => result.current.moveStopInPlan(trip.id, 'Київ', 1, 2));
  expect(stops().map((stop) => stop.name)).toEqual(['Парк', 'Кафе', 'Музей']);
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

test('blocks edits after a read failure and lets the user load the original plans again', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const raw = JSON.stringify([{ id: 'trip', title: 'Original', stops: [] }]);
  await AsyncStorage.setItem(KEY, raw);
  AsyncStorage.getItem.mockRejectedValueOnce(new Error('Unavailable'));
  const { result } = await restore();
  expect(result.current.storage).toMatchObject({ blocked: true, error: 'read' });
  expect(result.current.createPlan({ title: 'Unsaved' })).toBeNull();
  expect(await AsyncStorage.getItem(KEY)).toBe(raw);

  await act(() => result.current.storage.retry());
  expect(result.current.storage).toMatchObject({ blocked: false, error: null });
  expect(result.current.plans.map(plan => plan.title)).toEqual(['Original']);
});

test('keeps the latest edits after failed writes and persists them on retry', async () => {
  const { result, unmount } = await restore();
  AsyncStorage.setItem.mockRejectedValueOnce(new Error('Full')).mockRejectedValueOnce(new Error('Full'));
  await act(async () => {
    const plan = result.current.createPlan({ title: 'New trip' });
    result.current.addStopToPlan(plan.id, 'City', place);
  });
  expect(result.current.storage).toMatchObject({ error: 'write', blocked: false });
  expect(await AsyncStorage.getItem(KEY)).toBeNull();

  await act(() => result.current.storage.retry());
  expect(result.current.storage.error).toBeNull();
  unmount();
  const restored = await restore();
  expect(restored.result.current.plans[0].stops[0].placeId).toBe(place.id);
});

test('preserves the original until backup succeeds, then recovers usable plans and stops', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const raw = JSON.stringify([
    null, {}, { id: 'trip', title: 'Original', stops: [null, { city: 'City', placeId: 0 }] },
  ]);
  await AsyncStorage.setItem(KEY, raw);
  const { result } = await restore();
  expect(result.current.storage.error).toBe('corrupt');
  AsyncStorage.setItem.mockRejectedValueOnce(new Error('Full'));
  await act(() => result.current.storage.retry());
  expect(result.current.storage).toMatchObject({ error: 'backup', blocked: true });
  expect(await AsyncStorage.getItem(KEY)).toBe(raw);

  await act(() => result.current.storage.retry());
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(expect.stringContaining(KEY + ':backup:'), raw);
  expect(result.current.storage.error).toBeNull();
  expect(result.current.plans).toHaveLength(1);
  expect(result.current.plans[0].stops.map(stop => stop.placeId)).toEqual(['0']);
  await act(async () => { result.current.createPlan({ title: 'Another trip' }); });
  expect(JSON.parse(await AsyncStorage.getItem(KEY))).toHaveLength(2);
});
