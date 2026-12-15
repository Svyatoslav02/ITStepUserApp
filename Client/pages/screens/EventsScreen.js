import React, { memo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';

const EventCard = memo(({ event, theme }) => (
  <View style={[s.card, { backgroundColor: theme.card }]}>
    {event.image && <Image source={{ uri: event.image }} style={s.image} />}
    <View style={s.content}>
      <Text style={[s.itemTitle, { color: theme.text }]} numberOfLines={1} ellipsizeMode="tail">
        {event.title || 'Подія без назви'}
      </Text>
      {event.description && <Text style={[s.desc, { color: theme.text2 }]}>{event.description}</Text>}
      {event.date ? <View style={s.row}>
        <Icon name="calendar" size={18} color={theme.text2} style={s.icon} />
        <Text style={[s.detail, { color: theme.text2, flex: 1 }]} numberOfLines={1} ellipsizeMode="tail">
          {event.date}
        </Text>
      </View> : null}
      {event.address ? <View style={s.row}>
        <Icon name="map-pin" size={18} color={theme.text2} style={s.icon} />
        <Text style={[s.detail, { color: theme.text2, flex: 1 }]} numberOfLines={1} ellipsizeMode="tail">
          {event.address}
        </Text>
      </View> : null}
    </View>
  </View>
));

const getEventTimestamp = (event) => {
  const timestamp = Date.parse(event?.startsAt || '');
  return Number.isFinite(timestamp) ? timestamp : null;
};

const EventsScreen = memo(({ events, theme, t, selectedFilter, onFilterChange }) => {
  const now = Date.now();
  const upcomingEvents = (Array.isArray(events) ? events : [])
    .filter((event) => event && typeof event === 'object')
    .filter((event) => {
      const timestamp = getEventTimestamp(event);
      return timestamp === null || timestamp >= now;
    })
    .sort((first, second) => {
      const firstDate = getEventTimestamp(first) ?? Number.MAX_SAFE_INTEGER;
      const secondDate = getEventTimestamp(second) ?? Number.MAX_SAFE_INTEGER;
      return firstDate - secondDate;
    });
  const filters = [...new Set(upcomingEvents.map((event) => event.type).filter(Boolean))];
  const filteredEvents = upcomingEvents.filter((event) => !selectedFilter || event.type === selectedFilter);

  return (
    <ScrollView contentContainerStyle={s.section} scrollEventThrottle={16}>
      <View style={[s.card, { backgroundColor: theme.card }]}>
        <Text style={[s.title, { color: theme.text }]}>{t.events}</Text>
        {filters.length > 0 ? <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={s.filters}
          contentContainerStyle={s.filtersContent}
        >
          {[null, ...filters].map((filter) => (
            <TouchableOpacity
              key={filter || 'all'}
              onPress={() => onFilterChange(filter)}
              style={[
                s.filter,
                (selectedFilter || null) === filter
                  ? { backgroundColor: theme.accent }
                  : { backgroundColor: theme.card, borderColor: theme.text2, borderWidth: 1 },
              ]}
              activeOpacity={0.8}
            >
              <Icon
                name={filter === 'concert' ? 'music' : 'calendar'}
                size={18}
                color={selectedFilter === filter ? theme.favBtnText : theme.text}
              />
              <Text
                style={[
                  s.filterText,
                  { color: selectedFilter === filter ? theme.favBtnText : theme.text },
                ]}
              >
                {filter ? (t[filter] || filter) : t.allEvents}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView> : null}
      </View>

      {filteredEvents.length === 0 ? (
        <View style={s.empty}>
          <Text style={[s.emptyText, { color: theme.text2 }]}>{t.noEvents}</Text>
        </View>
      ) : (
        filteredEvents.map((event, index) => (
          <EventCard key={event.id || `${event.title || 'event'}-${index}`} event={event} theme={theme} />
        ))
      )}
    </ScrollView>
  );
});

const s = StyleSheet.create({
  section: { flexGrow: 1, paddingBottom: 48 },
  card: {
    padding: 18,
    borderRadius: 14,
    marginHorizontal: 18,
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 8,
  },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 14 },
  image: { width: '100%', height: 220, borderRadius: 14, marginBottom: 14 },
  content: { paddingHorizontal: 6 },
  itemTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  desc: { fontSize: 15, fontWeight: '500', marginBottom: 6 },
  filters: { flexDirection: 'row' },
  filtersContent: { paddingLeft: 0 },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginRight: 12,
  },
  filterText: { fontSize: 14, fontWeight: '700', marginLeft: 7 },
  empty: { padding: 28, alignItems: 'center' },
  emptyText: { fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  detail: { fontSize: 15, fontWeight: '500' },
  icon: { marginRight: 6 },
});

export default EventsScreen;
