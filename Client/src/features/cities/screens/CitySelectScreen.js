import React, { useContext, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';
import useCities from '../hooks/useCities';

import {
  ErrorState,
  LoadingState,
} from '../../../shared/components/StateViews';

import colors from '../../../shared/theme/theme';

import CityHeader from '../components/CityHeader';
import PageIntro from '../../../shared/components/PageIntro';
import CitySelectBackdrop from '../components/CitySelectBackdrop';

function CityOption({ city, onSelect, disabled, isSelecting, fontSize, theme }) {
  return (
    <Pressable
      onPress={() => onSelect(city)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={city}
      accessibilityHint="Відкрити місто"
      accessibilityState={{ disabled, busy: isSelecting }}
      style={({ pressed }) => {
        const down = pressed || isSelecting;
        return [styles.cityCard, styles.cityButton, {
          backgroundColor: theme.card,
          boxShadow: down ? '0px 0px 0px transparent' : `3px 3px 0px ${theme.border}`,
          transform: [{ translateX: down ? 3 : 0 }, { translateY: down ? 3 : 0 }],
        }];
      }}
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[styles.cityName, { fontFamily: theme.fonts.heading, fontSize }]}
      >
        {city.toLocaleUpperCase('uk-UA')}
      </Text>
      <MaterialCommunityIcons name="map-marker-outline" size={32} color={theme.red} />
    </Pressable>
  );
}

export default function CitySelectScreen({ navigation }) {
  const { theme, setSelectedCity } = useContext(AppContext);
  const { cities, isLoading, error, retry } = useCities();
  const { width, height } = useWindowDimensions();
  const heroHeight = Math.min(260, width * 0.6, height * 0.4);
  const [searchQuery, setSearchQuery] = useState('');
  const [choosingCity, setChoosingCity] = useState(null);
  const [selectionError, setSelectionError] = useState(false);
  const selectionInProgress = useRef(false);
  const cityFontSize = width < 360 ? 22 : 24;
  const query = searchQuery.trim().toLocaleLowerCase('uk-UA');
  const filteredCities = cities.filter((city) => city.toLocaleLowerCase('uk-UA').includes(query));

  const selectCity = async (city) => {
    if (selectionInProgress.current) return;
    selectionInProgress.current = true;
    setChoosingCity(city);
    setSelectionError(false);

    try {
      await setSelectedCity(city);
      navigation.reset({ index: 0, routes: [{ name: 'Main', params: { city } }] });
    } catch {
      setSelectionError(true);
      setChoosingCity(null);
    } finally {
      selectionInProgress.current = false;
    }
  };

  const emptyList = isLoading ? (
    <LoadingState message="Завантаження міст…" theme={theme} />
  ) : error ? (
    <ErrorState
      message="Не вдалося завантажити міста. Спробуйте ще раз."
      onRetry={retry}
      theme={theme}
    />
  ) : (
    <View style={styles.empty}>
      <Text style={[styles.emptyText, { color: theme.text, fontFamily: theme.fonts.heading }]}>
        {query ? 'Міст не знайдено. Спробуйте іншу назву.' : 'Міста поки недоступні.'}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.bg} />
      <CitySelectBackdrop height={heroHeight} theme={theme} />
      <CityHeader navigation={navigation} />
      <FlatList
        style={styles.list}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(72, heroHeight - 112) }]}
        data={filteredCities}
        keyExtractor={(city) => city}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={(
          <View>
            <PageIntro title="КУДИ ЇДЕМО?" description="Оберіть місто для поїздки — знайдіть цікаві місця та сплануйте відпочинок." theme={theme} />

            <View style={styles.sectionHeading}>
              <View style={styles.sectionLabel}>
                <Text style={[styles.sectionTitle, { fontFamily: theme.fonts.heading }]}>МІСТА</Text>
              </View>
              <View style={styles.rule} />
            </View>

            <View style={[styles.search, { backgroundColor: theme.card }]}>
              <Feather name="search" size={25} color={theme.text} />
              <TextInput
                accessibilityLabel="Пошук міста"
                placeholder="Пошук міста"
                placeholderTextColor={theme.text}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                underlineColorAndroid="transparent"
                style={[styles.searchInput, { fontFamily: theme.fonts.body }]}
              />
            </View>
            {selectionError ? (
              <Text accessibilityRole="alert" style={[styles.selectionError, { fontFamily: theme.fonts.body }]}>
                Не вдалося зберегти вибір. Натисніть на місто ще раз.
              </Text>
            ) : null}
          </View>
        )}
        ListEmptyComponent={emptyList}
        renderItem={({ item }) => (
          <CityOption
            city={item}
            onSelect={selectCity}
            disabled={choosingCity !== null}
            isSelecting={choosingCity === item}
            fontSize={cityFontSize}
            theme={theme}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.bg },
  list: { flex: 1, minHeight: 0 },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 40 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', marginTop: 32, marginBottom: 16 },
  sectionLabel: { backgroundColor: colors.accent, paddingHorizontal: 10, paddingVertical: 2 },
  sectionTitle: { color: colors.text, fontSize: 25, lineHeight: 32, includeFontPadding: false },
  rule: { flex: 1, height: 2, backgroundColor: colors.border },
  search: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderColor: colors.border, paddingHorizontal: 16, minHeight: 56, marginBottom: 16 },
  searchInput: { flex: 1, minWidth: 0, color: colors.text, fontSize: 20, paddingVertical: 14, marginLeft: 12 },
  cityCard: { borderWidth: 2, borderColor: colors.border, marginBottom: 12 },
  cityButton: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingHorizontal: 16, paddingVertical: 12 },
  cityName: { flex: 1, color: colors.text, marginRight: 12, includeFontPadding: false },
  empty: { paddingVertical: 8 },
  emptyText: { fontSize: 20, lineHeight: 24 },
  selectionError: { color: colors.text, fontSize: 15, lineHeight: 22, marginBottom: 20 },
});
