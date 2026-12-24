import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing } from "../theme";
import {
  MONTH_LABELS,
  type DateFilter,
  type DateFilterMode,
} from "../lib/dateFilter";

const MODES: { id: DateFilterMode; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "month", label: "Month" },
  { id: "year", label: "Year" },
  { id: "all", label: "All" },
];

/**
 * Compact date filter: Today (default) / Month / Year / All.
 * Picking Month or Year reveals year (and month) chips underneath.
 */
export function DateFilterBar({
  value,
  onChange,
  years,
}: {
  value: DateFilter;
  onChange: (next: DateFilter) => void;
  years: number[];
}) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {MODES.map((m) => {
          const active = value.mode === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => onChange({ ...value, mode: m.id })}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {(value.mode === "year" || value.mode === "month") && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subRow}
        >
          {years.map((y) => {
            const active = value.year === y;
            return (
              <Pressable
                key={y}
                onPress={() => onChange({ ...value, year: y })}
                style={[styles.subChip, active && styles.subChipActive]}
              >
                <Text style={[styles.subChipText, active && styles.subChipTextActive]}>
                  {y}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {value.mode === "month" && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subRow}
        >
          {MONTH_LABELS.map((label, idx) => {
            const active = value.month === idx;
            return (
              <Pressable
                key={label}
                onPress={() => onChange({ ...value, month: idx })}
                style={[styles.subChip, active && styles.subChipActive]}
              >
                <Text style={[styles.subChipText, active && styles.subChipTextActive]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.sm, gap: spacing.xs },
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.text },
  chipTextActive: { color: colors.white },
  subRow: { gap: spacing.xs, paddingRight: spacing.sm, paddingVertical: 2 },
  subChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subChipActive: { backgroundColor: colors.greenLight, borderColor: colors.green },
  subChipText: { fontSize: 12, fontWeight: "600", color: colors.textSecondary },
  subChipTextActive: { color: colors.green },
});
