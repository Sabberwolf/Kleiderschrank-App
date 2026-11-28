import { useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { theme } from '../theme';
import { hapticAction, hapticSelect } from '../utils/haptics';

export interface SwipeAction {
  key: string;
  label: string;
  icon: string;
  color: string;
  onPress: () => void;
}

interface Props {
  actions: SwipeAction[];
  children: React.ReactNode;
}

const ACTION_WIDTH = 56;

export function SwipeableRow({ actions, children }: Props) {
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
              onPress={() => {
                hapticAction();
                action.onPress();
                swipeableRef.current?.close();
              }}
              style={[styles.actionButton, { backgroundColor: action.color }]}
            >
              <Text style={styles.actionIcon}>{action.icon}</Text>
              <Text style={styles.actionLabel} numberOfLines={1}>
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

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  actionsContainer: {
    flexDirection: 'column',
    borderRadius: theme.radius.md,
    overflow: 'hidden',
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  actionIcon: {
    fontSize: 18,
  },
  actionLabel: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center',
  },
});
