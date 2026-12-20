import React, { useContext, useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';

import CityHeader from '../../cities/components/CityHeader';
import PageIntro from '../../../shared/components/PageIntro';
import Toast from '../../../shared/components/Toast';
import useToast from '../../../shared/components/useToast';

import placeTypography from '../../places/utils/placeTypography';
import StarRating from '../../places/components/StarRating';
import useStopReorder, { STOP_GAP } from '../hooks/useStopReorder';
import ReorderableStop, { StopHandle } from '../components/ReorderableStop';

import {
  openPlaceInMaps,
} from '../../../shared/utils/placeActions';

import {
  calculateDistanceMeters,
  formatDistance,
} from '../../../shared/utils/dayPlanDistance';

import {
  getPlace,
} from '../../cities/services/cityService';

import {
  getCoordinates,
  getDayPlanStopKey,
  MIN_VISIT_MINUTES,
  MAX_VISIT_MINUTES,
} from '../utils/dayPlanUtils';

const raised = (theme, pressed, background, shadow = theme.border) => ({
  backgroundColor: background,
  borderColor: theme.border,
  boxShadow: pressed ? '0px 0px 0px transparent' : `3px 3px 0px ${shadow}`,
  transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
});

function PlanButton({ theme, icon, label, onPress, disabled, primary, compact, accent, destructive }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [styles.button, compact && styles.iconButton, raised(theme, pressed, accent ? theme.red : primary || destructive ? theme.text : theme.card, primary || destructive ? theme.red : theme.border), disabled && styles.disabled]}>
      <Icon name={icon} size={compact ? 19 : 20} color={primary || accent || destructive ? '#FFFFFF' : theme.text} />
      {!compact ? <Text style={[styles.buttonText, { color: primary || accent ? '#FFFFFF' : theme.text, fontFamily: theme.fonts.heading }]}>{label}</Text> : null}
    </Pressable>
  );
}

