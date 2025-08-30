import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="create-routine" options={{ headerShown: false }} />
      <Stack.Screen name="create-exercise" options={{ headerShown: false }} />
    </Stack>
  );
}
