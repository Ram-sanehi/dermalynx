import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GluestackUIProvider } from '@gluestack-ui/themed';
import { config } from '@gluestack-ui/themed/config';
import { useUserStore } from '../store/userStore';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  const loadUser = useUserStore((state) => state.loadUser);

  useEffect(() => {
    loadUser();
  }, []);

  return (
    <GluestackUIProvider config={config}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#1A237E',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          contentStyle: {
            backgroundColor: '#0c0c0c',
          },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="scan" options={{ title: 'Skin Scanner' }} />
        <Stack.Screen name="results" options={{ title: 'Scan Results' }} />
        <Stack.Screen name="report/[scanId]" options={{ title: 'Medical Report' }} />
        <Stack.Screen name="assistant" options={{ title: 'AI Dermatologist' }} />
        <Stack.Screen name="history" options={{ title: 'Scan History' }} />
        <Stack.Screen name="profile" options={{ title: 'Profile' }} />
      </Stack>
    </GluestackUIProvider>
  );
}
