// Keep automatically named plans readable in either language, without changing stored titles.
export function displayPlanTitle(plan, tr) {
  if (plan?.date && plan.title === `План на ${plan.date}`) return `${tr('План на')} ${plan.date}`;
  return plan?.title === 'Мій план' ? tr('Мій план') : plan?.title;
}

export const DEFAULT_VISIT_MINUTES = 60;
export const MIN_VISIT_MINUTES = 5;
export const MAX_VISIT_MINUTES = 480;

export const getDayPlanStopKey = (city, placeId) =>
  JSON.stringify([String(city), String(placeId)]);

export const createPlanId = () =>
  `plan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const getCoordinates = (place) => {
  const coordinates = place?.coordinates;

  const latitude = coordinates?.latitude ?? place?.latitude;
  const longitude = coordinates?.longitude ?? place?.longitude;

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return { latitude, longitude };
};

export const normalizeStop = (stop) => {
  if (
    !stop ||
    typeof stop.city !== 'string' ||
    !stop.city.trim() ||
    (!Number.isFinite(stop.placeId) &&
      !(typeof stop.placeId === 'string' && stop.placeId.trim()))
  ) {
    return null;
  }

  const visitMinutes = typeof stop.visitMinutes === 'string'
    ? Number.parseInt(stop.visitMinutes, 10)
    : stop.visitMinutes;

  return {
    city: stop.city.trim(),
    placeId: String(stop.placeId),
    name:
      typeof stop.name === 'string' && stop.name.trim()
        ? stop.name
        : 'Місце без назви',
    address: typeof stop.address === 'string' ? stop.address : '',
    photo: typeof stop.photo === 'string' ? stop.photo : null,
    coordinates: getCoordinates(stop),
    visitMinutes: Number.isFinite(visitMinutes)
      ? Math.min(
          MAX_VISIT_MINUTES,
          Math.max(MIN_VISIT_MINUTES, visitMinutes)
        )
      : DEFAULT_VISIT_MINUTES,
  };
};

export const normalizeStops = (stops) => {
  const result = [];
  const seen = new Set();

  (Array.isArray(stops) ? stops : []).forEach((item) => {
    const stop = normalizeStop(item);

    if (!stop) return;

    const key = getDayPlanStopKey(stop.city, stop.placeId);

    if (seen.has(key)) return;

    seen.add(key);
    result.push(stop);
  });

  return result;
};

export const normalizePlan = (plan) => {
  if (!plan || typeof plan !== 'object') return null;

  const date =
    typeof plan.date === 'string' && plan.date.trim()
      ? plan.date.trim()
      : null;

  const title =
    typeof plan.title === 'string' && plan.title.trim()
      ? plan.title.trim()
      : date
        ? `План на ${date}`
        : 'Мій план';

  return {
    id:
      typeof plan.id === 'string' && plan.id
        ? plan.id
        : createPlanId(),
    title,
    date,
    stops: normalizeStops(plan.stops),
  };
};

export const normalizePlans = (value) => {
  if (!Array.isArray(value)) {
    throw new Error('Stored day plans must be an array.');
  }

  const result = [];
  const seenIds = new Set();

  value.forEach((item) => {
    const plan = normalizePlan(item);

    if (!plan) return;
    if (seenIds.has(plan.id)) plan.id = createPlanId();

    seenIds.add(plan.id);
    result.push(plan);
  });

  return result;
};
