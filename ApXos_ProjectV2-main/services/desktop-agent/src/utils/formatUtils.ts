// Utility functions for formatting data

/**
 * Get short display ID from UUID (first 8 characters)
 * @param uuid - Full UUID string
 * @returns Short ID string (e.g., "b6c0dd0a" from "b6c0dd0a-6bd8-4940-893d-7b279bd1a2d2")
 */
export const getShortRentalId = (uuid: string): string => {
  if (!uuid) return '';
  // Extract first 8 characters before the first hyphen
  return uuid.substring(0, 8);
};

