import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';
import RaisedPressable from '../../../shared/components/RaisedPressable';
import { readReviews, writeReview } from '../services/communityReviews';
import reviewSummary from '../utils/reviewSummary';
import StarRating from './StarRating';

function Action({ theme, children, primary, ...props }) {
  return (
    <RaisedPressable theme={theme} accessibilityRole="button" {...props}
      style={[s.action, { backgroundColor: primary ? theme.text : theme.card }]}>
      <Text style={[s.actionText, { fontFamily: theme.fonts.heading, color: primary ? theme.card : theme.text }]}>
        {children}
      </Text>
    </RaisedPressable>
  );
}

function ReviewEditor({ theme, mine, busy, onSave, onCancel }) {
  const { tr } = useLanguage();
  const [rating, setRating] = useState(mine?.rating || 0);
  const [author, setAuthor] = useState(mine?.author || '');
  const [text, setText] = useState(mine?.text || '');
  const [attempted, setAttempted] = useState(false);
  const error = !rating ? tr('Оберіть оцінку від 1 до 5.') : !text.trim() ? tr('Напишіть кілька слів про місце.') : '';
  const field = [s.field, s.body, { color: theme.text, backgroundColor: theme.card, borderColor: theme.border, fontFamily: theme.fonts.body }];
  const label = [s.author, { fontFamily: theme.fonts.heading, color: theme.text }];
  const note = [s.note, { fontFamily: theme.fonts.body, color: theme.text2 }];
  return (
    <View style={s.group}>
      <Text style={label}>{tr('Ваша оцінка')}{rating ? ' · ' + rating + ' ' + tr('з 5') : ''}</Text>
      <View style={s.stars} accessibilityRole="radiogroup" accessibilityLabel={tr('Ваша оцінка')}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} accessibilityRole="radio" accessibilityLabel={n + ' ' + tr('з 5')}
            accessibilityState={{ checked: rating === n }} disabled={busy} onPress={() => setRating(n)} style={s.star}>
            <Icon name={n <= rating ? 'star' : 'star-outline'} size={32} color={n <= rating ? theme.ratingFilled ?? theme.accent : theme.text2} />
          </Pressable>
        ))}
      </View>
      <Text style={label}>{tr('Ім’я (необов’язково)')}</Text>
      <TextInput style={field} value={author} onChangeText={setAuthor} editable={!busy} maxLength={40}
        accessibilityLabel={tr('Ім’я автора')} placeholder={tr('Гість')} placeholderTextColor={theme.text2} />
      <Text style={label}>{tr('Ваш відгук')}</Text>
      <TextInput style={[field, s.message]} multiline value={text} onChangeText={setText} editable={!busy}
        accessibilityLabel={tr('Ваш відгук')} maxLength={1000} placeholder={tr('Що варто знати перед візитом?')} placeholderTextColor={theme.text2} />
      <Text style={[note, s.counter]}>{text.length} / 1000</Text>
      <Text style={note}>{tr('Відгук бачитимуть усі. Змінити або видалити його можна на цьому пристрої, доки збережено дані застосунку.')}</Text>
      {attempted && !!error && <Text accessibilityRole="alert" style={[note, { color: theme.red }]}>{error}</Text>}
      <View style={s.actions}>
        <Action theme={theme} disabled={busy} primary onPress={() => {
          setAttempted(true);
          if (!error) onSave({ rating, author: author.trim(), text: text.trim() });
        }}>{busy ? tr('Зберігаємо…') : mine ? tr('Зберегти зміни') : tr('Опублікувати')}</Action>
        <Action theme={theme} disabled={busy} onPress={onCancel}>{tr('Скасувати')}</Action>
      </View>
    </View>
  );
}

function Review({ review, theme, own }) {
  const { tr, locale } = useLanguage();
  const date = new Date(review.updatedAt).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <View style={[s.review, { borderColor: theme.border }]}>
      <View style={s.row}>
        <Text style={[s.author, { fontFamily: theme.fonts.heading, color: theme.text }]}>
          {review.author || tr('Гість')}{own ? ' ' + tr('(ви)') : ''}
        </Text>
        <StarRating rating={review.rating} theme={theme} />
      </View>
      <Text style={[s.note, { fontFamily: theme.fonts.body, color: theme.text2 }]}>{date}</Text>
      <Text selectable style={[s.body, { fontFamily: theme.fonts.body, color: theme.text }]}>{review.text}</Text>
    </View>
  );
}

