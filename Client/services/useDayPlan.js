import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DAY_PLANS_KEY = '@ITStepUserApp:dayPlans:v1';
const LEGACY_DAY_PLAN_KEY = '@ITStepUserApp:dayPlan:v1';

const DEFAULT_VISIT_MINUTES = 60;
const MIN_VISIT_MINUTES = 5;
const MAX_VISIT_MINUTES = 480;

export const getDayPlanStopKey = (city, placeId) =>
  JSON.stringify([String(city), String(placeId)]);

const createPlanId = () =>
  `plan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const getCoordinates = (place) => {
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

const normalizeStop = (stop) => {
  if (
    !stop ||
    typeof stop.city !== 'string' ||
    !stop.city.trim() ||
    stop.placeId === undefined ||
    stop.placeId === null
  ) {
    return null;
  }

  const visitMinutes = Number.parseInt(stop.visitMinutes, 10);

  return {
    city: stop.city.trim(),
    placeId: String(stop.placeId),
    name: typeof stop.name === 'string' && stop.name.trim()
      ? stop.name
      : 'Місце без назви',
    address: typeof stop.address === 'string' ? stop.address : '',
    photo: typeof stop.photo === 'string' ? stop.photo : null,
    coordinates: getCoordinates(stop),
    visitMinutes: Number.isFinite(visitMinutes)
      ? Math.min(MAX_VISIT_MINUTES, Math.max(MIN_VISIT_MINUTES, visitMinutes))
      : DEFAULT_VISIT_MINUTES,
  };
};

const normalizeStops = (stops) => {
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

const normalizePlan = (plan) => {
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
    id: typeof plan.id === 'string' && plan.id
      ? plan.id
      : createPlanId(),
    title,
    date,
    stops: normalizeStops(plan.stops),
  };
};

const normalizePlans = (value) => {
  if (!Array.isArray(value)) {
    throw new Error('Stored day plans must be an array.');
  }

  const result = [];
  const seenIds = new Set();

  value.forEach((item) => {
    const plan = normalizePlan(item);

    if (!plan || seenIds.has(plan.id)) return;

    seenIds.add(plan.id);
    result.push(plan);
  });

  return result;
};

const loadPlans = async () => {
  const storedPlans = await AsyncStorage.getItem(DAY_PLANS_KEY);

  if (storedPlans !== null) {
    return normalizePlans(JSON.parse(storedPlans));
  }

  const legacyValue = await AsyncStorage.getItem(LEGACY_DAY_PLAN_KEY);

  if (legacyValue === null) {
    return [];
  }

  const legacyStops = JSON.parse(legacyValue);

  if (!Array.isArray(legacyStops)) {
    throw new Error('Legacy day plan must be an array.');
  }

  const stops = normalizeStops(legacyStops);

  if (stops.length === 0) {
    return [];
  }

  return [{
    id: 'legacy-day-plan',
    title: 'Мій план',
    date: null,
    stops,
  }];
};

export default function useDayPlan() {
  const [plans, setPlans] = useState([]);
  const [isReady, setIsReady] = useState(false);
  const [canPersist, setCanPersist] = useState(false);
  const [storageError, setStorageError] = useState(false);

  const plansRef = useRef([]);
  const writeQueueRef = useRef(Promise.resolve());

  const commitPlans = useCallback((updater) => {
    const nextPlans =
      typeof updater === 'function'
        ? updater(plansRef.current)
        : updater;

    plansRef.current = nextPlans;
    setPlans(nextPlans);

    return nextPlans;
  }, []);

  useEffect(() => {
    let isActive = true;

    const restorePlans = async () => {
      try {
        const savedPlans = await loadPlans();

        if (!isActive) return;

        plansRef.current = savedPlans;
        setPlans(savedPlans);
        setCanPersist(true);
        setStorageError(false);
      } catch (error) {
        if (isActive) {
          setCanPersist(false);
          setStorageError(true);
          console.error('Не вдалося завантажити плани:', error);
        }
      } finally {
        if (isActive) {
          setIsReady(true);
        }
      }
    };

    restorePlans();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (!isReady || !canPersist) return;

    const plansToSave = plans;

    writeQueueRef.current = writeQueueRef.current
      .catch(() => undefined)
      .then(() =>
        AsyncStorage.setItem(
          DAY_PLANS_KEY,
          JSON.stringify(plansToSave)
        )
      )
      .then(() => setStorageError(false))
      .catch((error) => {
        setStorageError(true);
        console.error('Не вдалося зберегти плани:', error);
      });
  }, [plans, isReady, canPersist]);

  const createPlan = useCallback(({ title = '', date = '' } = {}) => {
    const normalizedTitle = title.trim();
    const normalizedDate = date.trim();

    if (!normalizedTitle && !normalizedDate) {
      return null;
    }

    const newPlan = {
      id: createPlanId(),
      title: normalizedTitle || `План на ${normalizedDate}`,
      date: normalizedDate || null,
      stops: [],
    };

    commitPlans((current) => [...current, newPlan]);

    return newPlan;
  }, [commitPlans]);

  const deletePlan = useCallback((planId) => {
    commitPlans((current) =>
      current.filter((plan) => plan.id !== planId)
    );
  }, [commitPlans]);

  const addStopToPlan = useCallback((planId, city, place) => {
    if (!planId || !city || !place || place.id == null) {
      return false;
    }

    const stop = normalizeStop({
      city,
      placeId: place.id,
      name: place.name || place.title,
      address: place.address,
      photo: place.photos?.[0] || place.image,
      coordinates: place.coordinates,
      visitMinutes: DEFAULT_VISIT_MINUTES,
    });

    if (!stop) return false;

    const key = getDayPlanStopKey(stop.city, stop.placeId);
    let added = false;

    commitPlans((current) =>
      current.map((plan) => {
        if (plan.id !== planId) return plan;

        const alreadyExists = plan.stops.some(
          (item) =>
            getDayPlanStopKey(item.city, item.placeId) === key
        );

        if (alreadyExists) return plan;

        added = true;

        return {
          ...plan,
          stops: [...plan.stops, stop],
        };
      })
    );

    return added;
  }, [commitPlans]);

  const removeStopFromPlan = useCallback((planId, city, placeId) => {
    const key = getDayPlanStopKey(city, placeId);

    commitPlans((current) =>
      current.map((plan) =>
        plan.id !== planId
          ? plan
          : {
            ...plan,
            stops: plan.stops.filter(
              (stop) =>
                getDayPlanStopKey(stop.city, stop.placeId) !== key
            ),
          }
      )
    );
  }, [commitPlans]);

  const moveStopInPlan = useCallback(
    (planId, city, placeId, direction) => {
      if (direction !== -1 && direction !== 1) return;

      const key = getDayPlanStopKey(city, placeId);

      commitPlans((current) =>
        current.map((plan) => {
          if (plan.id !== planId) return plan;

          const index = plan.stops.findIndex(
            (stop) =>
              getDayPlanStopKey(stop.city, stop.placeId) === key
          );

          const nextIndex = index + direction;

          if (
            index < 0 ||
            nextIndex < 0 ||
            nextIndex >= plan.stops.length
          ) {
            return plan;
          }

          const nextStops = [...plan.stops];

          [nextStops[index], nextStops[nextIndex]] = [
            nextStops[nextIndex],
            nextStops[index],
          ];

          return { ...plan, stops: nextStops };
        })
      );
    },
    [commitPlans]
  );

  const updateVisitMinutesInPlan = useCallback(
    (planId, city, placeId, value) => {
      const minutes = Number.parseInt(value, 10);

      if (!Number.isFinite(minutes)) return;

      const key = getDayPlanStopKey(city, placeId);

      commitPlans((current) =>
        current.map((plan) =>
          plan.id !== planId
            ? plan
            : {
              ...plan,
              stops: plan.stops.map((stop) =>
                getDayPlanStopKey(stop.city, stop.placeId) === key
                  ? {
                    ...stop,
                    visitMinutes: Math.min(
                      MAX_VISIT_MINUTES,
                      Math.max(MIN_VISIT_MINUTES, minutes)
                    ),
                  }
                  : stop
              ),
            }
        )
      );
    },
    [commitPlans]
  );

  return {
    plans,
    isReady,
    storageError,

    createPlan,
    deletePlan,
    addStopToPlan,
    removeStopFromPlan,
    moveStopInPlan,
    updateVisitMinutesInPlan,
  };
}