// Utility functions for formatting data

/**
 * Format bytes to human readable size
 * @param bytes - Size in bytes
 * @returns Formatted size string (e.g., "4.8 GB", "1.2 MB")
 */
export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  
  const k = 1000; // Use decimal units to match Docker Hub (SI standard)
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  // Use 2 decimal places to match Docker Hub's precision
  const value = bytes / Math.pow(k, i);
  return parseFloat(value.toFixed(2)) + ' ' + sizes[i];
};

/**
 * Format date to relative time
 * @param dateString - ISO date string
 * @returns Relative time string (e.g., "2 days ago", "1 month ago")
 */
export const formatRelativeTime = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)} months ago`;
  return `${Math.floor(diffInSeconds / 31536000)} years ago`;
};

/**
 * Format date to readable format
 * @param dateString - ISO date string
 * @returns Formatted date string (e.g., "Aug 6, 2025")
 */
export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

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