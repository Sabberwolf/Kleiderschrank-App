import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { makeStyles, useTheme } from '../theme';

interface Props extends TextInputProps {
  label: string;
  /** Fehlermeldung unter dem Feld; färbt den Rahmen rot. */
  error?: string | null;
  hint?: string;
}

export function TextField({ label, error, hint, style, ...inputProps }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.colors.textMuted}
        selectionColor={theme.colors.primary}
        keyboardAppearance={theme.dark ? 'dark' : 'light'}
        {...inputProps}
        style={[styles.input, error ? styles.inputError : null, style]}
      />
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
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
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
    minHeight: 48,
    fontSize: theme.font.body,
    color: theme.colors.text,
  },
  inputError: {
    borderColor: theme.colors.dangerText,
  },
  error: {
    marginTop: theme.spacing.xs,
    fontSize: theme.font.caption,
    color: theme.colors.dangerText,
    fontWeight: '600',
  },
  hint: {
    marginTop: theme.spacing.xs,
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
  },
}));
