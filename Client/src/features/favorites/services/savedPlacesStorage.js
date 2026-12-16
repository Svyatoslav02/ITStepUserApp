import AsyncStorage from '@react-native-async-storage/async-storage';

const SAVED_PLACES_KEY = '@ITStepUserApp:savedPlaces:v1';
const SAVED_PLACES_BY_CITY_KEY = '@ITStepUserApp:savedPlacesByCity:v2';

const isValidId = (id) =>
    (typeof id === 'string' && id.trim().length > 0) ||
    (typeof id === 'number' && Number.isFinite(id));

    
export const loadSavedPlaceIds = async () => {
    const storedPlaces = await AsyncStorage.getItem(SAVED_PLACES_KEY);

    if (!storedPlaces) {
        return [];
    }

    let parsedPlaces;

    try {
        parsedPlaces = JSON.parse(storedPlaces);
    } catch (error) {
        console.warn('Некоректні дані збережених місць:', error);
        return [];
    }

    if (!Array.isArray(parsedPlaces)) {
        return [];
    }

    return [...new Set(parsedPlaces.filter(isValidId))];
};


export const saveSavedPlaceIds = async (placeIds) => {
    const uniqueIds = [...new Set(placeIds)].filter(isValidId);

    await AsyncStorage.setItem(
        SAVED_PLACES_KEY,
        JSON.stringify(uniqueIds)
    );
};

const normalizeCityCollections = (collections) => Object.fromEntries(
    Object.entries(collections || {})
        .filter(([city]) => typeof city === 'string' && city.trim())
        .map(([city, placeIds]) => [city, [...new Set(Array.isArray(placeIds) ? placeIds.filter(isValidId) : [])]])
);

export const loadSavedPlacesByCity = async () => {
    const storedCollections = await AsyncStorage.getItem(SAVED_PLACES_BY_CITY_KEY);
    if (!storedCollections) return {};

    try {
        const parsedCollections = JSON.parse(storedCollections);
        if (!parsedCollections || Array.isArray(parsedCollections) || typeof parsedCollections !== 'object') {
            return {};
        }
        return normalizeCityCollections(parsedCollections);
    } catch (error) {
        console.warn('Некоректні дані обраних місць за містами:', error);
        return {};
    }
};

export const saveSavedPlacesByCity = async (collections) => {
    await AsyncStorage.setItem(
        SAVED_PLACES_BY_CITY_KEY,
        JSON.stringify(normalizeCityCollections(collections))
    );
};
