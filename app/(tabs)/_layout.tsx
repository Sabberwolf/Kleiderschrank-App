import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCloset } from '../../src/context/ClosetContext';
import { theme } from '../../src/theme';

function TabIcon({ icon, focused }: { icon: string; focused: boolean }) {
  // Emojis lassen sich nicht einfärben - der aktive Tab wird deshalb über eine farbige
  // Fläche und volle Deckkraft hervorgehoben.
  return (
    <View style={[styles.iconPill, focused && styles.iconPillFocused]}>
      <Text style={[styles.icon, !focused && styles.iconInactive]}>{icon}</Text>
    </View>
  );
}

function SettingsButton() {
  return (
    <Pressable
      onPress={() => router.push('/settings')}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Einstellungen"
      style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}
    >
      <Text style={styles.headerButtonIcon}>⚙️</Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  const { laundryItems, vacationItems, wishlist } = useCloset();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.text,
        headerTitleStyle: { fontWeight: '800', fontSize: 20 },
        headerTitleAlign: 'left',
        headerShadowVisible: false,
        headerRight: () => <SettingsButton />,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          // Feste Höhe, damit Icon-Fläche und Beschriftung nie abgeschnitten werden.
          height: 62 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Kleiderschrank',
          tabBarLabel: 'Schrank',
          tabBarIcon: ({ focused }) => <TabIcon icon="👚" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="laundry"
        options={{
          title: 'Wäsche',
          tabBarIcon: ({ focused }) => <TabIcon icon="🧺" focused={focused} />,
          tabBarBadge: laundryItems.length > 0 ? laundryItems.length : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.danger },
        }}
      />
      <Tabs.Screen
        name="vacation"
        options={{
          title: 'Urlaub',
          tabBarIcon: ({ focused }) => <TabIcon icon="🧳" focused={focused} />,
          tabBarBadge: vacationItems.length > 0 ? vacationItems.length : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.travel },
        }}
      />
      <Tabs.Screen
        name="outfits"
        options={{
          title: 'Outfits',
          tabBarIcon: ({ focused }) => <TabIcon icon="✨" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="wishlist"
        options={{
          title: 'Wunschliste',
          tabBarLabel: 'Wünsche',
          tabBarIcon: ({ focused }) => <TabIcon icon="💖" focused={focused} />,
          tabBarBadge: wishlist.length > 0 ? wishlist.length : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.primary },
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconPill: {
    width: 46,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillFocused: {
    backgroundColor: theme.colors.primarySoft,
  },
  icon: {
    fontSize: 19,
  },
  iconInactive: {
    opacity: 0.55,
  },
  headerButton: {
    width: theme.touchTarget,
    height: theme.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
    borderRadius: theme.touchTarget / 2,
  },
  headerButtonPressed: {
    backgroundColor: theme.colors.primarySoft,
  },
  headerButtonIcon: {
    fontSize: 20,
  },
});
