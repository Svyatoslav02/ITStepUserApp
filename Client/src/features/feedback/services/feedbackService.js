import { getApiBaseUrl } from '../../../shared/api/apiConfig';

const REQUEST_TIMEOUT_MS = 15000;
const FIELD_NAMES = { reply_contact: 'replyContact', place_name: 'placeName', city: 'city', address: 'address', screen: 'screen', message: 'message', rating: 'rating', topic: 'topic' };

export class FeedbackError extends Error {
  constructor(message, fields = {}) {
    super(message);
    this.name = 'FeedbackError';
    this.fields = fields;
  }
}

export function createSubmissionId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const value = Math.floor(Math.random() * 16);
    return (char === 'x' ? value : (value & 3) | 8).toString(16);
  });
}

export async function submitFeedback({ replyContact, message, topic = 'other', screen, place, rating }, submissionId = createSubmissionId()) {
  const url = `${getApiBaseUrl()}/feedback/`;
  const payload = { submissionId, topic, message: message.trim() };
  if (topic === 'review') payload.rating = rating;
  else payload.replyContact = (replyContact || '').trim();
  if (topic === 'bug' && screen?.trim()) payload.screen = screen.trim();
  if (topic === 'place') payload.place = { name: place.name.trim(), city: place.city.trim(), address: place.address.trim() };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: controller.signal,
    });
    const result = await response.json().catch(() => null);
    if (controller.signal.aborted) throw new Error('timeout');
    if (!response.ok) {
      const fields = {};
      for (const [key, values] of Object.entries(result?.errors || {})) {
        if (FIELD_NAMES[key] && Array.isArray(values) && typeof values[0] === 'string') fields[FIELD_NAMES[key]] = values[0].slice(0, 300);
      }
      if (response.status === 400) throw new FeedbackError(Object.values(fields)[0] || 'Перевірте поля повідомлення та спробуйте ще раз.', fields);
      if (response.status === 429) throw new FeedbackError('Забагато звернень. Зачекайте кілька хвилин і спробуйте ще раз.');
      if (response.status === 409) throw new FeedbackError('Це звернення вже надіслано з іншими даними. Змініть повідомлення та повторіть спробу.');
      throw new FeedbackError('Не вдалося надіслати. Дані залишилися у формі — спробуйте ще раз.');
    }
    if (result?.id !== submissionId) throw new FeedbackError('Не вдалося підтвердити надсилання. Спробуйте ще раз.');
    return { id: result.id };
  } catch (error) {
    if (error instanceof FeedbackError) throw error;
    throw new FeedbackError(controller.signal.aborted ? 'Сервер відповідає надто довго. Спробуйте ще раз.' : 'Немає зв’язку із сервером. Перевірте підключення та спробуйте ще раз.');
  } finally {
    clearTimeout(timer);
  }
}
