import { MainNavigationPage, ConsumerNavigationPage, AdminNavigationPage } from '../types/sidebar.types';

// Consumer navigation pages
export const CONSUMER_NAVIGATION_PAGES: ConsumerNavigationPage[] = ['search', 'rentals', 'billing'];

// Admin navigation pages
export const ADMIN_NAVIGATION_PAGES: AdminNavigationPage[] = ['templates', 'accounts', 'machines', 'all-rentals'];

// All main navigation pages
export const MAIN_NAVIGATION_PAGES: MainNavigationPage[] = [...CONSUMER_NAVIGATION_PAGES, ...ADMIN_NAVIGATION_PAGES];

// Utility pages that only change secondary sidebar content
export const UTILITY_PAGES: string[] = ['notifications', 'info', 'settings'];

/**
 * Extract the dashboard page from the current pathname
 * @param pathname - The current pathname (e.g., "/dashboard/search" or "/dashboard/admin/accounts")
 * @returns The page name or null if not a dashboard page
 */
export const getDashboardPageFromPath = (pathname: string): string | null => {
  const pathSegments = pathname.split('/');
  if (pathSegments[1] === 'dashboard' && pathSegments[2]) {
    // Handle admin routes: /dashboard/admin/accounts -> accounts
    if (pathSegments[2] === 'admin' && pathSegments[3]) {
      return pathSegments[3];
    }
    // Handle consumer routes: /dashboard/search -> search
    return pathSegments[2];
  }
  return null;
};

/**
 * Check if a page is a main navigation page
 * @param page - The page name to check
 * @returns True if it's a main navigation page
 */
export const isMainNavigationPage = (page: string): page is MainNavigationPage => {
  return MAIN_NAVIGATION_PAGES.includes(page as MainNavigationPage);
};

/**
 * Check if a page is a consumer navigation page
 * @param page - The page name to check
 * @returns True if it's a consumer navigation page
 */
export const isConsumerNavigationPage = (page: string): page is ConsumerNavigationPage => {
  return CONSUMER_NAVIGATION_PAGES.includes(page as ConsumerNavigationPage);
};

/**
 * Check if a page is an admin navigation page
 * @param page - The page name to check
 * @returns True if it's an admin navigation page
 */
export const isAdminNavigationPage = (page: string): page is AdminNavigationPage => {
  return ADMIN_NAVIGATION_PAGES.includes(page as AdminNavigationPage);
};

/**
 * Check if a page is a utility page
 * @param page - The page name to check
 * @returns True if it's a utility page
 */
export const isUtilityPage = (page: string): boolean => {
  return UTILITY_PAGES.includes(page);
};

/**
 * Get the current page for primary sidebar highlighting
 * @param pathname - The current pathname
 * @returns The current main navigation page
 */
export const getCurrentPage = (pathname: string): MainNavigationPage => {
  const dashboardPage = getDashboardPageFromPath(pathname);
  
  if (dashboardPage && isMainNavigationPage(dashboardPage)) {
    return dashboardPage;
  }
  
  return 'search'; // Default to search
};
