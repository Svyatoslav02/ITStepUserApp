import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

import {
    DEFAULT_VISIT_MINUTES,
    MIN_VISIT_MINUTES,
    MAX_VISIT_MINUTES,
    createPlanId,
    getDayPlanStopKey,
    normalizeStop,
} from '../utils/dayPlanUtils';

import {
    loadDayPlans,
    saveDayPlans,
} from '../services/dayPlansStorage';

export default function useDayPlans() {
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
                const savedPlans = await loadDayPlans();

                if (!isActive) return;

                plansRef.current = savedPlans;
                setPlans(savedPlans);
                setCanPersist(true);
                setStorageError(false);
            } catch (error) {
                if (isActive) {
                    setCanPersist(false);
                    setStorageError(true);

                    console.error(
                        'Не вдалося завантажити плани:',
                        error
                    );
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
            .then(() => saveDayPlans(plansToSave))
            .then(() => setStorageError(false))
            .catch((error) => {
                setStorageError(true);

                console.error(
                    'Не вдалося зберегти плани:',
                    error
                );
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

    const removeStopFromPlan = useCallback(
        (planId, city, placeId) => {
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
        },
        [commitPlans]
    );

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

                    return {
                        ...plan,
                        stops: nextStops,
                    };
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