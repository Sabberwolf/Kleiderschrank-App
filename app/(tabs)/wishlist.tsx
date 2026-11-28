import { useCallback, useMemo } from 'react';
import { Alert, FlatList, Linking, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { WishlistCard } from '../../src/components/WishlistCard';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { hapticSelect, hapticSuccess } from '../../src/utils/haptics';
import { formatPrice, getUrlHost, normalizeShopUrl } from '../../src/utils/validation';
import { makeStyles, useTheme } from '../../src/theme';
import { showActionSheet, type ActionSheetOption } from '../../src/ui/ActionSheet';
import { EmptyState } from '../../src/ui/EmptyState';
import { Fab } from '../../src/ui/Fab';
import { LoadingView } from '../../src/ui/LoadingView';
import { useUi } from '../../src/ui/styles';
import { useToast } from '../../src/ui/Toast';
import type { WishlistItem } from '../../src/types';

export default function WishlistScreen() {
  const { wishlist, buyWishlistItem, deleteWishlistItem, isLoading } = useCloset();
  const showToast = useToast();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();

  const totalPrice = useMemo(
    // In Cent summieren, damit sich keine Gleitkomma-Rundungsfehler aufaddieren.
    () => wishlist.reduce((sum, it) => sum + Math.round((it.price ?? 0) * 100), 0) / 100,
    [wishlist]
  );

  const handleBuy = useCallback(
    (item: WishlistItem) => {
      Alert.alert(
        'Als gekauft markieren',
        `„${item.name}“ wird von der Wunschliste in deinen Kleiderschrank verschoben.`,
        [
          { text: 'Abbrechen', style: 'cancel' },
          {
            text: 'Gekauft',
            onPress: () => {
              const newItemId = buyWishlistItem(item.id);
              if (!newItemId) return;
              hapticSuccess();
              showToast('In den Kleiderschrank verschoben', {
                actionLabel: 'Details ergänzen',
                onAction: () =>
                  router.push({ pathname: '/item/[id]', params: { id: newItemId } }),
              });
            },
          },
        ]
      );
    },
    [buyWishlistItem, showToast]
  );

  const handleDelete = useCallback(
    (item: WishlistItem) => {
      Alert.alert('Von Wunschliste entfernen', `„${item.name}“ wirklich entfernen?`, [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Entfernen', style: 'destructive', onPress: () => deleteWishlistItem(item.id) },
      ]);
    },
    [deleteWishlistItem]
  );

  const handleMore = useCallback(
    (item: WishlistItem) => {
      hapticSelect();
      // Nur geprüfte http(s)-Adressen anbieten - nie ungeprüfte Zeichenketten aus dem Speicher.
      const url = item.link ? normalizeShopUrl(item.link) : null;
      const options: ActionSheetOption[] = [
        { label: 'Gekauft – in den Kleiderschrank', icon: 'cart', onPress: () => handleBuy(item) },
      ];
      if (url) {
        options.push({
          label: 'Im Shop ansehen',
          detail: getUrlHost(url),
          icon: 'open',
          onPress: () => {
            Linking.openURL(url).catch(() =>
              Alert.alert('Fehler', 'Der Link konnte nicht geöffnet werden.')
            );
          },
        });
      }
      options.push({
        label: 'Von Wunschliste entfernen',
        icon: 'trash',
        destructive: true,
        onPress: () => handleDelete(item),
      });
      showActionSheet({ title: item.name, options });
    },
    [handleBuy, handleDelete]
  );

  const renderItem = useCallback(
    ({ item }: { item: WishlistItem }) => (
      <View style={ui.gridCell}>
        <SwipeableRow
          actions={[
            {
              key: 'buy',
              label: 'Gekauft',
              icon: 'cart',
              color: theme.colors.success,
              onPress: () => handleBuy(item),
            },
            {
              key: 'delete',
              label: 'Löschen',
              icon: 'trash',
              color: theme.colors.danger,
              onPress: () => handleDelete(item),
            },
          ]}
        >
          <WishlistCard
            item={item}
            onPress={() =>
              router.push({ pathname: '/wishlist-item/[id]', params: { id: item.id } })
            }
            onMore={() => handleMore(item)}
          />
        </SwipeableRow>
      </View>
    ),
    [ui, theme, handleBuy, handleDelete, handleMore]
  );

  if (isLoading) {
    return <LoadingView />;
  }

  if (wishlist.length === 0) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="heartOutline"
          title="Deine Wunschliste ist leer"
          description="Sammle hier Teile, die du dir wünschst – mit Foto, Preis und Shop-Link. Nach dem Kauf wandern sie direkt in den Kleiderschrank."
          actionLabel="Wunsch hinzufügen"
          onAction={() => router.push('/add-wishlist-item')}
        />
      </View>
    );
  }

  return (
    <View style={ui.screen}>
      <FlatList
        data={wishlist}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={ui.gridRow}
        contentContainerStyle={ui.gridList}
        renderItem={renderItem}
        ListHeaderComponent={
          <View style={styles.summary}>
            <View>
              <Text style={styles.summaryValue}>{wishlist.length}</Text>
              <Text style={ui.hint}>Wunsch{wishlist.length === 1 ? '' : 'e'}</Text>
            </View>
            {totalPrice > 0 && (
              <View style={styles.summaryRight}>
                <Text style={styles.summaryValue}>{formatPrice(totalPrice)}</Text>
                <Text style={ui.hint}>Gesamtwert</Text>
              </View>
            )}
          </View>
        }
      />
      <Fab
        label="Wunsch"
        accessibilityLabel="Wunsch hinzufügen"
        onPress={() => router.push('/add-wishlist-item')}
      />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
    marginBottom: theme.spacing.md,
  },
  summaryRight: {
    alignItems: 'flex-end',
  },
  summaryValue: {
    fontSize: theme.font.heading,
    fontWeight: '800',
    color: theme.colors.primaryText,
  },
}));
