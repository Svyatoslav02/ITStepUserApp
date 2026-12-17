import React, { memo, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import {
  getDayPlanStopKey,
} from '../../dayPlans/utils/dayPlanUtils';

import PageIntro from '../../../shared/components/PageIntro';

import FavoriteIcon from '../../favorites/components/FavoriteIcon';
import StarRating from '../components/StarRating';
import PlaceDistance from '../components/PlaceDistance';

import placeTypography from '../utils/placeTypography';

import {
  openPlaceInMaps,
  sharePlace,
} from '../../../shared/utils/placeActions';

const DEFAULT_FILTERS = [
  { id: 'food', icon: 'silverware-fork-knife', name: 'Їжа' },
  { id: 'culture', icon: 'drama-masks', name: 'Культура' },
  { id: 'nature', icon: 'tree-outline', name: 'Природа' },
  { id: 'shopping', icon: 'shopping-outline', name: 'Покупки' },
  { id: 'entertainment', icon: 'movie-open-outline', name: 'Розваги' },
];

const raisedStyle = (pressed, theme, shadowColor = theme.border) => ({
  borderColor: theme.border,
  boxShadow: pressed ? '0px 0px 0px transparent' : '3px 3px 0px ' + shadowColor,
  transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
});

const getPlaceCategory = (place, accommodation) => {
  if (accommodation) {
    return (
      place.accommodationType ||
      place.category ||
      place.type
    );
  }

  return place.category || place.type;
};

const PlaceCard = memo(({ place, category, liked, isInDayPlan, onToggleDayPlan, onPlacePress, onToggleLike, theme, city, userCoordinates }) => {
  const name = place.name || place.title || 'Місце без назви';
  const photo = place.photos?.find(Boolean) || place.image;
  const [failedPhoto, setFailedPhoto] = useState(null);

  return (
    <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: '4px 4px 0px ' + theme.border }]}>
      <View style={s.photoArea}>
        <Pressable onPress={() => onPlacePress(place)} accessibilityRole="button" accessibilityLabel={'Детальніше: ' + name}>
          {photo && failedPhoto !== photo ? (
            <Image source={{ uri: photo }} style={s.photo} onError={() => setFailedPhoto(photo)} />
          ) : (
            <View style={[s.photo, s.placeholder, { backgroundColor: theme.bg }]}>
              <Icon name="image-outline" size={40} color={theme.text2} />
              <Text style={[s.smallText, { color: theme.text2, fontFamily: theme.fonts.body }]}>Фото поки немає</Text>
            </View>
          )}
        </Pressable>
        <Pressable
          disabled={!onToggleLike}
          onPress={() => onToggleLike?.(place.id)}
          accessibilityRole="button"
          accessibilityLabel={(liked ? 'Прибрати з обраного: ' : 'Зберегти: ') + name}
          accessibilityState={{ selected: liked, disabled: !onToggleLike }}
          style={[s.favorite, !onToggleLike && s.disabled]}
        >
          {({ pressed }) => <FavoriteIcon selected={liked} pressed={pressed} theme={theme} />}
        </Pressable>
      </View>
      <View style={s.cardContent}>
        <Pressable onPress={() => onPlacePress(place)} accessibilityRole="button" accessibilityLabel={'Детальніше: ' + name} style={s.descriptionBlock}>
          <View style={s.cardHeading}>
            <StarRating rating={place.rating} theme={theme} />
            <Text numberOfLines={2} style={[s.placeName, placeTypography.title, { color: theme.text, fontFamily: theme.fonts.heading }]}>{name}</Text>
          </View>
          {place.description ? <Text numberOfLines={2} style={[placeTypography.description, { color: theme.text2, fontFamily: theme.fonts.body }]}>{place.description}</Text> : null}
          {category || place.address ? (
            <View style={s.metadata}>
              {category ? (
                <View style={s.categoryGroup}>
                  <Icon name={category.icon} size={18} color={theme.red} />
                  <Text style={[s.category, { color: theme.red, fontFamily: theme.fonts.heading }]}>{category.id === 'shopping' ? 'Покупки' : category.name}</Text>
                </View>
              ) : null}
              {category && place.address ? <View accessible={false} style={[s.metadataDivider, { backgroundColor: theme.text2 }]} /> : null}
              {place.address ? (
                <View style={s.addressRow}>
                  <Icon name="map-marker-outline" size={18} color={theme.text2} />
                  <Text numberOfLines={1} style={[s.address, placeTypography.address, { color: theme.text2, fontFamily: theme.fonts.body }]}>{place.address}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
          <PlaceDistance place={place} userCoordinates={userCoordinates} theme={theme} />
        </Pressable>
        <View style={s.cardFooter}>
          <Pressable onPress={() => onPlacePress(place)} accessibilityRole="button" accessibilityLabel={'Детальніше: ' + name} style={({ pressed }) => [s.cardButton, { backgroundColor: theme.card }, raisedStyle(pressed, theme)]}>
            <Text style={[s.cardButtonText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Детальніше</Text>
          </Pressable>
          <Pressable
            disabled={!onToggleDayPlan}
            onPress={() => onToggleDayPlan?.(place)}
            accessibilityRole="button"
            accessibilityLabel={(isInDayPlan ? 'Вибрати інший план: ' : 'Додати до плану: ') + name}
            accessibilityState={{ selected: isInDayPlan, disabled: !onToggleDayPlan }}
            style={({ pressed }) => [s.cardButton, { backgroundColor: isInDayPlan ? theme.text : theme.red }, raisedStyle(pressed, theme, isInDayPlan ? theme.red : theme.border), !onToggleDayPlan && s.disabled]}
          >
            <Icon name={isInDayPlan ? 'check' : 'plus'} size={21} color="#FFFFFF" />
            <Text style={[s.cardButtonText, { color: '#FFFFFF', fontFamily: theme.fonts.heading }]}>{isInDayPlan ? 'У плані' : 'До плану'}</Text>
          </Pressable>
        </View>
        <View style={s.cardFooter}>
          <Pressable onPress={() => openPlaceInMaps(place, city)} accessibilityRole="button" accessibilityLabel={'Відкрити в Google Maps: ' + name} style={({ pressed }) => [s.cardButton, { backgroundColor: theme.card }, raisedStyle(pressed, theme)]}>
            <Icon name="map-marker-outline" size={20} color={theme.text} />
            <Text style={[s.cardButtonText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Google Maps</Text>
          </Pressable>
          <Pressable onPress={() => sharePlace(place, city)} accessibilityRole="button" accessibilityLabel={'Поділитися: ' + name} style={({ pressed }) => [s.cardButton, { backgroundColor: theme.card }, raisedStyle(pressed, theme)]}>
            <Icon name="share-variant-outline" size={20} color={theme.text} />
            <Text style={[s.cardButtonText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Поділитися</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
});

const PlacesScreen = memo(({ places, city, categories, theme, likedPlaces, dayPlanKeys, onToggleDayPlan, onToggleLike, onPlacePress, selectedFilter, onFilterChange, header, accommodation = false, saved = false, userCoordinates }) => {
  const { width } = useWindowDimensions();
  const silhouetteWidth = Math.min(240, (width - 40) * 0.58) * 0.7;
  const [query, setQuery] = useState('');
  const filters = [{ id: 'all', icon: 'view-grid-outline', name: 'Усі' }, ...(categories ?? DEFAULT_FILTERS)];
  const activeFilter = filters.some((filter) => filter.id === selectedFilter) ? selectedFilter : 'all';
  const search = query.trim().toLocaleLowerCase('uk-UA');
  const filtered = useMemo(() => (places || []).filter((place) => {
    const matchesCategory =
      activeFilter === 'all' ||
      getPlaceCategory(place, accommodation) === activeFilter;

    const matchesSearch = (place.name || place.title || '')
      .toLocaleLowerCase('uk-UA')
      .includes(search);

    return matchesCategory && matchesSearch;
  }), [places, activeFilter, search, accommodation]);
  const activeCategory = filters.find((filter) => filter.id === activeFilter);
  return (
    <ScrollView style={[s.scroll, { backgroundColor: theme.bg }]} contentContainerStyle={s.section} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <View style={s.intro}>
        {city === 'Івано-Франківськ' ? <Image source={require('../../../../assets/ivano-frankivsk-silhouette.png')} style={[s.citySilhouette, { width: silhouetteWidth, height: silhouetteWidth * 989 / 1590 }]} resizeMode="contain" pointerEvents="none" accessible={false} /> : null}
        <PageIntro title={saved ? 'ОБРАНІ МІСЦЯ' : accommodation ? 'ЗНАЙДІТЬ НОЧІВЛЮ' : 'ВІДКРИВАЙТЕ МІСТО'} description={saved ? 'Усі збережені місця для вашої наступної подорожі.' : accommodation ? 'Оберіть місце для комфортного відпочинку під час подорожі.' : 'Знайдіть, де поїсти, прогулятися, зайнятися спортом чи відпочити.'} theme={theme} />
      </View>
      {header}
      <View style={[s.search, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Icon name="magnify" size={25} color={theme.text} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={accommodation ? 'Назва житла' : 'Назва місця'}
          placeholderTextColor={theme.text2}
          accessibilityLabel="Пошук місць за назвою у вибраній категорії"
          autoCorrect={false}
          returnKeyType="search"
          underlineColorAndroid="transparent"
          style={[s.input, { color: theme.text, fontFamily: theme.fonts.body }]}
        />
        {query ? <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Очистити пошук" style={s.clearButton}><Icon name="close" size={22} color={theme.text} /></Pressable> : null}
      </View>
      <ScrollView horizontal style={s.filtersScroll} showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters} keyboardShouldPersistTaps="handled">
        {filters.map((filter) => (
          <Pressable
            key={filter.id}
            onPress={() => onFilterChange(filter.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: activeFilter === filter.id }}
            style={({ pressed }) => [s.filter, { backgroundColor: activeFilter === filter.id ? theme.text : theme.card }, raisedStyle(pressed, theme, activeFilter === filter.id ? theme.red : theme.border)]}
          >
            <Icon name={filter.icon} size={21} color={activeFilter === filter.id ? '#FFFFFF' : theme.text} />
            <Text style={[s.filterText, { color: activeFilter === filter.id ? '#FFFFFF' : theme.text, fontFamily: theme.fonts.heading }]}>{filter.id === 'shopping' ? 'Покупки' : filter.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={s.resultsHeading}>
        <Text style={[s.sectionTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>{activeFilter === 'all' ? (accommodation ? 'УСЯ НОЧІВЛЯ' : 'УСІ МІСЦЯ') : activeCategory?.name?.toLocaleUpperCase('uk-UA')}</Text>
        <Text accessibilityLiveRegion="polite" style={[s.count, { color: theme.text2, fontFamily: theme.fonts.body }]}>{search ? 'Знайдено: ' : 'Місць: '}{filtered.length}</Text>
      </View>
      <View style={s.results}>
        {filtered.length ? filtered.map((place) => (
          <PlaceCard
            key={place.id}
            place={place}
            category={filters.find(
              (filter) =>
                filter.id === getPlaceCategory(place, accommodation)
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
        )) : (
          <Text style={[s.emptyDescription, { color: theme.text2, fontFamily: theme.fonts.body }]}>{search ? 'Нічого не знайдено. Спробуйте іншу назву.' : saved ? 'Зберігайте місця, щоб повернутися до них пізніше.' : 'У цій категорії поки немає місць.'}</Text>
        )}
      </View>
    </ScrollView>
  );
});

const s = StyleSheet.create({
  disabled: { opacity: 0.45 },
  scroll: { flex: 1, minHeight: 0 },
  section: { paddingBottom: 32 },
  intro: { marginHorizontal: 20, marginBottom: 24 },
  citySilhouette: { position: 'absolute', right: 0, bottom: -20, opacity: 0.38 },
  search: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, minHeight: 52, marginHorizontal: 20, paddingLeft: 12, paddingRight: 4, marginBottom: 12 },
  input: { flex: 1, minWidth: 0, fontSize: 16, paddingVertical: 12, marginLeft: 8 },
  clearButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  filters: { paddingHorizontal: 20, paddingBottom: 4, gap: 12 },
  filtersScroll: { flexGrow: 0, flexShrink: 0 },
  filter: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 2, minHeight: 44, paddingHorizontal: 12 },
  filterText: { fontSize: 17 },
  resultsHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginHorizontal: 20, marginTop: 24, marginBottom: 16 },
  sectionTitle: { fontSize: 24, flexShrink: 1 },
  count: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  results: { marginHorizontal: 20, gap: 24, paddingRight: 4 },
  card: { borderWidth: 2 },
  photoArea: { position: 'relative', marginTop: 8, marginHorizontal: 8 },
  photo: { width: '100%', aspectRatio: 1.95, resizeMode: 'cover' },
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  favorite: { position: 'absolute', top: 4, right: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  cardContent: { padding: 12 },
  descriptionBlock: { gap: 6 },
  cardHeading: { flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'flex-start', gap: 8 },
  category: { fontSize: 15 },
  placeName: { flex: 1, minWidth: 140 },
  smallText: { fontSize: 13, lineHeight: 18 },
  metadata: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metadataDivider: { width: 1, height: 14, opacity: 0.45 },
  categoryGroup: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addressRow: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 4 },
  address: { flex: 1 },
  cardFooter: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 3, paddingRight: 3 },
  cardButton: { flex: 1, minWidth: 104, minHeight: 48, paddingHorizontal: 8, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  cardButtonText: { fontSize: 18 },
  emptyDescription: { fontSize: 15, lineHeight: 22 },
});

export default PlacesScreen;
