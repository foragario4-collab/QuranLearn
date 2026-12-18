import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/**
 * Plant die tägliche Erinnerung neu (nur lokal, ohne Server oder Google-Dienste).
 * Gibt false zurück, wenn Android die Benachrichtigungen nicht erlaubt.
 */
export async function applyReminder(on: boolean, hour: number, title: string, body: string, channel: string) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!on) return true;
  let granted = (await Notifications.getPermissionsAsync()).granted;
  if (!granted) granted = (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return false;
  if (Platform.OS === "android")
    await Notifications.setNotificationChannelAsync("daily", {
      name: channel,
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: "daily" },
  });
  return true;
}
