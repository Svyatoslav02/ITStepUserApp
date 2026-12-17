export function getApiBaseUrl() {
  const baseUrl = process.env.EXPO_PUBLIC_CITY_API_URL?.trim().replace(/\/+$/, '');
  if (!baseUrl) {
    throw new Error('Адресу сервера не налаштовано. Вкажіть EXPO_PUBLIC_CITY_API_URL у Client/.env.');
  }
  return baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
}