function DayPlanStop({ stop, index, totalStops, nextStop, theme, moveStop, removeStop, updateVisitMinutes, order, onError }) {
  const [draft, setDraft] = useState(String(stop.visitMinutes));
  const [photoFailed, setPhotoFailed] = useState(false);
  const [timeFocused, setTimeFocused] = useState(false);
  const timeInput = useRef(null);
  const distance = nextStop ? calculateDistanceMeters(stop.coordinates, nextStop.coordinates) : null;
  useEffect(() => { setDraft(String(stop.visitMinutes)); }, [stop.visitMinutes]);
  useEffect(() => { setPhotoFailed(false); }, [stop.photo]);

  const saveTime = () => {
    const minutes = Number.parseInt(draft, 10);
    if (!Number.isFinite(minutes)) { setDraft(String(stop.visitMinutes)); return; }
    const value = Math.min(MAX_VISIT_MINUTES, Math.max(MIN_VISIT_MINUTES, minutes));
    setDraft(String(value));
    if (value !== stop.visitMinutes) updateVisitMinutes(stop.city, stop.placeId, value);
  };
  const active = order.selected === index;
  const openMap = () => {
    order.cancel();
    openPlaceInMaps(stop, stop.city, onError);
  };

  return (
    <ReorderableStop index={index} order={order}>
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: active ? theme.red : theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
        <StopHandle index={index} order={order} name={stop.name} style={styles.handle}>
          {stop.photo && !photoFailed ? <Image source={{ uri: stop.photo }} style={styles.photo} onError={() => setPhotoFailed(true)} /> : null}
          <View style={styles.placeInfo}>
            <View style={styles.cardHeading}>
              <StarRating rating={stop.rating} theme={theme} />
              <Text style={[styles.placeName, placeTypography.title, { color: theme.text, fontFamily: theme.fonts.heading }]}>{stop.name}</Text>
            </View>
            {stop.description ? <Text style={[placeTypography.description, { color: theme.text2, fontFamily: theme.fonts.body }]}>{stop.description}</Text> : null}
            {stop.address ? <View style={styles.addressRow}><Icon name="map-marker-outline" size={18} color={theme.text2} /><Text style={[styles.address, placeTypography.address, { color: theme.text2, fontFamily: theme.fonts.body }]}>{stop.address}</Text></View> : null}
          </View>
        </StopHandle>
        <View style={styles.placeInfo}>
          <View style={styles.timeRow}>
            <View style={styles.timeLabel}><Icon name="clock-outline" size={20} color={theme.red} />
              <Text style={[styles.label, { color: theme.text, fontFamily: theme.fonts.heading }]}>Час на місці</Text></View>
            <View accessible={false} style={[styles.timeDivider, { backgroundColor: theme.text2 }]} />
            <Pressable hitSlop={2} onPress={() => timeInput.current?.focus()} accessibilityRole="button" accessibilityLabel={`Змінити час відвідування: ${stop.name}`} style={[styles.timeControl, { borderColor: timeFocused ? theme.red : theme.border, backgroundColor: theme.bg }]}>
              <Icon name="pencil-outline" size={18} color={theme.text2} />
              <TextInput ref={timeInput} accessibilityLabel={`Час відвідування: ${stop.name}, хвилин`} keyboardType="number-pad" maxLength={3}
                onFocus={() => { order.cancel(); setTimeFocused(true); }} onBlur={() => { setTimeFocused(false); saveTime(); }} onChangeText={(value) => setDraft(value.replace(/\D/g, ''))} onSubmitEditing={saveTime}
                returnKeyType="done" selectTextOnFocus value={draft}
                style={[styles.timeInput, { color: theme.text, fontFamily: theme.fonts.body }]} />
              <Text style={[styles.minutes, { color: theme.text2, fontFamily: theme.fonts.body }]}>хв</Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.actions}>
          <PlanButton theme={theme} compact icon="arrow-up" label="Перемістити зупинку вгору" disabled={index === 0} onPress={() => moveStop(stop.city, stop.placeId, -1)} />
          <PlanButton theme={theme} compact icon="arrow-down" label="Перемістити зупинку вниз" disabled={index === totalStops - 1} onPress={() => moveStop(stop.city, stop.placeId, 1)} />
          <PlanButton theme={theme} accent icon="map-marker-outline" label="Google Maps" onPress={openMap} />
          <PlanButton theme={theme} compact destructive icon="trash-can-outline" label={`Видалити ${stop.name} з плану`} onPress={() => removeStop(stop.city, stop.placeId)} />
        </View>
      </View>
      {nextStop ? <View style={[styles.connection, order.preview && { opacity: 0 }]}>
        <Icon name="map-marker-distance" size={20} color={theme.red} />
        <Text style={[styles.connectionText, { color: theme.text2, fontFamily: theme.fonts.body }]}>
          {distance === null
            ? 'Відстань до наступної зупинки невідома'
            : `До наступної зупинки: ≈ ${formatDistance(distance)} по прямій`}
        </Text>
      </View> : null}
    </ReorderableStop>
  );
}

