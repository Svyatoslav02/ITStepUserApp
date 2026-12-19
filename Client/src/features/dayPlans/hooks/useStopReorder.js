import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { getDayPlanStopKey } from '../utils/dayPlanUtils';

export const STOP_GAP = 16;
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

// Cross half of the next row before making room for the dragged card.
// Use the original sizes for the whole drag, including rows without a photo.
export function dropIndex(sizes, from, distance) {
  const step = distance < 0 ? -1 : 1;
  let remaining = Math.abs(distance);
  let to = from;
  while (sizes[to + step] && remaining >= sizes[to + step] / 2) {
    to += step;
    remaining -= sizes[to];
  }
  return to;
}

export default function useStopReorder(stops, moveStop, planId) {
  const keys = stops.map((stop) => getDayPlanStopKey(stop.city, stop.placeId));
  const [selectedKey, setSelectedKey] = useState(null);
  const [held, setHeld] = useState(false);
  const [preview, setPreview] = useState(null);
  const [reduceMotion, setReduceMotion] = useState(true);
  const selected = keys.indexOf(selectedKey);
  const heights = useRef(new Map());
  const scroll = useRef(null);
  const viewport = useRef({ top: 0, height: 0, offset: 0, content: 0 });
  const drag = useRef(null);
  const translation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()?.then((value) => {
      if (active) setReduceMotion(value);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);

  const cancel = useCallback(() => {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
    drag.current = null;
    setPreview(null);
    setHeld(false);
    setSelectedKey(null);
    translation.setValue(0);
  }, [translation]);

  const order = JSON.stringify(keys);
  useEffect(() => {
    cancel();
    return () => {
      if (drag.current) cancelAnimationFrame(drag.current.frame);
    };
  }, [planId, order, cancel]);

  const finish = (from, to) => {
    cancel();
    const source = stops[from];
    if (source && stops[to] && from !== to) {
      moveStop(source.city, source.placeId, to - from);
    }
  };

  const select = (index) => {
    if (selected < 0) setSelectedKey(keys[index]);
    else finish(selected, index);
  };

  const update = (item) => {
    const dy = item.y - item.startY + viewport.current.offset - item.startOffset;
    const distance = clamp(dy, item.min, item.max);
    translation.setValue(distance);
    const to = dropIndex(item.sizes, item.from, distance);
    if (item.to !== to) {
      item.to = to;
      setPreview({ to, size: item.sizes[item.from] });
    }
  };

  // Scroll a long plan under a stationary finger at the top/bottom edge.
  const followEdge = (now) => {
    const item = drag.current;
    if (!item) return;
    const view = viewport.current;
    const edge = Math.min(76, view.height / 4);
    const y = item.y - view.top;
    if (edge && (y < edge || y > view.height - edge)) {
      const penetration = y < edge ? y - edge : y - (view.height - edge);
      const speed = clamp(penetration / edge, -1, 1) * 0.8;
      const elapsed = Math.min(32, now - (item.lastFrame ?? now));
      const offset = clamp(view.offset + speed * elapsed, 0, view.content - view.height);
      if (offset !== view.offset) {
        view.offset = offset;
        scroll.current?.scrollTo({ y: offset, animated: false });
        update(item);
      }
    }
    item.lastFrame = now;
    item.frame = requestAnimationFrame(followEdge);
  };

  const measureViewport = () => {
    scroll.current?.getNativeScrollRef?.()?.measureInWindow?.((x, top, width, height) => {
      Object.assign(viewport.current, { top, height });
    });
  };

  const beginDrag = (index, startY, y) => {
    const sizes = keys.map((key) => heights.current.get(key));
    if (!sizes.every(Boolean) || !Number.isFinite(startY)) return;
    measureViewport();
    setSelectedKey(keys[index]);
    setPreview({ to: index, size: sizes[index] });
    const sum = (total, size) => total + size;
    const item = {
      from: index, to: index, sizes, startY, y, startOffset: viewport.current.offset,
      min: -sizes.slice(0, index).reduce(sum, 0),
      max: sizes.slice(index + 1).reduce(sum, 0),
    };
    drag.current = item;
    update(item);
    item.frame = requestAnimationFrame(followEdge);
  };

  return {
    enabled: stops.length > 1,
    selected, preview, translation, reduceMotion,
    select, cancel, beginDrag,
    setHeld,
    hold(index) {
      setSelectedKey(keys[index]);
      setHeld(true);
    },
    move(y) {
      if (!drag.current) return;
      drag.current.y = y;
      update(drag.current);
    },
    drop() {
      if (drag.current) finish(drag.current.from, drag.current.to);
      else cancel();
    },
    measureRow(index, height) {
      heights.current.set(keys[index], height + STOP_GAP);
    },
    scrollProps: {
      ref: scroll,
      scrollEnabled: !held && !preview,
      scrollEventThrottle: 16,
      onLayout: measureViewport,
      onContentSizeChange: (_, height) => { viewport.current.content = height; },
      onScroll: ({ nativeEvent }) => {
        if (!drag.current) viewport.current.offset = nativeEvent.contentOffset.y;
      },
    },
  };
}
