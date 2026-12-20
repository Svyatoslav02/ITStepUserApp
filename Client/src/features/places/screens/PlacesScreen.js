import React, { memo, useContext, useMemo, useState } from 'react';
import { FlatList, Image, Platform, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import {
  getDayPlanStopKey,
} from '../../dayPlans/utils/dayPlanUtils';

import AppContext from '../../../core/context/AppContext';
import reviewSummary from '../utils/reviewSummary';
import PageIntro from '../../../shared/components/PageIntro';
import FilterRow from '../../../shared/components/FilterRow';
import Toast from '../../../shared/components/Toast';
import useToast from '../../../shared/components/useToast';

import FavoriteIcon from '../../favorites/components/FavoriteIcon';
import StarRating from '../components/StarRating';
import PlaceDistance from '../components/PlaceDistance';

import placeTypography from '../utils/placeTypography';

import {
  openPlaceInMaps,
  sharePlace,
} from '../../../shared/utils/placeActions';

const raisedStyle = (pressed, theme, shadowColor = theme.border) => ({
  borderColor: theme.border,
  boxShadow: pressed ? '0px 0px 0px transparent' : '3px 3px 0px ' + shadowColor,
  transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
});

export const getPlaceCategory = (place) => (
  place.accommodationType || (place.category === 'hotels' ? 'hotel' : place.category || place.type)
);

const PlaceCard = memo(({ place, community, category, liked, isInDayPlan, onToggleDayPlan, onPlacePress, onToggleLike, theme, city, userCoordinates, onError }) => {
  const name = place.name || place.title || 'Місце без назви';
  const rating = community?.rating ?? place.rating;
  const preview = place.summary || place.description;
  const [failedPhotos, setFailedPhotos] = useState([]);
  const photo = [...(place.photos || []), place.image].find((uri) => uri && !failedPhotos.includes(uri));

  return (
    <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: '4px 4px 0px ' + theme.border }]}>
      <View style={s.photoArea}>
        <Pressable onPress={() => onPlacePress(place)} accessibilityRole="button" accessibilityLabel={'Детальніше: ' + name}>
          {photo ? (
            <Image source={{ uri: photo }} style={s.photo} onError={() => setFailedPhotos((list) => [...list, photo])} />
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
        <Pressable onPress={() => onPlacePress(place)} accessibilityRole="button" accessibilityLabel={'Детальніше: ' + name} accessibilityHint={preview} style={s.descriptionBlock}>
          <View style={s.cardHeading}>
            <Text style={[s.placeName, placeTypography.title, { color: theme.text, fontFamily: theme.fonts.heading }]}>{name}</Text>
            {category ? (
              <View style={s.categoryGroup}>
                <Icon name={category.icon} size={18} color={theme.red} />
                <Text style={[s.category, s.categoryLabel, { color: theme.red, fontFamily: theme.fonts.heading }]}>{category.name}</Text>
              </View>
            ) : <StarRating rating={rating} theme={theme} />}
          </View>
          {category && Number.isFinite(rating) ? (
            <View style={s.cardRating}><StarRating rating={rating} theme={theme} /></View>
          ) : null}
          {preview ? <Text style={[placeTypography.description, { color: theme.text2, fontFamily: theme.fonts.body }]}>{preview}</Text> : null}
          {place.address ? (
            <View style={s.addressRow}>
              <Icon name="map-marker-outline" size={18} color={theme.text2} />
              <Text style={[s.address, placeTypography.address, { color: theme.text2, fontFamily: theme.fonts.body }]}>{place.address}</Text>
            </View>
          ) : null}
          {!!community?.count && (
            <View style={[s.review, { borderColor: theme.border }]}>
              <Text style={[s.category, { color: theme.text, fontFamily: theme.fonts.heading }]}>
                {reviewSummary(community)}
              </Text>
              <Text style={[s.quote, { color: theme.text2, fontFamily: theme.fonts.body }]}>
                «{community.preview}»
              </Text>
            </View>
          )}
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
          <Pressable onPress={() => openPlaceInMaps(place, city, onError)} accessibilityRole="button" accessibilityLabel={'Відкрити в Google Maps: ' + name} style={({ pressed }) => [s.cardButton, { backgroundColor: theme.card }, raisedStyle(pressed, theme)]}>
            <Icon name="map-marker-outline" size={20} color={theme.text} />
            <Text style={[s.cardButtonText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Google Maps</Text>
          </Pressable>
          <Pressable onPress={() => sharePlace(place, city, onError)} accessibilityRole="button" accessibilityLabel={'Поділитися: ' + name} style={({ pressed }) => [s.cardButton, { backgroundColor: theme.card }, raisedStyle(pressed, theme)]}>
            <Icon name="share-variant-outline" size={20} color={theme.text} />
            <Text style={[s.cardButtonText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Поділитися</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
});

const PlacesScreen = memo(({ places, city, categories, theme, likedPlaces, dayPlanKeys, onToggleDayPlan, onToggleLike, onPlacePress, header, accommodation = false, saved = false, userCoordinates }) => {
  const { notice, show, dismiss } = useToast();
  const { width } = useWindowDimensions();
  const silhouetteWidth = Math.min(240, (width - 40) * 0.58) * 0.7;
  const { reviewSummaries } = useContext(AppContext) || {};
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const filters = [{ id: 'all', icon: 'view-grid-outline', name: 'Усі' }, ...categories.map((category) => category.id === 'shopping' ? { ...category, name: 'Покупки' } : category.id === 'entertainment' ? { ...category, name: 'Розваги' } : category)];
  const activeFilter = filters.some((filter) => filter.id === selectedFilter) ? selectedFilter : 'all';
  const search = query.trim().toLocaleLowerCase('uk-UA');
  const filtered = useMemo(() => (places || []).filter((place) => {
    const matchesCategory =
      activeFilter === 'all' ||
      getPlaceCategory(place) === activeFilter;

    const matchesSearch = (place.name || place.title || '')
      .toLocaleLowerCase('uk-UA')
      .includes(search);

    return matchesCategory && matchesSearch;
  }), [places, activeFilter, search]);
  const emptyFavorites = saved && !places?.length;
  const activeCategory = filters.find((filter) => filter.id === activeFilter);
  return (
    <View style={s.scroll}>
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
            {city === 'Івано-Франківськ' ? <Image source={require('../../../../assets/ivano-frankivsk-silhouette.png')} style={[s.citySilhouette, { width: silhouetteWidth, height: silhouetteWidth * 989 / 1590 }]} resizeMode="contain" aria-hidden /> : null}
            <PageIntro title={saved ? 'ОБРАНІ МІСЦЯ' : accommodation ? 'ЗНАЙДІТЬ НОЧІВЛЮ' : 'ВІДКРИВАЙТЕ МІСТО'} description={saved ? 'Усі збережені місця для вашої наступної подорожі.' : accommodation ? 'Оберіть місце для комфортного відпочинку під час подорожі.' : 'Знайдіть, де поїсти, прогулятися, зайнятися спортом чи відпочити.'} theme={theme} />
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
              {filters.length > 1 && (
                <FilterRow>
                  {filters.map((filter) => (
                    <Pressable
                      key={filter.id}
                      onPress={() => setSelectedFilter(filter.id)}
                      accessibilityLabel={`Фільтр: ${filter.name}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: activeFilter === filter.id }}
                      style={({ pressed }) => [s.filter, { backgroundColor: activeFilter === filter.id ? theme.text : theme.card }, raisedStyle(pressed, theme, activeFilter === filter.id ? theme.red : theme.border)]}
                    >
                      <Icon name={filter.icon} size={21} color={activeFilter === filter.id ? '#FFFFFF' : theme.text} />
                      <Text style={[s.filterText, { color: activeFilter === filter.id ? '#FFFFFF' : theme.text, fontFamily: theme.fonts.heading }]}>{filter.name}</Text>
                    </Pressable>
                  ))}
                </FilterRow>
              )}
              <View style={s.resultsHeading}>
                <Text style={[s.sectionTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>{activeFilter === 'all' ? (accommodation ? 'УСЕ ЖИТЛО' : saved ? 'ЗБЕРЕЖЕНО' : 'УСІ МІСЦЯ') : activeCategory?.name?.toLocaleUpperCase('uk-UA')}</Text>
                <Text accessibilityLiveRegion="polite" style={[s.count, { color: theme.text2, fontFamily: theme.fonts.heading }]}>{search ? 'Знайдено: ' : 'Місць: '}{filtered.length}</Text>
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
            onError={show}
          />
        </View>
      )}
      ListEmptyComponent={emptyFavorites ? (
        <View style={s.emptyFavorites}>
          <Icon name="heart-outline" size={36} color={theme.red} />
          <Text style={[s.sectionTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>Тут ще немає місць</Text>
          <Text style={[s.emptyHint, { color: theme.text2, fontFamily: theme.fonts.body }]}>
            Натисніть сердечко на фото місця, щоб зберегти його тут.
          </Text>
        </View>
      ) : (
        <Text style={[s.emptyDescription, { color: theme.text2, fontFamily: theme.fonts.body }]}>
          {search ? 'Нічого не знайдено. Спробуйте іншу назву.' : 'У цій категорії поки немає місць.'}
        </Text>
      )}
    />
    <Toast notice={notice} onDismiss={dismiss} theme={theme} />
    </View>
  );
});

const s = StyleSheet.create({
  disabled: { opacity: 0.45 },
  scroll: { flex: 1, minHeight: 0 },
  section: { paddingBottom: 32 },
  intro: { marginHorizontal: 20, marginBottom: 24 },
  citySilhouette: { pointerEvents: 'none', position: 'absolute', right: 0, bottom: -20, opacity: 0.38 },
  search: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, minHeight: 52, marginHorizontal: 20, paddingLeft: 12, paddingRight: 4, marginBottom: 12 },
  input: {
    flex: 1, minWidth: 0, fontSize: 16, paddingVertical: 10, marginLeft: 8,
    ...Platform.select({ web: { outlineStyle: 'none' } }),
  },
  clearButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  filter: { flexDirection: 'row', flexShrink: 0, alignItems: 'center', gap: 8, borderWidth: 2, minHeight: 44, paddingHorizontal: 12 },
  filterText: { fontSize: 17 },
  resultsHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginHorizontal: 20, marginTop: 24, marginBottom: 16 },
  sectionTitle: { fontSize: 24, flexShrink: 1 },
  count: { fontSize: 16, lineHeight: 20 },
  results: { marginHorizontal: 20, paddingBottom: 24, paddingRight: 4 },
  review: { borderTopWidth: 1, gap: 5, paddingTop: 10 },
  quote: { fontSize: 15, lineHeight: 21 },
  card: { borderWidth: 2 },
  photoArea: { position: 'relative', marginTop: 8, marginHorizontal: 8 },
  photo: { width: '100%', aspectRatio: 1.95 },
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  favorite: { position: 'absolute', top: 4, right: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  cardContent: { padding: 12 },
  descriptionBlock: { gap: 6 },
  cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardRating: { alignSelf: 'flex-end' },
  category: { fontSize: 15 },
  categoryLabel: { flexShrink: 1, lineHeight: 20, includeFontPadding: false, textAlign: 'right' },
  placeName: { flex: 1, minWidth: 0, includeFontPadding: false },
  smallText: { fontSize: 13, lineHeight: 18 },
  categoryGroup: { maxWidth: '46%', flexDirection: 'row', alignItems: 'center', gap: 4 },
  addressRow: { width: '100%', marginTop: 4, flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  address: { flex: 1 },
  cardFooter: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 3, paddingRight: 3 },
  cardButton: { flex: 1, minWidth: 120, minHeight: 48, paddingHorizontal: 8, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  cardButtonText: { flexShrink: 1, fontSize: 18, textAlign: 'center' },
  emptyFavorites: { alignItems: 'center', gap: 8, marginHorizontal: 20, paddingVertical: 24 },
  emptyHint: { maxWidth: 300, textAlign: 'center', fontSize: 15, lineHeight: 22 },
  emptyDescription: { marginHorizontal: 20, fontSize: 15, lineHeight: 22 },
});

export default PlacesScreen;
