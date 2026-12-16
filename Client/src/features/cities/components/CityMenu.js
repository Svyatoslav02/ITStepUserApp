import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';
import useCities from '../hooks/useCities';
import CityLabel from './CityLabel';

const PREVIEW_CITIES = ['Київ', 'Львів', 'Одеса'];

export default function CityMenu({ anchor, city, navigation, onClose }) {
  const { theme, setSelectedCity } = useContext(AppContext);
  const { cities, isLoading, error, retry } = useCities();
  const { width, height } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const busy = useRef(false);
  const progress = useRef(new Animated.Value(0)).current;
  const menuWidth = width <= 350 ? Math.min(Math.max(anchor.width, 280), width - 40) : anchor.width;
  const menuLeft = Math.max(20, Math.min(anchor.x, width - menuWidth - 20));
  const search = query.trim().toLocaleLowerCase('uk-UA');
  const suggestions = cities.length ? [...new Set([...cities, ...PREVIEW_CITIES])].filter((name) => name !== city) : [];
  const options = suggestions.filter((name) => name.toLocaleLowerCase('uk-UA').includes(search)).slice(0, 3);
  const listHeight = isLoading || error || options.length === 0 ? 88 : options.length * 48 + (options.length - 1) * 8;
  const bodyHeight = Math.min(136 + listHeight + (saveError ? 40 : 0), Math.max(0, height - anchor.y - anchor.height - 16));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    return () => progress.stopAnimation();
  }, [progress]);

  const close = (afterClose) => {
    if (busy.current) return;
    Keyboard.dismiss();
    Animated.timing(progress, {
      toValue: 0,
      duration: 150,
      easing: Easing.in(Easing.quad),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) {
        onClose();
        if (afterClose) afterClose();
      }
    });
  };

  const chooseCity = async (name) => {
    if (busy.current) return;
    if (name === city) {
      close();
      return;
    }
    busy.current = true;
    setSaving(true);
    setSaveError(false);
    try {
      await setSelectedCity(name);
      const rootNavigation = navigation.getParent() || navigation;
      Keyboard.dismiss();
      onClose();
      rootNavigation.reset({ index: 0, routes: [{ name: 'Main', params: { city: name } }] });
    } catch {
      setSaveError(true);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  return (
    <Modal transparent animationType="none" statusBarTranslucent onRequestClose={() => close()}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} accessibilityRole="button" accessibilityLabel="Закрити вибір міста" />
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.menu,
          {
            top: anchor.y,
            left: menuLeft,
            width: progress.interpolate({ inputRange: [0, 1], outputRange: [anchor.width, menuWidth] }),
            height: progress.interpolate({ inputRange: [0, 1], outputRange: [anchor.height, anchor.height + bodyHeight] }),
            backgroundColor: theme.card,
            borderColor: theme.border,
            boxShadow: `4px 4px 0px ${theme.border}`,
          },
        ]}
      >
        <Pressable style={styles.trigger} onPress={() => close()} accessibilityRole="button" accessibilityLabel={`${city}. Закрити вибір міста`} accessibilityState={{ expanded: true }}>
          <CityLabel city={city} expanded />
        </Pressable>
        <View style={[styles.content, { width: menuWidth - 4, height: bodyHeight, borderColor: theme.border }]}>
          <View style={[styles.search, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <MaterialCommunityIcons name="magnify" size={24} color={theme.text} />
            <TextInput
              accessibilityLabel="Пошук міста"
              placeholder="Пошук міста"
              placeholderTextColor={theme.text2}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              underlineColorAndroid="transparent"
              style={[styles.input, { color: theme.text, fontFamily: theme.fonts.body }]}
            />
          </View>
          <ScrollView style={styles.options} contentContainerStyle={styles.optionList} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {isLoading ? <ActivityIndicator color={theme.text} style={styles.loading} /> : error ? (
              <View style={styles.empty}>
                <Text style={[styles.message, { color: theme.text, fontFamily: theme.fonts.body }]}>Не вдалося завантажити міста.</Text>
                <Pressable onPress={retry} accessibilityRole="button" style={styles.retry}>
                  <Text style={[styles.retryText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Повторити</Text>
                </Pressable>
              </View>
            ) : options.length === 0 ? (
              <View style={styles.empty}>
                <Text style={[styles.emptyText, { color: theme.text, fontFamily: theme.fonts.heading }]}>
                  {search ? 'Міст не знайдено. Спробуйте іншу назву.' : 'Міста поки недоступні.'}
                </Text>
              </View>
            ) : options.map((name) => {
              const available = cities.includes(name);
              return (
                <Pressable
                  key={name}
                  onPress={() => chooseCity(name)}
                  disabled={!available || saving}
                  accessibilityRole="button"
                  accessibilityLabel={available ? name : `${name}, незабаром`}
                  accessibilityState={{ disabled: !available || saving }}
                  style={({ pressed }) => [styles.option, { borderColor: theme.border, backgroundColor: pressed ? theme.accent : theme.card }]}
                >
                  <Text numberOfLines={1} style={[styles.optionName, { color: theme.text, fontFamily: theme.fonts.heading }]}>{name}</Text>
                  <MaterialCommunityIcons name="map-marker-outline" size={28} color={theme.text} />
                </Pressable>
              );
            })}
          </ScrollView>
          {saveError ? <Text accessibilityRole="alert" style={[styles.message, { color: theme.text }]}>Не вдалося зберегти вибір. Спробуйте ще раз.</Text> : null}
          <Pressable
            onPress={() => close(() => navigation.navigate('CitySelect'))}
            disabled={saving}
            accessibilityRole="button"
            style={({ pressed }) => [styles.browse, {
              backgroundColor: theme.red,
              borderColor: theme.border,
              boxShadow: pressed ? '0px 0px 0px transparent' : `3px 3px 0px ${theme.border}`,
              transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
            }]}
          >
            <Text numberOfLines={1} style={[styles.browseText, { color: '#FFFFFF', fontFamily: theme.fonts.heading }]}>Вийти</Text>
            <MaterialCommunityIcons name="logout" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  menu: { position: 'absolute', borderWidth: 2, overflow: 'hidden' },
  trigger: { flexShrink: 0 },
  content: { flexShrink: 0, padding: 12, borderTopWidth: 2 },
  search: { flexDirection: 'row', flexShrink: 0, alignItems: 'center', minHeight: 46, borderWidth: 2, paddingHorizontal: 10, marginBottom: 12 },
  input: { flex: 1, minWidth: 0, fontSize: 16, paddingVertical: 10, marginLeft: 8 },
  options: { flex: 1, minHeight: 0 },
  optionList: { gap: 8 },
  option: { flexDirection: 'row', flexShrink: 0, alignItems: 'center', minHeight: 48, borderWidth: 2, paddingHorizontal: 10 },
  optionName: { flex: 1, fontSize: 21, marginRight: 10 },
  loading: { paddingVertical: 24 },
  empty: { paddingVertical: 8 },
  emptyText: { fontSize: 20, lineHeight: 24 },
  message: { fontSize: 14, lineHeight: 20 },
  retry: { alignSelf: 'flex-start', paddingVertical: 10 },
  retryText: { fontSize: 18 },
  browse: { flexDirection: 'row', flexShrink: 0, alignItems: 'center', justifyContent: 'space-between', height: 44, borderWidth: 2, paddingHorizontal: 12, marginTop: 8 },
  browseText: { fontSize: 20 },
});
