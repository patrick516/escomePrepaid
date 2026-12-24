import { StyleSheet, Text, View } from "react-native";
import { colors, radius } from "../theme";

type Tone = "success" | "failed" | "pending" | "default";

const tones: Record<Tone, { bg: string; fg: string }> = {
  success: { bg: colors.successLight, fg: colors.success },
  failed: { bg: colors.dangerLight, fg: colors.danger },
  pending: { bg: colors.warningLight, fg: colors.warning },
  default: { bg: colors.background, fg: colors.textSecondary },
};

export function Badge({ label, tone = "default" }: { label: string; tone?: Tone }) {
  const t = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      <Text style={[styles.text, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
  },
});
