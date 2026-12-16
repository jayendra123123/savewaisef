import { createNavigationContainerRef } from '@react-navigation/native';
import { validCalendarDate } from '../utils/calendarDate';

export const navigationRef = createNavigationContainerRef<any>();

/**
 * Opens the screen a notification points to. `screen` values come from the backend
 * (SCREEN_BY_TYPE in notificationService) and are mapped to this app's navigators.
 * Returns false if navigation is not possible yet (e.g. still on the login screen).
 */
export const navigateToNotificationTarget = (data: Record<string, any> | undefined): boolean => {
  if (!navigationRef.isReady()) return false;
  const routeNames: string[] = navigationRef.getRootState()?.routeNames || [];
  if (!routeNames.includes('MainTabs')) return false;

  switch (data?.screen) {
    case 'MarketMonitoring':
      navigationRef.navigate('MarketMonitoring');
      return true;
    case 'TodoList':
      navigationRef.navigate('TodoList', {
        date: validCalendarDate(data.sheetDate || '') ? data.sheetDate : validCalendarDate(data.dueDate || '') ? data.dueDate : undefined,
        todoId: typeof data.todoId === 'string' ? data.todoId : undefined
      });
      return true;
    case 'Budget':
      navigationRef.navigate('MainTabs', { screen: 'Budget' });
      return true;
    default:
      navigationRef.navigate('Notifications');
      return true;
  }
};
