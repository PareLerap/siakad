"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

// Memuat data dari fungsi async. `reload()` memuat ulang tanpa efek samping di dalam effect.
export function useResource(loader) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    loader()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((err) => alive && setState({ data: null, error: err.message, loading: false }));
    return () => {
      alive = false;
    };
  }, [loader, version]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setVersion((v) => v + 1);
  }, []);

  return { ...state, reload };
}

// State yang disimpan di localStorage (aman untuk hydration).
const subs = new Set();
export function useStored(key, initial) {
  const value = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => {
      try {
        return window.localStorage.getItem(key) ?? initial;
      } catch {
        return initial;
      }
    },
    () => initial
  );
  const set = useCallback(
    (v) => {
      try {
        window.localStorage.setItem(key, v);
      } catch {
        /* storage tidak tersedia */
      }
      subs.forEach((cb) => cb());
    },
    [key]
  );
  return [value, set];
}
