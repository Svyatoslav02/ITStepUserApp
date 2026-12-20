import React, { useContext } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';

import CityHeader from '../../cities/components/CityHeader';

import PlaceGallery from '../components/PlaceGallery';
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
import Toast from '../../../shared/components/Toast';
import useToast from '../../../shared/components/useToast';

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
  const { notice, show, dismiss } = useToast();
  const canLike = !favoriteStorage?.blocked;
  const { placeId } = route.params;
  const city = route.params?.city || selectedCity || 'Івано-Франківськ';
  const { place, isLoading, error, retry } = usePlace(city, placeId);
  const { dayPlanKeys, openPlanPicker, planPicker } = usePlacePlans(navigation, city);
  const isInDayPlan = dayPlanKeys.has(getDayPlanStopKey(city, placeId));
  const liked = place ? (savedPlacesByCity?.[city] || []).includes(place.id) : false;
  const infoSections = [
    { title: 'КОНТАКТИ', lines: displayLines(place?.contacts), isContact: true },
    { title: 'ГОДИНИ РОБОТИ', lines: displayLines(place?.workingHours) },
  ].filter(section => section.lines.length);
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
      <StatusBar barStyle="dark-content" backgroundColor={theme.bg} />
      <CityHeader city={city} navigation={navigation} />
      <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Повернутися назад" style={({ pressed }) => [styles.back, {
        backgroundColor: theme.text, borderColor: theme.border,
        boxShadow: pressed ? '0px 0px 0px transparent' : `3px 3px 0px ${theme.red}`,
        transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
      }]}>
        <Icon name="arrow-left" size={21} color={theme.card} />
        <Text style={[styles.backText, { color: theme.card, fontFamily: theme.fonts.heading }]}>Назад</Text>
      </Pressable>
      <View style={styles.screenBody}>
      {isLoading ? <LoadingState message="Завантаження місця…" theme={theme} /> :
        error ? <ErrorState message="Не вдалося завантажити місце. Перевірте інтернет-з’єднання." onRetry={retry} theme={theme} /> :
          !place ? <EmptyState message="Це місце більше недоступне." theme={theme} /> :
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
                <PlaceGallery key={`${city}:${place.id}`} place={place} theme={theme} onLinkError={show}>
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
                </PlaceGallery>
                <View style={styles.cardContent}>
                  <View style={styles.heading}>
                    <StarRating rating={(reviewSummaries?.[city]?.[place.id] ?? place.community)?.rating ?? place.rating} theme={theme} />
                    <Text style={[styles.title, { color: theme.text, fontFamily: theme.fonts.heading }]}>{place.name || 'Місце без назви'}</Text>
                  </View>
                  {place.summary && place.summary !== place.description ? (
                    <Text style={[styles.body, { color: theme.text2, fontFamily: theme.fonts.body }]}>{place.summary}</Text>
                  ) : null}
                  {place.description ? <Text style={[styles.body, { color: theme.text2, fontFamily: theme.fonts.body }]}>{place.description}</Text> : null}
                  {place.address ? <View style={styles.address}>
                    <Icon name="map-marker-outline" size={18} color={theme.red} />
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
                      <Icon name={isInDayPlan ? 'check' : 'plus'} size={21} color="#FFFFFF" />
                      <Text style={[styles.buttonText, { color: '#FFFFFF', fontFamily: theme.fonts.heading }]}>{isInDayPlan ? 'У плані' : 'До плану'}</Text>
                    </Pressable>
                    <Pressable onPress={() => openPlaceInMaps(place, city, show)} accessibilityRole="button" accessibilityLabel="Відкрити в Google Maps" style={({ pressed }) => buttonStyle(pressed, theme.card)}>
                      <Icon name="map-marker-outline" size={20} color={theme.text} /><Text style={[styles.buttonText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Google Maps</Text>
                    </Pressable>
                    <Pressable onPress={() => sharePlace(place, city, show)} accessibilityRole="button" accessibilityLabel="Поділитися" style={({ pressed }) => buttonStyle(pressed, theme.card)}>
                      <Icon name="share-variant-outline" size={20} color={theme.text} /><Text style={[styles.buttonText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Поділитися</Text>
                    </Pressable>
                  </View>
                  {infoSections.length > 0 && <View style={[styles.info, { borderColor: theme.border }]}>
                    {infoSections.map((section) => <View key={section.title} style={styles.infoSection}>
                      <Text style={[styles.infoTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>{section.title}</Text>
                      {section.lines.map((line, index) => {
                        const url = section.isContact && getContactUrl(line);
                        return (
                          <Text
                            key={index}
                            style={[styles.body, { color: url ? theme.link : theme.text2, fontFamily: theme.fonts.body }]}
                            accessibilityRole={url ? 'link' : undefined}
                            onPress={url ? () => openExternalLink(url, show) : undefined}
                          >
                            {line}
                          </Text>
                        );
                      })}
                    </View>)}
                  </View>}
                </View>
              </View>
              {place.community && <CommunityReviews key={`reviews:${city}:${place.id}`} city={city} id={place.id} theme={theme} onError={show} clearError={dismiss} />}
              <GoogleReviews key={`${city}:${place.id}`} city={city} place={place} theme={theme} onError={show} />
            </ScrollView>}
      <Toast notice={notice} onDismiss={dismiss} theme={theme} />
      </View>
      {planPicker}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  disabled: { opacity: 0.45 },
  container: { flex: 1, minHeight: 0 },
  screenBody: { flex: 1, minHeight: 0 },
  scroll: { flex: 1, minHeight: 0 },
  back: { marginHorizontal: 20, marginBottom: 16, minHeight: 44, paddingHorizontal: 12, borderWidth: 2, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8 },
  backText: { fontSize: 17 },
  content: { paddingHorizontal: 20, paddingRight: 24, paddingBottom: 40 },
  card: { borderWidth: 2 },
  cardContent: { padding: 12, gap: 12 },
  favorite: { position: 'absolute', top: 4, right: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  heading: { flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'flex-start', gap: 8 },
  title: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 180, fontSize: 24, lineHeight: 28 },
  body: { fontSize: 15, lineHeight: 22 },
  address: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  addressText: { flex: 1, fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingRight: 3, paddingBottom: 3 },
  button: { flex: 1, minWidth: 140, minHeight: 48, borderWidth: 2, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  buttonText: { fontSize: 18, flexShrink: 1, textAlign: 'center' },
  info: { borderTopWidth: 1, paddingTop: 10, gap: 10 },
  infoSection: { gap: 3 },
  infoTitle: { fontSize: 19, lineHeight: 22 },
});
