import { useState } from "react";

/** A small choice that is remembered on this device. Anything unknown counts as the first option. */
export function useSavedChoice<T extends string>(storageKey: string, options: readonly T[]) {
  const [choice, setChoice] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return options.find((option) => option === saved) ?? options[0];
    } catch {
      return options[0];
    }
  });

  const choose = (next: T) => {
    setChoice(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // Only affects what is chosen next time
    }
  };
  return [choice, choose] as const;
}
