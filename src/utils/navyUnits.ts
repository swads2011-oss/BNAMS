import { DEFAULT_NAVY_UNITS } from '../data/initialData';

const STORAGE_KEY = 'bn_saved_units';

export function getSavedNavyUnits(): string[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Merge stored custom units with default units to ensure all defaults exist
        const merged = Array.from(new Set([...parsed, ...DEFAULT_NAVY_UNITS]));
        return merged;
      }
    }
  } catch (e) {
    console.error('Error loading saved navy units:', e);
  }
  return DEFAULT_NAVY_UNITS;
}

export function saveNewNavyUnit(newUnitName: string): string[] {
  const trimmed = newUnitName.trim();
  if (!trimmed) return getSavedNavyUnits();

  const current = getSavedNavyUnits();
  // Check if exists case-insensitively
  const exists = current.some((u) => u.toLowerCase() === trimmed.toLowerCase());
  if (!exists) {
    const updated = [trimmed, ...current];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Error storing new navy unit:', e);
    }
    return updated;
  }
  return current;
}

export function deleteSavedNavyUnit(unitName: string): string[] {
  const current = getSavedNavyUnits();
  const updated = current.filter((u) => u !== unitName);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Error deleting navy unit:', e);
  }
  return updated.length > 0 ? updated : DEFAULT_NAVY_UNITS;
}

export function resetNavyUnitsToDefault(): string[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Error resetting navy units:', e);
  }
  return DEFAULT_NAVY_UNITS;
}
