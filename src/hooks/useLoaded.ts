import { useEffect, useState } from "react";

/**
 * Loads something for a key, such as a verse. While the key changes, nothing from the
 * previous one is returned. The loader has to be the same function on every render.
 */
export function useLoaded<T>(key: string, load: (key: string) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${key}:${attempt}`;
  const [result, setResult] = useState<{ requestKey: string; value: T | null } | null>(null);

  useEffect(() => {
    let isCurrent = true;
    const finish = (value: T | null) => isCurrent && setResult({ requestKey, value });
    load(key).then(finish, () => finish(null));
    return () => {
      isCurrent = false;
    };
  }, [key, load, requestKey]);

  const current = result?.requestKey === requestKey ? result : null;
  return {
    value: current?.value ?? null,
    isFailed: current !== null && current.value === null,
    retry: () => setAttempt((n) => n + 1),
  };
}
