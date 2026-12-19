import { act, renderHook } from '@testing-library/react-native';
import useStopReorder, { dropIndex, STOP_GAP } from '../../src/features/dayPlans/hooks/useStopReorder';

const stops = [1, 2, 3].map((placeId) => ({ city: 'Київ', placeId }));

async function setup() {
  const move = jest.fn();
  const { result } = renderHook(() => useStopReorder(stops, move, 'trip'));
  await act(async () => {});
  [180, 440, 260].forEach((height, index) => result.current.measureRow(index, height - STOP_GAP));
  return { result, move };
}

test('uses individual heights and clamps at either end of the route', () => {
  const sizes = [180, 440, 260];
  expect(dropIndex(sizes, 0, 215)).toBe(0);
  expect(dropIndex(sizes, 0, 225)).toBe(1);
  expect(dropIndex(sizes, 0, 580)).toBe(2);
  expect(dropIndex(sizes, 2, -535)).toBe(0);
  expect(dropIndex(sizes, 2, 9999)).toBe(2);
  expect(dropIndex(sizes, 1, -9999)).toBe(0);
});

test('previews without saving, can cancel, then commits the final position only once', async () => {
  const { result, move } = await setup();
  act(() => result.current.beginDrag(0, 100, 120));
  act(() => result.current.move(720));
  expect(result.current.preview.to).toBe(2);
  expect(result.current.selected).toBe(0);
  act(() => result.current.move(350));
  expect(result.current.preview.to).toBe(1);
  act(() => result.current.cancel());
  expect(result.current.preview).toBeNull();
  expect(result.current.selected).toBe(-1);
  expect(move).not.toHaveBeenCalled();
  act(() => result.current.beginDrag(2, 740, 700));
  act(() => result.current.move(100));
  act(() => result.current.drop());
  expect(move).toHaveBeenCalledTimes(1);
  expect(move).toHaveBeenCalledWith('Київ', 3, -2);
  expect(result.current.preview).toBeNull();
});

test('holding the card at the viewport edge scrolls through a long plan and stops on drop', async () => {
  jest.useFakeTimers();
  try {
    const { result, move } = await setup();
    const scrollTo = jest.fn();
    const { scrollProps } = result.current;
    scrollProps.ref.current = {
      scrollTo,
      getNativeScrollRef: () => ({ measureInWindow: (measure) => measure(0, 60, 400, 480) }),
    };
    scrollProps.onContentSizeChange(400, 1600);
    act(() => result.current.beginDrag(0, 430, 535));
    expect(result.current.scrollProps.scrollEnabled).toBe(false);
    act(() => jest.advanceTimersByTime(950));
    expect(result.current.preview.to).toBe(2);
    expect(scrollTo).toHaveBeenCalled();
    act(() => result.current.drop());
    expect(result.current.scrollProps.scrollEnabled).toBe(true);
    expect(move).toHaveBeenCalledWith('Київ', 1, 2);
    scrollTo.mockClear();
    act(() => jest.advanceTimersByTime(500));
    expect(scrollTo).not.toHaveBeenCalled();
  } finally {
    jest.useRealTimers();
  }
});
