import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React, { memo, useContext, useMemo, useState } from 'react';
import { FlatList, Image, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import {
  getDayPlanStopKey,
} from '../../dayPlans/utils/dayPlanUtils';

import AppContext from '../../../core/context/AppContext';
import FilterGrid from '../../../shared/components/FilterGrid';
import CityIntro from '../../cities/components/CityIntro';

import FavoriteIcon from '../../favorites/components/FavoriteIcon';
import reviewSummary from '../utils/reviewSummary';
import StarRating from '../components/StarRating';
import PlaceLinks from '../components/PlaceLinks';
import PlaceDistance from '../components/PlaceDistance';

import placeTypography from '../utils/placeTypography';

const raisedStyle = (pressed, theme, shadowColor = theme.border) => ({
  borderColor: theme.border,
  boxShadow: pressed ? '0px 0px 0px transparent' : '3px 3px 0px ' + shadowColor,
  transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
});

export const getPlaceCategory = (place) => (
  place.accommodationType || (place.category === 'hotels' ? 'hotel' : place.category || place.type)
);

const PlaceCard = memo(({ place, community, category, liked, isInDayPlan, onToggleDayPlan, onPlacePress, onToggleLike, theme, city, userCoordinates }) => {
  const { tr, language } = useLanguage();
  const name = place.name || place.title || tr('Місце без назви');
  const rating = community?.rating ?? place.rating;
  const preview = place.summary || place.description;
  const [failedPhotos, setFailedPhotos] = useState([]);
  const photo = [...(place.photos || []), place.image].find((uri) => uri && !failedPhotos.includes(uri));

  return (
    <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: '4px 4px 0px ' + theme.border }]}>
      <View style={s.photoArea}>
        <Pressable onPress={() => onPlacePress(place)} accessibilityRole="button" accessibilityLabel={tr('Детальніше:') + ' ' + name}>
          {photo ? (
            <Image source={{ uri: photo }} style={s.photo} onError={() => setFailedPhotos((list) => [...list, photo])} />
          ) : (
            <View style={[s.photo, s.placeholder, { backgroundColor: theme.bg }]}>
              <Icon name="image-outline" size={40} color={theme.text2} />
              <Text style={[s.smallText, { color: theme.text2, fontFamily: theme.fonts.body }]}>{tr('Фото поки немає')}</Text>
            </View>
          )}
        </Pressable>
        <Pressable
          disabled={!onToggleLike}
          onPress={() => onToggleLike?.(place.id)}
          accessibilityRole="button"
          accessibilityLabel={(liked ? tr('Прибрати з обраного:') + ' ' : tr('Зберегти:') + ' ') + name}
          accessibilityState={{ selected: liked, disabled: !onToggleLike }}
          style={[s.favorite, !onToggleLike && s.disabled]}
        >
          {({ pressed }) => <FavoriteIcon selected={liked} pressed={pressed} theme={theme} />}
        </Pressable>
      </View>
      <View style={s.cardContent}>
        <Pressable onPress={() => onPlacePress(place)} accessibilityRole="button" accessibilityLabel={tr('Детальніше:') + ' ' + name} accessibilityHint={preview} style={s.descriptionBlock}>
          <Text style={[placeTypography.title, { color: theme.text, fontFamily: theme.fonts.heading }]}>{name}</Text>
          {preview ? (
            <Text style={[placeTypography.description, { color: theme.text2, fontFamily: theme.fonts.body }]}>
              {preview}
            </Text>
          ) : null}
          {category || Number.isFinite(rating) ? (
            <View style={s.metadata}>
              {category ? (
                <View style={s.categoryGroup}>
                  <Icon name={category.icon} size={18} color={theme.red} />
                  <Text style={[s.category, { color: theme.red, fontFamily: theme.fonts.heading }]}>{tr(category.name)}</Text>
                </View>
              ) : null}
              <StarRating rating={rating} theme={theme} />
            </View>
          ) : null}
          {place.address ? (
            <View style={s.addressRow}>
              <Icon name="map-marker-outline" size={18} color={theme.text2} />
              <Text style={[s.address, placeTypography.address, { color: theme.text2, fontFamily: theme.fonts.body }]}>{place.address}</Text>
            </View>
          ) : null}
          <PlaceDistance place={place} userCoordinates={userCoordinates} theme={theme} />
          {!!community?.count && (
            <View style={[s.review, { borderColor: theme.border }]}>
              <Text style={[s.category, { color: theme.text, fontFamily: theme.fonts.heading }]}>
                {reviewSummary(community, language)}
              </Text>
              <Text style={[s.quote, { color: theme.text2, fontFamily: theme.fonts.body }]}>
                «{community.preview}»
              </Text>
            </View>
          )}
        </Pressable>
        <View style={s.cardFooter}>
          <Pressable onPress={() => onPlacePress(place)} accessibilityRole="button" accessibilityLabel={tr('Детальніше:') + ' ' + name} style={({ pressed }) => [s.cardButton, { backgroundColor: theme.card }, raisedStyle(pressed, theme)]}>
            <Text style={[s.cardButtonText, { color: theme.text, fontFamily: theme.fonts.heading }]}>{tr('Детальніше')}</Text>
          </Pressable>
          <Pressable
            disabled={!onToggleDayPlan}
            onPress={() => onToggleDayPlan?.(place)}
            accessibilityRole="button"
            accessibilityLabel={(isInDayPlan ? tr('Вибрати інший план:') + ' ' : tr('Додати до плану:') + ' ') + name}
            accessibilityState={{ selected: isInDayPlan, disabled: !onToggleDayPlan }}
            style={({ pressed }) => [s.cardButton, { backgroundColor: isInDayPlan ? theme.text : theme.red }, raisedStyle(pressed, theme, isInDayPlan ? theme.red : theme.border), !onToggleDayPlan && s.disabled]}
          >
            <Icon name={isInDayPlan ? 'check' : 'plus'} size={21} color={isInDayPlan ? theme.card : theme.onRed} />
            <Text style={[s.cardButtonText, { color: isInDayPlan ? theme.card : theme.onRed, fontFamily: theme.fonts.heading }]}>{isInDayPlan ? tr('У плані') : tr('До плану')}</Text>
          </Pressable>
        </View>
        <PlaceLinks place={place} city={city} theme={theme} labelSuffix={': ' + name} />
      </View>
    </View>
  );
});

