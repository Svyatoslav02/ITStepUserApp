import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Alert, AppState, Linking } from 'react-native';
import * as Location from 'expo-location';
import useUserLocation from '../../src/features/location/hooks/useUserLocation';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));

const allowed = { granted: true, status: 'granted', canAskAgain: true };
const denied = { granted: false, status: 'denied', canAskAgain: false };
const coords = { latitude: 0, longitude: 24.7 };
let changeState;
const remove = jest.fn();

beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, listener) => {
    if (event === 'change') changeState = listener;
    return { remove };
  });
  Location.getForegroundPermissionsAsync.mockResolvedValue(allowed);
  Location.hasServicesEnabledAsync.mockResolvedValue(true);
  Location.getCurrentPositionAsync.mockResolvedValue({ coords });
});

afterEach(() => jest.useRealTimers());

test('explains distance before the native prompt and respects denial', async () => {
  Location.getForegroundPermissionsAsync.mockResolvedValue({
    granted: false, status: 'undetermined', canAskAgain: true,
  });
  Location.requestForegroundPermissionsAsync.mockResolvedValue(denied);
  const { result } = renderHook(useUserLocation);
  await waitFor(() => expect(result.current.permissionStatus).toBe('undetermined'));
  expect(Alert.alert).not.toHaveBeenCalled();
  await act(() => result.current.requestLocation());
  expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  const [, explanation, actions] = Alert.alert.mock.calls[0];
  expect(explanation).toMatch(/відстань/);
  expect(actions).toContainEqual(expect.objectContaining({ style: 'cancel' }));
  await act(async () => actions.find(action => action.text === 'Продовжити').onPress());
  expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(result.current).toMatchObject({
    permissionStatus: 'denied', canAskAgain: false, coordinates: null,
  });
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
});

test('rechecks permission after Settings and clears the position on revocation', async () => {
  Location.getForegroundPermissionsAsync.mockResolvedValue(denied);
  const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  const { result, unmount } = renderHook(useUserLocation);
  await waitFor(() => expect(result.current.permissionStatus).toBe('denied'));
  await act(() => result.current.requestLocation());
  expect(Alert.alert).not.toHaveBeenCalled();
  await act(() => result.current.openLocationSettings());
  expect(settings).toHaveBeenCalledTimes(1);

  Location.getForegroundPermissionsAsync.mockResolvedValue(allowed);
  await act(async () => changeState('active'));
  expect(result.current).toMatchObject({ coordinates: coords, locationStatus: 'available' });
  Location.getForegroundPermissionsAsync.mockResolvedValue(denied);
  await act(async () => changeState('active'));
  expect(result.current).toMatchObject({ coordinates: null, permissionStatus: 'denied' });
  unmount();
  expect(remove).toHaveBeenCalled();
});

test('a pending GPS result cannot overwrite a later denial', async () => {
  let resolvePosition;
  Location.getCurrentPositionAsync.mockImplementationOnce(() =>
    new Promise(resolve => { resolvePosition = resolve; })
  );
  const { result } = renderHook(useUserLocation);
  await waitFor(() => expect(result.current.locationStatus).toBe('loading'));
  Location.getForegroundPermissionsAsync.mockResolvedValue(denied);
  await act(() => result.current.refreshLocation());
  await act(async () => resolvePosition({ coords }));
  expect(result.current).toMatchObject({
    permissionStatus: 'denied', locationStatus: 'idle', coordinates: null,
  });
});

test('disabled services do not request GPS and a retry can recover', async () => {
  Location.hasServicesEnabledAsync.mockResolvedValueOnce(false);
  const { result } = renderHook(useUserLocation);
  await waitFor(() => expect(result.current.locationStatus).toBe('unavailable'));
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  await act(() => result.current.requestLocation());
  expect(result.current.coordinates).toEqual(coords);
});

test('a timeout or out-of-range result clears the old distance', async () => {
  jest.useFakeTimers();
  const { result } = renderHook(useUserLocation);
  await waitFor(() => expect(result.current.coordinates).toEqual(coords));
  Location.getCurrentPositionAsync.mockResolvedValueOnce({ coords: { ...coords, latitude: 91 } });
  await act(() => result.current.refreshLocation(true));
  expect(result.current).toMatchObject({ coordinates: null, locationStatus: 'unavailable' });

  Location.getCurrentPositionAsync.mockImplementationOnce(() => new Promise(() => {}));
  await act(async () => {
    const request = result.current.requestLocation();
    await jest.advanceTimersByTimeAsync(20000);
    await request;
  });
  expect(result.current).toMatchObject({ coordinates: null, locationStatus: 'unavailable' });
});
