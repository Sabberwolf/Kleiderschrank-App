import { useRef, type ComponentRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { makeStyles } from '../theme';
import { Icon, type IconName } from '../ui/Icon';
import { hapticAction, hapticSelect } from '../utils/haptics';

export interface SwipeAction {
  key: string;
  label: string;
  icon: IconName;
  /** Füllfarbe der Aktion; die Beschriftung ist immer weiß. */
  color: string;
  onPress: () => void;
}

interface Props {
  actions: SwipeAction[];
  children: React.ReactNode;
}

const ACTION_WIDTH = 64;

/** Zeile mit Schnellaktionen per Linkswisch – als Abkürzung zum Menü der Karte. */
export function SwipeableRow({ actions, children }: Props) {
  const styles = useStyles();
  const swipeableRef = useRef<ComponentRef<typeof Swipeable>>(null);

  return (
    <Swipeable
      ref={swipeableRef}
      friction={2}
      rightThreshold={24}
      overshootRight={false}
      containerStyle={styles.container}
      onSwipeableOpen={hapticSelect}
      renderRightActions={() => (
        <View style={[styles.actionsContainer, { width: ACTION_WIDTH }]}>
          {actions.map((action) => (
            <Pressable
              key={action.key}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              onPress={() => {
                hapticAction();
                swipeableRef.current?.close();
                action.onPress();
              }}
              style={({ pressed }) => [
                styles.actionButton,
                { backgroundColor: action.color },
                pressed && styles.actionPressed,
              ]}
            >
              <Icon name={action.icon} size={22} color="#FFFFFF" />
              <Text style={styles.actionLabel} numberOfLines={1} adjustsFontSizeToFit>
                {action.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    >
      {children}
    </Swipeable>
  );
}

const useStyles = makeStyles((theme) => ({
  container: {
    width: '100%',
  },
  actionsContainer: {
    flexDirection: 'column',
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    marginLeft: 6,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 4,
  },
  actionPressed: {
    opacity: 0.8,
  },
  actionLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
}));
