import React from "react";
import { useColorScheme } from "react-native";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as Notifications from "expo-notifications";

// Set the global notification handler for foreground notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Main App Tabs */}
        <Stack.Screen
          name="(tabs)"
          options={{ headerShown: false }}
        />

        {/* Auth & Landing */}
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="signup" options={{ headerShown: false }} />

        {/* Notifications - Standard Slide */}
        <Stack.Screen
          name="notifications"
          options={{
            headerShown: false,
            animation: 'slide_from_right'
          }}
        />

        {/* Calm Space */}
        <Stack.Screen
          name="calm"
          options={{
            headerShown: false,
            animation: 'fade'
          }}
        />

        {/* Relaxation Rhythms */}
        <Stack.Screen
          name="relaxation-rhythms"
          options={{
            headerShown: false,
            animation: 'slide_from_bottom'
          }}
        />
      </Stack>

    </GestureHandlerRootView>
  );
}