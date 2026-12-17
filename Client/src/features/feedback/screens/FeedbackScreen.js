import React, { useCallback, useContext, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';

import {
  submitFeedback, createSubmissionId,
} from '../services/feedbackService';

import PageIntro from '../../../shared/components/PageIntro';
import Toast from '../../../shared/components/Toast';
import { validateFeedback } from '../validation/feedbackValidation';

import CityHeader from '../../cities/components/CityHeader';

const TOPICS = [
  { id: 'bug', label: 'Помилка', icon: 'alert-circle-outline', placeholder: 'Що сталося і на якому екрані?' },
  { id: 'place', label: 'Порадити місце', icon: 'map-marker-outline', placeholder: 'Чим цікаве це місце? Чому варто його відвідати?' },
  { id: 'review', label: 'Залишити відгук', icon: 'star-outline', placeholder: 'Що сподобалося в застосунку, а що можна покращити?' },
  { id: 'other', label: 'Інше', icon: 'message-text-outline', placeholder: 'Ваше запитання чи пропозиція' },
];
const DETAIL_FIELDS = {
  bug: [{ name: 'screen', label: 'Екран (необов’язково)', placeholder: 'Наприклад, Місця або План' }],
  place: [
    { name: 'placeName', label: 'Назва місця', placeholder: 'Як називається місце?' },
    { name: 'city', label: 'Місто', placeholder: 'У якому місті воно розташоване?' },
    { name: 'address', label: 'Адреса або орієнтир (необов’язково)', placeholder: 'Вулиця й номер або як знайти місце' },
  ],
};

export default function FeedbackScreen({ navigation }) {
  const { theme, selectedCity } = useContext(AppContext);
  const [replyContact, setReplyContact] = useState('');
  const [message, setMessage] = useState('');
  const [topic, setTopic] = useState('other');
  const [details, setDetails] = useState({ screen: '', placeName: '', city: selectedCity || '', address: '' });
  const [rating, setRating] = useState(0);
  const [starSize, setStarSize] = useState(36);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [notice, setNotice] = useState(null);
  const lastSubmission = useRef(null);
  const noticeSequence = useRef(0);
  const dismissNotice = useCallback((id) => setNotice((current) => current?.id === id ? null : current), []);
  const showNotice = (message, kind = 'error') => setNotice({ id: ++noticeSequence.current, message, kind });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const submitting = useRef(false);
  const replyInput = useRef(null);
  const messageInput = useRef(null);
  const detailInputs = useRef({});
  const firstStar = useRef(null);
  const selectedTopic = TOPICS.find((item) => item.id === topic);
  const detailFields = DETAIL_FIELDS[topic] || [];
  const isReview = topic === 'review';

  const getPayload = () => {
    const payload = { message, topic };
    if (isReview) payload.rating = rating;
    else payload.replyContact = replyContact;
    if (topic === 'bug') payload.screen = details.screen;
    if (topic === 'place') payload.place = { name: details.placeName, city: details.city, address: details.address };
    return payload;
  };

  const focusInvalidField = (nextErrors) => {
    const field = detailFields.find((item) => nextErrors[item.name]);
    if (field) detailInputs.current[field.name]?.focus();
    else if (nextErrors.rating) firstStar.current?.focus();
    else if (nextErrors.replyContact) replyInput.current?.focus();
    else if (nextErrors.message) messageInput.current?.focus();
  };

  const handleSubmit = async () => {
    if (submitting.current) return;
    const payload = getPayload();
    const nextErrors = validateFeedback(payload);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      focusInvalidField(nextErrors);
      showNotice(Object.values(nextErrors)[0]);
      return;
    }
    const fingerprint = JSON.stringify(payload);
    if (lastSubmission.current?.fingerprint !== fingerprint) lastSubmission.current = { fingerprint, id: createSubmissionId() };
    submitting.current = true;
    setIsSubmitting(true);
    setStatus('idle');
    setNotice(null);
    Keyboard.dismiss();
    try {
      await submitFeedback(payload, lastSubmission.current.id);
      lastSubmission.current = null;
      setReplyContact('');
      setMessage('');
      setDetails({ screen: '', placeName: '', city: selectedCity || '', address: '' });
      setRating(0);
      setErrors({});
      setStatus('success');
      showNotice('Дякуємо! Ваше звернення надіслано.', 'success');
    } catch (error) {
      const fields = error.fields || {};
      setErrors(fields);
      focusInvalidField(fields);
      setStatus('error');
      showNotice(error.message || 'Не вдалося надіслати. Спробуйте ще раз.');
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  const fieldStyle = (name) => ({
    backgroundColor: theme.card,
    color: theme.text,
    fontFamily: theme.fonts.body,
    borderColor: focusedField === name ? theme.red : theme.border,
  });

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.bg} />
      <CityHeader city={selectedCity} navigation={navigation} contactsActive />
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.intro}>
            <PageIntro title="НАПИШІТЬ НАМ" description="Знайшли помилку чи знаєте класне місце? Напишіть нам — візьмемо це до уваги." theme={theme} />
          </View>

          <View style={styles.section}>
            <View style={styles.form}>
              <View style={styles.topicField}>
                <Text style={[styles.label, styles.topicLabel, { color: theme.text, fontFamily: theme.fonts.heading }]}>Тема</Text>
                <ScrollView horizontal style={styles.topicsScroll} contentContainerStyle={styles.topics} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup" accessibilityLabel="Тема звернення">
                  {TOPICS.map((item) => {
                    const selected = topic === item.id;
                    const color = selected ? '#FFFFFF' : theme.text;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => {
                          setTopic(item.id);
                          setErrors({});
                          setStatus('idle');
                        }}
                        disabled={isSubmitting}
                        accessibilityRole="radio"
                        accessibilityLabel={item.label}
                        accessibilityState={{ checked: selected, disabled: isSubmitting }}
                        style={({ pressed }) => [styles.topic, {
                          backgroundColor: selected ? theme.text : theme.card,
                          borderColor: theme.border,
                          boxShadow: pressed ? '0px 0px 0px transparent' : '3px 3px 0px ' + (selected ? theme.red : theme.border),
                          transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
                        }]}
                      >
                        <MaterialCommunityIcons name={item.icon} size={21} color={color} />
                        <Text style={[styles.topicText, { color, fontFamily: theme.fonts.heading }]}>{item.label}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
              {detailFields.map((field, index) => (
                <View key={field.name} style={styles.field}>
                  <Text style={[styles.label, { color: theme.text, fontFamily: theme.fonts.heading }]}>{field.label}</Text>
                  <TextInput
                    ref={(input) => { detailInputs.current[field.name] = input; }}
                    value={details[field.name]}
                    onChangeText={(value) => {
                      setDetails((current) => ({ ...current, [field.name]: value }));
                      setErrors((current) => ({ ...current, [field.name]: undefined }));
                      setStatus('idle');
                    }}
                    onFocus={() => setFocusedField(field.name)}
                    onBlur={() => setFocusedField(null)}
                    placeholder={field.placeholder}
                    placeholderTextColor={theme.text2}
                    accessibilityLabel={field.label}
                    accessibilityHint={errors[field.name]}
                    editable={!isSubmitting}
                    maxLength={200}
                    returnKeyType="next"
                    onSubmitEditing={() => {
                      const nextField = detailFields[index + 1];
                      if (nextField) detailInputs.current[nextField.name]?.focus();
                      else replyInput.current?.focus();
                    }}
                    underlineColorAndroid="transparent"
                    style={[styles.input, fieldStyle(field.name)]}
                  />
                </View>
              ))}
              {isReview ? (
                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.text, fontFamily: theme.fonts.heading }]}>Ваша оцінка</Text>
                  <View
                    style={styles.stars}
                    onLayout={({ nativeEvent }) => setStarSize(Math.max(0, (nativeEvent.layout.width - 4 * 8) / 5))}
                    accessibilityRole="radiogroup"
                    accessibilityLabel="Оцінка застосунку від 1 до 5 зірок"
                  >
                    {[1, 2, 3, 4, 5].map((value) => (
                      <Pressable
                        key={value}
                        ref={value === 1 ? firstStar : undefined}
                        accessibilityRole="radio"
                        accessibilityLabel={`${value} з 5`}
                        accessibilityState={{ checked: rating === value, disabled: isSubmitting }}
                        disabled={isSubmitting}
                        onPress={() => {
                          setRating(value);
                          setErrors((current) => ({ ...current, rating: undefined }));
                          setStatus('idle');
                        }}
                        style={styles.starButton}
                      >
                        <MaterialCommunityIcons name="star" size={starSize} color={value <= rating ? theme.accent : theme.ratingEmpty} style={{ lineHeight: starSize, includeFontPadding: false }} />
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : (
                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.text, fontFamily: theme.fonts.heading }]}>Email або телефон</Text>
                  <TextInput
                    ref={replyInput}
                    value={replyContact}
                    onChangeText={(value) => {
                      setReplyContact(value);
                      setErrors((current) => ({ ...current, replyContact: undefined }));
                      setStatus('idle');
                    }}
                    onFocus={() => setFocusedField('replyContact')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="name@example.com"
                    placeholderTextColor={theme.text2}
                    accessibilityLabel="Контакт для відповіді"
                    accessibilityHint={errors.replyContact || 'Введіть ваш email або номер телефону.'}
                    maxLength={254}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isSubmitting}
                    keyboardType="email-address"
                    returnKeyType="next"
                    onSubmitEditing={() => messageInput.current?.focus()}
                    underlineColorAndroid="transparent"
                    style={[styles.input, fieldStyle('replyContact')]}
                  />
                </View>
              )}

              <View style={styles.field}>
                <View style={styles.messageLabel}>
                  <Text style={[styles.label, { color: theme.text, fontFamily: theme.fonts.heading }]}>Повідомлення</Text>
                  <Text style={[styles.counter, { color: theme.text2, fontFamily: theme.fonts.body }]}>{message.length} / 1000</Text>
                </View>
                <TextInput
                  ref={messageInput}
                  value={message}
                  onChangeText={(value) => {
                    setMessage(value);
                    setErrors((current) => ({ ...current, message: undefined }));
                    setStatus('idle');
                  }}
                  onFocus={() => setFocusedField('message')}
                  onBlur={() => setFocusedField(null)}
                  placeholder={selectedTopic.placeholder}
                  placeholderTextColor={theme.text2}
                  accessibilityLabel="Повідомлення"
                  accessibilityHint={errors.message || 'Від 10 до 1000 символів.'}
                  editable={!isSubmitting}
                  multiline
                  textAlignVertical="top"
                  maxLength={1000}
                  underlineColorAndroid="transparent"
                  style={[styles.input, styles.messageInput, fieldStyle('message')]}
                />
              </View>

              <Pressable
                onPress={handleSubmit}
                disabled={isSubmitting}
                accessibilityRole="button"
                accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
                style={({ pressed }) => [styles.submitButton, { backgroundColor: theme.text, borderColor: theme.border }, {
                  boxShadow: pressed ? '0px 0px 0px transparent' : '3px 3px 0px ' + theme.red,
                  transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
                }]}
              >
                {isSubmitting ? <ActivityIndicator size="small" color="#FFFFFF" /> : null}
                <Text style={[styles.submitText, { color: '#FFFFFF', fontFamily: theme.fonts.heading }]}>{isSubmitting ? 'Надсилаємо…' : status === 'error' ? 'Спробувати ще раз' : 'Надіслати'}</Text>
              </Pressable>
              {!selectedCity ? <Pressable onPress={() => navigation.navigate('CitySelect')} accessibilityRole="button" style={styles.chooseCity}><Text style={[styles.chooseCityText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Обрати місто</Text></Pressable> : null}
            </View>
          </View>
        </ScrollView>
        <Toast notice={notice} onDismiss={dismissNotice} theme={theme} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0 },
  body: { flex: 1, minHeight: 0 },
  scroll: { flex: 1, minHeight: 0 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingBottom: 24 },
  intro: { marginHorizontal: 20 },
  section: { marginTop: 20 },
  form: { gap: 16 },
  field: { gap: 6, marginHorizontal: 20 },
  topicField: { gap: 6 },
  topicLabel: { marginHorizontal: 20 },
  topicsScroll: { flexGrow: 0, flexShrink: 0 },
  topics: { paddingHorizontal: 20, gap: 12, paddingBottom: 4 },
  topic: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, borderWidth: 2 },
  topicText: { fontSize: 17 },
  stars: { width: '70%', alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8 },
  starButton: { flex: 1, minWidth: 0, minHeight: 44, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, lineHeight: 22 },
  input: { borderWidth: 2, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, lineHeight: 22, minHeight: 48, ...Platform.select({ web: { outlineStyle: 'none', borderRadius: 0 } }) },
  messageInput: { minHeight: 168 },
  messageLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  counter: { fontSize: 12, lineHeight: 18 },
  submitButton: { marginHorizontal: 20, minHeight: 48, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10 },
  submitText: { fontSize: 19, lineHeight: 24 },
  chooseCity: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  chooseCityText: { fontSize: 17 },
});
