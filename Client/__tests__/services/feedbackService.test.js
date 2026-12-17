import { createSubmissionId, FeedbackError, submitFeedback } from '../../src/features/feedback/services/feedbackService';

const id = '11111111-1111-4111-8111-111111111111';
const payload = { topic: 'other', replyContact: ' user@example.com ', message: ' Повідомлення для команди ' };
const response = (status, body) => ({ ok: status >= 200 && status < 300, status, json: jest.fn().mockResolvedValue(body) });

beforeEach(() => {
  process.env.EXPO_PUBLIC_CITY_API_URL = 'http://localhost:8000/api/';
  global.fetch = jest.fn().mockResolvedValue(response(201, { id }));
});

afterEach(() => jest.useRealTimers());

test('posts normalized data to the configured API without cookies', async () => {
  await expect(submitFeedback(payload, id)).resolves.toEqual({ id });
  expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/feedback/', expect.objectContaining({
    method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ submissionId: id, topic: 'other', message: 'Повідомлення для команди', replyContact: 'user@example.com' }),
  }));
});

test('sends an anonymous review and structured place details', async () => {
  await submitFeedback({ ...payload, topic: 'review', rating: 4 }, id);
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ submissionId: id, topic: 'review', message: 'Повідомлення для команди', rating: 4 });
  await submitFeedback({ ...payload, topic: 'place', place: { name: ' Парк ', city: ' Київ ', address: ' Біля річки ' } }, id);
  expect(JSON.parse(fetch.mock.calls[1][1].body).place).toEqual({ name: 'Парк', city: 'Київ', address: 'Біля річки' });
});

test('accepts an idempotent retry receipt', async () => {
  fetch.mockResolvedValue(response(200, { id }));
  await expect(submitFeedback(payload, id)).resolves.toEqual({ id });
});

test('maps server validation fields for the screen', async () => {
  fetch.mockResolvedValue(response(400, { errors: { reply_contact: ['Перевірте контакт.'] } }));
  await expect(submitFeedback(payload, id)).rejects.toMatchObject({ fields: { replyContact: 'Перевірте контакт.' }, message: 'Перевірте контакт.' });
});

test.each([429, 503, 403])('does not report success for HTTP %s', async (status) => {
  fetch.mockResolvedValue(response(status, {}));
  await expect(submitFeedback(payload, id)).rejects.toBeInstanceOf(FeedbackError);
});

test('retains a safe message for network errors and rejects unconfirmed success', async () => {
  fetch.mockRejectedValueOnce(new Error('private internals'));
  await expect(submitFeedback(payload, id)).rejects.toThrow('Немає зв’язку із сервером');
  fetch.mockResolvedValueOnce(response(201, {}));
  await expect(submitFeedback(payload, id)).rejects.toThrow('Не вдалося підтвердити');
});

test('aborts a slow request instead of leaving the form busy forever', async () => {
  jest.useFakeTimers();
  fetch.mockImplementation((url, options) => new Promise((resolve, reject) => options.signal.addEventListener('abort', () => reject(new Error('aborted')))));
  const result = expect(submitFeedback(payload, id)).rejects.toThrow('Сервер відповідає надто довго');
  await jest.advanceTimersByTimeAsync(15000);
  await result;
});

test('fails explicitly if no API is configured rather than simulating delivery', async () => {
  process.env.EXPO_PUBLIC_CITY_API_URL = '';
  await expect(submitFeedback(payload, id)).rejects.toThrow('EXPO_PUBLIC_CITY_API_URL');
  expect(fetch).not.toHaveBeenCalled();
});

test('generates separate UUID request identifiers', () => {
  const first = createSubmissionId();
  expect(first).toMatch(/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
  expect(createSubmissionId()).not.toBe(first);
});
