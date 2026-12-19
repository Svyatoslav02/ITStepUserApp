import React, { useContext, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';

import CityHeader from '../../cities/components/CityHeader';

import usePlace from '../hooks/usePlace';
import usePlacePlans from '../../dayPlans/hooks/usePlacePlans';

import {
  getDayPlanStopKey,
} from '../../dayPlans/utils/dayPlanUtils';

import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../../shared/components/StateViews';

import FavoriteIcon from '../../favorites/components/FavoriteIcon';
import CommunityReviews from '../components/CommunityReviews';
import GoogleReviews from '../components/GoogleReviews';
import StarRating from '../components/StarRating';
import PlaceDistance from '../components/PlaceDistance';

import {
  getContactUrl,
  openExternalLink,
  openPlaceInMaps,
  sharePlace,
} from '../../../shared/utils/placeActions';

const displayLines = (value) => {
  if (typeof value === 'string') return value.trim() ? [value.trim()] : [];
  if (Array.isArray(value)) return value.flatMap(displayLines);
  if (value && typeof value === 'object') return Object.entries(value)
    .filter(([, item]) => item !== null && item !== undefined && String(item).trim())
    .map(([label, item]) => `${label}: ${item}`);
  return [];
};

export default function PlaceDetailsScreen({ navigation, route }) {
  const { theme, reviewSummaries, selectedCity, savedPlacesByCity, setLikedPlaces, favoriteStorage, userLocation } = useContext(AppContext);
  const canLike = !favoriteStorage?.blocked;
  const { placeId } = route.params;
  const city = route.params?.city || selectedCity || 'Івано-Франківськ';
  const { place, isLoading, error, retry } = usePlace(city, placeId, 'uk');
  const [failedPhoto, setFailedPhoto] = useState(null);
  const { dayPlanKeys, openPlanPicker, planPicker } = usePlacePlans(navigation, city);
  const isInDayPlan = dayPlanKeys.has(getDayPlanStopKey(city, placeId));
  const liked = place ? (savedPlacesByCity?.[city] || []).includes(place.id) : false;
  const photo = place?.photos?.find(Boolean) || place?.image;
  const buttonStyle = (pressed, background, shadow = theme.border) => [
    styles.button, {
      backgroundColor: background, borderColor: theme.border,
      boxShadow: pressed ? '0px 0px 0px transparent' : `3px 3px 0px ${shadow}`,
      transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }]
    },
  ];
  const toggleLike = () => setLikedPlaces((current) => {
    const next = new Set(current);
    next.has(place.id) ? next.delete(place.id) : next.add(place.id);
    return next;
  }, city);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>

      <CityHeader city={city} navigation={navigation} />
      <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Повернутися назад" style={({ pressed }) => [styles.back, {
        backgroundColor: theme.text, borderColor: theme.border,
        boxShadow: pressed ? '0px 0px 0px transparent' : `3px 3px 0px ${theme.red}`,
        transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
      }]}>
        <Icon name="arrow-left" size={21} color={theme.card} />
        <Text style={[styles.backText, { color: theme.card, fontFamily: theme.fonts.heading }]}>Назад</Text>
      </Pressable>
      {isLoading ? <LoadingState message="Завантаження місця…" theme={theme} /> :
        error ? <ErrorState message="Не вдалося завантажити місце. Перевірте інтернет-з’єднання." onRetry={retry} theme={theme} /> :
          !place ? <EmptyState message="Це місце більше недоступне." theme={theme} /> :
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
                <View style={styles.photoArea}>
                  {photo && failedPhoto !== photo ? <Image source={{ uri: photo }} style={styles.photo} onError={() => setFailedPhoto(photo)} /> :
                    <View style={[styles.photo, styles.placeholder, { backgroundColor: theme.card, borderColor: theme.border }]}>
                      <Icon name="image-outline" size={40} color={theme.text2} />
                      <Text style={[styles.body, { color: theme.text2, fontFamily: theme.fonts.body }]}>Фото поки немає</Text>
                    </View>}
                  <Pressable
                    disabled={!canLike}
                    onPress={toggleLike}
                    accessibilityRole="button"
                    accessibilityLabel={liked ? 'Прибрати з обраного' : 'Зберегти в обране'}
                    accessibilityState={{ selected: liked, disabled: !canLike }}
                    style={[styles.favorite, !canLike && styles.disabled]}
                  >
                    {({ pressed }) => <FavoriteIcon selected={liked} pressed={pressed} theme={theme} />}
                  </Pressable>
                </View>
                <View style={styles.cardContent}>
                  {place.imageCredit && place.imageSource?.startsWith('https://') && photo && failedPhoto !== photo ? (
                    <Text accessibilityRole="link" onPress={() => openExternalLink(place.imageSource)}
                      style={[styles.credit, { color: theme.text2, fontFamily: theme.fonts.body }]}>
                      Фото · {place.imageCredit}
                    </Text>
                  ) : null}
                  <View style={styles.heading}>
                    <StarRating rating={(reviewSummaries?.[city]?.[place.id] ?? place.community)?.rating ?? place.rating} theme={theme} />
                    <Text style={[styles.title, { color: theme.text, fontFamily: theme.fonts.heading }]}>{place.name || 'Місце без назви'}</Text>
                  </View>
                  {place.summary && place.summary !== place.description ? (
                    <Text style={[styles.intro, { color: theme.text, fontFamily: theme.fonts.body }]}>{place.summary}</Text>
                  ) : null}
                  {place.description ? <Text style={[styles.body, { color: theme.text2, fontFamily: theme.fonts.body }]}>{place.description}</Text> : null}
                  {place.address ? <View style={styles.address}>
                    <Icon name="map-marker-outline" size={19} color={theme.red} />
                    <Text style={[styles.addressText, { color: theme.text2, fontFamily: theme.fonts.body }]}>{place.address}</Text>
                  </View> : null}
                  <PlaceDistance place={place} userCoordinates={userLocation?.coordinates} theme={theme} />
                  <View style={styles.actions}>
                    <Pressable
                      disabled={!openPlanPicker}
                      onPress={() => openPlanPicker?.(place)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isInDayPlan, disabled: !openPlanPicker }}
                      style={({ pressed }) => [
                        buttonStyle(pressed, isInDayPlan ? theme.text : theme.red, isInDayPlan ? theme.red : theme.border),
                        !openPlanPicker && styles.disabled,
                      ]}
                    >
                      <Icon name={isInDayPlan ? 'check' : 'plus'} size={21} color={isInDayPlan ? theme.card : theme.onRed} />
                      <Text style={[styles.buttonText, { color: isInDayPlan ? theme.card : theme.onRed, fontFamily: theme.fonts.heading }]}>{isInDayPlan ? 'У плані' : 'До плану'}</Text>
                    </Pressable>
                    <Pressable onPress={() => openPlaceInMaps(place, city)} accessibilityRole="button" style={({ pressed }) => buttonStyle(pressed, theme.card)}>
                      <Icon name="map-marker-outline" size={20} color={theme.text} /><Text style={[styles.buttonText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Google Maps</Text>
                    </Pressable>
                    <Pressable onPress={() => sharePlace(place, city)} accessibilityRole="button" style={({ pressed }) => buttonStyle(pressed, theme.card)}>
                      <Icon name="share-variant-outline" size={20} color={theme.text} /><Text style={[styles.buttonText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Поділитися</Text>
                    </Pressable>
                  </View>
                  {[{ title: 'КОНТАКТИ', value: place.contacts, isContact: true }, { title: 'ГОДИНИ РОБОТИ', value: place.workingHours }].map((section) => {
                    const lines = displayLines(section.value);
                    return lines.length ? <View key={section.title} style={[styles.info, { borderColor: theme.border }]}>
                      <Text style={[styles.infoTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>{section.title}</Text>
                      {lines.map((line, index) => {
                        const url = section.isContact && getContactUrl(line);
                        return (
                          <Text
                            key={index}
                            style={[styles.body, { color: theme.text2, fontFamily: theme.fonts.body }, url && styles.link]}
                            accessibilityRole={url ? 'link' : undefined}
                            onPress={url ? () => openExternalLink(url) : undefined}
                          >
                            {line}
                          </Text>
                        );
                      })}
                    </View> : null;
                  })}
                  {(place.photos || []).filter((item) => item && item !== photo).map((item, index) => <Image key={index} source={{ uri: item }} style={styles.extraPhoto} />)}
                </View>
              </View>
              {place.community && <CommunityReviews key={`reviews:${city}:${place.id}`} city={city} id={place.id} theme={theme} />}
              <GoogleReviews key={`${city}:${place.id}`} city={city} place={place} theme={theme} />
            </ScrollView>}
      {planPicker}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  disabled: { opacity: 0.45 },
  container: { flex: 1, minHeight: 0 },
  scroll: { flex: 1, minHeight: 0 },
  back: { marginHorizontal: 20, marginBottom: 16, minHeight: 44, paddingHorizontal: 12, borderWidth: 2, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8 },
  backText: { fontSize: 17 },
  content: { paddingHorizontal: 20, paddingRight: 24, paddingBottom: 40 },
  card: { borderWidth: 2 },
  cardContent: { padding: 12, gap: 12 },
  photoArea: { position: 'relative', marginTop: 8, marginHorizontal: 8 },
  photo: { width: '100%', aspectRatio: 1.6 },
  placeholder: { borderWidth: 2, alignItems: 'center', justifyContent: 'center', gap: 8 },
  favorite: { position: 'absolute', top: 8, right: 8, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  heading: { flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'flex-start', gap: 8 },
  title: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 180, fontSize: 24, lineHeight: 28 },
  intro: { fontSize: 17, lineHeight: 24 },
  body: { fontSize: 15, lineHeight: 22 },
  address: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  addressText: { flex: 1, fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingRight: 3, paddingBottom: 3 },
  button: { flex: 1, minWidth: 132, minHeight: 48, borderWidth: 2, paddingHorizontal: 6, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  buttonText: { fontSize: 16, flexShrink: 1, textAlign: 'center' },
  link: { textDecorationLine: 'underline', paddingVertical: 6 },
  info: { borderTopWidth: 2, paddingTop: 12, gap: 6 },
  infoTitle: { fontSize: 20 },
  extraPhoto: { width: '100%', aspectRatio: 1.6 },
  credit: { fontSize: 13, lineHeight: 18, textDecorationLine: 'underline' },
});
