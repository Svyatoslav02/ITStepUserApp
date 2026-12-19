import { useLanguage } from '../../../core/i18n/LanguageProvider';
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

export default function CityMenu({ anchor, city, navigation, onClose }) {
  const { tr, locale } = useLanguage();
  const { theme, setSelectedCity } = useContext(AppContext);
  const { cities, isLoading, error, retry } = useCities();
  const { width, height } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const busy = useRef(false);
  const progress = useRef(new Animated.Value(0)).current;
  const menuWidth = Math.min(Math.max(anchor.width, 280), width - 40);
  const menuLeft = Math.max(20, Math.min(anchor.x, width - menuWidth - 20));
  const search = query.trim().toLocaleLowerCase(locale);
  const options = cities.filter((name) => name !== city && tr(name).toLocaleLowerCase(locale).includes(search));
  const listHeight = isLoading || error || options.length === 0 ? 88 : Math.min(options.length, 4) * 56 - 8;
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
      <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} accessibilityRole="button" accessibilityLabel={tr('Закрити вибір міста')} />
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
        <Pressable style={styles.trigger} onPress={() => close()} accessibilityRole="button" accessibilityLabel={`${tr(city)}. ${tr('Закрити вибір міста')}`} accessibilityState={{ expanded: true }}>
          <CityLabel city={tr(city)} expanded />
        </Pressable>
        <View style={[styles.content, { width: menuWidth - 4, height: bodyHeight, borderColor: theme.border }]}>
          <View style={[styles.search, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <MaterialCommunityIcons name="magnify" size={24} color={theme.text} />
            <TextInput
              accessibilityLabel={tr('Пошук міста')}
              placeholder={tr('Пошук міста')}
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
                <Text style={[styles.message, { color: theme.text, fontFamily: theme.fonts.body }]}>{tr('Не вдалося завантажити міста.')}</Text>
                <Pressable onPress={retry} accessibilityRole="button" style={styles.retry}>
                  <Text style={[styles.retryText, { color: theme.text, fontFamily: theme.fonts.heading }]}>{tr('Повторити')}</Text>
                </Pressable>
              </View>
            ) : options.length === 0 ? (
              <View style={styles.empty}>
                <Text style={[styles.emptyText, { color: theme.text, fontFamily: theme.fonts.heading }]}>
                  {search ? tr('Міст не знайдено. Спробуйте іншу назву.') : tr('Міста поки недоступні.')}
                </Text>
              </View>
            ) : options.map((name) => {
              return (
                <Pressable
                  key={name}
                  onPress={() => chooseCity(name)}
                  disabled={saving}
                  accessibilityRole="button"
                  accessibilityLabel={tr(name)}
                  accessibilityState={{ disabled: saving }}
                  style={({ pressed }) => [styles.option, { borderColor: theme.border, backgroundColor: pressed ? theme.pressed : theme.card }]}
                >
                  <Text style={[styles.optionName, { color: theme.text, fontFamily: theme.fonts.heading }]}>{tr(name)}</Text>
                  <MaterialCommunityIcons name="map-marker-outline" size={28} color={theme.text} />
                </Pressable>
              );
            })}
          </ScrollView>
          {saveError ? <Text accessibilityRole="alert" style={[styles.message, { color: theme.text }]}>{tr('Не вдалося зберегти вибір. Спробуйте ще раз.')}</Text> : null}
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
            <Text style={[styles.browseText, { color: theme.onRed, fontFamily: theme.fonts.heading }]}>{tr('Усі міста')}</Text>
            <MaterialCommunityIcons name="format-list-bulleted" size={24} color={theme.onRed} />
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
  browse: { flexDirection: 'row', flexShrink: 0, alignItems: 'center', justifyContent: 'space-between', minHeight: 44, borderWidth: 2, paddingHorizontal: 12, marginTop: 8 },
  browseText: { flexShrink: 1, fontSize: 20 },
});
