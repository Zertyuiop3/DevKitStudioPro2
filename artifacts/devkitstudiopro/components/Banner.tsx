import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";

interface BannerProps {
  tone: "info" | "warning" | "success" | "danger";
  title: string;
  message?: string;
}

export function Banner({ tone, title, message }: BannerProps) {
  const colors = useColors();
  const palette = (() => {
    switch (tone) {
      case "warning":
        return { bg: "#3a2e10", border: "#8a6d1f", fg: "#f5d57a", icon: "alert-triangle" as const };
      case "success":
        return { bg: "#0f2a18", border: "#1f6b3a", fg: colors.primary, icon: "check-circle" as const };
      case "danger":
        return { bg: "#3a1216", border: colors.destructive, fg: "#fca5a5", icon: "x-circle" as const };
      default:
        return { bg: "#0f1f3a", border: "#274a8a", fg: "#9ec1ff", icon: "info" as const };
    }
  })();

  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: palette.bg, borderColor: palette.border, borderRadius: colors.radius },
      ]}
    >
      <Feather name={palette.icon} size={18} color={palette.fg} />
      <View style={styles.text}>
        <Text style={[styles.title, { color: palette.fg }]}>{title}</Text>
        {message ? (
          <Text style={[styles.message, { color: palette.fg }]}>{message}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    borderWidth: 1,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  message: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    lineHeight: 17,
    opacity: 0.9,
  },
});
