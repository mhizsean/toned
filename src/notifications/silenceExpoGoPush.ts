import { LogBox } from "react-native";

// Importing expo-notifications in Android Expo Go console.errors even when
// the app only schedules local reminders. Remote push is unavailable there.
if (__DEV__) {
  LogBox.ignoreLogs([
    "expo-notifications: Android Push notifications (remote notifications) functionality provided by expo-notifications was removed from Expo Go",
  ]);
}
