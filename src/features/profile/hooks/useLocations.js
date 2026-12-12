import { useCallback, useEffect, useState } from "react";
import { getLocations } from "../api";

// Loaded once per page load and shared by every AddressSelect.
let cache = null;
let pending = null;

function loadLocations() {
  if (cache) return Promise.resolve(cache);
  if (!pending) {
    pending = getLocations()
      .then((tree) => {
        cache = tree;
        return tree;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

/** `{ divisions, loading, error, retry }`; divisions is `[]` until loaded. */
export default function useLocations() {
  const [divisions, setDivisions] = useState(() => cache ?? []);
  const [loading, setLoading] = useState(() => !cache);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (cache) return;
    let active = true;
    loadLocations()
      .then((tree) => {
        if (!active) return;
        setDivisions(tree);
        setError(false);
      })
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setLoading(true);
    setError(false);
    setAttempt((n) => n + 1);
  }, []);

  return { divisions, loading, error, retry };
}
