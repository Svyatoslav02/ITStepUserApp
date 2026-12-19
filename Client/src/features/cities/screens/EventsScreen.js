import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React, { memo } from 'react';
import { View, Text, ScrollView, Image, StyleSheet } from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';
import { openExternalLink } from '../../../shared/utils/placeActions';
import FilterGrid from '../../../shared/components/FilterGrid';
import PageIntro from '../../../shared/components/PageIntro';
import { EmptyState } from '../../../shared/components/StateViews';

const filterIcon = type => ({ concert: 'music', theatre: 'film', exhibition: 'image' }[type] || 'calendar');

const EventCard = memo(({ event, theme }) => {
  const { tr } = useLanguage();
  return (
    <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
      {event.image ? <Image source={{ uri: event.image }} style={s.image} accessibilityLabel={event.title || tr('Фото події')} /> : null}
      <View style={s.content}>
        {event.date ? <View style={s.row}>
          <Icon name="calendar" size={19} color={theme.red} />
          <Text style={[s.date, { color: theme.text, fontFamily: theme.fonts.heading }]}>{event.date}</Text>
        </View> : null}
        <Text accessibilityRole="header" style={[s.itemTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>
          {event.title || tr('Подія без назви')}
        </Text>
        {event.description ? <Text style={[s.desc, { color: theme.text2, fontFamily: theme.fonts.body }]}>{event.description}</Text> : null}
        {event.address ? <View style={s.row}>
          <Icon name="map-pin" size={18} color={theme.red} />
          <Text style={[s.detail, { color: theme.text2, fontFamily: theme.fonts.body }]}>{event.address}</Text>
        </View> : null}
        {event.source?.startsWith('https://') && (
          <Text accessibilityRole="link" onPress={() => openExternalLink(event.source, tr)}
            style={[s.desc, { color: theme.red, fontFamily: theme.fonts.heading, textDecorationLine: 'underline' }]}>
            {tr('Перевірити афішу')}
          </Text>
        )}
      </View>
    </View>
  );
});

const getEventTimestamp = (event) => {
  const timestamp = Date.parse(event?.startsAt || '');
  return Number.isFinite(timestamp) ? timestamp : null;
};

const EventsScreen = memo(({ events, theme, t, selectedFilter, onFilterChange }) => {
  const { tr } = useLanguage();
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
  const types = [...new Set(upcomingEvents.map((event) => event.type).filter(Boolean))];
  const filters = [null, ...types].map((id) => ({
    id,
    name: id ? (t[id] || id) : t.allEvents,
    icon: filterIcon(id),
  }));
  const filteredEvents = upcomingEvents.filter((event) => !selectedFilter || event.type === selectedFilter);


  return (
    <ScrollView contentContainerStyle={s.section} showsVerticalScrollIndicator={false}>
      <View style={s.intro}>
        <PageIntro title={tr('ПОДІЇ МІСТА')} description={tr('Концерти, виставки й вистави. Оберіть, куди піти під час подорожі.')} theme={theme} />
      </View>
      {filters.length > 1 && (
        <FilterGrid items={filters} selected={selectedFilter || null} onSelect={onFilterChange} theme={theme} iconSet={Icon} />
      )}
      <View style={s.listHeader}>
        <Text style={[s.listTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>{tr('НАЙБЛИЖЧІ ПОДІЇ')}</Text>
        <Text style={[s.count, { color: theme.text2, fontFamily: theme.fonts.heading }]}>{tr('Подій:')} {filteredEvents.length}</Text>
      </View>
      {filteredEvents.length === 0
        ? <EmptyState message={t.noEvents} theme={theme} framed={false} />
        : filteredEvents.map((event, index) => <EventCard key={event.id || `${event.title || 'event'}-${index}`} event={event} theme={theme} />)}
    </ScrollView>
  );
});

const s = StyleSheet.create({
  section: { flexGrow: 1, paddingBottom: 32 },
  intro: { marginHorizontal: 20, marginBottom: 18 },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginHorizontal: 20, marginTop: 22, marginBottom: 12 },
  listTitle: { fontSize: 24, flexShrink: 1 },
  count: { fontSize: 15, lineHeight: 20 },
  card: { borderWidth: 2, padding: 8, marginLeft: 20, marginRight: 24, marginBottom: 24 },
  image: { width: '100%', aspectRatio: 1.95 },
  content: { padding: 6, gap: 10 },
  itemTitle: { fontSize: 23, lineHeight: 26 },
  desc: { fontSize: 15, lineHeight: 22 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  date: { flex: 1, fontSize: 17, lineHeight: 21 },
  detail: { flex: 1, fontSize: 14, lineHeight: 20 },
});

export default EventsScreen;
