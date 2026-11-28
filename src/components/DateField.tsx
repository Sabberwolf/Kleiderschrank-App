import { useState } from 'react';
import { Modal, Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '../theme';
import { Icon } from '../ui/Icon';

interface Props {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
}

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function DateField({ label, value, onChange, minimumDate }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const [show, setShow] = useState(false);
  const insets = useSafeAreaInsets();
  const close = () => setShow(false);

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        style={({ pressed }) => [styles.dateButton, pressed && styles.dateButtonPressed]}
        onPress={() => setShow(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatDisplayDate(value)}`}
        accessibilityHint="Öffnet die Datumsauswahl"
      >
        <Icon name="calendar" size={17} color={theme.colors.textMuted} />
        <Text
          style={styles.dateButtonText}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {formatDisplayDate(value)}
        </Text>
      </Pressable>

      {Platform.OS === 'ios' ? (
        // Der Kalender bekommt ein eigenes Sheet in voller Breite - in der halbbreiten
        // Formularspalte wäre er zu schmal, um ihn sauber zu bedienen.
        <Modal visible={show} transparent animationType="fade" onRequestClose={close}>
          <Pressable
            style={styles.backdrop}
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Datumsauswahl schließen"
          />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + theme.spacing.sm }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <Pressable onPress={close} hitSlop={12} accessibilityRole="button">
                <Text style={styles.doneText}>Fertig</Text>
              </Pressable>
            </View>
            <DateTimePicker
              value={value}
              mode="date"
              display="inline"
              locale="de-DE"
              themeVariant={theme.dark ? 'dark' : 'light'}
              accentColor={theme.colors.primary}
              minimumDate={minimumDate}
              onValueChange={(_event, selected) => onChange(selected)}
            />
          </View>
        </Modal>
      ) : (
        show && (
          <DateTimePicker
            value={value}
            mode="date"
            display="default"
            minimumDate={minimumDate}
            onValueChange={(_event, selected) => {
              close();
              onChange(selected);
            }}
            onDismiss={close}
          />
        )
      )}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  label: {
    fontSize: theme.font.small,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.sm + 4,
    minHeight: 48,
  },
  dateButtonPressed: {
    opacity: 0.75,
  },
  dateButtonText: {
    flex: 1,
    fontSize: theme.font.body,
    color: theme.colors.text,
  },
  backdrop: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  sheetTitle: {
    fontSize: theme.font.title,
    fontWeight: '700',
    color: theme.colors.text,
  },
  doneText: {
    color: theme.colors.primaryText,
    fontWeight: '700',
    fontSize: theme.font.body,
  },
}));
