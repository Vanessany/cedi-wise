import { useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import { 
  registerForPushNotifications, 
  handleNotificationTap,
  cancelAllNotifications,
  scheduleMorningCheckin,
  scheduleNightCheckin,
  scheduleWindfallReminder
} from '../services/notifications';
import { useUserStore } from '../store/userStore';
import { useBudgetStore } from '../store/budgetStore';

export const useNotifications = () => {
  const [permissionGranted, setPermissionGranted] = useState(false);
  const user = useUserStore(state => state.user);
  const { dailyBudget, monthRemaining, daysRemaining } = useBudgetStore();

  useEffect(() => {
    const setup = async () => {
      const token = await registerForPushNotifications();
      setPermissionGranted(!!token);
      
      if (token && user) {
        // Initial scheduling or rescheduling
        await cancelAllNotifications();
        
        // Schedule basics
        await scheduleMorningCheckin(
          user.name, 
          dailyBudget, 
          daysRemaining, 
          monthRemaining, 
          user.current_streak || 0,
          user.personality
        );
        
        await scheduleNightCheckin(0, dailyBudget); // 0 spent as default
        await scheduleWindfallReminder();
        
        // You could also schedule allowance day and others here if user.allowance_day is set
      }
    };

    setup();

    // Listener for notification taps
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      handleNotificationTap(response);
    });

    return () => subscription.remove();
  }, [user?.id]);

  const requestPermission = async (): Promise<boolean> => {
    const { status } = await Notifications.requestPermissionsAsync();
    const granted = status === 'granted';
    if (granted) {
      await registerForPushNotifications();
    }
    setPermissionGranted(granted);
    return granted;
  };

  return {
    permissionGranted,
    requestPermission,
  };
};
