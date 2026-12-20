import { useCallback, useRef, useState } from 'react';

export default function useToast() {
  const [notice, setNotice] = useState(null);
  const sequence = useRef(0);
  const show = useCallback((message, kind = 'error') => {
    setNotice({ id: ++sequence.current, message, kind });
  }, []);
  const dismiss = useCallback((id) => {
    setNotice(current => id === undefined || current?.id === id ? null : current);
  }, []);
  return { notice, show, dismiss };
}
