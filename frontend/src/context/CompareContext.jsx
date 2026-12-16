import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'trip4u-compare';
const MAX_ITEMS = 3;

const CompareContext = createContext(null);

function loadItems() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

export function CompareProvider({ children }) {
  const [items, setItems] = useState(loadItems);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage can be unavailable (private mode); compare still works for this visit.
    }
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      has: (id) => items.some((tour) => tour.id === id),
      toggle: (tour) =>
        setItems((prev) => {
          if (prev.some((item) => item.id === tour.id)) {
            return prev.filter((item) => item.id !== tour.id);
          }
          return prev.length >= MAX_ITEMS ? prev : [...prev, tour];
        }),
      clear: () => setItems([]),
    }),
    [items],
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  return useContext(CompareContext);
}
