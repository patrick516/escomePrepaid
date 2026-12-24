import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, spacing } from "../theme";

/**
 * Phone input with +265 hardcoded. User enters only the 9-digit local
 * number (Malawi mobile starts with 8 or 9). onChange returns the full
 * e264 form: +265991234567.
 */
export function PhoneInput({
  label = "Phone number",
  value,
  onChange,
  error,
}: {
  label?: string;
  /** Full value including +265, e.g. "+265991234567" */
  value: string;
  onChange: (full: string) => void;
  error?: boolean;
}) {
  const local = value.startsWith("+265") ? value.slice(4) : value;

  function handleLocal(text: string) {
    const digits = text.replace(/[^0-9]/g, "").slice(0, 9);
    onChange(digits ? `+265${digits}` : "");
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.row, error && styles.rowError]}>
        <View style={styles.prefix}>
          <Text style={styles.prefixText}>+265</Text>
        </View>
        <TextInput
          style={styles.input}
          value={local}
          onChangeText={handleLocal}
          placeholder="991 234 567"
          placeholderTextColor={colors.textSecondary}
          keyboardType="number-pad"
          maxLength={9}
          autoComplete="tel"
        />
      </View>
      {error ? <Text style={styles.errorText}>Enter a valid 9-digit number</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: "hidden",
  },
  rowError: { borderColor: colors.danger },
  prefix: {
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    justifyContent: "center",
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  prefixText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  input: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    marginTop: 4,
  },
});
