import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackupError, CorruptCollectionError } from './readCollection';

// null means we cannot safely edit yet, distinct from a successfully loaded [] or {}.
export default function useStoredCollection(load, save) {
  const [value, setValue] = useState(null);
  const [error, setError] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const current = useRef(null);
  const writes = useRef(Promise.resolve());
  const generation = useRef(0);
  const retryInProgress = useRef(false);

  const persist = useCallback((snapshot) => {
    const request = generation.current;
    writes.current = writes.current.then(async () => {
      try {
        await save(snapshot);
        if (generation.current === request && current.current === snapshot) {
          setError(null);
        }
      } catch {
        if (generation.current === request && current.current === snapshot) {
          setError('write');
        }
      }
    });
    return writes.current;
  }, [save]);

  const restore = useCallback(async (recover = false) => {
    const request = ++generation.current;
    try {
      const { data, needsSave } = await load(recover);
      if (generation.current !== request) return;
      current.current = data;
      setValue(data);
      setError(null);
      if (needsSave) await persist(data);
    } catch (cause) {
      if (generation.current !== request) return;
      console.error('Не вдалося прочитати локальні дані.');
      if (cause instanceof BackupError) setError('backup');
      else setError(cause instanceof CorruptCollectionError ? 'corrupt' : 'read');
    }
  }, [load, persist]);

  useEffect(() => {
    restore();
    return () => { generation.current += 1; };
  }, [restore]);

  const update = useCallback((updater) => {
    if (current.current === null) return false;
    const next = updater(current.current);
    if (next !== current.current) {
      current.current = next;
      setValue(next);
      persist(next);
    }
    return true;
  }, [persist]);

  const retry = useCallback(async () => {
    if (!error || retryInProgress.current) return;
    retryInProgress.current = true;
    setRetrying(true);
    try {
      // Never reload stale data over edits made before a failed write.
      if (current.current !== null) await persist(current.current);
      else await restore(error === 'corrupt' || error === 'backup');
    } finally {
      retryInProgress.current = false;
      setRetrying(false);
    }
  }, [error, persist, restore]);

  const storage = useMemo(() => ({
    error, retry, retrying, blocked: value === null,
  }), [error, retry, retrying, value]);

  return { value, update, storage, isReady: value !== null || error !== null };
}
