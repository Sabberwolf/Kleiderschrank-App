import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useCloset } from '../../src/context/ClosetContext';
import { theme } from '../../src/theme';

export default function TabsLayout() {
  const { laundryItems, vacationItems, wishlist } = useCloset();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.text,
        headerShadowVisible: false,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Kleiderschrank',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>👚</Text>,
        }}
      />
      <Tabs.Screen
        name="laundry"
        options={{
          title: 'Wäsche',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🧺</Text>,
          tabBarBadge: laundryItems.length > 0 ? laundryItems.length : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.danger },
        }}
      />
      <Tabs.Screen
        name="vacation"
        options={{
          title: 'Urlaub',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🧳</Text>,
          tabBarBadge: vacationItems.length > 0 ? vacationItems.length : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.travel },
        }}
      />
      <Tabs.Screen
        name="outfits"
        options={{
          title: 'Outfits',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>✨</Text>,
        }}
      />
      <Tabs.Screen
        name="wishlist"
        options={{
          title: 'Wunschliste',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>💖</Text>,
          tabBarBadge: wishlist.length > 0 ? wishlist.length : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.primary },
        }}
      />
    </Tabs>
  );
}
