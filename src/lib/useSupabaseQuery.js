import { useEffect, useState } from 'react';

const QUERY_TIMEOUT_MS = 10000;

export function useSupabaseQuery(fetcher) {
  const [state, setState] = useState({ data: null, error: false, loading: true });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    const timeoutId = setTimeout(() => {
      if (!active) return;
      active = false;
      setState({ data: null, error: true, loading: false });
    }, QUERY_TIMEOUT_MS);

    Promise.resolve()
      .then(() => fetcher())
      .then(({ data, error }) => {
        if (!active) return;
        clearTimeout(timeoutId);
        const valid = !error && Array.isArray(data);
        setState({ data: valid ? data : null, error: !valid, loading: false });
      })
      .catch(() => {
        if (!active) return;
        clearTimeout(timeoutId);
        setState({ data: null, error: true, loading: false });
      });

    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [fetcher, reloadKey]);

  const retry = () => {
    setState({ data: null, error: false, loading: true });
    setReloadKey(k => k + 1);
  };

  return { ...state, retry };
}
