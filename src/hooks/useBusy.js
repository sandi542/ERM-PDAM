import { useState, useRef, useCallback } from 'react';

// Kunci aksi async (mis. hashing password) agar klik ganda tidak memproses dua kali
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const lockRef = useRef(false);

  const runBusy = useCallback(async (fn) => {
    if (lockRef.current) return undefined;
    lockRef.current = true;
    setBusy(true);
    try {
      return await fn();
    } finally {
      lockRef.current = false;
      setBusy(false);
    }
  }, []);

  return [busy, runBusy];
}
