import { getApiBaseUrl } from '../../../shared/api/apiConfig';

export async function getWeatherData(city, signal) {
  const response = await fetch(
    `${getApiBaseUrl()}/weather/?city=${encodeURIComponent(city)}`,
    { signal }
  );
  if (!response.ok) {
    throw new Error('Погода тимчасово недоступна.');
  }

  const { temperature, humidity, windSpeed, icon, description } = await response.json();
  if (![temperature, humidity, windSpeed].every(Number.isFinite)) {
    throw new Error('Отримано неповні дані про погоду.');
  }

  const degrees = Math.round(temperature);
  return {
    temp: `${degrees > 0 ? '+' : ''}${degrees}°C`,
    humidity: `${humidity}%`,
    wind: `${Math.round(windSpeed * 3.6)} км/год`,
    icon,
    description,
  };
}
