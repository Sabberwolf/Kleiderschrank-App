import { useMemo } from 'react';
import { View, type ColorValue } from 'react-native';
import { router, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCloset } from '../../src/context/ClosetContext';
import { makeStyles, useTheme } from '../../src/theme';
import { Icon, type IconName } from '../../src/ui/Icon';
import { IconButton } from '../../src/ui/IconButton';
import { countItemsLeftToPack } from '../../src/utils/packing';

function tabIcon(outline: IconName, filled: IconName) {
  return ({ focused, color }: { focused: boolean; color: ColorValue }) => (
    <Icon
      name={focused ? filled : outline}
      size={24}
      color={typeof color === 'string' ? color : undefined}
    />
  );
}

function HeaderActions({ showStatistics = false }: { showStatistics?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.headerActions}>
      {showStatistics && (
        <IconButton
          icon="stats"
          accessibilityLabel="Statistik"
          onPress={() => router.push('/statistics')}
        />
      )}
      <IconButton
        icon="settings"
        accessibilityLabel="Einstellungen"
        onPress={() => router.push('/settings')}
      />
    </View>
  );
}

export default function TabsLayout() {
  const { laundryItems, wishlist, trips, outfitsById, itemsById } = useCloset();
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const leftToPack = useMemo(
    () => countItemsLeftToPack(trips, outfitsById, itemsById),
    [trips, outfitsById, itemsById]
  );

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primaryText,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.text,
        headerTitleStyle: { fontWeight: '800', fontSize: 20 },
        headerTitleAlign: 'left',
        headerShadowVisible: false,
        headerRight: () => <HeaderActions />,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          // Feste Höhe, damit Icon und Beschriftung nie abgeschnitten werden.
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
          tabBarIcon: tabIcon('shirtOutline', 'shirt'),
        }}
      />
      <Tabs.Screen
        name="laundry"
        options={{
          title: 'Wäsche',
          tabBarIcon: tabIcon('basketOutline', 'basket'),
          tabBarBadge: laundryItems.length > 0 ? laundryItems.length : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.danger, color: '#FFFFFF' },
        }}
      />
      <Tabs.Screen
        name="vacation"
        options={{
          title: 'Urlaub',
          tabBarIcon: tabIcon('airplaneOutline', 'airplane'),
          // Erinnert an noch nicht eingepackte Teile für bald beginnende Reisen.
          tabBarBadge: leftToPack > 0 ? leftToPack : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.travel, color: '#FFFFFF' },
        }}
      />
      <Tabs.Screen
        name="outfits"
        options={{
          title: 'Outfits',
          tabBarIcon: tabIcon('sparklesOutline', 'sparkles'),
          headerRight: () => <HeaderActions showStatistics />,
        }}
      />
      <Tabs.Screen
        name="wishlist"
        options={{
          title: 'Wunschliste',
          tabBarLabel: 'Wünsche',
          tabBarIcon: tabIcon('heartOutline', 'heart'),
          tabBarBadge: wishlist.length > 0 ? wishlist.length : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.primary, color: '#FFFFFF' },
        }}
      />
    </Tabs>
  );
}

const useStyles = makeStyles((theme) => ({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: theme.spacing.sm,
  },
}));