export default function DayPlanDetailsScreen({ navigation, route }) {
  const { width } = useWindowDimensions();
  const silhouetteWidth = Math.min(240, (width - 40) * 0.58) * 0.7;
  const { dayPlans, moveDayPlanStopInPlan, removeDayPlanStopFromPlan, updateDayPlanVisitMinutesInPlan, theme, selectedCity } = useContext(AppContext);
  const { notice, show, dismiss } = useToast();
  const plan = dayPlans.find((item) => item.id === route.params?.planId);
  const dayPlan = plan?.stops || [];
  const moveDayPlanStop = (city, id, offset) => moveDayPlanStopInPlan(plan.id, city, id, offset);
  const order = useStopReorder(dayPlan, moveDayPlanStop, plan?.id);
  useEffect(() => navigation.addListener?.('blur', order.cancel), [navigation, order.cancel]);
  const removeDayPlanStop = (city, id) => removeDayPlanStopFromPlan(plan.id, city, id);
  const updateDayPlanVisitMinutes = (city, id, minutes) => updateDayPlanVisitMinutesInPlan(plan.id, city, id, minutes);
  const [placeDetails, setPlaceDetails] = useState({});
  const stopKeys = JSON.stringify(dayPlan.map((stop) => [stop.city, stop.placeId]).sort());
  useEffect(() => {
    let active = true;
    const stops = JSON.parse(stopKeys);
    Promise.all(stops.map(async ([city, id]) => {
      try { return [getDayPlanStopKey(city, id), await getPlace(city, id)]; }
      catch { return [getDayPlanStopKey(city, id), null]; }
    })).then((entries) => { if (active) setPlaceDetails(Object.fromEntries(entries)); });
    return () => { active = false; };
  }, [stopKeys]);
  const displayStops = dayPlan.map((stop) => {
    const details = placeDetails[getDayPlanStopKey(stop.city, stop.placeId)];
    return {
      ...stop,
      coordinates: stop.coordinates ?? getCoordinates(details),
      photo: stop.photo || details?.photos?.find(Boolean),
      description: details?.summary || details?.description,
      rating: details?.rating,
    };
  });
  const totalMinutes = dayPlan.reduce((sum, stop) => sum + stop.visitMinutes, 0);
  const duration = [Math.floor(totalMinutes / 60) ? `${Math.floor(totalMinutes / 60)} год` : '', totalMinutes % 60 ? `${totalMinutes % 60} хв` : ''].filter(Boolean).join(' ');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.bg} />
      <CityHeader city={selectedCity} navigation={navigation} />
      <View style={styles.body}>
      <ScrollView {...order.scrollProps} style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <PlanButton theme={theme} icon="arrow-left" label="Мої плани" primary onPress={() => navigation.goBack()} />
        <View style={styles.intro}>
          {dayPlan.length > 0 && selectedCity === 'Івано-Франківськ' ? <Image source={require('../../../../assets/ivano-frankivsk-silhouette.png')} style={[styles.citySilhouette, { width: silhouetteWidth, height: silhouetteWidth * 989 / 1590 }]} resizeMode="contain" aria-hidden /> : null}
          <PageIntro title={plan?.title || "ПЛАН НЕДОСТУПНИЙ"} description={plan?.date ? `Дата подорожі: ${plan.date.split("-").reverse().join(".")}` : "Зберіть місця, які хочете відвідати, у зручному порядку."} theme={theme} />
        </View>
        {dayPlan.length ? <>
          <View style={[styles.summary, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
            <View style={styles.summaryItem}><Icon name="map-marker-outline" size={26} color={theme.red} /><View style={styles.summaryContent}><Text style={[styles.summaryLabel, { color: theme.text2, fontFamily: theme.fonts.body }]}>Зупинок</Text><Text style={[styles.summaryValue, { color: theme.text, fontFamily: theme.fonts.heading }]}>{dayPlan.length}</Text></View></View>
            <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
            <View style={styles.summaryItem}><Icon name="clock-outline" size={26} color={theme.red} /><View style={styles.summaryContent}><Text style={[styles.summaryLabel, { color: theme.text2, fontFamily: theme.fonts.body }]}>Час на місцях</Text><Text style={[styles.summaryValue, { color: theme.text, fontFamily: theme.fonts.heading }]}>{duration}</Text></View></View>
          </View>
          <View style={styles.route}>
            <Text style={[styles.sectionTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>ВАШ МАРШРУТ</Text>
            <View style={styles.list}>
              {displayStops.map((stop, index) => (
                <DayPlanStop
                  key={getDayPlanStopKey(stop.city, stop.placeId)}
                  stop={stop}
                  order={order}
                  index={index}
                  totalStops={displayStops.length}
                  nextStop={displayStops[index + 1]}
                  theme={theme}
                  moveStop={moveDayPlanStop}
                  removeStop={removeDayPlanStop}
                  updateVisitMinutes={updateDayPlanVisitMinutes}
                  onError={show}
                />
              ))}
            </View>
          </View>
          <PlanButton theme={theme} icon="plus" label="Додати місця" onPress={() => navigation.popTo('Main', { screen: 'Places' })} />
        </> : <View style={[styles.empty, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
          <Icon name="calendar-outline" size={36} color={theme.red} />
          <Text style={[styles.emptyTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>{plan ? 'СПЛАНУЙТЕ СВІЙ ДЕНЬ' : 'ЦЕЙ ПЛАН НЕ ЗНАЙДЕНО'}</Text>
          <Text style={[styles.emptyText, { color: theme.text2, fontFamily: theme.fonts.body }]}>{plan ? 'Додайте місця, які хочете відвідати. Тут можна змінити їхній порядок і час на кожній зупинці.' : 'Поверніться до списку та оберіть інший план.'}</Text>
          <PlanButton theme={theme} icon="plus" label="Знайти місця" primary onPress={() => navigation.popTo('Main', { screen: 'Places' })} />
        </View>}
      </ScrollView>
      <Toast notice={notice} onDismiss={dismiss} theme={theme} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, minHeight: 0 },
  container: { flex: 1, minHeight: 0 },
  scroll: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: 20, paddingRight: 24, paddingBottom: 40, gap: 24 },
  intro: { position: 'relative' },
  citySilhouette: { pointerEvents: 'none', position: 'absolute', right: 0, bottom: -20, opacity: 0.38 },
  summary: { borderWidth: 2, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 14 },
  summaryItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryContent: { flex: 1, minWidth: 0 },
  summaryDivider: { width: 1, height: 34, opacity: 0.2 },
  summaryLabel: { fontSize: 14, lineHeight: 19 },
  summaryValue: { fontSize: 23, lineHeight: 27 },
  sectionTitle: { fontSize: 24, lineHeight: 28 },
  route: { gap: 16 },
  list: { gap: STOP_GAP },
  card: { borderWidth: 2, padding: 8, gap: 12 },
  handle: { gap: 12 },
  photo: { width: '100%', aspectRatio: 1.95 },
  placeInfo: { minWidth: 0, gap: 6, paddingHorizontal: 4 },
  cardHeading: { flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'flex-start', gap: 8 },
  placeName: { flex: 1, minWidth: 140 },
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  address: { flex: 1 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  timeLabel: { flexShrink: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeDivider: { flex: 1, minWidth: 8, height: 1, opacity: 0.3 },
  label: { flexShrink: 1, fontSize: 16 },
  timeControl: { borderWidth: 2, minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6 },
  timeInput: { width: 36, minHeight: 36, paddingHorizontal: 2, paddingVertical: 4, textAlign: 'center', fontSize: 15, ...Platform.select({ web: { outlineStyle: 'none', borderRadius: 0 } }) },
  minutes: { fontSize: 13 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 4, paddingRight: 7, paddingBottom: 3 },
  button: { minHeight: 44, flex: 1, minWidth: 130, paddingHorizontal: 10, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  iconButton: { flex: 0, width: 44, minWidth: 44, paddingHorizontal: 0 },
  buttonText: { fontSize: 19 },
  disabled: { opacity: 0.4 },
  connection: { marginTop: 12, paddingHorizontal: 6, paddingBottom: 4, flexDirection: 'row', alignItems: 'center', gap: 8 },
  connectionText: { flex: 1, fontSize: 14, lineHeight: 20 },
  empty: { padding: 18, borderWidth: 2, gap: 14, alignItems: 'flex-start' },
  emptyTitle: { fontSize: 24, lineHeight: 28 },
  emptyText: { fontSize: 15, lineHeight: 22 },
});
