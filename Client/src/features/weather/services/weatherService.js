const API_KEY = process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY;

export const isWeatherApiConfigured = () => Boolean(API_KEY);

export const isValidWeatherCoordinates = (coordinates) => (
  coordinates &&
  Number.isFinite(Number(coordinates.latitude)) &&
  Number.isFinite(Number(coordinates.longitude))
);

const buildWeatherUrl = ({ latitude, longitude }) => {
  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    appid: API_KEY,
    units: 'metric',
    lang: 'uk',
  });

  return `https://api.openweathermap.org/data/2.5/weather?${params.toString()}`;
};

const toWeatherViewModel = (data) => {
  const temperature = data?.main?.temp;
  const humidity = data?.main?.humidity;
  const windSpeed = data?.wind?.speed;
  const weather = data?.weather?.[0];

  if (
    !Number.isFinite(temperature) ||
    !Number.isFinite(humidity) ||
    !Number.isFinite(windSpeed) ||
    !weather
  ) {
    throw new Error('Отримано неповні дані про погоду');
  }

  return {
    temp: `${Math.round(temperature) > 0 ? '+' : ''}${Math.round(temperature)}°C`,
    humidity: `${humidity}%`,
    wind: `${Math.round(windSpeed * 3.6)} км/год`,
    icon: weather.icon,
    description: weather.description,
  };
};

export async function getWeatherData(coordinates, signal) {
  const response = await fetch(
    buildWeatherUrl(coordinates),
    { signal }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.message || 'Не вдалося отримати дані про погоду'
    );
  }

  return toWeatherViewModel(data);
}