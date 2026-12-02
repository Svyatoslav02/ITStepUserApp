import React, { useContext, useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Animated,
} from 'react-native';
import { MaterialCommunityIcons, Feather as Icon } from '@expo/vector-icons';
import AppContext from '../AppContext';
import useCityData from '../services/useCityData';
import { openPlaceInMaps, sharePlace } from '../utils/placeActions';
import { EmptyState, ErrorState, LoadingState } from './components/StateViews';
import PlanPickerModal from './components/PlanPickerModal';

const Saved = ({ navigation, route }) => {
  const {
    likedPlaces,
    setLikedPlaces,
    isDarkMode,
    selectedCity,
    theme,
    savedPlacesError,
    isRetryingSavedPlaces,
    retrySavedPlaces,

    dayPlans = [],
    addDayPlanStopToPlan,
  } = useContext(AppContext);
  const city = route.params?.city || selectedCity || 'Івано-Франківськ';
  const { data, categories, isLoading, error, retry } = useCityData(city, 'uk');
  const placesData = data?.places || [];
  const [placesFilter, setPlacesFilter] = useState('food');
  const scrollViewRef = useRef(null);
  const [isPlanPickerVisible, setIsPlanPickerVisible] = useState(false);
  const [selectedPlaceForPlan, setSelectedPlaceForPlan] = useState(null);

  const t = {
    favorites: 'Обрані місця',
    noFavorites: 'Немає обраних місць',
    back: 'Назад',
    rating: 'Рейтинг',
    address: 'Адреса',
    places: 'Місця',
    noPlaces: 'У цьому місті поки немає місць.',
    food: 'Їжа',
    culture: 'Культура',
    nature: 'Природа',
    shopping: 'Шопінг',
    entertainment: 'Розваги',
    sport: 'Спорт',
    changeCity: 'Змінити місто',
  };

  const toggleLike = (id) => {
    setLikedPlaces((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const openPlanPicker = (place) => {
    setSelectedPlaceForPlan(place);
    setIsPlanPickerVisible(true);
  };

  const closePlanPicker = () => {
    setIsPlanPickerVisible(false);
    setSelectedPlaceForPlan(null);
  };

  const filteredFavorites = useMemo(
    () =>
      placesData
        ? placesData.filter((place) => likedPlaces.has(place.id) && place.category === placesFilter)
        : [],
    [placesData, likedPlaces, placesFilter]
  );

  const animations = useMemo(
    () =>
      filteredFavorites.map(() => ({
        fadeAnim: new Animated.Value(0),
        slideAnim: new Animated.Value(20),
      })),
    [filteredFavorites.length]
  );

  useEffect(() => {
    const animationArray = animations.map((anim, index) =>
      Animated.parallel([
        Animated.timing(anim.fadeAnim, {
          toValue: 1,
          duration: 300,
          delay: index * 50,
          useNativeDriver: true,
        }),
        Animated.timing(anim.slideAnim, {
          toValue: 0,
          duration: 300,
          delay: index * 50,
          useNativeDriver: true,
        }),
      ])
    );
    Animated.stagger(50, animationArray).start();
  }, [animations]);

  if (savedPlacesError || isRetryingSavedPlaces || isLoading || error || !data || placesData.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <View style={[styles.header, { backgroundColor: theme.bannerBackground }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton}>
            <MaterialCommunityIcons name="chevron-left" size={28} color={theme.bannerText} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.bannerText }]}>{t.favorites}</Text>
          <TouchableOpacity onPress={() => navigation.navigate('CitySelect')} style={styles.changeCityButton} accessibilityRole="button">
            <Text style={[styles.changeCityText, { color: theme.bannerText }]}>{t.changeCity}</Text>
          </TouchableOpacity>
        </View>
        {isRetryingSavedPlaces ? <LoadingState message="Завантаження обраних місць…" theme={theme} /> : null}
        {!isRetryingSavedPlaces && savedPlacesError ? (
          <ErrorState
            message="Не вдалося прочитати збережені місця з пристрою. Спробуйте ще раз."
            onRetry={retrySavedPlaces}
            theme={theme}
          />
        ) : null}
        {!isRetryingSavedPlaces && !savedPlacesError && isLoading ? (
          <LoadingState message="Завантаження даних міста…" theme={theme} />
        ) : null}
        {!isRetryingSavedPlaces && !savedPlacesError && !isLoading && (error || !data) ? (
          <ErrorState
            message="Не вдалося завантажити обрані місця. Перевірте інтернет-з’єднання."
            onRetry={retry}
            theme={theme}
          />
        ) : null}
        {!isRetryingSavedPlaces && !savedPlacesError && !isLoading && !error && data && placesData.length === 0 ? (
          <EmptyState message={t.noPlaces} theme={theme} framed={false} />
        ) : null}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <View style={[styles.header, { backgroundColor: theme.bannerBackground }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={theme.bannerText} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.bannerText }]}>{t.favorites}</Text>
        <TouchableOpacity onPress={() => navigation.navigate('CitySelect')} style={styles.changeCityButton} accessibilityRole="button">
          <Text style={[styles.changeCityText, { color: theme.bannerText }]}>{t.changeCity}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.section}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
      >
        {/* Кнопка "Переглянути карту" */}
        <View style={styles.mapButtonContainer}>
          <TouchableOpacity onPress={() => openPlaceInMaps({ name: city }, city)} style={[styles.mapButton, { backgroundColor: theme.accent }]} accessibilityRole="button">
            <Text style={styles.mapButtonText}>Відкрити місто в Google Maps</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Text style={[styles.title, { color: theme.text }]}>{t.places}</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters}>
            {categories.map((f) => (
              <TouchableOpacity
                key={f.id}
                onPress={() => setPlacesFilter(f.id)}
                style={[
                  styles.filter,
                  placesFilter === f.id
                    ? { backgroundColor: theme.accent }
                    : { backgroundColor: theme.card, borderColor: theme.text2, borderWidth: 1 },
                ]}
              >
                <MaterialCommunityIcons
                  name={f.icon}
                  size={20}
                  color={placesFilter === f.id ? (isDarkMode ? '#000000' : '#ffffff') : theme.text}
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {filteredFavorites.length === 0 ? (
          <EmptyState message={t.noFavorites} theme={theme} framed={false} />
        ) : (
          filteredFavorites.map((item, index) => (
            <Animated.View
              key={item.id}
              style={{
                opacity: animations[index]?.fadeAnim,
                transform: [{ translateY: animations[index]?.slideAnim }],
              }}
            >
              <View style={[styles.card, { backgroundColor: theme.card }]}>
                <View style={styles.imageContainer}>
                  {item.photos?.[0] ? <Image source={{ uri: item.photos[0] }} style={styles.image} /> : null}
                  <TouchableOpacity onPress={() => sharePlace(item, city)} style={styles.shareLeft} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={`Поділитися місцем: ${item.name || 'Місце без назви'}`}>
                    <MaterialCommunityIcons name="share-variant" size={26} color="#fbbf24" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => toggleLike(item.id)} style={styles.like} activeOpacity={0.7}>
                    <MaterialCommunityIcons
                      name={likedPlaces.has(item.id) ? 'heart' : 'heart-outline'}
                      size={26}
                      color={likedPlaces.has(item.id) ? '#ef4444' : theme.inactiveHeart}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openPlaceInMaps(item, city)} style={styles.distanceBlock} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={`Відкрити ${item.name || 'місце'} у Google Maps`}>
                    <View style={styles.distanceContent}>
                      <Icon name="navigation" size={18} color="#fbbf24" />
                      <Text style={styles.distanceText}>Google Maps</Text>
                    </View>
                  </TouchableOpacity>
                </View>
                <View style={styles.content}>
                  <TouchableOpacity onPress={() => navigation.navigate('PlaceDetails', { placeId: item.id, city })} activeOpacity={0.7}>
                    <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={1} ellipsizeMode="tail">
                      {item.name || 'Місце без назви'}
                    </Text>
                  </TouchableOpacity>
                  {item.description && (
                    <Text style={[styles.desc, { color: theme.text2 }]}>{item.description}</Text>
                  )}
                  {(item.address || Number.isFinite(item.rating) || Number.isFinite(item.reviewCount)) ? (
                    <View style={styles.row}>
                      {item.address ? (
                        <>
                          <Icon name="map-pin" size={18} color={theme.text2} style={styles.icon} />
                          <Text style={[styles.detail, { color: theme.text2, flex: 1 }]} numberOfLines={1} ellipsizeMode="tail">
                            {item.address}
                          </Text>
                        </>
                      ) : null}
                      {Number.isFinite(item.rating) ? (
                        <View style={styles.rating}>
                          <Icon name="star" size={18} color="#fbbf24" style={styles.icon} />
                          <Text style={[styles.detail, { color: theme.text2 }]}>{item.rating.toFixed(1)}</Text>
                        </View>
                      ) : null}
                      {Number.isFinite(item.reviewCount) ? (
                        <Text style={[styles.detail, { color: theme.text2 }]}>{item.reviewCount} відгуків</Text>
                      ) : null}
                    </View>
                  ) : null}

                  <TouchableOpacity
                    onPress={() => openPlanPicker(item)}
                    style={[
                      styles.addToPlanButton,
                      { backgroundColor: theme.accent },
                    ]}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityLabel={`Додати ${item.name || 'місце'} до плану`}
                  >
                    <MaterialCommunityIcons
                      name="calendar-plus"
                      size={19}
                      color={theme.favBtnText}
                    />

                    <Text
                      style={[
                        styles.addToPlanButtonText,
                        { color: theme.favBtnText },
                      ]}
                    >
                      Додати до плану
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Animated.View>
          ))
        )}
      </ScrollView>

      <PlanPickerModal
        visible={isPlanPickerVisible}
        plans={dayPlans}
        city={city}
        place={selectedPlaceForPlan}
        theme={theme}
        onClose={closePlanPicker}
        onSelect={(planId) =>
          addDayPlanStopToPlan(
            planId,
            city,
            selectedPlaceForPlan
          )
        }
        onCreatePlan={() => {
          closePlanPicker();
          navigation.navigate('DayPlans');
        }}
      />

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    margin: 12,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  headerTitle: { fontSize: 22, fontWeight: '700', letterSpacing: 0.5, marginLeft: 8 },
  changeCityButton: { marginLeft: 'auto', paddingVertical: 6, paddingHorizontal: 8 },
  changeCityText: { fontSize: 13, fontWeight: '700' },
  iconButton: { padding: 8, alignItems: 'center', justifyContent: 'center' },
  section: { flexGrow: 1, paddingBottom: 48 },
  card: {
    padding: 18,
    borderRadius: 14,
    marginHorizontal: 18,
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 8,
  },
  mapButtonContainer: {
    paddingHorizontal: 18,
    marginTop: 10,
  },
  mapButton: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapButtonText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 14 },
  filters: { flexDirection: 'row' },
  filter: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginHorizontal: 6,
  },
  imageContainer: { position: 'relative' },
  image: {
    width: '100%',
    height: 220,
    borderRadius: 14,
    marginBottom: 14,
  },
  shareLeft: { position: 'absolute', top: 10, left: 8 },
  like: { position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center' },
  content: { paddingHorizontal: 6 },
  itemTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  desc: { fontSize: 15, fontWeight: '500', marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  detail: { fontSize: 15, fontWeight: '500' },
  rating: { flexDirection: 'row', alignItems: 'center', marginLeft: 14 },
  icon: { marginRight: 6 },
  distanceBlock: {
    position: 'absolute',
    bottom: 25,
    right: 10,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#1f1f1f',
  },
  distanceContent: { flexDirection: 'row', alignItems: 'center' },
  distanceText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '600',
    color: '#fbbf24',
  },
  addToPlanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginTop: 14,
  },

  addToPlanButtonText: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
});

export default Saved;
