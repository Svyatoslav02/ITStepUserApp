import React, { memo } from 'react';
import { View, Text, Pressable, ScrollView, Image, StyleSheet } from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';
import { openExternalLink } from '../../../shared/utils/placeActions';
import PageIntro from '../../../shared/components/PageIntro';
import FilterRow from '../../../shared/components/FilterRow';
import RaisedPressable from '../../../shared/components/RaisedPressable';
import Toast from '../../../shared/components/Toast';
import useToast from '../../../shared/components/useToast';
import { EmptyState } from '../../../shared/components/StateViews';

const filterIcon = type => ({ concert: 'music', theatre: 'film', exhibition: 'image' }[type] || 'calendar');

const EventCard = memo(({ event, theme, onError }) => {
  const flyerUrl = event.source?.startsWith('https://') ? event.source : null;

  return (
    <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
      {event.image ? <Image source={{ uri: event.image }} style={s.image} accessibilityLabel={event.title || 'Фото події'} /> : null}
      <View style={s.content}>
        {event.date || flyerUrl ? (
          <View style={s.cardTop}>
            {event.date ? (
              <View style={[s.row, s.dateRow]}>
                <Icon name="calendar" size={19} color={theme.red} />
                <Text style={[s.date, { color: theme.red, fontFamily: theme.fonts.heading }]}>{event.date}</Text>
              </View>
            ) : null}
            {flyerUrl ? (
              <Pressable accessibilityRole="link" onPress={() => openExternalLink(flyerUrl, onError)} style={s.flyerLink}>
                <Text style={[s.flyerText, { color: theme.link, fontFamily: theme.fonts.heading }]}>Переглянути афішу</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        <Text accessibilityRole="header" style={[s.itemTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>
          {event.title || 'Подія без назви'}
        </Text>
        {event.description ? <Text style={[s.desc, { color: theme.text2, fontFamily: theme.fonts.body }]}>{event.description}</Text> : null}
        {event.address ? (
          <View style={s.row}>
            <Icon name="map-pin" size={18} color={theme.red} />
            <Text style={[s.detail, { color: theme.text2, fontFamily: theme.fonts.body }]}>{event.address}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
});

const getEventTimestamp = (event) => {
  const timestamp = Date.parse(event?.startsAt || '');
  return Number.isFinite(timestamp) ? timestamp : null;
};

const EventsScreen = memo(({ events, theme, t, selectedFilter, onFilterChange }) => {
  const { notice, show, dismiss } = useToast();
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
    <View style={s.screen}>
    <ScrollView contentContainerStyle={s.section} showsVerticalScrollIndicator={false}>
      <View style={s.intro}>
        <PageIntro title="ПОДІЇ МІСТА" description="Концерти, виставки й вистави. Оберіть, куди піти під час подорожі." theme={theme} />
      </View>
      {filters.length > 0 ? <FilterRow accessibilityLabel="Категорії подій">
        {[null, ...filters].map(filter => {
          const active = (selectedFilter || null) === filter;
          return <RaisedPressable
            key={filter || 'all'}
            theme={theme}
            shadowColor={active ? theme.red : theme.border}
            onPress={() => onFilterChange(filter)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[s.filter, { backgroundColor: active ? theme.text : theme.card }]}
          >
            <Icon name={filterIcon(filter)} size={20} color={active ? theme.card : theme.text} />
            <Text style={[s.filterText, { color: active ? theme.card : theme.text, fontFamily: theme.fonts.heading }]}>
              {filter ? (t[filter] || filter) : t.allEvents}
            </Text>
          </RaisedPressable>;
        })}
      </FilterRow> : null}
      <View style={s.listHeader}>
        <Text style={[s.listTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>НАЙБЛИЖЧІ ПОДІЇ</Text>
        <Text accessibilityLiveRegion="polite" style={[s.count, { color: theme.text2, fontFamily: theme.fonts.heading }]}>Подій: {filteredEvents.length}</Text>
      </View>
      {filteredEvents.length === 0
        ? <EmptyState message={t.noEvents} theme={theme} framed={false} />
        : filteredEvents.map((event, index) => <EventCard key={event.id || `${event.title || 'event'}-${index}`} event={event} theme={theme} onError={show} />)}
    </ScrollView>
    <Toast notice={notice} onDismiss={dismiss} theme={theme} />
    </View>
  );
});

const s = StyleSheet.create({
  screen: { flex: 1, minHeight: 0 },
  section: { flexGrow: 1, paddingBottom: 32 },
  intro: { marginHorizontal: 20, marginBottom: 24 },
  filter: { flexDirection: 'row', flexShrink: 0, gap: 8, paddingHorizontal: 12 },
  filterText: { fontSize: 17 },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginHorizontal: 20, marginTop: 24, marginBottom: 16 },
  listTitle: { fontSize: 24 },
  count: { fontSize: 16, lineHeight: 20 },
  card: { borderWidth: 2, padding: 8, marginHorizontal: 20, marginBottom: 24 },
  image: { width: '100%', aspectRatio: 1.95 },
  content: { padding: 4, paddingTop: 12, gap: 8 },
  itemTitle: { fontSize: 24, lineHeight: 28 },
  desc: { fontSize: 15, lineHeight: 22 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dateRow: { flex: 1, minWidth: 0, alignItems: 'center' },
  flyerLink: { maxWidth: '47%', marginLeft: 'auto' },
  flyerText: { fontSize: 16, lineHeight: 20, includeFontPadding: false, textDecorationLine: 'underline', textAlign: 'right' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  date: { flex: 1, fontSize: 16, lineHeight: 20, includeFontPadding: false },
  detail: { flex: 1, fontSize: 14, lineHeight: 20 },
});

export default EventsScreen;
