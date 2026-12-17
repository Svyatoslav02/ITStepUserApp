import AsyncStorage from '@react-native-async-storage/async-storage';

export class CorruptCollectionError extends Error {}
export class BackupError extends Error {}

// A failed getItem must never be treated as an empty or corrupt collection.
export async function decodeCollection(key, raw, isValid, recover) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }

  if (isValid(parsed)) return parsed;
  if (!recover) throw new CorruptCollectionError();

  // Keep the original bytes before the caller salvages any usable entries.
  // If the backup fails, propagate the error and leave the original untouched.
  try {
    await AsyncStorage.setItem(`${key}:backup:${Date.now()}`, raw);
  } catch {
    throw new BackupError();
  }
  return parsed;
}
