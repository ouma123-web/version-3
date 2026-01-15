// Consumer navigation pages
export type ConsumerNavigationPage = 'search' | 'rentals' | 'billing';

// Admin navigation pages
export type AdminNavigationPage = 'templates' | 'accounts' | 'machines' | 'all-rentals';

// All main navigation pages
export type MainNavigationPage = ConsumerNavigationPage | AdminNavigationPage;

// Utility pages that only change secondary sidebar content
export type UtilityPage = 'notifications' | 'info' | 'settings';

// All pages that have secondary sidebar content (excluding billing)
export type PageWithSecondaryContent = Exclude<MainNavigationPage, 'billing'> | UtilityPage;

// All possible sidebar items (including logout)
export type SidebarItem = PageWithSecondaryContent | 'logout';

// Navigation state
export interface NavigationState {
  activeItem: PageWithSecondaryContent;
  currentPage: MainNavigationPage;
  isSecondaryCollapsed: boolean;
}
