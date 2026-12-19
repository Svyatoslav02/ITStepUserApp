import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React, { useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import RaisedPressable from '../../../shared/components/RaisedPressable';
import { getMapUrl, openExternalLink } from '../../../shared/utils/placeActions';
import { getPlaceReviews } from '../../cities/services/cityService';
import StarRating from './StarRating';

const isSecure = (url) => typeof url === 'string' && url.startsWith('https://');

function Attribution({ url, style, children }) {
  const { tr } = useLanguage();
  return isSecure(url) ? (
    <Text accessibilityRole="link" onPress={() => openExternalLink(url, tr)} style={[style, styles.link]}>
      {children}
    </Text>
  ) : <Text style={style}>{children}</Text>;
}

function Review({ review, theme }) {
  const { tr } = useLanguage();
  const [photoFailed, setPhotoFailed] = useState(false);
  const author = review.authorAttribution;
  const { text, originalText, relativePublishTimeDescription: when } = review;
  const translated = text?.languageCode && originalText?.languageCode && text.languageCode !== originalText.languageCode;
  const note = [styles.note, { color: theme.text2, fontFamily: theme.fonts.body }];
  return (
    <View style={[styles.review, { borderColor: theme.border }]}>
      <View style={styles.author}>
        {isSecure(author.photoUri) && !photoFailed && (
          <Image source={{ uri: author.photoUri }} style={styles.photo} onError={() => setPhotoFailed(true)} />
        )}
        <View style={styles.identity}>
          <Attribution url={author.uri} style={[styles.authorName, { color: theme.text, fontFamily: theme.fonts.heading }]}>
            {author.displayName}
          </Attribution>
          <View style={styles.row}>
            <StarRating rating={review.rating} theme={theme} />
            {when ? <Text style={note}>{when}</Text> : null}
          </View>
        </View>
      </View>
      {text?.text || originalText?.text ? (
        <Text style={[styles.body, { color: theme.text, fontFamily: theme.fonts.body }]}>{text?.text || originalText.text}</Text>
      ) : null}
      <View style={styles.row}>
        {translated ? <Text style={note}>{tr('Переклад Google')}</Text> : null}
        {isSecure(review.googleMapsUri) && <Attribution url={review.googleMapsUri} style={note}>{tr('Відкрити відгук')}</Attribution>}
        {isSecure(review.flagContentUri) && <Attribution url={review.flagContentUri} style={note}>{tr('Поскаржитися')}</Attribution>}
      </View>
    </View>
  );
}

export default function GoogleReviews({ city, place, theme }) {
  const { tr, locale } = useLanguage();
  const [status, setStatus] = useState('idle');
  const [details, setDetails] = useState(null);
  const fallback = getMapUrl({ name: place.name, address: place.address }, city);
  const url = isSecure(details?.url) ? details.url : fallback;
  const note = [styles.note, { color: theme.text2, fontFamily: theme.fonts.body }];
  const heading = { color: theme.text, fontFamily: theme.fonts.heading };
  const load = async () => {
    if (status === 'loading') return;
    setStatus('loading');
    try {
      const result = await getPlaceReviews(city, place.id);
      setDetails(result);
      setStatus(result ? 'ready' : 'unmatched');
    } catch {
      setStatus('error');
    }
  };

  const mapLink = (
    <RaisedPressable theme={theme} accessibilityRole="link" onPress={() => openExternalLink(url, tr)} style={styles.row}>
      <Text style={[styles.action, heading]}>{details ? tr('Усі відгуки в Google Maps') : tr('Відгуки в Google Maps')}</Text>
      <MaterialCommunityIcons name="open-in-new" size={18} color={theme.text} />
    </RaisedPressable>
  );
  if (!place.googleReviewsEnabled) return <View style={styles.fallback}>{mapLink}</View>;

  return (
    <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, heading]}>{tr('ВІДГУКИ')}</Text>
        <Text style={[styles.brand, { color: theme.dark ? '#FFFFFF' : '#1F1F1F' }]}>Google Maps</Text>
      </View>
      {details && (
        <>
          <View style={styles.row}>
            {details.name ? <Text style={[styles.authorName, heading]}>{details.name}</Text> : null}
            {Number.isFinite(details.rating) && (
              <>
                <StarRating rating={details.rating} theme={theme} />
                <Text style={note}>{details.rating.toLocaleString(locale)} {tr('/ 5 · Оцінок')} {details.ratingCount}</Text>
              </>
            )}
          </View>
          <Text style={note}>
            {details.reviews.length
              ? tr('До 5 відгуків за релевантністю в Google Maps.')
              : tr('Для цього місця ще немає доступних відгуків.')}
          </Text>
          {details.reviews.map((review, index) => (
            <Review key={review.name || index} review={review} theme={theme} />
          ))}
          {details.attributions?.map(({ provider, providerUri }, index) => (
            <Attribution key={index} url={providerUri} style={note}>{provider}</Attribution>
          ))}
        </>
      )}
      {status === 'unmatched' && <Text style={note}>{tr('Не вдалося точно визначити місце. Перевірте його на карті.')}</Text>}
      {status === 'error' && <Text accessibilityRole="alert" style={note}>{tr('Відгуки тимчасово недоступні. Спробуйте пізніше.')}</Text>}
      {status === 'loading' && <ActivityIndicator accessibilityLabel={tr('Завантаження відгуків')} color={theme.text} />}
      {(status === 'idle' || status === 'error') && (
        <RaisedPressable accessibilityRole="button" onPress={load} theme={theme} style={{ backgroundColor: theme.text }}>
          <Text style={[styles.action, { fontFamily: theme.fonts.heading, color: theme.card }]}>
            {status === 'error' ? tr('Повторити') : tr('Показати відгуки')}
          </Text>
        </RaisedPressable>
      )}
      {mapLink}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { marginTop: 20, paddingRight: 3 },
  section: { marginTop: 28, padding: 16, paddingBottom: 19, borderWidth: 2, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 24, lineHeight: 28 },
  brand: { fontSize: 14, fontWeight: '400' },
  review: { borderTopWidth: 1, paddingTop: 14, gap: 10 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { width: 44, height: 44, borderRadius: 22 },
  identity: { flex: 1, gap: 3 },
  authorName: { fontSize: 18, lineHeight: 22, flexShrink: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  link: { textDecorationLine: 'underline', paddingVertical: 4 },
  note: { fontSize: 14, lineHeight: 20 },
  body: { fontSize: 16, lineHeight: 24 },
  action: { fontSize: 16, paddingVertical: 10, flexShrink: 1, textAlign: 'center' },
});
