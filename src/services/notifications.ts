import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from './supabase';
import { User } from '../store/userStore';
import * as Linking from 'expo-linking';
import Constants from 'expo-constants';

// Configure how notifications are handled when the app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const registerForPushNotifications = async (): Promise<string | null> => {
  let token;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
    if (!projectId) {
      console.warn('[Notifications] No projectId found in config. Push tokens may not work in Expo Go.');
    }
    
    token = (await Notifications.getExpoPushTokenAsync({
      projectId: projectId || undefined,
    })).data;
    console.log('[Notifications] Token:', token);

    // Save token to user profile if available
    const { data: { user } } = await supabase.auth.getUser();
    if (user && token) {
      await supabase.from('users').update({ push_token: token }).eq('id', user.id);
    }
  } catch (e) {
    console.warn('[Notifications] Error getting token:', e);
  }

  return token || null;
};

export const scheduleMorningCheckin = async (name: string, dailyBudget: number, daysLeft: number, remaining: number, streak: number, personality: string) => {
  const messages = [
    `Your daily budget is GH₵${dailyBudget}. What's the plan today?`,
    `Day ${30 - daysLeft} of the month. You have ₵${remaining} left. Let's be smart!`,
    `🔥 ${streak}-day streak! Keep it going today!`,
    `${personality === 'ama' ? 'Chale!' : personality === 'auntie_akosua' ? 'My child,' : 'Leader,'} Ready to win today?`
  ];
  
  const body = messages[Math.floor(Math.random() * messages.length)];

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `🌅 Good morning, ${name}!`,
      body,
      data: { type: 'morning_checkin' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      hour: 8,
      minute: 0,
      repeats: true,
    },
  });
};

export const scheduleNightCheckin = async (todaySpent: number, dailyBudget: number) => {
  const messages = [
    `You spent GH₵${todaySpent}. How do you feel about today?`,
    `Time to check in! Did you stay under ₵${dailyBudget}?`,
    "Quick night review — it takes 30 seconds! 🌟"
  ];

  const body = messages[Math.floor(Math.random() * messages.length)];

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "🌙 How was today?",
      body,
      data: { type: 'night_checkin' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      hour: 21,
      minute: 0,
      repeats: true,
    },
  });
};

export const scheduleMidMonthWarning = async (percent: number, remainingDays: number, remainingBudget: number) => {
  const isOver = percent > 60;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "📊 Mid-Month Check",
      body: `You've used ${percent}% of your budget. ${remainingDays} days left. ${isOver ? 'Time to slow down!' : 'Looking good!'}`,
      data: { type: 'mid_month' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      day: 15,
      hour: 10,
      minute: 0,
      repeats: true,
    },
  });
};

export const scheduleAllowanceDay = async (day: number, allowance: number) => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "💰 Allowance Day!",
      body: `GH₵${allowance} received! Open Cedi Wise to set up this month's budget. Let's make it an A+ month! 🌟`,
      data: { type: 'allowance_day' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      day,
      hour: 9,
      minute: 0,
      repeats: true,
    },
  });
};

export const scheduleWeeklyEnvelopeReminder = async (weeklyBudget: number, lastWeekPerformance: string) => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "📬 New Week, New Envelope!",
      body: `This week's budget: GH₵${weeklyBudget}. ${lastWeekPerformance}`,
      data: { type: 'weekly_envelope' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      weekday: 2, // Monday
      hour: 8,
      minute: 30,
      repeats: true,
    },
  });
};

export const scheduleInvestmentMaturity = async (type: string, amount: number, date: Date) => {
  const triggerDate = new Date(date);
  triggerDate.setDate(triggerDate.getDate() - 3);
  triggerDate.setHours(10, 0, 0, 0);

  if (triggerDate < new Date()) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "📈 Investment Maturing Soon!",
      body: `Your ${type} (₵${amount}) matures in 3 days. Open the app to decide: reinvest or withdraw?`,
      data: { type: 'investment_maturity' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });
};

export const scheduleWindfallReminder = async () => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "💝 Any surprise money?",
      body: "Has anyone sent you money? Paid you back? Even GH₵10 counts when you split it smart!",
      data: { type: 'windfall_reminder' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 60 * 60 * 24 * 14,
      repeats: true,
    },
  });
};

export const scheduleSurvivalModeAlert = async (remaining: number, days: number, daily: number) => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "🚨 SURVIVAL MODE ACTIVATED",
      body: `Only GH₵${remaining} for ${days} days (₵${daily}/day). Open the app for your survival plan!`,
      data: { type: 'survival_mode' },
    },
    trigger: null, // Show immediately
  });
};

export const cancelAllNotifications = async () => {
  await Notifications.cancelAllScheduledNotificationsAsync();
};

export const handleNotificationTap = (response: Notifications.NotificationResponse) => {
  const type = response.notification.request.content.data?.type;
  
  switch (type) {
    case 'morning_checkin':
      Linking.openURL('cediwise://home');
      break;
    case 'night_checkin':
      Linking.openURL('cediwise://checkin');
      break;
    case 'mid_month':
      Linking.openURL('cediwise://stats?tab=monthly');
      break;
    case 'allowance_day':
      Linking.openURL('cediwise://budget-setup');
      break;
    case 'investment_maturity':
      Linking.openURL('cediwise://portfolio');
      break;
    case 'survival_mode':
      Linking.openURL('cediwise://survival');
      break;
    case 'windfall_reminder':
      Linking.openURL('cediwise://received-money');
      break;
    default:
      Linking.openURL('cediwise://home');
  }
};