const PlacesScreen = memo(({ places, city, categories, theme, likedPlaces, dayPlanKeys, onToggleDayPlan, onToggleLike, onPlacePress, header, accommodation = false, saved = false, userCoordinates }) => {
  const { tr, locale } = useLanguage();
  const { reviewSummaries } = useContext(AppContext) || {};
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const filters = [{ id: 'all', icon: 'view-grid-outline', name: tr('Усі') }, ...categories].map((category) => {
    const name = category.id === 'shopping' ? tr('Покупки') : category.id === 'entertainment' ? tr('Розваги') : tr(category.name);
    return { ...category, name, label: tr('Фільтр:') + ' ' + name };
  });
  const activeFilter = filters.some((filter) => filter.id === selectedFilter) ? selectedFilter : 'all';
  const search = query.trim().toLocaleLowerCase(locale);
  const filtered = useMemo(() => (places || []).filter((place) => {
    const matchesCategory =
      activeFilter === 'all' ||
      getPlaceCategory(place) === activeFilter;

    const matchesSearch = (place.name || place.title || '')
      .toLocaleLowerCase(locale)
      .includes(search);

    return matchesCategory && matchesSearch;
  }), [places, activeFilter, search, locale]);
  const emptyFavorites = saved && !places.length;
  const activeCategory = filters.find((filter) => filter.id === activeFilter);
  return (
    <FlatList
      style={[s.scroll, { backgroundColor: theme.bg }]}
      contentContainerStyle={s.section}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      data={filtered}
      keyExtractor={(place) => String(place.id)}
      initialNumToRender={5}
      windowSize={7}
      ListHeaderComponent={(
        <>
          <View style={s.intro}>
            <CityIntro city={city} title={saved ? tr('ОБРАНІ МІСЦЯ') : accommodation ? tr('ДЕ ЗУПИНИТИСЯ') : tr('ВІДКРИВАЙТЕ МІСТО')} description={saved ? tr('Усі збережені місця для вашої наступної подорожі.') : accommodation ? tr('Оберіть житло й подивіться на карті, що є поруч.') : tr('Знайдіть, де поїсти, прогулятися, зайнятися спортом чи відпочити.')} theme={theme} />
          </View>
          {header}
          {!emptyFavorites && (
            <>
              <View style={[s.search, { backgroundColor: theme.card, borderColor: searchFocused ? theme.red : theme.border }]}>
                <Icon name="magnify" size={23} color={searchFocused ? theme.red : theme.text2} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  placeholder={accommodation ? tr('Назва житла') : tr('Назва місця')}
                  placeholderTextColor={theme.text2}
                  accessibilityLabel={tr('Пошук місць за назвою у вибраній категорії')}
                  autoCorrect={false}
                  returnKeyType="search"
                  underlineColorAndroid="transparent"
                  style={[s.input, { color: theme.text, fontFamily: theme.fonts.body }]}
                />
                {query ? <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel={tr('Очистити пошук')} style={s.clearButton}><Icon name="close" size={22} color={theme.text} /></Pressable> : null}
              </View>
              {filters.length > 1 && (
                <FilterGrid items={filters} selected={activeFilter} onSelect={setSelectedFilter} theme={theme} iconSet={Icon} />
              )}
              <View style={s.resultsHeading}>
                <Text style={[s.sectionTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>{activeFilter === 'all' ? (accommodation ? tr('УСЕ ЖИТЛО') : saved ? tr('ЗБЕРЕЖЕНО') : tr('УСІ МІСЦЯ')) : activeCategory?.name?.toLocaleUpperCase(locale)}</Text>
                <Text accessibilityLiveRegion="polite" style={[s.count, { color: theme.text2, fontFamily: theme.fonts.heading }]}>{search ? tr('Знайдено:') + ' ' : tr('Місць:') + ' '}{filtered.length}</Text>
              </View>
            </>
          )}
        </>
      )}
      renderItem={({ item: place }) => (
        <View style={s.results}>
          <PlaceCard
            community={reviewSummaries?.[city]?.[place.id] ?? place.community}
            place={place}
            category={filters.find(
              (filter) =>
                filter.id === getPlaceCategory(place)
            )}
            liked={likedPlaces.has(place.id)}
            isInDayPlan={dayPlanKeys.has(getDayPlanStopKey(city, place.id))}
            onToggleDayPlan={onToggleDayPlan}
            onToggleLike={onToggleLike}
            onPlacePress={onPlacePress}
            theme={theme}
            city={city}
            userCoordinates={userCoordinates}
          />
        </View>
      )}
      ListEmptyComponent={emptyFavorites ? (
        <View style={s.emptyFavorites}>
          <Icon name="heart-outline" size={36} color={theme.red} />
          <Text style={[s.sectionTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>{tr('Тут ще немає місць')}</Text>
          <Text style={[s.emptyHint, { color: theme.text2, fontFamily: theme.fonts.body }]}>
            {tr('Натисніть сердечко на фото місця, щоб зберегти його тут.')}
          </Text>
        </View>
      ) : (
        <Text style={[s.emptyDescription, { color: theme.text2, fontFamily: theme.fonts.body }]}>
          {search ? tr('Нічого не знайдено. Спробуйте іншу назву.') : tr('У цій категорії поки немає місць.')}
        </Text>
      )}
    />
  );
});

const s = StyleSheet.create({
  disabled: { opacity: 0.45 },
  scroll: { flex: 1, minHeight: 0 },
  section: { paddingBottom: 32 },
  intro: { marginHorizontal: 20, marginBottom: 16 },
  search: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, minHeight: 48, marginHorizontal: 20, paddingLeft: 12, paddingRight: 4, marginBottom: 12 },
  input: {
    flex: 1, minWidth: 0, fontSize: 16, paddingVertical: 10, marginLeft: 8,
    ...Platform.select({ web: { outlineStyle: 'none' } }),
  },
  clearButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  resultsHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginHorizontal: 20, marginTop: 22, marginBottom: 12 },
  sectionTitle: { fontSize: 24, flexShrink: 1 },
  count: { fontSize: 15, lineHeight: 20 },
  results: { marginHorizontal: 20, paddingBottom: 24, paddingRight: 4 },
  review: { borderTopWidth: 1, gap: 5, paddingTop: 10 },
  quote: { fontSize: 15, lineHeight: 21 },
  card: { borderWidth: 2 },
  photoArea: { position: 'relative', marginTop: 8, marginHorizontal: 8 },
  photo: { width: '100%', aspectRatio: 1.95 },
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  favorite: { position: 'absolute', top: 4, right: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  cardContent: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 4 },
  descriptionBlock: { gap: 10 },
  category: { fontSize: 15, lineHeight: 20 },
  smallText: { fontSize: 13, lineHeight: 18 },
  metadata: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  categoryGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  address: { flex: 1 },
  cardFooter: { marginTop: 16, marginBottom: 3, flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 3, paddingRight: 3 },
  cardButton: { flex: 1, minWidth: 112, minHeight: 48, paddingHorizontal: 6, paddingVertical: 7, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  cardButtonText: { flexShrink: 1, fontSize: 16, lineHeight: 20, textAlign: 'center' },
  emptyFavorites: { alignItems: 'center', gap: 8, marginHorizontal: 20, paddingVertical: 24 },
  emptyHint: { maxWidth: 300, textAlign: 'center', fontSize: 15, lineHeight: 22 },
  emptyDescription: { marginHorizontal: 20, fontSize: 15, lineHeight: 22 },
});

export default PlacesScreen;
