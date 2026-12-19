import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useLanguage } from '../../../core/i18n/LanguageProvider';
import { openExternalLink } from '../../../shared/utils/placeActions';

const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
const initial = { scale: 1, x: 0, y: 0 };

function span({ touches }) {
  if (touches?.length !== 2) return 0;
  const [a, b] = touches;
  return Math.hypot(b.pageX - a.pageX, b.pageY - a.pageY);
}

function Control({ label, icon, onPress, disabled }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      disabled={disabled} accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [s.control, { opacity: disabled ? 0.35 : pressed ? 0.65 : 1 }]}>
      <Icon name={icon} size={24} color="white" />
    </Pressable>
  );
}

function Photo({ uri, label, onError, change, open, color, full = false }) {
  const { tr } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [transform, setTransform] = useState(initial);
  const current = useRef(initial);
  const update = useCallback((value) => {
    current.current = value;
    setTransform(value);
  }, []);
  const frame = useRef({ width: 0, height: 0 });
  const start = useRef({});
  const lastTap = useRef(0);
  const { scale, x, y } = transform;
  const zoom = useCallback((value) => {
    update({ ...initial, scale: Math.max(1, Math.min(4, value)) });
  }, [update]);
  const gestures = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => full,
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy),
    onPanResponderGrant: () => {
      start.current = { ...current.current, span: 0 };
    },
    onPanResponderMove: ({ nativeEvent }, { dx, dy }) => {
      if (!full) return;
      const distance = span(nativeEvent);
      const base = start.current;
      if (distance) {
        if (!base.span) base.span = distance;
        zoom(base.scale * distance / base.span);
      } else if (!base.span && base.scale > 1) {
        const { width, height } = frame.current;
        update({
          scale: base.scale,
          x: clamp(base.x + dx, width * (base.scale - 1) / 2),
          y: clamp(base.y + dy, height * (base.scale - 1) / 2),
        });
      }
    },
    onPanResponderRelease: (_, { dx, dy }) => {
      if (start.current.span) return;
      const { scale } = start.current;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) && scale === 1) {
        change(dx < 0 ? 1 : -1);
      } else if (full && Math.abs(dx) + Math.abs(dy) < 8) {
        const now = Date.now();
        if (now - lastTap.current < 320) zoom(scale > 1 ? 1 : 2);
        lastTap.current = now;
      }
    },
  }), [change, full, update, zoom]);
  const image = (
    <Image source={{ uri }} resizeMode={full ? 'contain' : 'cover'} onError={onError}
      onLoadEnd={() => setLoading(false)} accessibilityLabel={label}
      style={[StyleSheet.absoluteFill, { transform: [{ translateX: x }, { translateY: y }, { scale }] }]} />
  );
  return (
    <>
      <View {...gestures.panHandlers} onLayout={({ nativeEvent }) => { frame.current = nativeEvent.layout; }}
        style={[full ? s.expanded : s.photo, Platform.OS === 'web' && { touchAction: full ? 'none' : 'pan-y' }]}>
        {loading && (
          <ActivityIndicator pointerEvents="none" style={StyleSheet.absoluteFill} color={full ? 'white' : color} />
        )}
        {full ? image : (
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Відкрити галерею')} onPress={open} style={StyleSheet.absoluteFill}>
            {image}
          </Pressable>
        )}
      </View>
      {full && (
        <View style={s.zoom}>
          <Control icon="minus" label={tr('Зменшити')} onPress={() => zoom(scale - 0.5)} disabled={scale <= 1} />
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Повернути початковий розмір')} onPress={() => zoom(1)} style={s.control}>
            <Text style={s.white}>{Math.round(scale * 100)}%</Text>
          </Pressable>
          <Control icon="plus" label={tr('Збільшити')} onPress={() => zoom(scale + 0.5)} disabled={scale >= 4} />
        </View>
      )}
    </>
  );
}

export default function PlaceGallery({ place, theme, children }) {
  const { tr } = useLanguage();
  const [current, setCurrent] = useState(0);
  const [failed, setFailed] = useState([]);
  const [open, setOpen] = useState(false);
  const photos = [...new Set([...(place.photos || []), place.image])]
    .filter((uri) => typeof uri === 'string' && uri.trim() && !failed.includes(uri));
  const index = Math.min(current, photos.length - 1);
  const uri = photos[index];
  const total = photos.length;
  const change = useCallback((step) => {
    if (total) setCurrent((value) => (Math.min(value, total - 1) + step + total) % total);
  }, [total]);
  const count = `${index + 1} / ${photos.length}`;
  const onError = () => setFailed((list) => list.includes(uri) ? list : [...list, uri]);
  const source = place.photoSources?.[uri] || (uri === place.photos?.[0] ? place.imageSource : null);
  const author = uri === place.photos?.[0] && place.imageCredit
    ? place.imageCredit
    : place.photoCredits?.[uri] || source?.split('/')[2];
  const props = { uri, change, onError, color: theme.red, label: `${place.name} · ${count}` };
  const controls = photos.length > 1 && (
    <>
      <Control icon="chevron-left" label={tr('Попереднє фото')} onPress={() => change(-1)} />
      <Text accessibilityLiveRegion="polite" style={s.white}>{count}</Text>
      <Control icon="chevron-right" label={tr('Наступне фото')} onPress={() => change(1)} />
    </>
  );
  return (
    <View style={s.wrapper}>
      {uri ? (
        <>
          <Photo key={uri} {...props} open={() => setOpen(true)} />
          <View style={s.bar}>
            {controls}
            <Control icon="arrow-expand" label={tr('Відкрити фото на весь екран')} onPress={() => setOpen(true)} />
          </View>
          {source?.startsWith('https://') && author && (
            <Text accessibilityRole="link" onPress={() => openExternalLink(source, tr)}
              style={[s.credit, { color: theme.text2, fontFamily: theme.fonts.body }]}>
              {tr('Фото ·')} {author}
            </Text>
          )}
          {open && (
            <Modal visible animationType="fade" onRequestClose={() => setOpen(false)}>
              <SafeAreaView style={s.viewer}>
                <View style={s.toolbar}>
                  {controls}
                  <View style={s.spacer} />
                  <Control icon="close" label={tr('Закрити')} onPress={() => setOpen(false)} />
                </View>
                <Photo key={uri} {...props} full />
              </SafeAreaView>
            </Modal>
          )}
        </>
      ) : (
        <View style={[s.photo, s.placeholder, { borderColor: theme.border }]}>
          <Icon name="image-outline" size={40} color={theme.text2} />
          <Text style={{ color: theme.text2, fontFamily: theme.fonts.body }}>{tr('Фото поки немає')}</Text>
        </View>
      )}
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: { marginTop: 8, marginHorizontal: 8 },
  photo: { width: '100%', aspectRatio: 1.6, overflow: 'hidden' },
  placeholder: { borderWidth: 2, alignItems: 'center', justifyContent: 'center', gap: 8 },
  credit: { marginTop: 10, marginHorizontal: 8, fontSize: 13, lineHeight: 18, textDecorationLine: 'underline' },
  bar: { position: 'absolute', top: 6, left: 6, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.76)' },
  toolbar: { flexDirection: 'row', alignItems: 'center', padding: 8 },
  spacer: { flex: 1 },
  viewer: { flex: 1, backgroundColor: '#101014' },
  expanded: { flex: 1, overflow: 'hidden' },
  zoom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, gap: 16 },
  control: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  white: { color: 'white', fontWeight: '700', fontSize: 15, fontVariant: ['tabular-nums'] },
});
