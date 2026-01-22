/**
 * User Settings Management
 * Handles persistent user preferences stored in localStorage
 */

export const STORAGE_KEYS = {
  DEFAULT_REGION: 'jepx-default-region',
  DEFAULT_DATE_RANGE: 'jepx-default-date-range',
} as const;

const DEFAULT_VALUES = {
  [STORAGE_KEYS.DEFAULT_REGION]: 'kyushu',
  [STORAGE_KEYS.DEFAULT_DATE_RANGE]: '30',
} as const;

export type DefaultRegion = 'hokkaido' | 'tohoku' | 'tokyo' | 'chuubu' | 'hokuriku' | 'kansai' | 'chuugoku' | 'shikoku' | 'kyushu';

/**
 * Get the default region from localStorage
 */
export function getDefaultRegion(): DefaultRegion {
  if (typeof window === 'undefined') {
    return DEFAULT_VALUES[STORAGE_KEYS.DEFAULT_REGION] as DefaultRegion;
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEYS.DEFAULT_REGION);
    if (stored && isValidRegion(stored)) {
      return stored as DefaultRegion;
    }
  } catch (error) {
    console.error('Error reading default region from localStorage:', error);
  }

  return DEFAULT_VALUES[STORAGE_KEYS.DEFAULT_REGION] as DefaultRegion;
}

/**
 * Set the default region in localStorage
 */
export function setDefaultRegion(region: string): void {
  if (typeof window === 'undefined') return;

  try {
    if (isValidRegion(region)) {
      localStorage.setItem(STORAGE_KEYS.DEFAULT_REGION, region);
    } else {
      console.warn(`Invalid region: ${region}`);
    }
  } catch (error) {
    console.error('Error writing default region to localStorage:', error);
  }
}

/**
 * Get the default date range from localStorage
 */
export function getDefaultDateRange(): string {
  if (typeof window === 'undefined') {
    return DEFAULT_VALUES[STORAGE_KEYS.DEFAULT_DATE_RANGE];
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEYS.DEFAULT_DATE_RANGE);
    if (stored) {
      return stored;
    }
  } catch (error) {
    console.error('Error reading default date range from localStorage:', error);
  }

  return DEFAULT_VALUES[STORAGE_KEYS.DEFAULT_DATE_RANGE];
}

/**
 * Set the default date range in localStorage
 */
export function setDefaultDateRange(days: string): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEYS.DEFAULT_DATE_RANGE, days);
  } catch (error) {
    console.error('Error writing default date range to localStorage:', error);
  }
}

/**
 * Validate if a string is a valid region
 */
function isValidRegion(region: string): boolean {
  const validRegions = ['hokkaido', 'tohoku', 'tokyo', 'chuubu', 'hokuriku', 'kansai', 'chuugoku', 'shikoku', 'kyushu'];
  return validRegions.includes(region);
}
