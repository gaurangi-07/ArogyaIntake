import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure how notifications should behave when app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const notificationService = {
  // Request notification permissions with clear explanation
  requestPermissions: async () => {
    try {
      if (Platform.OS === 'web') return true;

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      return finalStatus === 'granted';
    } catch (e) {
      console.warn('Error requesting notification permissions:', e);
      return false;
    }
  },

  // Trigger an OS-level local notification
  sendLocalNotification: async ({ title, body, data = {} }) => {
    try {
      if (Platform.OS === 'web') {
        // Fallback for web notification API if available
        if (typeof window !== 'undefined' && 'Notification' in window) {
          if (Notification.permission === 'granted') {
            new Notification(title, { body });
          } else if (Notification.permission !== 'denied') {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
              new Notification(title, { body });
            }
          }
        }
        return;
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null, // deliver immediately
      });
    } catch (e) {
      console.warn('Error scheduling local notification:', e);
    }
  },

  // Setup response listener for tap-to-screen deep-linking
  setupNotificationResponseListener: (navigationRef) => {
    try {
      const subscription = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          const data = response.notification.request.content.data;
          if (data?.reportId && navigationRef?.current) {
            navigationRef.current.navigate('ReportDetail', { reportId: data.reportId });
          }
        }
      );
      return () => subscription.remove();
    } catch (e) {
      console.warn('Error setting notification response listener:', e);
      return () => {};
    }
  },
};