export default function CommunityReviews({ city, id, theme }) {
  const { tr, language } = useLanguage();
  const { updateReviewSummary } = useContext(AppContext) || {};
  const [page, setPage] = useState(null);
  const [mode, setMode] = useState('read');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const mounted = useRef(false);

  const sync = useCallback(async ({ editKey, fields, offset = 0 } = {}) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const next = editKey
        ? await writeReview(city, id, editKey, fields)
        : await readReviews(city, id, offset);
      // Also refresh the list if the user went back while saving.
      if (mounted.current || editKey) updateReviewSummary?.(city, id, next.summary);
      if (!mounted.current) return;
      setPage((previous) => {
        if (!offset) return next;
        const all = [...previous.reviews, ...next.reviews];
        return { ...next, reviews: [...new Map(all.map((item) => [item.id, item])).values()] };
      });
      setMode('read');
    } catch (err) {
      if (mounted.current) setError(err.status === 429 ? tr('Забагато спроб. Зачекайте хвилину.') : editKey
        ? tr('Не вдалося зберегти зміни. Перевірте з’єднання і спробуйте ще раз.')
        : tr('Не вдалося завантажити відгуки. Спробуйте ще раз.'));
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }, [city, id, updateReviewSummary, tr]);

  useEffect(() => {
    mounted.current = true;
    sync();
    return () => { mounted.current = false; };
  }, [sync]);

  const cancel = () => { setMode('read'); setError(''); };
  const title = { color: theme.text, fontFamily: theme.fonts.heading };
  const note = [s.note, { color: theme.text2, fontFamily: theme.fonts.body }];
  return (
    <View style={s.section}>
      <View style={s.row}>
        <Text accessibilityRole="header" style={[s.heading, title]}>{tr('ВІДГУКИ')}</Text>
        {!!page?.summary.count && <Text style={[s.author, title]}>
          {reviewSummary(page.summary, language)}
        </Text>}
      </View>
      {!page && !error && <ActivityIndicator color={theme.text} accessibilityLabel={tr('Завантажуємо відгуки')} />}
      {page && (
        <>
          {!page.summary.count && mode === 'read' && <Text style={note}>{tr('Тут ще немає відгуків. Були в цьому місці? Поділіться враженнями.')}</Text>}
          {mode === 'edit' ? (
            <ReviewEditor theme={theme} mine={page.mine} busy={busy} onSave={(fields) => sync({ editKey: page.editKey, fields })} onCancel={cancel} />
          ) : page.mine ? (
            <>
              <Review review={page.mine} theme={theme} own />
              {mode === 'remove' && <Text style={[s.author, title]}>{tr('Видалити свій відгук?')}</Text>}
              <View style={s.actions}>
                {mode === 'remove' ? (
                  <>
                    <Action theme={theme} disabled={busy} primary onPress={() => sync({ editKey: page.editKey, fields: null })}>{tr('Так, видалити')}</Action>
                    <Action theme={theme} disabled={busy} onPress={cancel}>{tr('Скасувати')}</Action>
                  </>
                ) : (
                  <>
                    <Action theme={theme} disabled={busy} onPress={() => setMode('edit')}>{tr('Редагувати')}</Action>
                    <Action theme={theme} disabled={busy} onPress={() => setMode('remove')}>{tr('Видалити')}</Action>
                  </>
                )}
              </View>
            </>
          ) : page.editKey ? (
            <Action theme={theme} disabled={busy} primary onPress={() => setMode('edit')}>{tr('Написати відгук')}</Action>
          ) : <Text style={note}>{tr('Щоб написати відгук, дозвольте зберігати дані на пристрої.')}</Text>}
        </>
      )}
      {!!error && <Text accessibilityRole="alert" style={[note, { color: theme.red }]}>{error}</Text>}
      {((!page && error) || (page && !page.editKey)) ? <Action theme={theme} disabled={busy} onPress={() => sync()}>{tr('Повторити')}</Action> : null}
      {page?.reviews.map((review) => <Review key={review.id} theme={theme} review={review} />)}
      {page?.nextOffset != null && mode === 'read' && (
        <Action theme={theme} disabled={busy} onPress={() => sync({ offset: page.nextOffset })}>
          {busy ? tr('Завантажуємо…') : tr('Ще відгуки')}
        </Action>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  section: { gap: 14, marginTop: 28, paddingRight: 3, paddingBottom: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heading: { fontSize: 24, lineHeight: 30 },
  review: { borderTopWidth: 1, paddingTop: 14, gap: 6 },
  author: { fontSize: 18, lineHeight: 24, flexShrink: 1 },
  note: { fontSize: 14, lineHeight: 20 },
  body: { fontSize: 16, lineHeight: 24 },
  group: { gap: 9 },
  stars: { flexDirection: 'row', maxWidth: 300 },
  star: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  field: { borderWidth: 2, minHeight: 48, padding: 10 },
  message: { minHeight: 116, textAlignVertical: 'top' },
  counter: { alignSelf: 'flex-end' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  action: { flexGrow: 1, minHeight: 48, paddingVertical: 9, paddingHorizontal: 10 },
  actionText: { fontSize: 17, textAlign: 'center', flexShrink: 1 },
});
