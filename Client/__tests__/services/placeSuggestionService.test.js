const originalUrl = process.env.EXPO_PUBLIC_PLACE_SUGGESTION_API_URL;
const endpoint = 'https://example.invalid/places';
const suggestion = {
  city: 'Київ',
  name: 'Музей',
  category: 'culture',
  address: 'вул. Тестова, 12',
  description: 'Виставка',
  placeContacts: 'https://example.invalid',
  senderContact: '',
};

function loadService(url) {
  process.env.EXPO_PUBLIC_PLACE_SUGGESTION_API_URL = url;
  let submit;
  jest.isolateModules(() => {
    submit = require('../../src/features/places/services/placeSuggestionService').submitPlaceSuggestion;
  });
  return submit;
}

beforeEach(() => {
  jest.spyOn(global, 'fetch').mockRejectedValue(new Error('unexpected request'));
});

afterEach(() => {
  if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_PLACE_SUGGESTION_API_URL;
  else process.env.EXPO_PUBLIC_PLACE_SUGGESTION_API_URL = originalUrl;
  jest.useRealTimers();
});

test('blank configuration uses the demo without sending personal data', async () => {
  const submit = loadService('  ');
  await expect(submit(suggestion)).resolves.toMatchObject({ mode: 'demo' });
  expect(fetch).not.toHaveBeenCalled();
});

test('sends a trimmed payload once and ignores unrelated form fields', async () => {
  const submit = loadService(' ' + endpoint + ' ');
  fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ id: 7 }) });
  const response = await submit({ ...suggestion, name: '  Музей  ', draft: true });
  expect(response).toEqual({ mode: 'api', result: { id: 7 } });
  expect(fetch).toHaveBeenCalledTimes(1);
  const [url, request] = fetch.mock.calls[0];
  expect(url).toBe(endpoint);
  expect(request.method).toBe('POST');
  expect(request.headers['Content-Type']).toBe('application/json');
  expect(JSON.parse(request.body)).toEqual(suggestion);
});

test('distinguishes a rejected submission from a network failure', async () => {
  const submit = loadService(endpoint);
  fetch.mockResolvedValueOnce({ ok: false, status: 400 });
  await expect(submit(suggestion)).rejects.toThrow('request');
  fetch.mockRejectedValueOnce(new Error('offline'));
  await expect(submit(suggestion)).rejects.toThrow('network');
});

test('aborts an unresponsive submission and allows retry', async () => {
  jest.useFakeTimers();
  const submit = loadService(endpoint);
  fetch.mockImplementationOnce((url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(Object.assign(new Error(), { name: 'AbortError' })));
  }));
  const pending = expect(submit(suggestion)).rejects.toThrow('timeout');
  await jest.advanceTimersByTimeAsync(15000);
  await pending;
  expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
  fetch.mockResolvedValueOnce({ ok: true, json: async () => null });
  await expect(submit(suggestion)).resolves.toMatchObject({ mode: 'api' });
});
