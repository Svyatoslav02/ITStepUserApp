import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, PanResponder, Platform, Pressable, View } from 'react-native';

const animation = { useNativeDriver: Platform.OS !== 'web', isInteraction: false };

export function StopHandle({ order, index, name, style, children }) {
  const active = order.selected === index;
  const latest = useRef();
  const dragged = useRef(false);
  latest.current = { order, active, index };

  // The drag surface excludes the time field, map, remove and arrow buttons.
  const responder = useMemo(() => {
    let startY;
    return PanResponder.create({
      onStartShouldSetPanResponderCapture: ({ nativeEvent }) => {
        dragged.current = false;
        startY = nativeEvent.pageY;
        return false;
      },
      onMoveShouldSetPanResponderCapture: ({ nativeEvent }, { dx, dy, numberActiveTouches }) => {
        const mouse = nativeEvent.type === 'mousemove';
        return latest.current.order.enabled && (mouse || latest.current.active) &&
          numberActiveTouches === 1 && Math.abs(dy) > Math.max(6, Math.abs(dx));
      },
      onPanResponderGrant: ({ nativeEvent }) => {
        const { order, index } = latest.current;
        dragged.current = true;
        order.beginDrag(index, startY, nativeEvent.pageY);
      },
      onPanResponderMove: ({ nativeEvent }) => latest.current.order.move(nativeEvent.pageY),
      onPanResponderRelease: () => latest.current.order.drop(),
      onPanResponderTerminate: () => latest.current.order.cancel(),
      onPanResponderTerminationRequest: () => false,
    });
  }, []);

  if (!order.enabled) return <View style={style}>{children}</View>;
  return (
    <View {...responder.panHandlers} style={Platform.OS === 'web' && { touchAction: active ? 'none' : 'pan-y' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Змінити порядок: ${name}`}
        accessibilityState={{ selected: active }}
        accessibilityHint={active ? 'Перетягніть картку або натисніть ще раз, щоб скасувати вибір.'
          : order.selected >= 0 ? 'Перемістити вибрану зупинку на цю позицію.' : 'Виберіть зупинку, а потім натисніть на потрібну позицію.'}
        onPress={(event) => {
          // A browser may click the same moving card after mouseup. Keyboard clicks have detail 0.
          if (!dragged.current || event?.nativeEvent?.detail === 0) order.select(index);
        }}
        onPressIn={() => { if (active) order.setHeld(true); }}
        onLongPress={() => order.hold(index)}
        delayLongPress={280}
        onPressOut={() => order.setHeld(false)}
        style={[style, Platform.OS === 'web' && { cursor: active && order.preview ? 'grabbing' : 'grab', userSelect: 'none' }]}
      >
        {children}
      </Pressable>
    </View>
  );
}

export default function ReorderableStop({ order, index, children }) {
  const { selected, preview, reduceMotion } = order;
  const active = selected === index;
  const dimmed = selected >= 0 && !active;
  const wiggle = useRef(new Animated.Value(0)).current;
  const shift = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const dragging = !!preview;

  let offset = 0;
  if (preview && index > selected && index <= preview.to) offset = -preview.size;
  if (preview && index < selected && index >= preview.to) offset = preview.size;

  useEffect(() => {
    if (!active || reduceMotion) return;
    const tilt = (toValue, duration) => Animated.timing(wiggle, { ...animation, toValue, duration });
    const motion = Animated.loop(Animated.sequence([tilt(1, 120), tilt(-1, 240), tilt(0, 120)]));
    motion.start();
    return () => motion.stop();
  }, [active, reduceMotion, wiggle]);

  useEffect(() => {
    const fade = Animated.timing(opacity, { ...animation, toValue: dimmed ? 0.45 : 1, duration: reduceMotion ? 0 : 140 });
    fade.start();
    return () => fade.stop();
  }, [dimmed, opacity, reduceMotion]);

  useEffect(() => {
    if (!dragging || reduceMotion) {
      shift.setValue(offset);
      return;
    }
    const slide = Animated.timing(shift, { ...animation, toValue: offset, duration: 140 });
    slide.start();
    return () => slide.stop();
  }, [dragging, offset, reduceMotion, shift]);

  const transform = [{ translateY: dragging ? (active ? order.translation : shift) : 0 }];
  if (active && !reduceMotion) {
    transform.push({ scale: 1.01 }, { rotate: wiggle.interpolate({ inputRange: [-1, 1], outputRange: ['-0.5deg', '0.5deg'] }) });
  }

  return (
    <View testID={`plan-stop-${index}`} onLayout={({ nativeEvent }) => order.measureRow(index, nativeEvent.layout.height)}
      style={{ zIndex: active ? 1 : 0 }}>
      <Animated.View style={{ opacity, transform }}>{children}</Animated.View>
    </View>
  );
}
